import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/format';
import { SafeImage } from '../ui/CommonUI';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    saveItemForLater,
    settings,
  } = useStore();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  const totalMrp = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const totalSavings = Math.max(0, totalMrp - cartSubtotal);
  const remainingForFreeShip = Math.max(0, settings.freeShippingThreshold - cartSubtotal);
  const freeShipProgress =
    settings.freeShippingThreshold > 0
      ? Math.min(100, Math.round((cartSubtotal / settings.freeShippingThreshold) * 100))
      : 100;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F2937]/50 backdrop-blur-[2px] flex justify-end"
      onClick={() => setCartDrawerOpen(false)}
    >
      <aside
        role="dialog"
        aria-label="Shopping cart"
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 h-16 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#1F2937]">Zeenkart Cart</h2>
            <span className="text-xs font-medium text-[#115E59] bg-[#D1FAE5] px-2 py-0.5 rounded-md tabular-nums">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping cart"
            className="p-2 text-[#64748B] hover:text-[#1F2937] hover:bg-[#F8FAFC] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {cart.length > 0 && settings.freeShippingThreshold > 0 && (
          <div className="px-5 sm:px-6 py-3 bg-[#FFFDF7] border-b border-[#E5E7EB]">
            <p className="text-xs font-medium text-[#1F2937] mb-1.5 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
              {remainingForFreeShip === 0 ? (
                <span className="text-[#115E59] font-semibold">
                  Yay! You unlocked Free Express Delivery across India.
                </span>
              ) : (
                <span>
                  Add{' '}
                  <strong className="text-[#0F766E]">
                    {formatCurrency(remainingForFreeShip, settings.currencySymbol)}
                  </strong>{' '}
                  more for Free Delivery.
                </span>
              )}
            </p>
            <div className="h-1.5 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F766E] transition-all duration-300"
                style={{ width: `${freeShipProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-3 divide-y divide-[#E5E7EB]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-[#D1FAE5] flex items-center justify-center text-[#0F766E] mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-base font-bold text-[#1F2937] mb-1">Your cart is empty</p>
              <p className="text-sm text-[#64748B] mb-6 max-w-xs">
                Discover trending fashion, home essentials, beauty, and electronics on Zeenkart.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="px-5 py-2.5 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}_${item.variantId || 'default'}`}
                className="py-4 flex gap-3.5"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-20 h-20 rounded-xl bg-[#F8FAFC] overflow-hidden shrink-0 border border-[#E5E7EB]"
                >
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    optimizeWidth={160}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="text-sm font-semibold text-[#1F2937] line-clamp-2 hover:text-[#0F766E] transition-colors"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.variantId)}
                      aria-label="Remove item"
                      className="p-1 text-[#64748B] hover:text-[#E85D4F] transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.variantName && (
                    <p className="text-xs text-[#64748B] mt-0.5 truncate">{item.variantName}</p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-[#E5E7EB] rounded-lg bg-[#F8FAFC]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#1F2937] hover:bg-[#D1FAE5]/60 rounded-l-lg transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-[#1F2937] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#1F2937] hover:bg-[#D1FAE5]/60 rounded-r-lg transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold text-[#1F2937] tabular-nums block">
                        {formatCurrency(item.salePrice * item.quantity, settings.currencySymbol)}
                      </span>
                      {item.price > item.salePrice && (
                        <span className="text-[11px] text-[#64748B] line-through tabular-nums">
                          {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => saveItemForLater(item.productId, item.variantId)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E] hover:text-[#115E59]"
                  >
                    <Bookmark className="w-3 h-3" />
                    Save for later
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="border-t border-[#E5E7EB] p-5 sm:p-6 space-y-3.5 bg-white">
            {totalSavings > 0 && (
              <div className="px-3 py-2 rounded-lg bg-[#D1FAE5]/70 text-[#115E59] text-xs font-semibold text-center tabular-nums">
                You are saving {formatCurrency(totalSavings, settings.currencySymbol)} on this order
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#64748B] font-medium">Subtotal</span>
              <span className="text-lg font-bold text-[#1F2937] tabular-nums">
                {formatCurrency(cartSubtotal, settings.currencySymbol)}
              </span>
            </div>
            <p className="text-xs text-[#64748B]">
              Coupons, free delivery benefits, and instant secure checkout apply on the next step.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="py-3 px-4 text-center text-sm font-semibold text-[#1F2937] border border-[#E5E7EB] rounded-lg hover:bg-[#F8FAFC] hover:border-[#0F766E] transition-colors"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="py-3 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#115E59] transition-colors"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
