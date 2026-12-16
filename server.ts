import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const UPLOADS_ROOT = path.resolve(__dirname, 'uploads');
fs.mkdirSync(UPLOADS_ROOT, { recursive: true });

// Ephemeral in-memory HMAC key used strictly for signing sandbox verification tokens
const SANDBOX_SECRET = crypto.randomBytes(32);
const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

interface AuthedRequest extends Request {
  uid?: string;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSandbox(payload: string): string {
  return crypto.createHmac('sha256', SANDBOX_SECRET).update(payload).digest('hex');
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing bearer token.' });
    return;
  }
  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    if (typeof payload.sub !== 'string' || !payload.sub) {
      res.status(401).json({ error: 'Invalid auth token subject.' });
      return;
    }
    req.uid = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

function detectImageExtension(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

const app = express();
app.set('trust proxy', 1);

// Basic security headers (no X-Frame-Options so preview iframe stays functional)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Webhooks require raw body for cryptographic signature verification
app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json', limit: '512kb' }), (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    res.status(503).json({ error: 'Razorpay webhook secret is not configured.' });
    return;
  }
  const signature = req.header('x-razorpay-signature') || '';
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  if (!timingSafeHexEqual(signature, expected)) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }
  res.json({ received: true });
});

app.post('/api/webhooks/stripe', express.raw({ type: 'application/json', limit: '512kb' }), (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    res.status(503).json({ error: 'Stripe webhook secret is not configured.' });
    return;
  }
  const header = req.header('stripe-signature') || '';
  const parts = Object.fromEntries(
    header.split(',').map((kv) => {
      const idx = kv.indexOf('=');
      return idx > 0 ? [kv.slice(0, idx), kv.slice(idx + 1)] : [kv, ''];
    }),
  );
  const timestamp = Number(parts.t);
  const v1 = parts.v1 || '';
  if (!Number.isFinite(timestamp) || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) {
    res.status(400).json({ error: 'Expired or invalid Stripe signature timestamp.' });
    return;
  }
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  if (!timingSafeHexEqual(v1, expected)) {
    res.status(400).json({ error: 'Invalid Stripe webhook signature.' });
    return;
  }
  res.json({ received: true });
});

app.use(express.json({ limit: '4mb' }));

// Health and configured gateway capability flags (never exposes secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    payments: {
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      stripeConfigured: Boolean(process.env.STRIPE_PUBLISHABLE_KEY && process.env.STRIPE_SECRET_KEY),
    },
  });
});

// Authenticated image upload with magic-byte verification and path confinement
const uploadSchema = z.object({
  dataUrl: z.string().min(30).max(3_200_000),
});

app.post('/api/uploads', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid image payload.' });
    return;
  }
  const match = parsed.data.dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are supported.' });
    return;
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 2_000_000) {
    res.status(413).json({ error: 'Image must be 2 MB or smaller.' });
    return;
  }
  const ext = detectImageExtension(buffer);
  if (!ext) {
    res.status(400).json({ error: 'File contents do not match a valid image.' });
    return;
  }
  const safeUid = (req.uid || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeUid) {
    res.status(400).json({ error: 'Invalid user identifier.' });
    return;
  }
  const userDir = path.resolve(UPLOADS_ROOT, safeUid);
  if (!userDir.startsWith(UPLOADS_ROOT + path.sep)) {
    res.status(400).json({ error: 'Invalid destination.' });
    return;
  }
  fs.mkdirSync(userDir, { recursive: true });
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const targetPath = path.resolve(userDir, fileName);
  if (!targetPath.startsWith(userDir + path.sep)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  fs.writeFileSync(targetPath, buffer);
  res.status(201).json({ url: `/uploads/${safeUid}/${fileName}` });
});

app.get('/uploads/:uid/:file', (req, res) => {
  const safeUid = req.params.uid.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeFile = req.params.file.replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeUid || !safeFile) {
    res.status(404).end();
    return;
  }
  const targetPath = path.resolve(UPLOADS_ROOT, safeUid, safeFile);
  if (!targetPath.startsWith(UPLOADS_ROOT + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).end();
    return;
  }
  const ext = path.extname(safeFile).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  res.setHeader('Content-Type', mime);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(targetPath);
});

// Razorpay order creation & HMAC verification
const createPaymentSchema = z.object({
  amount: z.number().positive().max(10_000_000),
  currency: z.string().min(3).max(6),
  receipt: z.string().min(2).max(64).optional(),
  storeSlug: z.string().min(1).max(100),
});

