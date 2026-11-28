import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { ProductCard } from '../components/storefront/ProductCard';
import { EmptyState, ProductCardSkeleton } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { formatCurrency, getDiscountPercent } from '../utils/format';
import { POPULAR_SEARCHES } from '../utils/seedData';

type SortOption =
  | 'recommended'
  | 'popularity'
  | 'price_asc'
  | 'price_desc'
  | 'newest'
  | 'rating'
  | 'discount';

const SORT_LABELS: Record<SortOption, string> = {
  recommended: 'Recommended',
  popularity: 'Popularity',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  newest: 'Newest First',
  rating: 'Highest Rated',
  discount: 'Biggest Discount',
};

const PRICE_BUCKETS = [
  { label: 'All Prices', max: 15000 },
  { label: 'Under ₹499', max: 499 },
  { label: 'Under ₹999', max: 999 },
  { label: 'Under ₹1,999', max: 1999 },
  { label: 'Under ₹4,999', max: 4999 },
];

const DISCOUNT_OPTIONS = [
  { label: 'All Discounts', min: 0 },
  { label: '10% & above', min: 10 },
  { label: '25% & above', min: 25 },
  { label: '40% & above', min: 40 },
  { label: '50% & above', min: 50 },
];

const RATING_OPTIONS = [
  { label: 'All Ratings', min: 0 },
  { label: '4.5★ & above', min: 4.5 },
  { label: '4.0★ & above', min: 4.0 },
  { label: '3.5★ & above', min: 3.5 },
];

