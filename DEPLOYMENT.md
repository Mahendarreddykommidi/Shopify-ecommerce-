# Kestrel Commerce — Setup & Deployment

## 1. Environment Variables
Copy `.env.example` to `.env` (or configure secrets in your hosting provider's dashboard). Never prefix private secrets with `VITE_`.

- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — Optional; enables live Razorpay order creation, HMAC-SHA256 verification, and webhook handling. Without them, checkout runs in signed sandbox mode.
- `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` — Optional; enables live Stripe PaymentIntents and webhook verification. Without them, checkout runs in signed sandbox mode.

## 2. Database & Authentication
- The live workspace app uses **Firebase Firestore & Firebase Authentication** configured via `firebase-applet-config.json` and protected by `firestore.rules`.
- Google sign-in is enabled automatically. To enable Email/Password sign-up and password reset, open **Firebase Console → Authentication → Sign-in method → Email/Password** and toggle it on.
- If migrating to Supabase/PostgreSQL later, apply `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor.

## 3. Running & Building
- Development: `npm run dev` (starts Express + Vite middleware on port 3000)
- Type check: `npm run lint`
- Production build: `npm run build`
- Production start: `npm start`
