import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  Heart,
  Search,
  ShoppingCart,
  Sparkles,
  Star,
} from 'lucide-react';
import { SafeImage } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { ASSET_IMAGES, CATEGORY_SUBCATEGORIES } from '../utils/seedData';

export function CategoriesPage() {
  const {
    categories,
    wishlistIds,
    cartCount,
    setCartDrawerOpen,
    t,
  } = useStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCat = searchParams.get('cat') || 'popular';
  const [activeTabId, setActiveTabId] = useState<string>(initialCat);

  useDocumentSeo({
    title: 'All 18 Shopping Categories — Zeenkart',
    description:
      'Browse Women Ethnic, Kurtis, Sarees, Western Wear, Men, Kids, Home & Kitchen, Beauty, Books, Pet Supplies, Musical Instruments & Electronics on Zeenkart.',
  });

  // Left sidebar tabs: 'Popular' + all 18 categories (matching Video 0:27 - 0:58)
  const sidebarItems = useMemo(() => {
    return [
      {
        id: 'popular',
        name: t('Popular', 'पॉपुलर'),
        image: ASSET_IMAGES.heroFestive,
        isPopular: true,
      },
      ...categories.map((c) => ({
        id: c.id,
        name: c.name,
        image: c.image,
        isPopular: false,
      })),
    ];
  }, [categories, t]);

  const activeCategoryMeta = useMemo(
    () => sidebarItems.find((item) => item.id === activeTabId) || sidebarItems[0],
    [sidebarItems, activeTabId]
  );

  const subcategoryGroups = useMemo(() => {
    return CATEGORY_SUBCATEGORIES[activeTabId] || CATEGORY_SUBCATEGORIES.popular;
  }, [activeTabId]);

  return (
    <div className="bg-white min-h-[calc(100vh-7rem)] flex flex-col">
      {/* Top Categories Header Bar (Matches Video 0:28: "CATEGORIES" + Search + Heart + Cart) */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 h-12 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900">
            {t('CATEGORIES', 'सभी कैटेगरी')}
          </h1>
          <span className="hidden sm:inline-block rounded-full bg-[#FDF2F8] px-2.5 py-0.5 text-[11px] font-bold text-[#9F2089]">
            18 Departments
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            aria-label="Search products"
            className="p-1.5 text-slate-700 hover:text-[#9F2089]"
          >
            <Search className="w-5 h-5" />
          </button>
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-1.5 text-slate-700 hover:text-[#9F2089]"
          >
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500/15" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[#9F2089] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label="Cart"
            className="relative p-1.5 text-slate-700 hover:text-[#9F2089]"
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

      {/* SPLIT-PANE CATEGORY BROWSER (Video 0:27 - 0:58) */}
      <div className="max-w-7xl mx-auto w-full flex-1 flex overflow-hidden">
        {/* Left Scrollable Category Sidebar */}
        <aside className="w-24 sm:w-44 md:w-56 shrink-0 bg-[#F4F5F7] border-r border-slate-200 overflow-y-auto max-h-[calc(100vh-8.5rem)] no-scrollbar">
          {sidebarItems.map((item) => {
            const isActive = item.id === activeTabId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTabId(item.id)}
                className={`relative w-full flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 px-2 sm:px-3.5 py-3 text-center sm:text-left border-b border-slate-200/70 transition-colors ${
                  isActive
                    ? 'bg-white text-[#9F2089] font-bold'
                    : 'text-slate-600 font-medium hover:bg-white/60'
                }`}
              >
                {/* Left vertical active bar (matches video) */}
                {isActive && (
                  <span className="absolute left-0 inset-y-1.5 w-1 rounded-r-full bg-[#9F2089]" />
                )}

                {item.isPopular ? (
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-amber-100 text-amber-600 ring-2 ring-[#9F2089]/30'
                        : 'bg-white text-amber-500'
                    }`}
                  >
                    <Star className="w-5 h-5 fill-current" />
                  </div>
                ) : (
                  <div
                    className={`w-10 h-10 rounded-full overflow-hidden bg-white border shrink-0 ${
                      isActive ? 'border-[#9F2089] ring-2 ring-pink-100' : 'border-slate-200'
                    }`}
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      optimizeWidth={120}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <span className="text-[11px] sm:text-xs leading-tight line-clamp-2">
                  {item.name}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Right Scrollable Subcategory Content Pane */}
        <div className="flex-1 bg-white overflow-y-auto max-h-[calc(100vh-8.5rem)] p-3 sm:p-6">
          {/* Active Category Title Banner */}
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {activeTabId === 'popular' ? 'FEATURED ON ZEENKART' : 'DEPARTMENT'}
              </p>
              <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
                {activeCategoryMeta?.name}
              </h2>
            </div>

            <Link
              to={
                activeTabId === 'popular'
                  ? '/shop'
                  : `/shop?category=${encodeURIComponent(activeTabId)}`
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#FDF2F8] px-3 py-1.5 text-xs font-bold text-[#9F2089] hover:bg-[#FCE7F3]"
            >
              {t('View All', 'सभी देखें')}
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Subcategory Groups (3-column circular items on mobile, 4-5 on desktop matching Video 0:30 - 0:58) */}
          <div className="space-y-6">
            {subcategoryGroups.map((group) => (
              <div key={group.groupTitle}>
                <h3 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                  {group.groupTitle}
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-x-3 gap-y-4">
                  {group.items.map((sub) => {
                    const targetUrl = sub.categoryId
                      ? `/shop?category=${encodeURIComponent(sub.categoryId)}${
                          sub.query ? `&sub=${encodeURIComponent(sub.name)}` : ''
                        }`
                      : `/shop?q=${encodeURIComponent(sub.query || sub.name)}`;

                    return (
                      <Link
                        key={sub.id}
                        to={targetUrl}
                        className="group flex flex-col items-center text-center"
                      >
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-[#FDF2F8] border border-pink-100 shadow-2xs group-hover:border-[#9F2089] group-hover:shadow-sm transition-all">
                          <SafeImage
                            src={sub.image}
                            alt={sub.name}
                            optimizeWidth={200}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <span className="mt-1.5 text-[11px] sm:text-xs font-medium text-slate-700 leading-tight line-clamp-2 group-hover:text-[#9F2089]">
                          {sub.name}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Direct Value Banner inside Right Pane */}
          <div className="mt-8 rounded-2xl bg-gradient-to-r from-[#FDF2F8] to-[#FCE7F3] border border-pink-200 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#9F2089] text-white">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  Zeenkart Lowest Price Guarantee
                </p>
                <p className="text-[11px] text-slate-600">
                  7 Days Easy Return · Free Delivery · Cash on Delivery
                </p>
              </div>
            </div>
            <Link
              to={
                activeTabId === 'popular'
                  ? '/shop'
                  : `/shop?category=${encodeURIComponent(activeTabId)}`
              }
              className="shrink-0 rounded-lg bg-[#9F2089] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#7A1668]"
            >
              Shop All
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
