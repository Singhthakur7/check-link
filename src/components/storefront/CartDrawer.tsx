import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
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
    settings,
  } = useStore();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  const remainingForFreeShip = Math.max(0, settings.freeShippingThreshold - cartSubtotal);
  const freeShipProgress =
    settings.freeShippingThreshold > 0
      ? Math.min(100, Math.round((cartSubtotal / settings.freeShippingThreshold) * 100))
      : 100;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
      onClick={() => setCartDrawerOpen(false)}
    >
      <aside
        role="dialog"
        aria-label="Shopping bag"
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 h-16 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#0A0A0B]">Shopping Bag</h2>
            <span className="text-xs text-zinc-500 tabular-nums">({cartCount} items)</span>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-zinc-500 hover:text-[#0A0A0B] hover:bg-zinc-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Indicator */}
        {cart.length > 0 && settings.freeShippingThreshold > 0 && (
          <div className="px-6 py-3 bg-[#F8F8F7] border-b border-zinc-200">
            <p className="text-xs font-medium text-zinc-700 mb-1.5">
              {remainingForFreeShip === 0
                ? 'You have unlocked Free Express Delivery across India.'
                : `Add ${formatCurrency(remainingForFreeShip, settings.currencySymbol)} more for Free Express Delivery.`}
            </p>
            <div className="h-1.5 bg-zinc-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0A0A0B] transition-all duration-300"
                style={{ width: `${freeShipProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-zinc-100">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 mb-3">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-base font-semibold text-[#0A0A0B] mb-1">Your bag is empty</p>
              <p className="text-sm text-zinc-500 mb-6 max-w-xs">
                Explore wireless microphones, ANC earbuds, and creator essentials.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="px-5 py-2.5 bg-[#0A0A0B] text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}_${item.variantId || 'default'}`}
                className="py-4 flex gap-4"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-20 h-20 rounded-lg bg-[#F6F6F4] overflow-hidden shrink-0 border border-zinc-200/70"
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
                      className="text-sm font-semibold text-[#0A0A0B] line-clamp-2 hover:underline"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.variantId)}
                      aria-label="Remove item"
                      className="p-1 text-zinc-400 hover:text-red-600 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.variantName && (
                    <p className="text-xs text-zinc-500 mt-0.5 truncate">{item.variantName}</p>
                  )}

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-zinc-300 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-l-lg"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-r-lg"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-bold text-[#0A0A0B] tabular-nums">
                      {formatCurrency(item.salePrice * item.quantity, settings.currencySymbol)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="border-t border-zinc-200 p-6 space-y-4 bg-white">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-600">Subtotal</span>
              <span className="text-base font-bold text-[#0A0A0B] tabular-nums">
                {formatCurrency(cartSubtotal, settings.currencySymbol)}
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              Coupons, shipping, and COD options calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="py-3 px-4 text-center text-sm font-semibold text-[#0A0A0B] border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="py-3 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-[#0A0A0B] rounded-lg hover:bg-zinc-800 transition-colors"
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
