import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  Grid2X2,
  Mic,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/storefront/ProductCard';
import { ProductCardSkeleton, SafeImage } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { subscribeNewsletter } from '../services/storeService';
import { formatCurrency, getDiscountPercent } from '../utils/format';
import { ASSET_IMAGES, FLASH_LOW_PRICE_DEALS } from '../utils/seedData';

type HomeSortOption = 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'discount';

const HOME_SHORTCUT_ICONS = [
  { id: 'all', label: 'Categories', labelHi: 'कैटेगरी', to: '/categories', image: ASSET_IMAGES.heroFestive, isAll: true },
  { id: 'cat_women_clothing', label: 'Kurtis & Dress', labelHi: 'कुर्ती और ड्रेस', to: '/shop?category=cat_women_clothing', image: ASSET_IMAGES.womenFashion },
  { id: 'cat_kids_toys', label: 'Kids & Toys', labelHi: 'किड्स और खिलौने', to: '/shop?category=cat_kids_toys', image: ASSET_IMAGES.heroFestive },
  { id: 'cat_women_western', label: 'Western Wear', labelHi: 'वेस्टर्न वियर', to: '/shop?category=cat_women_western', image: ASSET_IMAGES.womenFashion },
  { id: 'cat_home_kitchen', label: 'Home', labelHi: 'होम डेकोर', to: '/shop?category=cat_home_kitchen', image: ASSET_IMAGES.homeKitchen },
  { id: 'cat_men_clothing', label: 'Men Fashion', labelHi: 'मेन फैशन', to: '/shop?category=cat_men_clothing', image: ASSET_IMAGES.menFashion },
  { id: 'cat_beauty', label: 'Beauty', labelHi: 'ब्यूटी', to: '/shop?category=cat_beauty', image: ASSET_IMAGES.beautySkincare },
  { id: 'cat_footwear', label: 'Footwear', labelHi: 'फुटवियर', to: '/shop?category=cat_footwear', image: ASSET_IMAGES.footwearBags },
  { id: 'cat_jewellery', label: 'Jewellery', labelHi: 'ज्वेलरी', to: '/shop?category=cat_jewellery', image: ASSET_IMAGES.heroFestive },
  { id: 'cat_bags_jewellery', label: 'Bags', labelHi: 'बैग्स', to: '/shop?category=cat_bags_jewellery', image: ASSET_IMAGES.footwearBags },
  { id: 'cat_wireless_mics', label: 'Electronics', labelHi: 'इलेक्ट्रॉनिक्स', to: '/shop?category=cat_wireless_mics', image: ASSET_IMAGES.wirelessMic },
  { id: 'cat_smartwatches', label: 'Watches', labelHi: 'स्मार्टवॉच', to: '/shop?category=cat_smartwatches', image: ASSET_IMAGES.amoledWatch },
  { id: 'cat_books', label: 'Books', labelHi: 'किताबें', to: '/shop?category=cat_books', image: ASSET_IMAGES.creatorTripod },
  { id: 'cat_grocery', label: 'Grocery', labelHi: 'ग्रोसरी', to: '/shop?category=cat_grocery', image: ASSET_IMAGES.homeKitchen },
  { id: 'cat_pet_supplies', label: 'Pet Supplies', labelHi: 'पेट सप्लाई', to: '/shop?category=cat_pet_supplies', image: ASSET_IMAGES.footwearBags },
  { id: 'cat_musical', label: 'Musical', labelHi: 'म्यूजिकल', to: '/shop?category=cat_musical', image: ASSET_IMAGES.btSpeaker },
];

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

  // Products For You sticky filter bar states (Video 0:23 / 1:47)
  const [sortBy, setSortBy] = useState<HomeSortOption>('relevance');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(15000);
  const [minRating, setMinRating] = useState<number>(0);

  // Bottom sheet modals for [↑↓ Sort] [Category ∨] [Gender ∨] [Filters]
  const [activeSheet, setActiveSheet] = useState<'sort' | 'category' | 'gender' | 'filters' | null>(
    null
  );

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  useDocumentSeo({
    title: settings.seoTitle || 'Zeenkart — Smart Indian Shopping for Fashion, Home, Beauty & Electronics',
    description: settings.seoDescription || settings.tagline,
  });

  const filteredFeedProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (p.salePrice > maxPrice) return false;
      if (minRating > 0 && (p.rating || 0) < minRating) return false;
      if (selectedGender !== 'all') {
        const genderSpec = p.specifications?.find((s) => s.label.toLowerCase() === 'gender')?.value?.toLowerCase();
        const hay = `${p.name} ${p.categoryName} ${genderSpec || ''}`.toLowerCase();
        if (selectedGender === 'Women' && !hay.includes('women') && !hay.includes('saree') && !hay.includes('kurti') && !hay.includes('gown') && !hay.includes('jewellery')) {
          return false;
        }
        if (selectedGender === 'Men' && (!hay.includes('men') || hay.includes('women'))) {
          return false;
        }
        if (selectedGender === 'Kids' && !hay.includes('kids')) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return a.salePrice - b.salePrice;
        case 'price_desc':
          return b.salePrice - a.salePrice;
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        case 'discount':
          return getDiscountPercent(b.price, b.salePrice) - getDiscountPercent(a.price, a.salePrice);
        default:
          return (b.trending ? 1 : 0) - (a.trending ? 1 : 0);
      }
    });
  }, [products, selectedCategory, selectedGender, maxPrice, minRating, sortBy]);

  const recentlyViewedProducts = useMemo(() => {
    if (!recentlyViewedIds.length) return [];
    return recentlyViewedIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is (typeof products)[number] => Boolean(p))
      .slice(0, 4);
  }, [recentlyViewedIds, products]);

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
    (selectedGender !== 'all' ? 1 : 0) +
    (maxPrice < 15000 ? 1 : 0) +
    (minRating > 0 ? 1 : 0);

  return (
    <div className="bg-[#F4F5F7] min-h-screen pb-8">
      {/* 1. 3-BADGE TRUST BAR (Video 0:17 - 0:21: "7 Days Easy Return | Cash on Delivery | Lowest Price") */}
      <section className="bg-white px-3 pt-2.5 pb-2 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-3 divide-x divide-pink-200/80 rounded-xl bg-[#FDF2F8] border border-pink-200/70 py-2 px-1">
            <button
              type="button"
              onClick={() => setEasyReturnModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-1.5 text-left hover:opacity-80 transition-opacity"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#9F2089] shadow-2xs">
                <RotateCcw className="h-3.5 w-3.5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold leading-tight text-slate-900">
                {t('7 Days\nEasy Return', '7 दिन\nआसान रिटर्न')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEasyReturnModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-1.5 text-left hover:opacity-80 transition-opacity"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#038D63] shadow-2xs">
                <Truck className="h-3.5 w-3.5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold leading-tight text-slate-900">
                {t('Cash on\nDelivery', 'कैश ऑन\nडिलीवरी')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEasyReturnModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-1.5 text-left hover:opacity-80 transition-opacity"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#9F2089] shadow-2xs">
                <Tag className="h-3.5 w-3.5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold leading-tight text-slate-900">
                {t('Lowest\nPrice', 'सबसे कम\nकीमत')}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. DARK PLUM LOW-PRICE FLASH SHOWCASE STRIP (Video 0:17 - 0:23: ₹240, ₹113, ₹109, ₹487, ₹389...) */}
      <section className="bg-[#230820] text-white py-3 px-3 border-b border-[#9F2089]/30">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#230820]">
                <Sparkles className="h-3 w-3" />
                {t('Maha Price Drops', 'महा प्राइस ड्रॉप')}
              </span>
              <span className="text-xs font-bold text-pink-100">
                {t('Direct Factory Deals Starting ₹109', 'सीधे फैक्ट्री से ₹109 से शुरू')}
              </span>
            </div>
            <Link
              to="/shop?sort=price_asc"
              className="text-xs font-bold text-amber-300 hover:underline flex items-center gap-0.5"
            >
              {t('View All', 'सभी देखें')} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {FLASH_LOW_PRICE_DEALS.map((deal) => (
              <Link
                key={deal.id}
                to={deal.link}
                className="group relative w-24 sm:w-32 shrink-0 rounded-xl bg-white/10 p-1.5 border border-white/15 hover:border-amber-300 transition-all flex flex-col items-center"
              >
                <div className="w-full aspect-square rounded-lg overflow-hidden bg-white">
                  <SafeImage
                    src={deal.image}
                    alt={deal.title}
                    optimizeWidth={240}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <span className="-mt-2.5 relative z-10 rounded-md bg-gradient-to-r from-[#9F2089] to-[#C026D3] px-2 py-0.5 text-xs font-extrabold text-white shadow-sm tabular-nums border border-pink-300/40">
                  ₹{deal.price}
                </span>
                <p className="mt-1 text-[10px] font-medium text-pink-100 truncate w-full text-center">
                  {deal.title}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. 2-ROW CIRCULAR/SQUARE CATEGORY ICON GRID (Video 0:18 - 0:23) */}
      <section className="bg-white py-3.5 px-3 border-b border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-rows-2 grid-flow-col auto-cols-[72px] sm:auto-cols-[92px] gap-x-2.5 gap-y-3 overflow-x-auto no-scrollbar pb-1">
            {HOME_SHORTCUT_ICONS.map((item) => (
              <Link
                key={item.id}
                to={item.to}
                className="group flex flex-col items-center text-center"
              >
                {item.isAll ? (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#FCE7F3] to-[#FBCFE8] border border-pink-200 flex items-center justify-center text-[#9F2089] shadow-2xs group-hover:scale-105 transition-transform">
                    <Grid2X2 className="w-7 h-7 stroke-[2.2]" />
                  </div>
                ) : (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden bg-[#FDF2F8] border border-pink-100 shadow-2xs group-hover:border-[#9F2089] transition-all">
                    <SafeImage
                      src={item.image}
                      alt={item.label}
                      optimizeWidth={160}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                )}
                <span className="mt-1.5 text-[11px] font-semibold text-slate-800 leading-tight line-clamp-2 group-hover:text-[#9F2089]">
                  {t(item.label, item.labelHi)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PROMOTIONAL BANNER STRIP (Desktop & Mobile) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 pb-2">
        <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-[#230820] via-[#4A0E4E] to-[#9F2089] text-white p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <span className="inline-block rounded bg-amber-300 px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#230820]">
              Zeenkart Mall · Direct Value
            </span>
            <h2 className="mt-1.5 text-lg sm:text-2xl font-extrabold tracking-tight">
              {t(
                'Up to 70% Off on Kurtis, Sarees, Western Gowns & Smart Audio',
                'कुर्ती, साड़ी, गाउन और स्मार्ट ऑडियो पर 70% तक की छूट'
              )}
            </h2>
            <p className="mt-0.5 text-xs text-pink-100">
              {t(
                'Use code ZEEN10 at checkout · Free Delivery & 7 Days Easy Returns',
                'कोड ZEEN10 का उपयोग करें · फ्री डिलीवरी और 7 दिन आसान रिटर्न'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/categories"
              className="rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#9F2089] shadow-xs hover:bg-pink-50"
            >
              {t('Explore 18 Categories', '18 कैटेगरी देखें')}
            </Link>
          </div>
        </div>
      </section>

      {/* 5. "PRODUCTS FOR YOU" FEED WITH STICKY QUICK-FILTER BAR (Video 0:23 & 1:36 - 1:50) */}
      <section className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 mt-2">
        <div className="bg-white sm:rounded-t-2xl border-t sm:border border-slate-200 px-3 sm:px-5 pt-3.5 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-xl font-bold text-slate-900">
              {t('Products For You', 'आपके लिए प्रोडक्ट्स')}
            </h2>
            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedGender('all');
                  setMaxPrice(15000);
                  setMinRating(0);
                  setSortBy('relevance');
                }}
                className="text-xs font-bold text-[#9F2089] hover:underline"
              >
                {t('Reset Filters', 'फ़िल्टर हटाएं')}
              </button>
            )}
          </div>
        </div>

        {/* Sticky 4-Button Filter Bar: [↑↓ Sort] [Category ∨] [Gender ∨] [Filters] (Video 0:23) */}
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
              <span className="truncate">{t('Category', 'कैटेगरी')}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('gender')}
              className={`flex items-center justify-center gap-1 rounded-lg border py-2 px-2 text-xs font-semibold transition-colors ${
                selectedGender !== 'all'
                  ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-pink-200'
              }`}
            >
              <span className="truncate">
                {selectedGender !== 'all' ? selectedGender : t('Gender', 'जेंडर')}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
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

        {/* 2-Column Mobile / 4-Column Desktop Product Grid */}
        <div className="px-2 sm:px-0 pt-2.5">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
            {loadingCatalog
              ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : filteredFeedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
          </div>

          {!loadingCatalog && filteredFeedProducts.length === 0 && (
            <div className="my-6 rounded-2xl bg-white p-8 text-center border border-slate-200">
              <p className="text-sm font-bold text-slate-800">
                No products match your selected filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedGender('all');
                  setMaxPrice(15000);
                  setMinRating(0);
                }}
                className="mt-3 rounded-xl bg-[#9F2089] px-5 py-2 text-xs font-bold text-white"
              >
                Show All Products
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

      {/* FLOATING VOICE SEARCH MIC BUTTON (Video 0:23 / 1:47 bottom-right purple mic circle) */}
      <button
        type="button"
        onClick={() => navigate('/shop')}
        aria-label="Quick search"
        title="Tap to search products"
        className="fixed bottom-18 right-4 z-30 lg:hidden flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#7A1668] to-[#9F2089] text-white shadow-lg shadow-[#9F2089]/40 border-2 border-white active:scale-95"
      >
        <Mic className="h-5 w-5" />
      </button>

      {/* BOTTOM SHEETS FOR [Sort] [Category] [Gender] [Filters] */}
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
              <h3 className="text-base font-bold text-slate-900 capitalize">
                {activeSheet === 'sort'
                  ? 'Sort Products By'
                  : activeSheet === 'category'
                  ? 'Filter by Category'
                  : activeSheet === 'gender'
                  ? 'Select Gender'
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
                    setActiveSheet(null);
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold ${
                    selectedCategory === 'all'
                      ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  All 18 Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setActiveSheet(null);
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold truncate ${
                      selectedCategory === cat.id
                        ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}

            {activeSheet === 'gender' && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {['all', 'Women', 'Men', 'Kids'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setSelectedGender(g);
                      setActiveSheet(null);
                    }}
                    className={`rounded-xl border-2 py-3 px-4 text-sm font-bold ${
                      selectedGender === g
                        ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {g === 'all' ? 'All Genders' : g}
                  </button>
                ))}
              </div>
            )}

            {activeSheet === 'filters' && (
              <div className="mt-4 space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Maximum Price</span>
                    <span className="text-[#9F2089]">{formatCurrency(maxPrice)}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[299, 499, 999, 1999, 15000].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setMaxPrice(p)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          maxPrice === p
                            ? 'border-[#9F2089] bg-[#FDF2F8] text-[#9F2089]'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {p === 15000 ? 'Any Price' : `Under ₹${p}`}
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
                        onClick={() => setMinRating(r)}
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
                      setSelectedCategory('all');
                      setSelectedGender('all');
                      setMaxPrice(15000);
                      setMinRating(0);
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
