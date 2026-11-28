import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Printer, Search, Truck } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  EmptyState,
  getOrderStatusLabel,
  OrderTimeline,
  SafeImage,
} from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { db } from '../firebase/config';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { subscribeCustomerOrders } from '../services/storeService';
import type { Order } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId?: string }>();
  const location = useLocation();
  const { user } = useAuth();
  const { settings } = useStore();

  const initialOrder = (location.state as { order?: Order } | null)?.order || null;
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(initialOrder);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [searchCode, setSearchCode] = useState('');
  const [notFoundMsg, setNotFoundMsg] = useState('');

  useDocumentSeo({
    title: orderId ? `Order Confirmation & Tracking — ${settings.storeName}` : `Track Order — ${settings.storeName}`,
    description: 'Track your shipment live from order placement to doorstep delivery.',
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

  // Subscribe to all user's own orders for instant lookup
  useEffect(() => {
    if (!user) return;
    const unsub = subscribeCustomerOrders(user.uid, (orders) => {
      setUserOrders(orders);
      if (!orderId && !selectedOrder && orders.length > 0) {
        setSelectedOrder(orders[0]);
      }
    });
    return () => unsub();
  }, [user, orderId]);

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setNotFoundMsg('');
    const q = searchCode.trim().toUpperCase();
    if (!q) return;
    const matched = userOrders.find(
      (o) => o.orderNumber.toUpperCase() === q || o.id.toUpperCase() === q
    );
    if (matched) {
      setSelectedOrder(matched);
    } else {
      setNotFoundMsg(
        'No order matching that Order ID was found in your signed-in account. Please verify the order number (e.g. KRN-261127-1234).'
      );
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {orderId && selectedOrder && (
        <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-xl font-bold text-emerald-950">
                Order #{selectedOrder.orderNumber} Confirmed
              </h1>
              <p className="text-sm text-emerald-800 mt-0.5">
                Current status: <strong>{getOrderStatusLabel(selectedOrder.status)}</strong>. Any updates from our fulfillment center appear here live.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-emerald-300 text-emerald-900 text-xs font-semibold rounded-lg hover:bg-emerald-100/50 shrink-0"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>
      )}

      {!orderId && (
        <div className="border border-zinc-200 rounded-2xl bg-[#F8F8F7] p-6 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">Track Your Order</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Enter your Order ID to view live dispatch status and courier tracking updates.
          </p>

          {!user ? (
            <div className="mt-5 p-4 rounded-xl bg-white border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-zinc-700">
                Sign in to securely view your personal order timeline and shipping details.
              </p>
              <Link
                to="/login?redirect=/track-order"
                className="px-4 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg whitespace-nowrap"
              >
                Sign In to Track
              </Link>
            </div>
          ) : (
            <form onSubmit={handleTrackSearch} className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  placeholder="Enter Order ID (e.g. KRN-261127-4821)"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg font-mono focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800"
              >
                Track Order
              </button>
            </form>
          )}

          {notFoundMsg && <p className="mt-3 text-xs text-red-700 font-medium">{notFoundMsg}</p>}

          {userOrders.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-500">Your recent orders:</span>
              {userOrders.slice(0, 5).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedOrder(o)}
                  className={`px-3 py-1 text-xs font-mono rounded-md border transition-colors ${
                    selectedOrder?.id === o.id
                      ? 'bg-[#0A0A0B] text-white border-[#0A0A0B]'
                      : 'bg-white text-zinc-700 border-zinc-300 hover:border-[#0A0A0B]'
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
        <div className="border border-zinc-200 rounded-2xl bg-white p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-zinc-200">
            <div>
              <p className="text-xs text-zinc-500">Order Number</p>
              <p className="text-xl font-mono font-bold text-[#0A0A0B]">
                {selectedOrder.orderNumber}
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Placed on {formatDateTime(selectedOrder.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              <div>
                <p className="text-xs text-zinc-500">Order Status</p>
                <p className="font-bold text-[#0A0A0B]">{getOrderStatusLabel(selectedOrder.status)}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Payment</p>
                <p className="font-semibold text-[#0A0A0B] uppercase">
                  {selectedOrder.paymentMethod === 'cod' ? 'COD' : 'Online'} · {selectedOrder.paymentStatus}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Order Total</p>
                <p className="font-bold text-[#0A0A0B] tabular-nums">
                  {formatCurrency(selectedOrder.total, settings.currencySymbol)}
                </p>
              </div>
            </div>
          </div>

          <OrderTimeline status={selectedOrder.status} />

          {selectedOrder.trackingNumber && (
            <div className="p-4 rounded-xl bg-[#F8F8F7] border border-zinc-200 flex flex-wrap items-center gap-3 text-sm">
              <Truck className="w-4 h-4 text-[#0A0A0B]" />
              <span>
                Shipped via <strong>{selectedOrder.shippingProvider || 'Courier Partner'}</strong>
              </span>
              <span className="text-zinc-400">·</span>
              <span>
                AWB / Tracking ID:{' '}
                <strong className="font-mono">{selectedOrder.trackingNumber}</strong>
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-zinc-200">
            <div>
              <h2 className="text-sm font-bold text-[#0A0A0B] mb-2">Delivery Address</h2>
              <p className="text-sm font-medium text-[#0A0A0B]">{selectedOrder.customerName}</p>
              <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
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
              <p className="text-xs text-zinc-500 mt-2 font-mono">{selectedOrder.customerPhone}</p>
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#0A0A0B] mb-2">Payment Breakdown</h2>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatCurrency(selectedOrder.subtotal, settings.currencySymbol)}
                  </span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}</span>
                    <span className="tabular-nums">
                      −{formatCurrency(selectedOrder.discount, settings.currencySymbol)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-600">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {selectedOrder.shippingCharge === 0
                      ? 'Free'
                      : formatCurrency(selectedOrder.shippingCharge, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-zinc-200 font-bold text-[#0A0A0B]">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatCurrency(selectedOrder.total, settings.currencySymbol)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Items Ordered */}
          <div className="pt-6 border-t border-zinc-200">
            <h2 className="text-sm font-bold text-[#0A0A0B] mb-4">Items Ordered</h2>
            <div className="divide-y divide-zinc-100">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center gap-4">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    optimizeWidth={120}
                    className="w-16 h-16 rounded-lg object-cover bg-zinc-100 border border-zinc-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#0A0A0B]">{item.name}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Qty {item.quantity} × {formatCurrency(item.unitPrice, settings.currencySymbol)} · SKU {item.sku}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#0A0A0B] tabular-nums">
                    {formatCurrency(item.lineTotal, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        user && (
          <EmptyState
            icon={<Truck className="w-6 h-6" />}
            title="No orders to track yet"
            description="When you place your first order, live timeline tracking and courier details will appear right here."
            action={
              <Link
                to="/shop"
                className="inline-block px-5 py-2.5 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg"
              >
                Explore Products
              </Link>
            }
          />
        )
      )}
    </div>
  );
}
