import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ImagePlus, Store } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useAppStore } from '../store/useAppStore';
import {
  BUSINESS_CATEGORIES,
  COUNTRIES_CURRENCIES,
  THEME_LIST,
  slugify,
} from '../data/themesAndDemo';
import { createStore } from '../services/firestoreService';
import type { BusinessCategory, ThemeId } from '../types/commerce';
import { ImagePickerModal } from '../components/ImagePickerModal';
import { SmartImage } from '../components/SmartImage';

const STEPS = ['Store name', 'Category', 'Region', 'Logo', 'Theme', 'Launch'];

export function OnboardingPage() {
  const { user, refreshStores, stores } = useAuth();
  const { setActiveStoreId } = useAppStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<BusinessCategory>('Fashion');
  const [country, setCountry] = useState('United States');
  const [currency, setCurrency] = useState('USD');
  const [logoUrl, setLogoUrl] = useState('');
  const [themeId, setThemeId] = useState<ThemeId>('minimal-fashion');
  const [seedDemoData, setSeedDemoData] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) setSlug(slugify(val));
  };

  const handleCountryChange = (val: string) => {
    setCountry(val);
    const match = COUNTRIES_CURRENCIES.find((c) => c.country === val);
    if (match) setCurrency(match.currency);
  };

  const canProceed = () => {
    if (step === 0) return name.trim().length >= 2 && slugify(slug || name).length >= 2;
    return true;
  };

  const handleCreate = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      const created = await createStore({
        ownerId: user.uid,
        ownerEmail: user.email || '',
        ownerName: user.displayName || 'Store Owner',
        name,
        slug: slugify(slug || name),
        category,
        country,
        currency,
        logoUrl,
        themeId,
        seedDemoData,
      });
      await refreshStores();
      setActiveStoreId(created.id);
      toast.success(`${created.name} is ready`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create store');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F8] flex flex-col">
      <header className="bg-white border-b border-[#E5E7EB] h-16 px-6 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2 font-bold text-base text-[#111315]">
          <span className="w-7 h-7 rounded-lg bg-[#0F6B4B] text-white flex items-center justify-center">
            <Store className="w-3.5 h-3.5" />
          </span>
          Kestrel
        </Link>
        {stores.length > 0 && (
          <Link to="/dashboard" className="text-xs font-medium text-[#5C6470] hover:text-[#111315]">
            Back to dashboard
          </Link>
        )}
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-10">
          <div className="flex items-center justify-between gap-2 mb-8">
            <p className="text-xs font-medium text-[#0F6B4B]">
              Step {step + 1} of {STEPS.length} · {STEPS[step]}
            </p>
            <div className="flex items-center gap-1.5">
              {STEPS.map((label, idx) => (
                <span
                  key={label}
                  className={`h-1.5 w-6 rounded-full transition-colors ${
                    idx <= step ? 'bg-[#0F6B4B]' : 'bg-[#E5E7EB]'
                  }`}
                />
              ))}
            </div>
          </div>

          {step === 0 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#111315] mb-1.5">Name your online store</h1>
                <p className="text-sm text-[#5C6470]">
                  This appears on your storefront header, receipts, and dashboard.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Store name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Northfield Goods"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Storefront URL</label>
                <div className="flex items-center border border-[#E5E7EB] rounded-lg overflow-hidden focus-within:border-[#0F6B4B]">
                  <span className="px-3 py-2.5 text-xs bg-[#F6F7F8] text-[#5C6470] border-r border-[#E5E7EB]">
                    /store/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugify(e.target.value));
                    }}
                    placeholder="northfield-goods"
                    className="flex-1 px-3 py-2.5 text-sm outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#111315] mb-1.5">Select a business category</h1>
                <p className="text-sm text-[#5C6470]">
                  We use this to tailor your default theme suggestion and starter catalog.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {BUSINESS_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        if (cat === 'Electronics') setThemeId('modern-electronics');
                        else if (cat === 'Beauty') setThemeId('premium-beauty');
                        else setThemeId('minimal-fashion');
                      }}
                      className={`px-4 py-3.5 text-left text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0F6B4B] bg-[#ECF6F1] text-[#0F6B4B]'
                          : 'border-[#E5E7EB] text-[#111315] hover:bg-[#F6F7F8]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#111315] mb-1.5">Country and currency</h1>
                <p className="text-sm text-[#5C6470]">
                  Choose your primary selling region and default checkout currency.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Country</label>
                  <select
                    value={country}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white"
                  >
                    {COUNTRIES_CURRENCIES.map((c) => (
                      <option key={c.country} value={c.country}>
                        {c.country}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white"
                  >
                    {COUNTRIES_CURRENCIES.map((c) => (
                      <option key={c.currency} value={c.currency}>
                        {c.currency} ({c.symbol})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#111315] mb-1.5">Add a store logo</h1>
                <p className="text-sm text-[#5C6470]">
                  Optional. Upload an image now or use your wordmark and add a logo later in Settings.
                </p>
              </div>
              <div className="flex items-center gap-5 p-5 border border-dashed border-[#D1D5DB] rounded-xl">
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E5E7EB] shrink-0">
                  {logoUrl ? (
                    <SmartImage src={logoUrl} alt="Store logo" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#5C6470]">
                      <ImagePlus className="w-6 h-6" strokeWidth={1.5} />
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="px-4 py-2 text-xs font-medium bg-[#111315] text-white rounded-lg hover:bg-[#272B30] cursor-pointer"
                    >
                      {logoUrl ? 'Change logo' : 'Upload or pick image'}
                    </button>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl('')}
                        className="px-3 py-2 text-xs font-medium text-[#5C6470] border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8] cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#6B7280]">PNG, JPEG, or WebP up to 2 MB.</p>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#111315] mb-1.5">Choose a storefront theme</h1>
                <p className="text-sm text-[#5C6470]">
                  You can customize sections, colors, typography, or switch themes anytime.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {THEME_LIST.map((preset) => {
                  const selected = themeId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setThemeId(preset.id)}
                      className={`text-left rounded-xl overflow-hidden border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0F6B4B] ring-1 ring-[#0F6B4B]'
                          : 'border-[#E5E7EB] hover:border-[#9CA3AF]'
                      }`}
                    >
                      <div className="aspect-[16/10] bg-[#EFEFED] relative overflow-hidden">
                        <SmartImage
                          src={preset.previewImage}
                          alt={preset.name}
                          className="w-full h-full object-cover"
                        />
                        {selected && (
                          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#0F6B4B] text-white flex items-center justify-center">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="p-3.5">
                        <p className="text-xs font-semibold text-[#111315] mb-0.5">{preset.name}</p>
                        <p className="text-[11px] text-[#5C6470]">{preset.category}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#111315] mb-1.5">Review and launch</h1>
                <p className="text-sm text-[#5C6470]">
                  Confirm your store settings before provisioning your independent workspace.
                </p>
              </div>
              <dl className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5C6470]">Store name</dt>
                  <dd className="font-medium text-[#111315]">{name}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5C6470]">Public URL</dt>
                  <dd className="font-mono text-xs text-[#111315]">/store/{slugify(slug || name)}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5C6470]">Category</dt>
                  <dd className="font-medium text-[#111315]">{category}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5C6470]">Region</dt>
                  <dd className="font-medium text-[#111315]">
                    {country} · {currency}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#5C6470]">Theme</dt>
                  <dd className="font-medium text-[#111315]">
                    {THEME_LIST.find((t) => t.id === themeId)?.name}
                  </dd>
                </div>
              </dl>

              <label className="flex items-start gap-3 p-4 rounded-lg bg-[#F6F7F8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={seedDemoData}
                  onChange={(e) => setSeedDemoData(e.target.checked)}
                  className="mt-0.5 accent-[#0F6B4B]"
                />
                <span className="text-xs text-[#3F4650] leading-relaxed">
                  <strong className="font-semibold text-[#111315] block mb-0.5">
                    Seed starter catalog and sample orders
                  </strong>
                  Adds 3 sample products, a WELCOME15 coupon, 2 sample orders, 2 customers, and 1 marketing campaign so you can preview your dashboard and storefront right away.
                </span>
              </label>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-[#E5E7EB] flex items-center justify-between">
            <button
              type="button"
              disabled={step === 0 || submitting}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#3F4650] border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8] disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                disabled={!canProceed()}
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-40 cursor-pointer"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleCreate}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Creating store...' : 'Complete setup'}
              </button>
            )}
          </div>
        </div>
      </main>

      <ImagePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={setLogoUrl}
        currentUrl={logoUrl}
        title="Select store logo"
      />
    </div>
  );
}
