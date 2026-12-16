import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listOrders } from '../../services/firestoreService';
import { formatDateShort, formatMoney, toMillis } from '../../data/themesAndDemo';
import { StatusText } from '../../components/StatusText';
import type { FulfillmentStatus } from '../../types/commerce';

const STATUS_TABS: ('all' | FulfillmentStatus)[] = [
  'all',
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export function OrdersPage() {
  const { user, activeStore } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FulfillmentStatus>('all');

  const storeId = activeStore?.id || '';
  const uid = user?.uid || '';
  const currency = activeStore?.currency || 'USD';

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders', storeId],
    queryFn: () => listOrders(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
      .filter((o) => {
        if (statusFilter !== 'all' && o.fulfillmentStatus !== statusFilter) return false;
        if (!q) return true;
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerEmail.toLowerCase().includes(q)
        );
      });
  }, [orders, search, statusFilter]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Orders</h1>
        <p className="text-sm text-[#5C6470] mt-0.5 tabular-nums">
          {orders.length} total {orders.length === 1 ? 'order' : 'orders'}
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-[#F3F4F6] rounded-lg overflow-x-auto max-w-full">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab ? 'bg-white text-[#111315]' : 'text-[#5C6470] hover:text-[#111315]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-[#5C6470] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order # or customer..."
              className="pl-8 pr-3 py-1.5 text-xs border border-[#E5E7EB] rounded-lg w-60 focus:border-[#0F6B4B]"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-[#F3F4F6] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5C6470]">
            No orders match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F9FA] text-xs text-[#5C6470] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Order</th>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Customer</th>
                  <th className="py-2.5 px-4 font-medium">Items</th>
                  <th className="py-2.5 px-4 font-medium">Payment</th>
                  <th className="py-2.5 px-4 font-medium">Fulfillment</th>
                  <th className="py-2.5 px-5 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F9FAFB]">
                    <td className="py-3 px-5">
                      <Link
                        to={`/dashboard/orders/${order.id}`}
                        className="font-mono text-xs font-semibold text-[#0F6B4B] hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C6470] whitespace-nowrap">
                      {formatDateShort(order.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-medium text-[#111315]">{order.customerName}</p>
                      <p className="text-[11px] text-[#6B7280]">{order.customerEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C6470] tabular-nums">
                      {(order.items || []).reduce((s, i) => s + i.quantity, 0)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={order.paymentStatus} />
                      <span className="block text-[11px] text-[#6B7280] uppercase">{order.paymentMethod}</span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={order.fulfillmentStatus} />
                    </td>
                    <td className="py-3 px-5 text-right text-xs font-semibold tabular-nums text-[#111315]">
                      {formatMoney(order.total, order.currency || currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
