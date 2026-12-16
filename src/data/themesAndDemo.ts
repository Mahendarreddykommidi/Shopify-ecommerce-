import type {
  BusinessCategory,
  ButtonRadius,
  Discount,
  Product,
  Review,
  ShippingMethod,
  Store,
  StoreSection,
  ThemeId,
} from '../types/commerce';

export const STUDIO_ASSETS = {
  fashionHero: '/src/assets/images/hero_fashion_atelier_1797403723353.jpg',
  electronicsHero: '/src/assets/images/hero_electronics_desk_1797403722871.jpg',
  beautyHero: '/src/assets/images/hero_beauty_botanical_1797403723530.jpg',
  woolCoat: '/src/assets/images/product_wool_coat_1797403724133.jpg',
  leatherTote: '/src/assets/images/product_leather_tote_1797403725544.jpg',
  merinoKnit: '/src/assets/images/product_merino_knit_1797403726196.jpg',
} as const;

export const STUDIO_GALLERY = [
  { label: 'Atelier Lookbook Hero', url: STUDIO_ASSETS.fashionHero },
  { label: 'Audio Hardware Hero', url: STUDIO_ASSETS.electronicsHero },
  { label: 'Botanical Skincare Hero', url: STUDIO_ASSETS.beautyHero },
  { label: 'Tailored Wool Overcoat', url: STUDIO_ASSETS.woolCoat },
  { label: 'Structured Leather Tote', url: STUDIO_ASSETS.leatherTote },
  { label: 'Heavyweight Merino Knit', url: STUDIO_ASSETS.merinoKnit },
];

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
  'Fashion',
  'Electronics',
  'Beauty',
  'Home and Living',
  'Grocery',
  'Sports',
  'Other',
];

export const COUNTRIES_CURRENCIES = [
  { country: 'United States', currency: 'USD', symbol: '$' },
  { country: 'India', currency: 'INR', symbol: '₹' },
  { country: 'United Kingdom', currency: 'GBP', symbol: '£' },
  { country: 'European Union', currency: 'EUR', symbol: '€' },
  { country: 'Canada', currency: 'CAD', symbol: 'CA$' },
  { country: 'Australia', currency: 'AUD', symbol: 'A$' },
  { country: 'Singapore', currency: 'SGD', symbol: 'S$' },
];

export const DEFAULT_SHIPPING_METHODS: ShippingMethod[] = [
  { id: 'standard', name: 'Standard Shipping', price: 0, estimatedDays: '4–6 business days' },
  { id: 'express', name: 'Express Courier', price: 18, estimatedDays: '1–2 business days' },
];

export interface ThemePreset {
  id: ThemeId;
  name: string;
  category: string;
  description: string;
  previewImage: string;
  canvasBg: string;
  surfaceBg: string;
  inkColor: string;
  mutedColor: string;
  borderColor: string;
  brandColor: string;
  accentColor: string;
  fontDisplay: 'serif' | 'display';
  buttonRadius: ButtonRadius;
  defaultAnnouncement: string;
  defaultSections: StoreSection[];
}

