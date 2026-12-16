import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  createCampaign,
  listCampaigns,
  listCustomers,
  listOrders,
} from '../../services/firestoreService';
import { formatDateShort, formatMoney } from '../../data/themesAndDemo';
import { StatusText } from '../../components/StatusText';
import type { Campaign } from '../../types/commerce';

export function MarketingPage() {
  const { user, activeStore } = useAuth();
  const queryClient = useQueryClient();
  const storeId = activeStore?.id || '';
  const uid = user?.uid || '';
  const currency = activeStore?.currency || 'USD';

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    channel: 'email' as Campaign['channel'],
    subject: '',
    segment: 'All Customers',
    status: 'draft' as Campaign['status'],
  });

  const { data: campaigns = [] } = useQuery({
    queryKey: ['campaigns', storeId],
    queryFn: () => listCampaigns(storeId, uid),
    enabled: Boolean(storeId && uid),
  });
  const { data: customers = [] } = useQuery({
    queryKey: ['customers', storeId],
    queryFn: () => listCustomers(storeId, uid),
    enabled: Boolean(storeId && uid),
  });
  const { data: orders = [] } = useQuery({
    queryKey: ['orders', storeId],
    queryFn: () => listOrders(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const pendingCheckouts = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'pending' && o.paymentMethod !== 'cod'),
    [orders],
  );

  const segmentCounts = useMemo(() => {
    const counts: Record<string, number> = { VIP: 0, Returning: 0, New: 0, 'At Risk': 0 };
    customers.forEach((c) => {
      counts[c.segment] = (counts[c.segment] || 0) + 1;
    });
    return Object.entries(counts);
  }, [customers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId || !uid || !form.name.trim()) return;
    try {
      await createCampaign(storeId, uid, form);
      await queryClient.invalidateQueries({ queryKey: ['campaigns', storeId] });
      toast.success('Campaign created');
      setOpen(false);
      setForm({ name: '', channel: 'email', subject: '', segment: 'All Customers', status: 'draft' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save campaign');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Marketing</h1>
          <p className="text-sm text-[#5C6470] mt-0.5">
            Coordinate email broadcasts, promotional banners, audience segments, and unpaid checkouts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New campaign
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
          <p className="text-xs text-[#5C6470] mb-1">Active campaigns</p>
          <p className="text-xl font-bold tabular-nums text-[#111315]">
            {campaigns.filter((c) => c.status === 'active').length}
          </p>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
          <p className="text-xs text-[#5C6470] mb-1">Attributed revenue</p>
          <p className="text-xl font-bold tabular-nums text-[#111315]">
            {formatMoney(campaigns.reduce((s, c) => s + (c.revenue || 0), 0), currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
          <p className="text-xs text-[#5C6470] mb-1">Unpaid / abandoned checkouts</p>
          <p className="text-xl font-bold tabular-nums text-[#111315]">{pendingCheckouts.length}</p>
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7EB]">
          <h2 className="text-sm font-semibold text-[#111315]">Campaigns</h2>
        </div>
        {campaigns.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5C6470]">No campaigns created yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F9FA] text-xs text-[#5C6470] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Campaign</th>
                  <th className="py-2.5 px-4 font-medium">Channel</th>
                  <th className="py-2.5 px-4 font-medium">Audience</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-5 font-medium text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {campaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-5">
                      <p className="text-xs font-semibold text-[#111315]">{c.name}</p>
                      <p className="text-[11px] text-[#6B7280]">{c.subject || 'No subject line'}</p>
                    </td>
                    <td className="py-3 px-4 text-xs capitalize text-[#3F4650]">{c.channel}</td>
                    <td className="py-3 px-4 text-xs text-[#5C6470]">{c.segment}</td>
                    <td className="py-3 px-4">
                      <StatusText status={c.status} />
                    </td>
                    <td className="py-3 px-5 text-right text-xs font-medium tabular-nums">
                      {formatMoney(c.revenue || 0, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#111315] mb-4">Customer segments</h2>
          <div className="divide-y divide-[#E5E7EB]">
            {segmentCounts.map(([seg, count]) => (
              <div key={seg} className="py-3 flex items-center justify-between text-xs">
                <span className="font-medium text-[#111315]">{seg}</span>
                <span className="text-[#5C6470] tabular-nums">{count} customers</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#111315] mb-4">Unpaid checkouts</h2>
          {pendingCheckouts.length === 0 ? (
            <p className="text-xs text-[#5C6470]">No pending online checkouts awaiting recovery.</p>
          ) : (
            <ul className="divide-y divide-[#E5E7EB] text-xs">
              {pendingCheckouts.map((o) => (
                <li key={o.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-[#111315]">{o.customerEmail}</p>
                    <p className="text-[#6B7280]">
                      {o.orderNumber} · {formatDateShort(o.createdAt)}
                    </p>
                  </div>
                  <span className="tabular-nums font-medium">{formatMoney(o.total, currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#111315]">Create campaign</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Campaign name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value as Campaign['channel'] })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
              >
                <option value="email">Email</option>
                <option value="banner">Promotional banner</option>
                <option value="discount">Discount campaign</option>
              </select>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Campaign['status'] })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="active">Active</option>
              </select>
            </div>
            <input
              placeholder="Email subject or headline"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <select
              value={form.segment}
              onChange={(e) => setForm({ ...form, segment: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
            >
              <option>All Customers</option>
              <option>VIP</option>
              <option>Returning</option>
              <option>New</option>
              <option>At Risk</option>
            </select>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] cursor-pointer"
            >
              Save campaign
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
