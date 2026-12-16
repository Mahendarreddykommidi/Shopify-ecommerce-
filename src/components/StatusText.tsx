import type { FulfillmentStatus, PaymentStatus } from '../types/commerce';

const STATUS_MAP: Record<string, { label: string; tone: string }> = {
  active: { label: 'Active', tone: 'text-[#0F6B4B]' },
  draft: { label: 'Draft', tone: 'text-[#6B7280]' },
  inactive: { label: 'Inactive', tone: 'text-[#6B7280]' },
  paid: { label: 'Paid', tone: 'text-[#0F6B4B]' },
  pending: { label: 'Pending', tone: 'text-[#B45309]' },
  failed: { label: 'Failed', tone: 'text-[#B91C1C]' },
  refunded: { label: 'Refunded', tone: 'text-[#6B7280]' },
  confirmed: { label: 'Confirmed', tone: 'text-[#1D4ED8]' },
  processing: { label: 'Processing', tone: 'text-[#B45309]' },
  shipped: { label: 'Shipped', tone: 'text-[#1D4ED8]' },
  delivered: { label: 'Delivered', tone: 'text-[#0F6B4B]' },
  cancelled: { label: 'Cancelled', tone: 'text-[#B91C1C]' },
  scheduled: { label: 'Scheduled', tone: 'text-[#1D4ED8]' },
  completed: { label: 'Completed', tone: 'text-[#0F6B4B]' },
  published: { label: 'Published', tone: 'text-[#0F6B4B]' },
  hidden: { label: 'Hidden', tone: 'text-[#6B7280]' },
};

export function StatusText({
  status,
  className = '',
}: {
  status: FulfillmentStatus | PaymentStatus | string;
  className?: string;
}) {
  const entry = STATUS_MAP[status.toLowerCase()] || { label: status, tone: 'text-[#5C6470]' };
  return <span className={`text-xs font-medium whitespace-nowrap ${entry.tone} ${className}`}>{entry.label}</span>;
}
