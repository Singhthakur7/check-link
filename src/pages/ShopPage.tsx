import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import { ProductCard } from '../components/storefront/ProductCard';
import { EmptyState, ProductCardSkeleton } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { formatCurrency, getDiscountPercent } from '../utils/format';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'discount' | 'rating';

export function ShopPage() {
  const { products, categories, brands, settings, loadingCatalog } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || 'all';
  const initialFilter = searchParams.get('filter') || 'all';

  const [queryText, setQueryText] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [maxPrice, setMaxPrice] = useState<number>(15000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [visibleCount, setVisibleCount] = useState(12);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useDocumentSeo({
    title: `Shop Electronics & Creator Gear — ${settings.storeName}`,
    description: `Browse ${products.length} studio-tested wireless microphones, ANC earbuds, smartwatches, speakers, and fast chargers with Pan-India COD.`,
  });

  const brandNames = useMemo(() => {
    const set = new Set<string>();
    brands.forEach((b) => set.add(b.name));
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort();
  }, [brands, products]);

  const filteredProducts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (p.salePrice > maxPrice) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (initialFilter === 'featured' && !p.featured) return false;
      if (initialFilter === 'bestseller' && !p.bestseller) return false;
      if (initialFilter === 'trending' && !p.trending) return false;
      if (initialFilter === 'new' && !p.newArrival) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.brand} ${p.categoryName || ''} ${p.shortDescription || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return a.salePrice - b.salePrice;
        case 'price_desc':
          return b.salePrice - a.salePrice;
        case 'discount':
          return getDiscountPercent(b.price, b.salePrice) - getDiscountPercent(a.price, a.salePrice);
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        default:
          return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
      }
    });
  }, [products, queryText, selectedCategory, selectedBrand, maxPrice, inStockOnly, initialFilter, sortBy]);

  const resetFilters = () => {
    setQueryText('');
    setSelectedCategory('all');
    setSelectedBrand('all');
    setMaxPrice(15000);
    setInStockOnly(false);
    setSortBy('featured');
    setSearchParams({});
  };

  const hasActiveFilters =
    queryText.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedBrand !== 'all' ||
    maxPrice < 15000 ||
    inStockOnly ||
    initialFilter !== 'all';

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
          Categories
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#0A0A0B] text-white font-medium'
                : 'text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#0A0A0B] text-white font-medium'
                  : 'text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-zinc-200">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
          Brands
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setSelectedBrand('all')}
            className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
              selectedBrand === 'all'
                ? 'bg-zinc-900 text-white font-medium'
                : 'text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            All Brands
          </button>
          {brandNames.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => setSelectedBrand(brand)}
              className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
                selectedBrand === brand
                  ? 'bg-zinc-900 text-white font-medium'
                  : 'text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-zinc-200">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Max Price
          </h3>
          <span className="text-xs font-semibold text-[#0A0A0B] tabular-nums">
            {formatCurrency(maxPrice, settings.currencySymbol)}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={15000}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#0A0A0B]"
        />
        <div className="flex justify-between text-[11px] text-zinc-400 tabular-nums mt-1">
          <span>₹500</span>
          <span>₹15,000</span>
        </div>
      </div>

      <div className="pt-5 border-t border-zinc-200">
        <label className="flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-300 accent-[#0A0A0B]"
          />
          <span>In stock only</span>
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full py-2.5 text-xs font-semibold text-zinc-700 border border-zinc-300 rounded-lg hover:bg-zinc-50"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
            Shop Electronics &amp; Audio
          </h1>
          <p className="text-sm text-zinc-600 mt-1 tabular-nums">
            Showing {Math.min(visibleCount, filteredProducts.length)} of {filteredProducts.length}{' '}
            products
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Filter by name, SKU, brand..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
            />
          </div>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:border-[#0A0A0B]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
            <option value="rating">Highest Rated</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium border border-zinc-300 rounded-lg hover:bg-zinc-50"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">{filterPanel}</aside>

        <div className="lg:col-span-9">
          {loadingCatalog ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try adjusting your category, brand, price range, or search keyword."
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-5 py-2.5 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {filteredProducts.slice(0, visibleCount).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {filteredProducts.length > visibleCount && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 12)}
                    className="px-6 py-3 text-sm font-semibold border border-zinc-300 rounded-lg text-[#0A0A0B] hover:bg-zinc-50 transition-colors"
                  >
                    Load More Products ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-[2px] flex justify-end"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-zinc-200">
              <h2 className="text-base font-bold text-[#0A0A0B]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 text-zinc-500 hover:text-[#0A0A0B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
