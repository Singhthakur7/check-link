import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { EmptyState, SafeImage } from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { validateCouponCode } from '../services/storeService';
import type { Coupon } from '../types';
import { formatCurrency } from '../utils/format';

const QUICK_COUPONS = [
  { code: 'ZEEN10', label: '10% off above ₹999' },
  { code: 'WELCOME150', label: '₹150 off above ₹1,499' },
  { code: 'FREESHIP', label: 'Free Delivery' },
];

export function CartPage() {
  const {
    cart,
    savedForLater,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    saveItemForLater,
    moveSavedToCart,
    removeSavedForLater,
    settings,
  } = useStore();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [freeShippingCoupon, setFreeShippingCoupon] = useState(false);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useDocumentSeo({
    title: `Shopping Cart — ${settings.storeName}`,
    description: 'Review your cart items, save for later, apply Zeenkart coupons, and proceed to secure checkout.',
  });

  const applyCode = async (codeToCheck: string) => {
    const clean = codeToCheck.trim().toUpperCase();
    if (!clean) return;
    setCouponInput(clean);
    setCheckingCoupon(true);
    try {
      const result = await validateCouponCode(clean, cartSubtotal, user?.uid);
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

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyCode(couponInput);
  };

  const totalMrp = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const mrpDiscount = Math.max(0, totalMrp - cartSubtotal);
  const qualifiesFreeShip =
    freeShippingCoupon || cartSubtotal >= settings.freeShippingThreshold;
  const shippingCharge = cart.length === 0 || qualifiesFreeShip ? 0 : settings.standardShippingFee;
  const finalTotal = Math.max(0, cartSubtotal - couponDiscount + shippingCharge);
  const remainingForFreeShip = Math.max(0, settings.freeShippingThreshold - cartSubtotal);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2937]">
            Shopping Cart
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            {cart.length > 0
              ? `${cart.reduce((s, i) => s + i.quantity, 0)} items ready for checkout`
              : 'Your cart is currently empty'}
          </p>
        </div>
        <Link
          to="/shop"
          className="text-xs sm:text-sm font-semibold text-[#0F766E] hover:text-[#115E59]"
        >
          ← Continue Shopping
        </Link>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 sm:p-12">
          <EmptyState
            icon={<ShoppingBag className="w-6 h-6" />}
            title="Your Zeenkart cart is empty"
            description="Explore trending ethnic wear, home decor, beauty essentials, and smart electronics."
            action={
              <Link
                to="/shop"
                className="inline-block px-6 py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59]"
              >
                Explore Products
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Cart Items List */}
          <div className="lg:col-span-8 space-y-4">
            {/* Free Delivery Banner */}
            {settings.freeShippingThreshold > 0 && (
              <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#E5E7EB] flex items-center gap-3 text-xs sm:text-sm">
                <Truck className="w-5 h-5 text-[#0F766E] shrink-0" />
                {remainingForFreeShip === 0 ? (
                  <p className="text-[#115E59] font-semibold">
                    Congratulations! Your order qualifies for Free Express Delivery across India.
                  </p>
                ) : (
                  <p className="text-[#1F2937]">
                    Add{' '}
                    <strong className="text-[#0F766E]">
                      {formatCurrency(remainingForFreeShip, settings.currencySymbol)}
                    </strong>{' '}
                    more to unlock <strong>Free Delivery</strong>.
                  </p>
                )}
              </div>
            )}

            <div className="border border-[#E5E7EB] rounded-2xl bg-white divide-y divide-[#E5E7EB]">
              {cart.map((item) => (
                <div
                  key={`${item.productId}_${item.variantId || 'default'}`}
                  className="p-4 sm:p-5 flex gap-4 sm:gap-5"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="w-22 h-22 sm:w-28 sm:h-28 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] overflow-hidden shrink-0"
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
                          className="text-sm sm:text-base font-semibold text-[#1F2937] hover:text-[#0F766E] line-clamp-2"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-[#64748B] mt-1">
                          {item.variantName ? `${item.variantName} · ` : ''}
                          <span className="font-mono">{item.sku}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantId)}
                        aria-label="Remove product"
                        className="p-1.5 text-[#64748B] hover:text-[#E85D4F] transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-auto pt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center border border-[#E5E7EB] rounded-lg bg-[#F8FAFC]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.variantId, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center text-[#1F2937] hover:bg-[#D1FAE5]/60 rounded-l-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-9 text-center text-sm font-bold text-[#1F2937] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.variantId, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center text-[#1F2937] hover:bg-[#D1FAE5]/60 rounded-r-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => saveItemForLater(item.productId, item.variantId)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#115E59]"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          Save for Later
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-bold text-[#1F2937] tabular-nums">
                          {formatCurrency(item.salePrice * item.quantity, settings.currencySymbol)}
                        </p>
                        {item.price > item.salePrice && (
                          <p className="text-xs text-[#64748B] line-through tabular-nums">
                            {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Order Summary Sidebar */}
          <aside className="lg:col-span-4 border border-[#E5E7EB] rounded-2xl bg-white p-5 sm:p-6 space-y-5 lg:sticky lg:top-24 shadow-xs">
            <h2 className="text-base font-bold text-[#1F2937]">Price Details</h2>

            {/* Coupon Form */}
            <form onSubmit={handleApplyCoupon} className="space-y-2.5">
              <label className="text-xs font-semibold text-[#1F2937] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#0F766E]" />
                Apply Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (ZEEN10)"
                  className="flex-1 px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg font-mono uppercase focus:outline-none focus:bg-white focus:border-[#0F766E]"
                />
                <button
                  type="submit"
                  disabled={checkingCoupon}
                  className="px-4 py-2 text-xs font-semibold bg-[#0F766E] text-white rounded-lg hover:bg-[#115E59] disabled:opacity-50"
                >
                  {checkingCoupon ? '...' : 'Apply'}
                </button>
              </div>

              {/* Quick Tap Coupons */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_COUPONS.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => applyCode(c.code)}
                    className="px-2 py-1 text-[11px] font-mono font-semibold text-[#115E59] bg-[#D1FAE5]/60 border border-[#D1FAE5] rounded hover:border-[#0F766E]"
                    title={c.label}
                  >
                    {c.code}
                  </button>
                ))}
              </div>

              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-[#115E59] bg-[#D1FAE5]/60 px-3 py-2 rounded-lg font-semibold">
                  <span>Applied: {appliedCoupon.code}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponDiscount(0);
                      setFreeShippingCoupon(false);
                      setCouponInput('');
                    }}
                    className="text-[#E85D4F] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-2.5 pt-4 border-t border-[#E5E7EB] text-sm">
              <div className="flex justify-between text-[#64748B]">
                <span>Total MRP</span>
                <span className="tabular-nums">
                  {formatCurrency(totalMrp, settings.currencySymbol)}
                </span>
              </div>
              {mrpDiscount > 0 && (
                <div className="flex justify-between text-[#0F766E]">
                  <span>Discount on MRP</span>
                  <span className="font-semibold tabular-nums">
                    −{formatCurrency(mrpDiscount, settings.currencySymbol)}
                  </span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#0F766E]">
                  <span>Coupon Discount</span>
                  <span className="font-semibold tabular-nums">
                    −{formatCurrency(couponDiscount, settings.currencySymbol)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#64748B]">
                <span>Delivery Charges</span>
                <span className="font-semibold text-[#0F766E] tabular-nums">
                  {shippingCharge === 0
                    ? 'Free'
                    : formatCurrency(shippingCharge, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E5E7EB] text-base font-bold text-[#1F2937]">
                <span>Order Total</span>
                <span className="tabular-nums">
                  {formatCurrency(finalTotal, settings.currencySymbol)}
                </span>
              </div>
            </div>

            {mrpDiscount + couponDiscount > 0 && (
              <div className="p-3 rounded-lg bg-[#D1FAE5]/70 text-[#115E59] text-xs font-semibold text-center tabular-nums">
                Total Savings on this order:{' '}
                {formatCurrency(mrpDiscount + couponDiscount, settings.currencySymbol)}
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                navigate('/checkout', {
                  state: appliedCoupon ? { prefilledCouponCode: appliedCoupon.code } : undefined,
                })
              }
              className="w-full py-3.5 px-5 inline-flex items-center justify-center gap-2 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </aside>
        </div>
      )}

      {/* Saved for Later Section */}
      {savedForLater.length > 0 && (
        <section className="mt-10 pt-8 border-t border-[#E5E7EB]">
          <h2 className="text-lg sm:text-xl font-bold text-[#1F2937] mb-4">
            Saved for Later ({savedForLater.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedForLater.map((item) => (
              <div
                key={`saved_${item.productId}_${item.variantId || 'default'}`}
                className="p-4 rounded-xl bg-white border border-[#E5E7EB] flex gap-3.5"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="w-20 h-20 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] overflow-hidden shrink-0"
                >
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    optimizeWidth={160}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col">
                  <Link
                    to={`/product/${item.slug}`}
                    className="text-sm font-semibold text-[#1F2937] hover:text-[#0F766E] line-clamp-2"
                  >
                    {item.name}
                  </Link>
                  <p className="text-sm font-bold text-[#1F2937] mt-1 tabular-nums">
                    {formatCurrency(item.salePrice, settings.currencySymbol)}
                  </p>
                  <div className="mt-auto pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => moveSavedToCart(item.productId, item.variantId)}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#0F766E] text-white rounded-md hover:bg-[#115E59]"
                    >
                      Move to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSavedForLater(item.productId, item.variantId)}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#E85D4F]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
