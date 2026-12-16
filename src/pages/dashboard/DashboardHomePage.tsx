import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  listActivities,
  listOrders,
  listProducts,
  seedStarterCatalog,
} from '../../services/firestoreService';
import { formatDateShort, formatMoney, toMillis } from '../../data/themesAndDemo';
import { StatusText } from '../../components/StatusText';
import { SmartImage } from '../../components/SmartImage';

type DateRangeKey = 'today' | 'yesterday' | '7d' | '30d' | 'all' | 'custom';

const RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: 'all', label: 'All time' },
  { key: 'custom', label: 'Custom' },
];

export function DashboardHomePage() {
  const { user, activeStore } = useAuth();
  const queryClient = useQueryClient();
  const [range, setRange] = useState<DateRangeKey>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [seeding, setSeeding] = useState(false);

  const storeId = activeStore?.id || '';
  const uid = user?.uid || '';
  const currency = activeStore?.currency || 'USD';

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['orders', storeId],
    queryFn: () => listOrders(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['products', storeId],
    queryFn: () => listProducts(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['activities', storeId],
    queryFn: () => listActivities(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dayMs = 86_400_000;
    return orders.filter((o) => {
      const ts = toMillis(o.createdAt);
      if (range === 'today') return ts >= startOfToday;
      if (range === 'yesterday') return ts >= startOfToday - dayMs && ts < startOfToday;
      if (range === '7d') return ts >= now.getTime() - 7 * dayMs;
      if (range === '30d') return ts >= now.getTime() - 30 * dayMs;
      if (range === 'custom') {
        const s = customStart ? Date.parse(customStart) : 0;
        const e = customEnd ? Date.parse(customEnd) + dayMs : Number.MAX_SAFE_INTEGER;
        return ts >= s && ts <= e;
      }
      return true;
    });
  }, [orders, range, customStart, customEnd]);

  const metrics = useMemo(() => {
    const valid = filteredOrders.filter((o) => o.fulfillmentStatus !== 'cancelled' && o.fulfillmentStatus !== 'refunded');
    const totalSales = valid.reduce((sum, o) => sum + (o.total || 0), 0);
    const totalOrders = filteredOrders.length;
    const aov = valid.length > 0 ? totalSales / valid.length : 0;
    const estimatedSessions = totalOrders > 0 ? totalOrders * 28 + products.length * 4 : 0;
    const conversionRate = estimatedSessions > 0 ? (totalOrders / estimatedSessions) * 100 : 0;
    return { totalSales, totalOrders, aov, estimatedSessions, conversionRate };
  }, [filteredOrders, products.length]);

  const chartData = useMemo(() => {
    const map = new Map<string, { label: string; revenue: number; orders: number; sortKey: number }>();
    filteredOrders.forEach((o) => {
      const d = new Date(toMillis(o.createdAt));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const prev = map.get(key) || { label, revenue: 0, orders: 0, sortKey: d.getTime() };
      if (o.fulfillmentStatus !== 'cancelled' && o.fulfillmentStatus !== 'refunded') {
        prev.revenue += o.total || 0;
      }
      prev.orders += 1;
      map.set(key, prev);
    });
    const sorted = Array.from(map.values()).sort((a, b) => a.sortKey - b.sortKey);
    if (sorted.length === 1) {
      return [{ label: 'Prior', revenue: 0, orders: 0, sortKey: 0 }, ...sorted];
    }
    return sorted;
  }, [filteredOrders]);

  const topProducts = useMemo(() => {
    const tally = new Map<string, { title: string; units: number; revenue: number; imageUrl: string }>();
    filteredOrders.forEach((o) => {
      if (o.fulfillmentStatus === 'cancelled') return;
      (o.items || []).forEach((item) => {
        const prev = tally.get(item.title) || {
          title: item.title,
          units: 0,
          revenue: 0,
          imageUrl: item.imageUrl || '',
        };
        prev.units += item.quantity || 1;
        prev.revenue += (item.price || 0) * (item.quantity || 1);
        tally.set(item.title, prev);
      });
    });
    return Array.from(tally.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredOrders]);

  const channelBreakdown = useMemo(() => {
    let online = 0;
    let cod = 0;
    filteredOrders.forEach((o) => {
      if (o.fulfillmentStatus === 'cancelled') return;
      if (o.paymentMethod === 'cod') cod += o.total || 0;
      else online += o.total || 0;
    });
    const sum = online + cod;
    return [
      { name: 'Online card & UPI checkout', amount: online, pct: sum > 0 ? Math.round((online / sum) * 100) : 0 },
      { name: 'Cash on delivery', amount: cod, pct: sum > 0 ? Math.round((cod / sum) * 100) : 0 },
    ];
  }, [filteredOrders]);

  const recentOrders = useMemo(
    () => [...filteredOrders].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)).slice(0, 6),
    [filteredOrders],
  );

  const handleSeed = async () => {
    if (!activeStore || !user) return;
    setSeeding(true);
    try {
      await seedStarterCatalog(activeStore.id, user.uid, activeStore.currency, activeStore.themeId);
      await queryClient.invalidateQueries({ queryKey: ['products', storeId] });
      await queryClient.invalidateQueries({ queryKey: ['orders', storeId] });
      await queryClient.invalidateQueries({ queryKey: ['customers', storeId] });
      await queryClient.invalidateQueries({ queryKey: ['discounts', storeId] });
      await queryClient.invalidateQueries({ queryKey: ['activities', storeId] });
      toast.success('Starter catalog and sample orders added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to seed starter data');
    } finally {
      setSeeding(false);
    }
  };

  const loading = ordersLoading || productsLoading;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-7">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">
            {activeStore?.name || 'Dashboard'}
          </h1>
          <p className="text-sm text-[#5C6470] mt-0.5">
            Store performance and recent operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto max-w-full">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  range === opt.key
                    ? 'bg-[#111315] text-white'
                    : 'text-[#5C6470] hover:text-[#111315]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Link
            to="/dashboard/products/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add product
          </Link>
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 bg-white border border-[#E5E7EB] rounded-xl px-4 py-3 text-xs">
          <label className="flex items-center gap-2 text-[#5C6470]">
            From
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="border border-[#E5E7EB] rounded-md px-2 py-1 text-[#111315]"
            />
          </label>
          <label className="flex items-center gap-2 text-[#5C6470]">
            To
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="border border-[#E5E7EB] rounded-md px-2 py-1 text-[#111315]"
            />
          </label>
        </div>
      )}

      {!loading && products.length === 0 && orders.length === 0 && (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#111315] mb-1">Your store is empty</h2>
            <p className="text-sm text-[#5C6470]">
              Add your first product manually, or populate starter items and sample orders to preview analytics immediately.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="px-4 py-2 text-xs font-medium border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8] whitespace-nowrap cursor-pointer"
            >
              {seeding ? 'Adding sample data...' : 'Seed starter data'}
            </button>
            <Link
              to="/dashboard/products/new"
              className="px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] whitespace-nowrap"
            >
              Add first product
            </Link>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E5E7EB] rounded-xl grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
        {[
          { label: 'Total sales', value: formatMoney(metrics.totalSales, currency) },
          { label: 'Total orders', value: String(metrics.totalOrders) },
          { label: 'Est. store sessions', value: metrics.estimatedSessions.toLocaleString() },
          { label: 'Conversion rate', value: `${metrics.conversionRate.toFixed(1)}%` },
          { label: 'Average order value', value: formatMoney(metrics.aov, currency) },
        ].map((kpi) => (
          <div key={kpi.label} className="p-5">
            <p className="text-xs text-[#5C6470] mb-1.5">{kpi.label}</p>
            {loading ? (
              <div className="h-7 w-24 bg-[#F1F2F4] rounded animate-pulse" />
            ) : (
              <p className="text-xl font-bold tracking-tight text-[#111315] tabular-nums">
                {kpi.value}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-[#111315]">Revenue over time</h2>
              <p className="text-xs text-[#5C6470] mt-0.5">Calculated from stored store orders</p>
            </div>
            <Link
              to="/dashboard/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F6B4B] hover:underline"
            >
              Full report
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[#5C6470] bg-[#F8F9FA] rounded-lg">
              No order revenue recorded in this period yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0F6B4B" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#0F6B4B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF1" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5C6470' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#5C6470' }} axisLine={false} tickLine={false} width={56} />
                  <Tooltip
                    formatter={(val) => [formatMoney(Number(val || 0), currency), 'Revenue']}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      border: '1px solid #E5E7EB',
                      boxShadow: 'none',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#0F6B4B"
                    strokeWidth={2}
                    fill="url(#revFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-sm font-semibold text-[#111315] mb-4">Sales by payment method</h2>
            <div className="space-y-4">
              {channelBreakdown.map((ch) => (
                <div key={ch.name}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[#3F4650]">{ch.name}</span>
                    <span className="font-medium text-[#111315] tabular-nums">
                      {formatMoney(ch.amount, currency)} · {ch.pct}%
                    </span>
                  </div>
                  <div className="h-2 bg-[#F1F2F4] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0F6B4B] rounded-full transition-all"
                      style={{ width: `${ch.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[#E5E7EB]">
            <h2 className="text-sm font-semibold text-[#111315] mb-3">Recent activity</h2>
            {activities.length === 0 ? (
              <p className="text-xs text-[#5C6470]">No logged events yet.</p>
            ) : (
              <ul className="space-y-3">
                {activities.slice(0, 4).map((act) => (
                  <li key={act.id} className="text-xs">
                    <p className="font-medium text-[#111315]">{act.title}</p>
                    <p className="text-[#5C6470] truncate">{act.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111315]">Recent orders</h2>
            <Link to="/dashboard/orders" className="text-xs font-medium text-[#0F6B4B] hover:underline">
              View all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5C6470]">No orders in this range.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8F9FA] text-xs text-[#5C6470] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2.5 px-5 font-medium">Order</th>
                    <th className="py-2.5 px-4 font-medium">Customer</th>
                    <th className="py-2.5 px-4 font-medium">Payment</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-5 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F9FAFB]">
                      <td className="py-3 px-5">
                        <Link
                          to={`/dashboard/orders/${order.id}`}
                          className="font-mono text-xs font-medium text-[#0F6B4B] hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        <p className="text-[11px] text-[#6B7280]">{formatDateShort(order.createdAt)}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#111315]">{order.customerName}</td>
                      <td className="py-3 px-4">
                        <StatusText status={order.paymentStatus} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={order.fulfillmentStatus} />
                      </td>
                      <td className="py-3 px-5 text-right text-xs font-medium tabular-nums text-[#111315]">
                        {formatMoney(order.total, order.currency || currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111315]">Top-selling products</h2>
            <Link to="/dashboard/products" className="text-xs font-medium text-[#0F6B4B] hover:underline">
              Catalog
            </Link>
          </div>
          {topProducts.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5C6470]">
              Product rankings appear once orders are placed.
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E7EB]">
              {topProducts.map((item) => (
                <li key={item.title} className="px-6 py-3.5 flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E5E7EB] shrink-0">
                    <SmartImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#111315] truncate">{item.title}</p>
                    <p className="text-[11px] text-[#5C6470] tabular-nums">{item.units} sold</p>
                  </div>
                  <span className="text-xs font-medium text-[#111315] tabular-nums shrink-0">
                    {formatMoney(item.revenue, currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