export const THEME_PRESETS: Record<ThemeId, ThemePreset> = {
  'minimal-fashion': {
    id: 'minimal-fashion',
    name: 'Minimal Fashion Store',
    category: 'Apparel & Accessories',
    description: 'Editorial serif typography, generous chalk whitespace, and quiet gallery framing built for lookbooks and seasonal capsules.',
    previewImage: STUDIO_ASSETS.fashionHero,
    canvasBg: '#FAF9F7',
    surfaceBg: '#FFFFFF',
    inkColor: '#18181B',
    mutedColor: '#52525B',
    borderColor: '#E4E2DD',
    brandColor: '#18181B',
    accentColor: '#18181B',
    fontDisplay: 'serif',
    buttonRadius: 'none',
    defaultAnnouncement: 'Complimentary express shipping on orders over $250',
    defaultSections: [
      {
        id: 'sec-hero',
        type: 'hero',
        enabled: true,
        heading: 'Quiet tailoring for colder months',
        subheading: 'Double-faced Italian wool, vegetable-tanned leather, and heavyweight merino produced in small numbered runs.',
        ctaLabel: 'Shop the collection',
        ctaHref: 'products',
        imageUrl: STUDIO_ASSETS.fashionHero,
        alignment: 'left',
        backgroundTone: 'dark',
      },
      {
        id: 'sec-featured',
        type: 'featured_products',
        enabled: true,
        heading: 'Selected arrivals',
        subheading: 'Core silhouettes cut from natural fibers.',
        ctaLabel: 'View all products',
        ctaHref: 'products',
        imageUrl: '',
        backgroundTone: 'light',
      },
      {
        id: 'sec-collections',
        type: 'collections',
        enabled: true,
        heading: 'Browse by category',
        subheading: 'Curated departments for everyday dressing.',
        ctaLabel: 'Explore',
        ctaHref: 'products',
        imageUrl: STUDIO_ASSETS.woolCoat,
        backgroundTone: 'soft',
      },
      {
        id: 'sec-promo',
        type: 'promo_banner',
        enabled: true,
        heading: 'Use code WELCOME15 on your first order',
        subheading: 'Crafted in family-owned mills across northern Italy and Portugal with transparent material provenance.',
        ctaLabel: 'Read our story',
        ctaHref: 'products',
        imageUrl: STUDIO_ASSETS.merinoKnit,
        backgroundTone: 'light',
      },
      {
        id: 'sec-newsletter',
        type: 'newsletter',
        enabled: true,
        heading: 'Private release notes',
        subheading: 'Receive early access to seasonal capsules and restocks. No clutter, one note a month.',
        ctaLabel: 'Subscribe',
        ctaHref: '',
        imageUrl: '',
        backgroundTone: 'soft',
      },
    ],
  },
  'modern-electronics': {
    id: 'modern-electronics',
    name: 'Modern Electronics Store',
    category: 'Audio & Hardware',
    description: 'Precision geometric grotesque headings, sharp dark-slate contrast, and disciplined cobalt actions engineered for flagship hardware.',
    previewImage: STUDIO_ASSETS.electronicsHero,
    canvasBg: '#F4F5F7',
    surfaceBg: '#FFFFFF',
    inkColor: '#0D0F12',
    mutedColor: '#4B5563',
    borderColor: '#D9DDE3',
    brandColor: '#0D0F12',
    accentColor: '#1D4ED8',
    fontDisplay: 'display',
    buttonRadius: 'md',
    defaultAnnouncement: 'Two-year hardware warranty included on every direct order',
    defaultSections: [
      {
        id: 'sec-hero',
        type: 'hero',
        enabled: true,
        heading: 'Reference sound, machined to last',
        subheading: 'Anodized aluminum wireless headphones and balanced desktop amplification tuned for studio clarity.',
        ctaLabel: 'Explore hardware',
        ctaHref: 'products',
        imageUrl: STUDIO_ASSETS.electronicsHero,
        alignment: 'left',
        backgroundTone: 'dark',
      },
      {
        id: 'sec-featured',
        type: 'featured_products',
        enabled: true,
        heading: 'Featured systems',
        subheading: 'Engineered components ready to ship today.',
        ctaLabel: 'All hardware',
        ctaHref: 'products',
        imageUrl: '',
        backgroundTone: 'light',
      },
      {
        id: 'sec-promo',
        type: 'promo_banner',
        enabled: true,
        heading: 'Designed for zero-fatigue listening',
        subheading: 'Custom 50mm beryllium-coated drivers paired with CNC-milled enclosures and replaceable ear cushions.',
        ctaLabel: 'Shop audio',
        ctaHref: 'products',
        imageUrl: STUDIO_ASSETS.electronicsHero,
        backgroundTone: 'dark',
      },
      {
        id: 'sec-testimonials',
        type: 'testimonials',
        enabled: true,
        heading: 'Trusted in working studios',
        subheading: 'Verified feedback from mastering engineers and industrial designers.',
        ctaLabel: '',
        ctaHref: '',
        imageUrl: '',
        backgroundTone: 'light',
      },
      {
        id: 'sec-newsletter',
        type: 'newsletter',
        enabled: true,
        heading: 'Firmware & launch dispatches',
        subheading: 'Get notified when limited anodized finishes and firmware updates ship.',
        ctaLabel: 'Join list',
        ctaHref: '',
        imageUrl: '',
        backgroundTone: 'soft',
      },
    ],
  },
  'premium-beauty': {
    id: 'premium-beauty',
    name: 'Premium Beauty Store',
    category: 'Skincare & Apothecary',
    description: 'Warm alabaster grounds, botanical olive accents, and restrained editorial serifs tailored for clean formulations.',
    previewImage: STUDIO_ASSETS.beautyHero,
    canvasBg: '#F7F5F2',
    surfaceBg: '#FFFFFF',
    inkColor: '#241E1B',
    mutedColor: '#665C55',
    borderColor: '#E5DFD7',
    brandColor: '#241E1B',
    accentColor: '#4A5D4E',
    fontDisplay: 'serif',
    buttonRadius: 'full',
    defaultAnnouncement: 'Complimentary travel sample trio with orders above $90',
    defaultSections: [
      {
        id: 'sec-hero',
        type: 'hero',
        enabled: true,
        heading: 'Barrier care rooted in botanical calm',
        subheading: 'Cold-pressed seed oils, stabilized vitamin C, and ceramide emulsions formulated without synthetic fragrance.',
        ctaLabel: 'Shop formulations',
        ctaHref: 'products',
        imageUrl: STUDIO_ASSETS.beautyHero,
        alignment: 'left',
        backgroundTone: 'dark',
      },
      {
        id: 'sec-featured',
        type: 'featured_products',
        enabled: true,
        heading: 'Daily essentials',
        subheading: 'Small-batch formulas housed in recyclable amber glass.',
        ctaLabel: 'Browse full line',
        ctaHref: 'products',
        imageUrl: '',
        backgroundTone: 'light',
      },
      {
        id: 'sec-collections',
        type: 'collections',
        enabled: true,
        heading: 'Build your ritual',
        subheading: 'Targeted steps for morning and evening.',
        ctaLabel: 'View ritual',
        ctaHref: 'products',
        imageUrl: STUDIO_ASSETS.beautyHero,
        backgroundTone: 'soft',
      },
      {
        id: 'sec-newsletter',
        type: 'newsletter',
        enabled: true,
        heading: 'The formulation journal',
        subheading: 'Seasonal skin guides and 15% off your first ritual with code WELCOME15.',
        ctaLabel: 'Subscribe',
        ctaHref: '',
        imageUrl: '',
        backgroundTone: 'light',
      },
    ],
  },
};

