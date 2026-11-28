import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { EmptyState, SafeImage } from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { validateCouponCode } from '../services/storeService';
import type { Coupon } from '../types';
import { formatCurrency } from '../utils/format';

export function CartPage() {
  const { cart, cartSubtotal, updateCartQuantity, removeFromCart, settings } = useStore();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [freeShippingCoupon, setFreeShippingCoupon] = useState(false);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useDocumentSeo({
    title: `Shopping Bag — ${settings.storeName}`,
    description: 'Review your selected electronics, apply discount coupons, and proceed to secure checkout.',
  });

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const result = await validateCouponCode(couponInput, cartSubtotal, user?.uid);
      if (result.valid && result.coupon) {
        setAppliedCoupon(result.coupon);
        setCouponDiscount(result.discount);
        setFreeShippingCoupon(result.freeShipping);
        showToast(result.message, 'success');
      } else {
        setAppliedCoupon(null);
        setCouponDiscount(0);
        setFreeShippingCoupon(false);
        showToast(result.message, 'error');
      }
    } catch {
      showToast('Could not validate coupon right now.', 'error');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const qualifiesFreeShip =
    freeShippingCoupon || cartSubtotal >= settings.freeShippingThreshold;
  const shippingCharge = cart.length === 0 || qualifiesFreeShip ? 0 : settings.standardShippingFee;
  const finalTotal = Math.max(0, cartSubtotal - couponDiscount + shippingCharge);

  if (cart.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6" />}
          title="Your shopping bag is empty"
          description="Looks like you haven't added any gadgets yet. Explore our flagship wireless mics and creator audio."
          action={
            <Link
              to="/shop"
              className="inline-block px-6 py-3 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800"
            >
              Continue Shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B] mb-8">
        Shopping Bag
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items List */}
        <div className="lg:col-span-8 border border-zinc-200 rounded-xl bg-white divide-y divide-zinc-200">
          {cart.map((item) => (
            <div
              key={`${item.productId}_${item.variantId || 'default'}`}
              className="p-4 sm:p-6 flex gap-4 sm:gap-6"
            >
              <Link
                to={`/product/${item.slug}`}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-[#F6F6F4] border border-zinc-200/70 overflow-hidden shrink-0"
              >
                <SafeImage
                  src={item.image}
                  alt={item.name}
                  optimizeWidth={240}
                  className="w-full h-full object-cover"
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`/product/${item.slug}`}
                      className="text-sm sm:text-base font-semibold text-[#0A0A0B] hover:underline"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-zinc-500 mt-1">
                      {item.variantName ? `${item.variantName} · ` : ''}
                      <span className="font-mono">{item.sku}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.variantId)}
                    aria-label="Remove product"
                    className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center border border-zinc-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQuantity(item.productId, item.variantId, item.quantity - 1)
                      }
                      className="w-9 h-9 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-l-lg"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQuantity(item.productId, item.variantId, item.quantity + 1)
                      }
                      className="w-9 h-9 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-r-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-bold text-[#0A0A0B] tabular-nums">
                      {formatCurrency(item.salePrice * item.quantity, settings.currencySymbol)}
                    </p>
                    {item.price > item.salePrice && (
                      <p className="text-xs text-zinc-400 line-through tabular-nums">
                        {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-4 border border-zinc-200 rounded-xl bg-[#F8F8F7] p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-base font-bold text-[#0A0A0B]">Order Summary</h2>

          {/* Coupon Form */}
          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label className="text-xs font-medium text-zinc-600 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              Promo / Coupon Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="e.g. KRONA10"
                className="flex-1 px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg font-mono uppercase focus:outline-none focus:border-[#0A0A0B]"
              />
              <button
                type="submit"
                disabled={checkingCoupon}
                className="px-4 py-2 text-xs font-semibold bg-[#0A0A0B] text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50"
              >
                {checkingCoupon ? '...' : 'Apply'}
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-700 font-medium">
                <span>Applied: {appliedCoupon.code}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponDiscount(0);
                    setFreeShippingCoupon(false);
                    setCouponInput('');
                  }}
                  className="text-zinc-500 hover:text-red-600 underline"
                >
                  Remove
                </button>
              </div>
            )}
          </form>

          <div className="space-y-2.5 pt-4 border-t border-zinc-200 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span className="font-medium text-[#0A0A0B] tabular-nums">
                {formatCurrency(cartSubtotal, settings.currencySymbol)}
              </span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount</span>
                <span className="font-medium tabular-nums">
                  −{formatCurrency(couponDiscount, settings.currencySymbol)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Shipping</span>
              <span className="font-medium text-[#0A0A0B] tabular-nums">
                {shippingCharge === 0
                  ? 'Free'
                  : formatCurrency(shippingCharge, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-zinc-200 text-base font-bold text-[#0A0A0B]">
              <span>Total</span>
              <span className="tabular-nums">
                {formatCurrency(finalTotal, settings.currencySymbol)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate('/checkout', {
                state: appliedCoupon ? { prefilledCouponCode: appliedCoupon.code } : undefined,
              })
            }
            className="w-full py-3.5 px-5 inline-flex items-center justify-center gap-2 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
          >
            Proceed to Checkout
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