app.post('/api/payments/razorpay/create-order', async (req, res) => {
  const parsed = createPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment order request.' });
    return;
  }
  const { amount, currency, receipt } = parsed.data;
  const amountSubunits = Math.round(amount * 100);
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (keyId && keySecret) {
    try {
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        },
        body: JSON.stringify({
          amount: amountSubunits,
          currency: currency.toUpperCase(),
          receipt: receipt || `rcpt_${Date.now()}`,
        }),
      });
      if (!response.ok) {
        res.status(502).json({ error: 'Razorpay rejected order creation.' });
        return;
      }
      const data = (await response.json()) as { id: string; amount: number; currency: string };
      res.json({
        mode: 'live',
        keyId,
        orderId: data.id,
        amount: data.amount,
        currency: data.currency,
      });
      return;
    } catch {
      res.status(502).json({ error: 'Unable to reach Razorpay API.' });
      return;
    }
  }

  const orderId = `order_sbx_${crypto.randomBytes(6).toString('hex')}`;
  const paymentId = `pay_sbx_${crypto.randomBytes(6).toString('hex')}`;
  const signature = signSandbox(`${orderId}|${paymentId}|${amountSubunits}`);
  res.json({
    mode: 'sandbox',
    orderId,
    paymentId,
    signature,
    amount: amountSubunits,
    currency: currency.toUpperCase(),
  });
});

const verifyRazorpaySchema = z.object({
  razorpay_order_id: z.string().min(4).max(120),
  razorpay_payment_id: z.string().min(4).max(120),
  razorpay_signature: z.string().min(10).max(256),
  amount: z.number().positive(),
  mode: z.enum(['live', 'sandbox']),
});

app.post('/api/payments/razorpay/verify', (req, res) => {
  const parsed = verifyRazorpaySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ verified: false, error: 'Invalid verification payload.' });
    return;
  }
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, amount, mode } = parsed.data;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (mode === 'live' && keySecret) {
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    const verified = timingSafeHexEqual(razorpay_signature, expected);
    res.status(verified ? 200 : 400).json({ verified, reference: razorpay_payment_id, mode: 'live' });
    return;
  }

  if (mode === 'sandbox' && !keySecret) {
    const amountSubunits = Math.round(amount * 100);
    const expected = signSandbox(`${razorpay_order_id}|${razorpay_payment_id}|${amountSubunits}`);
    const verified = timingSafeHexEqual(razorpay_signature, expected);
    res.status(verified ? 200 : 400).json({ verified, reference: razorpay_payment_id, mode: 'sandbox' });
    return;
  }

  res.status(400).json({ verified: false, error: 'Payment mode does not match server configuration.' });
});

// Stripe PaymentIntent creation & server verification
app.post('/api/payments/stripe/create-intent', async (req, res) => {
  const parsed = createPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment intent request.' });
    return;
  }
  const { amount, currency, storeSlug } = parsed.data;
  const amountSubunits = Math.round(amount * 100);
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;

  if (secretKey && publishableKey) {
    try {
      const form = new URLSearchParams({
        amount: String(amountSubunits),
        currency: currency.toLowerCase(),
        'metadata[storeSlug]': storeSlug,
      });
      const response = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      if (!response.ok) {
        res.status(502).json({ error: 'Stripe rejected payment intent creation.' });
        return;
      }
      const data = (await response.json()) as { id: string; client_secret: string };
      res.json({
        mode: 'live',
        publishableKey,
        intentId: data.id,
        clientSecret: data.client_secret,
        amount: amountSubunits,
        currency: currency.toUpperCase(),
      });
      return;
    } catch {
      res.status(502).json({ error: 'Unable to reach Stripe API.' });
      return;
    }
  }

  const intentId = `pi_sbx_${crypto.randomBytes(8).toString('hex')}`;
  const signature = signSandbox(`${intentId}|${amountSubunits}`);
  res.json({
    mode: 'sandbox',
    intentId,
    signature,
    amount: amountSubunits,
    currency: currency.toUpperCase(),
  });
});

const verifyStripeSchema = z.object({
  intentId: z.string().min(4).max(120),
  signature: z.string().optional(),
  amount: z.number().positive(),
  mode: z.enum(['live', 'sandbox']),
});

app.post('/api/payments/stripe/verify', async (req, res) => {
  const parsed = verifyStripeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ verified: false, error: 'Invalid verification payload.' });
    return;
  }
  const { intentId, signature, amount, mode } = parsed.data;
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (mode === 'live' && secretKey) {
    try {
      const response = await fetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(intentId)}`, {
        headers: { Authorization: `Bearer ${secretKey}` },
      });
      if (!response.ok) {
        res.status(400).json({ verified: false });
        return;
      }
      const data = (await response.json()) as { status: string; amount: number };
      const verified = data.status === 'succeeded' && data.amount === Math.round(amount * 100);
      res.status(verified ? 200 : 400).json({ verified, reference: intentId, mode: 'live' });
      return;
    } catch {
      res.status(502).json({ verified: false });
      return;
    }
  }

  if (mode === 'sandbox' && !secretKey && signature) {
    const expected = signSandbox(`${intentId}|${Math.round(amount * 100)}`);
    const verified = timingSafeHexEqual(signature, expected);
    res.status(verified ? 200 : 400).json({ verified, reference: intentId, mode: 'sandbox' });
    return;
  }

  res.status(400).json({ verified: false, error: 'Payment mode mismatch.' });
});

async function startServer(): Promise<void> {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kestrel Commerce server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
