import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Minus, Plus, Search, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useStorefront } from './StorefrontShell';
import { StorefrontRenderer } from '../../components/StorefrontRenderer';
import { SmartImage } from '../../components/SmartImage';
import {
  DEFAULT_SHIPPING_METHODS,
  THEME_PRESETS,
  formatDateShort,
  formatMoney,
  radiusClass,
  slugify,
} from '../../data/themesAndDemo';
import { calculateCartTotals, useAppStore } from '../../store/useAppStore';
import { addReview, createOrder, validateDiscountCode } from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import type { Order, PaymentMethod } from '../../types/commerce';

export function StorefrontHomePage() {
  const { store, products } = useStorefront();
  return <StorefrontRenderer store={store} products={products} />;
}

export function StorefrontCatalogPage() {
  const { store, products } = useStorefront();
  const { collectionSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const preset = THEME_PRESETS[store.themeId] || THEME_PRESETS['minimal-fashion'];
  const displayFont = store.fontDisplay === 'serif' ? 'font-store-serif' : 'font-store-display';

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(collectionSlug || 'all');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');

  const categories = useMemo(
    () =>
      Array.from(
        new Set(products.filter((p) => p.status === 'active').map((p) => p.category).filter(Boolean)),
      ).sort(),
    [products],
  );

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const maxP = maxPrice ? Number(maxPrice) : Infinity;
    const list = products.filter((p) => {
      if (p.status !== 'active') return false;
      if (category !== 'all') {
        const matchCat = slugify(p.category) === slugify(category) || slugify(p.collection) === slugify(category);
        if (!matchCat) return false;
      }
      if (p.price > maxP) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    });
    if (sort === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sort === 'rating') return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, queryText, category, maxPrice, sort]);

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12">
      <div className="mb-8">
        <h1 className={`${displayFont} text-3xl lg:text-4xl font-medium capitalize mb-2`}>
          {collectionSlug ? collectionSlug.replace(/-/g, ' ') : 'All products'}
        </h1>
        <p className="text-sm tabular-nums" style={{ color: preset.mutedColor }}>
          {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
        </p>
      </div>

      <div
        className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-8 border-b"
        style={{ borderColor: preset.borderColor }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              category === 'all' ? 'bg-[#111315] text-white' : 'bg-white border border-[#E5E7EB]'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                slugify(category) === slugify(cat)
                  ? 'bg-[#111315] text-white'
                  : 'bg-white border border-[#E5E7EB]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5C6470] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={queryText}
              onChange={(e) => {
                setQueryText(e.target.value);
                setSearchParams(e.target.value ? { q: e.target.value } : {});
              }}
              placeholder="Search catalog..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md w-44 text-[#111315]"
            />
          </div>
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={`Max ${store.currency}`}
            className="px-3 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md w-28 tabular-nums text-[#111315]"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md text-[#111315]"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="rating">Highest rated</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center text-sm" style={{ color: preset.mutedColor }}>
          No products match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((product) => (
            <Link
              key={product.id}
              to={`/store/${store.slug}/products/${product.slug}`}
              className="group block transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#ECEAE4] mb-4">
                <SmartImage
                  src={product.images?.[0]}
                  alt={product.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
              </div>
              <p className="text-[11px] mb-1" style={{ color: preset.mutedColor }}>
                {product.category} · {(product.rating || 5).toFixed(1)} ★
              </p>
              <h2 className="text-[15px] font-semibold mb-1 truncate">{product.title}</h2>
              <p className="text-sm font-medium tabular-nums">
                {formatMoney(product.price, store.currency)}
                {product.compareAtPrice ? (
                  <span className="ml-2 text-xs line-through opacity-60">
                    {formatMoney(product.compareAtPrice, store.currency)}
                  </span>
                ) : null}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function StorefrontProductPage() {
  const { productSlug = '' } = useParams();
  const { store, products, reviews, isDemo, refetch } = useStorefront();
  const { user } = useAuth();
  const addToCart = useAppStore((s) => s.addToCart);
  const navigate = useNavigate();

  const product = products.find((p) => p.slug === productSlug || p.id === productSlug);
  const preset = THEME_PRESETS[store.themeId] || THEME_PRESETS['minimal-fashion'];
  const displayFont = store.fontDisplay === 'serif' ? 'font-store-serif' : 'font-store-display';
  const btnRadius = radiusClass(store.buttonRadius);
  const accent = store.accentColor || preset.accentColor;

  const [activeImg, setActiveImg] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');
  const [localReviews, setLocalReviews] = useState(reviews);

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <h1 className="text-xl font-semibold mb-2">Product not found</h1>
        <Link to={`/store/${store.slug}/products`} className="text-sm underline">
          Return to catalog
        </Link>
      </div>
    );
  }

  const chosenSize = size || product.sizes?.[0] || 'Standard';
  const chosenColor = color || product.colors?.[0] || 'Default';
  const productReviews = [...localReviews, ...reviews.filter((r) => !localReviews.some((l) => l.id === r.id))].filter(
    (r) => r.productId === product.id,
  );
  const related = products.filter((p) => p.id !== product.id && p.status === 'active').slice(0, 3);

  const handleAdd = (goToCheckout = false) => {
    addToCart(store.slug, {
      productId: product.id,
      title: product.title,
      slug: product.slug,
      price: product.price,
      imageUrl: product.images?.[0] || '',
      size: chosenSize,
      color: chosenColor,
      sku: product.sku || '',
      quantity: qty,
    });
    if (goToCheckout) {
      navigate(`/store/${store.slug}/checkout`);
    } else {
      toast.success('Added to cart');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revBody.trim()) return;
    if (isDemo || !user) {
      setLocalReviews((prev) => [
        {
          id: `local-${Date.now()}`,
          storeId: store.id,
          productId: product.id,
          authorUid: user?.uid || 'guest',
          authorName: user?.displayName || 'Verified Shopper',
          rating: revRating,
          title: revTitle,
          body: revBody,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      toast.success(isDemo ? 'Review added to demo preview' : 'Review posted locally (sign in to persist)');
      setRevTitle('');
      setRevBody('');
      return;
    }
    try {
      await addReview(store.id, {
        productId: product.id,
        authorUid: user.uid,
        authorName: user.displayName || user.email || 'Customer',
        rating: revRating,
        title: revTitle,
        body: revBody,
      });
      toast.success('Review submitted');
      setRevTitle('');
      setRevBody('');
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit review');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 space-y-16">
      <Link
        to={`/store/${store.slug}/products`}
        className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
        style={{ color: preset.mutedColor }}
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to products
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-7 space-y-3 lg:sticky lg:top-24">
          <div className="aspect-[4/3] bg-[#ECEAE4] overflow-hidden">
            <SmartImage
              src={product.images?.[activeImg] || product.images?.[0]}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images?.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImg(idx)}
                  className={`aspect-[4/3] overflow-hidden border cursor-pointer ${
                    activeImg === idx ? 'border-[#111315]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <SmartImage src={url} alt={`${product.title} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div>
            <p className="text-xs mb-1.5" style={{ color: preset.mutedColor }}>
              {product.category} · {(product.rating || 5).toFixed(1)} ({product.reviewCount + localReviews.length} reviews)
            </p>
            <h1 className={`${displayFont} text-3xl font-medium leading-tight mb-3`}>
              {product.title}
            </h1>
            <p className="text-xl font-semibold tabular-nums">
              {formatMoney(product.price, store.currency)}
              {product.compareAtPrice ? (
                <span className="ml-2.5 text-sm font-normal line-through opacity-60">
                  {formatMoney(product.compareAtPrice, store.currency)}
                </span>
              ) : null}
            </p>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: preset.mutedColor }}>
            {product.description}
          </p>

          {product.sizes?.length > 0 && (
            <div>
              <p className="text-xs font-medium mb-2">Size: {chosenSize}</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`px-3.5 py-2 text-xs font-medium border cursor-pointer ${btnRadius}`}
                    style={
                      chosenSize === s
                        ? { backgroundColor: accent, color: '#FFFFFF', borderColor: accent }
                        : { borderColor: preset.borderColor, backgroundColor: preset.surfaceBg }
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.colors?.length > 0 && (
            <div>
              <p className="text-xs font-medium mb-2">Color: {chosenColor}</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`px-3.5 py-2 text-xs font-medium border cursor-pointer ${btnRadius}`}
                    style={
                      chosenColor === c
                        ? { backgroundColor: accent, color: '#FFFFFF', borderColor: accent }
                        : { borderColor: preset.borderColor, backgroundColor: preset.surfaceBg }
                    }
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <div
              className={`inline-flex items-center border bg-white ${btnRadius}`}
              style={{ borderColor: preset.borderColor }}
            >
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-3 text-sm font-medium tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.inventory || 10), q + 1))}
                className="p-3 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              disabled={product.inventory === 0}
              onClick={() => handleAdd(false)}
              className={`flex-1 py-3 px-5 text-sm font-medium text-white disabled:opacity-50 cursor-pointer ${btnRadius}`}
              style={{ backgroundColor: accent }}
            >
              {product.inventory === 0 ? 'Sold out' : 'Add to cart'}
            </button>
          </div>

          <button
            type="button"
            disabled={product.inventory === 0}
            onClick={() => handleAdd(true)}
            className={`w-full py-3 px-5 text-sm font-medium border bg-white disabled:opacity-50 cursor-pointer ${btnRadius}`}
            style={{ borderColor: preset.borderColor, color: preset.inkColor }}
          >
            Buy now
          </button>

          <p className="text-xs pt-2 border-t" style={{ borderColor: preset.borderColor, color: preset.mutedColor }}>
            {product.inventory > 0 ? `${product.inventory} available to ship` : 'Currently out of stock'}
            {product.sku ? ` · SKU ${product.sku}` : ''}
          </p>
        </div>
      </div>

      <section className="pt-12 border-t" style={{ borderColor: preset.borderColor }}>
        <h2 className={`${displayFont} text-2xl font-medium mb-6`}>Customer reviews</h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-5">
            {productReviews.length === 0 ? (
              <p className="text-sm" style={{ color: preset.mutedColor }}>
                No reviews for this item yet.
              </p>
            ) : (
              productReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="pb-5 border-b"
                  style={{ borderColor: preset.borderColor }}
                >
                  <div className="flex items-center gap-1 mb-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= rev.rating ? 'fill-current text-[#111315]' : 'text-[#D1D5DB]'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.title && <h3 className="text-sm font-semibold mb-1">{rev.title}</h3>}
                  <p className="text-sm leading-relaxed mb-1.5" style={{ color: preset.mutedColor }}>
                    {rev.body}
                  </p>
                  <p className="text-xs" style={{ color: preset.mutedColor }}>
                    {rev.authorName} · {formatDateShort(rev.createdAt)}
                  </p>
                </article>
              ))
            )}
          </div>
          <form
            onSubmit={submitReview}
            className="lg:col-span-5 bg-white border rounded-xl p-6 space-y-3 self-start"
            style={{ borderColor: preset.borderColor }}
          >
            <h3 className="text-sm font-semibold">Write a review</h3>
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md bg-white text-[#111315]"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} out of 5 stars
                </option>
              ))}
            </select>
            <input
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Headline (optional)"
              className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md text-[#111315]"
            />
            <textarea
              required
              rows={3}
              value={revBody}
              onChange={(e) => setRevBody(e.target.value)}
              placeholder="Share fit, material quality, or experience..."
              className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md text-[#111315]"
            />
            <button
              type="submit"
              className={`px-4 py-2 text-xs font-medium text-white cursor-pointer ${btnRadius}`}
              style={{ backgroundColor: accent }}
            >
              Post review
            </button>
          </form>
        </div>
      </section>

      {related.length > 0 && (
        <section className="pt-12 border-t" style={{ borderColor: preset.borderColor }}>
          <h2 className={`${displayFont} text-2xl font-medium mb-6`}>You may also like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {related.map((p) => (
              <Link key={p.id} to={`/store/${store.slug}/products/${p.slug}`} className="group">
                <div className="aspect-[4/3] bg-[#ECEAE4] overflow-hidden mb-3">
                  <SmartImage
                    src={p.images?.[0]}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                  />
                </div>
                <p className="text-sm font-semibold truncate">{p.title}</p>
                <p className="text-xs tabular-nums" style={{ color: preset.mutedColor }}>
                  {formatMoney(p.price, store.currency)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function StorefrontCartPage() {
  const { store } = useStorefront();
  const preset = THEME_PRESETS[store.themeId] || THEME_PRESETS['minimal-fashion'];
  const btnRadius = radiusClass(store.buttonRadius);
  const accent = store.accentColor || preset.accentColor;

  const cart = useAppStore((s) => s.carts[store.slug]) || { items: [], discount: null };
  const updateQty = useAppStore((s) => s.updateCartQty);
  const removeItem = useAppStore((s) => s.removeFromCart);
  const applyDiscount = useAppStore((s) => s.applyDiscount);

  const [couponInput, setCouponInput] = useState(cart.discount?.code || '');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const totals = calculateCartTotals(cart.items, cart.discount, DEFAULT_SHIPPING_METHODS[0].price);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const valid = await validateDiscountCode(store, couponInput);
      if (!valid) {
        toast.error('Invalid or expired coupon code');
        applyDiscount(store.slug, null);
      } else {
        applyDiscount(store.slug, valid);
        toast.success(`Applied ${valid.code}`);
      }
    } finally {
      setCheckingCoupon(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-6 lg:px-10 py-12">
      <h1 className="text-3xl font-bold tracking-tight mb-8">Shopping cart</h1>

      {cart.items.length === 0 ? (
        <div
          className="py-16 text-center bg-white border rounded-xl"
          style={{ borderColor: preset.borderColor }}
        >
          <p className="text-sm mb-5" style={{ color: preset.mutedColor }}>
            Your cart is currently empty.
          </p>
          <Link
            to={`/store/${store.slug}/products`}
            className={`inline-block px-5 py-2.5 text-sm font-medium text-white ${btnRadius}`}
            style={{ backgroundColor: accent }}
          >
            Continue shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <ul
            className="lg:col-span-8 bg-white border rounded-xl divide-y"
            style={{ borderColor: preset.borderColor }}
          >
            {cart.items.map((item) => (
              <li key={item.key} className="p-5 flex items-center gap-4">
                <div className="w-20 h-16 bg-[#ECEAE4] overflow-hidden shrink-0">
                  <SmartImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/store/${store.slug}/products/${item.slug}`}
                    className="text-sm font-semibold hover:underline truncate block"
                  >
                    {item.title}
                  </Link>
                  <p className="text-xs" style={{ color: preset.mutedColor }}>
                    {item.size} · {item.color}
                  </p>
                  <p className="text-xs font-medium tabular-nums mt-1">
                    {formatMoney(item.price, store.currency)}
                  </p>
                </div>
                <div className="flex items-center border border-[#E5E7EB] rounded-md">
                  <button
                    type="button"
                    onClick={() => updateQty(store.slug, item.key, item.quantity - 1)}
                    className="p-1.5 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="px-2.5 text-xs tabular-nums font-medium">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQty(store.slug, item.key, item.quantity + 1)}
                    className="p-1.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Remove item"
                  onClick={() => removeItem(store.slug, item.key)}
                  className="p-1.5 text-[#5C6470] hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>

          <div
            className="lg:col-span-4 bg-white border rounded-xl p-6 space-y-5"
            style={{ borderColor: preset.borderColor }}
          >
            <h2 className="text-base font-semibold">Order summary</h2>
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Discount code (e.g. WELCOME15)"
                className="flex-1 px-3 py-2 text-xs font-mono uppercase border border-[#E5E7EB] rounded-md text-[#111315]"
              />
              <button
                type="submit"
                disabled={checkingCoupon}
                className="px-3 py-2 text-xs font-medium border border-[#E5E7EB] rounded-md hover:bg-[#F6F7F8] cursor-pointer"
              >
                Apply
              </button>
            </form>
            <dl className="space-y-2 text-sm border-t pt-4" style={{ borderColor: preset.borderColor }}>
              <div className="flex justify-between">
                <dt style={{ color: preset.mutedColor }}>Subtotal</dt>
                <dd className="tabular-nums">{formatMoney(totals.subtotal, store.currency)}</dd>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-[#0F6B4B]">
                  <dt>Discount ({cart.discount?.code})</dt>
                  <dd className="tabular-nums">-{formatMoney(totals.discountAmount, store.currency)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt style={{ color: preset.mutedColor }}>Shipping</dt>
                <dd className="tabular-nums">
                  {totals.shipping === 0 ? 'Free' : formatMoney(totals.shipping, store.currency)}
                </dd>
              </div>
              <div
                className="flex justify-between font-semibold text-base pt-3 border-t"
                style={{ borderColor: preset.borderColor }}
              >
                <dt>Total</dt>
                <dd className="tabular-nums">{formatMoney(totals.total, store.currency)}</dd>
              </div>
            </dl>
            <Link
              to={`/store/${store.slug}/checkout`}
              className={`block text-center w-full py-3 text-sm font-medium text-white ${btnRadius}`}
              style={{ backgroundColor: accent }}
            >
              Proceed to checkout
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function StorefrontCheckoutPage() {
  const { store, isDemo } = useStorefront();
  const { user, signInWithGoogle } = useAuth();
  const preset = THEME_PRESETS[store.themeId] || THEME_PRESETS['minimal-fashion'];
  const btnRadius = radiusClass(store.buttonRadius);
  const accent = store.accentColor || preset.accentColor;

  const cart = useAppStore((s) => s.carts[store.slug]) || { items: [], discount: null };
  const clearCart = useAppStore((s) => s.clearCart);

  const [shippingId, setShippingId] = useState(DEFAULT_SHIPPING_METHODS[0].id);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('stripe');
  const [sameBilling, setSameBilling] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Order | null>(null);

  const [form, setForm] = useState({
    name: user?.displayName || '',
    email: user?.email || '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: store.country || 'United States',
    billingLine1: '',
    billingCity: '',
    billingPostal: '',
  });

  const shippingMethod =
    DEFAULT_SHIPPING_METHODS.find((m) => m.id === shippingId) || DEFAULT_SHIPPING_METHODS[0];
  const totals = calculateCartTotals(cart.items, cart.discount, shippingMethod.price);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.items.length === 0) return;
    if (!isDemo && !user) {
      toast.error('Please sign in with Google to place an order on this store.');
      return;
    }
    setSubmitting(true);
    try {
      let paymentReference = 'COD';
      let paymentStatus: Order['paymentStatus'] = 'pending';

      if (paymentMethod === 'razorpay') {
        const createRes = await fetch('/api/payments/razorpay/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: totals.total,
            currency: store.currency,
            storeSlug: store.slug,
          }),
        });
        const orderData = (await createRes.json()) as {
          mode: 'live' | 'sandbox';
          orderId: string;
          paymentId?: string;
          signature?: string;
          error?: string;
        };
        if (!createRes.ok) throw new Error(orderData.error || 'Razorpay initialization failed');
        if (orderData.mode === 'sandbox' && orderData.paymentId && orderData.signature) {
          const verifyRes = await fetch('/api/payments/razorpay/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: orderData.orderId,
              razorpay_payment_id: orderData.paymentId,
              razorpay_signature: orderData.signature,
              amount: totals.total,
              mode: 'sandbox',
            }),
          });
          const verified = (await verifyRes.json()) as { verified: boolean; reference: string };
          if (!verified.verified) throw new Error('Payment signature verification failed');
          paymentReference = verified.reference;
          paymentStatus = 'paid';
        } else {
          paymentReference = orderData.orderId;
          paymentStatus = 'pending';
        }
      } else if (paymentMethod === 'stripe') {
        const intentRes = await fetch('/api/payments/stripe/create-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: totals.total,
            currency: store.currency,
            storeSlug: store.slug,
          }),
        });
        const intentData = (await intentRes.json()) as {
          mode: 'live' | 'sandbox';
          intentId: string;
          signature?: string;
          error?: string;
        };
        if (!intentRes.ok) throw new Error(intentData.error || 'Stripe initialization failed');
        if (intentData.mode === 'sandbox' && intentData.signature) {
          const verifyRes = await fetch('/api/payments/stripe/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              intentId: intentData.intentId,
              signature: intentData.signature,
              amount: totals.total,
              mode: 'sandbox',
            }),
          });
          const verified = (await verifyRes.json()) as { verified: boolean; reference: string };
          if (!verified.verified) throw new Error('Payment verification failed');
          paymentReference = verified.reference;
          paymentStatus = 'paid';
        } else {
          paymentReference = intentData.intentId;
          paymentStatus = 'pending';
        }
      }

      const shippingAddress = {
        line1: form.line1,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        country: form.country,
      };
      const billingAddress = sameBilling
        ? shippingAddress
        : {
            line1: form.billingLine1 || form.line1,
            city: form.billingCity || form.city,
            state: form.state,
            postalCode: form.billingPostal || form.postalCode,
            country: form.country,
          };

      const order = await createOrder(store, {
        customerUid: user?.uid || 'guest',
        customerName: form.name,
        customerEmail: form.email,
        customerPhone: form.phone,
        shippingAddress,
        billingAddress,
        deliveryMethod: shippingMethod.name,
        subtotal: totals.subtotal,
        shippingCost: totals.shipping,
        discountCode: cart.discount?.code || '',
        discountAmount: totals.discountAmount,
        taxAmount: totals.tax,
        total: totals.total,
        currency: store.currency,
        paymentMethod,
        paymentStatus,
        paymentReference,
        fulfillmentStatus: 'pending',
        items: cart.items.map((i) => ({
          productId: i.productId,
          title: i.title,
          slug: i.slug,
          variantLabel: `${i.size} / ${i.color}`,
          sku: i.sku,
          price: i.price,
          quantity: i.quantity,
          imageUrl: i.imageUrl,
        })),
        notes: isDemo ? 'Demo showcase checkout.' : '',
      });

      clearCart(store.slug);
      setConfirmed(order);
      toast.success(`Order ${order.orderNumber} confirmed`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="max-w-lg mx-auto px-6 py-16">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-[#0F6B4B] mx-auto" strokeWidth={1.75} />
          <h1 className="text-2xl font-bold text-[#111315]">
            Order {confirmed.orderNumber} confirmed
          </h1>
          <p className="text-sm text-[#5C6470]">
            A confirmation summary for <strong className="text-[#111315]">{formatMoney(confirmed.total, confirmed.currency)}</strong> was recorded for {confirmed.customerEmail}.
            {isDemo ? ' (Demo showcase store — no real charge was made.)' : ''}
          </p>
          <p className="text-xs font-mono text-[#5C6470]">
            Reference: {confirmed.paymentReference} · Status: {confirmed.paymentStatus}
          </p>
          <div className="pt-3 flex items-center justify-center gap-3">
            <Link
              to={`/store/${store.slug}/products`}
              className={`px-5 py-2.5 text-xs font-medium text-white ${btnRadius}`}
              style={{ backgroundColor: accent }}
            >
              Continue shopping
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className={`px-4 py-2.5 text-xs font-medium border border-[#E5E7EB] cursor-pointer ${btnRadius}`}
            >
              Print receipt
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-6 lg:px-10 py-12">
      <h1 className="text-3xl font-bold tracking-tight mb-8">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold">Contact & shipping</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
              />
              <input
                required
                type="email"
                placeholder="Email address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
              />
            </div>
            <input
              required
              placeholder="Phone number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
            />
            <input
              required
              placeholder="Street address"
              value={form.line1}
              onChange={(e) => setForm({ ...form, line1: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                required
                placeholder="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
              />
              <input
                required
                placeholder="State"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
              />
              <input
                required
                placeholder="Postal code"
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#3F4650] cursor-pointer">
              <input
                type="checkbox"
                checked={sameBilling}
                onChange={(e) => setSameBilling(e.target.checked)}
                className="accent-[#0F6B4B]"
              />
              Billing address matches shipping address
            </label>
            {!sameBilling && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <input
                  placeholder="Billing street"
                  value={form.billingLine1}
                  onChange={(e) => setForm({ ...form, billingLine1: e.target.value })}
                  className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
                />
                <input
                  placeholder="City"
                  value={form.billingCity}
                  onChange={(e) => setForm({ ...form, billingCity: e.target.value })}
                  className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
                />
                <input
                  placeholder="Postal code"
                  value={form.billingPostal}
                  onChange={(e) => setForm({ ...form, billingPostal: e.target.value })}
                  className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-md text-[#111315]"
                />
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3">
            <h2 className="text-sm font-semibold">Delivery option</h2>
            {DEFAULT_SHIPPING_METHODS.map((m) => (
              <label
                key={m.id}
                className="flex items-center justify-between p-3 border border-[#E5E7EB] rounded-lg text-sm cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="shipping"
                    checked={shippingId === m.id}
                    onChange={() => setShippingId(m.id)}
                    className="accent-[#0F6B4B]"
                  />
                  <span>
                    <strong className="font-medium block text-xs">{m.name}</strong>
                    <span className="text-xs text-[#5C6470]">{m.estimatedDays}</span>
                  </span>
                </span>
                <span className="text-xs font-medium tabular-nums">
                  {m.price === 0 ? 'Free' : formatMoney(m.price, store.currency)}
                </span>
              </label>
            ))}
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3">
            <h2 className="text-sm font-semibold">Payment method</h2>
            {(
              [
                { id: 'stripe', label: 'Stripe — Credit or debit card', sub: 'Server-verified PaymentIntent (sandbox when keys are unset)' },
                { id: 'razorpay', label: 'Razorpay — UPI, cards & netbanking', sub: 'Server-verified HMAC-SHA256 signature (sandbox when keys are unset)' },
                { id: 'cod', label: 'Cash on delivery', sub: 'Pay upon receiving your shipment' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.id}
                className="flex items-start gap-2.5 p-3 border border-[#E5E7EB] rounded-lg cursor-pointer"
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === opt.id}
                  onChange={() => setPaymentMethod(opt.id)}
                  className="mt-1 accent-[#0F6B4B]"
                />
                <span>
                  <strong className="block text-xs font-semibold text-[#111315]">{opt.label}</strong>
                  <span className="text-xs text-[#5C6470]">{opt.sub}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold">Order summary ({cart.items.length})</h2>
          <ul className="divide-y divide-[#E5E7EB] max-h-64 overflow-y-auto">
            {cart.items.map((item) => (
              <li key={item.key} className="py-3 flex items-center gap-3 text-xs">
                <div className="w-12 h-10 bg-[#ECEAE4] overflow-hidden shrink-0">
                  <SmartImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{item.title}</p>
                  <p className="text-[#5C6470]">
                    {item.size} × {item.quantity}
                  </p>
                </div>
                <span className="tabular-nums font-medium">
                  {formatMoney(item.price * item.quantity, store.currency)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 text-sm border-t border-[#E5E7EB] pt-4">
            <div className="flex justify-between">
              <dt className="text-[#5C6470]">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(totals.subtotal, store.currency)}</dd>
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-[#0F6B4B]">
                <dt>Discount ({cart.discount?.code})</dt>
                <dd className="tabular-nums">-{formatMoney(totals.discountAmount, store.currency)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#5C6470]">Shipping</dt>
              <dd className="tabular-nums">
                {totals.shipping === 0 ? 'Free' : formatMoney(totals.shipping, store.currency)}
              </dd>
            </div>
            <div className="flex justify-between font-bold text-base pt-3 border-t border-[#E5E7EB]">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatMoney(totals.total, store.currency)}</dd>
            </div>
          </dl>
          {!isDemo && !user ? (
            <button
              type="button"
              onClick={async () => {
                try {
                  const signedIn = await signInWithGoogle();
                  setForm((f) => ({
                    ...f,
                    name: f.name || signedIn.displayName || '',
                    email: f.email || signedIn.email || '',
                  }));
                  toast.success('Signed in — you can now place your order');
                } catch {
                  toast.error('Sign-in was cancelled');
                }
              }}
              className={`w-full py-3 text-sm font-medium bg-[#111315] text-white cursor-pointer ${btnRadius}`}
            >
              Sign in with Google to place order
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting || cart.items.length === 0}
              className={`w-full py-3 text-sm font-medium text-white disabled:opacity-50 cursor-pointer ${btnRadius}`}
              style={{ backgroundColor: accent }}
            >
              {submitting ? 'Processing...' : `Place order · ${formatMoney(totals.total, store.currency)}`}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export function StorefrontStaticPage() {
  const { pageSlug = '' } = useParams();
  const { store } = useStorefront();
  const page = (store.pages || []).find((p) => p.slug === pageSlug && p.published);
  if (!page) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center text-sm text-[#5C6470]">
        Page not found.
      </div>
    );
  }
  return (
    <article className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="text-3xl font-bold mb-5">{page.title}</h1>
      <p className="text-[15px] leading-relaxed whitespace-pre-line text-[#3F4650]">{page.content}</p>
    </article>
  );
}
