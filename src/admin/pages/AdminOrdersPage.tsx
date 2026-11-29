import React, { useMemo, useState } from 'react';
import { Download, Eye, FileText, Search } from 'lucide-react';
import {
  downloadOrderInvoicePdf,
  TaxInvoiceModal,
} from '../../components/storefront/TaxInvoiceModal';
import { getOrderStatusLabel, Modal, OrderTimeline, SafeImage } from '../../components/ui/CommonUI';
import { useToast } from '../../context/ToastContext';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import { updateOrderAdmin } from '../../services/storeService';
import type { Order, OrderStatus, PaymentStatus } from '../../types';
import { exportOrdersToCsv, formatCurrency, formatDateTime, toJsDate } from '../../utils/format';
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

export function AdminOrdersPage() {
  const { orders, settings } = useAdminData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'amount_desc'>('newest');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const [editStatus, setEditStatus] = useState<OrderStatus>('placed');
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('pending');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shippingProvider, setShippingProvider] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useDocumentSeo({ title: `Orders — ${settings.storeName} Admin` });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.orderNumber} ${o.customerName} ${o.customerEmail} ${o.customerPhone} ${o.shippingAddress.pinCode} ${o.trackingNumber || ''}`.toLowerCase();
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
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditPaymentStatus(order.paymentStatus);
    setTrackingNumber(order.trackingNumber || '');
    setShippingProvider(order.shippingProvider || '');
    setAdminNotes(order.adminNotes || '');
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
        adminNotes,
      });
      showToast(`Order ${selectedOrder.orderNumber} updated live`, 'success');
      setSelectedOrder(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update order', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A0A0B]">Orders &amp; GST Invoices</h1>
          <p className="text-sm text-zinc-600 tabular-nums">
            Real-time order stream ({filtered.length} shown)
          </p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => exportOrdersToCsv(filtered)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-zinc-300 text-[#0A0A0B] text-xs font-semibold rounded-lg hover:bg-zinc-50 disabled:opacity-40"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, phone, PIN code..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg"
        >
          <option value="all">All Statuses</option>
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
                <th className="px-4 py-3 font-semibold">Order ID</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Destination</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold text-right">Manage &amp; Bill</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-[#0A0A0B]">{o.orderNumber}</p>
                      <p className="text-[11px] text-zinc-500">{formatDateTime(o.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A0A0B]">{o.customerName}</p>
                      <p className="text-[11px] text-zinc-500 font-mono">{o.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {o.shippingAddress.city}, {o.shippingAddress.pinCode}
                    </td>
                    <td className="px-4 py-3 uppercase">
                      <span className="font-semibold text-[#0A0A0B]">
                        {o.paymentMethod === 'cod' ? 'COD' : 'Online'}
                      </span>{' '}
                      · <span className="text-zinc-500">{o.paymentStatus}</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A0A0B]">
                      {getOrderStatusLabel(o.status)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-[#0A0A0B]">
                      {formatCurrency(o.total, settings.currencySymbol)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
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
                        <button
                          type="button"
                          onClick={() => openOrderModal(o)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-zinc-300 rounded-lg text-[#0A0A0B] font-semibold hover:bg-zinc-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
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

      {/* Order Detail & Fulfillment Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : ''}
        maxWidth="max-w-3xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            <OrderTimeline status={editStatus} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-[#F8F8F7] p-4 rounded-xl border border-zinc-200">
              <div>
                <p className="font-bold text-[#0A0A0B] mb-1">Customer &amp; Shipping</p>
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
                </p>
                {selectedOrder.customerNotes && (
                  <p className="mt-2 text-amber-800 font-medium">
                    Customer note: {selectedOrder.customerNotes}
                  </p>
                )}
              </div>

              <div>
                <p className="font-bold text-[#0A0A0B] mb-1">Financial Snapshot (Immutable)</p>
                <div className="space-y-1 text-zinc-700">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums">
                      {formatCurrency(selectedOrder.subtotal, settings.currencySymbol)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}</span>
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
                  <div className="flex justify-between font-bold text-[#0A0A0B] pt-1 border-t border-zinc-200">
                    <span>Final Total</span>
                    <span className="tabular-nums">
                      {formatCurrency(selectedOrder.total, settings.currencySymbol)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-xl">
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
                      SKU {item.sku} · Qty {item.quantity} ×{' '}
                      {formatCurrency(item.unitPrice, settings.currencySymbol)}
                    </p>
                  </div>
                  <span className="font-bold text-[#0A0A0B] tabular-nums">
                    {formatCurrency(item.lineTotal, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>

            {/* Fulfillment Update Form */}
            <form onSubmit={handleSaveOrder} className="space-y-4 pt-4 border-t border-zinc-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Order Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {getOrderStatusLabel(st)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Payment &amp; Refund Status
                  </label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Shipping Provider
                  </label>
                  <input
                    type="text"
                    value={shippingProvider}
                    onChange={(e) => setShippingProvider(e.target.value)}
                    placeholder="Blue Dart / Delhivery / DTDC"
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Tracking / AWB Number
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="AWB123456789IN"
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Internal Admin Notes
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Packing verification, refund reference, or courier remarks..."
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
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
                    onClick={() => setSelectedOrder(null)}
                    className="px-4 py-2 text-xs font-semibold border border-zinc-300 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {saving ? 'Updating...' : 'Save Order Update'}
                  </button>
                </div>
              </div>
            </form>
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
