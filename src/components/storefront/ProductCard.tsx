import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types';
import { formatCurrency, getDiscountPercent } from '../../utils/format';
import { SafeImage } from '../ui/CommonUI';

export function ProductCard({ product }: { product: Product }) {
  const { settings, toggleWishlist, isWishlisted, setQuickViewProduct, t } = useStore();
  const regularPrice = product.regularPrice ?? product.price;
  const sellingPrice = product.sellingPrice ?? product.salePrice;
  const discount = getDiscountPercent(regularPrice, sellingPrice);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = (product.stock ?? 0) <= 0;

  const hasMallBadge = product.badges?.some((b) => b.toLowerCase().includes('mall'));

  return (
    <article className="group bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:border-[#9F2089]/40 hover:shadow-md">
      {/* Product Image Canvas */}
      <div className="relative aspect-square bg-white overflow-hidden border-b border-slate-100">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images?.[0]}
            alt={product.name}
            loading="lazy"
            optimizeWidth={600}
            className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </Link>

        {/* Top-left Discount % OFF Badge when regularPrice > sellingPrice */}
        {discount > 0 && !outOfStock && (
          <span className="absolute top-2 left-2 text-[10px] font-bold bg-[#038D63] text-white px-2 py-0.5 rounded shadow-2xs tabular-nums">
            {discount}% OFF
          </span>
        )}

        {/* Stock or Mall Badge */}
        {outOfStock ? (
          <span className="absolute top-2 left-2 text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded shadow-2xs">
            Out of Stock
          </span>
        ) : hasMallBadge ? (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 text-[10px] font-extrabold bg-[#230820]/90 text-amber-300 px-2 py-0.5 rounded shadow-2xs">
            @ Mall
          </span>
        ) : null}

        {/* Top-right Circular Wishlist Heart Button */}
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

      {/* Product Details Stack */}
      <div className="p-2.5 sm:p-3 flex flex-col flex-1 justify-between">
        <div>
          {(product.category || product.parentCategory) && (
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider truncate mb-1">
              {product.category || product.parentCategory}
            </p>
          )}
          <Link
            to={`/product/${product.slug}`}
            title={product.name}
            className="text-xs sm:text-[13px] font-semibold text-slate-800 leading-snug line-clamp-2 min-h-[2.25rem] hover:text-[#9F2089] transition-colors"
          >
            {product.name}
          </Link>

          {/* Price Row: Bold Selling Price + Strikethrough MRP + % OFF */}
          <div className="mt-2 flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
            <span className="text-base sm:text-lg font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(sellingPrice, settings.currencySymbol)}
            </span>
            {regularPrice > sellingPrice && (
              <>
                <span className="text-[11px] text-slate-400 line-through tabular-nums">
                  {formatCurrency(regularPrice, settings.currencySymbol)}
                </span>
                {discount > 0 && (
                  <span className="text-[11px] font-bold text-[#038D63] tabular-nums">
                    {discount}% OFF
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Free Delivery Badge + Green Rating Pill */}
        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
          <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {t('Free Delivery', 'फ्री डिलीवरी')}
          </span>

          {product.rating !== undefined && product.rating > 0 ? (
            <div className="inline-flex items-center gap-1">
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#038D63] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                {Number(product.rating).toFixed(1)}
                <Star className="w-2.5 h-2.5 fill-white text-white" />
              </span>
              {product.reviewCount !== undefined && product.reviewCount > 0 ? (
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  ({product.reviewCount})
                </span>
              ) : null}
            </div>
          ) : (
            <span className="text-[10px] font-semibold text-emerald-700">
              {outOfStock ? '' : 'In Stock'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
