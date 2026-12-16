import { Link } from 'react-router-dom';
import { ArrowRight, Store } from 'lucide-react';
import { DEMO_STORES, STUDIO_ASSETS, THEME_PRESETS } from '../data/themesAndDemo';
import { useAuth } from '../context/AuthContext';
import { SmartImage } from '../components/SmartImage';

const SHOWCASE_SLUGS = ['atelier-nori', 'krono-audio', 'solis-botanicals'] as const;

const CAPABILITIES = [
  {
    index: '01.',
    title: 'Visual storefront builder',
    body: 'Compose announcements, hero banners, featured grids, and newsletters with live desktop and mobile previews. Switch between three tailored themes without rebuilding your catalog.',
  },
  {
    index: '02.',
    title: 'Catalog & inventory control',
    body: 'Manage multi-image listings, SKUs, barcodes, size and color variants, compare-at pricing, drafts, and collections with instant duplication and search.',
  },
  {
    index: '03.',
    title: 'Orders, receipts & checkout',
    body: 'Guide shoppers from cart to coupon validation, delivery options, and server-verified Razorpay, Stripe, or cash-on-delivery checkout, backed by printable invoices.',
  },
  {
    index: '04.',
    title: 'Live analytics & CRM',
    body: 'Track revenue, order volume, average order value, category mix, customer segments, discount usage, and marketing campaigns directly from stored order data.',
  },
];

export function LandingPage() {
  const { user, activeStore } = useAuth();
  const primaryHref = user ? (activeStore ? '/dashboard' : '/onboarding') : '/signup';
  const primaryLabel = user ? 'Open dashboard' : 'Start free';

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111315] flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E5E7EB]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-[#111315] whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-[#0F6B4B] text-white flex items-center justify-center">
              <Store className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
            Kestrel
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C6470]">
            <a href="#storefronts" className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0">
              Storefronts
            </a>
            <a href="#platform" className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0">
              Platform
            </a>
            <a href="#themes" className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0">
              Themes
            </a>
            <Link to="/login" className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0">
              Sign in
            </Link>
          </nav>

          <div className="shrink-0">
            <Link
              to={primaryHref}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#0F6B4B] rounded-lg hover:bg-[#0B563C] transition-colors whitespace-nowrap shrink-0"
            >
              {primaryLabel}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-[1280px] mx-auto px-6 lg:px-10 pt-14 pb-20 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#0F6B4B] mb-4">
                Multi-tenant commerce platform
              </p>
              <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.025em] text-[#111315] mb-6">
                Build and run your online store from one calm desk.
              </h1>
              <p className="text-[16px] leading-relaxed text-[#5C6470] max-w-md mb-8">
                Launch an independent storefront in minutes, customize every section visually, manage products and orders, and accept international or domestic payments.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={primaryHref}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#0F6B4B] rounded-lg hover:bg-[#0B563C] transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'Go to your store' : 'Create your store'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/store/atelier-nori"
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#111315] border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8] transition-colors whitespace-nowrap"
                >
                  Browse demo store
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[340px] lg:min-h-[480px] rounded-xl overflow-hidden bg-[#EFEFED] border border-[#E5E7EB]">
                <SmartImage
                  src={STUDIO_ASSETS.fashionHero}
                  alt="Atelier Nori minimalist apparel storefront"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent flex items-end p-6 lg:p-8">
                  <div className="text-white max-w-md">
                    <p className="text-xs text-white/80 mb-1">Live storefront · Minimal Fashion theme</p>
                    <p className="font-store-serif text-2xl font-medium leading-snug">
                      Atelier Nori — Quiet tailoring for colder months
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="storefronts" className="bg-[#F6F7F8] border-y border-[#E5E7EB] py-20 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#111315] mb-2">
                  Explore live merchant storefronts
                </h2>
                <p className="text-sm lg:text-[15px] text-[#5C6470] max-w-xl">
                  Every store runs on its own URL, catalog, shopping cart, and checkout flow. Open any demo storefront below and try code WELCOME15 at checkout.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {SHOWCASE_SLUGS.map((slug) => {
                const entry = DEMO_STORES[slug];
                const preset = THEME_PRESETS[entry.store.themeId];
                return (
                  <Link
                    key={slug}
                    to={`/store/${slug}`}
                    className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col hover:border-[#9CA3AF] transition-colors"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[#EFEFED]">
                      <SmartImage
                        src={preset.previewImage}
                        alt={entry.store.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <p className="text-xs text-[#5C6470] mb-1.5">
                        {preset.category} · /store/{slug}
                      </p>
                      <h3 className="text-lg font-semibold text-[#111315] mb-2">
                        {entry.store.name}
                      </h3>
                      <p className="text-sm text-[#5C6470] leading-relaxed mb-5 flex-1">
                        {preset.description}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F6B4B]">
                        Visit storefront
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section id="platform" className="max-w-[1280px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
          <div className="max-w-xl mb-14">
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#111315] mb-3">
              Everything behind the counter, structured cleanly
            </h2>
            <p className="text-sm lg:text-[15px] text-[#5C6470] leading-relaxed">
              Separate tenant isolation keeps every merchant&apos;s catalog, orders, customer directory, discounts, and settings scoped strictly to their own store.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10 border-t border-[#E5E7EB] pt-10">
            {CAPABILITIES.map((cap) => (
              <div key={cap.index} className="pb-8 border-b border-[#E5E7EB]">
                <h3 className="text-base font-semibold text-[#111315] mb-2">
                  <span className="font-mono text-[#0F6B4B] mr-2 text-sm">{cap.index}</span>
                  {cap.title}
                </h3>
                <p className="text-sm text-[#5C6470] leading-relaxed">{cap.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="themes" className="bg-[#111315] text-white py-20">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight mb-3">
                Ready to open your own storefront?
              </h2>
              <p className="text-sm lg:text-[15px] text-white/75 leading-relaxed">
                Complete the six-step store setup to choose your currency, upload a logo, pick a theme, and optionally seed a starter catalog.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to={primaryHref}
                className="px-5 py-3 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] transition-colors whitespace-nowrap"
              >
                {user ? 'Open dashboard' : 'Get started free'}
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="px-5 py-3 text-sm font-medium border border-white/25 text-white rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-[#E5E7EB]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5C6470]">
          <span>Kestrel Commerce</span>
          <div className="flex items-center gap-6">
            <Link to="/store/atelier-nori" className="hover:text-[#111315]">
              Atelier Nori
            </Link>
            <Link to="/store/krono-audio" className="hover:text-[#111315]">
              Krono Audio
            </Link>
            <Link to="/store/solis-botanicals" className="hover:text-[#111315]">
              Solis Botanicals
            </Link>
            <Link to="/login" className="hover:text-[#111315]">
              Merchant login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
