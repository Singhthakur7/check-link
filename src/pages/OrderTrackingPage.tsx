import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  Search,
  Truck,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  downloadOrderInvoicePdf,
  TaxInvoiceModal,
} from '../components/storefront/TaxInvoiceModal';
import {
  EmptyState,
  getOrderStatusLabel,
  OrderTimeline,
  SafeImage,
} from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { db } from '../firebase/config';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { subscribeCustomerOrders } from '../services/storeService';
import type { Order } from '../types';
import { formatCurrency, formatDateTime, getCourierTrackingUrl } from '../utils/format';

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId?: string }>();
  const location = useLocation();
  const { user } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();

  const initialOrder = (location.state as { order?: Order } | null)?.order || null;
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(initialOrder);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [searchCode, setSearchCode] = useState('');
  const [notFoundMsg, setNotFoundMsg] = useState('');
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useDocumentSeo({
    title: orderId
      ? `Order Tracking & Tax Invoice — ${settings.storeName}`
      : `Track Order & Download Bill — ${settings.storeName}`,
    description:
      'Track your Zeenkart shipment live with courier partner & Tracking ID and download your official GST Tax Invoice PDF.',
  });

  // Subscribe to specific orderId in real time if present
  useEffect(() => {
    if (!orderId || !user) return;
    const unsub = onSnapshot(
      doc(db, 'orders', orderId),
      (snap) => {
        if (snap.exists()) {
          setSelectedOrder(snap.data() as Order);
        }
      },
      () => {}
    );
    return () => unsub();
  }, [orderId, user]);

  // Subscribe to all user's own orders in real time AND keep selectedOrder live-synced
  useEffect(() => {
    if (!user) return;
    const unsub = subscribeCustomerOrders(
      user.uid,
      (orders) => {
        setUserOrders(orders);
        if (!orderId) {
          setSelectedOrder((prev) => {
            if (prev) {
              const updated = orders.find((o) => o.id === prev.id);
              return updated || prev;
            }
            return orders.length > 0 ? orders[0] : null;
          });
        }
      },
      () => {}
    );
    return () => unsub();
  }, [user, orderId]);

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setNotFoundMsg('');
    const q = searchCode.trim().toUpperCase();
    if (!q) return;
    const matched = userOrders.find(
      (o) =>
        o.orderNumber.toUpperCase() === q ||
        o.id.toUpperCase() === q ||
        (o.trackingNumber && o.trackingNumber.toUpperCase() === q)
    );
    if (matched) {
      setSelectedOrder(matched);
    } else {
      setNotFoundMsg(
        'No order matching that Order ID or Tracking ID was found in your signed-in Zeenkart account. Please check your Order ID (e.g. ZK-261128-1234) or AWB Tracking ID.'
      );
    }
  };

  const handleDirectDownloadPdf = async (order: Order) => {
    setDownloadingPdf(true);
    try {
      await downloadOrderInvoicePdf(order, settings);
      showToast(`Tax Invoice PDF downloaded for Order ${order.orderNumber}`, 'success');
    } catch {
      showToast('Could not generate PDF bill right now.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCopyTrackingId = (id: string) => {
    navigator.clipboard?.writeText(id).then(
      () => showToast(`Tracking ID copied: ${id}`, 'success'),
      () => showToast('Could not copy Tracking ID', 'info')
    );
  };

  const externalCourierUrl = selectedOrder
    ? getCourierTrackingUrl(selectedOrder.shippingProvider, selectedOrder.trackingNumber)
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-7">
      {orderId && selectedOrder && (
        <div className="p-5 sm:p-6 rounded-2xl bg-[#F0FDF9] border border-[#D1FAE5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#0F766E] shrink-0 mt-0.5" />
            <div>
              <h1 className="text-xl font-bold text-[#115E59]">
                Order #{selectedOrder.orderNumber}
              </h1>
              <p className="text-sm text-[#1F2937] mt-0.5">
                Live Status: <strong>{getOrderStatusLabel(selectedOrder.status)}</strong>
                {selectedOrder.shippingProvider ? ` · Courier: ${selectedOrder.shippingProvider}` : ''}
                {selectedOrder.trackingNumber ? ` · Tracking ID: ${selectedOrder.trackingNumber}` : ''}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleDirectDownloadPdf(selectedOrder)}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0F766E] text-white text-xs font-bold rounded-xl hover:bg-[#115E59] shadow-2xs disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {downloadingPdf ? 'Downloading PDF...' : 'Download Bill (PDF)'}
            </button>
            <button
              type="button"
              onClick={() => setInvoiceModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#0F766E] text-[#0F766E] text-xs font-bold rounded-xl hover:bg-[#D1FAE5]/40"
            >
              <FileText className="w-4 h-4" />
              View GST Bill
            </button>
          </div>
        </div>
      )}

      {!orderId && (
        <div className="border border-[#E5E7EB] rounded-2xl bg-white p-5 sm:p-7">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2937]">Track Your Order Live</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Enter your Zeenkart Order ID or Courier Tracking ID (AWB) to check live shipment status
            and download your GST Tax Invoice PDF.
          </p>

          {!user ? (
            <div className="mt-5 p-4 rounded-xl bg-[#FFFDF7] border border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#1F2937]">
                Sign in to securely view your personal order timeline, courier tracking ID, and GST
                Bill PDF.
              </p>
              <Link
                to="/login?redirect=/track-order"
                className="px-4 py-2.5 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59] whitespace-nowrap"
              >
                Sign In to Track
              </Link>
            </div>
          ) : (
            <form onSubmit={handleTrackSearch} className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  placeholder="Enter Order ID (ZK-...) or Tracking ID / AWB"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg font-mono focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59]"
              >
                Track Order
              </button>
            </form>
          )}

          {notFoundMsg && <p className="mt-3 text-xs text-[#E85D4F] font-medium">{notFoundMsg}</p>}

          {userOrders.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#64748B]">Your recent orders:</span>
              {userOrders.slice(0, 6).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedOrder(o)}
                  className={`px-3 py-1 text-xs font-mono rounded-md border transition-colors ${
                    selectedOrder?.id === o.id
                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                      : 'bg-white text-[#1F2937] border-[#E5E7EB] hover:border-[#0F766E]'
                  }`}
                >
                  {o.orderNumber}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedOrder ? (
        <div className="border border-[#E5E7EB] rounded-2xl bg-white p-5 sm:p-8 space-y-7">
          {/* Header Row */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
            <div>
              <p className="text-xs text-[#64748B]">Order Number</p>
              <p className="text-xl font-mono font-bold text-[#1F2937]">
                {selectedOrder.orderNumber}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Placed on {formatDateTime(selectedOrder.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-sm">
              <div>
                <p className="text-xs text-[#64748B]">Delivery Status</p>
                <p className="font-bold text-[#0F766E]">
                  {getOrderStatusLabel(selectedOrder.status)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Payment</p>
                <p className="font-semibold text-[#1F2937] uppercase">
                  Online Prepaid · {selectedOrder.paymentStatus}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Order Total</p>
                <p className="font-bold text-[#1F2937] tabular-nums">
                  {formatCurrency(selectedOrder.total, settings.currencySymbol)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDirectDownloadPdf(selectedOrder)}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#115E59] disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingPdf ? 'Generating...' : 'Download Bill PDF'}
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F766E] bg-[#F0FDF9] px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#D1FAE5]/60"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Tax Invoice
                </button>
              </div>
            </div>
          </div>

          {/* Live Step Progress Timeline */}
          <OrderTimeline status={selectedOrder.status} />

          {/* Courier Partner & Tracking ID Card (Synced Live from Admin Panel) */}
          {(selectedOrder.trackingNumber || selectedOrder.shippingProvider) ? (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#F0FDF9] border border-[#D1FAE5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                    Live Courier &amp; Shipment Tracking
                  </p>
                  <p className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                    {selectedOrder.shippingProvider || 'Courier Partner Assigned'}
                  </p>
                  {selectedOrder.trackingNumber && (
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-xs text-slate-600">Tracking ID / AWB:</span>
                      <span className="px-2.5 py-0.5 rounded-md bg-white border border-[#D1FAE5] font-mono text-sm font-extrabold text-[#0F766E] tracking-wide">
                        {selectedOrder.trackingNumber}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedOrder.trackingNumber && (
                  <button
                    type="button"
                    onClick={() => handleCopyTrackingId(selectedOrder.trackingNumber!)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:border-[#0F766E] hover:text-[#0F766E]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Tracking ID
                  </button>
                )}
                {externalCourierUrl && (
                  <a
                    href={externalCourierUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9F2089] text-white text-xs font-bold hover:bg-[#7A1668]"
                  >
                    Track on {selectedOrder.shippingProvider}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-xs text-slate-600">
              <Truck className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                Courier partner (Ekart / Ecom Express / Delhivery) &amp; Tracking ID will appear
                here automatically as soon as your package is dispatched.
              </span>
            </div>
          )}

          {/* Live Tracking History Updates (Pushed from Admin Panel) */}
          {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
            <div className="rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E5E7EB] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0F766E]" />
                <h2 className="text-sm font-bold text-[#1F2937]">Live Shipment Updates</h2>
              </div>
              <div className="p-4 space-y-4">
                {[...selectedOrder.statusHistory].reverse().map((ev, idx) => (
                  <div key={idx} className="flex items-start gap-3 relative">
                    <div
                      className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${
                        idx === 0 ? 'bg-[#0F766E] ring-4 ring-[#D1FAE5]' : 'bg-slate-300'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs sm:text-sm font-bold text-slate-900">
                          {getOrderStatusLabel(ev.status)}
                        </p>
                        <span className="text-[11px] text-slate-500">
                          {formatDateTime(ev.timestamp)}
                        </span>
                      </div>
                      {ev.note && (
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{ev.note}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Delivery Address & Payment Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E5E7EB]">
            <div>
              <h2 className="text-sm font-bold text-[#1F2937] mb-2 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0F766E]" />
                Delivery Address
              </h2>
              <p className="text-sm font-semibold text-[#1F2937]">{selectedOrder.customerName}</p>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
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
              <p className="text-xs text-[#64748B] mt-2 font-mono">{selectedOrder.customerPhone}</p>
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#1F2937] mb-2">Payment Breakdown</h2>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#64748B]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatCurrency(selectedOrder.subtotal, settings.currencySymbol)}
                  </span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-[#0F766E]">
                    <span>
                      Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}
                    </span>
                    <span className="tabular-nums">
                      −{formatCurrency(selectedOrder.discount, settings.currencySymbol)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#64748B]">
                  <span>Delivery</span>
                  <span className="tabular-nums">
                    {selectedOrder.shippingCharge === 0
                      ? 'Free'
                      : formatCurrency(selectedOrder.shippingCharge, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E5E7EB] font-bold text-[#1F2937]">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatCurrency(selectedOrder.total, settings.currencySymbol)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Items Ordered */}
          <div className="pt-5 border-t border-[#E5E7EB]">
            <h2 className="text-sm font-bold text-[#1F2937] mb-4">Items Ordered</h2>
            <div className="divide-y divide-[#E5E7EB]">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center gap-4">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    optimizeWidth={120}
                    className="w-16 h-16 rounded-lg object-cover bg-[#F8FAFC] border border-[#E5E7EB] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#1F2937]">{item.name}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Qty {item.quantity} ×{' '}
                      {formatCurrency(item.unitPrice, settings.currencySymbol)} · SKU {item.sku}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#1F2937] tabular-nums">
                    {formatCurrency(item.lineTotal, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        user && (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8">
            <EmptyState
              icon={<Truck className="w-6 h-6" />}
              title="No orders to track yet"
              description="Once you place an order on Zeenkart, its live delivery timeline, courier partner, and Tracking ID will appear here."
              action={
                <Link
                  to="/shop"
                  className="inline-block px-5 py-2.5 bg-[#0F766E] text-white text-sm font-semibold rounded-lg"
                >
                  Explore Products
                </Link>
              }
            />
          </div>
        )
      )}

      <TaxInvoiceModal
        order={invoiceModalOpen ? selectedOrder : null}
        settings={settings}
        onClose={() => setInvoiceModalOpen(false)}
      />
    </div>
  );
}
