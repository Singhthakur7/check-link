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

export function CategoriesPage() {
  const {
    products,
    categories,
    wishlistIds,
    cartCount,
    setCartDrawerOpen,
    t,
  } = useStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCat = searchParams.get('cat') || 'all';
  const [activeTabId, setActiveTabId] = useState<string>(
    initialCat === 'popular' ? 'all' : initialCat
  );

  // Only show categories with > 0 products
  const nonEmptyCategories = useMemo(
    () => categories.filter((c) => (c.productCount ?? 0) > 0),
    [categories]
  );

  useDocumentSeo({
    title: `All ${nonEmptyCategories.length} Shopping Categories — Zeenkart`,
    description:
      'Browse all parent categories and sub-categories on Zeenkart with direct factory prices and free delivery.',
  });

  const firstProductThumb = useMemo(
    () => products.find((p) => Boolean(p.images?.[0]))?.images?.[0] || '',
    [products]
  );

  // Left sidebar tabs: 'All Products' + all dynamic parent categories from parentCategory
  const sidebarItems = useMemo(() => {
    return [
      {
        id: 'all',
        name: t('All Products', 'सभी प्रोडक्ट्स'),
        image: firstProductThumb,
        isPopular: true,
        count: products.length,
      },
      ...nonEmptyCategories.map((c) => ({
        id: c.id,
        name: c.name,
        image:
          c.image ||
          products.find((p) => p.categoryId === c.id && Boolean(p.images?.[0]))?.images?.[0] ||
          firstProductThumb,
        isPopular: false,
        count: c.productCount ?? 0,
      })),
    ];
  }, [nonEmptyCategories, products, firstProductThumb, t]);

  const activeCategoryMeta = useMemo(
    () => sidebarItems.find((item) => item.id === activeTabId) || sidebarItems[0],
    [sidebarItems, activeTabId]
  );

  const subcategoryGroups = useMemo(() => {
    if (activeTabId === 'all' || !nonEmptyCategories.some((c) => c.id === activeTabId)) {
      return nonEmptyCategories.map((cat) => ({
        groupTitle: `${cat.name} (${cat.productCount ?? 0})`,
        categoryId: cat.id,
        items:
          cat.subCategories && cat.subCategories.length > 0
            ? cat.subCategories
                .filter((sub) => sub.count > 0)
                .map((sub) => ({
                  id: `${cat.id}_${sub.slug}`,
                  name: `${sub.name} (${sub.count})`,
                  rawSubName: sub.name,
                  image: sub.image || cat.image || firstProductThumb,
                  categoryId: cat.id,
                  query: sub.name,
                }))
            : [
                {
                  id: cat.id,
                  name: `${cat.name} (${cat.productCount ?? 0})`,
                  rawSubName: '',
                  image: cat.image || firstProductThumb,
                  categoryId: cat.id,
                  query: '',
                },
              ],
      }));
    }

    const activeCat = nonEmptyCategories.find((c) => c.id === activeTabId);
    if (activeCat) {
      const validSubs = (activeCat.subCategories || []).filter((s) => s.count > 0);
      return [
        {
          groupTitle: `${activeCat.name} Sub-Categories (${validSubs.length})`,
          categoryId: activeCat.id,
          items:
            validSubs.length > 0
              ? validSubs.map((sub) => ({
                  id: `${activeCat.id}_${sub.slug}`,
                  name: `${sub.name} (${sub.count})`,
                  rawSubName: sub.name,
                  image: sub.image || activeCat.image || firstProductThumb,
                  categoryId: activeCat.id,
                  query: sub.name,
                }))
              : [
                  {
                    id: activeCat.id,
                    name: `${activeCat.name} (${activeCat.productCount ?? 0})`,
                    rawSubName: '',
                    image: activeCat.image || firstProductThumb,
                    categoryId: activeCat.id,
                    query: '',
                  },
                ],
        },
      ];
    }

    return [];
  }, [activeTabId, nonEmptyCategories, firstProductThumb]);

  return (
    <div className="bg-white min-h-[calc(100vh-7rem)] flex flex-col">
      {/* Top Categories Header Bar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 h-12 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900">
            {t('CATEGORIES', 'सभी कैटेगरी')}
          </h1>
          <span className="hidden sm:inline-block rounded-full bg-[#FDF2F8] px-2.5 py-0.5 text-[11px] font-bold text-[#9F2089]">
            {nonEmptyCategories.length} Categories · {products.length} Products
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

      {/* SPLIT-PANE CATEGORY BROWSER */}
      <div className="max-w-7xl mx-auto w-full flex-1 flex overflow-hidden">
        {/* Left Scrollable Category Sidebar */}
        <aside className="w-24 sm:w-48 md:w-60 shrink-0 bg-[#F4F5F7] border-r border-slate-200 overflow-y-auto max-h-[calc(100vh-8.5rem)] no-scrollbar">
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
                      loading="lazy"
                      optimizeWidth={120}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <span className="text-[11px] sm:text-xs leading-tight line-clamp-2 block">
                    {item.name}
                  </span>
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    ({item.count})
                  </span>
                </div>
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
                {activeTabId === 'all' ? 'ALL DEPARTMENTS' : 'PARENT CATEGORY'}
              </p>
              <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
                {activeCategoryMeta?.name}{' '}
                <span className="text-xs sm:text-sm font-semibold text-slate-400 tabular-nums">
                  ({activeCategoryMeta?.count ?? 0})
                </span>
              </h2>
            </div>

            <Link
              to={
                activeTabId === 'all'
                  ? '/shop'
                  : `/shop?category=${encodeURIComponent(activeTabId)}`
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#FDF2F8] px-3 py-1.5 text-xs font-bold text-[#9F2089] hover:bg-[#FCE7F3]"
            >
              {t('View All Products', 'सभी प्रोडक्ट्स देखें')}
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Subcategory Groups */}
          <div className="space-y-6">
            {subcategoryGroups.map((group) => (
              <div key={group.groupTitle}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                    {group.groupTitle}
                  </h3>
                  {group.categoryId && (
                    <Link
                      to={`/shop?category=${encodeURIComponent(group.categoryId)}`}
                      className="text-xs font-bold text-[#9F2089] hover:underline"
                    >
                      View All →
                    </Link>
                  )}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-x-3 gap-y-4">
                  {group.items.map((sub) => {
                    const subParam = sub.rawSubName !== undefined ? sub.rawSubName : sub.query;
                    const targetUrl = sub.categoryId
                      ? `/shop?category=${encodeURIComponent(sub.categoryId)}${
                          subParam ? `&sub=${encodeURIComponent(subParam)}` : ''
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
                            loading="lazy"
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
                  7 Days Easy Return · Free Delivery · 100% Secure Online Checkout
                </p>
              </div>
            </div>
            <Link
              to={
                activeTabId === 'all'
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
