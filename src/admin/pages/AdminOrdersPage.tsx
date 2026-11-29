import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import {
  downloadOrderInvoicePdf,
  TaxInvoiceModal,
} from '../../components/storefront/TaxInvoiceModal';
import { getOrderStatusLabel, Modal, OrderTimeline, SafeImage } from '../../components/ui/CommonUI';
import { useToast } from '../../context/ToastContext';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import { updateOrderAdmin } from '../../services/storeService';
import type { Order, OrderStatus, PaymentStatus } from '../../types';
import {
  COURIER_PARTNERS,
  exportOrdersToCsv,
  formatCurrency,
  formatDateTime,
  getCourierTrackingUrl,
  toJsDate,
} from '../../utils/format';
import { useAdminData } from '../AdminLayout';

const ALL_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
];

const QUICK_TRACKING_NOTES = [
  'Order confirmed & verified by Zeenkart Dispatch Team',
  'Packed & ready for courier pickup',
  'Shipped & handed over to courier partner',
  'Arrived at destination city delivery hub',
  'Out for doorstep delivery today',
  'Delivered successfully to customer',
];

function getStatusBadgeClasses(status: OrderStatus): string {
  switch (status) {
    case 'delivered':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'shipped':
    case 'out_for_delivery':
      return 'bg-fuchsia-50 text-[#9F2089] border-pink-200';
    case 'confirmed':
    case 'processing':
    case 'packed':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'cancelled':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'returned':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200';
  }
}