export const THEME_LIST = Object.values(THEME_PRESETS);

export const DEMO_DISCOUNT: Discount = {
  id: 'WELCOME15',
  storeId: 'demo',
  ownerId: 'demo',
  code: 'WELCOME15',
  type: 'percentage',
  value: 15,
  minOrderAmount: 0,
  usageLimit: 1000,
  usageCount: 42,
  expiresAt: '2027-12-31',
  active: true,
};

export const DEMO_STORES: Record<string, { store: Store; products: Product[]; reviews: Review[] }> = {
  'atelier-nori': {
    store: {
      id: 'demo-atelier-nori',
      ownerId: 'demo',
      name: 'Atelier Nori',
      slug: 'atelier-nori',
      category: 'Fashion',
      country: 'United States',
      currency: 'USD',
      logoUrl: '',
      customDomain: 'ateliernori.com',
      isPublished: true,
      themeId: 'minimal-fashion',
      brandColor: '#18181B',
      accentColor: '#18181B',
      fontDisplay: 'serif',
      fontBody: 'sans',
      buttonRadius: 'none',
      announcementEnabled: true,
      announcementText: 'Complimentary express shipping on orders over $250 · Code WELCOME15 for 15% off',
      navLinks: [
        { label: 'Shop All', href: 'products' },
        { label: 'Outerwear', href: 'collections/outerwear' },
        { label: 'Knitwear', href: 'collections/knitwear' },
        { label: 'Leather', href: 'collections/leather' },
      ],
      footerText: 'Designed in Copenhagen. Responsibly milled in Italy and Portugal.',
      footerLinks: [
        { label: 'All Products', href: 'products' },
        { label: 'Outerwear', href: 'collections/outerwear' },
        { label: 'Cart', href: 'cart' },
      ],
      sections: THEME_PRESETS['minimal-fashion'].defaultSections,
      pages: [
        {
          slug: 'about',
          title: 'Our Atelier',
          content: 'Atelier Nori produces restrained architectural garments in limited batches alongside third-generation European textile mills.',
          published: true,
        },
        {
          slug: 'shipping',
          title: 'Shipping & Returns',
          content: 'Orders dispatch within 24 hours from our regional hubs with 30-day complimentary returns.',
          published: true,
        },
      ],
      isDemo: true,
    },
    products: [
      {
        id: 'prod-nori-1',
        storeId: 'demo-atelier-nori',
        ownerId: 'demo',
        title: 'Double-Breasted Wool Overcoat',
        slug: 'double-breasted-wool-overcoat',
        description:
          'Tailored from 680gsm Italian virgin wool-blend herringbone with softly structured shoulders, horn buttons, and full cupro lining. Cut slightly relaxed to layer cleanly over chunky knitwear.',
        price: 490,
        compareAtPrice: 560,
        sku: 'AN-OW-001',
        barcode: '8901234000101',
        inventory: 18,
        category: 'Outerwear',
        collection: 'outerwear',
        tags: ['Wool', 'Winter', 'Tailoring'],
        images: [STUDIO_ASSETS.woolCoat, STUDIO_ASSETS.fashionHero],
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: ['Charcoal', 'Oatmeal'],
        status: 'active',
        featured: true,
        rating: 4.9,
        reviewCount: 28,
      },
      {
        id: 'prod-nori-2',
        storeId: 'demo-atelier-nori',
        ownerId: 'demo',
        title: 'Architectural Leather Tote',
        slug: 'architectural-leather-tote',
        description:
          'Constructed from full-grain vegetable-tanned Tuscan pebble leather with solid brushed brass rivets, hand-painted edges, and a structured base sized for a 16-inch laptop.',
        price: 340,
        compareAtPrice: null,
        sku: 'AN-BG-004',
        barcode: '8901234000102',
        inventory: 11,
        category: 'Leather',
        collection: 'leather',
        tags: ['Leather', 'Carry', 'Everyday'],
        images: [STUDIO_ASSETS.leatherTote, STUDIO_ASSETS.fashionHero],
        sizes: ['One Size'],
        colors: ['Espresso', 'Black'],
        status: 'active',
        featured: true,
        rating: 4.8,
        reviewCount: 19,
      },
      {
        id: 'prod-nori-3',
        storeId: 'demo-atelier-nori',
        ownerId: 'demo',
        title: 'Heavyweight Merino Crewneck',
        slug: 'heavyweight-merino-crewneck',
        description:
          'Five-gauge ribbed fisherman crewneck spun from traceable extra-fine Australian merino wool. Finished with a double-linked collar that holds its shape season after season.',
        price: 215,
        compareAtPrice: 245,
        sku: 'AN-KN-009',
        barcode: '8901234000103',
        inventory: 34,
        category: 'Knitwear',
        collection: 'knitwear',
        tags: ['Merino', 'Knitwear', 'Essential'],
        images: [STUDIO_ASSETS.merinoKnit, STUDIO_ASSETS.fashionHero],
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: ['Oatmeal', 'Deep Slate'],
        status: 'active',
        featured: true,
        rating: 4.9,
        reviewCount: 41,
      },
    ],
    reviews: [
      {
        id: 'rev-1',
        storeId: 'demo-atelier-nori',
        productId: 'prod-nori-1',
        authorUid: 'demo-u1',
        authorName: 'Claire Bennett',
        rating: 5,
        title: 'Impeccable drape and weight',
        body: 'The herringbone wool feels substantial without pulling on the shoulders. Fits smoothly over a heavy knit in my usual size.',
        createdAt: '2026-11-22T10:00:00Z',
      },
      {
        id: 'rev-2',
        storeId: 'demo-atelier-nori',
        productId: 'prod-nori-3',
        authorUid: 'demo-u2',
        authorName: 'Henrik Lindholm',
        rating: 5,
        title: 'Warm without bulk',
        body: 'Ordered the oatmeal colorway first and immediately came back for deep slate. Zero pilling after a full month of wear.',
        createdAt: '2026-12-03T14:30:00Z',
      },
    ],
  },
  'krono-audio': {
    store: {
      id: 'demo-krono-audio',
      ownerId: 'demo',
      name: 'Krono Audio',
      slug: 'krono-audio',
      category: 'Electronics',
      country: 'United States',
      currency: 'USD',
      logoUrl: '',
      customDomain: 'kronoaudio.io',
      isPublished: true,
      themeId: 'modern-electronics',
      brandColor: '#0D0F12',
      accentColor: '#1D4ED8',
      fontDisplay: 'display',
      fontBody: 'sans',
      buttonRadius: 'md',
      announcementEnabled: true,
      announcementText: 'Two-year warranty & 30-day studio audition on every direct order',
      navLinks: [
        { label: 'All Hardware', href: 'products' },
        { label: 'Headphones', href: 'collections/headphones' },
        { label: 'Amplifiers', href: 'collections/amplifiers' },
        { label: 'Accessories', href: 'collections/accessories' },
      ],
      footerText: 'Precision acoustic instruments engineered in Munich.',
      footerLinks: [
        { label: 'Shop Hardware', href: 'products' },
        { label: 'Cart', href: 'cart' },
      ],
      sections: THEME_PRESETS['modern-electronics'].defaultSections,
      pages: [
        {
          slug: 'about',
          title: 'Engineering',
          content: 'Krono builds repairable reference audio hardware using bead-blasted aluminum and discrete analog output stages.',
          published: true,
        },
      ],
      isDemo: true,
    },
    products: [
      {
        id: 'prod-krono-1',
        storeId: 'demo-krono-audio',
        ownerId: 'demo',
        title: 'Nova 1 Reference Headphones',
        slug: 'nova-1-reference-headphones',
        description:
          'Closed-back wireless and USB-C studio monitor headphones with CNC-milled anodized aluminum earcups, 50mm beryllium-coated drivers, and 45-hour battery endurance.',
        price: 549,
        compareAtPrice: 599,
        sku: 'KR-HP-101',
        barcode: '8901234000201',
        inventory: 22,
        category: 'Headphones',
        collection: 'headphones',
        tags: ['Audio', 'Wireless', 'Studio'],
        images: [STUDIO_ASSETS.electronicsHero],
        sizes: ['Standard'],
        colors: ['Graphite', 'Raw Silver'],
        status: 'active',
        featured: true,
        rating: 4.9,
        reviewCount: 64,
      },
      {
        id: 'prod-krono-2',
        storeId: 'demo-krono-audio',
        ownerId: 'demo',
        title: 'AMP-X1 Desktop DAC & Amp',
        slug: 'amp-x1-desktop-dac',
        description:
          'Balanced Class-A headphone amplifier paired with a 32-bit/768kHz dual-mono DAC. Features USB-C, optical, and stepped aluminum volume attenuation.',
        price: 420,
        compareAtPrice: null,
        sku: 'KR-AM-204',
        barcode: '8901234000202',
        inventory: 9,
        category: 'Amplifiers',
        collection: 'amplifiers',
        tags: ['DAC', 'Desktop', 'Hi-Res'],
        images: [STUDIO_ASSETS.electronicsHero],
        sizes: ['110V-240V'],
        colors: ['Brushed Silver'],
        status: 'active',
        featured: true,
        rating: 4.8,
        reviewCount: 31,
      },
      {
        id: 'prod-krono-3',
        storeId: 'demo-krono-audio',
        ownerId: 'demo',
        title: 'Balanced Braided Carry Kit',
        slug: 'balanced-braided-carry-kit',
        description:
          'Full-grain protective travel tote paired with an oxygen-free braided 4.4mm balanced audio interconnect.',
        price: 165,
        compareAtPrice: 190,
        sku: 'KR-AC-309',
        barcode: '8901234000203',
        inventory: 40,
        category: 'Accessories',
        collection: 'accessories',
        tags: ['Travel', 'Cable'],
        images: [STUDIO_ASSETS.leatherTote],
        sizes: ['1.5m', '2.5m'],
        colors: ['Espresso'],
        status: 'active',
        featured: true,
        rating: 4.7,
        reviewCount: 14,
      },
    ],
    reviews: [],
  },
  'solis-botanicals': {
    store: {
      id: 'demo-solis-botanicals',
      ownerId: 'demo',
      name: 'Solis Botanicals',
      slug: 'solis-botanicals',
      category: 'Beauty',
      country: 'United States',
      currency: 'USD',
      logoUrl: '',
      customDomain: 'solisbotanicals.co',
      isPublished: true,
      themeId: 'premium-beauty',
      brandColor: '#241E1B',
      accentColor: '#4A5D4E',
      fontDisplay: 'serif',
      fontBody: 'sans',
      buttonRadius: 'full',
      announcementEnabled: true,
      announcementText: 'Free travel ritual kit on orders above $90 · Save 15% with WELCOME15',
      navLinks: [
        { label: 'Shop All', href: 'products' },
        { label: 'Serums', href: 'collections/serums' },
        { label: 'Moisturizers', href: 'collections/moisturizers' },
        { label: 'Sets', href: 'collections/sets' },
      ],
      footerText: 'Dermatologist-tested botanical skincare bottled in recyclable amber glass.',
      footerLinks: [
        { label: 'Formulations', href: 'products' },
        { label: 'Cart', href: 'cart' },
      ],
      sections: THEME_PRESETS['premium-beauty'].defaultSections,
      pages: [],
      isDemo: true,
    },
    products: [
      {
        id: 'prod-solis-1',
        storeId: 'demo-solis-botanicals',
        ownerId: 'demo',
        title: 'Amber Renewal Facial Serum',
        slug: 'amber-renewal-facial-serum',
        description:
          'Concentrated evening oil-serum blending cold-pressed sea buckthorn, squalane, and bakuchiol to restore luminosity without irritation.',
        price: 78,
        compareAtPrice: null,
        sku: 'SB-SR-01',
        barcode: '8901234000301',
        inventory: 64,
        category: 'Serums',
        collection: 'serums',
        tags: ['Serum', 'Night Care', 'Vegan'],
        images: [STUDIO_ASSETS.beautyHero],
        sizes: ['30ml', '50ml'],
        colors: ['Amber Glass'],
        status: 'active',
        featured: true,
        rating: 4.9,
        reviewCount: 87,
      },
      {
        id: 'prod-solis-2',
        storeId: 'demo-solis-botanicals',
        ownerId: 'demo',
        title: 'Ceramide Barrier Cloud Cream',
        slug: 'ceramide-barrier-cloud-cream',
        description:
          'Whipped bio-identical ceramide and oat beta-glucan moisturizer engineered to seal in hydration for up to 48 hours.',
        price: 64,
        compareAtPrice: 72,
        sku: 'SB-MO-02',
        barcode: '8901234000302',
        inventory: 47,
        category: 'Moisturizers',
        collection: 'moisturizers',
        tags: ['Hydration', 'Fragrance-Free'],
        images: [STUDIO_ASSETS.beautyHero],
        sizes: ['50ml', '100ml'],
        colors: ['Frosted Glass'],
        status: 'active',
        featured: true,
        rating: 4.8,
        reviewCount: 52,
      },
      {
        id: 'prod-solis-3',
        storeId: 'demo-solis-botanicals',
        ownerId: 'demo',
        title: 'Complete Evening Ritual Set',
        slug: 'complete-evening-ritual-set',
        description:
          'Full-size Amber Renewal Serum, Ceramide Barrier Cream, and carved stone botanical blending bowl in gift-ready linen packaging.',
        price: 132,
        compareAtPrice: 158,
        sku: 'SB-ST-03',
        barcode: '8901234000303',
        inventory: 19,
        category: 'Sets',
        collection: 'sets',
        tags: ['Gift Set', 'Bestseller'],
        images: [STUDIO_ASSETS.beautyHero],
        sizes: ['3-Piece Set'],
        colors: ['Alabaster'],
        status: 'active',
        featured: true,
        rating: 5.0,
        reviewCount: 23,
      },
    ],
    reviews: [],
  },
};

export function formatMoney(amount: number, currency = 'USD'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: currency === 'INR' && Number.isInteger(safeAmount) ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${currency.toUpperCase()} ${safeAmount.toFixed(2)}`;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function safeUrl(raw: string | undefined | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return '';
  }
  return '';
}

export function radiusClass(radius: ButtonRadius): string {
  if (radius === 'none') return 'rounded-none';
  if (radius === 'full') return 'rounded-full';
  return 'rounded-lg';
}

export function toMillis(value: unknown): number {
  if (!value) return Date.now();
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const t = Date.parse(value);
    return Number.isNaN(t) ? Date.now() : t;
  }
  if (typeof value === 'object' && value !== null) {
    const maybe = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  }
  return Date.now();
}

export function formatDateShort(value: unknown): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(toMillis(value)));
}
