import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag, Star, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types';
import { formatCurrency, getDiscountPercent } from '../../utils/format';
import { SafeImage } from '../ui/CommonUI';

export function ProductCard({ product }: { product: Product }) {
  const { settings, addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();
  const discount = getDiscountPercent(product.price, product.salePrice);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const qualifiesFreeDelivery =
    settings.freeShippingThreshold <= 0 || product.salePrice >= settings.freeShippingThreshold;

  return (
    <article className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0F766E]/40 hover:shadow-[0_8px_24px_-8px_rgba(15,118,110,0.14)]">
      {/* Studio Image Canvas */}
      <div className="relative aspect-[4/4.2] sm:aspect-square bg-[#F8FAFC] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            optimizeWidth={600}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </Link>

        {/* Single Clean Status / Merchandising Tag */}
        {outOfStock ? (
          <span className="absolute top-2.5 left-2.5 text-[10px] sm:text-[11px] font-semibold tracking-wide bg-white/95 text-[#E85D4F] px-2 py-0.5 rounded-md border border-[#E5E7EB] shadow-xs">
            Out of Stock
          </span>
        ) : product.badges?.[0] ? (
          <span className="absolute top-2.5 left-2.5 text-[10px] sm:text-[11px] font-semibold tracking-wide bg-white/95 text-[#115E59] px-2 py-0.5 rounded-md border border-[#D1FAE5] shadow-xs">
            {product.badges[0]}
          </span>
        ) : null}

        {/* Wishlist & Quick View Controls */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center border transition-colors shadow-xs ${
              wishlisted
                ? 'bg-[#E85D4F] border-[#E85D4F] text-white'
                : 'bg-white/95 border-[#E5E7EB] text-[#64748B] hover:text-[#E85D4F] hover:border-[#E85D4F]/40'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick view product"
            className="hidden sm:flex w-9 h-9 rounded-lg bg-white/95 border border-[#E5E7EB] text-[#64748B] hover:text-[#0F766E] hover:border-[#0F766E]/40 items-center justify-center transition-colors shadow-xs"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-2.5 sm:p-3.5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-1.5 text-[11px] text-[#64748B] mb-1">
          <span className="truncate font-medium">{product.brand}</span>
          {product.rating ? (
            <span className="inline-flex items-center gap-0.5 bg-[#D1FAE5] text-[#115E59] font-semibold px-1.5 py-0.5 rounded text-[11px] tabular-nums shrink-0">
              {product.rating.toFixed(1)}
              <Star className="w-2.5 h-2.5 fill-[#0F766E] text-[#0F766E]" />
            </span>
          ) : null}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-[13px] sm:text-sm font-semibold text-[#1F2937] leading-snug line-clamp-2 hover:text-[#0F766E] transition-colors mb-2"
        >
          {product.name}
        </Link>

        {/* Price Stack */}
        <div className="mt-auto space-y-2">
          <div>
            <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
              <span className="text-[15px] sm:text-base font-bold text-[#1F2937] tabular-nums">
                {formatCurrency(product.salePrice, settings.currencySymbol)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-[11px] sm:text-xs text-[#64748B] line-through tabular-nums">
                    {formatCurrency(product.price, settings.currencySymbol)}
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold text-[#E85D4F] tabular-nums">
                    {discount}% off
                  </span>
                </>
              )}
            </div>

            {/* Delivery & Review Meta */}
            <div className="mt-1 flex items-center justify-between gap-1 text-[11px] text-[#64748B]">
              <span className="inline-flex items-center gap-1 truncate text-[#115E59] font-medium">
                <Truck className="w-3 h-3 shrink-0" />
                {qualifiesFreeDelivery ? 'Free Delivery' : 'Express Delivery'}
              </span>
              {product.reviewCount ? (
                <span className="shrink-0 tabular-nums hidden sm:inline">
                  ({product.reviewCount})
                </span>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#0F766E] text-white hover:bg-[#115E59] transition-colors disabled:bg-[#E5E7EB] disabled:text-[#64748B]"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {outOfStock ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
