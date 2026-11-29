import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronDown,
  Heart,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/storefront/ProductCard';
import { EmptyState, ProductCardSkeleton } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { formatCurrency, getDiscountPercent, slugify } from '../utils/format';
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
  recommended: 'Relevance',
  popularity: 'Popularity',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  newest: 'New Arrivals',
  rating: 'Customer Ratings',
  discount: 'Discount',
};

const PRICE_BUCKETS = [
  { label: 'All Prices', max: 100000 },
  { label: 'Under ₹299', max: 299 },
  { label: 'Under ₹499', max: 499 },
  { label: 'Under ₹999', max: 999 },
  { label: 'Under ₹1,999', max: 1999 },
  { label: 'Under ₹4,999', max: 4999 },
];

const DISCOUNT_OPTIONS = [
  { label: 'All Discounts', min: 0 },
  { label: '20% & above', min: 20 },
  { label: '40% & above', min: 40 },
  { label: '50% & above', min: 50 },
];

const RATING_OPTIONS = [
  { label: 'All Ratings', min: 0 },
  { label: '4.0★ & above', min: 4.0 },
  { label: '4.3★ & above', min: 4.3 },
  { label: '4.5★ & above', min: 4.5 },
];

const PAGE_SIZE = 24;

export function ShopPage() {
  const {
    products,
    categories,
    brands,
    settings,
    loadingCatalog,
    wishlistIds,
    cartCount,
    setCartDrawerOpen,
  } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const productGridRef = useRef<HTMLDivElement>(null);

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [subCategoryTitle, setSubCategoryTitle] = useState(searchParams.get('sub') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedSubCategory, setSelectedSubCategory] = useState(searchParams.get('sub') || 'all');
  const [selectedGender, setSelectedGender] = useState(searchParams.get('gender') || 'all');
  const [collectionFilter, setCollectionFilter] = useState(searchParams.get('filter') || 'all');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [selectedVariantOpt, setSelectedVariantOpt] = useState('all');
  const [maxPrice, setMaxPrice] = useState<number>(
    Number(searchParams.get('maxPrice')) > 0 ? Number(searchParams.get('maxPrice')) : 100000
  );
  const [minDiscount, setMinDiscount] = useState<number>(
    Number(searchParams.get('minDiscount')) > 0 ? Number(searchParams.get('minDiscount')) : 0
  );
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>(
    (searchParams.get('sort') as SortOption) || 'recommended'
  );
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Bottom sheets for [↑↓ Sort] [Price ∨] [Rating ∨] [Filters]
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const [mobilePriceOpen, setMobilePriceOpen] = useState(false);
  const [mobileRatingOpen, setMobileRatingOpen] = useState(false);

  const scrollToProductGrid = () => {
    window.requestAnimationFrame(() => {
      productGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  useEffect(() => {
    const q = searchParams.get('q') || '';
    const sub = searchParams.get('sub') || '';
    const cat = searchParams.get('category') || 'all';
    const gen = searchParams.get('gender') || 'all';
    const flt = searchParams.get('filter') || 'all';
    const mp = Number(searchParams.get('maxPrice'));
    const md = Number(searchParams.get('minDiscount'));
    const srt = searchParams.get('sort') as SortOption | null;

    setQueryText(q);
    setSubCategoryTitle(sub);
    setSelectedCategory(cat);
    setSelectedSubCategory(sub || 'all');
    setSelectedGender(gen);
    setCollectionFilter(flt);
    if (mp > 0) setMaxPrice(mp);
    else if (!searchParams.has('maxPrice')) setMaxPrice(100000);
    if (md > 0) setMinDiscount(md);
    else if (!searchParams.has('minDiscount')) setMinDiscount(0);
    if (srt && SORT_LABELS[srt]) setSortBy(srt);
    setVisibleCount(PAGE_SIZE);
  }, [searchParams]);

  // Only show categories with > 0 products
  const nonEmptyCategories = useMemo(
    () => categories.filter((c) => (c.productCount ?? 0) > 0),
    [categories]
  );

  const activeCategoryObj = useMemo(
    () =>
      nonEmptyCategories.find(
        (c) =>
          c.id.toLowerCase() === selectedCategory.toLowerCase() ||
          c.slug.toLowerCase() === selectedCategory.toLowerCase() ||
          c.name.trim().toLowerCase() === selectedCategory.trim().toLowerCase()
      ),
    [nonEmptyCategories, selectedCategory]
  );

  const matchesActiveParentCategory = (p: (typeof products)[number]) => {
    if (selectedCategory === 'all') return true;
    const targetSlug = (activeCategoryObj?.id || slugify(selectedCategory)).toLowerCase();
    const targetName = (activeCategoryObj?.name || selectedCategory).trim().toLowerCase();
    const pCatId = (p.categoryId || '').trim().toLowerCase();
    const pParentName = (p.parentCategory || '').trim().toLowerCase();
    return (
      pCatId === targetSlug ||
      slugify(pParentName) === targetSlug ||
      pParentName === targetName
    );
  };

  const pageHeading =
    (selectedSubCategory !== 'all' ? selectedSubCategory.toUpperCase() : '') ||
    subCategoryTitle ||
    (activeCategoryObj ? activeCategoryObj.name.toUpperCase() : '') ||
    (queryText ? `"${queryText}"` : 'ALL PRODUCTS');

  useDocumentSeo({
    title: `${pageHeading} — Zeenkart`,
    description: `Shop ${pageHeading} at direct supplier prices with Free Delivery, 100% Secure Online Checkout, and 7 Days Easy Return on Zeenkart.`,
  });

  // Dynamic sub-categories with product counts from `category`
  const availableSubCategories = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const p of products) {
      if (!matchesActiveParentCategory(p)) {
        continue;
      }
      const subRaw = (p.category || p.categoryName || '').trim();
      if (!subRaw) continue;
      const subKey = subRaw.toLowerCase();
      const existing = counts.get(subKey);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(subKey, { name: subRaw, count: 1 });
      }
    }
    return Array.from(counts.values())
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [products, selectedCategory, activeCategoryObj]);

  const brandNames = useMemo(() => {
    const set = new Set<string>();
    brands.forEach((b) => set.add(b.name));
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort();
  }, [brands, products]);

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
    const subTarget = selectedSubCategory.trim().toLowerCase();

    const list = products.filter((p) => {
      if (!matchesActiveParentCategory(p)) return false;
      if (selectedSubCategory !== 'all') {
        const pSub = (p.category || p.categoryName || '').trim().toLowerCase();
        if (pSub !== subTarget && slugify(pSub) !== slugify(subTarget)) {
          return false;
        }
      }
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      const sellingPrice = p.sellingPrice ?? p.salePrice;
      const regularPrice = p.regularPrice ?? p.price;
      if (maxPrice < 100000 && sellingPrice > maxPrice) return false;
      if (minDiscount > 0 && getDiscountPercent(regularPrice, sellingPrice) < minDiscount) return false;
      if (minRating > 0 && (p.rating || 0) < minRating) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (selectedGender !== 'all') {
        const genderSpec = p.specifications
          ?.find((s) => s.label.toLowerCase() === 'gender')
          ?.value?.toLowerCase();
        const hay = `${p.name} ${p.categoryName} ${p.parentCategory || ''} ${p.tags || ''} ${genderSpec || ''}`.toLowerCase();
        if (
          selectedGender === 'Women' &&
          !hay.includes('women') &&
          !hay.includes('saree') &&
          !hay.includes('kurti') &&
          !hay.includes('gown')
        ) {
          return false;
        }
        if (selectedGender === 'Men' && (!hay.includes('men') || hay.includes('women'))) {
          return false;
        }
        if (selectedGender === 'Kids' && !hay.includes('kids')) {
          return false;
        }
      }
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
        const matchesQuery =
          p.name.toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q) ||
          (p.parentCategory || '').toLowerCase().includes(q) ||
          (p.tags || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }
      return true;
    });

    if (sortBy === 'recommended') {
      return list;
    }

    return [...list].sort((a, b) => {
      const priceA = a.sellingPrice ?? a.salePrice;
      const priceB = b.sellingPrice ?? b.salePrice;
      const mrpA = a.regularPrice ?? a.price;
      const mrpB = b.regularPrice ?? b.price;
      switch (sortBy) {
        case 'popularity':
          return (b.reviewCount || 0) - (a.reviewCount || 0);
        case 'price_asc':
          return priceA - priceB;
        case 'price_desc':
          return priceB - priceA;
        case 'newest':
          return (b.newArrival ? 1 : 0) - (a.newArrival ? 1 : 0);
        case 'discount':
          return getDiscountPercent(mrpB, priceB) - getDiscountPercent(mrpA, priceA);
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        default:
          return 0;
      }
    });
  }, [
    products,
    queryText,
    selectedCategory,
    selectedSubCategory,
    activeCategoryObj,
    selectedGender,
    selectedBrand,
    selectedVariantOpt,
    maxPrice,
    minDiscount,
    minRating,
    inStockOnly,
    collectionFilter,
    sortBy,
  ]);

  const resetFilters = (shouldScroll = true) => {
    setQueryText('');
    setSubCategoryTitle('');
    setSelectedCategory('all');
    setSelectedSubCategory('all');
    setSelectedGender('all');
    setCollectionFilter('all');
    setSelectedBrand('all');
    setSelectedVariantOpt('all');
    setMaxPrice(100000);
    setMinDiscount(0);
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('recommended');
    setVisibleCount(PAGE_SIZE);
    setSearchParams({});
    if (shouldScroll) {
      scrollToProductGrid();
    }
  };

  const handleSelectParentCategory = (catId: string, shouldScroll = true) => {
    setSelectedCategory(catId);
    setSelectedSubCategory('all');
    setSubCategoryTitle('');
    setVisibleCount(PAGE_SIZE);
    if (shouldScroll) {
      scrollToProductGrid();
    }
  };

  const handleSelectSubCategory = (subName: string, shouldScroll = true) => {
    setSelectedSubCategory(subName);
    setSubCategoryTitle(subName === 'all' ? '' : subName);
    setVisibleCount(PAGE_SIZE);
    if (shouldScroll) {
      scrollToProductGrid();
    }
  };

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedSubCategory !== 'all' ? 1 : 0) +
    (selectedGender !== 'all' ? 1 : 0) +
    (collectionFilter !== 'all' ? 1 : 0) +
    (selectedBrand !== 'all' ? 1 : 0) +
    (selectedVariantOpt !== 'all' ? 1 : 0) +
    (maxPrice < 100000 ? 1 : 0) +
    (minDiscount > 0 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0 || queryText.trim() !== '';

  const filterPanel = (
    <div className="space-y-6">
      {/* Parent Categories */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
          Parent Categories ({nonEmptyCategories.length})
        </h3>
        <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => resetFilters(true)}
            className={`w-full flex items-center justify-between text-left px-3 py-2 text-xs font-bold rounded-lg transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#9F2089] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>All Products</span>
            <span className="tabular-nums opacity-80">({products.length})</span>
          </button>
          {nonEmptyCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectParentCategory(cat.id, true)}
              className={`w-full flex items-center justify-between text-left px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#9F2089] text-white font-bold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="tabular-nums opacity-80 ml-1">({cat.productCount ?? 0})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sub-Categories */}
      {availableSubCategories.length > 0 && (
        <div className="pt-5 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            Sub-Categories ({availableSubCategories.length})
          </h3>
          <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => handleSelectSubCategory('all', true)}
              className={`w-full flex items-center justify-between text-left px-3 py-1.5 text-xs font-semibold rounded-lg ${
                selectedSubCategory === 'all'
                  ? 'bg-[#FDF2F8] text-[#9F2089] font-bold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>All Sub-Categories</span>
              <span className="tabular-nums">
                ({availableSubCategories.reduce((acc, s) => acc + s.count, 0)})
              </span>
            </button>
            {availableSubCategories.map((sub) => (
              <button
                key={sub.name}
                type="button"
                onClick={() => handleSelectSubCategory(sub.name, true)}
                className={`w-full flex items-center justify-between text-left px-3 py-1.5 text-xs rounded-lg ${
                  selectedSubCategory.toLowerCase() === sub.name.toLowerCase()
                    ? 'bg-[#FDF2F8] text-[#9F2089] font-bold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{sub.name}</span>
                <span className="tabular-nums ml-1">({sub.count})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Gender */}
      <div className="pt-5 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Gender</h3>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'Women', 'Men', 'Kids'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setSelectedGender(g);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                selectedGender === g
                  ? 'bg-[#FDF2F8] border-[#9F2089] text-[#9F2089] font-bold'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {g === 'all' ? 'All' : g}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="pt-5 border-t border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Price Range</h3>
          <span className="text-xs font-bold text-[#9F2089] tabular-nums">
            {maxPrice >= 100000
              ? 'All Prices'
              : `Up to ${formatCurrency(maxPrice, settings.currencySymbol)}`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {PRICE_BUCKETS.map((bucket) => (
            <button
              key={bucket.label}
              type="button"
              onClick={() => {
                setMaxPrice(bucket.max);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                maxPrice === bucket.max
                  ? 'bg-[#FDF2F8] border-[#9F2089] text-[#9F2089] font-bold'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              {bucket.label}
            </button>
          ))}
        </div>
        <input
          type="range"
          min={199}
          max={100000}
          step={200}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setVisibleCount(PAGE_SIZE);
          }}
          className="w-full accent-[#9F2089]"
        />
      </div>

      {/* Discount */}
      <div className="pt-5 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
          Discount
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {DISCOUNT_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                setMinDiscount(opt.min);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                minDiscount === opt.min
                  ? 'bg-[#9F2089] border-[#9F2089] text-white font-bold'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Rating */}
      <div className="pt-5 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
          Customer Rating
        </h3>
        <div className="space-y-1">
          {RATING_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                setMinRating(opt.min);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`w-full text-left px-3 py-1.5 text-xs rounded-lg flex items-center gap-1.5 transition-colors ${
                minRating === opt.min
                  ? 'bg-[#FDF2F8] text-[#9F2089] font-bold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {opt.min > 0 && <Star className="w-3.5 h-3.5 fill-[#038D63] text-[#038D63]" />}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size / Color / Variant */}
      {variantOptions.length > 0 && (
        <div className="pt-5 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            Size / Variant
          </h3>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedVariantOpt('all');
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                selectedVariantOpt === 'all'
                  ? 'bg-[#9F2089] border-[#9F2089] text-white'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              Any
            </button>
            {variantOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setSelectedVariantOpt(opt);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border max-w-full truncate ${
                  selectedVariantOpt === opt
                    ? 'bg-[#9F2089] border-[#9F2089] text-white'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Brands */}
      <div className="pt-5 border-t border-slate-200">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Brand</h3>
        <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setSelectedBrand('all');
              setVisibleCount(PAGE_SIZE);
            }}
            className={`w-full text-left px-3 py-1.5 text-xs rounded-lg ${
              selectedBrand === 'all'
                ? 'bg-[#FDF2F8] text-[#9F2089] font-bold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            All Brands
          </button>
          {brandNames.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => {
                setSelectedBrand(brand);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`w-full text-left px-3 py-1.5 text-xs rounded-lg ${
                selectedBrand === brand
                  ? 'bg-[#FDF2F8] text-[#9F2089] font-bold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={() => resetFilters(true)}
          className="w-full py-2.5 text-xs font-bold text-rose-600 border border-rose-200 bg-rose-50 rounded-xl hover:bg-rose-100"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-[#F4F5F7] min-h-screen pb-10">
      {/* Subcategory Header Bar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 h-12 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="p-1.5 -ml-1 text-slate-700 hover:bg-slate-100 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900 truncate">
            {pageHeading}
          </h1>
          <span className="hidden sm:inline-block text-xs text-slate-400 tabular-nums">
            ({filteredProducts.length.toLocaleString('en-IN')} items)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/wishlist"
            className="relative p-1.5 text-slate-700 hover:text-[#9F2089]"
            aria-label="Wishlist"
          >
            <Heart className="w-5 h-5 text-rose-500" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[#9F2089] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="relative p-1.5 text-slate-700 hover:text-[#9F2089]"
            aria-label="Cart"
          >
            <ShoppingCart className="w-5 h-5 text-[#9F2089]" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[#9F2089] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 4-Pill Filter Bar: [↑↓ Sort] [Price ∨] [Rating ∨] [Filters] */}
      <div className="sticky top-14 sm:top-16 z-20 bg-white border-b border-slate-200 px-2 sm:px-6 lg:px-8 py-2 shadow-2xs">
        <div className="max-w-7xl mx-auto grid grid-cols-4 gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileSortOpen(true)}
            className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold ${
              sortBy !== 'recommended'
                ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="truncate">Sort</span>
          </button>

          <button
            type="button"
            onClick={() => setMobilePriceOpen(true)}
            className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold ${
              maxPrice < 100000
                ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <span className="truncate">{maxPrice < 100000 ? `≤₹${maxPrice}` : 'Price'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setMobileRatingOpen(true)}
            className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold ${
              minRating > 0
                ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <span className="truncate">{minRating > 0 ? `${minRating}★+` : 'Rating'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold ${
              activeFilterCount > 0
                ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="truncate">Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 text-[10px] font-bold bg-[#9F2089] text-white rounded-full">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div ref={productGridRef} className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 pt-3 scroll-mt-20">
        {/* Top Dynamic Parent Category Tabs & Sub-Category Pills + Instant Search */}
        <div className="mb-3 bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Instant search by product name, category, parentCategory, or tags..."
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#9F2089]"
              />
              {queryText && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryText('');
                    setVisibleCount(PAGE_SIZE);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="shop-sort-select" className="text-xs font-semibold text-slate-500">
                Sort:
              </label>
              <select
                id="shop-sort-select"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortOption);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:border-[#9F2089]"
              >
                <option value="recommended">Relevance</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Customer Ratings</option>
                <option value="discount">Biggest Discount</option>
              </select>
            </div>
          </div>

          {/* Parent Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => resetFilters(true)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold border transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#9F2089] text-white border-[#9F2089]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#9F2089]'
              }`}
            >
              All Products ({products.length})
            </button>
            {nonEmptyCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectParentCategory(cat.id, true)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold border transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#9F2089] text-white border-[#9F2089]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#9F2089]'
                }`}
              >
                {cat.name} ({cat.productCount ?? 0})
              </button>
            ))}
          </div>

          {/* Sub-Category Filters */}
          {availableSubCategories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100">
              <span className="text-[11px] font-semibold text-slate-400 shrink-0 mr-1">
                Sub-category:
              </span>
              <button
                type="button"
                onClick={() => handleSelectSubCategory('all', true)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                  selectedSubCategory === 'all'
                    ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-pink-200'
                }`}
              >
                All ({availableSubCategories.reduce((acc, s) => acc + s.count, 0)})
              </button>
              {availableSubCategories.map((sub) => (
                <button
                  key={sub.name}
                  type="button"
                  onClick={() => handleSelectSubCategory(sub.name, true)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                    selectedSubCategory.toLowerCase() === sub.name.toLowerCase()
                      ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-pink-200'
                  }`}
                >
                  {sub.name} ({sub.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {selectedCategory !== 'all' && activeCategoryObj && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSubCategory('all');
                  setVisibleCount(PAGE_SIZE);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[#FDF2F8] text-[#9F2089] border border-pink-200 rounded-full"
              >
                {activeCategoryObj.name}
                <X className="w-3 h-3" />
              </button>
            )}
            {selectedSubCategory !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSubCategory('all');
                  setVisibleCount(PAGE_SIZE);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[#FDF2F8] text-[#9F2089] border border-pink-200 rounded-full"
              >
                {selectedSubCategory}
                <X className="w-3 h-3" />
              </button>
            )}
            {selectedGender !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedGender('all');
                  setVisibleCount(PAGE_SIZE);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[#FDF2F8] text-[#9F2089] border border-pink-200 rounded-full"
              >
                {selectedGender}
                <X className="w-3 h-3" />
              </button>
            )}
            {maxPrice < 100000 && (
              <button
                type="button"
                onClick={() => {
                  setMaxPrice(100000);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[#FDF2F8] text-[#9F2089] border border-pink-200 rounded-full"
              >
                Under {formatCurrency(maxPrice)}
                <X className="w-3 h-3" />
              </button>
            )}
            {minRating > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMinRating(0);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[#FDF2F8] text-[#9F2089] border border-pink-200 rounded-full"
              >
                {minRating}★ &amp; Up
                <X className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => resetFilters(true)}
              className="text-xs font-bold text-[#9F2089] hover:underline ml-1"
            >
              Reset All
            </button>
          </div>
        )}

        {/* Main Content Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sticky top-28">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#9F2089]" />
                  Filters
                </h2>
                {activeFilterCount > 0 && (
                  <span className="text-xs font-bold text-[#9F2089]">
                    {activeFilterCount} applied
                  </span>
                )}
              </div>
              {filterPanel}
            </div>
          </aside>

          {/* Product Grid (24 Products Per Page) */}
          <div className="lg:col-span-9">
            {loadingCatalog ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
                <EmptyState
                  title="No matching products found"
                  description="Try clearing some filters or explore one of our popular categories on Zeenkart."
                  action={
                    <div className="space-y-4">
                      <div className="flex flex-wrap justify-center gap-2">
                        {POPULAR_SEARCHES.slice(0, 6).map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              resetFilters(false);
                              setQueryText(term);
                            }}
                            className="px-3 py-1.5 text-xs font-semibold rounded-full border border-pink-200 bg-[#FDF2F8] text-[#9F2089]"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => resetFilters(true)}
                        className="px-5 py-2.5 bg-[#9F2089] text-white text-sm font-bold rounded-xl hover:bg-[#7A1668]"
                      >
                        Show All Products ({products.length})
                      </button>
                    </div>
                  }
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-4">
                  {filteredProducts.slice(0, visibleCount).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {filteredProducts.length > visibleCount && (
                  <div className="mt-8 text-center space-y-2">
                    <p className="text-xs font-medium text-slate-500 tabular-nums">
                      Showing {Math.min(visibleCount, filteredProducts.length).toLocaleString('en-IN')} of{' '}
                      {filteredProducts.length.toLocaleString('en-IN')} products
                    </p>
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                      className="px-6 py-3 text-xs sm:text-sm font-bold border-2 border-[#9F2089] text-[#9F2089] bg-white rounded-xl hover:bg-[#FDF2F8]"
                    >
                      Load More Products (+{Math.min(PAGE_SIZE, filteredProducts.length - visibleCount)})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sort Bottom Sheet */}
      {mobileSortOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center"
          onClick={() => setMobileSortOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Sort By</h2>
              <button
                type="button"
                onClick={() => setMobileSortOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 divide-y divide-slate-100">
              {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSortBy(key);
                    setMobileSortOpen(false);
                  }}
                  className={`w-full text-left px-3 py-3 text-sm flex items-center justify-between ${
                    sortBy === key ? 'font-bold text-[#9F2089]' : 'text-slate-700'
                  }`}
                >
                  <span>{SORT_LABELS[key]}</span>
                  {sortBy === key && <span className="w-2.5 h-2.5 rounded-full bg-[#9F2089]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Price Quick Bottom Sheet */}
      {mobilePriceOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center"
          onClick={() => setMobilePriceOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Select Price Range</h2>
              <button
                type="button"
                onClick={() => setMobilePriceOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {PRICE_BUCKETS.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => {
                    setMaxPrice(b.max);
                    setMobilePriceOpen(false);
                  }}
                  className={`rounded-xl border py-3 px-3 text-xs font-bold ${
                    maxPrice === b.max
                      ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Rating Quick Bottom Sheet */}
      {mobileRatingOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center"
          onClick={() => setMobileRatingOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Customer Rating</h2>
              <button
                type="button"
                onClick={() => setMobileRatingOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {RATING_OPTIONS.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => {
                    setMinRating(r.min);
                    setMobileRatingOpen(false);
                  }}
                  className={`rounded-xl border py-3 px-3 text-xs font-bold ${
                    minRating === r.min
                      ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full Filters Bottom Sheet */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[85vh] bg-white rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5 flex-1">{filterPanel}</div>
            <div className="p-4 border-t border-slate-100 bg-white flex gap-3">
              <button
                type="button"
                onClick={() => resetFilters()}
                className="flex-1 py-2.5 text-xs font-bold border border-slate-300 text-slate-700 rounded-xl"
              >
                Clear Filter
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 py-2.5 text-xs font-bold bg-[#9F2089] text-white rounded-xl"
              >
                Done ({filteredProducts.length} Products)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
