import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import { FormattedProductDescription } from '../components/storefront/FormattedProductDescription';
import { ProductCard } from '../components/storefront/ProductCard';
import { ProductGallery } from '../components/storefront/ProductGallery';
import { EmptyState, LoadingSkeleton, SafeImage } from '../components/ui/CommonUI';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';
import { submitProductReview, subscribeApprovedReviews } from '../services/storeService';
import type { PinCodeResult, ProductVariant, Review } from '../types';
import { formatCurrency, formatDate, getDiscountPercent } from '../utils/format';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, profile, isAdmin } = useAuth();
  const {
    products,
    settings,
    loadingCatalog,
    recentlyViewedIds,
    recordRecentlyViewed,
    addToCart,
    setCartDrawerOpen,
    toggleWishlist,
    isWishlisted,
    recordSharedProduct,
    toggleFollowShop,
    userExtras,
  } = useStore();
  const { showToast } = useToast();

  // Match by exact slug, product ID, or reference alias `/s/.../wireless-mic/ui7`
  const product = useMemo(() => {
    if (!slug) return undefined;
    return (
      products.find((p) => p.slug === slug || p.id === slug) ||
      (slug.toLowerCase() === 'ui7'
        ? products.find((p) => p.slug.includes('ui7'))
        : undefined)
    );
  }, [products, slug]);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [pinCode, setPinCode] = useState('');
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<PinCodeResult | null>(null);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants?.[0]);
      setQuantity(1);
      recordRecentlyViewed(product.id);
    }
  }, [product?.id, recordRecentlyViewed]);

  useEffect(() => {
    if (!product?.id) return;
    const unsub = subscribeApprovedReviews(product.id, (items) => setReviews(items));
    return () => unsub();
  }, [product?.id]);

  const activePrice = selectedVariant
    ? selectedVariant.price
    : product?.regularPrice ?? product?.price ?? 0;
  const activeSalePrice = selectedVariant
    ? selectedVariant.salePrice
    : product?.sellingPrice ?? product?.salePrice ?? 0;
  const activeStock = selectedVariant ? selectedVariant.stock : product?.stock ?? 0;
  const activeSku = selectedVariant ? selectedVariant.sku : product?.sku || '';
  const discount = getDiscountPercent(activePrice, activeSalePrice);

  const schemaJsonLd = useMemo(() => {
    if (!product) return null;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Product',
          name: product.name,
          sku: activeSku,
          brand: { '@type': 'Brand', name: product.brand },
          description: product.shortDescription || product.description,
          image: product.images,
          offers: {
            '@type': 'Offer',
            priceCurrency: settings.currency || 'INR',
            price: String(activeSalePrice),
            availability:
              activeStock > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: window.location.origin },
            { '@type': 'ListItem', position: 2, name: 'Shop', item: `${window.location.origin}/shop` },
            { '@type': 'ListItem', position: 3, name: product.name },
          ],
        },
      ],
    };
  }, [product, activeSku, activeSalePrice, activeStock, settings.currency]);

  useDocumentSeo({
    title: product
      ? product.seoTitle || `${product.name} — ${settings.storeName}`
      : `Product Details — ${settings.storeName}`,
    description: product?.seoDescription || product?.shortDescription,
    jsonLd: schemaJsonLd,
  });

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCategory = products.filter(
      (p) => p.id !== product.id && p.categoryId === product.categoryId
    );
    const others = products.filter(
      (p) => p.id !== product.id && p.categoryId !== product.categoryId
    );
    return [...sameCategory, ...others].slice(0, 4);
  }, [products, product]);

  const recentlyViewedOthers = useMemo(() => {
    if (!product) return [];
    return recentlyViewedIds
      .filter((id) => id !== product.id)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is (typeof products)[number] => Boolean(p))
      .slice(0, 4);
  }, [recentlyViewedIds, products, product]);

  const bundleCompanion = useMemo(() => {
    if (!product) return undefined;
    return (
      products.find((p) => p.id !== product.id && p.categoryId === product.categoryId && p.stock > 0) ||
      products.find((p) => p.id !== product.id && p.stock > 0)
    );
  }, [products, product]);

  const handleCheckPinCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinCode.trim();
    if (!/^[1-9][0-9]{5}$/.test(clean)) {
      setPinResult({ serviceable: false, message: 'Enter a valid 6-digit Indian PIN code.' });
      return;
    }
    setPinLoading(true);
    try {
      const res = await fetch(`/api/pincode/${encodeURIComponent(clean)}`);
      const data = (await res.json()) as PinCodeResult;
      setPinResult(data);
    } catch {
      setPinResult({ serviceable: false, message: 'Unable to check PIN code right now.' });
    } finally {
      setPinLoading(false);
    }
  };

  const handleShare = async () => {
    if (product) {
      recordSharedProduct(product.id);
    }
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product?.name, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Product shared & saved to Shared Products!', 'success');
      }
    } catch {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      showToast('Product shared & saved to Shared Products!', 'success');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !product) {
      showToast('Please sign in to submit a product review.', 'info');
      navigate('/login');
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast('Please write at least a brief review (5+ characters).', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitProductReview({
        productId: product.id,
        userId: user.uid,
        userName: profile?.name || user.displayName || user.email?.split('@')[0] || 'Customer',
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
        isAdmin,
      });
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      showToast(
        isAdmin
          ? 'Review published immediately.'
          : 'Thank you! Your review has been submitted for moderation.',
        'success'
      );
    } catch {
      showToast('Could not submit review. Please try again.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loadingCatalog) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <EmptyState
          title="Product not found"
          description="This product may have been unpublished or moved. Explore our live Zeenkart catalog instead."
          action={
            <Link
              to="/shop"
              className="inline-block px-5 py-2.5 bg-[#9F2089] text-white text-sm font-semibold rounded-lg hover:bg-[#7A1668]"
            >
              Browse All Products
            </Link>
          }
        />
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const shopName = `${product.brand} Official`;
  const isShopFollowed = userExtras.followedShops.includes(shopName);
  const averageRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : product.rating || 4.7;
  const totalReviewCount = reviews.length > 0 ? reviews.length : product.reviewCount || 0;

  return (
    <div className="pb-24 md:pb-12 bg-[#F4F5F7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-[#64748B] mb-5 overflow-x-auto whitespace-nowrap no-scrollbar"
        >
          <Link to="/" className="hover:text-[#9F2089]">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link to="/categories" className="hover:text-[#9F2089]">
            Categories
          </Link>
          {product.parentCategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <Link
                to={`/shop?category=${encodeURIComponent(product.categoryId)}`}
                className="hover:text-[#9F2089]"
              >
                {product.parentCategory}
              </Link>
            </>
          )}
          {product.category && product.category !== product.parentCategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <Link
                to={`/shop?category=${encodeURIComponent(product.categoryId)}&sub=${encodeURIComponent(product.category)}`}
                className="hover:text-[#9F2089]"
              >
                {product.category}
              </Link>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[#1F2937] font-medium truncate">{product.name}</span>
        </nav>

        {/* Main PDP Two-Column Card */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
            {/* Left Sticky Gallery (Displays ALL URLs from images array as clickable thumbnail slider) */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <ProductGallery images={product.images} productName={product.name} />
            </div>

            {/* Right Purchase Module */}
            <div className="lg:col-span-6 space-y-5">
              {/* Brand, SKU & Share */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={`/shop?q=${encodeURIComponent(product.brand)}`}
                      className="font-bold text-[#9F2089] hover:underline"
                    >
                      {product.brand}
                    </Link>
                    {product.parentCategory && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{product.parentCategory}</span>
                      </>
                    )}
                    {product.category && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-700">{product.category}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">SKU: {activeSku}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 text-[#9F2089] hover:underline font-bold"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share &amp; Earn
                  </button>
                </div>

                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-[#1F2937] leading-snug">
                  {product.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm">
                  {(product.rating !== undefined && product.rating > 0) || reviews.length > 0 ? (
                    <>
                      <span className="inline-flex items-center gap-1 bg-[#038D63] text-white font-bold px-2.5 py-0.5 rounded-full tabular-nums text-xs">
                        {averageRating.toFixed(1)}
                        <Star className="w-3 h-3 fill-white text-white" />
                      </span>
                      <a
                        href="#reviews"
                        className="text-xs sm:text-sm text-[#64748B] hover:text-[#9F2089] underline underline-offset-2"
                      >
                        {totalReviewCount} ratings &amp; reviews
                      </a>
                      <span className="text-[#E5E7EB]">|</span>
                    </>
                  ) : null}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      activeStock > 0
                        ? 'bg-emerald-50 text-[#038D63] border border-emerald-200'
                        : 'bg-rose-50 text-rose-600 border border-rose-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        activeStock > 0 ? 'bg-[#038D63]' : 'bg-rose-600'
                      }`}
                    />
                    {activeStock > 0 ? `In Stock (${activeStock} available)` : 'Out of Stock'}
                  </span>
                </div>
              </div>

              {/* Price Block: sellingPrice in ₹, regularPrice strikethrough MRP, and automatic % OFF badge */}
              <div className="p-4 rounded-xl bg-[#FDF2F8] border border-pink-200">
                <div className="flex items-baseline flex-wrap gap-2.5">
                  <span className="text-3xl font-extrabold text-[#1F2937] tabular-nums">
                    {formatCurrency(activeSalePrice, settings.currencySymbol)}
                  </span>
                  {activePrice > activeSalePrice && (
                    <>
                      <span className="text-base text-[#64748B] line-through tabular-nums">
                        MRP {formatCurrency(activePrice, settings.currencySymbol)}
                      </span>
                      {discount > 0 && (
                        <span className="rounded-md bg-[#038D63] px-2 py-0.5 text-xs font-extrabold text-white tabular-nums">
                          {discount}% OFF
                        </span>
                      )}
                    </>
                  )}
                  <span className="rounded bg-white px-2 py-0.5 text-xs font-extrabold text-[#9F2089] border border-pink-200">
                    UPI Special Price
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-1.5">
                  Inclusive of all taxes{product.gst ? ` (${product.gst}% GST)` : ''} · Use code{' '}
                  <span className="font-mono font-bold text-[#9F2089]">ZEEN10</span> for extra 10%
                  off · 7 Days Easy Return
                </p>
              </div>

              {/* Selectable Color / Variant Options from variantStock or variants */}
              {product.variants && product.variants.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
                      Select Color / Variant:{' '}
                      <span className="text-[#1F2937] normal-case font-extrabold">
                        {selectedVariant?.name}
                      </span>
                    </p>
                    <span
                      className={`text-xs font-bold ${
                        activeStock > 0 ? 'text-[#038D63]' : 'text-rose-600'
                      }`}
                    >
                      {activeStock > 0 ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {product.variants.map((variant) => {
                      const isSelected = selectedVariant?.id === variant.id;
                      const varOutOfStock = variant.stock <= 0;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`text-left px-3.5 py-2.5 rounded-xl border transition-all ${
                            isSelected
                              ? 'border-[#9F2089] bg-[#FDF2F8] ring-1 ring-[#9F2089]'
                              : 'border-[#E5E7EB] hover:border-[#9F2089]/60 bg-white'
                          } ${varOutOfStock ? 'opacity-60' : ''}`}
                        >
                          <p className="text-xs sm:text-sm font-bold text-[#1F2937] leading-tight capitalize">
                            {variant.name}
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 font-semibold tabular-nums ${
                              varOutOfStock ? 'text-rose-600' : 'text-[#038D63]'
                            }`}
                          >
                            {varOutOfStock ? 'Out of Stock' : `In Stock (${variant.stock})`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity & Purchase CTAs */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-[#E5E7EB] rounded-lg bg-[#F8FAFC] h-12">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-10 h-full flex items-center justify-center text-[#1F2937] hover:bg-pink-50 rounded-l-lg"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-bold text-[#1F2937] tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))}
                      aria-label="Increase quantity"
                      className="w-10 h-full flex items-center justify-center text-[#1F2937] hover:bg-pink-50 rounded-r-lg"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={activeStock <= 0}
                    onClick={() => {
                      addToCart(product, quantity, selectedVariant);
                      setCartDrawerOpen(true);
                    }}
                    className="flex-1 h-12 inline-flex items-center justify-center gap-2 px-5 border-2 border-[#9F2089] text-[#9F2089] bg-white text-sm font-bold rounded-xl hover:bg-[#FDF2F8] transition-colors disabled:opacity-50"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {activeStock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                    className={`h-12 w-12 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                      wishlisted
                        ? 'bg-rose-500 border-rose-500 text-white'
                        : 'border-[#E5E7EB] text-[#64748B] hover:border-rose-500 hover:text-rose-500'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${wishlisted ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={activeStock <= 0}
                  onClick={() => {
                    addToCart(product, quantity, selectedVariant);
                    navigate('/checkout');
                  }}
                  className="w-full h-12 text-sm font-bold text-white bg-[#9F2089] rounded-xl hover:bg-[#7A1668] shadow-sm transition-colors disabled:opacity-50"
                >
                  Buy Now — Cash on Delivery Available
                </button>
              </div>

              {/* PIN Code Delivery Checker */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1F2937]">
                  <MapPin className="w-4 h-4 text-[#9F2089]" />
                  Check Delivery &amp; COD Availability
                </div>
                <form onSubmit={handleCheckPinCode} className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="Enter 6-digit PIN code (e.g. 483501)"
                    className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#9F2089] font-mono"
                  />
                  <button
                    type="submit"
                    disabled={pinLoading}
                    className="px-4 py-2.5 text-sm font-bold bg-[#9F2089] text-white rounded-lg hover:bg-[#7A1668] disabled:opacity-50"
                  >
                    {pinLoading ? 'Checking...' : 'Check'}
                  </button>
                </form>

                {pinResult && (
                  <div
                    className={`text-xs pt-1 ${
                      pinResult.serviceable ? 'text-[#038D63]' : 'text-rose-600'
                    }`}
                  >
                    {pinResult.serviceable ? (
                      <div className="space-y-1">
                        <p className="font-semibold">
                          Deliverable to {pinResult.pinCode} · {pinResult.zone}
                        </p>
                        <p className="text-[#1F2937]">
                          Estimated delivery: <strong>{pinResult.estimatedRange}</strong> ·{' '}
                          {pinResult.codAvailable ? 'Cash on Delivery available' : 'Prepaid only'}
                        </p>
                      </div>
                    ) : (
                      <p className="font-medium">{pinResult.message}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Seller Information Card with Follow Shop button */}
              <div className="p-4 rounded-xl bg-white border border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#FDF2F8] text-[#9F2089] flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B]">Sold by</p>
                    <p className="text-sm font-bold text-[#1F2937]">
                      {shopName} · Zeenkart Mall
                    </p>
                    <p className="text-[11px] text-[#038D63] font-semibold">
                      4.8★ Supplier Rating · 7 Days Easy Returns
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFollowShop(shopName)}
                    className={`px-3.5 py-2 text-xs font-bold rounded-lg border transition-colors ${
                      isShopFollowed
                        ? 'border-slate-300 bg-slate-100 text-slate-700'
                        : 'border-[#9F2089] text-[#9F2089] hover:bg-[#FDF2F8]'
                    }`}
                  >
                    {isShopFollowed ? 'Following Shop' : '+ Follow Shop'}
                  </button>
                  <Link
                    to={`/shop?q=${encodeURIComponent(product.brand)}`}
                    className="px-3.5 py-2 text-xs font-bold text-white bg-[#9F2089] rounded-lg hover:bg-[#7A1668] text-center whitespace-nowrap"
                  >
                    View Shop
                  </Link>
                </div>
              </div>

              {/* Delivery, Return & Warranty Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] space-y-1">
                  <Truck className="w-4 h-4 text-[#0F766E]" />
                  <p className="font-semibold text-[#1F2937]">Fast Dispatch</p>
                  <p className="text-[#64748B] leading-snug">
                    {product.shippingInfo || 'Dispatched in 24 hours across India'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] space-y-1">
                  <RotateCcw className="w-4 h-4 text-[#0F766E]" />
                  <p className="font-semibold text-[#1F2937]">Easy Returns</p>
                  <p className="text-[#64748B] leading-snug">
                    {product.returnPolicy || '7-Day easy return & exchange'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] space-y-1">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
                  <p className="font-semibold text-[#1F2937]">Quality Assured</p>
                  <p className="text-[#64748B] leading-snug">
                    {product.warranty || 'Zeenkart Quality Verified'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Highlights, Formatted HTML/Markdown Description & Specifications */}
        <div className="mt-8 bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-7">
            {product.description && (
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#1F2937] mb-3.5">
                  Product Description
                </h2>
                <FormattedProductDescription description={product.description} />
              </div>
            )}

            {product.tags && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Product Tags
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {product.tags
                    .split(',')
                    .map((tStr) => tStr.trim())
                    .filter(Boolean)
                    .map((tag, idx) => (
                      <Link
                        key={`${tag}_${idx}`}
                        to={`/shop?q=${encodeURIComponent(tag)}`}
                        className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-[#FDF2F8] hover:text-[#9F2089] rounded-md transition-colors"
                      >
                        #{tag}
                      </Link>
                    ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            {product.specifications && product.specifications.length > 0 && (
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#1F2937] mb-3.5">
                  Specifications
                </h2>
                <div className="border border-[#E5E7EB] rounded-xl overflow-hidden divide-y divide-[#E5E7EB]">
                  {product.specifications.map((spec, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 text-sm bg-white odd:bg-[#F8FAFC]"
                    >
                      <div className="col-span-5 px-4 py-3 font-medium text-[#64748B]">
                        {spec.label}
                      </div>
                      <div className="col-span-7 px-4 py-3 text-[#1F2937] font-medium">
                        {spec.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Frequently Bought Together */}
        {bundleCompanion && (
          <section className="mt-8 bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-7">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F2937] mb-5">
              Frequently Bought Together
            </h2>
            <div className="rounded-xl p-5 bg-[#FFFDF7] border border-[#E5E7EB] flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={product.images[0]}
                    alt={product.name}
                    optimizeWidth={200}
                    className="w-20 h-20 rounded-xl object-cover bg-white border border-[#E5E7EB]"
                  />
                  <span className="text-xl font-bold text-[#0F766E]">+</span>
                  <SafeImage
                    src={bundleCompanion.images[0]}
                    alt={bundleCompanion.name}
                    optimizeWidth={200}
                    className="w-20 h-20 rounded-xl object-cover bg-white border border-[#E5E7EB]"
                  />
                </div>
                <div className="text-center sm:text-left">
                  <p className="text-sm font-semibold text-[#1F2937]">
                    {product.name} + {bundleCompanion.name}
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Curated combo · Ships together with Free Delivery above ₹
                    {settings.freeShippingThreshold}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-[#64748B]">Combo Total</p>
                  <p className="text-lg font-bold text-[#1F2937] tabular-nums">
                    {formatCurrency(
                      activeSalePrice + bundleCompanion.salePrice,
                      settings.currencySymbol
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={activeStock <= 0}
                  onClick={() => {
                    addToCart(product, 1, selectedVariant);
                    addToCart(bundleCompanion, 1);
                    setCartDrawerOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#115E59] transition-colors whitespace-nowrap"
                >
                  <Package className="w-4 h-4" />
                  Add Both
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Customer Reviews Section */}
        <section id="reviews" className="mt-8 bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-[#1F2937]">Ratings &amp; Reviews</h2>
              <div className="flex items-center gap-4">
                <span className="text-4xl font-bold text-[#0F766E] tabular-nums">
                  {averageRating.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= Math.round(averageRating)
                            ? 'fill-[#0F766E] text-[#0F766E]'
                            : 'text-[#E5E7EB]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    Based on {totalReviewCount} verified Zeenkart customer ratings
                  </p>
                </div>
              </div>

              {/* Write a Review Form */}
              <form
                onSubmit={handleSubmitReview}
                className="p-5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] space-y-3.5 mt-4"
              >
                <h3 className="text-sm font-bold text-[#1F2937]">Write a Review</h3>
                <div>
                  <p className="text-xs text-[#64748B] mb-1.5">Tap to rate</p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-1"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating
                              ? 'fill-[#0F766E] text-[#0F766E]'
                              : 'text-[#CBD5E1]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Review headline (optional)"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
                <textarea
                  rows={3}
                  required
                  maxLength={1500}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your feedback on quality, fit, value, and delivery..."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2.5 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59] disabled:opacity-50"
                >
                  {submittingReview
                    ? 'Submitting...'
                    : user
                    ? 'Submit Review'
                    : 'Sign In to Review'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {reviews.length === 0 ? (
                <div className="border border-[#E5E7EB] rounded-xl p-8 text-center bg-[#F8FAFC]">
                  <p className="text-sm font-semibold text-[#1F2937]">No published reviews yet</p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Be the first customer to review this item. Approved reviews appear live here.
                  </p>
                </div>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="border border-[#E5E7EB] rounded-xl p-4 sm:p-5 bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5 bg-[#D1FAE5] text-[#115E59] text-xs font-bold px-1.5 py-0.5 rounded">
                          {rev.rating}
                          <Star className="w-3 h-3 fill-[#0F766E] text-[#0F766E]" />
                        </span>
                        <span className="text-sm font-semibold text-[#1F2937]">{rev.userName}</span>
                      </div>
                      <span className="text-xs text-[#64748B]">{formatDate(rev.createdAt)}</span>
                    </div>
                    {rev.title && (
                      <p className="text-sm font-semibold text-[#1F2937]">{rev.title}</p>
                    )}
                    <p className="text-sm text-[#64748B] leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Similar & Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2937] mb-5">
              Similar Products You May Like
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed Products */}
        {recentlyViewedOthers.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2937] mb-5">
              Recently Viewed
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {recentlyViewedOthers.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Purchase Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white border-t border-slate-200 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base font-extrabold text-slate-900 tabular-nums leading-tight">
              {formatCurrency(activeSalePrice, settings.currencySymbol)}
            </p>
            {discount > 0 ? (
              <p className="text-[11px] text-[#038D63] font-bold tabular-nums">
                {discount}% OFF · Free Delivery
              </p>
            ) : (
              <p className="text-[11px] text-[#038D63] font-medium">Free Delivery</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={activeStock <= 0}
              onClick={() => {
                addToCart(product, quantity, selectedVariant);
                setCartDrawerOpen(true);
              }}
              className="px-3.5 py-2.5 text-xs font-bold border-2 border-[#9F2089] text-[#9F2089] rounded-xl disabled:opacity-50"
            >
              Add to Cart
            </button>
            <button
              type="button"
              disabled={activeStock <= 0}
              onClick={() => {
                addToCart(product, quantity, selectedVariant);
                navigate('/checkout');
              }}
              className="px-4 py-2.5 text-xs font-bold bg-[#9F2089] text-white rounded-xl disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
