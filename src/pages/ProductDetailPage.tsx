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
  Truck,
} from 'lucide-react';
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
    addToCart,
    setCartDrawerOpen,
    toggleWishlist,
    isWishlisted,
  } = useStore();
  const { showToast } = useToast();

  // Match by exact slug OR support reference alias `/s/.../wireless-mic/ui7`
  const product = useMemo(() => {
    if (!slug) return undefined;
    return (
      products.find((p) => p.slug === slug) ||
      (slug.toLowerCase() === 'ui7'
        ? products.find((p) => p.slug === 'wireless-mic-ui7')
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
    }
  }, [product?.id]);

  useEffect(() => {
    if (!product?.id) return;
    const unsub = subscribeApprovedReviews(product.id, (items) => setReviews(items));
    return () => unsub();
  }, [product?.id]);

  const activePrice = selectedVariant ? selectedVariant.price : product?.price || 0;
  const activeSalePrice = selectedVariant ? selectedVariant.salePrice : product?.salePrice || 0;
  const activeStock = selectedVariant ? selectedVariant.stock : product?.stock || 0;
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

  const bundleCompanion = useMemo(() => {
    if (!product) return undefined;
    return (
      products.find((p) => p.id !== product.id && p.slug === 'soundpro-creator-tripod-led-kit') ||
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
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product?.name, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Product link copied to clipboard', 'success');
      }
    } catch {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      showToast('Product link copied to clipboard', 'success');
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
          description="This product may have been unpublished or moved. Explore our live catalog instead."
          action={
            <Link
              to="/shop"
              className="inline-block px-5 py-2.5 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg"
            >
              Browse All Products
            </Link>
          }
        />
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const averageRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : product.rating || 4.8;
  const totalReviewCount = reviews.length > 0 ? reviews.length : product.reviewCount || 0;

  return (
    <div className="pb-24 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-500 mb-6 overflow-x-auto whitespace-nowrap">
          <Link to="/" className="hover:text-[#0A0A0B]">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link to="/shop" className="hover:text-[#0A0A0B]">
            Shop
          </Link>
          {product.categoryName && (
            <>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <Link
                to={`/shop?category=${encodeURIComponent(product.categoryId)}`}
                className="hover:text-[#0A0A0B]"
              >
                {product.categoryName}
              </Link>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[#0A0A0B] font-medium truncate">{product.name}</span>
        </nav>

        {/* Contiguous Two-Column PDP Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Sticky Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <ProductGallery images={product.images} productName={product.name} />
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-6 space-y-6">
            {/* Brand, SKU & Rating */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-zinc-700">{product.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">SKU: {activeSku}</span>
                </div>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-[#0A0A0B] font-medium"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </button>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B] leading-snug">
                {product.name}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1 font-semibold text-[#0A0A0B] tabular-nums">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {averageRating.toFixed(1)}
                </span>
                <span className="text-zinc-400">·</span>
                <a href="#reviews" className="text-zinc-600 hover:text-[#0A0A0B] underline underline-offset-2">
                  {totalReviewCount} ratings &amp; reviews
                </a>
                <span className="text-zinc-400">·</span>
                <span
                  className={`font-medium ${
                    activeStock > 5
                      ? 'text-emerald-700'
                      : activeStock > 0
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  {activeStock > 5
                    ? 'In Stock — Ready to Ship'
                    : activeStock > 0
                    ? `Only ${activeStock} left in stock`
                    : 'Currently Out of Stock'}
                </span>
              </div>
            </div>

            {/* Pricing Presentation */}
            <div className="py-4 border-y border-zinc-200">
              <div className="flex items-baseline flex-wrap gap-3">
                <span className="text-3xl font-bold text-[#0A0A0B] tabular-nums">
                  {formatCurrency(activeSalePrice, settings.currencySymbol)}
                </span>
                {discount > 0 && (
                  <>
                    <span className="text-base text-zinc-400 line-through tabular-nums">
                      MRP {formatCurrency(activePrice, settings.currencySymbol)}
                    </span>
                    <span className="text-sm font-bold text-emerald-700 tabular-nums">
                      Save {discount}% ({formatCurrency(activePrice - activeSalePrice, settings.currencySymbol)})
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Inclusive of all taxes · GST invoice included · Use code{' '}
                <span className="font-mono font-semibold text-[#0A0A0B]">KRONA10</span> for extra 10% off above ₹999
              </p>
            </div>

            {product.shortDescription && (
              <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed">
                {product.shortDescription}
              </p>
            )}

            {/* Variant Selector */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-zinc-700">
                  Select {product.variants[0].optionType || 'Edition'}:{' '}
                  <span className="text-[#0A0A0B]">{selectedVariant?.name}</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`text-left p-3 rounded-xl border transition-all ${
                          isSelected
                            ? 'border-[#0A0A0B] bg-zinc-50 ring-1 ring-[#0A0A0B]'
                            : 'border-zinc-200 hover:border-zinc-400 bg-white'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#0A0A0B] leading-tight">
                          {variant.name}
                        </p>
                        <p className="text-xs text-zinc-600 mt-1 tabular-nums">
                          {formatCurrency(variant.salePrice, settings.currencySymbol)}
                          {variant.stock <= 0 ? ' · Out of stock' : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Primary Purchase CTAs */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-zinc-300 rounded-lg bg-white h-12">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-11 h-full flex items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-l-lg"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))}
                    aria-label="Increase quantity"
                    className="w-11 h-full flex items-center justify-center text-zinc-700 hover:bg-zinc-100 rounded-r-lg"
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
                  className="flex-1 h-12 inline-flex items-center justify-center gap-2 px-5 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors disabled:bg-zinc-200 disabled:text-zinc-500"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {activeStock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`h-12 w-12 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                    wishlisted
                      ? 'bg-[#0A0A0B] border-[#0A0A0B] text-white'
                      : 'border-zinc-300 text-zinc-700 hover:border-[#0A0A0B]'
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
                className="w-full h-12 text-sm font-semibold text-[#0A0A0B] bg-[#F4F4F2] border border-zinc-300 rounded-lg hover:bg-zinc-200/70 transition-colors disabled:opacity-50"
              >
                Buy Now — Cash on Delivery Available
              </button>
            </div>

            {/* PIN Code Delivery Availability Checker */}
            <div className="p-4 rounded-xl bg-[#F8F8F7] border border-zinc-200 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0A0B]">
                <MapPin className="w-4 h-4" />
                Check Delivery &amp; COD Availability
              </div>
              <form onSubmit={handleCheckPinCode} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Enter 6-digit PIN code (e.g. 110005)"
                  className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B] font-mono"
                />
                <button
                  type="submit"
                  disabled={pinLoading}
                  className="px-4 py-2.5 text-sm font-semibold bg-[#0A0A0B] text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                >
                  {pinLoading ? 'Checking...' : 'Check'}
                </button>
              </form>

              {pinResult && (
                <div
                  className={`text-xs pt-1 ${
                    pinResult.serviceable ? 'text-emerald-800' : 'text-red-700'
                  }`}
                >
                  {pinResult.serviceable ? (
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Deliverable to {pinResult.pinCode} · {pinResult.zone}
                      </p>
                      <p className="text-zinc-700">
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

            {/* Delivery, Return & Warranty Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-zinc-200 bg-white space-y-1">
                <Truck className="w-4 h-4 text-[#0A0A0B]" />
                <p className="font-semibold text-[#0A0A0B]">Fast Dispatch</p>
                <p className="text-zinc-500 leading-snug">
                  {product.shippingInfo || 'Dispatched in 24 hours across India'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-zinc-200 bg-white space-y-1">
                <RotateCcw className="w-4 h-4 text-[#0A0A0B]" />
                <p className="font-semibold text-[#0A0A0B]">Easy Replacement</p>
                <p className="text-zinc-500 leading-snug">
                  {product.returnPolicy || '7-Day replacement for defects'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-zinc-200 bg-white space-y-1">
                <ShieldCheck className="w-4 h-4 text-[#0A0A0B]" />
                <p className="font-semibold text-[#0A0A0B]">Warranty Included</p>
                <p className="text-zinc-500 leading-snug">
                  {product.warranty || '6 Months Store Replacement Warranty'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Highlights, Description & Technical Specifications */}
        <div className="mt-16 pt-12 border-t border-zinc-200 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-8">
            {product.highlights && product.highlights.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-[#0A0A0B] mb-4">Key Highlights</h2>
                <ul className="space-y-2.5">
                  {product.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] text-zinc-700">
                      <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {product.description && (
              <div>
                <h2 className="text-xl font-bold text-[#0A0A0B] mb-3">Product Overview</h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            {product.specifications && product.specifications.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-[#0A0A0B] mb-4">Technical Specifications</h2>
                <div className="border border-zinc-200 rounded-xl overflow-hidden divide-y divide-zinc-200">
                  {product.specifications.map((spec, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 text-sm bg-white odd:bg-[#FAFAFA]"
                    >
                      <div className="col-span-5 px-4 py-3 font-medium text-zinc-600">
                        {spec.label}
                      </div>
                      <div className="col-span-7 px-4 py-3 text-[#0A0A0B]">{spec.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Frequently Bought Together */}
        {bundleCompanion && (
          <section className="mt-16 pt-12 border-t border-zinc-200">
            <h2 className="text-xl font-bold text-[#0A0A0B] mb-6">Frequently Bought Together</h2>
            <div className="border border-zinc-200 rounded-2xl p-6 bg-[#F8F8F7] flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={product.images[0]}
                    alt={product.name}
                    optimizeWidth={200}
                    className="w-20 h-20 rounded-xl object-cover bg-white border border-zinc-200"
                  />
                  <span className="text-xl font-bold text-zinc-400">+</span>
                  <SafeImage
                    src={bundleCompanion.images[0]}
                    alt={bundleCompanion.name}
                    optimizeWidth={200}
                    className="w-20 h-20 rounded-xl object-cover bg-white border border-zinc-200"
                  />
                </div>
                <div className="text-center sm:text-left">
                  <p className="text-sm font-semibold text-[#0A0A0B]">
                    {product.name} + {bundleCompanion.name}
                  </p>
                  <p className="text-xs text-zinc-600 mt-1">
                    Complete creator setup ready out of the box · Free Express Shipping included
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-zinc-500">Bundle Total</p>
                  <p className="text-lg font-bold text-[#0A0A0B] tabular-nums">
                    {formatCurrency(activeSalePrice + bundleCompanion.salePrice, settings.currencySymbol)}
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
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap"
                >
                  <Package className="w-4 h-4" />
                  Add Both to Bag
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Customer Reviews Section */}
        <section id="reviews" className="mt-16 pt-12 border-t border-zinc-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-xl font-bold text-[#0A0A0B]">Customer Reviews</h2>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-bold text-[#0A0A0B] tabular-nums">
                  {averageRating.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= Math.round(averageRating)
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-zinc-300'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    Based on {totalReviewCount} verified storefront ratings
                  </p>
                </div>
              </div>

              {/* Write a Review Form */}
              <form
                onSubmit={handleSubmitReview}
                className="p-5 rounded-xl border border-zinc-200 bg-[#F8F8F7] space-y-4 mt-6"
              >
                <h3 className="text-sm font-bold text-[#0A0A0B]">Write a Review</h3>
                <div>
                  <p className="text-xs text-zinc-600 mb-1.5">Your Rating</p>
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
                              ? 'fill-amber-500 text-amber-500'
                              : 'text-zinc-300'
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
                  className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                />
                <textarea
                  rows={3}
                  required
                  maxLength={1500}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with sound quality, build, and delivery..."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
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
                <div className="border border-zinc-200 rounded-xl p-8 text-center">
                  <p className="text-sm font-semibold text-[#0A0A0B]">No published reviews yet</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Be the first customer to review this product. Reviews appear live after moderation.
                  </p>
                </div>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="border border-zinc-200 rounded-xl p-5 bg-white space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating ? 'fill-amber-500 text-amber-500' : 'text-zinc-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-sm font-semibold text-[#0A0A0B]">{rev.userName}</span>
                      </div>
                      <span className="text-xs text-zinc-400">{formatDate(rev.createdAt)}</span>
                    </div>
                    {rev.title && (
                      <p className="text-sm font-semibold text-[#0A0A0B]">{rev.title}</p>
                    )}
                    <p className="text-sm text-zinc-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-zinc-200">
            <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0B] mb-6">
              You May Also Like
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Purchase Bar (<= 15% Viewport Height) */}
      <div className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white border-t border-zinc-200 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base font-bold text-[#0A0A0B] tabular-nums leading-tight">
              {formatCurrency(activeSalePrice, settings.currencySymbol)}
            </p>
            {discount > 0 && (
              <p className="text-[11px] text-emerald-700 font-medium tabular-nums">
                {discount}% OFF · COD Ready
              </p>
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
              className="px-4 py-2.5 text-xs font-semibold border border-[#0A0A0B] text-[#0A0A0B] rounded-lg disabled:opacity-50"
            >
              Add to Bag
            </button>
            <button
              type="button"
              disabled={activeStock <= 0}
              onClick={() => {
                addToCart(product, quantity, selectedVariant);
                navigate('/checkout');
              }}
              className="px-4 py-2.5 text-xs font-semibold bg-[#0A0A0B] text-white rounded-lg disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
