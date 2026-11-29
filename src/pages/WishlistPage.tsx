import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star, Trash2 } from 'lucide-react';
import { EmptyState, SafeImage } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { formatCurrency, getDiscountPercent } from '../utils/format';

export function WishlistPage() {
  const { products, wishlistIds, toggleWishlist, addToCart, setCartDrawerOpen, settings } =
    useStore();

  useDocumentSeo({
    title: `My Wishlist — ${settings.storeName}`,
  });

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-[#E5E7EB] mb-7">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2937]">
            My Wishlist
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1 tabular-nums">
            {savedProducts.length} saved item{savedProducts.length === 1 ? '' : 's'}
          </p>
        </div>
        <Link
          to="/shop"
          className="text-xs sm:text-sm font-semibold text-[#0F766E] hover:text-[#115E59]"
        >
          ← Continue Shopping
        </Link>
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 sm:p-12">
          <EmptyState
            icon={<Heart className="w-6 h-6" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any fashion, home, beauty, or tech product to save it for later."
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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {savedProducts.map((product) => {
            const sellingPrice = product.sellingPrice ?? product.salePrice;
            const regularPrice = product.regularPrice ?? product.price;
            const discount = getDiscountPercent(regularPrice, sellingPrice);
            const outOfStock = product.stock <= 0;
            return (
              <div
                key={product.id}
                className="border border-[#E5E7EB] rounded-xl overflow-hidden bg-white flex flex-col hover:border-[#0F766E]/40 transition-colors"
              >
                <div className="relative aspect-square bg-[#F8FAFC] overflow-hidden">
                  <Link to={`/product/${product.slug}`} className="block w-full h-full">
                    <SafeImage
                      src={product.images[0]}
                      alt={product.name}
                      loading="lazy"
                      optimizeWidth={500}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label="Remove from wishlist"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-white/95 border border-[#E5E7EB] text-[#64748B] hover:text-[#E85D4F] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 sm:p-4 flex flex-col flex-1">
                  <div className="flex items-center justify-between gap-1 text-[11px] text-[#64748B]">
                    <span className="truncate font-medium">
                      {product.category || product.parentCategory || product.brand}
                    </span>
                    {product.rating && (
                      <span className="inline-flex items-center gap-0.5 bg-[#D1FAE5] text-[#115E59] font-semibold px-1.5 py-0.5 rounded">
                        {product.rating.toFixed(1)}
                        <Star className="w-2.5 h-2.5 fill-[#0F766E] text-[#0F766E]" />
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/product/${product.slug}`}
                    className="text-xs sm:text-sm font-semibold text-[#1F2937] line-clamp-2 mt-1 hover:text-[#0F766E]"
                  >
                    {product.name}
                  </Link>

                  <div className="flex items-baseline flex-wrap gap-1.5 mt-2">
                    <span className="text-sm sm:text-base font-bold text-[#1F2937] tabular-nums">
                      {formatCurrency(sellingPrice, settings.currencySymbol)}
                    </span>
                    {regularPrice > sellingPrice && (
                      <span className="text-xs text-[#64748B] line-through tabular-nums">
                        {formatCurrency(regularPrice, settings.currencySymbol)}
                      </span>
                    )}
                    {discount > 0 && (
                      <span className="text-xs font-bold text-[#E85D4F] tabular-nums">
                        {discount}% OFF
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-[11px] font-medium mt-1 ${
                      outOfStock ? 'text-[#E85D4F]' : 'text-[#0F766E]'
                    }`}
                  >
                    {outOfStock ? 'Currently Out of Stock' : 'In Stock'}
                  </p>

                  <div className="mt-auto pt-3">
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => {
                        addToCart(product, 1);
                        toggleWishlist(product.id);
                        setCartDrawerOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59] disabled:bg-[#E5E7EB] disabled:text-[#64748B]"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      {outOfStock ? 'Sold Out' : 'Move to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
