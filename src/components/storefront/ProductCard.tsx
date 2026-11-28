import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types';
import { formatCurrency, getDiscountPercent } from '../../utils/format';
import { SafeImage } from '../ui/CommonUI';

export function ProductCard({ product }: { product: Product }) {
  const { settings, toggleWishlist, isWishlisted, setQuickViewProduct, t } = useStore();
  const discount = getDiscountPercent(product.price, product.salePrice);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;

  // Compute COD price subline as shown in reference video (e.g., "₹485 529 8% off UPI" / "₹529 with COD")
  const codPrice = Math.min(product.price, Math.round(product.salePrice * 1.08));
  const hasMallBadge = product.badges?.some((b) => b.toLowerCase().includes('mall'));

  return (
    <article className="group bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:border-[#9F2089]/40 hover:shadow-md">
      {/* Product Image Canvas */}
      <div className="relative aspect-[4/4.5] bg-slate-50 overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            optimizeWidth={600}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-left @ Mall or Out-of-Stock badge (Video 0:46 - 0:48) */}
        {outOfStock ? (
          <span className="absolute top-2 left-2 text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded shadow-2xs">
            Out of Stock
          </span>
        ) : hasMallBadge ? (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 text-[10px] font-extrabold bg-[#230820]/90 text-amber-300 px-2 py-0.5 rounded shadow-2xs">
            @ Mall
          </span>
        ) : product.badges?.[0] && product.badges[0] !== 'Free Delivery' ? (
          <span className="absolute bottom-2 left-2 text-[10px] font-bold bg-white/95 text-[#9F2089] px-2 py-0.5 rounded border border-pink-100 shadow-2xs">
            {product.badges[0]}
          </span>
        ) : null}

        {/* Top-right Circular Wishlist Heart Button (Video 0:23 / 0:47) */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 border border-slate-200/80 flex items-center justify-center shadow-xs transition-transform active:scale-90"
          >
            <Heart
              className={`w-4 h-4 ${
                wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-500 hover:text-rose-500'
              }`}
            />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick view product"
            className="hidden sm:flex w-8 h-8 rounded-full bg-white/95 border border-slate-200/80 text-slate-500 hover:text-[#9F2089] items-center justify-center shadow-xs"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Product Details Stack — Video 0:47 Layout */}
      <div className="p-2.5 sm:p-3 flex flex-col flex-1 justify-between">
        <div>
          <Link
            to={`/product/${product.slug}`}
            className="text-xs sm:text-[13px] font-medium text-slate-700 leading-snug line-clamp-1 hover:text-[#9F2089] transition-colors"
          >
            {product.name}
          </Link>

          {/* Price Row: Bold Selling Price + Strikethrough MRP + % off + UPI badge */}
          <div className="mt-1 flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
            <span className="text-base sm:text-lg font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(product.salePrice, settings.currencySymbol)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-[11px] text-slate-400 line-through tabular-nums">
                  {product.price}
                </span>
                <span className="text-[11px] font-bold text-[#038D63] tabular-nums">
                  {discount}% off
                </span>
              </>
            )}
            <span className="inline-flex items-center rounded bg-slate-100 px-1 py-0.2 text-[9px] font-bold text-slate-600">
              UPI
            </span>
          </div>

          {/* COD Price Subline (Video 0:47 "₹529 with COD") */}
          <p className="text-[11px] text-slate-500 tabular-nums">
            {formatCurrency(codPrice, settings.currencySymbol)} {t('with COD', 'COD के साथ')}
          </p>
        </div>

        {/* Free Delivery Badge + Green Rating Pill (Video 0:47 "4.1 ★ (309)") */}
        <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1">
          <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {t('Free Delivery', 'फ्री डिलीवरी')}
          </span>

          {product.rating ? (
            <div className="inline-flex items-center gap-1">
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#038D63] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                {product.rating.toFixed(1)}
                <Star className="w-2.5 h-2.5 fill-white text-white" />
              </span>
              {product.reviewCount ? (
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  ({product.reviewCount})
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
