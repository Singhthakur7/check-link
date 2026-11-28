import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { EmptyState, SafeImage } from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { formatAuthError, loginWithGoogle, updateCustomerProfile } from '../services/authService';
import { placeOrderAtomic, validateCouponCode } from '../services/storeService';
import type { Address, Coupon, PaymentMethod } from '../types';
import { formatCurrency, generateId } from '../utils/format';

export function CheckoutPage() {
  const { cart, cartSubtotal, settings } = useStore();
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const prefilledCode = (location.state as { prefilledCouponCode?: string } | null)?.prefilledCouponCode || '';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [country, setCountry] = useState('India');
  const [customerNotes, setCustomerNotes] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponInput, setCouponInput] = useState(prefilledCode);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [freeShippingCoupon, setFreeShippingCoupon] = useState(false);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [formError, setFormError] = useState('');

  useDocumentSeo({
    title: `Secure Checkout — ${settings.storeName}`,
    description: 'Complete your order with Cash on Delivery or online payment structure and instant order tracking.',
  });

  useEffect(() => {
    if (profile) {
      if (!fullName) setFullName(profile.name || '');
      if (!email) setEmail(profile.email || user?.email || '');
      if (!phone && profile.phone) setPhone(profile.phone);
      const defaultAddr = profile.addresses?.find((a) => a.isDefault) || profile.addresses?.[0];
      if (defaultAddr && !line1) {
        setLine1(defaultAddr.line1);
        setLandmark(defaultAddr.landmark || '');
        setCity(defaultAddr.city);
        setStateName(defaultAddr.state);
        setPinCode(defaultAddr.pinCode);
        setCountry(defaultAddr.country || 'India');
      }
    } else if (user) {
      if (!fullName) setFullName(user.displayName || '');
      if (!email) setEmail(user.email || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (prefilledCode && cartSubtotal > 0) {
      validateCouponCode(prefilledCode, cartSubtotal, user?.uid)
        .then((res) => {
          if (res.valid && res.coupon) {
            setAppliedCoupon(res.coupon);
            setCouponDiscount(res.discount);
            setFreeShippingCoupon(res.freeShipping);
          }
        })
        .catch(() => {});
    }
  }, [prefilledCode, cartSubtotal, user?.uid]);

  const selectSavedAddress = (addr: Address) => {
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLandmark(addr.landmark || '');
    setCity(addr.city);
    setStateName(addr.state);
    setPinCode(addr.pinCode);
    setCountry(addr.country || 'India');
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await validateCouponCode(couponInput, cartSubtotal, user?.uid);
      if (res.valid && res.coupon) {
        setAppliedCoupon(res.coupon);
        setCouponDiscount(res.discount);
        setFreeShippingCoupon(res.freeShipping);
        showToast(res.message, 'success');
      } else {
        setAppliedCoupon(null);
        setCouponDiscount(0);
        setFreeShippingCoupon(false);
        showToast(res.message, 'error');
      }
    } catch {
      showToast('Failed to check coupon code.', 'error');
    }
  };

  const qualifiesFreeShip = freeShippingCoupon || cartSubtotal >= settings.freeShippingThreshold;
  const shippingCharge = qualifiesFreeShip ? 0 : settings.standardShippingFee;
  const codExtra = paymentMethod === 'cod' ? settings.codFee || 0 : 0;
  const finalTotal = Math.max(0, cartSubtotal - couponDiscount + shippingCharge + codExtra);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await loginWithGoogle();
      showToast('Signed in! Ready to place your order.', 'success');
    } catch (err) {
      showToast(formatAuthError(err), 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user) {
      setFormError('Please sign in first so your order and live tracking link are securely linked to your account.');
      return;
    }

    if (fullName.trim().length < 2) return setFormError('Please enter your full name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setFormError('Please enter a valid email address.');
    if (!/^[0-9+\-\s]{10,16}$/.test(phone.trim())) return setFormError('Please enter a valid 10-digit mobile number.');
    if (line1.trim().length < 5) return setFormError('Please enter your complete street address.');
    if (city.trim().length < 2 || stateName.trim().length < 2) return setFormError('Please enter your city and state.');
    if (!/^[1-9][0-9]{5}$/.test(pinCode.trim())) return setFormError('Please enter a valid 6-digit Indian PIN code.');

    setPlacingOrder(true);
    try {
      const createdOrder = await placeOrderAtomic({
        userId: user.uid,
        customerName: fullName,
        customerEmail: email,
        customerPhone: phone,
        shippingAddress: {
          line1,
          landmark,
          city,
          state: stateName,
          pinCode,
          country,
        },
        items: cart,
        coupon: appliedCoupon,
        paymentMethod,
        customerNotes,
        settings,
      });

      if (saveAddress && profile) {
        const existingAddrs = profile.addresses || [];
        const duplicate = existingAddrs.some(
          (a) => a.line1.toLowerCase() === line1.trim().toLowerCase() && a.pinCode === pinCode.trim()
        );
        if (!duplicate) {
          const newAddr: Address = {
            id: generateId('addr'),
            label: existingAddrs.length === 0 ? 'Primary' : `Address ${existingAddrs.length + 1}`,
            fullName: fullName.trim(),
            phone: phone.trim(),
            line1: line1.trim(),
            landmark: landmark.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pinCode: pinCode.trim(),
            country: country.trim() || 'India',
            isDefault: existingAddrs.length === 0,
          };
          await updateCustomerProfile(user.uid, {
            name: fullName.trim(),
            phone: phone.trim(),
            addresses: [...existingAddrs, newAddr].slice(0, 10),
          }).catch(() => {});
        }
      }

      showToast(`Order ${createdOrder.orderNumber} placed successfully!`, 'success');
      navigate(`/order-confirmation/${createdOrder.id}`, { state: { order: createdOrder } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save your order. Please retry.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <EmptyState
          title="No items in your checkout"
          description="Add products to your shopping bag before proceeding to checkout."
          action={
            <Link
              to="/shop"
              className="inline-block px-6 py-3 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg"
            >
              Browse Products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
            Secure Checkout
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Verified real-time inventory check &amp; instant order confirmation
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-zinc-600">
          <Lock className="w-4 h-4 text-emerald-700" />
          Encrypted Firebase Checkout
        </div>
      </div>

      {/* Sign-in Prompt Banner if Guest */}
      {!user && (
        <div className="mb-8 p-5 rounded-xl border border-zinc-300 bg-[#F8F8F7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#0A0A0B]">Sign in required to place your order</p>
            <p className="text-xs text-zinc-600 mt-1">
              Sign in with Google or Email so your order, invoice, and live tracking stay linked to your account.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="px-4 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800"
            >
              {signingIn ? 'Signing in...' : 'Continue with Google'}
            </button>
            <Link
              to="/login?redirect=/checkout"
              className="px-4 py-2.5 border border-zinc-300 bg-white text-[#0A0A0B] text-xs font-semibold rounded-lg hover:bg-zinc-50"
            >
              Email Sign In
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Checkout Form */}
        <div className="lg:col-span-7 space-y-6">
          {formError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Saved Addresses Quick Pick */}
          {profile?.addresses && profile.addresses.length > 0 && (
            <div className="p-5 rounded-xl border border-zinc-200 bg-white space-y-3">
              <p className="text-sm font-bold text-[#0A0A0B] flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Saved Addresses
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profile.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => selectSavedAddress(addr)}
                    className="text-left p-3.5 rounded-lg border border-zinc-200 hover:border-[#0A0A0B] transition-colors"
                  >
                    <p className="text-xs font-bold text-[#0A0A0B]">{addr.label}</p>
                    <p className="text-xs text-zinc-600 mt-1 line-clamp-2">
                      {addr.line1}, {addr.city}, {addr.state} – {addr.pinCode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contact & Shipping Fields */}
          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-4">
            <h2 className="text-base font-bold text-[#0A0A0B]">Contact &amp; Delivery Address</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                House / Flat / Street Address *
              </label>
              <input
                type="text"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="Flat 402, Sector 18, Main Market Road"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Apartment / Landmark (Optional)
              </label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Near Metro Pillar 42"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="New Delhi"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">State *</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Delhi"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">PIN Code *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="110005"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg font-mono focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Country *</label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Delivery Notes (Optional)
                </label>
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Call before delivery"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>
            </div>

            {user && (
              <label className="flex items-center gap-2 text-xs text-zinc-600 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="w-4 h-4 accent-[#0A0A0B]"
                />
                Save this delivery address to my account for faster checkout
              </label>
            )}
          </div>

          {/* Payment Method Selection */}
          <div className="p-6 rounded-xl border border-zinc-200 bg-white space-y-4">
            <h2 className="text-base font-bold text-[#0A0A0B]">Payment Method</h2>

            <div className="space-y-3">
              {settings.codEnabled !== false && (
                <label
                  className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#0A0A0B] bg-zinc-50 ring-1 ring-[#0A0A0B]'
                      : 'border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#0A0A0B]"
                  />
                  <Banknote className="w-5 h-5 text-[#0A0A0B] shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-[#0A0A0B]">
                      Cash on Delivery (COD)
                      {settings.codFee ? ` (+${formatCurrency(settings.codFee, settings.currencySymbol)})` : ' · No Extra Fee'}
                    </p>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Pay by cash or UPI directly to the courier partner upon doorstep delivery.
                    </p>
                  </div>
                </label>
              )}

              <label
                className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'online_pending'
                    ? 'border-[#0A0A0B] bg-zinc-50 ring-1 ring-[#0A0A0B]'
                    : 'border-zinc-200 hover:border-zinc-400'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'online_pending'}
                  onChange={() => setPaymentMethod('online_pending')}
                  className="mt-1 accent-[#0A0A0B]"
                />
                <CreditCard className="w-5 h-5 text-[#0A0A0B] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-[#0A0A0B]">
                    Online Payment (UPI / Cards — Payment Link Verification)
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Integration-ready gateway mode: places your order with Payment Status set to{' '}
                    <strong>Pending Verification</strong> until confirmed via Razorpay/Stripe gateway or admin verification.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right Sticky Order Summary */}
        <aside className="lg:col-span-5 border border-zinc-200 rounded-xl bg-[#F8F8F7] p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-base font-bold text-[#0A0A0B]">
            Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          <div className="divide-y divide-zinc-200 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={`${item.productId}_${item.variantId || 'default'}`}
                className="py-3 flex items-center gap-3"
              >
                <SafeImage
                  src={item.image}
                  alt={item.name}
                  optimizeWidth={120}
                  className="w-14 h-14 rounded-lg object-cover bg-white border border-zinc-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#0A0A0B] line-clamp-2">{item.name}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Qty {item.quantity} {item.variantName ? `· ${item.variantName}` : ''}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#0A0A0B] tabular-nums shrink-0">
                  {formatCurrency(item.salePrice * item.quantity, settings.currencySymbol)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Input */}
          <div className="pt-3 border-t border-zinc-200 space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Coupon code (KRONA10)"
                className="flex-1 px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg font-mono uppercase focus:outline-none focus:border-[#0A0A0B]"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold border border-[#0A0A0B] text-[#0A0A0B] rounded-lg hover:bg-zinc-100"
              >
                <Tag className="w-3.5 h-3.5" />
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <p className="text-xs text-emerald-700 font-medium">
                Applied {appliedCoupon.code} (−{formatCurrency(couponDiscount, settings.currencySymbol)})
              </p>
            )}
          </div>

          {/* Totals Breakdown */}
          <div className="pt-4 border-t border-zinc-200 space-y-2 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span className="font-medium text-[#0A0A0B] tabular-nums">
                {formatCurrency(cartSubtotal, settings.currencySymbol)}
              </span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-medium tabular-nums">
                  −{formatCurrency(couponDiscount, settings.currencySymbol)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Shipping</span>
              <span className="font-medium text-[#0A0A0B] tabular-nums">
                {shippingCharge + codExtra === 0
                  ? 'Free'
                  : formatCurrency(shippingCharge + codExtra, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-zinc-200 text-lg font-bold text-[#0A0A0B]">
              <span>Final Total</span>
              <span className="tabular-nums">
                {formatCurrency(finalTotal, settings.currencySymbol)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placingOrder || !user}
            className="w-full py-3.5 px-5 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            {placingOrder
              ? 'Verifying Stock & Creating Order...'
              : paymentMethod === 'cod'
              ? `Confirm COD Order (${formatCurrency(finalTotal, settings.currencySymbol)})`
              : `Create Order — Awaiting Payment (${formatCurrency(finalTotal, settings.currencySymbol)})`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            Atomic stock reservation &amp; GST invoice guaranteed
          </p>
        </aside>
      </form>
    </div>
  );
}