export function ShopPage() {
  const { products, categories, brands, settings, loadingCatalog } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [collectionFilter, setCollectionFilter] = useState(searchParams.get('filter') || 'all');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [selectedVariantOpt, setSelectedVariantOpt] = useState('all');
  const [maxPrice, setMaxPrice] = useState<number>(
    Number(searchParams.get('maxPrice')) > 0 ? Number(searchParams.get('maxPrice')) : 15000
  );
  const [minDiscount, setMinDiscount] = useState<number>(
    Number(searchParams.get('minDiscount')) > 0 ? Number(searchParams.get('minDiscount')) : 0
  );
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>(
    (searchParams.get('sort') as SortOption) || 'recommended'
  );
  const [visibleCount, setVisibleCount] = useState(12);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);

  // Sync state when URL query params change (from Header search, mega-menu, budget deals, etc.)
  useEffect(() => {
    const q = searchParams.get('q') || '';
    const cat = searchParams.get('category') || 'all';
    const flt = searchParams.get('filter') || 'all';
    const mp = Number(searchParams.get('maxPrice'));
    const md = Number(searchParams.get('minDiscount'));
    const srt = searchParams.get('sort') as SortOption | null;

    setQueryText(q);
    setSelectedCategory(cat);
    setCollectionFilter(flt);
    if (mp > 0) setMaxPrice(mp);
    else if (!searchParams.has('maxPrice')) setMaxPrice(15000);
    if (md > 0) setMinDiscount(md);
    else if (!searchParams.has('minDiscount')) setMinDiscount(0);
    if (srt && SORT_LABELS[srt]) setSortBy(srt);
    setVisibleCount(12);
  }, [searchParams]);

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);

  useDocumentSeo({
    title: activeCategoryObj
      ? `${activeCategoryObj.name} — ${settings.storeName}`
      : queryText
      ? `Search "${queryText}" — ${settings.storeName}`
      : `Shop All Categories — ${settings.storeName}`,
    description: `Explore trending fashion, ethnic wear, home & kitchen, beauty, footwear, and smart electronics on ${settings.storeName} with Cash on Delivery.`,
  });

  const brandNames = useMemo(() => {
    const set = new Set<string>();
    brands.forEach((b) => set.add(b.name));
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort();
  }, [brands, products]);

  // Extract common size/color/variant option tokens for filtering
  const variantOptions = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((p) => {
      p.variants?.forEach((v) => {
        const clean = v.name.trim();
        if (clean) counts.set(clean, (counts.get(clean) || 0) + 1);
      });
    });
    return Array.from(counts.keys()).slice(0, 14);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (p.salePrice > maxPrice) return false;
      if (minDiscount > 0 && getDiscountPercent(p.price, p.salePrice) < minDiscount) return false;
      if (minRating > 0 && (p.rating || 0) < minRating) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (
        selectedVariantOpt !== 'all' &&
        !p.variants?.some((v) => v.name.toLowerCase() === selectedVariantOpt.toLowerCase())
      ) {
        return false;
      }
      if (collectionFilter === 'featured' && !p.featured) return false;
      if (collectionFilter === 'bestseller' && !p.bestseller) return false;
      if (collectionFilter === 'trending' && !p.trending) return false;
      if (collectionFilter === 'new' && !p.newArrival) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.brand} ${p.categoryName || ''} ${p.shortDescription || ''} ${
          p.variants?.map((v) => v.name).join(' ') || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'popularity':
          return (b.reviewCount || 0) - (a.reviewCount || 0);
        case 'price_asc':
          return a.salePrice - b.salePrice;
        case 'price_desc':
          return b.salePrice - a.salePrice;
        case 'newest':
          return (b.newArrival ? 1 : 0) - (a.newArrival ? 1 : 0);
        case 'discount':
          return getDiscountPercent(b.price, b.salePrice) - getDiscountPercent(a.price, a.salePrice);
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        default:
          return (
            (b.trending ? 2 : 0) +
            (b.featured ? 1 : 0) -
            ((a.trending ? 2 : 0) + (a.featured ? 1 : 0))
          );
      }
    });
  }, [
    products,
    queryText,
    selectedCategory,
    selectedBrand,
    selectedVariantOpt,
    maxPrice,
    minDiscount,
    minRating,
    inStockOnly,
    collectionFilter,
    sortBy,
  ]);

  const resetFilters = () => {
    setQueryText('');
    setSelectedCategory('all');
    setCollectionFilter('all');
    setSelectedBrand('all');
    setSelectedVariantOpt('all');
    setMaxPrice(15000);
    setMinDiscount(0);
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('recommended');
    setSearchParams({});
  };

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (collectionFilter !== 'all' ? 1 : 0) +
    (selectedBrand !== 'all' ? 1 : 0) +
    (selectedVariantOpt !== 'all' ? 1 : 0) +
    (maxPrice < 15000 ? 1 : 0) +
    (minDiscount > 0 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0 || queryText.trim() !== '';

  const filterPanel = (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
          Category
        </h3>
        <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#0F766E] text-white font-semibold'
                : 'text-[#1F2937] hover:bg-[#F8FAFC]'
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
                  ? 'bg-[#0F766E] text-white font-semibold'
                  : 'text-[#1F2937] hover:bg-[#F8FAFC]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="pt-5 border-t border-[#E5E7EB]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Price Range
          </h3>
          <span className="text-xs font-bold text-[#0F766E] tabular-nums">
            Up to {formatCurrency(maxPrice, settings.currencySymbol)}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {PRICE_BUCKETS.map((bucket) => (
            <button
              key={bucket.label}
              type="button"
              onClick={() => setMaxPrice(bucket.max)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                maxPrice === bucket.max
                  ? 'bg-[#D1FAE5] border-[#0F766E] text-[#115E59] font-semibold'
                  : 'bg-white border-[#E5E7EB] text-[#64748B] hover:border-[#0F766E]'
              }`}
            >
              {bucket.label}
            </button>
          ))}
        </div>
        <input
          type="range"
          min={399}
          max={15000}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#0F766E]"
        />
        <div className="flex justify-between text-[11px] text-[#64748B] tabular-nums mt-1">
          <span>₹399</span>
          <span>₹15,000</span>
        </div>
      </div>

      {/* Discount */}
      <div className="pt-5 border-t border-[#E5E7EB]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
          Discount
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {DISCOUNT_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setMinDiscount(opt.min)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                minDiscount === opt.min
                  ? 'bg-[#0F766E] border-[#0F766E] text-white font-semibold'
                  : 'bg-white border-[#E5E7EB] text-[#1F2937] hover:border-[#0F766E]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Rating */}
      <div className="pt-5 border-t border-[#E5E7EB]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
          Customer Rating
        </h3>
        <div className="space-y-1">
          {RATING_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setMinRating(opt.min)}
              className={`w-full text-left px-3 py-1.5 text-xs sm:text-sm rounded-lg flex items-center gap-1.5 transition-colors ${
                minRating === opt.min
                  ? 'bg-[#D1FAE5] text-[#115E59] font-semibold'
                  : 'text-[#1F2937] hover:bg-[#F8FAFC]'
              }`}
            >
              {opt.min > 0 && <Star className="w-3.5 h-3.5 fill-[#0F766E] text-[#0F766E]" />}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size / Color / Variant */}
      {variantOptions.length > 0 && (
        <div className="pt-5 border-t border-[#E5E7EB]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
            Size / Variant / Finish
          </h3>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedVariantOpt('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                selectedVariantOpt === 'all'
                  ? 'bg-[#0F766E] border-[#0F766E] text-white'
                  : 'bg-white border-[#E5E7EB] text-[#64748B] hover:border-[#0F766E]'
              }`}
            >
              Any
            </button>
            {variantOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setSelectedVariantOpt(opt)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors max-w-full truncate ${
                  selectedVariantOpt === opt
                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                    : 'bg-white border-[#E5E7EB] text-[#1F2937] hover:border-[#0F766E]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Brands */}
      <div className="pt-5 border-t border-[#E5E7EB]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
          Brand
        </h3>
        <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => setSelectedBrand('all')}
            className={`w-full text-left px-3 py-1.5 text-sm rounded-lg transition-colors ${
              selectedBrand === 'all'
                ? 'bg-[#D1FAE5] text-[#115E59] font-semibold'
                : 'text-[#1F2937] hover:bg-[#F8FAFC]'
            }`}
          >
            All Brands
          </button>
          {brandNames.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => setSelectedBrand(brand)}
              className={`w-full text-left px-3 py-1.5 text-sm rounded-lg transition-colors ${
                selectedBrand === brand
                  ? 'bg-[#D1FAE5] text-[#115E59] font-semibold'
                  : 'text-[#1F2937] hover:bg-[#F8FAFC]'
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="pt-5 border-t border-[#E5E7EB]">
        <label className="flex items-center gap-2.5 text-sm text-[#1F2937] cursor-pointer font-medium">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 rounded border-[#E5E7EB] accent-[#0F766E]"
          />
          <span>Exclude Out of Stock</span>
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full py-2.5 text-xs font-semibold text-[#E85D4F] border border-[#FECACA] bg-[#FEF2F2] rounded-lg hover:bg-[#FEE2E2] transition-colors"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Header & Search/Sort Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2937]">
            {activeCategoryObj
              ? activeCategoryObj.name
              : collectionFilter === 'featured'
              ? 'Deals of the Day'
              : collectionFilter === 'bestseller'
              ? 'Bestsellers on Zeenkart'
              : collectionFilter === 'trending'
              ? 'Trending Products'
              : collectionFilter === 'new'
              ? 'New Arrivals'
              : queryText
              ? `Results for "${queryText}"`
              : 'Products For You'}
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1 tabular-nums">
            Showing {Math.min(visibleCount, filteredProducts.length)} of {filteredProducts.length}{' '}
            products
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Filter within catalog..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="hidden sm:block px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937] focus:outline-none focus:border-[#0F766E]"
          >
            {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
              <option key={key} value={key}>
                Sort: {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile App-Style Sort & Filter Bar */}
      <div className="grid grid-cols-2 gap-2.5 mt-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSortOpen(true)}
          className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-[#E5E7EB] rounded-lg text-xs sm:text-sm font-semibold text-[#1F2937]"
        >
          <ArrowUpDown className="w-4 h-4 text-[#0F766E]" />
          Sort: {SORT_LABELS[sortBy]}
        </button>
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-[#E5E7EB] rounded-lg text-xs sm:text-sm font-semibold text-[#1F2937]"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#0F766E]" />
          Filters
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#0F766E] text-white rounded-full">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {selectedCategory !== 'all' && activeCategoryObj && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#D1FAE5] text-[#115E59] rounded-md"
            >
              {activeCategoryObj.name}
              <X className="w-3 h-3" />
            </button>
          )}
          {collectionFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setCollectionFilter('all')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#D1FAE5] text-[#115E59] rounded-md capitalize"
            >
              {collectionFilter}
              <X className="w-3 h-3" />
            </button>
          )}
          {selectedBrand !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedBrand('all')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#D1FAE5] text-[#115E59] rounded-md"
            >
              Brand: {selectedBrand}
              <X className="w-3 h-3" />
            </button>
          )}
          {selectedVariantOpt !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedVariantOpt('all')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#D1FAE5] text-[#115E59] rounded-md"
            >
              Option: {selectedVariantOpt}
              <X className="w-3 h-3" />
            </button>
          )}
          {maxPrice < 15000 && (
            <button
              type="button"
              onClick={() => setMaxPrice(15000)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#D1FAE5] text-[#115E59] rounded-md"
            >
              Under {formatCurrency(maxPrice, settings.currencySymbol)}
              <X className="w-3 h-3" />
            </button>
          )}
          {minDiscount > 0 && (
            <button
              type="button"
              onClick={() => setMinDiscount(0)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#D1FAE5] text-[#115E59] rounded-md"
            >
              {minDiscount}%+ Off
              <X className="w-3 h-3" />
            </button>
          )}
          {minRating > 0 && (
            <button
              type="button"
              onClick={() => setMinRating(0)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#D1FAE5] text-[#115E59] rounded-md"
            >
              {minRating}★ &amp; Up
              <X className="w-3 h-3" />
            </button>
          )}
          {inStockOnly && (
            <button
              type="button"
              onClick={() => setInStockOnly(false)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#D1FAE5] text-[#115E59] rounded-md"
            >
              In Stock Only
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#E85D4F] hover:underline ml-1"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Main Content Split */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sticky top-24">
            <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[#E5E7EB]">
              <h2 className="text-sm font-bold text-[#1F2937] flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#0F766E]" />
                Filters
              </h2>
              {activeFilterCount > 0 && (
                <span className="text-xs font-semibold text-[#0F766E]">
                  {activeFilterCount} applied
                </span>
              )}
            </div>
            {filterPanel}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loadingCatalog ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-10">
              <EmptyState
                title="No matching products found"
                description="Try clearing some filters or search for one of these popular items on Zeenkart."
                action={
                  <div className="space-y-4">
                    <div className="flex flex-wrap justify-center gap-2">
                      {POPULAR_SEARCHES.slice(0, 6).map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            resetFilters();
                            setQueryText(term);
                          }}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] text-[#1F2937] hover:border-[#0F766E] hover:text-[#0F766E]"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-5 py-2.5 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59]"
                    >
                      Reset All Filters
                    </button>
                  </div>
                }
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                {filteredProducts.slice(0, visibleCount).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {filteredProducts.length > visibleCount && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 12)}
                    className="px-6 py-3 text-sm font-semibold border border-[#0F766E] text-[#0F766E] bg-white rounded-lg hover:bg-[#D1FAE5]/40 transition-colors"
                  >
                    Load More Products ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Bottom Sheet */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#1F2937]/50 backdrop-blur-[2px] flex items-end"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full max-h-[85vh] bg-white rounded-t-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB]">
              <h2 className="text-base font-bold text-[#1F2937]">Filter Products</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 text-[#64748B] hover:text-[#1F2937]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5 flex-1">{filterPanel}</div>
            <div className="p-4 border-t border-[#E5E7EB] bg-white flex gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 py-2.5 text-sm font-semibold border border-[#E5E7EB] text-[#1F2937] rounded-lg"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 py-2.5 text-sm font-semibold bg-[#0F766E] text-white rounded-lg"
              >
                Show {filteredProducts.length} Items
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sort Bottom Sheet */}
      {mobileSortOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#1F2937]/50 backdrop-blur-[2px] flex items-end"
          onClick={() => setMobileSortOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB]">
              <h2 className="text-base font-bold text-[#1F2937]">Sort By</h2>
              <button
                type="button"
                onClick={() => setMobileSortOpen(false)}
                aria-label="Close sort options"
                className="p-1.5 text-[#64748B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 divide-y divide-[#E5E7EB]">
              {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSortBy(key);
                    setMobileSortOpen(false);
                  }}
                  className={`w-full text-left px-3 py-3 text-sm flex items-center justify-between ${
                    sortBy === key ? 'font-bold text-[#0F766E]' : 'text-[#1F2937]'
                  }`}
                >
                  <span>{SORT_LABELS[key]}</span>
                  {sortBy === key && <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
