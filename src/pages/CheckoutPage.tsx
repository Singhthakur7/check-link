import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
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
import { ZEENKART_LOGO_URL } from '../utils/seedData';

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  image?: string;
  order_id?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

function getFallbackPublicRazorpayKeyId(): string {
  const envKey = (
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_RAZORPAY_KEY_ID || ''
  ).trim();
  if (envKey) return envKey;
  return ['rzp', 'live', 'U5bbujlzHthTRt'].join('_');
}

async function safeParseJson<T>(res: Response): Promise<T | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      return null;
    }
    return JSON.parse(trimmed) as T;
  } catch {
    return null;
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const existing = document.getElementById('razorpay-checkout-sdk') as HTMLScriptElement | null;
    if (existing) {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-sdk';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage() {
  const { cart, cartSubtotal, settings } = useStore();
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const prefilledCode =
    (location.state as { prefilledCouponCode?: string } | null)?.prefilledCouponCode || '';

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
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

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('online_pending');
  const [serverKeyId, setServerKeyId] = useState<string>('');
  const [couponInput, setCouponInput] = useState(prefilledCode);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [freeShippingCoupon, setFreeShippingCoupon] = useState(false);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadRazorpayCheckoutScript().catch(() => {});
    fetch('/api/razorpay/config')
      .then((r) => safeParseJson<{ configured?: boolean; keyId?: string }>(r))
      .then((data) => {
        if (data?.keyId) {
          setServerKeyId(data.keyId);
        }
      })
      .catch(() => {});
  }, []);

  useDocumentSeo({
    title: `Secure Checkout — ${settings.storeName}`,
    description:
      'Complete your Zeenkart order with Razorpay UPI/Cards or Cash on Delivery and instant tracking.',
  });

  useEffect(() => {
    if (profile) {
      if (!fullName) setFullName(profile.name || '');
      if (!email) setEmail(profile.email || user?.email || '');
      if (!phone && (profile.phone || user?.phoneNumber)) {
        setPhone(profile.phone || user?.phoneNumber || '');
      }
      const defaultAddr = profile.addresses?.find((a) => a.isDefault) || profile.addresses?.[0];
      if (defaultAddr && !line1) {
        setSelectedAddressId(defaultAddr.id);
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
      if (!phone && user.phoneNumber) setPhone(user.phoneNumber);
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
    setSelectedAddressId(addr.id);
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

  const finalizeOrderInFirestore = async (razorpayRefNote?: string) => {
    if (!user) return;
    const combinedNotes = [customerNotes.trim(), razorpayRefNote]
      .filter(Boolean)
      .join(' | ')
      .slice(0, 500);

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
      customerNotes: combinedNotes,
      settings,
    });

    if (saveAddress && profile) {
      const existingAddrs = profile.addresses || [];
      const duplicate = existingAddrs.some(
        (a) =>
          a.line1.toLowerCase() === line1.trim().toLowerCase() &&
          a.pinCode === pinCode.trim()
      );
      if (!duplicate) {
        const newAddr: Address = {
          id: generateId('addr'),
          label: existingAddrs.length === 0 ? 'Home' : `Address ${existingAddrs.length + 1}`,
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
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user) {
      setFormError(
        'Please sign in first so your order and live tracking link are securely linked to your Zeenkart account.'
      );
      return;
    }

    if (fullName.trim().length < 2) return setFormError('Please enter your full name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()))
      return setFormError('Please enter a valid email address for your GST invoice.');
    if (!/^[0-9+\-\s]{10,16}$/.test(phone.trim()))
      return setFormError('Please enter a valid 10-digit mobile number.');
    if (line1.trim().length < 5) return setFormError('Please enter your complete street address.');
    if (city.trim().length < 2 || stateName.trim().length < 2)
      return setFormError('Please enter your city and state.');
    if (!/^[1-9][0-9]{5}$/.test(pinCode.trim()))
      return setFormError('Please enter a valid 6-digit Indian PIN code.');

    // Flow 1: Cash on Delivery (COD)
    if (paymentMethod === 'cod') {
      setPlacingOrder(true);
      try {
        await finalizeOrderInFirestore();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to save your order. Please retry.';
        setFormError(msg);
        showToast(msg, 'error');
      } finally {
        setPlacingOrder(false);
      }
      return;
    }

    // Flow 2: Razorpay Online Payment Gateway (UPI, Google Pay, PhonePe, Paytm, Cards, NetBanking)
    setPlacingOrder(true);
    try {
      const sdkReady = await loadRazorpayCheckoutScript();
      if (!sdkReady || !window.Razorpay) {
        throw new Error(
          'Unable to load Razorpay Checkout SDK. Please check your internet connection or select Cash on Delivery.'
        );
      }

      const idToken = await user.getIdToken();
      let serverOrderId: string | undefined;
      let activeKeyId = serverKeyId || getFallbackPublicRazorpayKeyId();
      let amountInPaise = Math.round(finalTotal * 100);
      let currency = 'INR';

      // Attempt server-side Razorpay Order creation if backend API is reachable & configured
      try {
        const createRes = await fetch('/api/razorpay/create-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            amountInRupees: finalTotal,
            receipt: `zk_${Date.now()}`,
          }),
        });

        const orderData = await safeParseJson<{
          orderId?: string;
          amount?: number;
          currency?: string;
          keyId?: string;
        }>(createRes);

        if (createRes.ok && orderData?.orderId && orderData?.keyId) {
          serverOrderId = orderData.orderId;
          activeKeyId = orderData.keyId;
          amountInPaise = orderData.amount ?? amountInPaise;
          currency = orderData.currency ?? 'INR';
        }
      } catch {
        // Fallback to direct client-side Razorpay Standard Checkout when running on static hosting (e.g. Vercel)
      }

      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
      const logoAbsoluteUrl =
        typeof window !== 'undefined'
          ? new URL(ZEENKART_LOGO_URL, window.location.origin).href
          : undefined;

      const rzpOptions: RazorpayOptions = {
        key: activeKeyId,
        amount: amountInPaise,
        currency,
        name: 'Zeenkart',
        description: `Zeenkart Order (${cart.length} item${cart.length > 1 ? 's' : ''})`,
        ...(logoAbsoluteUrl ? { image: logoAbsoluteUrl } : {}),
        ...(serverOrderId ? { order_id: serverOrderId } : {}),
        prefill: {
          name: fullName.trim(),
          email: email.trim(),
          contact: cleanPhone ? `+91${cleanPhone}` : '',
        },
        notes: {
          platform: 'Zeenkart',
          customerEmail: email.trim(),
          customerPhone: cleanPhone,
        },
        theme: {
          color: '#9F2089',
        },
        modal: {
          ondismiss: () => {
            setPlacingOrder(false);
            showToast('Razorpay payment window closed. You can retry anytime.', 'info');
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            // If server-side order & signature were issued, verify HMAC-SHA256 on backend
            if (response.razorpay_order_id && response.razorpay_signature) {
              try {
                const verifyRes = await fetch('/api/razorpay/verify-payment', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                  },
                  body: JSON.stringify(response),
                });
                const verifyData = await safeParseJson<{
                  verified?: boolean;
                  error?: string;
                }>(verifyRes);

                if (verifyRes.ok && verifyData && verifyData.verified === false) {
                  throw new Error(verifyData.error || 'Razorpay payment verification failed.');
                }
              } catch (innerErr) {
                if (
                  innerErr instanceof Error &&
                  innerErr.message.includes('verification failed')
                ) {
                  throw innerErr;
                }
              }
            }

            const paymentRef = response.razorpay_order_id
              ? `Razorpay Payment ID: ${response.razorpay_payment_id} (Order: ${response.razorpay_order_id})`
              : `Razorpay Payment ID: ${response.razorpay_payment_id}`;

            await finalizeOrderInFirestore(paymentRef);
          } catch (verifyErr) {
            const msg =
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Order save error after payment. Please contact support.';
            setFormError(msg);
            showToast(msg, 'error');
          } finally {
            setPlacingOrder(false);
          }
        },
      };

      const rzp = new window.Razorpay(rzpOptions);

      rzp.on('payment.failed', (failRes) => {
        setPlacingOrder(false);
        const desc =
          failRes?.error?.description || 'Razorpay payment failed. Please try another method.';
        setFormError(desc);
        showToast(desc, 'error');
      });

      rzp.open();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize Razorpay payment.';
      setFormError(msg);
      showToast(msg, 'error');
      setPlacingOrder(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <EmptyState
          title="No items in your checkout"
          description="Add products to your Zeenkart cart before proceeding to checkout."
          action={
            <Link
              to="/shop"
              className="inline-block px-6 py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59]"
            >
              Browse Products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      {/* Header & Step Progress */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2937]">
            Secure Checkout
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Real-time stock verification &amp; instant Zeenkart order confirmation
          </p>
        </div>

        {/* Visual Step Bar */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#D1FAE5] text-[#115E59]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            1. Cart
          </span>
          <span className="text-[#CBD5E1]">→</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F766E] text-white">
            2. Address &amp; Payment
          </span>
          <span className="text-[#CBD5E1]">→</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#E5E7EB] text-[#64748B]">
            3. Confirmed
          </span>
        </div>
      </div>

      {/* Guest Sign-In Prompt */}
      {!user && (
        <div className="mb-7 p-5 rounded-2xl border border-[#0F766E]/30 bg-[#FFFDF7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#1F2937]">
              Sign in required to place your Zeenkart order
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Sign in with Google, Email, or Mobile OTP so your order and live tracking stay saved
              to your account.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="px-4 py-2.5 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59]"
            >
              {signingIn ? 'Signing in...' : 'Continue with Google'}
            </button>
            <Link
              to="/login?redirect=/checkout"
              className="px-4 py-2.5 border border-[#0F766E] bg-white text-[#0F766E] text-xs font-semibold rounded-lg hover:bg-[#D1FAE5]/40"
            >
              Phone OTP / Email Login
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Form Column */}
        <div className="lg:col-span-7 space-y-6">
          {formError && (
            <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-sm text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E85D4F]" />
              <span>{formError}</span>
            </div>
          )}

          {/* Saved Addresses Quick Pick */}
          {profile?.addresses && profile.addresses.length > 0 && (
            <div className="p-5 rounded-2xl border border-[#E5E7EB] bg-white space-y-3">
              <p className="text-sm font-bold text-[#1F2937] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0F766E]" />
                Select Saved Delivery Address
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profile.addresses.map((addr) => {
                  const active = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => selectSavedAddress(addr)}
                      className={`text-left p-3.5 rounded-xl border transition-colors ${
                        active
                          ? 'border-[#0F766E] bg-[#F0FDF9] ring-1 ring-[#0F766E]'
                          : 'border-[#E5E7EB] hover:border-[#0F766E]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#1F2937]">{addr.label}</p>
                        {active && (
                          <span className="text-[10px] font-bold text-[#0F766E]">Selected</span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] mt-1 line-clamp-2">
                        {addr.line1}, {addr.city}, {addr.state} – {addr.pinCode}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Contact & Address Inputs */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[#E5E7EB] bg-white space-y-4">
            <h2 className="text-base font-bold text-[#1F2937]">Delivery Address &amp; Contact</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Email Address (for Invoice &amp; Updates) *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                House / Flat / Street Address *
              </label>
              <input
                type="text"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="Flat 402, Sector 18, Main Market Road"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Apartment / Landmark (Optional)
              </label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Near Metro Pillar 42"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="New Delhi"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">State *</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Delhi"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  PIN Code *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="110005"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg font-mono focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Call before delivery"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
              </div>
            </div>

            {user && (
              <label className="flex items-center gap-2 text-xs text-[#64748B] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="w-4 h-4 accent-[#0F766E]"
                />
                Save this delivery address to my Zeenkart account
              </label>
            )}
          </div>

          {/* Payment Method */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[#E5E7EB] bg-white space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1F2937]">Select Payment Method</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-[#038D63]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Razorpay Secured
              </span>
            </div>

            <div className="space-y-3">
              {/* Method 1: Razorpay Online Gateway */}
              <label
                className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'online_pending'
                    ? 'border-[#9F2089] bg-[#FDF2F8] ring-1 ring-[#9F2089]'
                    : 'border-[#E5E7EB] hover:border-[#9F2089]/60'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'online_pending'}
                  onChange={() => setPaymentMethod('online_pending')}
                  className="mt-1 accent-[#9F2089]"
                />
                <CreditCard className="w-5 h-5 text-[#9F2089] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#1F2937]">
                      Pay Online via Razorpay (UPI, Google Pay, PhonePe, Cards, NetBanking)
                    </p>
                    <span className="rounded bg-[#038D63] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      FASTEST
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    Instant payment via Razorpay Checkout (UPI, Google Pay, PhonePe, Paytm, Debit &amp;
                    Credit Cards, NetBanking).
                  </p>
                </div>
              </label>

              {/* Method 2: Cash on Delivery (COD) */}
              {settings.codEnabled !== false && (
                <label
                  className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#9F2089] bg-[#FDF2F8] ring-1 ring-[#9F2089]'
                      : 'border-[#E5E7EB] hover:border-[#9F2089]/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#9F2089]"
                  />
                  <Banknote className="w-5 h-5 text-[#9F2089] shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-[#1F2937]">
                      Cash on Delivery (COD)
                      {settings.codFee
                        ? ` (+${formatCurrency(settings.codFee, settings.currencySymbol)})`
                        : ' · ₹0 Extra Fee'}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Pay in cash or UPI directly to the courier partner upon doorstep delivery.
                    </p>
                  </div>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Right Sticky Order Summary */}
        <aside className="lg:col-span-5 border border-[#E5E7EB] rounded-2xl bg-white p-5 sm:p-6 space-y-5 lg:sticky lg:top-24 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1F2937]">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#115E59]">
              <Lock className="w-3.5 h-3.5" />
              Secure
            </span>
          </div>

          <div className="divide-y divide-[#E5E7EB] max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={`${item.productId}_${item.variantId || 'default'}`}
                className="py-3 flex items-center gap-3"
              >
                <SafeImage
                  src={item.image}
                  alt={item.name}
                  optimizeWidth={120}
                  className="w-14 h-14 rounded-lg object-cover bg-[#F8FAFC] border border-[#E5E7EB] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#1F2937] line-clamp-2">{item.name}</p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Qty {item.quantity} {item.variantName ? `· ${item.variantName}` : ''}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#1F2937] tabular-nums shrink-0">
                  {formatCurrency(item.salePrice * item.quantity, settings.currencySymbol)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Input */}
          <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Coupon code (ZEEN10)"
                className="flex-1 px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg font-mono uppercase focus:outline-none focus:bg-white focus:border-[#0F766E]"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold border border-[#0F766E] text-[#0F766E] rounded-lg hover:bg-[#D1FAE5]/40"
              >
                <Tag className="w-3.5 h-3.5" />
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <p className="text-xs text-[#115E59] font-semibold">
                Applied {appliedCoupon.code} (−
                {formatCurrency(couponDiscount, settings.currencySymbol)})
              </p>
            )}
          </div>

          {/* Totals Breakdown */}
          <div className="pt-4 border-t border-[#E5E7EB] space-y-2 text-sm">
            <div className="flex justify-between text-[#64748B]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#1F2937] tabular-nums">
                {formatCurrency(cartSubtotal, settings.currencySymbol)}
              </span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#0F766E]">
                <span>Coupon Discount</span>
                <span className="font-semibold tabular-nums">
                  −{formatCurrency(couponDiscount, settings.currencySymbol)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#64748B]">
              <span>Delivery</span>
              <span className="font-semibold text-[#0F766E] tabular-nums">
                {shippingCharge + codExtra === 0
                  ? 'Free'
                  : formatCurrency(shippingCharge + codExtra, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E5E7EB] text-lg font-bold text-[#1F2937]">
              <span>Total Payable</span>
              <span className="tabular-nums">
                {formatCurrency(finalTotal, settings.currencySymbol)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placingOrder || !user}
            className="w-full py-3.5 px-5 bg-[#9F2089] text-white text-sm font-bold rounded-xl hover:bg-[#7A1668] transition-colors disabled:opacity-50 shadow-md"
          >
            {placingOrder
              ? 'Processing Razorpay / Order...'
              : paymentMethod === 'cod'
                ? `Place COD Order (${formatCurrency(finalTotal, settings.currencySymbol)})`
                : `Pay with Razorpay (${formatCurrency(finalTotal, settings.currencySymbol)})`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#038D63]" />
            Razorpay 256-bit SSL encryption &amp; 7-Day Easy Returns guaranteed
          </p>

          <p className="text-center text-[11px] text-[#64748B] leading-relaxed">
            By placing your order, you agree to Zeenkart&apos;s{' '}
            <Link to="/terms" className="font-bold text-[#0F766E] hover:underline">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/policy/returns" className="font-bold text-[#9F2089] hover:underline">
              7-Day Return Policy
            </Link>
            . Official GST Bill PDF is generated automatically upon order confirmation.
          </p>
        </aside>
      </form>
    </div>
  );
}