export function AdminOrdersPage() {
  const { orders, settings } = useAdminData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'needs_tracking' | OrderStatus>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'amount_desc'>('newest');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const [editStatus, setEditStatus] = useState<OrderStatus>('placed');
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('paid');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shippingProvider, setShippingProvider] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useDocumentSeo({ title: `Orders & Live Tracking — ${settings.storeName} Admin` });

  const selectedOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) || null : null),
    [orders, selectedOrderId]
  );

  const counts = useMemo(() => {
    const pending = orders.filter((o) =>
      ['placed', 'confirmed', 'processing', 'packed'].includes(o.status)
    ).length;
    const shipped = orders.filter((o) =>
      ['shipped', 'out_for_delivery'].includes(o.status)
    ).length;
    const delivered = orders.filter((o) => o.status === 'delivered').length;
    const needsTracking = orders.filter(
      (o) => !['cancelled', 'returned', 'delivered'].includes(o.status) && !o.trackingNumber?.trim()
    ).length;
    return { total: orders.length, pending, shipped, delivered, needsTracking };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (statusFilter === 'needs_tracking') {
        if (['cancelled', 'returned', 'delivered'].includes(o.status) || o.trackingNumber?.trim()) {
          return false;
        }
      } else if (statusFilter !== 'all' && o.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${o.orderNumber} ${o.customerName} ${o.customerEmail} ${o.customerPhone} ${o.shippingAddress.city} ${o.shippingAddress.pinCode} ${o.trackingNumber || ''} ${o.shippingProvider || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return toJsDate(a.createdAt).getTime() - toJsDate(b.createdAt).getTime();
      if (sortBy === 'amount_desc') return b.total - a.total;
      return toJsDate(b.createdAt).getTime() - toJsDate(a.createdAt).getTime();
    });
  }, [orders, search, statusFilter, sortBy]);

  const openOrderModal = (order: Order) => {
    setSelectedOrderId(order.id);
    setEditStatus(order.status);
    setEditPaymentStatus(order.paymentStatus);
    setTrackingNumber(order.trackingNumber || '');
    setShippingProvider(order.shippingProvider || '');
    setStatusNote('');
    setAdminNotes(order.adminNotes || '');
  };

  const handleCopyText = (val: string, label: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val).then(
      () => showToast(`${label} copied: ${val}`, 'success'),
      () => showToast(`Could not copy ${label}`, 'info')
    );
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    try {
      await updateOrderAdmin(selectedOrder, {
        status: editStatus,
        paymentStatus: editPaymentStatus,
        trackingNumber,
        shippingProvider,
        statusNote,
        adminNotes,
      });
      showToast(
        `Order ${selectedOrder.orderNumber} & live website tracking updated!`,
        'success'
      );
      setStatusNote('');
      setSelectedOrderId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update order', 'error');
    } finally {
      setSaving(false);
    }
  };

  const previewTrackingUrl = getCourierTrackingUrl(shippingProvider, trackingNumber);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A0A0B]">
            Orders, Courier &amp; Live Tracking Control
          </h1>
          <p className="text-sm text-zinc-600 tabular-nums">
            Every status, courier partner (Ekart, Ecom Express, Delhivery) &amp; Tracking ID updated
            here syncs live to the customer website ({filtered.length} shown)
          </p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => exportOrdersToCsv(filtered)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-zinc-300 text-[#0A0A0B] text-xs font-semibold rounded-lg hover:bg-zinc-50 disabled:opacity-40 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Export Orders CSV
        </button>
      </div>

      {/* Quick Filter Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`p-3.5 rounded-xl border text-left transition-colors ${
            statusFilter === 'all'
              ? 'bg-[#0F766E] text-white border-[#0F766E]'
              : 'bg-white border-zinc-200 hover:border-[#0F766E]'
          }`}
        >
          <p className={`text-[11px] font-semibold ${statusFilter === 'all' ? 'text-teal-100' : 'text-zinc-500'}`}>
            All Orders
          </p>
          <p className="text-xl font-bold tabular-nums mt-0.5">{counts.total}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('placed')}
          className={`p-3.5 rounded-xl border text-left transition-colors ${
            statusFilter === 'placed'
              ? 'bg-sky-700 text-white border-sky-700'
              : 'bg-white border-zinc-200 hover:border-sky-600'
          }`}
        >
          <p className={`text-[11px] font-semibold ${statusFilter === 'placed' ? 'text-sky-100' : 'text-zinc-500'}`}>
            To Pack / Pending
          </p>
          <p className="text-xl font-bold tabular-nums mt-0.5">{counts.pending}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('needs_tracking')}
          className={`p-3.5 rounded-xl border text-left transition-colors ${
            statusFilter === 'needs_tracking'
              ? 'bg-amber-600 text-white border-amber-600'
              : 'bg-white border-zinc-200 hover:border-amber-500'
          }`}
        >
          <p className={`text-[11px] font-semibold ${statusFilter === 'needs_tracking' ? 'text-amber-100' : 'text-zinc-500'}`}>
            Missing Tracking ID
          </p>
          <p className="text-xl font-bold tabular-nums mt-0.5">{counts.needsTracking}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('shipped')}
          className={`p-3.5 rounded-xl border text-left transition-colors ${
            statusFilter === 'shipped'
              ? 'bg-[#9F2089] text-white border-[#9F2089]'
              : 'bg-white border-zinc-200 hover:border-[#9F2089]'
          }`}
        >
          <p className={`text-[11px] font-semibold ${statusFilter === 'shipped' ? 'text-pink-100' : 'text-zinc-500'}`}>
            Shipped / In Transit
          </p>
          <p className="text-xl font-bold tabular-nums mt-0.5">{counts.shipped}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('delivered')}
          className={`p-3.5 rounded-xl border text-left transition-colors col-span-2 lg:col-span-1 ${
            statusFilter === 'delivered'
              ? 'bg-emerald-700 text-white border-emerald-700'
              : 'bg-white border-zinc-200 hover:border-emerald-600'
          }`}
        >
          <p className={`text-[11px] font-semibold ${statusFilter === 'delivered' ? 'text-emerald-100' : 'text-zinc-500'}`}>
            Delivered
          </p>
          <p className="text-xl font-bold tabular-nums mt-0.5">{counts.delivered}</p>
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, phone, Tracking ID, Ekart / Ecom Express / Delhivery..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'needs_tracking' | OrderStatus)}
          className="px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg"
        >
          <option value="all">All Statuses</option>
          <option value="needs_tracking">Missing Tracking ID</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {getOrderStatusLabel(st)}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'amount_desc')}
          className="px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="amount_desc">Highest Amount</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Order ID &amp; Date</th>
                <th className="px-4 py-3 font-semibold">Customer &amp; Destination</th>
                <th className="px-4 py-3 font-semibold">Items</th>
                <th className="px-4 py-3 font-semibold">Courier &amp; Tracking ID</th>
                <th className="px-4 py-3 font-semibold">Delivery Status</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold text-right">Control &amp; Bill</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-zinc-500">
                    <Package className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                    <p className="font-semibold text-zinc-700">No matching orders found</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      New customer orders placed on Zeenkart will appear here automatically in real time.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50/90 align-top">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-mono font-bold text-[#0A0A0B]">{o.orderNumber}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{formatDateTime(o.createdAt)}</p>
                      <p className="text-[10px] uppercase font-semibold text-emerald-700 mt-1">
                        {o.paymentMethod === 'cod' ? 'Legacy COD' : 'Online Prepaid'} · {o.paymentStatus}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 min-w-[180px]">
                      <p className="font-semibold text-[#0A0A0B]">{o.customerName}</p>
                      <p className="text-[11px] text-zinc-600 font-mono">{o.customerPhone}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {o.shippingAddress.city}, {o.shippingAddress.state} – {o.shippingAddress.pinCode}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 max-w-[190px]">
                      <p className="font-medium text-zinc-800 truncate">
                        {o.items[0]?.name || 'Order Item'}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {o.items.reduce((sum, i) => sum + i.quantity, 0)} unit(s) · {o.items.length} item(s)
                      </p>
                    </td>

                    <td className="px-4 py-3.5 min-w-[185px]">
                      {o.trackingNumber || o.shippingProvider ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F0FDF9] border border-[#D1FAE5] text-[11px] font-bold text-[#0F766E]">
                            <Truck className="w-3 h-3" />
                            {o.shippingProvider || 'Courier Assigned'}
                          </span>
                          {o.trackingNumber ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[11px] font-semibold text-slate-900">
                                {o.trackingNumber}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyText(o.trackingNumber || '', 'Tracking ID')}
                                title="Copy Tracking ID"
                                className="p-0.5 text-zinc-400 hover:text-[#0F766E]"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openOrderModal(o)}
                              className="block text-[11px] font-semibold text-[#9F2089] hover:underline"
                            >
                              + Enter Tracking ID
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openOrderModal(o)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-[#9F2089]/50 bg-[#FDF2F8]/60 text-[11px] font-bold text-[#9F2089] hover:bg-[#FDF2F8]"
                        >
                          <Truck className="w-3 h-3" />
                          Add Courier &amp; Tracking ID
                        </button>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${getStatusBadgeClasses(
                          o.status
                        )}`}
                      >
                        {getOrderStatusLabel(o.status)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#0A0A0B] whitespace-nowrap">
                      {formatCurrency(o.total, settings.currencySymbol)}
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openOrderModal(o)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#9F2089] text-white rounded-lg font-semibold hover:bg-[#7A1668]"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          Track &amp; Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadOrderInvoicePdf(o, settings)
                              .then(() =>
                                showToast(`Bill PDF downloaded for ${o.orderNumber}`, 'success')
                              )
                              .catch(() => showToast('Failed to generate PDF', 'error'));
                          }}
                          title="Download GST Bill PDF"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0F766E] text-white rounded-lg font-semibold hover:bg-[#115E59]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Bill PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details & Live Website Tracking Control Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber} — Details & Live Tracking Control` : ''}
        maxWidth="max-w-4xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {/* Live Storefront Timeline Preview */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  Live Customer Website Tracking Preview
                </p>
                {trackingNumber.trim() && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#9F2089] bg-[#FDF2F8] border border-pink-200 px-2.5 py-0.5 rounded-full">
                    <Truck className="w-3.5 h-3.5" />
                    {shippingProvider.trim() || 'Courier'} · {trackingNumber.trim()}
                  </span>
                )}
              </div>
              <OrderTimeline status={editStatus} />
            </div>

            {/* Live Tracking & Delivery Control Form */}
            <form
              onSubmit={handleSaveOrder}
              className="space-y-5 p-4 sm:p-5 rounded-2xl border-2 border-[#0F766E]/25 bg-white shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#0F766E]" />
                  Delivery Status, Courier Partner &amp; Tracking ID (Syncs Live to Website)
                </h3>
              </div>

              {/* 1. Quick Delivery Status Selector Chips */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  1. Delivery Status
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_STATUSES.map((st) => {
                    const active = editStatus === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setEditStatus(st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-[#0F766E] text-white border-[#0F766E] shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F766E]'
                        }`}
                      >
                        {getOrderStatusLabel(st)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Courier Partner Quick Select + Custom Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  2. Courier Partner (Ekart, Ecom Express, Delhivery, Blue Dart, etc.)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {COURIER_PARTNERS.map((partner) => {
                    const selected =
                      shippingProvider.trim().toLowerCase() === partner.name.toLowerCase();
                    return (
                      <button
                        key={partner.code}
                        type="button"
                        onClick={() => setShippingProvider(partner.name)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                          selected
                            ? 'bg-[#9F2089] text-white border-[#9F2089]'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-[#9F2089] hover:text-[#9F2089]'
                        }`}
                      >
                        {partner.name}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={shippingProvider}
                  onChange={(e) => setShippingProvider(e.target.value)}
                  placeholder="Type or select courier (e.g. Ekart Logistics, Ecom Express, Delhivery)"
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              {/* 3. Tracking ID / AWB + Payment Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    3. Tracking ID / AWB Number (Visible on Customer Website)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. FMPP1234567890 / ECOM987654321"
                      className="flex-1 px-3.5 py-2 text-sm border border-zinc-300 rounded-lg font-mono uppercase focus:outline-none focus:border-[#0F766E]"
                    />
                    {trackingNumber.trim() && (
                      <button
                        type="button"
                        onClick={() => handleCopyText(trackingNumber.trim(), 'Tracking ID')}
                        className="px-2.5 py-2 border border-zinc-300 rounded-lg text-zinc-700 hover:bg-zinc-50"
                        title="Copy Tracking ID"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {previewTrackingUrl && (
                    <a
                      href={previewTrackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-semibold text-[#0F766E] hover:underline"
                    >
                      Verify Tracking Link on {shippingProvider}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Payment &amp; Refund Status
                  </label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:border-[#0F766E]"
                  >
                    <option value="paid">Paid (Verified Online)</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>

              {/* 4. Live Customer Tracking Location / Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  4. Live Tracking Update / Hub Location Note (Shown to Customer on Track Order)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {QUICK_TRACKING_NOTES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setStatusNote(tpl)}
                      className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-[#F0FDF9] hover:text-[#0F766E] transition-colors"
                    >
                      + {tpl}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g. Dispatched via Ekart Logistics from Indore Hub — Reaching Katni Hub soon"
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              {/* Internal Admin Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Internal Admin Notes (Private — Not shown to customer)
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Packing verification, refund reference, or internal courier remarks..."
                  className="w-full px-3.5 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      downloadOrderInvoicePdf(selectedOrder, settings)
                        .then(() =>
                          showToast(
                            `GST Bill PDF downloaded for ${selectedOrder.orderNumber}`,
                            'success'
                          )
                        )
                        .catch(() => showToast('Failed to generate PDF', 'error'));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#0F766E] text-white rounded-lg hover:bg-[#115E59]"
                  >
                    <Download className="w-4 h-4" />
                    Download Bill PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(selectedOrder)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-zinc-300 rounded-lg hover:bg-zinc-50"
                  >
                    <FileText className="w-4 h-4" />
                    Preview GST Bill
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(null)}
                    className="px-4 py-2 text-xs font-semibold border border-zinc-300 rounded-lg hover:bg-zinc-50"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#9F2089] text-white text-xs font-bold rounded-lg hover:bg-[#7A1668] disabled:opacity-50 shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {saving ? 'Syncing Live...' : 'Save & Publish Tracking Live'}
                  </button>
                </div>
              </div>
            </form>

            {/* Customer Shipping + Financial Snapshot */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-[#F8F8F7] p-4 rounded-xl border border-zinc-200">
              <div>
                <p className="font-bold text-[#0A0A0B] mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0F766E]" />
                  Customer &amp; Shipping Address
                </p>
                <p className="font-semibold text-[#0A0A0B]">{selectedOrder.customerName}</p>
                <p className="text-zinc-600">{selectedOrder.customerEmail}</p>
                <p className="text-zinc-600 font-mono">{selectedOrder.customerPhone}</p>
                <p className="text-zinc-600 mt-1.5 leading-relaxed">
                  {selectedOrder.shippingAddress.line1}
                  {selectedOrder.shippingAddress.landmark
                    ? `, ${selectedOrder.shippingAddress.landmark}`
                    : ''}
                  <br />
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} –{' '}
                  {selectedOrder.shippingAddress.pinCode}
                  <br />
                  {selectedOrder.shippingAddress.country}
                </p>
                {selectedOrder.customerNotes && (
                  <p className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-medium">
                    Order / Payment Ref: {selectedOrder.customerNotes}
                  </p>
                )}
              </div>

              <div>
                <p className="font-bold text-[#0A0A0B] mb-1.5">Financial Snapshot (Immutable)</p>
                <div className="space-y-1.5 text-zinc-700">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums">
                      {formatCurrency(selectedOrder.subtotal, settings.currencySymbol)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}
                    </span>
                    <span className="tabular-nums">
                      −{formatCurrency(selectedOrder.discount, settings.currencySymbol)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {formatCurrency(selectedOrder.shippingCharge, settings.currencySymbol)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-[#0A0A0B] pt-1.5 border-t border-zinc-200">
                    <span>Final Total</span>
                    <span className="tabular-nums">
                      {formatCurrency(selectedOrder.total, settings.currencySymbol)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Ordered Items */}
            <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-zinc-50 text-xs font-bold text-zinc-700">
                Ordered Items ({selectedOrder.items.length})
              </div>
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="p-3 flex items-center gap-3 text-xs">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    optimizeWidth={100}
                    className="w-12 h-12 rounded-lg object-cover bg-zinc-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[#0A0A0B] truncate">{item.name}</p>
                    <p className="text-zinc-500">
                      SKU {item.sku} {item.variantName ? `· ${item.variantName}` : ''} · Qty{' '}
                      {item.quantity} × {formatCurrency(item.unitPrice, settings.currencySymbol)}
                    </p>
                  </div>
                  <span className="font-bold text-[#0A0A0B] tabular-nums">
                    {formatCurrency(item.lineTotal, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>

            {/* Live Tracking Activity Log */}
            {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
              <div className="border border-zinc-200 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-zinc-50 text-xs font-bold text-zinc-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                  Published Tracking Timeline Log ({selectedOrder.statusHistory.length})
                </div>
                <div className="divide-y divide-zinc-100 max-h-52 overflow-y-auto">
                  {[...selectedOrder.statusHistory].reverse().map((ev, i) => (
                    <div key={i} className="px-4 py-2.5 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <span className="font-bold text-[#0F766E] capitalize">
                          {getOrderStatusLabel(ev.status)}
                        </span>
                        {ev.note && <p className="text-zinc-700 mt-0.5">{ev.note}</p>}
                      </div>
                      <span className="text-[11px] text-zinc-400 whitespace-nowrap shrink-0">
                        {formatDateTime(ev.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <TaxInvoiceModal
        order={invoiceOrder}
        settings={settings}
        onClose={() => setInvoiceOrder(null)}
      />
    </div>
  );
}
