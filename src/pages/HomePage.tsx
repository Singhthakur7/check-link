import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { ProductCard } from '../components/storefront/ProductCard';
import { ProductCardSkeleton, SafeImage } from '../components/ui/CommonUI';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { subscribeNewsletter } from '../services/storeService';
import type { HomepageSection } from '../types';

export function HomePage() {
  const { products, categories, banners, homepageSections, settings, loadingCatalog } = useStore();
  const { showToast } = useToast();

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  useDocumentSeo({
    title: settings.seoTitle || `${settings.storeName} — Premium Wireless Mics & Electronics`,
    description: settings.seoDescription || settings.tagline,
  });

  const heroBanner = useMemo(
    () => banners.find((b) => b.placement === 'hero' && b.active) || banners[0],
    [banners]
  );

  const promoBanner = useMemo(
    () => banners.find((b) => b.placement === 'promo' && b.active),
    [banners]
  );

  const visibleSections = useMemo(
    () => [...homepageSections].filter((s) => s.visible).sort((a, b) => a.order - b.order),
    [homepageSections]
  );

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
      showToast('Subscribed! Watch your inbox for member coupon codes.', 'success');
    } catch {
      showToast('Could not complete subscription right now. Please try again.', 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  const renderProductSection = (section: HomepageSection, list: typeof products, linkTo: string) => {
    const items = list.slice(0, section.maxItems || 4);
    if (!loadingCatalog && items.length === 0) return null;

    return (
      <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
              {section.title}
            </h2>
            {section.subtitle && (
              <p className="text-sm text-zinc-600 mt-1.5">{section.subtitle}</p>
            )}
          </div>
          <Link
            to={linkTo}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A0A0B] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {loadingCatalog
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : items.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>
    );
  };

  return (
    <div>
      {visibleSections.map((section) => {
        if (section.type === 'hero' && heroBanner) {
          return (
            <React.Fragment key={section.id}>
              {/* Flagship Campaign Hero */}
              <section className="relative bg-[#0A0A0B] text-white overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[460px] lg:min-h-[540px]">
                    <div className="lg:col-span-6 py-12 sm:py-16 lg:py-20 flex flex-col justify-center relative z-10 pr-0 lg:pr-10">
                      {heroBanner.eyebrow && (
                        <p className="text-xs font-medium tracking-wider text-zinc-300 mb-3">
                          {heroBanner.eyebrow}
                        </p>
                      )}
                      <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight leading-[1.12] text-white max-w-xl">
                        {heroBanner.title}
                      </h1>
                      {heroBanner.subtitle && (
                        <p className="mt-5 text-sm sm:text-base text-zinc-300 leading-relaxed max-w-lg">
                          {heroBanner.subtitle}
                        </p>
                      )}

                      <div className="mt-8 flex flex-wrap items-center gap-3.5">
                        <Link
                          to={heroBanner.ctaLink || '/product/wireless-mic-ui7'}
                          className="inline-flex items-center gap-2 px-6 py-3.5 bg-white text-[#0A0A0B] text-sm font-semibold rounded-lg hover:bg-zinc-100 transition-colors whitespace-nowrap"
                        >
                          {heroBanner.ctaText || 'Shop Now'}
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link
                          to="/shop"
                          className="inline-flex items-center gap-2 px-6 py-3.5 border border-white/25 text-white text-sm font-semibold rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap"
                        >
                          Browse Full Catalog
                        </Link>
                      </div>
                    </div>

                    <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[340px] lg:min-h-full -mx-4 sm:-mx-6 lg:mx-0">
                      <SafeImage
                        src={heroBanner.image}
                        alt={heroBanner.title}
                        optimizeWidth={1400}
                        className="w-full h-full object-cover lg:absolute lg:inset-0"
                      />
                      <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#0A0A0B] to-transparent pointer-events-none" />
                    </div>
                  </div>
                </div>
              </section>

              {/* Full-Width Store Trust Assurances Strip */}
              <section className="border-b border-zinc-200 bg-[#F8F8F7]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  <div className="flex items-center gap-3">
                    <Truck className="w-5 h-5 text-[#0A0A0B] shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#0A0A0B]">
                        Pan-India Express Delivery
                      </p>
                      <p className="text-xs text-zinc-500">
                        Free shipping above ₹{settings.freeShippingThreshold}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#0A0A0B] shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#0A0A0B]">
                        Cash on Delivery Available
                      </p>
                      <p className="text-xs text-zinc-500">19,000+ serviceable Indian PINs</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <RotateCcw className="w-5 h-5 text-[#0A0A0B] shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#0A0A0B]">
                        7-Day Replacement
                      </p>
                      <p className="text-xs text-zinc-500">Zero-hassle doorstep pickup</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-[#0A0A0B] shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#0A0A0B]">
                        Verified Warranty &amp; GST
                      </p>
                      <p className="text-xs text-zinc-500">100% genuine sealed inventory</p>
                    </div>
                  </div>
                </div>
              </section>
            </React.Fragment>
          );
        }

        if (section.type === 'categories') {
          return (
            <section
              key={section.id}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className="text-sm text-zinc-600 mt-1.5">{section.subtitle}</p>
                  )}
                </div>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A0A0B] hover:underline underline-offset-4"
                >
                  All categories
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {categories.slice(0, section.maxItems || 6).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${encodeURIComponent(cat.id)}`}
                    className="group bg-[#F8F8F7] border border-zinc-200/80 rounded-xl overflow-hidden hover:border-[#0A0A0B] transition-colors flex flex-col"
                  >
                    <div className="aspect-square overflow-hidden bg-white">
                      <SafeImage
                        src={cat.image}
                        alt={cat.name}
                        optimizeWidth={400}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 text-center">
                      <p className="text-sm font-semibold text-[#0A0A0B] truncate">{cat.name}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        }

        if (section.type === 'featured') {
          const featured = products.filter((p) => p.featured);
          return renderProductSection(
            section,
            featured.length > 0 ? featured : products,
            '/shop?filter=featured'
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
            <section
              key={section.id}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
            >
              <div className="bg-[#F8F8F7] border border-zinc-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
                  {promoBanner.eyebrow && (
                    <p className="text-xs font-semibold text-emerald-700 mb-2">
                      {promoBanner.eyebrow}
                    </p>
                  )}
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B] max-w-xl">
                    {promoBanner.title}
                  </h2>
                  {promoBanner.subtitle && (
                    <p className="mt-3 text-sm sm:text-base text-zinc-600 max-w-lg leading-relaxed">
                      {promoBanner.subtitle}
                    </p>
                  )}
                  <div className="mt-6">
                    <Link
                      to={promoBanner.ctaLink || '/shop'}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
                    >
                      {promoBanner.ctaText || 'Shop Offer'}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
                <div className="lg:col-span-5 bg-white min-h-[240px] relative">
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
            <section
              key={section.id}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-4"
            >
              <div className="border border-zinc-200 rounded-2xl bg-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="max-w-lg">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0B]">
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className="text-sm text-zinc-600 mt-1.5">{section.subtitle}</p>
                  )}
                </div>
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5 min-w-0 lg:min-w-[400px]"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 px-4 py-3 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                  />
                  <button
                    type="submit"
                    disabled={submittingNews}
                    className="px-6 py-3 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {submittingNews ? 'Subscribing...' : 'Subscribe'}
                  </button>
                </form>
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
