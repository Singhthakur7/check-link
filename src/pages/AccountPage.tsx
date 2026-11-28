import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Copy,
  CreditCard,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Shield,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import {
  ConfirmationDialog,
  EmptyState,
  getOrderStatusLabel,
  OrderTimeline,
  SafeImage,
} from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import {
  logoutUser,
  requestPasswordReset,
  resendVerificationEmail,
  updateCustomerProfile,
} from '../services/authService';
import { cancelCustomerOrder, subscribeCustomerOrders } from '../services/storeService';
import type { Address, Order } from '../types';
import { formatCurrency, formatDateTime, generateId } from '../utils/format';
import { SEED_COUPONS } from '../utils/seedData';

type AccountTab =
  | 'orders'
  | 'wishlist'
  | 'profile'
  | 'addresses'
  | 'returns'
  | 'coupons'
  | 'settings';

const NOTIF_PREFS_KEY = 'zeenkart_notif_prefs_v1';

interface NotificationPrefs {
  orderUpdates: boolean;
  deliverySms: boolean;
  priceDrops: boolean;
  festiveOffers: boolean;
}

export function AccountPage() {
  const { user, profile, isAdmin } = useAuth();
  const {
    products,
    wishlistIds,
    toggleWishlist,
    addToCart,
    setCartDrawerOpen,
    settings,
  } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as AccountTab) || 'orders';
  const [tab, setTab] = useState<AccountTab>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Profile fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Address form
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    landmark: '',
    city: '',
    state: '',
    pinCode: '',
    country: 'India',
  });

  // Notification settings (persisted in localStorage)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => {
    try {
      const raw = window.localStorage.getItem(NOTIF_PREFS_KEY);
      if (raw) return JSON.parse(raw) as NotificationPrefs;
    } catch {
      // ignore
    }
    return {
      orderUpdates: true,
      deliverySms: true,
      priceDrops: true,
      festiveOffers: false,
    };
  });

  useDocumentSeo({
    title: `My Account — ${settings.storeName}`,
  });

  useEffect(() => {
    const paramTab = searchParams.get('tab') as AccountTab | null;
    if (
      paramTab &&
      ['orders', 'wishlist', 'profile', 'addresses', 'returns', 'coupons', 'settings'].includes(
        paramTab
      )
    ) {
      setTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || user?.phoneNumber || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (!user) return;
    setOrdersLoading(true);
    const unsub = subscribeCustomerOrders(user.uid, (list) => {
      setOrders(list);
      setOrdersLoading(false);
    });
    return () => unsub();
  }, [user]);

  const wishlistedProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  const returnedOrCancelledOrders = useMemo(
    () => orders.filter((o) => o.status === 'returned' || o.status === 'cancelled'),
    [orders]
  );

  const switchTab = (next: AccountTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateCustomerProfile(user.uid, { name, phone });
      showToast('Profile updated successfully', 'success');
    } catch {
      showToast('Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const current = profile?.addresses || [];
    const next: Address = {
      id: generateId('addr'),
      ...addrForm,
      isDefault: current.length === 0,
    };
    try {
      await updateCustomerProfile(user.uid, { addresses: [...current, next] });
      setShowAddAddress(false);
      setAddrForm({
        label: 'Home',
        fullName: '',
        phone: '',
        line1: '',
        landmark: '',
        city: '',
        state: '',
        pinCode: '',
        country: 'India',
      });
      showToast('Delivery address saved', 'success');
    } catch {
      showToast('Failed to save address.', 'error');
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    if (!user) return;
    const next = (profile?.addresses || []).map((a) => ({ ...a, isDefault: a.id === id }));
    await updateCustomerProfile(user.uid, { addresses: next });
    showToast('Default delivery address updated', 'success');
  };

  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    const next = (profile?.addresses || []).filter((a) => a.id !== id);
    await updateCustomerProfile(user.uid, { addresses: next });
    showToast('Address removed', 'info');
  };

  const handleCancelOrder = async () => {
    if (!orderToCancel) return;
    setCancelling(true);
    try {
      await cancelCustomerOrder(orderToCancel);
      showToast(`Order ${orderToCancel.orderNumber} cancelled.`, 'info');
      setOrderToCancel(null);
    } catch {
      showToast('Unable to cancel this order.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const toggleNotifPref = (key: keyof NotificationPrefs) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    showToast('Notification preference updated', 'info');
  };

  const handleLogout = async () => {
    await logoutUser();
    showToast('Signed out of Zeenkart', 'info');
    navigate('/');
  };

  if (!user) return null;

  const navItems: { id: AccountTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'orders', label: 'My Orders', icon: Package, badge: orders.length },
    { id: 'wishlist', label: 'My Wishlist', icon: Heart, badge: wishlistedProducts.length },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin, badge: profile?.addresses?.length },
    { id: 'returns', label: 'Returns & Refunds', icon: RotateCcw },
    { id: 'coupons', label: 'Payments & Coupons', icon: CreditCard },
    { id: 'settings', label: 'Settings & Alerts', icon: Bell },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      {/* Header Banner */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#0F766E] text-[#FFFDF7] font-bold text-lg flex items-center justify-center shrink-0">
            {(profile?.name || user.displayName || 'Z').charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
              {profile?.name || user.displayName || 'Zeenkart Shopper'}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              {user.email || user.phoneNumber || 'Verified Member'}
              {user.email && (
                <>
                  {' '}
                  ·{' '}
                  <span className={user.emailVerified ? 'text-[#0F766E] font-medium' : 'text-amber-700'}>
                    {user.emailVerified ? 'Verified' : 'Email verification pending'}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/track-order"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#E5E7EB] text-[#1F2937] bg-[#F8FAFC] rounded-lg hover:border-[#0F766E] hover:text-[#0F766E]"
          >
            <Truck className="w-3.5 h-3.5" />
            Track Order
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F766E] text-white rounded-lg hover:bg-[#115E59]"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin Panel
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#FECACA] text-[#E85D4F] bg-[#FEF2F2] rounded-lg hover:bg-[#FEE2E2]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Email Verification Callout */}
      {user.email && !user.emailVerified && (
        <div className="mt-5 p-4 rounded-xl bg-[#FFFDF7] border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <p>
            Verify your email address (<strong>{user.email}</strong>) for account recovery and order
            notifications.
          </p>
          <button
            type="button"
            onClick={async () => {
              try {
                await resendVerificationEmail();
                showToast('Verification email resent!', 'success');
              } catch {
                showToast('Please wait a moment before resending.', 'error');
              }
            }}
            className="px-3.5 py-2 bg-[#0F766E] text-white font-semibold rounded-lg shrink-0"
          >
            Resend Verification Email
          </button>
        </div>
      )}

      {/* Main Dashboard Layout: Left Nav (Desktop) / Horizontal Scroll Tabs (Mobile) + Content */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 no-scrollbar bg-white border border-[#E5E7EB] rounded-2xl p-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0F766E] text-white'
                      : 'text-[#1F2937] hover:bg-[#F8FAFC] hover:text-[#0F766E]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-[#D1FAE5] text-[#115E59]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {/* MY ORDERS TAB */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#1F2937]">My Orders ({orders.length})</h2>
                <Link
                  to="/track-order"
                  className="text-xs font-semibold text-[#0F766E] hover:underline"
                >
                  Track by Order ID →
                </Link>
              </div>

              {ordersLoading ? (
                <p className="text-sm text-[#64748B]">Loading your orders in real time...</p>
              ) : orders.length === 0 ? (
                <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8">
                  <EmptyState
                    icon={<Package className="w-6 h-6" />}
                    title="No orders yet"
                    description="Place your first order on Zeenkart to track every step live from dispatch to doorstep."
                    action={
                      <Link
                        to="/shop"
                        className="inline-block px-5 py-2.5 bg-[#0F766E] text-white text-sm font-semibold rounded-lg"
                      >
                        Start Shopping
                      </Link>
                    }
                  />
                </div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-[#E5E7EB] rounded-2xl bg-white overflow-hidden"
                  >
                    <div className="px-5 py-4 bg-[#FFFDF7] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                        <div>
                          <span className="text-[#64748B] block">Order ID</span>
                          <span className="font-mono font-bold text-[#1F2937]">
                            {order.orderNumber}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#64748B] block">Placed On</span>
                          <span className="font-medium text-[#1F2937]">
                            {formatDateTime(order.createdAt)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#64748B] block">Total</span>
                          <span className="font-bold text-[#1F2937] tabular-nums">
                            {formatCurrency(order.total, settings.currencySymbol)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#64748B] block">Payment</span>
                          <span className="font-semibold text-[#115E59] uppercase">
                            {order.paymentMethod === 'cod' ? 'COD' : 'Online'} ·{' '}
                            {order.paymentStatus}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-[#D1FAE5] text-[#115E59]">
                          {getOrderStatusLabel(order.status)}
                        </span>
                        <Link
                          to={`/order-confirmation/${order.id}`}
                          className="px-3 py-1.5 text-xs font-semibold border border-[#E5E7EB] bg-white text-[#1F2937] rounded-lg hover:border-[#0F766E]"
                        >
                          Invoice &amp; Details
                        </Link>
                        {order.status === 'placed' && (
                          <button
                            type="button"
                            onClick={() => setOrderToCancel(order)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#E85D4F] border border-[#FECACA] bg-white rounded-lg hover:bg-[#FEF2F2]"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="p-5 space-y-5">
                      <OrderTimeline status={order.status} />

                      {order.trackingNumber && (
                        <div className="text-xs bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg px-4 py-2.5 flex flex-wrap items-center gap-3">
                          <span className="text-[#64748B]">Courier:</span>
                          <span className="font-semibold text-[#1F2937]">
                            {order.shippingProvider || 'Express Courier'}
                          </span>
                          <span className="text-[#CBD5E1]">·</span>
                          <span className="text-[#64748B]">AWB / Tracking:</span>
                          <span className="font-mono font-bold text-[#0F766E]">
                            {order.trackingNumber}
                          </span>
                        </div>
                      )}

                      <div className="divide-y divide-[#E5E7EB]">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="py-3 flex items-center gap-4">
                            <SafeImage
                              src={item.image}
                              alt={item.name}
                              optimizeWidth={120}
                              className="w-14 h-14 rounded-lg object-cover bg-[#F8FAFC] border border-[#E5E7EB] shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <Link
                                to={`/product/${item.slug}`}
                                className="text-sm font-semibold text-[#1F2937] hover:text-[#0F766E] line-clamp-1"
                              >
                                {item.name}
                              </Link>
                              <p className="text-xs text-[#64748B]">
                                Qty {item.quantity} · SKU {item.sku}
                                {item.variantName ? ` · ${item.variantName}` : ''}
                              </p>
                            </div>
                            <span className="text-sm font-bold text-[#1F2937] tabular-nums shrink-0">
                              {formatCurrency(item.lineTotal, settings.currencySymbol)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* MY WISHLIST TAB */}
          {tab === 'wishlist' && (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-[#1F2937]">
                  My Wishlist ({wishlistedProducts.length})
                </h2>
                <Link
                  to="/wishlist"
                  className="text-xs font-semibold text-[#0F766E] hover:underline"
                >
                  Open Full Wishlist →
                </Link>
              </div>
              {wishlistedProducts.length === 0 ? (
                <EmptyState
                  icon={<Heart className="w-6 h-6" />}
                  title="Your wishlist is empty"
                  description="Tap the heart icon on any product to save it for later."
                  action={
                    <Link
                      to="/shop"
                      className="inline-block px-5 py-2.5 bg-[#0F766E] text-white text-sm font-semibold rounded-lg"
                    >
                      Discover Products
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlistedProducts.map((product) => (
                    <div
                      key={product.id}
                      className="p-3.5 rounded-xl border border-[#E5E7EB] flex gap-3.5"
                    >
                      <Link
                        to={`/product/${product.slug}`}
                        className="w-20 h-20 rounded-lg bg-[#F8FAFC] overflow-hidden shrink-0 border border-[#E5E7EB]"
                      >
                        <SafeImage
                          src={product.images[0]}
                          alt={product.name}
                          optimizeWidth={160}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="flex-1 min-w-0 flex flex-col">
                        <Link
                          to={`/product/${product.slug}`}
                          className="text-sm font-semibold text-[#1F2937] hover:text-[#0F766E] line-clamp-2"
                        >
                          {product.name}
                        </Link>
                        <p className="text-sm font-bold text-[#1F2937] mt-1 tabular-nums">
                          {formatCurrency(product.salePrice, settings.currencySymbol)}
                        </p>
                        <div className="mt-auto pt-2 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={product.stock <= 0}
                            onClick={() => {
                              addToCart(product, 1);
                              setCartDrawerOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#0F766E] text-white rounded-md hover:bg-[#115E59] disabled:opacity-50"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            Move to Cart
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            className="text-xs font-medium text-[#64748B] hover:text-[#E85D4F]"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MY PROFILE TAB */}
          {tab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="border border-[#E5E7EB] rounded-2xl bg-white p-5 sm:p-6 space-y-4 max-w-xl"
            >
              <h2 className="text-lg font-bold text-[#1F2937]">Personal Information</h2>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={user.email || 'Signed in with Mobile OTP'}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}

          {/* SAVED ADDRESSES TAB */}
          {tab === 'addresses' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#1F2937]">Saved Delivery Addresses</h2>
                <button
                  type="button"
                  onClick={() => setShowAddAddress((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59]"
                >
                  <Plus className="w-4 h-4" />
                  Add New Address
                </button>
              </div>

              {showAddAddress && (
                <form
                  onSubmit={handleAddAddress}
                  className="border border-[#E5E7EB] rounded-2xl bg-white p-5 sm:p-6 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Label (Home / Office)"
                      value={addrForm.label}
                      onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                      className="px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Recipient Name"
                      value={addrForm.fullName}
                      onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                      className="px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Mobile Number"
                      value={addrForm.phone}
                      onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                      className="px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="House / Flat / Street Address"
                    value={addrForm.line1}
                    onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <input
                      type="text"
                      placeholder="Landmark"
                      value={addrForm.landmark}
                      onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                      className="px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      className="px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="State"
                      value={addrForm.state}
                      onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                      className="px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="PIN Code"
                      value={addrForm.pinCode}
                      onChange={(e) =>
                        setAddrForm({
                          ...addrForm,
                          pinCode: e.target.value.replace(/[^0-9]/g, ''),
                        })
                      }
                      className="px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg font-mono"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-[#0F766E] text-white text-xs font-semibold rounded-lg"
                    >
                      Save Address
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddAddress(false)}
                      className="px-4 py-2.5 border border-[#E5E7EB] bg-white text-xs font-semibold rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(profile?.addresses || []).length === 0 ? (
                  <div className="md:col-span-2 bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center text-sm text-[#64748B]">
                    No saved addresses yet. Add your home or office address for one-tap checkout.
                  </div>
                ) : (
                  (profile?.addresses || []).map((addr) => (
                    <div
                      key={addr.id}
                      className={`border rounded-2xl bg-white p-5 relative ${
                        addr.isDefault ? 'border-[#0F766E] ring-1 ring-[#D1FAE5]' : 'border-[#E5E7EB]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        aria-label="Delete address"
                        className="absolute top-4 right-4 p-1.5 text-[#64748B] hover:text-[#E85D4F]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-[#115E59] bg-[#D1FAE5] px-2 py-0.5 rounded">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="text-[11px] font-semibold text-[#0F766E]">Default</span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-[#1F2937] mt-1.5">{addr.fullName}</p>
                      <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                        {addr.line1}
                        {addr.landmark ? `, ${addr.landmark}` : ''}
                        <br />
                        {addr.city}, {addr.state} – {addr.pinCode}
                      </p>
                      <p className="text-xs text-[#64748B] mt-2 font-mono">{addr.phone}</p>
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultAddress(addr.id)}
                          className="mt-3 text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                          Set as Default
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* RETURNS & REFUNDS TAB */}
          {tab === 'returns' && (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#1F2937]">Returns &amp; Refunds</h2>
                <Link
                  to="/policy/returns"
                  className="text-xs font-semibold text-[#0F766E] hover:underline"
                >
                  Read 7-Day Return Policy →
                </Link>
              </div>
              {returnedOrCancelledOrders.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-center space-y-2">
                  <RotateCcw className="w-6 h-6 text-[#0F766E] mx-auto" />
                  <p className="text-sm font-semibold text-[#1F2937]">
                    No returned or cancelled orders
                  </p>
                  <p className="text-xs text-[#64748B] max-w-md mx-auto">
                    All eligible Zeenkart orders include 7-Day Easy Doorstep Return &amp; Refund.
                    Contact our support team from the Help Center for any delivered order.
                  </p>
                  <Link
                    to="/policy/help"
                    className="inline-block mt-2 px-4 py-2 bg-[#0F766E] text-white text-xs font-semibold rounded-lg"
                  >
                    Visit Help Center
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {returnedOrCancelledOrders.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 rounded-xl border border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#1F2937] font-mono">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {formatDateTime(order.createdAt)} ·{' '}
                          {formatCurrency(order.total, settings.currencySymbol)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#FEF2F2] text-[#E85D4F]">
                          {getOrderStatusLabel(order.status)} · Refund {order.paymentStatus}
                        </span>
                        <Link
                          to={`/order-confirmation/${order.id}`}
                          className="text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS & COUPONS TAB */}
          {tab === 'coupons' && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#1F2937] flex items-center gap-2">
                  <Tag className="w-5 h-5 text-[#0F766E]" />
                  Available Zeenkart Coupons
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {SEED_COUPONS.map((coupon) => (
                    <div
                      key={coupon.id}
                      className="p-4 rounded-xl border border-dashed border-[#0F766E] bg-[#FFFDF7] flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-mono font-bold text-[#115E59]">{coupon.code}</p>
                        <p className="text-xs text-[#1F2937] font-medium mt-0.5">
                          {coupon.type === 'percentage'
                            ? `${coupon.value}% OFF (up to ₹${coupon.maxDiscount || 500})`
                            : coupon.type === 'fixed'
                            ? `Flat ₹${coupon.value} OFF`
                            : 'Free Express Delivery'}
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          Min order ₹{coupon.minOrderAmount}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(coupon.code).catch(() => {});
                          showToast(`Coupon ${coupon.code} copied!`, 'success');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#0F766E] text-white rounded-lg hover:bg-[#115E59]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-2">
                <h3 className="text-base font-bold text-[#1F2937]">Supported Payment Options</h3>
                <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                  Zeenkart supports zero-fee Cash on Delivery (COD) across 19,000+ Indian PIN codes
                  and UPI / Card verification checkout. We never store raw card numbers on our
                  servers.
                </p>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS & ACCOUNT SETTINGS TAB */}
          {tab === 'settings' && (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#1F2937]">Notification Preferences</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Control how Zeenkart updates you about orders and offers.
                </p>
              </div>

              <div className="divide-y divide-[#E5E7EB]">
                {(
                  [
                    {
                      key: 'orderUpdates',
                      title: 'Order & Shipment Updates',
                      desc: 'Get notified when your order is packed, shipped, or out for delivery.',
                    },
                    {
                      key: 'deliverySms',
                      title: 'Delivery SMS Alerts',
                      desc: 'Receive courier contact and OTP delivery reminders on your phone.',
                    },
                    {
                      key: 'priceDrops',
                      title: 'Wishlist Price Drop Alerts',
                      desc: 'Be alerted when items in your Zeenkart wishlist go on sale.',
                    },
                    {
                      key: 'festiveOffers',
                      title: 'Festive Sales & Coupon Drops',
                      desc: 'Early access to seasonal sales and exclusive coupon codes.',
                    },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="py-3.5 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1F2937]">{item.title}</p>
                      <p className="text-xs text-[#64748B]">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifPrefs[item.key]}
                      onChange={() => toggleNotifPref(item.key)}
                      className="w-4 h-4 accent-[#0F766E] shrink-0"
                    />
                  </label>
                ))}
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#1F2937]">Account Security</p>
                  <p className="text-xs text-[#64748B]">
                    Send a password reset link to your registered email or sign out.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {user.email && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await requestPasswordReset(user.email!);
                          showToast(`Password reset email sent to ${user.email}`, 'success');
                        } catch {
                          showToast('Could not send reset email right now.', 'error');
                        }
                      }}
                      className="px-3.5 py-2 text-xs font-semibold border border-[#0F766E] text-[#0F766E] rounded-lg hover:bg-[#D1FAE5]/40"
                    >
                      Reset Password
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-3.5 py-2 text-xs font-semibold bg-[#E85D4F] text-white rounded-lg hover:bg-[#D44A3C]"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmationDialog
        open={Boolean(orderToCancel)}
        onClose={() => setOrderToCancel(null)}
        onConfirm={handleCancelOrder}
        title="Cancel this order?"
        message={`Order ${orderToCancel?.orderNumber || ''} will be marked as cancelled. This action cannot be undone.`}
        confirmLabel="Yes, Cancel Order"
        danger
        loading={cancelling}
      />
    </div>
  );
}
