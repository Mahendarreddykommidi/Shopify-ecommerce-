export type ThemeId = 'minimal-fashion' | 'modern-electronics' | 'premium-beauty';
export type ButtonRadius = 'none' | 'md' | 'full';
export type BusinessCategory =
  | 'Fashion'
  | 'Electronics'
  | 'Beauty'
  | 'Home and Living'
  | 'Grocery'
  | 'Sports'
  | 'Other';

export type SectionType =
  | 'hero'
  | 'featured_products'
  | 'collections'
  | 'promo_banner'
  | 'testimonials'
  | 'newsletter';

export interface StoreSection {
  id: string;
  type: SectionType;
  enabled: boolean;
  heading: string;
  subheading: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  alignment?: 'left' | 'center';
  backgroundTone?: 'light' | 'dark' | 'soft';
}

export interface StoreNavLink {
  label: string;
  href: string;
}

export interface StorePage {
  slug: string;
  title: string;
  content: string;
  published: boolean;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  category: BusinessCategory;
  country: string;
  currency: string;
  logoUrl: string;
  customDomain: string;
  isPublished: boolean;
  themeId: ThemeId;
  brandColor: string;
  accentColor: string;
  fontDisplay: 'serif' | 'display';
  fontBody: 'sans';
  buttonRadius: ButtonRadius;
  announcementEnabled: boolean;
  announcementText: string;
  navLinks: StoreNavLink[];
  footerText: string;
  footerLinks: StoreNavLink[];
  sections: StoreSection[];
  pages: StorePage[];
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface ShippingMethod {
  id: string;
  name: string;
  price: number;
  estimatedDays: string;
}

export interface StaffMember {
  name: string;
  email: string;
  role: 'Owner' | 'Manager' | 'Staff';
}

export interface StoreSettings {
  ownerId: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  taxRate: number;
  taxIncluded: boolean;
  shippingMethods: ShippingMethod[];
  razorpayEnabled: boolean;
  stripeEnabled: boolean;
  codEnabled: boolean;
  checkoutRequirePhone: boolean;
  customerAccountsEnabled: boolean;
  notificationsEnabled: boolean;
  staffMembers: StaffMember[];
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  storeId: string;
  ownerId: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  sku: string;
  barcode: string;
  inventory: number;
  category: string;
  collection: string;
  tags: string[];
  images: string[];
  sizes: string[];
  colors: string[];
  status: 'active' | 'draft';
  featured: boolean;
  rating: number;
  reviewCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Address {
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  productId: string;
  title: string;
  slug: string;
  variantLabel: string;
  sku: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export type FulfillmentStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type PaymentMethod = 'razorpay' | 'stripe' | 'cod';

export interface Order {
  id: string;
  storeId: string;
  ownerId: string;
  orderNumber: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Address;
  billingAddress: Address;
  deliveryMethod: string;
  subtotal: number;
  shippingCost: number;
  discountCode: string;
  discountAmount: number;
  taxAmount: number;
  total: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  fulfillmentStatus: FulfillmentStatus;
  items: OrderItem[];
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  id: string;
  storeId: string;
  ownerId: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  segment: 'VIP' | 'Returning' | 'New' | 'At Risk';
  notes: string;
  ordersCount: number;
  totalSpent: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Discount {
  id: string;
  storeId: string;
  ownerId: string;
  code: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number;
  minOrderAmount: number;
  usageLimit: number;
  usageCount: number;
  expiresAt: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Campaign {
  id: string;
  storeId: string;
  ownerId: string;
  name: string;
  channel: 'email' | 'banner' | 'discount';
  subject: string;
  segment: string;
  status: 'draft' | 'scheduled' | 'active' | 'completed';
  sentCount: number;
  openRate: number;
  revenue: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  storeId: string;
  productId: string;
  authorUid: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  createdAt?: unknown;
}

export interface Activity {
  id: string;
  storeId: string;
  ownerId: string;
  title: string;
  detail: string;
  category: 'order' | 'product' | 'discount' | 'storefront' | 'customer';
  createdAt?: unknown;
}

export interface CartItem {
  key: string;
  productId: string;
  title: string;
  slug: string;
  price: number;
  imageUrl: string;
  size: string;
  color: string;
  sku: string;
  quantity: number;
}
