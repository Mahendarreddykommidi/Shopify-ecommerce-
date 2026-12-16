import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_SHIPPING_METHODS,
  DEMO_DISCOUNT,
  DEMO_STORES,
  STUDIO_ASSETS,
  THEME_PRESETS,
  slugify,
} from '../data/themesAndDemo';
import type {
  Activity,
  BusinessCategory,
  Campaign,
  Customer,
  Discount,
  FulfillmentStatus,
  Order,
  PaymentStatus,
  Product,
  Review,
  Store,
  StoreSettings,
  ThemeId,
} from '../types/commerce';

function randomId(prefix: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

const profileSyncQueue = new Map<string, Promise<void>>();

export function upsertUserProfile(uid: string, email: string, displayName: string, photoURL: string): Promise<void> {
  const path = `users/${uid}`;
  const previous = profileSyncQueue.get(uid) ?? Promise.resolve();

  const run = async (): Promise<void> => {
    let op = OperationType.GET;
    try {
      const ref = doc(db, 'users', uid);
      const safeEmail = (email || '').slice(0, 200);
      const safePhoto = (photoURL || '').slice(0, 500);
      const trimmedDisplay = (displayName || '').trim();

      await runTransaction(db, async (tx) => {
        op = OperationType.GET;
        const snap = await tx.get(ref);
        if (!snap.exists()) {
          op = OperationType.CREATE;
          tx.set(ref, {
            uid,
            email: safeEmail,
            displayName: (trimmedDisplay || safeEmail.split('@')[0] || 'Merchant').slice(0, 120),
            photoURL: safePhoto,
            defaultStoreId: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return;
        }
        const existing = snap.data() as { displayName?: string; photoURL?: string };
        const currentDisplay = existing.displayName || '';
        const currentPhoto = existing.photoURL || '';
        const nextDisplay = (trimmedDisplay || currentDisplay || 'Merchant').slice(0, 120);
        if (nextDisplay === currentDisplay && safePhoto === currentPhoto) {
          return;
        }
        op = OperationType.UPDATE;
        tx.update(ref, {
          displayName: nextDisplay,
          photoURL: safePhoto,
          updatedAt: serverTimestamp(),
        });
      });
    } catch (err) {
      handleFirestoreError(err, op, path);
    }
  };

  const next = previous.catch(() => {}).then(run);
  profileSyncQueue.set(uid, next);
  void next.finally(() => {
    if (profileSyncQueue.get(uid) === next) {
      profileSyncQueue.delete(uid);
    }
  });
  return next;
}

export async function listMerchantStores(uid: string): Promise<Store[]> {
  const path = 'stores';
  try {
    const q = query(collection(db, 'stores'), where('ownerId', '==', uid), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Store, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export interface CreateStoreInput {
  ownerId: string;
  ownerEmail: string;
  ownerName: string;
  name: string;
  slug: string;
  category: BusinessCategory;
  country: string;
  currency: string;
  logoUrl: string;
  themeId: ThemeId;
  seedDemoData: boolean;
}

export async function createStore(input: CreateStoreInput): Promise<Store> {
  const rawSlug = slugify(input.slug || input.name);
  const cleanSlug = (rawSlug.length >= 2 ? rawSlug : randomId('store').replace(/_/g, '-')).slice(0, 80);
  if (DEMO_STORES[cleanSlug]) {
    throw new Error(`The handle "${cleanSlug}" is reserved. Please pick another store URL.`);
  }
  const slugRef = doc(db, 'storeSlugs', cleanSlug);
  const existingSlug = await getDoc(slugRef);
  if (existingSlug.exists()) {
    throw new Error(`The store URL "${cleanSlug}" is already taken. Try another name.`);
  }

  const preset = THEME_PRESETS[input.themeId] || THEME_PRESETS['minimal-fashion'];
  const storeId = randomId('st');
  const storeRef = doc(db, 'stores', storeId);
  const settingsRef = doc(db, 'stores', storeId, 'settings', 'config');

  const storePayload: Omit<Store, 'id'> = {
    ownerId: input.ownerId,
    name: input.name.trim().slice(0, 100),
    slug: cleanSlug,
    category: input.category,
    country: input.country.slice(0, 80),
    currency: input.currency.slice(0, 10),
    logoUrl: (input.logoUrl || '').slice(0, 500),
    customDomain: '',
    isPublished: true,
    themeId: preset.id,
    brandColor: preset.brandColor,
    accentColor: preset.accentColor,
    fontDisplay: preset.fontDisplay,
    fontBody: 'sans',
    buttonRadius: preset.buttonRadius,
    announcementEnabled: true,
    announcementText: preset.defaultAnnouncement,
    navLinks: [
      { label: 'Shop All', href: 'products' },
      { label: 'Featured', href: 'products?sort=featured' },
      { label: 'About', href: 'pages/about' },
      { label: 'Cart', href: 'cart' },
    ],
    footerText: `${input.name.trim()} — Online storefront powered by Kestrel.`,
    footerLinks: [
      { label: 'All Products', href: 'products' },
      { label: 'Cart', href: 'cart' },
    ],
    sections: preset.defaultSections,
    pages: [
      {
        slug: 'about',
        title: `About ${input.name.trim()}`,
        content: `Welcome to ${input.name.trim()}. Update this page anytime from Online Store settings in your dashboard.`,
        published: true,
      },
    ],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(storeRef, storePayload);
    batch.set(slugRef, {
      storeId,
      ownerId: input.ownerId,
      isPublished: true,
    });
    batch.set(settingsRef, {
      ownerId: input.ownerId,
      supportEmail: input.ownerEmail.slice(0, 200),
      supportPhone: '',
      address: '',
      taxRate: input.country === 'India' ? 18 : 0,
      taxIncluded: false,
      shippingMethods: DEFAULT_SHIPPING_METHODS,
      razorpayEnabled: input.country === 'India',
      stripeEnabled: true,
      codEnabled: true,
      checkoutRequirePhone: true,
      customerAccountsEnabled: true,
      notificationsEnabled: true,
      staffMembers: [
        {
          name: input.ownerName || 'Store Owner',
          email: input.ownerEmail,
          role: 'Owner',
        },
      ],
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    if (input.seedDemoData) {
      await seedStarterCatalog(storeId, input.ownerId, input.currency, input.themeId);
    }

    return { id: storeId, ...storePayload };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `stores/${storeId}`);
  }
}

export async function seedStarterCatalog(
  storeId: string,
  ownerId: string,
  currency: string,
  themeId: ThemeId,
): Promise<void> {
  const mult = currency === 'INR' ? 80 : 1;
  const heroImg =
    themeId === 'modern-electronics'
      ? STUDIO_ASSETS.electronicsHero
      : themeId === 'premium-beauty'
        ? STUDIO_ASSETS.beautyHero
        : STUDIO_ASSETS.fashionHero;

  const starterProducts =
    themeId === 'modern-electronics'
      ? [
          { title: 'Reference Wireless Headphones', category: 'Headphones', price: 320 * mult, sku: 'AU-101', img: STUDIO_ASSETS.electronicsHero },
          { title: 'Desktop Balanced DAC', category: 'Amplifiers', price: 240 * mult, sku: 'AU-102', img: STUDIO_ASSETS.electronicsHero },
          { title: 'Leather Travel Carry Case', category: 'Accessories', price: 110 * mult, sku: 'AU-103', img: STUDIO_ASSETS.leatherTote },
        ]
      : themeId === 'premium-beauty'
        ? [
            { title: 'Botanical Renewal Serum', category: 'Serums', price: 68 * mult, sku: 'BT-101', img: STUDIO_ASSETS.beautyHero },
            { title: 'Ceramide Barrier Cream', category: 'Moisturizers', price: 54 * mult, sku: 'BT-102', img: STUDIO_ASSETS.beautyHero },
            { title: 'Evening Ritual Gift Set', category: 'Sets', price: 115 * mult, sku: 'BT-103', img: STUDIO_ASSETS.beautyHero },
          ]
        : [
            { title: 'Tailored Wool Overcoat', category: 'Outerwear', price: 390 * mult, sku: 'FA-101', img: STUDIO_ASSETS.woolCoat },
            { title: 'Structured Leather Tote', category: 'Leather', price: 260 * mult, sku: 'FA-102', img: STUDIO_ASSETS.leatherTote },
            { title: 'Heavyweight Merino Crewneck', category: 'Knitwear', price: 175 * mult, sku: 'FA-103', img: STUDIO_ASSETS.merinoKnit },
          ];

  try {
    const batch = writeBatch(db);
    starterProducts.forEach((p, idx) => {
      const ref = doc(db, 'stores', storeId, 'products', randomId('prd'));
      batch.set(ref, {
        storeId,
        ownerId,
        title: p.title,
        slug: slugify(p.title),
        description: `Signature piece from the starter catalog. Edit title, pricing, inventory, variants, and gallery imagery anytime in Products.`,
        price: p.price,
        compareAtPrice: idx === 0 ? Math.round(p.price * 1.15) : null,
        sku: p.sku,
        barcode: `890001000${idx + 1}`,
        inventory: 24 - idx * 5,
        category: p.category,
        collection: slugify(p.category),
        tags: ['Featured', p.category],
        images: [p.img, heroImg].slice(0, 2),
        sizes: themeId === 'minimal-fashion' ? ['S', 'M', 'L', 'XL'] : ['Standard'],
        colors: ['Signature'],
        status: 'active',
        featured: true,
        rating: 4.9,
        reviewCount: 4 + idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 1 welcome coupon
    batch.set(doc(db, 'stores', storeId, 'discounts', 'WELCOME15'), {
      storeId,
      ownerId,
      code: 'WELCOME15',
      type: 'percentage',
      value: 15,
      minOrderAmount: 0,
      usageLimit: 500,
      usageCount: 3,
      expiresAt: '2027-12-31',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 2 sample customers
    const c1 = { name: 'Aarav Mehta', email: 'aarav.mehta@example.com', spent: starterProducts[0].price + starterProducts[1].price };
    const c2 = { name: 'Maya Lin', email: 'maya.lin@example.com', spent: starterProducts[2].price };
    [c1, c2].forEach((c, i) => {
      batch.set(doc(db, 'stores', storeId, 'customers', randomId('cus')), {
        storeId,
        ownerId,
        name: c.name,
        email: c.email,
        phone: '+1 555 010 20' + (i + 1),
        address: '420 Market Street, Suite 400',
        segment: i === 0 ? 'VIP' : 'New',
        notes: 'Starter sample customer.',
        ordersCount: 1,
        totalSpent: c.spent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 2 sample orders
    const o1Ref = doc(db, 'stores', storeId, 'orders', randomId('ord'));
    batch.set(o1Ref, {
      storeId,
      ownerId,
      orderNumber: '#1001',
      customerUid: ownerId,
      customerName: c1.name,
      customerEmail: c1.email,
      customerPhone: '+1 555 010 201',
      shippingAddress: { line1: '420 Market Street', city: 'San Francisco', state: 'CA', postalCode: '94105', country: 'US' },
      billingAddress: { line1: '420 Market Street', city: 'San Francisco', state: 'CA', postalCode: '94105', country: 'US' },
      deliveryMethod: 'Standard Shipping',
      subtotal: c1.spent,
      shippingCost: 0,
      discountCode: '',
      discountAmount: 0,
      taxAmount: 0,
      total: c1.spent,
      currency,
      paymentMethod: currency === 'INR' ? 'razorpay' : 'stripe',
      paymentStatus: 'paid',
      paymentReference: 'sample_ref_1001',
      fulfillmentStatus: 'delivered',
      items: [
        {
          productId: 'starter-0',
          title: starterProducts[0].title,
          slug: slugify(starterProducts[0].title),
          variantLabel: 'M / Signature',
          sku: starterProducts[0].sku,
          price: starterProducts[0].price,
          quantity: 1,
          imageUrl: starterProducts[0].img,
        },
        {
          productId: 'starter-1',
          title: starterProducts[1].title,
          slug: slugify(starterProducts[1].title),
          variantLabel: 'Standard',
          sku: starterProducts[1].sku,
          price: starterProducts[1].price,
          quantity: 1,
          imageUrl: starterProducts[1].img,
        },
      ],
      notes: 'Sample fulfilled order.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const o2Ref = doc(db, 'stores', storeId, 'orders', randomId('ord'));
    batch.set(o2Ref, {
      storeId,
      ownerId,
      orderNumber: '#1002',
      customerUid: ownerId,
      customerName: c2.name,
      customerEmail: c2.email,
      customerPhone: '+1 555 010 202',
      shippingAddress: { line1: '88 Mercer St', city: 'New York', state: 'NY', postalCode: '10012', country: 'US' },
      billingAddress: { line1: '88 Mercer St', city: 'New York', state: 'NY', postalCode: '10012', country: 'US' },
      deliveryMethod: 'Express Courier',
      subtotal: c2.spent,
      shippingCost: 18 * (currency === 'INR' ? 10 : 1),
      discountCode: '',
      discountAmount: 0,
      taxAmount: 0,
      total: c2.spent + 18 * (currency === 'INR' ? 10 : 1),
      currency,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      paymentReference: 'COD',
      fulfillmentStatus: 'processing',
      items: [
        {
          productId: 'starter-2',
          title: starterProducts[2].title,
          slug: slugify(starterProducts[2].title),
          variantLabel: 'L / Signature',
          sku: starterProducts[2].sku,
          price: starterProducts[2].price,
          quantity: 1,
          imageUrl: starterProducts[2].img,
        },
      ],
      notes: 'Leave package with concierge.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 1 starter campaign + 1 activity (total = 10 docs strictly!)
    batch.set(doc(db, 'stores', storeId, 'campaigns', randomId('cmp')), {
      storeId,
      ownerId,
      name: 'Welcome Subscriber Series',
      channel: 'email',
      subject: '15% off your first order with code WELCOME15',
      segment: 'New',
      status: 'active',
      sentCount: 120,
      openRate: 48.5,
      revenue: c1.spent,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'stores', storeId, 'activities', randomId('act')), {
      storeId,
      ownerId,
      title: 'Storefront published',
      detail: 'Starter products, welcome coupon, and sample orders added.',
      category: 'storefront',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `stores/${storeId}/seed`);
  }
}

export async function updateStore(storeId: string, patch: Partial<Store>): Promise<void> {
  const path = `stores/${storeId}`;
  try {
    const { id: _id, ownerId: _ownerId, slug: _slug, createdAt: _createdAt, isDemo: _isDemo, ...allowed } = patch;
    await updateDoc(doc(db, 'stores', storeId), {
      ...allowed,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function getStoreSettings(storeId: string): Promise<StoreSettings | null> {
  const path = `stores/${storeId}/settings/config`;
  try {
    const snap = await getDoc(doc(db, 'stores', storeId, 'settings', 'config'));
    return snap.exists() ? (snap.data() as StoreSettings) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveStoreSettings(storeId: string, ownerId: string, settings: Partial<StoreSettings>): Promise<void> {
  const path = `stores/${storeId}/settings/config`;
  try {
    const sanitized: Record<string, unknown> = {
      ...settings,
      ownerId,
      updatedAt: serverTimestamp(),
    };
    if (typeof settings.supportEmail === 'string') sanitized.supportEmail = settings.supportEmail.slice(0, 200);
    if (typeof settings.supportPhone === 'string') sanitized.supportPhone = settings.supportPhone.slice(0, 40);
    if (typeof settings.address === 'string') sanitized.address = settings.address.slice(0, 300);
    if (settings.taxRate !== undefined) {
      sanitized.taxRate = Math.min(50, Math.max(0, Number(settings.taxRate) || 0));
    }
    await setDoc(doc(db, 'stores', storeId, 'settings', 'config'), sanitized, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getPublicStoreBySlug(
  slug: string,
): Promise<{ store: Store; products: Product[]; reviews: Review[]; isDemo: boolean } | null> {
  const clean = slugify(slug);
  if (DEMO_STORES[clean]) {
    return { ...DEMO_STORES[clean], isDemo: true };
  }
  try {
    const slugSnap = await getDoc(doc(db, 'storeSlugs', clean));
    if (!slugSnap.exists()) return null;
    const { storeId } = slugSnap.data() as { storeId: string; isPublished: boolean };
    const storeSnap = await getDoc(doc(db, 'stores', storeId));
    if (!storeSnap.exists()) return null;
    const store = { id: storeSnap.id, ...(storeSnap.data() as Omit<Store, 'id'>) };
    const prodQ = query(
      collection(db, 'stores', storeId, 'products'),
      where('status', '==', 'active'),
      limit(60),
    );
    const prodSnap = await getDocs(prodQ);
    const products = prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));

    const revQ = query(
      collection(db, 'stores', storeId, 'reviews'),
      where('storeId', '==', storeId),
      limit(50),
    );
    const revSnap = await getDocs(revQ);
    const reviews = revSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
    return { store, products, reviews, isDemo: false };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `storeSlugs/${clean}`);
  }
}

// Products
export async function listProducts(storeId: string, ownerId: string): Promise<Product[]> {
  const path = `stores/${storeId}/products`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProduct(
  storeId: string,
  ownerId: string,
  product: Partial<Product> & { title: string; price: number },
  existingId?: string,
): Promise<string> {
  const colPath = `stores/${storeId}/products`;
  try {
    const payload = {
      storeId,
      ownerId,
      title: product.title.trim().slice(0, 160),
      slug: slugify(product.slug || product.title) || randomId('item'),
      description: (product.description || '').slice(0, 5000),
      price: Number(product.price) || 0,
      compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
      sku: (product.sku || '').slice(0, 80),
      barcode: (product.barcode || '').slice(0, 80),
      inventory: Math.max(0, Math.floor(Number(product.inventory) || 0)),
      category: (product.category || 'General').slice(0, 80),
      collection: slugify(product.collection || product.category || 'general'),
      tags: (product.tags || []).slice(0, 10),
      images: (product.images || []).slice(0, 8),
      sizes: (product.sizes || []).slice(0, 10),
      colors: (product.colors || []).slice(0, 10),
      status: product.status === 'active' ? 'active' : 'draft',
      featured: Boolean(product.featured),
      rating: Number(product.rating ?? 5),
      reviewCount: Number(product.reviewCount ?? 0),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, colPath, existingId), payload);
      return existingId;
    }
    const newId = randomId('prd');
    await setDoc(doc(db, colPath, newId), { ...payload, createdAt: serverTimestamp() });
    await logActivity(storeId, ownerId, 'Product added', payload.title, 'product');
    return newId;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, colPath);
  }
}

export async function deleteProduct(storeId: string, productId: string): Promise<void> {
  const path = `stores/${storeId}/products/${productId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Orders
export async function listOrders(storeId: string, ownerId: string): Promise<Order[]> {
  const path = `stores/${storeId}/orders`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getOrder(storeId: string, orderId: string): Promise<Order | null> {
  const path = `stores/${storeId}/orders/${orderId}`;
  try {
    const snap = await getDoc(doc(db, path));
    return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<Order, 'id'>) } : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createOrder(
  store: Store,
  payload: Omit<Order, 'id' | 'storeId' | 'ownerId' | 'orderNumber' | 'createdAt' | 'updatedAt'>,
): Promise<Order> {
  const orderNumber = `#${Math.floor(1000 + Math.random() * 9000)}`;
  if (store.isDemo) {
    return {
      id: randomId('demo_ord'),
      storeId: store.id,
      ownerId: store.ownerId,
      orderNumber,
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
  const orderId = randomId('ord');
  const path = `stores/${store.id}/orders/${orderId}`;
  const fullOrder = {
    ...payload,
    storeId: store.id,
    ownerId: store.ownerId,
    orderNumber,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), fullOrder);
    return { id: orderId, ...fullOrder };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateOrderStatus(
  storeId: string,
  orderId: string,
  fulfillmentStatus: FulfillmentStatus,
  paymentStatus?: PaymentStatus,
  notes?: string,
): Promise<void> {
  const path = `stores/${storeId}/orders/${orderId}`;
  try {
    const patch: Record<string, unknown> = {
      fulfillmentStatus,
      updatedAt: serverTimestamp(),
    };
    if (paymentStatus) patch.paymentStatus = paymentStatus;
    if (typeof notes === 'string') patch.notes = notes.slice(0, 1000);
    await updateDoc(doc(db, path), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Customers
export async function listCustomers(storeId: string, ownerId: string): Promise<Customer[]> {
  const path = `stores/${storeId}/customers`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCustomer(
  storeId: string,
  ownerId: string,
  customer: Partial<Customer> & { name: string; email: string },
  existingId?: string,
): Promise<string> {
  const colPath = `stores/${storeId}/customers`;
  try {
    const payload = {
      storeId,
      ownerId,
      name: customer.name.trim().slice(0, 140),
      email: customer.email.trim().toLowerCase().slice(0, 200),
      phone: (customer.phone || '').slice(0, 40),
      address: (customer.address || '').slice(0, 300),
      segment: customer.segment || 'New',
      notes: (customer.notes || '').slice(0, 1000),
      ordersCount: Number(customer.ordersCount ?? 0),
      totalSpent: Number(customer.totalSpent ?? 0),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, colPath, existingId), payload);
      return existingId;
    }
    const id = randomId('cus');
    await setDoc(doc(db, colPath, id), { ...payload, createdAt: serverTimestamp() });
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, colPath);
  }
}

// Discounts (keyed by uppercase code for single-get storefront validation)
export async function listDiscounts(storeId: string, ownerId: string): Promise<Discount[]> {
  const path = `stores/${storeId}/discounts`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Discount, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function validateDiscountCode(store: Store, rawCode: string): Promise<Discount | null> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (code.length < 2) return null;
  if (store.isDemo) {
    return code === DEMO_DISCOUNT.code ? DEMO_DISCOUNT : null;
  }
  const path = `stores/${store.id}/discounts/${code}`;
  try {
    const snap = await getDoc(doc(db, path));
    if (!snap.exists()) return null;
    const discount = { id: snap.id, ...(snap.data() as Omit<Discount, 'id'>) };
    if (!discount.active) return null;
    if (discount.expiresAt && Date.parse(discount.expiresAt) < Date.now()) return null;
    if (discount.usageLimit > 0 && discount.usageCount >= discount.usageLimit) return null;
    return discount;
  } catch {
    return null;
  }
}

export async function saveDiscount(
  storeId: string,
  ownerId: string,
  discount: Omit<Discount, 'id' | 'storeId' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const code = discount.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
  if (code.length < 2) throw new Error('Coupon code must contain at least 2 letters or numbers.');
  const path = `stores/${storeId}/discounts/${code}`;
  try {
    const ref = doc(db, path);
    const snap = await getDoc(ref);
    const payload = {
      storeId,
      ownerId,
      code,
      type: discount.type,
      value: Math.max(0, Number(discount.value) || 0),
      minOrderAmount: Math.max(0, Number(discount.minOrderAmount) || 0),
      usageLimit: Math.max(0, Math.floor(Number(discount.usageLimit) || 0)),
      usageCount: Math.max(0, Math.floor(Number(discount.usageCount) || 0)),
      expiresAt: discount.expiresAt || '',
      active: Boolean(discount.active),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      await logActivity(storeId, ownerId, 'Discount created', code, 'discount');
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDiscount(storeId: string, code: string): Promise<void> {
  const path = `stores/${storeId}/discounts/${code}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Campaigns
export async function listCampaigns(storeId: string, ownerId: string): Promise<Campaign[]> {
  const path = `stores/${storeId}/campaigns`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Campaign, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createCampaign(
  storeId: string,
  ownerId: string,
  input: Pick<Campaign, 'name' | 'channel' | 'subject' | 'segment' | 'status'>,
): Promise<void> {
  const id = randomId('cmp');
  const path = `stores/${storeId}/campaigns/${id}`;
  try {
    await setDoc(doc(db, path), {
      storeId,
      ownerId,
      name: input.name.trim().slice(0, 140),
      channel: input.channel,
      subject: input.subject.trim().slice(0, 200),
      segment: input.segment.trim().slice(0, 60) || 'All Customers',
      status: input.status,
      sentCount: input.status === 'active' ? 1 : 0,
      openRate: 0,
      revenue: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Reviews
export async function addReview(
  storeId: string,
  input: Omit<Review, 'id' | 'storeId' | 'createdAt'>,
): Promise<void> {
  const id = randomId('rev');
  const path = `stores/${storeId}/reviews/${id}`;
  try {
    await setDoc(doc(db, path), {
      storeId,
      productId: input.productId,
      authorUid: input.authorUid,
      authorName: input.authorName.trim().slice(0, 100),
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      title: input.title.trim().slice(0, 140),
      body: input.body.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Activities
export async function listActivities(storeId: string, ownerId: string): Promise<Activity[]> {
  const path = `stores/${storeId}/activities`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      orderBy('createdAt', 'desc'),
      limit(15),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Activity, 'id'>) }));
  } catch {
    return [];
  }
}

export async function logActivity(
  storeId: string,
  ownerId: string,
  title: string,
  detail: string,
  category: Activity['category'],
): Promise<void> {
  try {
    await addDoc(collection(db, 'stores', storeId, 'activities'), {
      storeId,
      ownerId,
      title: title.slice(0, 160),
      detail: detail.slice(0, 300),
      category,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking secondary audit entry
  }
}

// Image upload to Express backend with Firebase Bearer token
export async function uploadImageFile(file: File): Promise<string> {
  if (!auth.currentUser) throw new Error('Sign in required to upload images.');
  if (file.size > 2_000_000) throw new Error('Image must be 2 MB or smaller.');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
  const token = await auth.currentUser.getIdToken();
  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl }),
  });
  const body = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !body.url) {
    throw new Error(body.error || 'Image upload failed.');
  }
  return body.url;
}
