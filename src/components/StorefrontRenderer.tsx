import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  THEME_PRESETS,
  formatMoney,
  radiusClass,
  slugify,
} from '../data/themesAndDemo';
import { useAppStore } from '../store/useAppStore';
import { SmartImage } from './SmartImage';
import type { Product, Store, StoreSection } from '../types/commerce';

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      'Every piece arrived folded in unbleached cotton within two days. After a full winter season the structure and finish still read brand new.',
    name: 'Hannah Lindstrom',
    role: 'Architect, Studio Nord',
  },
  {
    quote:
      'Consistent sizing and transparent material specs cut our return rate in half when outfitting our entire design team.',
    name: 'David Okonkwo',
    role: 'Creative Director, Fieldwork',
  },
  {
    quote:
      'The checkout and dispatch tracking were effortless. Easily the cleanest direct-to-consumer store I have ordered from this year.',
    name: 'Priya Subramanian',
    role: 'Product Designer, Bengaluru',
  },
];

interface StorefrontRendererProps {
  store: Store;
  products: Product[];
  previewMode?: boolean;
  selectedSectionId?: string | null;
  onSelectSection?: (id: string) => void;
}

export function StorefrontRenderer({
  store,
  products,
  previewMode = false,
  selectedSectionId = null,
  onSelectSection,
}: StorefrontRendererProps) {
  const preset = THEME_PRESETS[store.themeId] || THEME_PRESETS['minimal-fashion'];
  const addToCart = useAppStore((s) => s.addToCart);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const displayFont = store.fontDisplay === 'serif' ? 'font-store-serif' : 'font-store-display';
  const btnRadius = radiusClass(store.buttonRadius);
  const accent = store.accentColor || preset.accentColor;

  const baseHref = (path: string) => {
    const clean = path.replace(/^\/+/, '');
    return clean ? `/store/${store.slug}/${clean}` : `/store/${store.slug}`;
  };

  const featuredProducts = useMemo(() => {
    const active = products.filter((p) => p.status === 'active');
    const flagged = active.filter((p) => p.featured);
    return (flagged.length >= 2 ? flagged : active).slice(0, 6);
  }, [products]);

  const collections = useMemo(() => {
    const map = new Map<string, { title: string; slug: string; image: string; count: number }>();
    products
      .filter((p) => p.status === 'active')
      .forEach((p) => {
        const title = p.category || 'Collection';
        const slug = slugify(p.collection || title);
        const prev = map.get(slug);
        if (prev) {
          prev.count += 1;
        } else {
          map.set(slug, { title, slug, image: p.images?.[0] || preset.previewImage, count: 1 });
        }
      });
    return Array.from(map.values()).slice(0, 3);
  }, [products, preset.previewImage]);

  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    if (previewMode) {
      toast('Quick add is active on the live storefront');
      return;
    }
    addToCart(store.slug, {
      productId: product.id,
      title: product.title,
      slug: product.slug,
      price: product.price,
      imageUrl: product.images?.[0] || '',
      size: product.sizes?.[0] || 'Standard',
      color: product.colors?.[0] || 'Default',
      sku: product.sku || '',
      quantity: 1,
    });
    toast.success(`Added ${product.title} to cart`);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
    toast.success('Subscribed to updates');
  };

  const wrapSection = (section: StoreSection, content: React.ReactNode) => {
    if (!section.enabled) return null;
    if (!previewMode) return <div key={section.id}>{content}</div>;
    const isSelected = selectedSectionId === section.id;
    return (
      <div
        key={section.id}
        role="button"
        tabIndex={0}
        onClick={() => onSelectSection?.(section.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onSelectSection?.(section.id);
        }}
        className={`relative cursor-pointer transition-all ${
          isSelected
            ? 'ring-2 ring-inset ring-[#0F6B4B]'
            : 'hover:ring-1 hover:ring-inset hover:ring-[#0F6B4B]/50'
        }`}
      >
        {content}
      </div>
    );
  };

  const ActionLink = ({
    to,
    label,
    inverted = false,
  }: {
    to: string;
    label: string;
    inverted?: boolean;
  }) => {
    if (!label) return null;
    const classes = `inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 whitespace-nowrap ${btnRadius}`;
    const style = inverted
      ? { backgroundColor: '#FFFFFF', color: '#111315' }
      : { backgroundColor: accent, color: '#FFFFFF' };
    if (previewMode) {
      return (
        <span className={classes} style={style}>
          {label}
          <ArrowRight className="w-4 h-4" />
        </span>
      );
    }
    return (
      <Link to={baseHref(to)} className={classes} style={style}>
        {label}
        <ArrowRight className="w-4 h-4" />
      </Link>
    );
  };

  return (
    <div style={{ backgroundColor: preset.canvasBg, color: preset.inkColor }}>
      {(store.sections || []).map((section) => {
        if (section.type === 'hero') {
          return wrapSection(
            section,
            <section className="relative min-h-[460px] lg:min-h-[580px] flex items-end bg-[#18181B] overflow-hidden">
              <SmartImage
                src={section.imageUrl || preset.previewImage}
                alt={section.heading || store.name}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />
              <div
                className={`relative w-full max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20 ${
                  section.alignment === 'center' ? 'text-center flex flex-col items-center' : ''
                }`}
              >
                <h1
                  className={`${displayFont} text-white text-[clamp(2.25rem,4.5vw,3.75rem)] font-medium leading-[1.08] tracking-[-0.015em] max-w-2xl mb-4`}
                >
                  {section.heading || store.name}
                </h1>
                {section.subheading && (
                  <p className="text-[15px] lg:text-base text-white/85 max-w-xl leading-relaxed mb-7">
                    {section.subheading}
                  </p>
                )}
                <ActionLink
                  to={section.ctaHref || 'products'}
                  label={section.ctaLabel || 'Shop now'}
                  inverted={store.themeId !== 'modern-electronics'}
                />
              </div>
            </section>,
          );
        }

        if (section.type === 'featured_products') {
          return wrapSection(
            section,
            <section className="max-w-[1280px] mx-auto px-6 lg:px-10 py-16 lg:py-22">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <h2 className={`${displayFont} text-2xl lg:text-3xl font-medium tracking-tight mb-1.5`}>
                    {section.heading || 'Featured products'}
                  </h2>
                  {section.subheading && (
                    <p className="text-sm" style={{ color: preset.mutedColor }}>
                      {section.subheading}
                    </p>
                  )}
                </div>
                {section.ctaLabel && !previewMode && (
                  <Link
                    to={baseHref(section.ctaHref || 'products')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4 whitespace-nowrap"
                  >
                    {section.ctaLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              {featuredProducts.length === 0 ? (
                <div
                  className="py-16 text-center text-sm border rounded-lg"
                  style={{ borderColor: preset.borderColor, color: preset.mutedColor }}
                >
                  Publish products in your dashboard to showcase them here.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                  {featuredProducts.map((product) => {
                    const cardInner = (
                      <>
                        <div className="relative aspect-[4/3] overflow-hidden bg-[#ECEAE4] mb-4">
                          <SmartImage
                            src={product.images?.[0]}
                            alt={product.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                          <button
                            type="button"
                            onClick={(e) => handleQuickAdd(e, product)}
                            aria-label={`Add ${product.title} to cart`}
                            className={`absolute bottom-3 right-3 px-3 py-2 text-xs font-medium bg-white/95 text-[#111315] hover:bg-white inline-flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${btnRadius}`}
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Add
                          </button>
                        </div>
                        <p className="text-[11px] tracking-wide mb-1" style={{ color: preset.mutedColor }}>
                          {product.category}
                          {product.inventory === 0 ? ' · Sold out' : ''}
                        </p>
                        <h3 className="text-[15px] font-semibold leading-snug mb-1 truncate">
                          {product.title}
                        </h3>
                        <p className="text-sm tabular-nums font-medium">
                          {formatMoney(product.price, store.currency)}
                          {product.compareAtPrice ? (
                            <span className="ml-2 text-xs line-through opacity-60">
                              {formatMoney(product.compareAtPrice, store.currency)}
                            </span>
                          ) : null}
                        </p>
                      </>
                    );

                    return previewMode ? (
                      <div key={product.id} className="group">
                        {cardInner}
                      </div>
                    ) : (
                      <Link
                        key={product.id}
                        to={baseHref(`products/${product.slug}`)}
                        className="group block transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        {cardInner}
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>,
          );
        }

        if (section.type === 'collections') {
          return wrapSection(
            section,
            <section
              className="py-16 lg:py-20 border-y"
              style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderColor }}
            >
              <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
                <div className="mb-10">
                  <h2 className={`${displayFont} text-2xl lg:text-3xl font-medium tracking-tight mb-1.5`}>
                    {section.heading || 'Collections'}
                  </h2>
                  {section.subheading && (
                    <p className="text-sm" style={{ color: preset.mutedColor }}>
                      {section.subheading}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {collections.map((col) => {
                    const inner = (
                      <div className="group relative aspect-[4/3] overflow-hidden bg-[#ECEAE4]">
                        <SmartImage
                          src={col.image}
                          alt={col.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent flex items-end p-5">
                          <div className="text-white">
                            <p className="text-base font-semibold">{col.title}</p>
                            <p className="text-xs text-white/80 tabular-nums">
                              {col.count} {col.count === 1 ? 'item' : 'items'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                    return previewMode ? (
                      <div key={col.slug}>{inner}</div>
                    ) : (
                      <Link key={col.slug} to={baseHref(`collections/${col.slug}`)}>
                        {inner}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>,
          );
        }

        if (section.type === 'promo_banner') {
          const dark = section.backgroundTone === 'dark';
          return wrapSection(
            section,
            <section
              className="py-16 lg:py-20"
              style={
                dark
                  ? { backgroundColor: '#0D0F12', color: '#FFFFFF' }
                  : { backgroundColor: preset.canvasBg, color: preset.inkColor }
              }
            >
              <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6">
                  <div className="aspect-[4/3] lg:h-full overflow-hidden bg-[#27272A]">
                    <SmartImage
                      src={section.imageUrl || preset.previewImage}
                      alt={section.heading}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="lg:col-span-6 flex flex-col justify-center">
                  <h2 className={`${displayFont} text-2xl lg:text-4xl font-medium leading-tight mb-4`}>
                    {section.heading || 'Crafted with intention'}
                  </h2>
                  {section.subheading && (
                    <p
                      className="text-[15px] leading-relaxed mb-7 max-w-lg"
                      style={{ color: dark ? 'rgba(255,255,255,0.78)' : preset.mutedColor }}
                    >
                      {section.subheading}
                    </p>
                  )}
                  <div>
                    <ActionLink
                      to={section.ctaHref || 'products'}
                      label={section.ctaLabel || 'Explore'}
                      inverted={dark}
                    />
                  </div>
                </div>
              </div>
            </section>,
          );
        }

        if (section.type === 'testimonials') {
          return wrapSection(
            section,
            <section
              className="py-16 lg:py-20 border-t"
              style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderColor }}
            >
              <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
                <h2 className={`${displayFont} text-2xl lg:text-3xl font-medium mb-10`}>
                  {section.heading || 'Customer notes'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {SAMPLE_TESTIMONIALS.map((t) => (
                    <figure
                      key={t.name}
                      className="pt-6 border-t"
                      style={{ borderColor: preset.borderColor }}
                    >
                      <blockquote className="text-sm leading-relaxed mb-4">&ldquo;{t.quote}&rdquo;</blockquote>
                      <figcaption className="text-xs" style={{ color: preset.mutedColor }}>
                        <span className="font-semibold" style={{ color: preset.inkColor }}>
                          {t.name}
                        </span>{' '}
                        · {t.role}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </section>,
          );
        }

        if (section.type === 'newsletter') {
          return wrapSection(
            section,
            <section
              className="py-16 border-t"
              style={{ backgroundColor: preset.canvasBg, borderColor: preset.borderColor }}
            >
              <div className="max-w-lg mx-auto px-6 text-center">
                <h2 className={`${displayFont} text-2xl font-medium mb-2`}>
                  {section.heading || 'Stay in the loop'}
                </h2>
                {section.subheading && (
                  <p className="text-sm mb-6" style={{ color: preset.mutedColor }}>
                    {section.subheading}
                  </p>
                )}
                {subscribed ? (
                  <p className="text-sm font-medium text-[#0F6B4B]">Thank you for subscribing.</p>
                ) : (
                  <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="email"
                      required
                      disabled={previewMode}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={`flex-1 px-4 py-2.5 text-sm bg-white border text-[#111315] ${btnRadius}`}
                      style={{ borderColor: preset.borderColor }}
                    />
                    <button
                      type="submit"
                      disabled={previewMode}
                      className={`px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap cursor-pointer ${btnRadius}`}
                      style={{ backgroundColor: accent }}
                    >
                      {section.ctaLabel || 'Subscribe'}
                    </button>
                  </form>
                )}
              </div>
            </section>,
          );
        }

        return null;
      })}
    </div>
  );
}
