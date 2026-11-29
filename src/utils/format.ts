import type { Order } from '../types';

export function formatCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function getDiscountPercent(price: number, salePrice: number): number {
  const mrp = Number(price);
  const sell = Number(salePrice);
  if (!Number.isFinite(mrp) || !Number.isFinite(sell) || mrp <= 0 || sell < 0 || sell >= mrp) {
    return 0;
  }
  const pct = Math.round(((mrp - sell) / mrp) * 100);
  return Number.isFinite(pct) && pct > 0 ? Math.min(99, pct) : 0;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ZK-${y}${m}${d}-${rand}`;
}

export function isSafeUrl(url: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

export function optimizeImageUrl(url: string, width = 800): string {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/f_auto')) {
    return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
  }
  return url;
}

export function formatDate(value: any): string {
  if (!value) return '—';
  let date: Date;
  if (typeof value?.toDate === 'function') {
    date = value.toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value);
  } else if (typeof value?.seconds === 'number') {
    date = new Date(value.seconds * 1000);
  } else {
    return '—';
  }
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value: any): string {
  if (!value) return '—';
  let date: Date;
  if (typeof value?.toDate === 'function') {
    date = value.toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value);
  } else if (typeof value?.seconds === 'number') {
    date = new Date(value.seconds * 1000);
  } else {
    return '—';
  }
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toJsDate(value: any): Date {
  if (!value) return new Date(0);
  if (typeof value?.toDate === 'function') return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value?.seconds === 'number') return new Date(value.seconds * 1000);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed;
}

export const COURIER_PARTNERS = [
  { name: 'Ekart Logistics', code: 'ekart', trackingBase: 'https://ekartlogistics.com/track/' },
  { name: 'Ecom Express', code: 'ecom', trackingBase: 'https://ecomexpress.in/tracking/?awb_field=' },
  { name: 'Delhivery', code: 'delhivery', trackingBase: 'https://www.delhivery.com/track-v2/package/' },
  { name: 'Blue Dart', code: 'bluedart', trackingBase: 'https://www.bluedart.com/tracking?trackFor=0&trackNo=' },
  { name: 'Xpressbees', code: 'xpressbees', trackingBase: 'https://www.xpressbees.com/shipment/tracking?awbNo=' },
  { name: 'DTDC', code: 'dtdc', trackingBase: 'https://www.dtdc.in/tracking.asp?strCnno=' },
  { name: 'Shadowfax', code: 'shadowfax', trackingBase: 'https://tracker.shadowfax.in/#/track/' },
  { name: 'India Post', code: 'indiapost', trackingBase: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx' },
  { name: 'Zeenkart Express', code: 'zeenkart', trackingBase: '' },
] as const;

export function getCourierTrackingUrl(provider?: string, trackingNumber?: string): string | null {
  const awb = (trackingNumber || '').trim();
  const p = (provider || '').trim().toLowerCase();
  if (!awb || !p) return null;
  const matched = COURIER_PARTNERS.find(
    (c) => p.includes(c.code) || p.includes(c.name.toLowerCase())
  );
  if (!matched || !matched.trackingBase) return null;
  if (matched.code === 'indiapost') return matched.trackingBase;
  return `${matched.trackingBase}${encodeURIComponent(awb)}`;
}

export function exportOrdersToCsv(orders: Order[]): void {
  const headers = [
    'Order Number',
    'Date',
    'Customer Name',
    'Email',
    'Phone',
    'City',
    'PIN Code',
    'Items',
    'Subtotal',
    'Discount',
    'Shipping',
    'Total',
    'Payment Method',
    'Payment Status',
    'Order Status',
    'Courier Partner',
    'Tracking Number',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = orders.map((o) => [
    o.orderNumber,
    formatDateTime(o.createdAt),
    o.customerName,
    o.customerEmail,
    o.customerPhone,
    o.shippingAddress.city,
    o.shippingAddress.pinCode,
    o.items.map((i) => `${i.name} x${i.quantity}`).join(' | '),
    o.subtotal,
    o.discount,
    o.shippingCharge,
    o.total,
    o.paymentMethod === 'cod' ? 'COD' : 'ONLINE PREPAID',
    o.paymentStatus,
    o.status,
    o.shippingProvider || '',
    o.trackingNumber || '',
  ]);

  const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `zeenkart-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
