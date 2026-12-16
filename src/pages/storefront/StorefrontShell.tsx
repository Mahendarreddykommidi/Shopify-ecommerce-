import React, { createContext, useContext, useState } from 'react';
import { Link, Outlet, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { getPublicStoreBySlug } from '../../services/firestoreService';
import { THEME_PRESETS } from '../../data/themesAndDemo';
import { useAppStore } from '../../store/useAppStore';
import { SmartImage } from '../../components/SmartImage';
import type { Product, Review, Store } from '../../types/commerce';

interface StorefrontContextValue {
  store: Store;
  products: Product[];
  reviews: Review[];
  isDemo: boolean;
  refetch: () => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function useStorefront(): StorefrontContextValue {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error('useStorefront must be used inside StorefrontShell');
  return ctx;
}

export function StorefrontShell() {
  const { storeSlug = '' } = useParams();
  const navigate = useNavigate();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const cartCount = useAppStore((s) =>
    (s.carts[storeSlug]?.items || []).reduce((sum, i) => sum + i.quantity, 0),
  );

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['public-store', storeSlug],
    queryFn: () => getPublicStoreBySlug(storeSlug),
    enabled: Boolean(storeSlug),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center text-sm text-[#5C6470]">
        Loading storefront...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F6F7F8] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-[#111315] mb-2">Storefront not found</h1>
        <p className="text-sm text-[#5C6470] mb-6">
          No published store exists at <span className="font-mono">/store/{storeSlug}</span>.
        </p>
        <Link
          to="/"
          className="px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C]"
        >
          Back to Kestrel
        </Link>
      </div>
    );
  }

  const { store, products, reviews, isDemo } = data;
  const preset = THEME_PRESETS[store.themeId] || THEME_PRESETS['minimal-fashion'];
  const base = (p: string) => {
    const clean = p.replace(/^\/+/, '');
    return clean ? `/store/${store.slug}/${clean}` : `/store/${store.slug}`;
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`${base('products')}?q=${encodeURIComponent(searchTerm.trim())}`);
  };

  return (
    <StorefrontContext.Provider value={{ store, products, reviews, isDemo, refetch }}>
      <div
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: preset.canvasBg, color: preset.inkColor }}
      >
        {store.announcementEnabled && store.announcementText && !bannerDismissed && (
          <div
            className="text-white text-xs px-4 py-2 flex items-center justify-center gap-3 relative"
            style={{ backgroundColor: store.brandColor || preset.brandColor }}
          >
            <span className="text-center truncate">{store.announcementText}</span>
            <button
              type="button"
              aria-label="Dismiss announcement"
              onClick={() => setBannerDismissed(true)}
              className="absolute right-3 p-1 opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <header
          className="sticky top-0 z-30 border-b backdrop-blur"
          style={{
            backgroundColor: `${preset.surfaceBg}F2`,
            borderColor: preset.borderColor,
          }}
        >
          <div className="max-w-[1280px] mx-auto px-5 lg:px-10 h-16 flex items-center justify-between gap-8">
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileMenu((v) => !v)}
                className="md:hidden p-1.5 -ml-1.5 cursor-pointer"
              >
                {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <Link
                to={base('')}
                className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight whitespace-nowrap shrink-0"
              >
                {store.logoUrl && (
                  <SmartImage
                    src={store.logoUrl}
                    alt={store.name}
                    className="w-7 h-7 rounded object-cover"
                  />
                )}
                <span>{store.name}</span>
              </Link>
            </div>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
              {(store.navLinks || []).slice(0, 5).map((link) => (
                <Link
                  key={`${link.label}-${link.href}`}
                  to={base(link.href)}
                  className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  style={{ color: preset.mutedColor }}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                aria-label="Search products"
                onClick={() => setSearchOpen((v) => !v)}
                className="p-1.5 hover:opacity-70 cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
              <Link
                to={base('cart')}
                className="inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="tabular-nums">{cartCount}</span>
              </Link>
            </div>
          </div>

          {searchOpen && (
            <form
              onSubmit={handleSearch}
              className="border-t px-5 lg:px-10 py-3"
              style={{ borderColor: preset.borderColor, backgroundColor: preset.surfaceBg }}
            >
              <div className="max-w-xl mx-auto flex gap-2">
                <input
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Search ${store.name}...`}
                  className="flex-1 px-3 py-2 text-sm border rounded-md bg-white text-[#111315]"
                  style={{ borderColor: preset.borderColor }}
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white rounded-md cursor-pointer"
                  style={{ backgroundColor: store.accentColor || preset.accentColor }}
                >
                  Search
                </button>
              </div>
            </form>
          )}

          {mobileMenu && (
            <nav
              className="md:hidden border-t px-6 py-4 space-y-3 text-sm"
              style={{ borderColor: preset.borderColor, backgroundColor: preset.surfaceBg }}
            >
              {(store.navLinks || []).map((link) => (
                <Link
                  key={link.label}
                  to={base(link.href)}
                  onClick={() => setMobileMenu(false)}
                  className="block font-medium"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </header>

        <main className="flex-1">
          <Outlet />
        </main>

        <footer
          className="border-t"
          style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderColor }}
        >
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-sm">
              <p className="text-sm font-bold mb-1.5">{store.name}</p>
              <p className="text-xs leading-relaxed" style={{ color: preset.mutedColor }}>
                {store.footerText}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs" style={{ color: preset.mutedColor }}>
              {(store.footerLinks || []).map((l) => (
                <Link key={l.label} to={base(l.href)} className="hover:underline">
                  {l.label}
                </Link>
              ))}
              <Link to="/" className="hover:underline">
                Powered by Kestrel
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </StorefrontContext.Provider>
  );
}
