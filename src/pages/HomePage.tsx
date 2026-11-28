import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/storefront/ProductCard';
import { ProductCardSkeleton, SafeImage } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { subscribeNewsletter } from '../services/storeService';
import type { HomepageSection } from '../types';

const BUDGET_DEALS = [
  {
    label: 'Under ₹499',
    sublabel: 'Everyday steals',
    to: '/shop?maxPrice=499',
    accent: 'bg-[#FFFDF7] border-[#E5E7EB] hover:border-[#0F766E]',
    tag: 'Budget Pick',
  },
  {
    label: 'Under ₹999',
    sublabel: 'Fashion & home',
    to: '/shop?maxPrice=999',
    accent: 'bg-[#F0FDF9] border-[#D1FAE5] hover:border-[#0F766E]',
    tag: 'Most Popular',
  },
  {
    label: 'Under ₹1,999',
    sublabel: 'Top-rated favorites',
    to: '/shop?maxPrice=1999',
    accent: 'bg-[#FFFDF7] border-[#E5E7EB] hover:border-[#0F766E]',
    tag: 'Best Value',
  },
  {
    label: '40%+ Off',
    sublabel: 'Mega savings zone',
    to: '/shop?minDiscount=40&sort=discount',
    accent: 'bg-[#FEF2F2] border-[#FECACA] hover:border-[#E85D4F]',
    tag: 'Hot Deal',
  },
];

