import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  Search,
  Shield,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/format';
import { SafeImage } from '../ui/CommonUI';

export function Header() {
  const { settings, products, categories, cartCount, wishlistIds, setCartDrawerOpen } = useStore();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.categoryName || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200/90">
      {/* Slim Dismissible Announcement Bar */}
      {settings.announcementEnabled && settings.announcementText && !announcementDismissed && (
        <div className="bg-[#0A0A0B] text-white text-xs h-9 px-4 flex items-center justify-center relative">
          <p className="truncate pr-6 text-center font-medium tracking-wide">
            {settings.announcementText}
          </p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Three-Zone Top Bar */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-2 -ml-2 text-[#0A0A0B] hover:bg-zinc-100 rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0A0A0B] whitespace-nowrap shrink-0"
          >
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.storeName}
                referrerPolicy="no-referrer"
                className="h-7 w-auto object-contain"
              />
            ) : (
              <span>{settings.storeName}</span>
            )}
          </Link>
        </div>

        {/* Zone 2: Clean Desktop Navigation Links */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-zinc-600"
        >
          <Link
            to="/shop"
            className="hover:text-[#0A0A0B] transition-colors whitespace-nowrap shrink-0"
          >
            Shop All
          </Link>
          <Link
            to="/product/wireless-mic-ui7"
            className="hover:text-[#0A0A0B] transition-colors whitespace-nowrap shrink-0"
          >
            UI7 Wireless Mic
          </Link>
          <Link
            to="/shop?category=cat_earbuds"
            className="hover:text-[#0A0A0B] transition-colors whitespace-nowrap shrink-0"
          >
            Audio
          </Link>
          <Link
            to="/shop?category=cat_smartwatches"
            className="hover:text-[#0A0A0B] transition-colors whitespace-nowrap shrink-0"
          >
            Wearables
          </Link>
          <Link
            to="/track-order"
            className="hover:text-[#0A0A0B] transition-colors whitespace-nowrap shrink-0"
          >
            Track Order
          </Link>
        </nav>

        {/* Zone 3: Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search products"
            className="p-2.5 text-zinc-700 hover:text-[#0A0A0B] hover:bg-zinc-100 rounded-lg transition-colors"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-2.5 text-zinc-700 hover:text-[#0A0A0B] hover:bg-zinc-100 rounded-lg transition-colors hidden sm:inline-flex"
          >
            <Heart className="w-[18px] h-[18px]" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#0A0A0B] text-white text-[10px] font-semibold rounded-full flex items-center justify-center tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A0A0B] border border-zinc-300 rounded-lg hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin
            </Link>
          )}

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'My account' : 'Sign in'}
            className="p-2.5 text-zinc-700 hover:text-[#0A0A0B] hover:bg-zinc-100 rounded-lg transition-colors"
          >
            <User className="w-[18px] h-[18px]" />
          </Link>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label="Shopping bag"
            className="relative inline-flex items-center gap-2 px-3 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Bag</span>
            <span className="tabular-nums font-mono">{cartCount}</span>
          </button>
        </div>
      </header>

      {/* Expandable Search Bar with Live Suggestions */}
      {searchOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 sm:px-6 lg:px-8 py-4 shadow-lg">
          <div className="max-w-3xl mx-auto">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, SKU, brand, or category (e.g. UI7, ANC, Watch)..."
                className="w-full pl-10 pr-24 py-2.5 text-sm bg-zinc-50 border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B] focus:bg-white transition-colors"
              />
              <div className="absolute right-2 flex items-center gap-1">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-zinc-400 hover:text-zinc-700"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium bg-[#0A0A0B] text-white rounded-md hover:bg-zinc-800"
                >
                  Search
                </button>
              </div>
            </form>

            {suggestions.length > 0 && (
              <div className="mt-3 divide-y divide-zinc-100 border border-zinc-200 rounded-lg overflow-hidden bg-white">
                {suggestions.map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="flex items-center gap-3.5 px-3.5 py-2.5 hover:bg-zinc-50 transition-colors"
                  >
                    <SafeImage
                      src={item.images[0]}
                      alt={item.name}
                      optimizeWidth={120}
                      className="w-11 h-11 rounded-md object-cover bg-zinc-100 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#0A0A0B] truncate">{item.name}</p>
                      <p className="text-xs text-zinc-500">
                        {item.brand} · {item.sku}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-[#0A0A0B] tabular-nums shrink-0">
                      {formatCurrency(item.salePrice, settings.currencySymbol)}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            {searchQuery.trim().length > 1 && suggestions.length === 0 && (
              <p className="mt-3 text-xs text-zinc-500">
                No direct matches for "{searchQuery}". Press Enter to browse all catalog filters.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[300px] max-w-[85vw] h-full bg-white flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 h-16 border-b border-zinc-200">
              <span className="font-bold text-base text-[#0A0A0B]">{settings.storeName}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-zinc-600 hover:bg-zinc-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <div className="space-y-1">
                <p className="text-xs font-medium text-zinc-400 mb-2">Storefront</p>
                {[
                  { label: 'Home', to: '/' },
                  { label: 'Shop All Products', to: '/shop' },
                  { label: 'UI7 Pro Wireless Mic', to: '/product/wireless-mic-ui7' },
                  { label: 'Track Order', to: '/track-order' },
                  { label: `Wishlist (${wishlistIds.length})`, to: '/wishlist' },
                  { label: user ? 'My Account & Orders' : 'Sign In / Create Account', to: user ? '/account' : '/login' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 text-sm font-medium text-[#0A0A0B] rounded-lg hover:bg-zinc-100"
                  >
                    {link.label}
                  </Link>
                ))}
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold text-[#0A0A0B] bg-zinc-100 rounded-lg mt-2"
                  >
                    <Shield className="w-4 h-4" />
                    Admin Dashboard
                  </Link>
                )}
              </div>

              <div className="space-y-1 pt-4 border-t border-zinc-200">
                <p className="text-xs font-medium text-zinc-400 mb-2">Categories</p>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${encodeURIComponent(cat.id)}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 text-sm text-zinc-700 hover:text-[#0A0A0B] hover:bg-zinc-50 rounded-lg"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-zinc-200 text-xs text-zinc-500">
              Need help? {settings.phone}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
