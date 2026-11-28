import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types';
import { formatCurrency, getDiscountPercent } from '../../utils/format';
import { SafeImage } from '../ui/CommonUI';

export function ProductCard({ product }: { product: Product }) {
  const { settings, addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();
  const discount = getDiscountPercent(product.price, product.salePrice);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group bg-white border border-zinc-200/80 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Studio Image Canvas */}
      <div className="relative aspect-square bg-[#F6F6F4] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            optimizeWidth={600}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Single Subtle Text Tag (Zero Badge Spam) */}
        {outOfStock ? (
          <span className="absolute top-3 left-3 text-[11px] font-semibold tracking-wide bg-white/95 text-red-700 px-2.5 py-1 rounded-md border border-zinc-200/80">
            Out of Stock
          </span>
        ) : product.badges?.[0] ? (
          <span className="absolute top-3 left-3 text-[11px] font-semibold tracking-wide bg-white/95 text-[#0A0A0B] px-2.5 py-1 rounded-md border border-zinc-200/80">
            {product.badges[0]}
          </span>
        ) : null}

        {/* Functional Hover / Touch Actions */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-colors ${
              wishlisted
                ? 'bg-[#0A0A0B] border-[#0A0A0B] text-white'
                : 'bg-white/95 border-zinc-200/80 text-zinc-700 hover:text-[#0A0A0B]'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick view product"
            className="w-9 h-9 rounded-lg bg-white/95 border border-zinc-200/80 text-zinc-700 hover:text-[#0A0A0B] flex items-center justify-center transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 mb-1">
          <span className="truncate">{product.brand}</span>
          {product.rating ? (
            <span className="inline-flex items-center gap-1 text-zinc-700 font-medium tabular-nums shrink-0">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              {product.rating.toFixed(1)}
            </span>
          ) : null}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-sm sm:text-[15px] font-semibold text-[#0A0A0B] leading-snug line-clamp-2 hover:underline underline-offset-2 mb-3"
        >
          {product.name}
        </Link>

        {/* Price Baseline & Add to Bag */}
        <div className="mt-auto pt-2 flex items-end justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold text-[#0A0A0B] tabular-nums">
                {formatCurrency(product.salePrice, settings.currencySymbol)}
              </span>
              {discount > 0 && (
                <span className="text-xs text-zinc-400 line-through tabular-nums">
                  {formatCurrency(product.price, settings.currencySymbol)}
                </span>
              )}
            </div>
            {discount > 0 && (
              <p className="text-xs font-medium text-emerald-700 tabular-nums">
                Save {discount}%
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#0A0A0B] text-white hover:bg-zinc-800 transition-colors disabled:bg-zinc-200 disabled:text-zinc-500 whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {outOfStock ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