export function HomePage() {
  const {
    products,
    categories,
    banners,
    homepageSections,
    recentlyViewedIds,
    settings,
    loadingCatalog,
  } = useStore();
  const { showToast } = useToast();

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHeroHovered, setIsHeroHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useDocumentSeo({
    title: settings.seoTitle || 'Zeenkart — Fashion, Home, Beauty & Smart Electronics',
    description: settings.seoDescription || settings.tagline,
  });

  const heroBanners = useMemo(() => {
    const active = banners
      .filter((b) => b.placement === 'hero' && b.active)
      .sort((a, b) => a.order - b.order);
    return active.length > 0 ? active : banners.slice(0, 1);
  }, [banners]);

  const promoBanner = useMemo(
    () => banners.find((b) => b.placement === 'promo' && b.active),
    [banners]
  );

  const visibleSections = useMemo(
    () => [...homepageSections].filter((s) => s.visible).sort((a, b) => a.order - b.order),
    [homepageSections]
  );

  const recentlyViewedProducts = useMemo(() => {
    if (!recentlyViewedIds.length) return [];
    return recentlyViewedIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is (typeof products)[number] => Boolean(p))
      .slice(0, 4);
  }, [recentlyViewedIds, products]);

  // Keep active slide index in bounds if banners update
  useEffect(() => {
    if (activeSlide >= heroBanners.length) {
      setActiveSlide(0);
    }
  }, [heroBanners.length, activeSlide]);

  // Auto-advance hero carousel
  useEffect(() => {
    if (heroBanners.length <= 1 || isHeroHovered) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroBanners.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [heroBanners.length, isHeroHovered]);

  const prevSlide = () =>
    setActiveSlide((i) => (i === 0 ? heroBanners.length - 1 : i - 1));
  const nextSlide = () =>
    setActiveSlide((i) => (i + 1) % heroBanners.length);

  const handleHeroTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleHeroTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || heroBanners.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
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
      showToast('Subscribed! Watch your inbox for exclusive Zeenkart coupon codes.', 'success');
    } catch {
      showToast('Could not complete subscription right now. Please try again.', 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  const renderProductSection = (
    section: HomepageSection,
    list: typeof products,
    linkTo: string,
    isDealsSection = false
  ) => {
    const items = list.slice(0, section.maxItems || 4);
    if (!loadingCatalog && items.length === 0) return null;

    return (
      <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-[#1F2937]">
                {section.title}
              </h2>
              {isDealsSection && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E85D4F] bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-0.5 rounded-md">
                  <Clock className="w-3.5 h-3.5" />
                  Daily Offers
                </span>
              )}
            </div>
            {section.subtitle && (
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">{section.subtitle}</p>
            )}
          </div>
          <Link
            to={linkTo}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0F766E] hover:text-[#115E59] whitespace-nowrap shrink-0"
          >
            View All
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {loadingCatalog
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : items.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>
    );
  };

  const currentHero = heroBanners[activeSlide] || heroBanners[0];

  return (
    <div className="bg-[#F8FAFC]">
      {visibleSections.map((section) => {
        if (section.type === 'hero' && currentHero) {
          return (
            <React.Fragment key={section.id}>
              {/* Interactive Multi-Slide Hero Banner */}
              <section
                className="bg-[#FFFDF7] border-b border-[#E5E7EB]"
                onMouseEnter={() => setIsHeroHovered(true)}
                onMouseLeave={() => setIsHeroHovered(false)}
                onTouchStart={handleHeroTouchStart}
                onTouchEnd={handleHeroTouchEnd}
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                  <div className="relative rounded-2xl overflow-hidden bg-[#115E59] text-white border border-[#0F766E]/20 shadow-sm">
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[340px] sm:min-h-[400px] lg:min-h-[450px]">
                      {/* Editorial Copy Panel */}
                      <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-center relative z-10">
                        {currentHero.eyebrow && (
                          <span className="inline-flex items-center gap-1.5 w-fit text-[11px] sm:text-xs font-semibold tracking-wide text-[#115E59] bg-[#D1FAE5] px-2.5 py-1 rounded-md mb-3.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            {currentHero.eyebrow}
                          </span>
                        )}
                        <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.15] text-white max-w-xl">
                          {currentHero.title}
                        </h1>
                        {currentHero.subtitle && (
                          <p className="mt-3.5 text-sm sm:text-base text-[#D1FAE5]/95 leading-relaxed max-w-lg">
                            {currentHero.subtitle}
                          </p>
                        )}

                        <div className="mt-6 sm:mt-7 flex flex-wrap items-center gap-3">
                          <Link
                            to={currentHero.ctaLink || '/shop'}
                            className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 bg-[#FFFDF7] text-[#115E59] text-sm font-bold rounded-lg hover:bg-[#D1FAE5] transition-colors whitespace-nowrap"
                          >
                            {currentHero.ctaText || 'Shop Now'}
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                          <Link
                            to="/shop"
                            className="inline-flex items-center gap-2 px-5 py-3 border border-white/30 text-white text-sm font-semibold rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap"
                          >
                            Explore All Deals
                          </Link>
                        </div>

                        {/* Carousel Controls */}
                        {heroBanners.length > 1 && (
                          <div className="mt-6 flex items-center gap-2">
                            {heroBanners.map((slide, idx) => (
                              <button
                                key={slide.id}
                                type="button"
                                aria-label={`Go to slide ${idx + 1}`}
                                onClick={() => setActiveSlide(idx)}
                                className={`h-2 rounded-full transition-all ${
                                  idx === activeSlide
                                    ? 'w-7 bg-[#FFFDF7]'
                                    : 'w-2 bg-white/40 hover:bg-white/70'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Hero Image Panel */}
                      <div className="lg:col-span-6 relative min-h-[220px] sm:min-h-[280px] lg:min-h-full bg-[#0F766E]">
                        <SafeImage
                          src={currentHero.image}
                          alt={currentHero.title}
                          optimizeWidth={1400}
                          className="w-full h-full object-cover lg:absolute lg:inset-0"
                        />
                        <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#115E59] to-transparent pointer-events-none" />
                      </div>
                    </div>

                    {/* Desktop Prev / Next Arrows */}
                    {heroBanners.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={prevSlide}
                          aria-label="Previous banner"
                          className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 text-[#1F2937] hover:bg-white items-center justify-center shadow-sm transition-colors"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={nextSlide}
                          aria-label="Next banner"
                          className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 text-[#1F2937] hover:bg-white items-center justify-center shadow-sm transition-colors"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </section>

              {/* Trust Assurances Strip */}
              <section className="bg-white border-b border-[#E5E7EB]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#D1FAE5] text-[#0F766E] flex items-center justify-center shrink-0">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#1F2937] truncate">
                        Free Pan-India Delivery
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#64748B] truncate">
                        Orders above ₹{settings.freeShippingThreshold}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#D1FAE5] text-[#0F766E] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#1F2937] truncate">
                        Cash on Delivery
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#64748B] truncate">
                        19,000+ serviceable PINs
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#D1FAE5] text-[#0F766E] flex items-center justify-center shrink-0">
                      <RotateCcw className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#1F2937] truncate">
                        7-Day Easy Returns
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#64748B] truncate">
                        Doorstep pickup &amp; exchange
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#D1FAE5] text-[#0F766E] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#1F2937] truncate">
                        Zeenkart Quality Check
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#64748B] truncate">
                        Verified sellers &amp; GST bills
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </React.Fragment>
          );
        }

        if (section.type === 'categories') {
          const displayedCategories = categories.slice(0, Math.max(section.maxItems || 12, 12));
          return (
            <React.Fragment key={section.id}>
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-6">
                <div className="flex items-end justify-between gap-4 mb-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-[#1F2937]">
                      {section.title}
                    </h2>
                    {section.subtitle && (
                      <p className="text-xs sm:text-sm text-[#64748B] mt-1">{section.subtitle}</p>
                    )}
                  </div>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0F766E] hover:text-[#115E59] whitespace-nowrap shrink-0"
                  >
                    All Categories
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                {/* Horizontally swipeable on small screens, crisp grid on tablet/desktop */}
                <div className="flex sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 overflow-x-auto pb-2 sm:pb-0 no-scrollbar">
                  {displayedCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/shop?category=${encodeURIComponent(cat.id)}`}
                      className="group w-28 sm:w-auto shrink-0 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden hover:border-[#0F766E] hover:shadow-sm transition-all flex flex-col"
                    >
                      <div className="aspect-square overflow-hidden bg-[#F8FAFC]">
                        <SafeImage
                          src={cat.image}
                          alt={cat.name}
                          optimizeWidth={400}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-2.5 text-center">
                        <p className="text-xs sm:text-[13px] font-semibold text-[#1F2937] group-hover:text-[#0F766E] truncate">
                          {cat.name}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>

              {/* Budget Shopping Quick-Filter Strip */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {BUDGET_DEALS.map((deal) => (
                    <Link
                      key={deal.label}
                      to={deal.to}
                      className={`p-4 rounded-xl border transition-all flex items-center justify-between gap-2 ${deal.accent}`}
                    >
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#0F766E]">
                          <Tag className="w-3 h-3" />
                          {deal.tag}
                        </span>
                        <p className="text-base sm:text-lg font-bold text-[#1F2937] mt-0.5 truncate">
                          {deal.label}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">{deal.sublabel}</p>
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center text-[#0F766E] shrink-0">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            </React.Fragment>
          );
        }

        if (section.type === 'featured') {
          const featured = products.filter((p) => p.featured);
          return renderProductSection(
            section,
            featured.length > 0 ? featured : products,
            '/shop?filter=featured',
            true
          );
        }

        if (section.type === 'bestsellers') {
          const best = products.filter((p) => p.bestseller);
          return renderProductSection(
            section,
            best.length > 0 ? best : products,
            '/shop?filter=bestseller'
          );
        }

        if (section.type === 'trending') {
          const trending = products.filter((p) => p.trending);
          return renderProductSection(
            section,
            trending.length > 0 ? trending : products,
            '/shop?filter=trending'
          );
        }

        if (section.type === 'new_arrivals') {
          const arrivals = products.filter((p) => p.newArrival);
          return renderProductSection(
            section,
            arrivals.length > 0 ? arrivals : products,
            '/shop?filter=new'
          );
        }

        if (section.type === 'promo_banner' && promoBanner) {
          return (
            <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
              <div className="bg-[#FFFDF7] border border-[#E5E7EB] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs">
                <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
                  {promoBanner.eyebrow && (
                    <span className="inline-block w-fit text-xs font-bold text-[#115E59] bg-[#D1FAE5] px-2.5 py-1 rounded-md mb-3">
                      {promoBanner.eyebrow}
                    </span>
                  )}
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2937] max-w-xl">
                    {promoBanner.title}
                  </h2>
                  {promoBanner.subtitle && (
                    <p className="mt-3 text-sm sm:text-base text-[#64748B] max-w-lg leading-relaxed">
                      {promoBanner.subtitle}
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      to={promoBanner.ctaLink || '/shop'}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors"
                    >
                      {promoBanner.ctaText || 'Shop Offer'}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <span className="text-xs font-mono font-bold text-[#115E59] bg-white border border-dashed border-[#0F766E] px-3 py-2.5 rounded-lg">
                      CODE: ZEEN10
                    </span>
                  </div>
                </div>
                <div className="lg:col-span-5 bg-[#F8FAFC] min-h-[220px] sm:min-h-[260px] relative">
                  <SafeImage
                    src={promoBanner.image}
                    alt={promoBanner.title}
                    optimizeWidth={800}
                    className="w-full h-full object-cover lg:absolute lg:inset-0"
                  />
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'newsletter') {
          return (
            <React.Fragment key={section.id}>
              {/* Recently Viewed Products Strip */}
              {recentlyViewedProducts.length > 0 && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                  <div className="flex items-end justify-between gap-4 mb-5">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F2937]">
                        Recently Viewed
                      </h2>
                      <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                        Pick up right where you left off on Zeenkart
                      </p>
                    </div>
                    <Link
                      to="/shop"
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0F766E] hover:text-[#115E59]"
                    >
                      Browse More
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
                    {recentlyViewedProducts.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </section>
              )}

              {/* Newsletter Section */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                <div className="border border-[#E5E7EB] rounded-2xl bg-white p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                  <div className="max-w-lg">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                      Zeenkart Insider
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1F2937] mt-1">
                      {section.title}
                    </h2>
                    {section.subtitle && (
                      <p className="text-sm text-[#64748B] mt-1.5">{section.subtitle}</p>
                    )}
                  </div>
                  <form
                    onSubmit={handleNewsletterSubmit}
                    className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5 min-w-0 lg:min-w-[420px]"
                  >
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="flex-1 px-4 py-3 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg focus:outline-none focus:bg-white focus:border-[#0F766E]"
                    />
                    <button
                      type="submit"
                      disabled={submittingNews}
                      className="px-6 py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      {submittingNews ? 'Subscribing...' : 'Subscribe'}
                    </button>
                  </form>
                </div>
              </section>
            </React.Fragment>
          );
        }

        return null;
      })}
    </div>
  );
}
