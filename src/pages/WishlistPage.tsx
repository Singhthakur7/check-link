import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { EmptyState, SafeImage } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { formatCurrency } from '../utils/format';

export function WishlistPage() {
  const { products, wishlistIds, toggleWishlist, addToCart, setCartDrawerOpen, settings } = useStore();

  useDocumentSeo({
    title: `Saved Wishlist — ${settings.storeName}`,
  });

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="pb-6 border-b border-zinc-200 mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
          Saved Wishlist
        </h1>
        <p className="text-sm text-zinc-600 mt-1 tabular-nums">
          {savedProducts.length} saved item{savedProducts.length === 1 ? '' : 's'}
        </p>
      </div>

      {savedProducts.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-6 h-6" />}
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here for quick access."
          action={
            <Link
              to="/shop"
              className="inline-block px-6 py-3 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg"
            >
              Browse Products
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedProducts.map((product) => (
            <div
              key={product.id}
              className="border border-zinc-200 rounded-xl overflow-hidden bg-white flex flex-col"
            >
              <Link to={`/product/${product.slug}`} className="aspect-square bg-[#F6F6F4] block overflow-hidden">
                <SafeImage
                  src={product.images[0]}
                  alt={product.name}
                  optimizeWidth={500}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="p-4 flex flex-col flex-1">
                <p className="text-xs text-zinc-500">{product.brand}</p>
                <Link
                  to={`/product/${product.slug}`}
                  className="text-sm font-semibold text-[#0A0A0B] line-clamp-2 mt-0.5 hover:underline"
                >
                  {product.name}
                </Link>
                <p className="text-base font-bold text-[#0A0A0B] tabular-nums mt-2">
                  {formatCurrency(product.salePrice, settings.currencySymbol)}
                </p>

                <div className="mt-auto pt-4 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => {
                      addToCart(product, 1);
                      toggleWishlist(product.id);
                      setCartDrawerOpen(true);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Move to Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label="Remove from wishlist"
                    className="p-2 border border-zinc-300 text-zinc-500 hover:text-red-600 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
