import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getOrder, updateOrderStatus } from '../../services/firestoreService';
import { formatDateShort, formatMoney } from '../../data/themesAndDemo';
import { StatusText } from '../../components/StatusText';
import { SmartImage } from '../../components/SmartImage';
import type { FulfillmentStatus, PaymentStatus } from '../../types/commerce';

const FULFILLMENT_OPTIONS: FulfillmentStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export function OrderDetailPage() {
  const { id = '' } = useParams();
  const { activeStore } = useAuth();
  const queryClient = useQueryClient();
  const storeId = activeStore?.id || '';

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', storeId, id],
    queryFn: () => getOrder(storeId, id),
    enabled: Boolean(storeId && id),
  });

  const [status, setStatus] = useState<FulfillmentStatus>('pending');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (order) {
      setStatus(order.fulfillmentStatus);
      setNotes(order.notes || '');
    }
  }, [order]);

  const handleSave = async (nextStatus = status, nextPayment?: PaymentStatus) => {
    if (!storeId || !order) return;
    setSaving(true);
    try {
      await updateOrderStatus(storeId, order.id, nextStatus, nextPayment, notes);
      await queryClient.invalidateQueries({ queryKey: ['order', storeId, id] });
      await queryClient.invalidateQueries({ queryKey: ['orders', storeId] });
      toast.success('Order updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update order');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-[1040px] mx-auto px-6 py-10">
        <div className="h-40 bg-white border border-[#E5E7EB] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-[1040px] mx-auto px-6 py-12 text-center">
        <p className="text-sm text-[#5C6470] mb-4">Order not found.</p>
        <Link to="/dashboard/orders" className="text-xs font-medium text-[#0F6B4B] hover:underline">
          Return to orders
        </Link>
      </div>
    );
  }

  const currency = order.currency || activeStore?.currency || 'USD';
  const isTerminal = order.fulfillmentStatus === 'cancelled' || order.fulfillmentStatus === 'refunded';

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard/orders"
            className="p-2 border border-[#E5E7EB] bg-white rounded-lg text-[#5C6470] hover:text-[#111315]"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#111315] font-mono">{order.orderNumber}</h1>
            <p className="text-xs text-[#5C6470]">
              {formatDateShort(order.createdAt)} · <StatusText status={order.paymentStatus} /> ·{' '}
              <StatusText status={order.fulfillmentStatus} />
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E5E7EB] bg-white rounded-lg hover:bg-[#F6F7F8] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print invoice
          </button>
          {!isTerminal && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('refunded', 'refunded')}
                className="px-3 py-2 text-xs font-medium border border-[#E5E7EB] bg-white rounded-lg hover:bg-[#F6F7F8] cursor-pointer"
              >
                Refund
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('cancelled', order.paymentStatus === 'paid' ? 'refunded' : 'failed')}
                className="px-3 py-2 text-xs font-medium text-[#B91C1C] border border-[#FECACA] bg-white rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
              >
                Cancel order
              </button>
            </>
          )}
        </div>
      </div>

      <div className="hidden print:block mb-6 pb-4 border-b border-[#E5E7EB]">
        <h2 className="text-xl font-bold">{activeStore?.name}</h2>
        <p className="text-xs text-[#5C6470]">
          Invoice for order {order.orderNumber} · {formatDateShort(order.createdAt)}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111315]">Items</h2>
              <StatusText status={order.fulfillmentStatus} />
            </div>
            <ul className="divide-y divide-[#E5E7EB]">
              {(order.items || []).map((item, idx) => (
                <li key={`${item.productId}-${idx}`} className="px-6 py-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E5E7EB] shrink-0">
                    <SmartImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#111315] truncate">{item.title}</p>
                    <p className="text-xs text-[#5C6470]">
                      {item.variantLabel || 'Standard'} {item.sku ? `· ${item.sku}` : ''}
                    </p>
                  </div>
                  <div className="text-right text-xs tabular-nums">
                    <p className="text-[#5C6470]">
                      {formatMoney(item.price, currency)} × {item.quantity}
                    </p>
                    <p className="font-semibold text-[#111315] mt-0.5">
                      {formatMoney(item.price * item.quantity, currency)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#111315] mb-4">Payment summary</h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#5C6470]">Subtotal</dt>
                <dd className="tabular-nums">{formatMoney(order.subtotal, currency)}</dd>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-[#0F6B4B]">
                  <dt>Discount ({order.discountCode})</dt>
                  <dd className="tabular-nums">-{formatMoney(order.discountAmount, currency)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#5C6470]">Shipping ({order.deliveryMethod})</dt>
                <dd className="tabular-nums">{formatMoney(order.shippingCost, currency)}</dd>
              </div>
              {order.taxAmount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[#5C6470]">Tax</dt>
                  <dd className="tabular-nums">{formatMoney(order.taxAmount, currency)}</dd>
                </div>
              )}
              <div className="pt-3 border-t border-[#E5E7EB] flex justify-between font-semibold text-[#111315]">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatMoney(order.total, currency)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-[#5C6470]">
              Method: <span className="uppercase">{order.paymentMethod}</span> · Reference:{' '}
              <span className="font-mono">{order.paymentReference || 'N/A'}</span>
            </p>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4 no-print">
            <h2 className="text-sm font-semibold text-[#111315]">Update status</h2>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Fulfillment</label>
              <select
                value={status}
                disabled={isTerminal}
                onChange={(e) => setStatus(e.target.value as FulfillmentStatus)}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white capitalize disabled:opacity-60"
              >
                {FULFILLMENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tracking number or delivery note..."
                className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
              />
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(status)}
              className="w-full py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4 text-xs">
            <div>
              <h2 className="text-sm font-semibold text-[#111315] mb-2">Customer</h2>
              <p className="font-medium text-[#111315]">{order.customerName}</p>
              <p className="text-[#5C6470]">{order.customerEmail}</p>
              {order.customerPhone && <p className="text-[#5C6470]">{order.customerPhone}</p>}
            </div>
            <div className="pt-4 border-t border-[#E5E7EB]">
              <h3 className="font-semibold text-[#111315] mb-1">Shipping address</h3>
              <p className="text-[#5C6470] leading-relaxed">
                {order.shippingAddress?.line1}
                <br />
                {order.shippingAddress?.city}, {order.shippingAddress?.state}{' '}
                {order.shippingAddress?.postalCode}
                <br />
                {order.shippingAddress?.country}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
