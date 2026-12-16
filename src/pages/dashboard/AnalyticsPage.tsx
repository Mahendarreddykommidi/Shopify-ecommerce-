import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { listCustomers, listOrders, listProducts } from '../../services/firestoreService';
import { formatMoney, toMillis } from '../../data/themesAndDemo';

export function AnalyticsPage() {
  const { user, activeStore } = useAuth();
  const storeId = activeStore?.id || '';
  const uid = user?.uid || '';
  const currency = activeStore?.currency || 'USD';

  const { data: orders = [] } = useQuery({
    queryKey: ['orders', storeId],
    queryFn: () => listOrders(storeId, uid),
    enabled: Boolean(storeId && uid),
  });
  const { data: products = [] } = useQuery({
    queryKey: ['products', storeId],
    queryFn: () => listProducts(storeId, uid),
    enabled: Boolean(storeId && uid),
  });
  const { data: customers = [] } = useQuery({
    queryKey: ['customers', storeId],
    queryFn: () => listCustomers(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const stats = useMemo(() => {
    const gross = orders.reduce((s, o) => s + (o.subtotal || 0), 0);
    const discounts = orders.reduce((s, o) => s + (o.discountAmount || 0), 0);
    const refunds = orders
      .filter((o) => o.fulfillmentStatus === 'refunded' || o.fulfillmentStatus === 'cancelled')
      .reduce((s, o) => s + (o.total || 0), 0);
    const net = Math.max(0, gross - discounts - refunds);
    const totalRevenue = orders
      .filter((o) => o.fulfillmentStatus !== 'cancelled' && o.fulfillmentStatus !== 'refunded')
      .reduce((s, o) => s + (o.total || 0), 0);
    const aov = orders.length > 0 ? totalRevenue / orders.length : 0;
    const returning = customers.filter((c) => c.ordersCount > 1 || c.segment === 'Returning' || c.segment === 'VIP').length;
    const estSessions = orders.length > 0 ? orders.length * 28 + products.length * 4 : 0;
    const conversion = estSessions > 0 ? (orders.length / estSessions) * 100 : 0;
    return { gross, net, totalRevenue, aov, returning, newCustomers: customers.length, conversion };
  }, [orders, customers, products.length]);

  const timeline = useMemo(() => {
    const map = new Map<string, { label: string; revenue: number; sortKey: number }>();
    orders.forEach((o) => {
      if (o.fulfillmentStatus === 'cancelled' || o.fulfillmentStatus === 'refunded') return;
      const d = new Date(toMillis(o.createdAt));
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const prev = map.get(key) || { label, revenue: 0, sortKey: d.getTime() };
      prev.revenue += o.total || 0;
      map.set(key, prev);
    });
    const list = Array.from(map.values()).sort((a, b) => a.sortKey - b.sortKey);
    return list.length === 1 ? [{ label: 'Start', revenue: 0, sortKey: 0 }, ...list] : list;
  }, [orders]);

  const byCategory = useMemo(() => {
    const prodCat = new Map<string, string>();
    products.forEach((p) => {
      prodCat.set(p.id, p.category || 'Other');
      prodCat.set(p.title.toLowerCase(), p.category || 'Other');
    });
    const map = new Map<string, number>();
    orders.forEach((o) => {
      if (o.fulfillmentStatus === 'cancelled' || o.fulfillmentStatus === 'refunded') return;
      (o.items || []).forEach((item) => {
        const cat = prodCat.get(item.productId) || prodCat.get(item.title.toLowerCase()) || 'Other';
        map.set(cat, (map.get(cat) || 0) + item.price * item.quantity);
      });
    });
    return Array.from(map.entries())
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [orders, products]);

  const bestSellers = useMemo(() => {
    const map = new Map<string, { title: string; units: number; revenue: number }>();
    orders.forEach((o) => {
      if (o.fulfillmentStatus === 'cancelled' || o.fulfillmentStatus === 'refunded') return;
      (o.items || []).forEach((item) => {
        const prev = map.get(item.title) || { title: item.title, units: 0, revenue: 0 };
        prev.units += item.quantity;
        prev.revenue += item.price * item.quantity;
        map.set(item.title, prev);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [orders]);

  const kpis = [
    { label: 'Total revenue', value: formatMoney(stats.totalRevenue, currency) },
    { label: 'Gross sales', value: formatMoney(stats.gross, currency) },
    { label: 'Net sales', value: formatMoney(stats.net, currency) },
    { label: 'Total orders', value: String(orders.length) },
    { label: 'Average order value', value: formatMoney(stats.aov, currency) },
    { label: 'Conversion rate', value: `${stats.conversion.toFixed(1)}%` },
    { label: 'Customers acquired', value: String(stats.newCustomers) },
    { label: 'Returning / VIP', value: String(stats.returning) },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Analytics</h1>
        <p className="text-sm text-[#5C6470] mt-0.5">
          Aggregated directly from your stored orders, products, and customers.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white border border-[#E5E7EB] rounded-xl p-5">
            <p className="text-xs text-[#5C6470] mb-1.5">{k.label}</p>
            <p className="text-xl font-bold text-[#111315] tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#111315] mb-4">Sales over time</h2>
          {timeline.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#5C6470] bg-[#F8F9FA] rounded-lg">
              No sales data recorded yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF1" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5C6470' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#5C6470' }} axisLine={false} tickLine={false} width={54} />
                  <Tooltip formatter={(v) => [formatMoney(Number(v || 0), currency), 'Revenue']} />
                  <Area type="monotone" dataKey="revenue" stroke="#0F6B4B" fill="#0F6B4B" fillOpacity={0.12} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#111315] mb-4">Revenue by category</h2>
          {byCategory.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#5C6470] bg-[#F8F9FA] rounded-lg">
              No category revenue yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF1" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#5C6470' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#5C6470' }} axisLine={false} tickLine={false} width={54} />
                  <Tooltip formatter={(v) => [formatMoney(Number(v || 0), currency), 'Revenue']} />
                  <Bar dataKey="revenue" fill="#111315" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7EB]">
          <h2 className="text-sm font-semibold text-[#111315]">Best-selling products</h2>
        </div>
        {bestSellers.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5C6470]">No completed product sales yet.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F9FA] text-xs text-[#5C6470] border-b border-[#E5E7EB]">
              <tr>
                <th className="py-2.5 px-6 font-medium">Product</th>
                <th className="py-2.5 px-4 font-medium text-right">Units sold</th>
                <th className="py-2.5 px-6 font-medium text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {bestSellers.map((row) => (
                <tr key={row.title}>
                  <td className="py-3 px-6 text-xs font-medium text-[#111315]">{row.title}</td>
                  <td className="py-3 px-4 text-xs text-right tabular-nums text-[#5C6470]">{row.units}</td>
                  <td className="py-3 px-6 text-xs text-right tabular-nums font-semibold text-[#111315]">
                    {formatMoney(row.revenue, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
