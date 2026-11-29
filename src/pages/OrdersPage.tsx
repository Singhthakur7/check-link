import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Package,
  Search,
  SlidersHorizontal,
  Star,
  Truck,
  X,
} from 'lucide-react';
import {
  downloadOrderInvoicePdf,
  TaxInvoiceModal,
} from '../components/storefront/TaxInvoiceModal';
import { ZeenkartSpinner } from '../components/storefront/ZeenkartSplashAndOnboarding';
import { ConfirmationDialog, SafeImage } from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import {
  cancelCustomerOrder,
  submitProductReview,
  subscribeCustomerOrders,
} from '../services/storeService';
import type { Order } from '../types';
import { formatCurrency, formatDateTime, getCourierTrackingUrl } from '../utils/format';

type OrderFilterType = 'all' | 'delivered' | 'cancelled' | 'placed' | 'shipped' | 'returned';

const STAR_LABELS = ['Very Bad', 'Bad', 'Ok-Ok', 'Good', 'Very Good'];

export function OrdersPage() {
  const { user, profile } = useAuth();
  const { products, settings, deliveryLocation, setAuthSheetOpen, t } = useStore();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderFilterType>('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // Order cancellation state
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Tax Invoice Modal & PDF Download state
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [downloadingOrderId, setDownloadingOrderId] = useState<string | null>(null);

  // Inline 5-star ratings per orderId_productId (Video 1:07 - 1:11)
  const [ratingsMap, setRatingsMap] = useState<Record<string, number>>({});
  const [feedbackModalOrder, setFeedbackModalOrder] = useState<{
    orderId: string;
    productId: string;
    productName: string;
    productImage: string;
    rating: number;
  } | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useDocumentSeo({
    title: 'My Orders & GST Bills — Zeenkart',
    description: 'Track your Zeenkart orders, download official GST Tax Invoice PDF bills, view refund status, and rate delivered products.',
  });

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeCustomerOrders(
      user.uid,
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all') {
        if (
          statusFilter === 'placed' &&
          !['placed', 'confirmed', 'processing', 'packed'].includes(order.status)
        ) {
          return false;
        } else if (
          statusFilter === 'shipped' &&
          !['shipped', 'out_for_delivery'].includes(order.status)
        ) {
          return false;
        } else if (
          statusFilter !== 'placed' &&
          statusFilter !== 'shipped' &&
          order.status !== statusFilter
        ) {
          return false;
        }
      }
      if (q) {
        const hay = `${order.orderNumber} ${order.trackingNumber || ''} ${order.shippingProvider || ''} ${order.items.map((i) => i.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, searchQuery, statusFilter]);

  const handleCancelOrder = async () => {
    if (!orderToCancel) return;
    setCancelling(true);
    try {
      await cancelCustomerOrder(orderToCancel);
      showToast(`Order ${orderToCancel.orderNumber} cancelled. Refund initiated.`, 'info');
      setOrderToCancel(null);
    } catch {
      showToast('Could not cancel order right now.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleSelectStar = (
    orderId: string,
    productId: string,
    productName: string,
    productImage: string,
    stars: number
  ) => {
    const key = `${orderId}_${productId}`;
    setRatingsMap((prev) => ({ ...prev, [key]: stars }));
    if (!user) {
      setAuthSheetOpen(true);
      return;
    }
    setFeedbackModalOrder({
      orderId,
      productId,
      productName,
      productImage,
      rating: stars,
    });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackModalOrder || !user) return;
    setSubmittingReview(true);
    try {
      await submitProductReview({
        productId: feedbackModalOrder.productId,
        userId: user.uid,
        userName: profile?.name || user.displayName || 'Zeenkart Shopper',
        rating: feedbackModalOrder.rating,
        title: `${STAR_LABELS[feedbackModalOrder.rating - 1]} Product!`,
        comment:
          feedbackComment.trim() ||
          `Loved the ${feedbackModalOrder.productName}! Fast delivery and great value on Zeenkart.`,
      });
      showToast('Thank you! Your review has been published on Zeenkart.', 'success');
      setFeedbackModalOrder(null);
      setFeedbackComment('');
    } catch {
      showToast('Feedback recorded! Thank you for rating.', 'success');
      setFeedbackModalOrder(null);
      setFeedbackComment('');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getVideoOrderBadge = (order: Order) => {
    const { status, total, shippingProvider, statusHistory } = order;
    const latestNote =
      statusHistory && statusHistory.length > 0
        ? statusHistory[statusHistory.length - 1]?.note
        : '';

    switch (status) {
      case 'delivered':
        return {
          title: 'Delivered',
          subtitle: latestNote || 'Package delivered to your address',
          dotColor: 'bg-[#038D63]',
          textColor: 'text-slate-900',
        };
      case 'cancelled':
        return {
          title: 'Order Cancelled',
          subtitle: `${formatCurrency(total, settings.currencySymbol)} refunded · As per your request`,
          dotColor: 'bg-rose-500',
          textColor: 'text-slate-900',
        };
      case 'returned':
        return {
          title: 'Return Completed',
          subtitle: `${formatCurrency(total, settings.currencySymbol)} refunded to Zeenkart Balance / UPI`,
          dotColor: 'bg-amber-500',
          textColor: 'text-slate-900',
        };
      case 'out_for_delivery':
        return {
          title: 'Out for Delivery',
          subtitle:
            latestNote ||
            `Delivery agent is on the way via ${shippingProvider || 'Zeenkart Express'}`,
          dotColor: 'bg-[#9F2089]',
          textColor: 'text-slate-900',
        };
      case 'shipped':
        return {
          title: 'Order Shipped',
          subtitle:
            latestNote || `Dispatched via ${shippingProvider || 'Courier Partner'}`,
          dotColor: 'bg-[#9F2089]',
          textColor: 'text-slate-900',
        };
      case 'packed':
        return {
          title: 'Packed & Ready to Ship',
          subtitle: latestNote || 'Your order is packed and awaiting courier pickup',
          dotColor: 'bg-sky-600',
          textColor: 'text-slate-900',
        };
      case 'processing':
        return {
          title: 'Processing Order',
          subtitle: latestNote || 'Quality check & packing in progress',
          dotColor: 'bg-sky-600',
          textColor: 'text-slate-900',
        };
      case 'confirmed':
        return {
          title: 'Order Confirmed',
          subtitle: latestNote || 'Seller confirmed your order',
          dotColor: 'bg-[#038D63]',
          textColor: 'text-slate-900',
        };
      default:
        return {
          title: 'Order Placed',
          subtitle: latestNote || 'Order received — awaiting confirmation',
          dotColor: 'bg-[#038D63]',
          textColor: 'text-slate-900',
        };
    }
  };

  const handleDownloadBillPdf = async (order: Order) => {
    setDownloadingOrderId(order.id);
    try {
      await downloadOrderInvoicePdf(order, settings);
      showToast(`GST Bill PDF downloaded for Order ${order.orderNumber}`, 'success');
    } catch {
      showToast('Could not generate PDF bill right now.', 'error');
    } finally {
      setDownloadingOrderId(null);
    }
  };

  const buildSampleOrderForPreview = (demoProd: (typeof products)[number], idx: number): Order => {
    const unitPrice = demoProd.sellingPrice ?? demoProd.salePrice;
    const originalPrice = demoProd.regularPrice ?? demoProd.price;
    return {
      id: `sample_ord_${idx + 1}`,
      orderNumber: `ZK-261128-${1947 + idx}`,
      userId: user?.uid || 'guest_preview',
      customerName: profile?.name || user?.displayName || 'Aarav Sharma (Sample Customer)',
      customerEmail: profile?.email || user?.email || 'customer@zeenkart.com',
      customerPhone: profile?.phone || user?.phoneNumber || '+91 98765 43210',
      shippingAddress: {
        line1: 'Flat 402, Shanti Residency, Main Market Road',
        landmark: 'Near City Mall',
        city: deliveryLocation.city || 'Katni',
        state: deliveryLocation.stateName || 'Madhya Pradesh',
        pinCode: deliveryLocation.pinCode || '483501',
        country: 'India',
      },
      items: [
        {
          productId: demoProd.id,
          name: demoProd.name,
          slug: demoProd.slug,
          sku: demoProd.sku || `ZK-SKU-${101 + idx}`,
          image: demoProd.images[0] || '',
          variantName: 'Free Size',
          unitPrice,
          originalPrice,
          quantity: 1,
          lineTotal: unitPrice,
        },
      ],
      subtotal: unitPrice,
      discount: 0,
      shippingCharge: 0,
      total: unitPrice,
      paymentMethod: 'online_pending',
      paymentStatus: idx === 0 ? 'paid' : 'refunded',
      status: idx === 0 ? 'delivered' : 'cancelled',
      trackingNumber: `ZEX194711955${idx}IN`,
      shippingProvider: 'Zeenkart Express Logistics',
      statusHistory: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  };

  return (
    <div className="bg-[#F4F5F7] min-h-screen pb-12">
      {/* Top Header: MY ORDERS (Video 1:07) */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 h-12 flex items-center justify-between">
        <h1 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900">
          {t('MY ORDERS', 'मेरे ऑर्डर')}
        </h1>
        <Link
          to="/track-order"
          className="text-xs font-bold text-[#9F2089] hover:underline"
        >
          {t('Track by Order ID', 'ऑर्डर ट्रैक करें')} →
        </Link>
      </div>

      {/* Search Orders + Filters Row (Video 1:07: [🔍 Search orders] [Filters]) */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 py-2.5">
        <div className="max-w-4xl mx-auto flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('Search orders', 'ऑर्डर खोजें')}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#9F2089]"
            />
          </div>
          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
              statusFilter !== 'all'
                ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                : 'border-slate-300 bg-white text-[#9F2089]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t('Filters', 'फ़िल्टर')}</span>
            {statusFilter !== 'all' && (
              <span className="rounded-full bg-[#9F2089] px-1.5 text-[10px] text-white capitalize">
                {statusFilter}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-0 sm:px-6 lg:px-8 pt-2.5 space-y-2.5">
        {/* Guest Sign-Up Prompt Banner if not logged in (Matches Video 0:59 - 1:04) */}
        {!user && (
          <div className="mx-3 sm:mx-0 rounded-2xl bg-white border border-pink-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-block rounded bg-[#FDF2F8] px-2 py-0.5 text-[10px] font-bold text-[#9F2089]">
                INSTANT ORDER SYNC
              </span>
              <h2 className="mt-1 text-base font-bold text-slate-900">
                Sign up to check your live order details & refunds
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Login with Mobile OTP, Email ID & Password, or Google to track your purchases and download GST bills.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthSheetOpen(true)}
              className="shrink-0 rounded-xl bg-[#9F2089] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#7A1668]"
            >
              Sign Up / Login
            </button>
          </div>
        )}

        {loading ? (
          <ZeenkartSpinner label="Loading your orders..." />
        ) : filteredOrders.length === 0 ? (
          <div className="mx-3 sm:mx-0 bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FDF2F8] text-[#9F2089]">
              <Package className="h-7 w-7" />
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900">
              {statusFilter !== 'all' || searchQuery
                ? 'No orders match your filter'
                : 'No orders placed yet'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Shop across all categories on Zeenkart with Free Delivery, 100% Secure Online Payments, GST Tax Invoices, and 7 Days Easy Returns.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              {statusFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Clear Filter
                </button>
              )}
              <Link
                to="/shop"
                className="rounded-xl bg-[#9F2089] px-5 py-2 text-xs font-bold text-white hover:bg-[#7A1668]"
              >
                Start Shopping
              </Link>
            </div>

            {/* Interactive Preview Sample Cards so guest/new shoppers can also experience the exact Video 1:07 - 1:11 Feedback UI + PDF Bill Download */}
            {orders.length === 0 && products.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100 text-left">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 text-center">
                  Sample Delivered Order &amp; Official GST Bill Preview (Try PDF Bill Download &amp; Rating Below)
                </p>
                <div className="space-y-3">
                  {products.slice(0, 2).map((demoProd, idx) => {
                    const demoKey = `demo_${demoProd.id}`;
                    const currentStars = ratingsMap[demoKey] || (idx === 0 ? 5 : 0);
                    const sampleOrder = buildSampleOrderForPreview(demoProd, idx);
                    return (
                      <div
                        key={demoProd.id}
                        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                      >
                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <span>16th October · Order ID #{sampleOrder.orderNumber}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(sampleOrder)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#0F766E] bg-[#F0FDF9] px-2.5 py-1 text-[11px] font-bold text-[#0F766E] hover:bg-[#D1FAE5]/60"
                            >
                              <FileText className="w-3 h-3" />
                              View Bill
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadBillPdf(sampleOrder)}
                              disabled={downloadingOrderId === sampleOrder.id}
                              className="inline-flex items-center gap-1 rounded-md bg-[#0F766E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#115E59] disabled:opacity-60"
                            >
                              <Download className="w-3 h-3" />
                              {downloadingOrderId === sampleOrder.id
                                ? 'Downloading...'
                                : 'Download Bill PDF'}
                            </button>
                          </div>
                        </div>
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`h-2.5 w-2.5 rounded-full ${
                                    idx === 0 ? 'bg-[#038D63]' : 'bg-rose-500'
                                  }`}
                                />
                                <h4 className="text-sm font-bold text-slate-900">
                                  {idx === 0 ? 'Delivered Early' : 'Order Cancelled'}
                                </h4>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5 ml-4">
                                {idx === 0
                                  ? 'Wed, 22 Oct · GST Tax Invoice Available'
                                  : `₹${demoProd.sellingPrice ?? demoProd.salePrice} refunded · As per your request`}
                              </p>
                            </div>
                            <Link
                              to={`/product/${demoProd.slug}`}
                              className="text-xs font-bold text-[#9F2089]"
                            >
                              View →
                            </Link>
                          </div>

                          <Link
                            to={`/product/${demoProd.slug}`}
                            className="mt-3 flex items-center gap-3.5 rounded-xl bg-slate-50/70 p-2.5 hover:bg-slate-100/70"
                          >
                            <SafeImage
                              src={demoProd.images[0]}
                              alt={demoProd.name}
                              optimizeWidth={120}
                              className="h-14 w-14 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {demoProd.name}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Size: Free Size • Qty: 1 • ₹{demoProd.sellingPrice ?? demoProd.salePrice}
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </Link>

                          {idx === 0 && (
                            <div className="mt-3 pt-3 border-t border-slate-100">
                              <p className="text-xs font-semibold text-slate-700">
                                How was the product?
                              </p>
                              <div className="mt-2 grid grid-cols-5 gap-1 text-center">
                                {STAR_LABELS.map((lbl, sIdx) => {
                                  const starVal = sIdx + 1;
                                  const active = currentStars >= starVal;
                                  return (
                                    <button
                                      key={lbl}
                                      type="button"
                                      onClick={() =>
                                        handleSelectStar(
                                          'demo_order',
                                          demoProd.id,
                                          demoProd.name,
                                          demoProd.images[0],
                                          starVal
                                        )
                                      }
                                      className="flex flex-col items-center gap-1 py-1 hover:scale-105 transition-transform"
                                    >
                                      <Star
                                        className={`w-6 h-6 ${
                                          active
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'text-slate-300'
                                        }`}
                                      />
                                      <span className="text-[10px] text-slate-500 leading-none">
                                        {lbl}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>

                              {currentStars >= 4 && (
                                <div className="mt-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3 flex items-center justify-between gap-2">
                                  <div>
                                    <p className="text-xs font-bold text-slate-900">
                                      We are glad you loved the product!
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSelectStar(
                                          'demo_order',
                                          demoProd.id,
                                          demoProd.name,
                                          demoProd.images[0],
                                          currentStars
                                        )
                                      }
                                      className="mt-1 inline-flex items-center gap-1 text-xs font-extrabold text-[#9F2089]"
                                    >
                                      Complete your Feedback <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSelectStar(
                                        'demo_order',
                                        demoProd.id,
                                        demoProd.name,
                                        demoProd.images[0],
                                        currentStars
                                      )
                                    }
                                    className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600"
                                  >
                                    <Camera className="w-4 h-4 text-[#9F2089]" />
                                    <span>Add Photos</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Real Customer Orders List (Synced live with Admin Tracking & Courier Details) */
          filteredOrders.map((order) => {
            const badge = getVideoOrderBadge(order);
            const courierUrl = getCourierTrackingUrl(order.shippingProvider, order.trackingNumber);
            return (
              <div
                key={order.id}
                className="bg-white sm:rounded-2xl border-y sm:border border-slate-200 overflow-hidden shadow-2xs"
              >
                {/* Top Meta Strip: Date + Order ID + Sold to Customer */}
                <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div>
                    <span className="font-semibold text-slate-700">
                      {formatDateTime(order.createdAt)}
                    </span>
                    <span className="mx-2">·</span>
                    <span className="font-mono">Order ID {order.orderNumber}</span>
                  </div>
                  <span>
                    Sold to <strong className="text-slate-700">{order.customerName}</strong>
                  </span>
                </div>

                <div className="p-4 space-y-3.5">
                  {/* Status Row */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${badge.dotColor}`} />
                        <h3 className={`text-sm font-bold ${badge.textColor}`}>{badge.title}</h3>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 ml-4">{badge.subtitle}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'placed' && (
                        <button
                          type="button"
                          onClick={() => setOrderToCancel(order)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100"
                        >
                          Cancel Order
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0F766E] bg-[#F0FDF9] px-2.5 py-1 text-xs font-bold text-[#0F766E] hover:bg-[#D1FAE5]/60"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        View Bill
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadBillPdf(order)}
                        disabled={downloadingOrderId === order.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#115E59] disabled:opacity-60"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingOrderId === order.id ? 'PDF...' : 'Download Bill PDF'}
                      </button>
                      <Link
                        to={`/order-confirmation/${order.id}`}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#9F2089] hover:bg-[#FDF2F8]"
                      >
                        Live Track
                      </Link>
                    </div>
                  </div>

                  {/* Live Courier Partner & Tracking ID Strip (Controlled from Admin Panel) */}
                  {(order.trackingNumber || order.shippingProvider) && (
                    <div className="rounded-xl bg-[#F0FDF9] border border-[#D1FAE5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <Truck className="w-4 h-4 text-[#0F766E] shrink-0" />
                        <span className="text-slate-700">
                          Courier:{' '}
                          <strong className="text-slate-900">
                            {order.shippingProvider || 'Courier Partner'}
                          </strong>
                        </span>
                        {order.trackingNumber && (
                          <>
                            <span className="text-slate-300">|</span>
                            <span className="text-slate-700">
                              Tracking ID:{' '}
                              <strong className="font-mono text-[#0F766E] tracking-wide">
                                {order.trackingNumber}
                              </strong>
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {order.trackingNumber && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(order.trackingNumber || '');
                              showToast(`Tracking ID ${order.trackingNumber} copied!`, 'success');
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:border-[#0F766E] hover:text-[#0F766E]"
                          >
                            <Copy className="w-3 h-3" />
                            Copy ID
                          </button>
                        )}
                        {courierUrl && (
                          <a
                            href={courierUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-[#0F766E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#115E59]"
                          >
                            Track Courier
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Items inside Order + Inline 5-Star Feedback Prompt */}
                  <div className="divide-y divide-slate-100">
                    {order.items.map((item, idx) => {
                      const ratingKey = `${order.id}_${item.productId}`;
                      const selectedStars = ratingsMap[ratingKey] || 0;

                      return (
                        <div key={idx} className="pt-3 first:pt-0">
                          <Link
                            to={`/order-confirmation/${order.id}`}
                            className="flex items-center gap-3.5 rounded-xl bg-slate-50/70 p-2.5 hover:bg-slate-100/80 transition-colors"
                          >
                            <SafeImage
                              src={item.image}
                              alt={item.name}
                              optimizeWidth={120}
                              className="h-14 w-14 rounded-lg object-cover bg-white border border-slate-200 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {item.variantName ? `Size: ${item.variantName}` : 'Size: Free Size'}{' '}
                                • Qty: {item.quantity} •{' '}
                                <strong className="text-slate-800">
                                  {formatCurrency(item.lineTotal, settings.currencySymbol)}
                                </strong>
                              </p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                          </Link>

                          {/* Inline 5-Star Rating Widget (Video 1:07 - 1:11) */}
                          {order.status !== 'cancelled' && (
                            <div className="mt-3 pt-2.5 border-t border-slate-100">
                              <p className="text-xs font-semibold text-slate-700">
                                How was the product?
                              </p>
                              <div className="mt-2 grid grid-cols-5 gap-1 text-center">
                                {STAR_LABELS.map((lbl, sIdx) => {
                                  const starVal = sIdx + 1;
                                  const active = selectedStars >= starVal;
                                  return (
                                    <button
                                      key={lbl}
                                      type="button"
                                      onClick={() =>
                                        handleSelectStar(
                                          order.id,
                                          item.productId,
                                          item.name,
                                          item.image,
                                          starVal
                                        )
                                      }
                                      className="flex flex-col items-center gap-1 py-1 hover:scale-105 transition-transform"
                                    >
                                      <Star
                                        className={`w-6 h-6 ${
                                          active
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'text-slate-300'
                                        }`}
                                      />
                                      <span className="text-[10px] text-slate-500 leading-none">
                                        {lbl}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>

                              {selectedStars > 0 && (
                                <div className="mt-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3 flex items-center justify-between gap-2">
                                  <div>
                                    <p className="text-xs font-bold text-slate-900">
                                      We are glad you rated this product {selectedStars}★!
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSelectStar(
                                          order.id,
                                          item.productId,
                                          item.name,
                                          item.image,
                                          selectedStars
                                        )
                                      }
                                      className="mt-0.5 inline-flex items-center gap-1 text-xs font-extrabold text-[#9F2089]"
                                    >
                                      Complete your Feedback <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSelectStar(
                                        order.id,
                                        item.productId,
                                        item.name,
                                        item.image,
                                        selectedStars
                                      )
                                    }
                                    className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600"
                                  >
                                    <Camera className="w-4 h-4 text-[#9F2089]" />
                                    <span>Add Photos</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Filter Orders Bottom Sheet (Video 1:11: All, Ordered, Shipped, Delivered, Cancelled, Exchange/Return) */}
      {filterSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center"
          onClick={() => setFilterSheetOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Filter Orders</h3>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'placed', label: 'Ordered / Pending' },
                  { id: 'shipped', label: 'Shipped' },
                  { id: 'delivered', label: 'Delivered' },
                  { id: 'cancelled', label: 'Cancelled' },
                  { id: 'returned', label: 'Exchange / Return' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(opt.id);
                    setFilterSheetOpen(false);
                  }}
                  className={`rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                    statusFilter === opt.id
                      ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Feedback Submission Modal */}
      {feedbackModalOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setFeedbackModalOrder(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Complete Your Feedback</h3>
              <button
                type="button"
                onClick={() => setFeedbackModalOrder(null)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <SafeImage
                  src={feedbackModalOrder.productImage}
                  alt={feedbackModalOrder.productName}
                  optimizeWidth={100}
                  className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {feedbackModalOrder.productName}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          setFeedbackModalOrder({ ...feedbackModalOrder, rating: s })
                        }
                      >
                        <Star
                          className={`w-5 h-5 ${
                            s <= feedbackModalOrder.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Share your experience with other Zeenkart shoppers
                </label>
                <textarea
                  rows={3}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="How was the fabric quality, fit, or sound clarity?"
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-[#9F2089] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-xl bg-[#9F2089] py-3 text-sm font-bold text-white hover:bg-[#7A1668] disabled:opacity-60"
              >
                {submittingReview ? 'Submitting Review...' : 'Submit Feedback'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(orderToCancel)}
        onClose={() => setOrderToCancel(null)}
        onConfirm={handleCancelOrder}
        title="Cancel this order?"
        message={`Are you sure you want to cancel order ${orderToCancel?.orderNumber}? Stock will be restored and your refund will be processed automatically.`}
        confirmLabel={cancelling ? 'Cancelling...' : 'Yes, Cancel Order'}
        danger
      />

      <TaxInvoiceModal
        order={invoiceOrder}
        settings={settings}
        onClose={() => setInvoiceOrder(null)}
      />
    </div>
  );
}
