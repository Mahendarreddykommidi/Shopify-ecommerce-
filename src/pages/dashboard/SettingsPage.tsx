import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  getStoreSettings,
  saveStoreSettings,
  updateStore,
} from '../../services/firestoreService';
import { COUNTRIES_CURRENCIES, DEFAULT_SHIPPING_METHODS } from '../../data/themesAndDemo';
import { ImagePickerModal } from '../../components/ImagePickerModal';
import { SmartImage } from '../../components/SmartImage';
import type { ShippingMethod, StaffMember } from '../../types/commerce';

type SettingsTab = 'general' | 'payments' | 'shipping' | 'checkout' | 'domains' | 'staff';

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'general', label: 'Store & profile' },
  { id: 'payments', label: 'Payments' },
  { id: 'shipping', label: 'Shipping & taxes' },
  { id: 'checkout', label: 'Checkout & alerts' },
  { id: 'domains', label: 'Domains' },
  { id: 'staff', label: 'Staff' },
];

export function SettingsPage() {
  const { user, activeStore, refreshStores, updateUserDisplayName } = useAuth();
  const [tab, setTab] = useState<SettingsTab>('general');
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState({ razorpayConfigured: false, stripeConfigured: false });

  // Store public fields
  const [storeName, setStoreName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [logoUrl, setLogoUrl] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [profileName, setProfileName] = useState('');

  // Private settings
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [address, setAddress] = useState('');
  const [taxRate, setTaxRate] = useState(0);
  const [taxIncluded, setTaxIncluded] = useState(false);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>(DEFAULT_SHIPPING_METHODS);
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [stripeEnabled, setStripeEnabled] = useState(true);
  const [codEnabled, setCodEnabled] = useState(true);
  const [checkoutRequirePhone, setCheckoutRequirePhone] = useState(true);
  const [customerAccountsEnabled, setCustomerAccountsEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);

  const { data: settings } = useQuery({
    queryKey: ['settings', activeStore?.id],
    queryFn: () => getStoreSettings(activeStore!.id),
    enabled: Boolean(activeStore?.id),
  });

  useEffect(() => {
    void fetch('/api/health')
      .then((r) => r.json())
      .then((data: { payments?: { razorpayConfigured: boolean; stripeConfigured: boolean } }) => {
        if (data.payments) setGatewayStatus(data.payments);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeStore) {
      setStoreName(activeStore.name);
      setCurrency(activeStore.currency);
      setLogoUrl(activeStore.logoUrl || '');
      setCustomDomain(activeStore.customDomain || '');
      setIsPublished(activeStore.isPublished);
    }
    if (user) {
      setProfileName(user.displayName || '');
    }
  }, [activeStore, user]);

  useEffect(() => {
    if (!settings) return;
    setSupportEmail(settings.supportEmail || '');
    setSupportPhone(settings.supportPhone || '');
    setAddress(settings.address || '');
    setTaxRate(Number(settings.taxRate || 0));
    setTaxIncluded(Boolean(settings.taxIncluded));
    setShippingMethods(settings.shippingMethods?.length ? settings.shippingMethods : DEFAULT_SHIPPING_METHODS);
    setRazorpayEnabled(Boolean(settings.razorpayEnabled));
    setStripeEnabled(Boolean(settings.stripeEnabled));
    setCodEnabled(Boolean(settings.codEnabled));
    setCheckoutRequirePhone(Boolean(settings.checkoutRequirePhone));
    setCustomerAccountsEnabled(Boolean(settings.customerAccountsEnabled));
    setNotificationsEnabled(Boolean(settings.notificationsEnabled));
    setStaffMembers(settings.staffMembers || []);
  }, [settings]);

  const handleSave = async () => {
    if (!activeStore || !user) return;
    setSaving(true);
    try {
      await updateStore(activeStore.id, {
        name: storeName.trim() || activeStore.name,
        currency,
        logoUrl,
        customDomain: customDomain.trim().toLowerCase(),
        isPublished,
      });
      await saveStoreSettings(activeStore.id, user.uid, {
        supportEmail,
        supportPhone,
        address,
        taxRate,
        taxIncluded,
        shippingMethods: shippingMethods.slice(0, 10),
        razorpayEnabled,
        stripeEnabled,
        codEnabled,
        checkoutRequirePhone,
        customerAccountsEnabled,
        notificationsEnabled,
        staffMembers: staffMembers.slice(0, 10),
      });
      if (profileName.trim() && profileName.trim() !== (user.displayName || '')) {
        await updateUserDisplayName(profileName.trim());
      }
      await refreshStores();
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Settings</h1>
          <p className="text-sm text-[#5C6470] mt-0.5">
            Manage store configuration, payments, shipping, taxes, domains, and staff.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save settings'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <nav className="md:col-span-3 space-y-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`w-full text-left px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-white border border-[#E5E7EB] text-[#111315]'
                  : 'text-[#5C6470] hover:text-[#111315] hover:bg-white/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="md:col-span-9 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
          {tab === 'general' && (
            <>
              <h2 className="text-sm font-semibold text-[#111315]">Store details</h2>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E5E7EB]">
                  <SmartImage src={logoUrl} alt="Store logo" className="w-full h-full object-cover" />
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="px-3 py-1.5 text-xs font-medium border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8] cursor-pointer"
                >
                  Change logo
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Store name</label>
                  <input
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
                  >
                    {COUNTRIES_CURRENCIES.map((c) => (
                      <option key={c.currency} value={c.currency}>
                        {c.currency} — {c.country}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Support email</label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Support phone</label>
                  <input
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">Business address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, city, postal code"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#3F4650]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-[#0F6B4B]"
                />
                Storefront is publicly visible
              </label>

              <div className="pt-5 border-t border-[#E5E7EB]">
                <h3 className="text-sm font-semibold text-[#111315] mb-3">Merchant profile</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#3F4650] mb-1">Display name</label>
                    <input
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3F4650] mb-1">Account email</label>
                    <input
                      disabled
                      value={user?.email || ''}
                      className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-[#F6F7F8] text-[#5C6470]"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'payments' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-[#111315]">Payment providers</h2>
                <p className="text-xs text-[#5C6470] mt-1">
                  Secret keys are never saved in the browser. Configure <code className="font-mono">RAZORPAY_KEY_SECRET</code> and <code className="font-mono">STRIPE_SECRET_KEY</code> as server environment variables for live charges.
                </p>
              </div>
              <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
                <label className="py-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[#111315]">Razorpay (India & UPI)</p>
                    <p className="text-xs text-[#5C6470]">
                      Server-side HMAC-SHA256 verification ·{' '}
                      {gatewayStatus.razorpayConfigured ? 'Live credentials detected' : 'Signed sandbox mode'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={razorpayEnabled}
                    onChange={(e) => setRazorpayEnabled(e.target.checked)}
                    className="accent-[#0F6B4B] w-4 h-4"
                  />
                </label>
                <label className="py-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[#111315]">Stripe (International cards)</p>
                    <p className="text-xs text-[#5C6470]">
                      Server PaymentIntent & webhook signature check ·{' '}
                      {gatewayStatus.stripeConfigured ? 'Live credentials detected' : 'Signed sandbox mode'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={stripeEnabled}
                    onChange={(e) => setStripeEnabled(e.target.checked)}
                    className="accent-[#0F6B4B] w-4 h-4"
                  />
                </label>
                <label className="py-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[#111315]">Cash on delivery (COD)</p>
                    <p className="text-xs text-[#5C6470]">Collect payment when the order arrives.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={codEnabled}
                    onChange={(e) => setCodEnabled(e.target.checked)}
                    className="accent-[#0F6B4B] w-4 h-4"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'shipping' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-semibold text-[#111315] mb-3">Tax rate</h2>
                <div className="flex flex-wrap items-center gap-4">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step="0.5"
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-28 px-3 py-2 text-sm tabular-nums border border-[#E5E7EB] rounded-lg"
                  />
                  <span className="text-xs text-[#5C6470]">% applied at checkout</span>
                  <label className="flex items-center gap-2 text-xs text-[#3F4650]">
                    <input
                      type="checkbox"
                      checked={taxIncluded}
                      onChange={(e) => setTaxIncluded(e.target.checked)}
                      className="accent-[#0F6B4B]"
                    />
                    Prices already include tax
                  </label>
                </div>
              </div>

              <div className="pt-5 border-t border-[#E5E7EB] space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#111315]">Delivery rates</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setShippingMethods((p) => [
                        ...p,
                        { id: `ship_${Date.now()}`, name: 'Next Day', price: 25, estimatedDays: '1 day' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F6B4B] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add rate
                  </button>
                </div>
                {shippingMethods.map((m, idx) => (
                  <div key={m.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      value={m.name}
                      onChange={(e) =>
                        setShippingMethods((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                      }
                      className="col-span-5 px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
                    />
                    <input
                      type="number"
                      min={0}
                      value={m.price}
                      onChange={(e) =>
                        setShippingMethods((p) =>
                          p.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x)),
                        )
                      }
                      className="col-span-2 px-3 py-2 text-xs tabular-nums border border-[#E5E7EB] rounded-lg"
                    />
                    <input
                      value={m.estimatedDays}
                      onChange={(e) =>
                        setShippingMethods((p) =>
                          p.map((x, i) => (i === idx ? { ...x, estimatedDays: e.target.value } : x)),
                        )
                      }
                      className="col-span-4 px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setShippingMethods((p) => p.filter((_, i) => i !== idx))}
                      className="col-span-1 p-1.5 text-[#5C6470] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'checkout' && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-[#111315]">Checkout & notifications</h2>
              <label className="flex items-center justify-between py-2 text-sm text-[#3F4650] cursor-pointer">
                <span>Require customer phone number at checkout</span>
                <input
                  type="checkbox"
                  checked={checkoutRequirePhone}
                  onChange={(e) => setCheckoutRequirePhone(e.target.checked)}
                  className="accent-[#0F6B4B]"
                />
              </label>
              <label className="flex items-center justify-between py-2 text-sm text-[#3F4650] cursor-pointer">
                <span>Allow customer account sign-in on storefront</span>
                <input
                  type="checkbox"
                  checked={customerAccountsEnabled}
                  onChange={(e) => setCustomerAccountsEnabled(e.target.checked)}
                  className="accent-[#0F6B4B]"
                />
              </label>
              <label className="flex items-center justify-between py-2 text-sm text-[#3F4650] cursor-pointer">
                <span>Send order confirmation & low-stock alerts</span>
                <input
                  type="checkbox"
                  checked={notificationsEnabled}
                  onChange={(e) => setNotificationsEnabled(e.target.checked)}
                  className="accent-[#0F6B4B]"
                />
              </label>
            </div>
          )}

          {tab === 'domains' && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-[#111315]">Storefront domain</h2>
              <div>
                <p className="text-xs text-[#5C6470] mb-1">Default Kestrel URL</p>
                <p className="font-mono text-xs text-[#111315] bg-[#F6F7F8] px-3 py-2 rounded-lg border border-[#E5E7EB]">
                  {window.location.origin}/store/{activeStore?.slug}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">
                  Custom domain (optional)
                </label>
                <input
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="shop.yourbrand.com"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                />
                <p className="text-xs text-[#5C6470] mt-2 leading-relaxed">
                  Point a CNAME record from your DNS provider to your deployed Kestrel hostname to activate custom domain routing.
                </p>
              </div>
            </div>
          )}

          {tab === 'staff' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#111315]">Staff & permissions</h2>
                <button
                  type="button"
                  onClick={() =>
                    setStaffMembers((p) => [...p, { name: '', email: '', role: 'Staff' }])
                  }
                  className="text-xs font-medium text-[#0F6B4B] hover:underline cursor-pointer"
                >
                  + Add member
                </button>
              </div>
              {staffMembers.map((m, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    value={m.name}
                    placeholder="Name"
                    onChange={(e) =>
                      setStaffMembers((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                    }
                    className="col-span-4 px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
                  />
                  <input
                    value={m.email}
                    placeholder="Email"
                    onChange={(e) =>
                      setStaffMembers((p) => p.map((x, i) => (i === idx ? { ...x, email: e.target.value } : x)))
                    }
                    className="col-span-5 px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
                  />
                  <select
                    value={m.role}
                    onChange={(e) =>
                      setStaffMembers((p) =>
                        p.map((x, i) => (i === idx ? { ...x, role: e.target.value as StaffMember['role'] } : x)),
                      )
                    }
                    className="col-span-2 px-2 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
                  >
                    <option value="Owner">Owner</option>
                    <option value="Manager">Manager</option>
                    <option value="Staff">Staff</option>
                  </select>
                  <button
                    type="button"
                    disabled={m.role === 'Owner' && idx === 0}
                    onClick={() => setStaffMembers((p) => p.filter((_, i) => i !== idx))}
                    className="col-span-1 p-1.5 text-[#5C6470] hover:text-[#B91C1C] disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ImagePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={setLogoUrl}
        currentUrl={logoUrl}
        title="Choose store logo"
      />
    </div>
  );
}
