-- Kestrel Commerce — Normalized Multi-Tenant PostgreSQL / Supabase Migration
-- Run inside the Supabase SQL Editor or via `supabase db push`.
-- Note: The live app in this workspace is wired to Firebase Firestore + Auth;
-- this migration provides the complete relational equivalent with RLS policies.

create extension if not exists "pgcrypto";

-- 1. Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Stores (tenants)
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  category text not null default 'Fashion',
  country text not null default 'US',
  currency text not null default 'USD',
  logo_url text,
  custom_domain text unique,
  theme_id text not null default 'minimal-fashion',
  brand_color text not null default '#18181B',
  accent_color text not null default '#0F6B4B',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Store Members (RBAC)
create table if not exists public.store_members (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'staff', 'fulfillment')),
  created_at timestamptz not null default now(),
  unique (store_id, user_id)
);

-- 4. Store Settings (private merchant configuration, never store payment secrets)
create table if not exists public.store_settings (
  store_id uuid primary key references public.stores(id) on delete cascade,
  support_email text,
  support_phone text,
  address_json jsonb not null default '{}'::jsonb,
  tax_rate numeric(5,2) not null default 0,
  tax_included boolean not null default false,
  razorpay_enabled boolean not null default false,
  stripe_enabled boolean not null default false,
  cod_enabled boolean not null default true,
  checkout_require_phone boolean not null default true,
  notifications_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 5. Categories & Collections
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  unique (store_id, slug)
);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  title text not null,
  slug text not null,
  description text,
  image_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (store_id, slug)
);

-- 6. Products, Images, Variants
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  collection_id uuid references public.collections(id) on delete set null,
  title text not null,
  slug text not null,
  description text not null default '',
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= 0),
  sku text,
  barcode text,
  inventory_quantity integer not null default 0 check (inventory_quantity >= 0),
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, slug)
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt_text text default '',
  position integer not null default 0
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  size text,
  color text,
  sku text,
  price numeric(12,2) check (price is null or price >= 0),
  inventory_quantity integer not null default 0 check (inventory_quantity >= 0)
);

-- 7. Customers & Addresses
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  segment text not null default 'New',
  notes text default '',
  orders_count integer not null default 0,
  total_spent numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (store_id, email)
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  postal_code text not null,
  country text not null,
  is_default boolean not null default false
);

-- 8. Shipping Methods & Discounts
create table if not exists public.shipping_methods (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null default 0,
  estimated_days text not null default '3-5 business days',
  active boolean not null default true
);

create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  code text not null,
  discount_type text not null check (discount_type in ('percentage', 'fixed', 'free_shipping')),
  value numeric(10,2) not null check (value >= 0),
  min_order_amount numeric(10,2) not null default 0,
  usage_limit integer,
  usage_count integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (store_id, code)
);

-- 9. Orders, Order Items, Payments, Discount Usages
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  order_number text not null,
  customer_email text not null,
  customer_name text not null,
  shipping_address jsonb not null,
  billing_address jsonb not null,
  delivery_method text not null default 'Standard',
  subtotal numeric(12,2) not null,
  shipping_cost numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  tax_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  currency text not null default 'USD',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  fulfillment_status text not null default 'pending' check (fulfillment_status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, order_number)
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null,
  variant_label text,
  sku text,
  unit_price numeric(12,2) not null,
  quantity integer not null check (quantity > 0),
  image_url text
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'stripe', 'cod')),
  provider_payment_id text,
  provider_order_id text,
  amount numeric(12,2) not null,
  currency text not null,
  status text not null check (status in ('pending', 'verified', 'failed', 'refunded')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.discount_usages (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  discount_id uuid not null references public.discounts(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_email text not null,
  used_at timestamptz not null default now()
);

-- 10. Carts, Reviews, Themes, Pages, Sections, Inventory, Analytics
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  session_token text not null,
  customer_email text,
  updated_at timestamptz not null default now(),
  unique (store_id, session_token)
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_label text,
  quantity integer not null check (quantity > 0)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  title text not null default '',
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.themes (
  id text primary key,
  name text not null,
  description text not null,
  config jsonb not null
);

create table if not exists public.store_pages (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  title text not null,
  slug text not null,
  content text not null default '',
  is_published boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (store_id, slug)
);

create table if not exists public.store_sections (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  section_type text not null,
  position integer not null default 0,
  enabled boolean not null default true,
  settings jsonb not null default '{}'::jsonb
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  delta integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  event_type text not null,
  path text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_products_store_status on public.products(store_id, status);
create index if not exists idx_orders_store_created on public.orders(store_id, created_at desc);
create index if not exists idx_customers_store_email on public.customers(store_id, email);
create index if not exists idx_reviews_product on public.reviews(store_id, product_id);
create index if not exists idx_analytics_store_created on public.analytics_events(store_id, created_at desc);

-- Helper function for tenant membership
create or replace function public.is_store_member(target_store_id uuid)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.stores s where s.id = target_store_id and s.owner_id = auth.uid()
  ) or exists (
    select 1 from public.store_members m where m.store_id = target_store_id and m.user_id = auth.uid()
  );
$$;

-- Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.store_members enable row level security;
alter table public.store_settings enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.customers enable row level security;
alter table public.addresses enable row level security;
alter table public.shipping_methods enable row level security;
alter table public.discounts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.discount_usages enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.reviews enable row level security;
alter table public.store_pages enable row level security;
alter table public.store_sections enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.analytics_events enable row level security;

-- Core RLS Policies
create policy "profiles_self" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "stores_public_read" on public.stores for select using (is_published = true or public.is_store_member(id));
create policy "stores_owner_write" on public.stores for insert with check (owner_id = auth.uid());
create policy "stores_owner_update" on public.stores for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "products_public_read" on public.products for select using (status = 'active' or public.is_store_member(store_id));
create policy "products_member_write" on public.products for all using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
create policy "orders_member_all" on public.orders for all using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
create policy "customers_member_all" on public.customers for all using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
create policy "discounts_member_all" on public.discounts for all using (public.is_store_member(store_id)) with check (public.is_store_member(store_id));
