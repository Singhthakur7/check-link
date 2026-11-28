import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  LogOut,
  MapPin,
  Package,
  Plus,
  Shield,
  Trash2,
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
  resendVerificationEmail,
  updateCustomerProfile,
} from '../services/authService';
import { cancelCustomerOrder, subscribeCustomerOrders } from '../services/storeService';
import type { Address, Order } from '../types';
import { formatCurrency, formatDateTime, generateId } from '../utils/format';

type AccountTab = 'orders' | 'profile' | 'addresses';

export function AccountPage() {
  const { user, profile, isAdmin } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AccountTab>('orders');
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

  useDocumentSeo({
    title: `My Account — ${settings.storeName}`,
  });

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    setOrdersLoading(true);
    const unsub = subscribeCustomerOrders(user.uid, (list) => {
      setOrders(list);
      setOrdersLoading(false);
    });
    return () => unsub();
  }, [user]);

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
      showToast('Address saved', 'success');
    } catch {
      showToast('Failed to save address.', 'error');
    }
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

  const handleLogout = async () => {
    await logoutUser();
    showToast('Signed out', 'info');
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
            Welcome, {profile?.name || user.displayName || 'Customer'}
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            {user.email} · {user.emailVerified ? 'Email verified' : 'Email verification pending'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0A0A0B] text-white rounded-lg hover:bg-zinc-800"
            >
              <Shield className="w-4 h-4" />
              Open Admin Panel
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Email Verification Callout */}
      {!user.emailVerified && (
        <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <p>
            Please verify your email address ({user.email}) for full account security and order notifications.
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
            className="px-3.5 py-2 bg-amber-900 text-white font-semibold rounded-lg shrink-0"
          >
            Resend Verification Email
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-8 flex items-center gap-1 p-1 bg-zinc-100 rounded-lg w-fit">
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'profile', label: 'Profile', icon: UserIcon },
            { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                active ? 'bg-white text-[#0A0A0B] shadow-sm' : 'text-zinc-600 hover:text-[#0A0A0B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="mt-8 space-y-6">
          {ordersLoading ? (
            <p className="text-sm text-zinc-500">Loading your orders in real time...</p>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package className="w-6 h-6" />}
              title="No orders yet"
              description="Once you place an order, its live delivery timeline and tracking number will appear here."
              action={
                <Link
                  to="/shop"
                  className="inline-block px-5 py-2.5 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg"
                >
                  Start Shopping
                </Link>
              }
            />
          ) : (
            orders.map((order) => (
              <div key={order.id} className="border border-zinc-200 rounded-xl bg-white overflow-hidden">
                <div className="px-6 py-4 bg-[#F8F8F7] border-b border-zinc-200 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                    <div>
                      <span className="text-zinc-500 block">Order ID</span>
                      <span className="font-mono font-bold text-[#0A0A0B]">{order.orderNumber}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block">Placed On</span>
                      <span className="font-medium text-[#0A0A0B]">{formatDateTime(order.createdAt)}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block">Total</span>
                      <span className="font-bold text-[#0A0A0B] tabular-nums">
                        {formatCurrency(order.total, settings.currencySymbol)}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block">Payment</span>
                      <span className="font-medium text-[#0A0A0B] uppercase">
                        {order.paymentMethod === 'cod' ? 'COD' : 'Online'} · {order.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#0A0A0B]">
                      {getOrderStatusLabel(order.status)}
                    </span>
                    <Link
                      to={`/order-confirmation/${order.id}`}
                      className="px-3 py-1.5 text-xs font-semibold border border-zinc-300 bg-white rounded-lg hover:bg-zinc-50"
                    >
                      Details
                    </Link>
                    {order.status === 'placed' && (
                      <button
                        type="button"
                        onClick={() => setOrderToCancel(order)}
                        className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 bg-white rounded-lg hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  <OrderTimeline status={order.status} />

                  {order.trackingNumber && (
                    <div className="text-xs bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center gap-3">
                      <span className="text-zinc-500">Courier:</span>
                      <span className="font-semibold text-[#0A0A0B]">
                        {order.shippingProvider || 'Express Courier'}
                      </span>
                      <span className="text-zinc-400">·</span>
                      <span className="text-zinc-500">Tracking Number:</span>
                      <span className="font-mono font-semibold text-[#0A0A0B]">
                        {order.trackingNumber}
                      </span>
                    </div>
                  )}

                  <div className="divide-y divide-zinc-100">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="py-3 flex items-center gap-4">
                        <SafeImage
                          src={item.image}
                          alt={item.name}
                          optimizeWidth={120}
                          className="w-14 h-14 rounded-lg object-cover bg-zinc-100 border border-zinc-200 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/product/${item.slug}`}
                            className="text-sm font-semibold text-[#0A0A0B] hover:underline line-clamp-1"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-zinc-500">
                            Qty {item.quantity} · SKU {item.sku}
                            {item.variantName ? ` · ${item.variantName}` : ''}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-[#0A0A0B] tabular-nums shrink-0">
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

      {/* Profile Tab */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-8 max-w-lg border border-zinc-200 rounded-xl bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0A0A0B]">Account Details</h2>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">Email</label>
            <input
              type="email"
              disabled
              value={user.email || ''}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 bg-zinc-50 text-zinc-500 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="mt-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0A0A0B]">Saved Delivery Addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddAddress((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800"
            >
              <Plus className="w-4 h-4" />
              Add Address
            </button>
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="border border-zinc-200 rounded-xl bg-[#F8F8F7] p-6 space-y-4 max-w-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Label (Home / Studio)"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="Recipient Full Name"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg"
                />
              </div>
              <input
                type="text"
                required
                placeholder="House / Street Address"
                value={addrForm.line1}
                onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg"
              />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <input
                  type="text"
                  placeholder="Landmark"
                  value={addrForm.landmark}
                  onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                  className="px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  className="px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="State"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  className="px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="PIN Code"
                  value={addrForm.pinCode}
                  onChange={(e) => setAddrForm({ ...addrForm, pinCode: e.target.value.replace(/[^0-9]/g, '') })}
                  className="px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg font-mono"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg"
                >
                  Save Address
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddAddress(false)}
                  className="px-4 py-2.5 border border-zinc-300 bg-white text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(profile?.addresses || []).length === 0 ? (
              <p className="text-sm text-zinc-500">No saved addresses yet.</p>
            ) : (
              (profile?.addresses || []).map((addr) => (
                <div key={addr.id} className="border border-zinc-200 rounded-xl bg-white p-5 relative">
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="Delete address"
                    className="absolute top-4 right-4 p-1.5 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <p className="text-xs font-bold text-[#0A0A0B] mb-1">{addr.label}</p>
                  <p className="text-sm font-semibold text-[#0A0A0B]">{addr.fullName}</p>
                  <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                    {addr.line1}
                    {addr.landmark ? `, ${addr.landmark}` : ''}
                    <br />
                    {addr.city}, {addr.state} – {addr.pinCode}
                    <br />
                    {addr.country}
                  </p>
                  <p className="text-xs text-zinc-500 mt-2 font-mono">{addr.phone}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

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
