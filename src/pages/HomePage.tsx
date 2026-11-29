import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  Grid2X2,
  IndianRupee,
  Mic,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/storefront/ProductCard';
import { ProductCardSkeleton, SafeImage } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { subscribeNewsletter } from '../services/storeService';
import { formatCurrency, getDiscountPercent } from '../utils/format';

type HomeSortOption = 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'discount';

const PAGE_SIZE = 24;

export function HomePage() {
  const {
    products,
    categories,
    recentlyViewedIds,
    settings,
    loadingCatalog,
    setEasyReturnModalOpen,
    t,
  } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const feedSectionRef = useRef<HTMLElement>(null);

  const [sortBy, setSortBy] = useState<HomeSortOption>('relevance');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [instantSearch, setInstantSearch] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<number>(100000);
  const [minRating, setMinRating] = useState<number>(0);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  const [activeSheet, setActiveSheet] = useState<'sort' | 'category' | 'price' | 'filters' | null>(
    null
  );

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  useDocumentSeo({
    title:
      settings.seoTitle ||
      'Zeenkart — Smart Indian Shopping for Audio, Smart Watches, Mobile & Car Accessories',
    description: settings.seoDescription || settings.tagline,
  });

  // Deduplicated parent categories (each parentCategory strictly once, ordered cleanly)
  const uniqueCategories = useMemo(() => {
    const seen = new Set<string>();
    return categories.filter((cat) => {
      const key = (cat.slug || cat.name || '').trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [categories]);

  // Maha Price Drops: pick strictly 1 lowest-price deal per UNIQUE parentCategory so no category repeats!
  const uniqueFlashDeals = useMemo(() => {
    if (products.length === 0) return [];
    const sorted = [...products]
      .filter((p) => (p.sellingPrice ?? p.salePrice) > 0 && p.images?.[0])
      .sort((a, b) => (a.sellingPrice ?? a.salePrice) - (b.sellingPrice ?? b.salePrice));

    const pickedByCat = new Map<string, (typeof products)[number]>();
    for (const p of sorted) {
      const catKey = (p.categoryId || p.parentCategory || 'general').toLowerCase();
      if (catKey === 'uncategorized') continue;
      if (!pickedByCat.has(catKey)) {
        pickedByCat.set(catKey, p);
      }
      if (pickedByCat.size >= 10) break;
    }

    return Array.from(pickedByCat.values()).map((p) => ({
      id: p.id,
      title: p.name,
      categoryLabel: p.parentCategory || p.category || 'Deal',
      price: p.sellingPrice ?? p.salePrice,
      image: p.images?.[0] || '',
      link: `/product/${p.slug}`,
    }));
  }, [products]);

  // Dynamic sub-categories ONLY for the actively selected parentCategory
  const activeCategorySubList = useMemo(() => {
    if (selectedCategory === 'all') return [];
    const counts = new Map<string, number>();
    for (const p of products) {
      if (p.categoryId !== selectedCategory) continue;
      const sub = (p.category || p.categoryName || '').trim();
      if (!sub) continue;
      counts.set(sub, (counts.get(sub) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [products, selectedCategory]);

  const activeCategoryObj = useMemo(
    () => uniqueCategories.find((c) => c.id === selectedCategory) || null,
    [uniqueCategories, selectedCategory]
  );

  const filteredFeedProducts = useMemo(() => {
    const q = instantSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (
        selectedSubCategory !== 'all' &&
        (p.category || p.categoryName || '').toLowerCase() !== selectedSubCategory.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const matchesSearch =
          p.name.toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q) ||
          (p.parentCategory || '').toLowerCase().includes(q) ||
          (p.tags || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }
      const sellingPrice = p.sellingPrice ?? p.salePrice;
      if (sellingPrice > maxPrice) return false;
      if (minRating > 0 && (p.rating || 0) < minRating) return false;
      return true;
    });

    if (sortBy === 'relevance') {
      return list;
    }

    return [...list].sort((a, b) => {
      const priceA = a.sellingPrice ?? a.salePrice;
      const priceB = b.sellingPrice ?? b.salePrice;
      const mrpA = a.regularPrice ?? a.price;
      const mrpB = b.regularPrice ?? b.price;
      switch (sortBy) {
        case 'price_asc':
          return priceA - priceB;
        case 'price_desc':
          return priceB - priceA;
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        case 'discount':
          return getDiscountPercent(mrpB, priceB) - getDiscountPercent(mrpA, priceA);
        default:
          return 0;
      }
    });
  }, [products, selectedCategory, selectedSubCategory, instantSearch, maxPrice, minRating, sortBy]);

  const paginatedFeedProducts = useMemo(
    () => filteredFeedProducts.slice(0, visibleCount),
    [filteredFeedProducts, visibleCount]
  );

  const recentlyViewedProducts = useMemo(() => {
    if (!recentlyViewedIds.length) return [];
    return recentlyViewedIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is (typeof products)[number] => Boolean(p))
      .slice(0, 4);
  }, [recentlyViewedIds, products]);

  const handleSelectHomeCategory = (catId: string) => {
    setSelectedCategory(catId);
    setSelectedSubCategory('all');
    setVisibleCount(PAGE_SIZE);
    feedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setSelectedSubCategory('all');
    setInstantSearch('');
    setMaxPrice(100000);
    setMinRating(0);
    setSortBy('relevance');
    setVisibleCount(PAGE_SIZE);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmittingNews(true);
    try {
      await subscribeNewsletter(email);
      setNewsletterEmail('');
      showToast('Subscribed to Zeenkart Maha Sale alerts!', 'success');
    } catch {
      showToast('Could not complete subscription right now.', 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  const activeFiltersCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedSubCategory !== 'all' ? 1 : 0) +
    (instantSearch.trim() ? 1 : 0) +
    (maxPrice < 100000 ? 1 : 0) +
    (minRating > 0 ? 1 : 0);

  return (
    <div className="bg-[#F4F5F7] min-h-screen pb-10">
      {/* 1. CLEAN 3-BADGE TRUST BAR (No COD — Prepaid Online Only) */}
      <section className="bg-white px-3 py-2.5 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-3 divide-x divide-pink-200/80 rounded-xl bg-[#FDF2F8] border border-pink-200/70 py-2.5 px-1">
            <button
              type="button"
              onClick={() => setEasyReturnModalOpen(true)}
              className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1.5 text-center sm:text-left hover:opacity-85 transition-opacity"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#9F2089] shadow-2xs">
                <RotateCcw className="h-3.5 w-3.5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold leading-snug text-slate-900">
                {t('7 Days Easy Return', '7 दिन आसान रिटर्न')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEasyReturnModalOpen(true)}
              className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1.5 text-center sm:text-left hover:opacity-85 transition-opacity"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#038D63] shadow-2xs">
                <ShieldCheck className="h-3.5 w-3.5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold leading-snug text-slate-900">
                {t('100% Secure Online Pay', '100% सुरक्षित ऑनलाइन पेमेंट')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEasyReturnModalOpen(true)}
              className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1.5 text-center sm:text-left hover:opacity-85 transition-opacity"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#9F2089] shadow-2xs">
                <Tag className="h-3.5 w-3.5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold leading-snug text-slate-900">
                {t('Lowest Wholesale Prices', 'सबसे कम कीमत')}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. SINGLE CLEAN "SHOP BY CATEGORY" STRIP (Each Category Strictly ONCE) */}
      <section className="bg-white py-4 px-3 sm:px-6 lg:px-8 border-b border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                {t('Shop by Category', 'कैटेगरी के अनुसार खरीदें')}
              </h2>
              <p className="text-[11px] text-slate-500">
                {t(
                  `Browse ${uniqueCategories.length} categories across ${products.length.toLocaleString('en-IN')} products`,
                  `${uniqueCategories.length} कैटेगरी में ${products.length.toLocaleString('en-IN')} प्रोडक्ट्स देखें`
                )}
              </p>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#9F2089] hover:underline shrink-0"
            >
              {t('All Categories', 'सभी कैटेगरी')}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex items-start gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-1.5">
            {/* All Products Tile */}
            <button
              type="button"
              onClick={() => handleSelectHomeCategory('all')}
              className="group flex flex-col items-center text-center w-[76px] sm:w-[92px] shrink-0"
            >
              <div
                className={`w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-2xl flex items-center justify-center transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-[#9F2089] text-white ring-2 ring-[#9F2089] ring-offset-2 shadow-sm'
                    : 'bg-[#FDF2F8] border border-pink-200 text-[#9F2089] group-hover:border-[#9F2089]'
                }`}
              >
                <Grid2X2 className="w-7 h-7 stroke-[2.2]" />
              </div>
              <span
                className={`mt-2 text-[11px] font-bold leading-tight line-clamp-2 ${
                  selectedCategory === 'all'
                    ? 'text-[#9F2089]'
                    : 'text-slate-800 group-hover:text-[#9F2089]'
                }`}
              >
                {t('All Products', 'सभी प्रोडक्ट्स')}
              </span>
              <span className="text-[10px] text-slate-400 font-medium tabular-nums mt-0.5">
                {products.length.toLocaleString('en-IN')}
              </span>
            </button>

            {/* Each Unique Parent Category Shown Strictly ONCE */}
            {uniqueCategories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectHomeCategory(cat.id)}
                  className="group flex flex-col items-center text-center w-[76px] sm:w-[92px] shrink-0"
                >
                  <div
                    className={`w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-2xl overflow-hidden bg-slate-50 transition-all ${
                      isSelected
                        ? 'ring-2 ring-[#9F2089] ring-offset-2 shadow-sm border border-[#9F2089]'
                        : 'border border-slate-200 group-hover:border-[#9F2089]'
                    }`}
                  >
                    <SafeImage
                      src={cat.image}
                      alt={cat.name}
                      loading="lazy"
                      optimizeWidth={180}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span
                    className={`mt-2 text-[11px] font-bold leading-tight line-clamp-2 ${
                      isSelected
                        ? 'text-[#9F2089]'
                        : 'text-slate-800 group-hover:text-[#9F2089]'
                    }`}
                  >
                    {cat.name}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium tabular-nums mt-0.5">
                    {cat.productCount ?? 0} items
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. MAHA PRICE DROPS — 1 BEST DEAL PER UNIQUE CATEGORY (No Repeated Category Labels) */}
      {uniqueFlashDeals.length > 0 && (
        <section className="bg-[#230820] text-white py-3.5 px-3 sm:px-6 lg:px-8 border-b border-[#9F2089]/30">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#230820] shrink-0">
                  <Sparkles className="h-3 w-3" />
                  {t('Maha Price Drops', 'महा प्राइस ड्रॉप')}
                </span>
                <span className="text-xs font-semibold text-pink-100 truncate">
                  {t('Best Lowest-Price Pick From Every Department', 'हर कैटेगरी की सबसे कम कीमत')}
                </span>
              </div>
              <Link
                to="/shop?sort=price_asc"
                className="text-xs font-bold text-amber-300 hover:underline flex items-center gap-0.5 shrink-0"
              >
                {t('View All', 'सभी देखें')} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1">
              {uniqueFlashDeals.map((deal) => (
                <Link
                  key={deal.id}
                  to={deal.link}
                  className="group relative w-28 sm:w-36 shrink-0 rounded-xl bg-white/10 p-2 border border-white/15 hover:border-amber-300 transition-all flex flex-col"
                >
                  <div className="w-full aspect-square rounded-lg overflow-hidden bg-white">
                    <SafeImage
                      src={deal.image}
                      alt={deal.title}
                      loading="lazy"
                      optimizeWidth={240}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="-mt-3 relative z-10 self-center rounded-md bg-gradient-to-r from-[#9F2089] to-[#C026D3] px-2.5 py-0.5 text-xs font-extrabold text-white shadow-sm tabular-nums border border-pink-300/40">
                    {formatCurrency(deal.price, settings.currencySymbol)}
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold text-white line-clamp-1 text-center">
                    {deal.title}
                  </p>
                  <p className="text-[10px] text-amber-200/90 truncate text-center">
                    {deal.categoryLabel}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. PROMOTIONAL BANNER STRIP (Aligned With Actual Catalog) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-2">
        <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-[#230820] via-[#4A0E4E] to-[#9F2089] text-white p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <span className="inline-block rounded bg-amber-300 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#230820]">
              Zeenkart Direct · Wholesale Value
            </span>
            <h1 className="mt-1.5 text-lg sm:text-2xl font-extrabold tracking-tight leading-snug">
              {t(
                'Up to 70% Off on Earbuds, Smart Watches, Power Banks & Tech Accessories',
                'ईयरबड्स, स्मार्ट वॉच, पावर बैंक और एक्सेसरीज़ पर 70% तक की छूट'
              )}
            </h1>
            <p className="mt-1 text-xs text-pink-100/95">
              {t(
                'Use code ZEEN10 at checkout · Free Delivery, Official GST Bill & 7 Days Easy Returns',
                'कोड ZEEN10 का उपयोग करें · फ्री डिलीवरी, GST बिल और 7 दिन आसान रिटर्न'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/shop"
              className="rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#9F2089] shadow-xs hover:bg-pink-50 transition-colors"
            >
              {t('Explore All Deals', 'सभी डील्स देखें')}
            </Link>
          </div>
        </div>
      </section>

      {/* 5. "PRODUCTS FOR YOU" FEED WITH CLEAN SUB-CATEGORY & FILTER CONTROLS */}
      <section ref={feedSectionRef} className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 mt-3 scroll-mt-16">
        <div className="bg-white sm:rounded-t-2xl border-t sm:border border-slate-200 px-3 sm:px-5 pt-4 pb-3 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
                {activeCategoryObj ? activeCategoryObj.name : t('Products For You', 'आपके लिए प्रोडक्ट्स')}
              </h2>
              <span className="rounded-full bg-[#FDF2F8] border border-pink-200 px-2.5 py-0.5 text-xs font-bold text-[#9F2089] tabular-nums">
                {filteredFeedProducts.length.toLocaleString('en-IN')} Products
              </span>
              {activeCategoryObj && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedSubCategory('all');
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                >
                  Clear Category <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="search"
                value={instantSearch}
                onChange={(e) => {
                  setInstantSearch(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder={t(
                  'Search earbuds, watch, cable, charger...',
                  'ईयरबड्स, वॉच, केबल, चार्जर खोजें...'
                )}
                className="w-full sm:w-64 px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#9F2089]"
              />
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-bold text-[#9F2089] hover:underline whitespace-nowrap shrink-0"
                >
                  {t('Reset', 'रीसेट')}
                </button>
              )}
            </div>
          </div>

          {/* Sub-Category Filter Pills — shown ONLY when a parent category is selected & has multiple sub-categories */}
          {activeCategorySubList.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100">
              <span className="text-[11px] font-semibold text-slate-400 shrink-0 mr-1">
                Sub-category:
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedSubCategory('all');
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                  selectedSubCategory === 'all'
                    ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-pink-200'
                }`}
              >
                All ({activeCategorySubList.reduce((acc, s) => acc + s.count, 0)})
              </button>
              {activeCategorySubList.map((sub) => (
                <button
                  key={sub.name}
                  type="button"
                  onClick={() => {
                    setSelectedSubCategory(sub.name);
                    setVisibleCount(PAGE_SIZE);
                  }}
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

        {/* Sticky 4-Button Filter Bar: [Sort] [Category] [Price] [Filters] */}
        <div className="sticky top-14 sm:top-16 z-20 bg-white border-y sm:border-x border-slate-200 px-2 sm:px-5 py-2 shadow-2xs">
          <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setActiveSheet('sort')}
              className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold transition-colors ${
                sortBy !== 'relevance'
                  ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-pink-200'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{t('Sort', 'सॉर्ट')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('category')}
              className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold transition-colors ${
                selectedCategory !== 'all'
                  ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-pink-200'
              }`}
            >
              <span className="truncate">
                {activeCategoryObj ? activeCategoryObj.name : t('Category', 'कैटेगरी')}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('price')}
              className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold transition-colors ${
                maxPrice < 100000
                  ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-pink-200'
              }`}
            >
              <IndianRupee className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">
                {maxPrice < 100000 ? `≤₹${maxPrice}` : t('Price', 'कीमत')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('filters')}
              className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold transition-colors ${
                activeFiltersCount > 0
                  ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-pink-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{t('Filters', 'फ़िल्टर')}</span>
              {activeFiltersCount > 0 && (
                <span className="ml-0.5 rounded-full bg-[#9F2089] px-1.5 text-[10px] font-bold text-white">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* 2-Column Mobile / 4-Column Desktop Product Grid (24 Products Per Batch) */}
        <div className="px-2 sm:px-0 pt-3">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {loadingCatalog
              ? Array.from({ length: 12 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : paginatedFeedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
          </div>

          {!loadingCatalog && visibleCount < filteredFeedProducts.length && (
            <div className="mt-7 flex flex-col items-center justify-center gap-2">
              <p className="text-xs font-medium text-slate-500 tabular-nums">
                Showing {paginatedFeedProducts.length.toLocaleString('en-IN')} of{' '}
                {filteredFeedProducts.length.toLocaleString('en-IN')} products
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="rounded-xl bg-[#9F2089] hover:bg-[#7A1668] text-white font-bold text-xs sm:text-sm px-6 py-3 shadow-sm transition-colors"
              >
                Load More Products (+{Math.min(PAGE_SIZE, filteredFeedProducts.length - visibleCount)})
              </button>
            </div>
          )}

          {!loadingCatalog && filteredFeedProducts.length === 0 && (
            <div className="my-6 rounded-2xl bg-white p-8 text-center border border-slate-200">
              <p className="text-sm font-bold text-slate-800">
                No products match your selected filters.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-3 rounded-xl bg-[#9F2089] px-5 py-2 text-xs font-bold text-white"
              >
                Show All Products ({products.length.toLocaleString('en-IN')})
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Recently Viewed Products Strip */}
      {recentlyViewedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-xl font-bold text-slate-900">
              {t('Recently Viewed', 'हाल ही में देखे गए')}
            </h2>
            <Link to="/shop" className="text-xs font-bold text-[#9F2089] hover:underline">
              {t('View All', 'सभी देखें')}
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
            {recentlyViewedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Newsletter Section */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-8">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#9F2089]">
              Zeenkart Deals Club
            </span>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
              Get Early Access to Zeenkart Maha Price Drops
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Subscribe for instant coupon codes, festive sale alerts, and restock notifications.
            </p>
          </div>
          <form
            onSubmit={handleNewsletterSubmit}
            className="w-full lg:w-auto flex flex-col sm:flex-row gap-2 min-w-0 lg:min-w-[380px]"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:bg-white focus:border-[#9F2089]"
            />
            <button
              type="submit"
              disabled={submittingNews}
              className="px-5 py-2.5 bg-[#9F2089] text-white text-sm font-bold rounded-xl hover:bg-[#7A1668] transition-colors"
            >
              {submittingNews ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>

      {/* FLOATING QUICK SEARCH MIC BUTTON (Mobile) */}
      <button
        type="button"
        onClick={() => navigate('/shop')}
        aria-label="Quick search"
        title="Tap to search products"
        className="fixed bottom-18 right-4 z-30 lg:hidden flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#7A1668] to-[#9F2089] text-white shadow-lg shadow-[#9F2089]/40 border-2 border-white active:scale-95"
      >
        <Mic className="h-5 w-5" />
      </button>

      {/* BOTTOM SHEETS FOR [Sort] [Category] [Price] [Filters] */}
      {activeSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
          onClick={() => setActiveSheet(null)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-2xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {activeSheet === 'sort'
                  ? 'Sort Products By'
                  : activeSheet === 'category'
                  ? 'Filter by Category'
                  : activeSheet === 'price'
                  ? 'Select Price Range'
                  : 'Filters'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activeSheet === 'sort' && (
              <div className="mt-3 divide-y divide-slate-100">
                {(
                  [
                    { id: 'relevance', label: 'Relevance (Recommended)' },
                    { id: 'price_asc', label: 'Price: Low to High' },
                    { id: 'price_desc', label: 'Price: High to Low' },
                    { id: 'rating', label: 'Customer Ratings (High to Low)' },
                    { id: 'discount', label: 'Biggest Discount %' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSortBy(item.id);
                      setActiveSheet(null);
                    }}
                    className="flex w-full items-center justify-between py-3 text-left text-sm font-medium text-slate-800"
                  >
                    <span className={sortBy === item.id ? 'font-bold text-[#9F2089]' : ''}>
                      {item.label}
                    </span>
                    <span
                      className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                        sortBy === item.id ? 'border-[#9F2089]' : 'border-slate-300'
                      }`}
                    >
                      {sortBy === item.id && (
                        <span className="h-2.5 w-2.5 rounded-full bg-[#9F2089]" />
                      )}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {activeSheet === 'category' && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedSubCategory('all');
                    setVisibleCount(PAGE_SIZE);
                    setActiveSheet(null);
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold ${
                    selectedCategory === 'all'
                      ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  All Products ({products.length})
                </button>
                {uniqueCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setSelectedSubCategory('all');
                      setVisibleCount(PAGE_SIZE);
                      setActiveSheet(null);
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold truncate ${
                      selectedCategory === cat.id
                        ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {cat.name} ({cat.productCount ?? 0})
                  </button>
                ))}
              </div>
            )}

            {activeSheet === 'price' && (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {[
                  { val: 299, label: 'Under ₹299' },
                  { val: 499, label: 'Under ₹499' },
                  { val: 999, label: 'Under ₹999' },
                  { val: 1999, label: 'Under ₹1,999' },
                  { val: 4999, label: 'Under ₹4,999' },
                  { val: 100000, label: 'Any Price' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => {
                      setMaxPrice(opt.val);
                      setVisibleCount(PAGE_SIZE);
                      setActiveSheet(null);
                    }}
                    className={`rounded-xl border-2 py-3 px-4 text-xs font-bold transition-colors ${
                      maxPrice === opt.val
                        ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                        : 'border-slate-200 text-slate-700 hover:border-pink-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {activeSheet === 'filters' && (
              <div className="mt-4 space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Maximum Price</span>
                    <span className="text-[#9F2089]">
                      {maxPrice >= 100000 ? 'Any Price' : formatCurrency(maxPrice)}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[299, 499, 999, 1999, 100000].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setMaxPrice(p);
                          setVisibleCount(PAGE_SIZE);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          maxPrice === p
                            ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {p === 100000 ? 'Any Price' : `Under ₹${p}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-700">Minimum Customer Rating</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[0, 4.0, 4.3, 4.5].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setMinRating(r);
                          setVisibleCount(PAGE_SIZE);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          minRating === r
                            ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {r === 0 ? 'All Ratings' : `${r}★ & above`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllFilters();
                      setActiveSheet(null);
                    }}
                    className="flex-1 rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-700"
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    className="flex-1 rounded-xl bg-[#9F2089] py-2.5 text-xs font-bold text-white"
                  >
                    Done ({filteredFeedProducts.length} Products)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
