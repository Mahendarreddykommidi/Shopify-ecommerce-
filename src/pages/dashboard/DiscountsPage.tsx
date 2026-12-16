import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { deleteDiscount, listDiscounts, saveDiscount } from '../../services/firestoreService';
import { formatMoney } from '../../data/themesAndDemo';
import { StatusText } from '../../components/StatusText';
import type { Discount } from '../../types/commerce';

export function DiscountsPage() {
  const { user, activeStore } = useAuth();
  const queryClient = useQueryClient();
  const storeId = activeStore?.id || '';
  const uid = user?.uid || '';
  const currency = activeStore?.currency || 'USD';

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    type: 'percentage' as Discount['type'],
    value: 10,
    minOrderAmount: 0,
    usageLimit: 100,
    expiresAt: '2027-12-31',
    active: true,
  });

  const { data: discounts = [], isLoading } = useQuery({
    queryKey: ['discounts', storeId],
    queryFn: () => listDiscounts(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId || !uid) return;
    try {
      await saveDiscount(storeId, uid, {
        ...form,
        usageCount: 0,
      });
      await queryClient.invalidateQueries({ queryKey: ['discounts', storeId] });
      toast.success(`Discount ${form.code.toUpperCase()} saved`);
      setOpen(false);
      setForm({
        code: '',
        type: 'percentage',
        value: 10,
        minOrderAmount: 0,
        usageLimit: 100,
        expiresAt: '2027-12-31',
        active: true,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save discount');
    }
  };

  const toggleActive = async (d: Discount) => {
    if (!storeId || !uid) return;
    try {
      await saveDiscount(storeId, uid, {
        code: d.code,
        type: d.type,
        value: d.value,
        minOrderAmount: d.minOrderAmount,
        usageLimit: d.usageLimit,
        usageCount: d.usageCount,
        expiresAt: d.expiresAt,
        active: !d.active,
      });
      await queryClient.invalidateQueries({ queryKey: ['discounts', storeId] });
      toast.success(d.active ? 'Discount paused' : 'Discount activated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update');
    }
  };

  const handleDelete = async (code: string) => {
    if (!storeId) return;
    try {
      await deleteDiscount(storeId, code);
      await queryClient.invalidateQueries({ queryKey: ['discounts', storeId] });
      toast.success(`Deleted ${code}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Discounts</h1>
          <p className="text-sm text-[#5C6470] mt-0.5">
            Create percentage, fixed-amount, and free shipping coupon codes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create discount
        </button>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-11 bg-[#F3F4F6] rounded animate-pulse" />
            ))}
          </div>
        ) : discounts.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5C6470]">
            No discount codes yet. Create a coupon to share with customers.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F9FA] text-xs text-[#5C6470] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Code</th>
                  <th className="py-2.5 px-4 font-medium">Offer</th>
                  <th className="py-2.5 px-4 font-medium">Min order</th>
                  <th className="py-2.5 px-4 font-medium">Usage</th>
                  <th className="py-2.5 px-4 font-medium">Expires</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {discounts.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F9FAFB]">
                    <td className="py-3 px-5 font-mono text-xs font-semibold text-[#111315]">{d.code}</td>
                    <td className="py-3 px-4 text-xs text-[#3F4650] tabular-nums">
                      {d.type === 'percentage'
                        ? `${d.value}% off`
                        : d.type === 'fixed'
                          ? `${formatMoney(d.value, currency)} off`
                          : 'Free shipping'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C6470] tabular-nums">
                      {d.minOrderAmount > 0 ? formatMoney(d.minOrderAmount, currency) : 'None'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C6470] tabular-nums">
                      {d.usageCount} / {d.usageLimit || '∞'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C6470]">{d.expiresAt || 'Never'}</td>
                    <td className="py-3 px-4">
                      <StatusText status={d.active ? 'active' : 'inactive'} />
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => toggleActive(d)}
                          className="text-xs font-medium text-[#0F6B4B] hover:underline cursor-pointer"
                        >
                          {d.active ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          aria-label="Delete discount"
                          onClick={() => handleDelete(d.code)}
                          className="p-1.5 text-[#5C6470] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#111315]">Create discount</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1">Coupon code</label>
              <input
                required
                placeholder="SPRING20"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-[#E5E7EB] rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as Discount['type'] })}
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
                >
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed amount</option>
                  <option value="free_shipping">Free shipping</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">
                  {form.type === 'percentage' ? 'Percent (%)' : form.type === 'fixed' ? `Amount (${currency})` : 'Value'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={form.type === 'percentage' ? 100 : 1000000}
                  disabled={form.type === 'free_shipping'}
                  value={form.type === 'free_shipping' ? 0 : form.value}
                  onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E7EB] rounded-lg disabled:bg-[#F3F4F6]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">Min order amount</label>
                <input
                  type="number"
                  min={0}
                  value={form.minOrderAmount}
                  onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">Usage limit (0 = ∞)</label>
                <input
                  type="number"
                  min={0}
                  value={form.usageLimit}
                  onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E7EB] rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1">Expiration date</label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] cursor-pointer"
            >
              Save discount
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
