import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { listCustomers, listOrders, saveCustomer } from '../../services/firestoreService';
import { formatDateShort, formatMoney } from '../../data/themesAndDemo';
import type { Customer } from '../../types/commerce';

const SEGMENTS: ('all' | Customer['segment'])[] = ['all', 'VIP', 'Returning', 'New', 'At Risk'];

export function CustomersPage() {
  const { user, activeStore } = useAuth();
  const queryClient = useQueryClient();
  const storeId = activeStore?.id || '';
  const uid = user?.uid || '';
  const currency = activeStore?.currency || 'USD';

  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState<'all' | Customer['segment']>('all');
  const [selected, setSelected] = useState<Customer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    segment: 'New' as Customer['segment'],
    notes: '',
  });

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['customers', storeId],
    queryFn: () => listCustomers(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['orders', storeId],
    queryFn: () => listOrders(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (segment !== 'all' && c.segment !== segment) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
    });
  }, [customers, search, segment]);

  const selectedOrders = useMemo(() => {
    if (!selected) return [];
    return orders.filter((o) => o.customerEmail.toLowerCase() === selected.email.toLowerCase());
  }, [orders, selected]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId || !uid || !form.name.trim() || !form.email.trim()) return;
    try {
      await saveCustomer(storeId, uid, form);
      await queryClient.invalidateQueries({ queryKey: ['customers', storeId] });
      toast.success('Customer added');
      setModalOpen(false);
      setForm({ name: '', email: '', phone: '', address: '', segment: 'New', notes: '' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save customer');
    }
  };

  const handleUpdateSelected = async () => {
    if (!storeId || !uid || !selected) return;
    try {
      await saveCustomer(storeId, uid, selected, selected.id);
      await queryClient.invalidateQueries({ queryKey: ['customers', storeId] });
      toast.success('Customer notes saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update customer');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Customers</h1>
          <p className="text-sm text-[#5C6470] mt-0.5 tabular-nums">{customers.length} profiles</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add customer
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${selected ? 'lg:col-span-8' : 'lg:col-span-12'} bg-white border border-[#E5E7EB] rounded-xl overflow-hidden`}>
          <div className="p-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 bg-[#F3F4F6] rounded-lg">
              {SEGMENTS.map((seg) => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => setSegment(seg)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    segment === seg ? 'bg-white text-[#111315]' : 'text-[#5C6470] hover:text-[#111315]'
                  }`}
                >
                  {seg === 'all' ? 'All' : seg}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5C6470] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#E5E7EB] rounded-lg w-52"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-11 bg-[#F3F4F6] rounded animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#5C6470]">No customers found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8F9FA] text-xs text-[#5C6470] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2.5 px-5 font-medium">Customer</th>
                    <th className="py-2.5 px-4 font-medium">Segment</th>
                    <th className="py-2.5 px-4 font-medium text-right">Orders</th>
                    <th className="py-2.5 px-5 font-medium text-right">Total spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className={`cursor-pointer transition-colors ${
                        selected?.id === c.id ? 'bg-[#ECF6F1]/60' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <td className="py-3 px-5">
                        <p className="text-xs font-semibold text-[#111315]">{c.name}</p>
                        <p className="text-[11px] text-[#6B7280]">{c.email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#3F4650]">{c.segment}</td>
                      <td className="py-3 px-4 text-right text-xs tabular-nums text-[#3F4650]">
                        {c.ordersCount}
                      </td>
                      <td className="py-3 px-5 text-right text-xs font-medium tabular-nums text-[#111315]">
                        {formatMoney(c.totalSpent, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selected && (
          <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5 self-start">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#111315]">{selected.name}</h2>
                <p className="text-xs text-[#5C6470]">{selected.email}</p>
                {selected.phone && <p className="text-xs text-[#5C6470]">{selected.phone}</p>}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-[#5C6470] hover:text-[#111315] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selected.address && (
              <div className="text-xs">
                <p className="font-medium text-[#111315] mb-1">Address</p>
                <p className="text-[#5C6470]">{selected.address}</p>
              </div>
            )}

            <div className="space-y-3 pt-3 border-t border-[#E5E7EB]">
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">Segment</label>
                <select
                  value={selected.segment}
                  onChange={(e) =>
                    setSelected({ ...selected, segment: e.target.value as Customer['segment'] })
                  }
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E7EB] rounded-lg bg-white"
                >
                  {(['VIP', 'Returning', 'New', 'At Risk'] as const).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">Notes</label>
                <textarea
                  rows={3}
                  value={selected.notes}
                  onChange={(e) => setSelected({ ...selected, notes: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <button
                type="button"
                onClick={handleUpdateSelected}
                className="w-full py-2 text-xs font-medium bg-[#111315] text-white rounded-lg hover:bg-[#272B30] cursor-pointer"
              >
                Save profile
              </button>
            </div>

            <div className="pt-4 border-t border-[#E5E7EB]">
              <h3 className="text-xs font-semibold text-[#111315] mb-2">
                Order history ({selectedOrders.length})
              </h3>
              {selectedOrders.length === 0 ? (
                <p className="text-xs text-[#5C6470]">No matched orders yet.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {selectedOrders.map((o) => (
                    <li key={o.id} className="flex justify-between">
                      <span className="font-mono text-[#0F6B4B]">
                        {o.orderNumber} · {formatDateShort(o.createdAt)}
                      </span>
                      <span className="tabular-nums font-medium">{formatMoney(o.total, currency)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#111315]">Add customer</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <input
              required
              type="email"
              placeholder="Email address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <input
              placeholder="Phone number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <input
              placeholder="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <textarea
              rows={2}
              placeholder="Notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] cursor-pointer"
            >
              Save customer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
