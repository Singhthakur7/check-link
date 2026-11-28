import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronDown,
  Clock,
  Heart,
  Menu,
  Mic,
  Search,
  Shield,
  ShoppingCart,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, getDiscountPercent } from '../../utils/format';
import { POPULAR_SEARCHES } from '../../utils/seedData';
import { SafeImage } from '../ui/CommonUI';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function Header() {
  const {
    settings,
    products,
    categories,
    cartCount,
    wishlistIds,
    searchHistory,
    addSearchHistory,
    removeSearchHistoryItem,
    clearSearchHistory,
    setCartDrawerOpen,
  } = useStore();
  const { user, profile, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listeningVoice, setListeningVoice] = useState(false);
  const [activeMegaCatId, setActiveMegaCatId] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  const voiceSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(target) &&
        (!mobileSearchRef.current || !mobileSearchRef.current.contains(target))
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const productSuggestions = useMemo(() => {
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
      .slice(0, 5);
  }, [products, searchQuery]);

  const categorySuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return categories
      .filter((c) => c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q))
      .slice(0, 3);
  }, [categories, searchQuery]);

  const executeSearch = (term: string) => {
    const clean = term.trim();
    if (clean) addSearchHistory(clean);
    setSearchQuery(clean);
    setSearchFocused(false);
    setMobileMenuOpen(false);
    navigate(clean ? `/shop?q=${encodeURIComponent(clean)}` : '/shop');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchQuery);
  };

  const handleVoiceSearch = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setListeningVoice(true);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        setListeningVoice(false);
        if (transcript.trim()) {
          executeSearch(transcript.trim());
        }
      };
      recognition.onerror = () => {
        setListeningVoice(false);
        showToast('Could not capture voice input. Try typing instead.', 'info');
      };
      recognition.onend = () => setListeningVoice(false);
      recognition.start();
    } catch {
      setListeningVoice(false);
    }
  };

  const activeMegaCategory = useMemo(
    () => categories.find((c) => c.id === activeMegaCatId) || null,
    [categories, activeMegaCatId]
  );

  const megaProducts = useMemo(() => {
    if (!activeMegaCategory) return [];
    return products.filter((p) => p.categoryId === activeMegaCategory.id).slice(0, 3);
  }, [products, activeMegaCategory]);

  const searchDropdownContent = (
    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#E5E7EB] rounded-xl shadow-xl z-50 overflow-hidden max-h-[70vh] overflow-y-auto">
      {searchQuery.trim() ? (
        <div className="divide-y divide-[#E5E7EB]">
          {categorySuggestions.length > 0 && (
            <div className="p-3">
              <p className="text-[11px] font-semibold text-[#64748B] px-2 mb-1.5">Categories</p>
              <div className="flex flex-wrap gap-1.5 px-1">
                {categorySuggestions.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSearchFocused(false);
                      navigate(`/shop?category=${encodeURIComponent(cat.id)}`);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#D1FAE5]/45 hover:bg-[#D1FAE5] rounded-lg transition-colors"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {productSuggestions.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {productSuggestions.map((item) => {
                const disc = getDiscountPercent(item.price, item.salePrice);
                return (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    onClick={() => {
                      addSearchHistory(searchQuery.trim());
                      setSearchFocused(false);
                    }}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <SafeImage
                      src={item.images[0]}
                      alt={item.name}
                      optimizeWidth={120}
                      className="w-11 h-11 rounded-lg object-cover bg-[#FFFDF7] border border-[#E5E7EB] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#1F2937] truncate">{item.name}</p>
                      <p className="text-xs text-[#64748B] truncate">
                        {item.brand} · {item.categoryName}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-[#1F2937] tabular-nums">
                        {formatCurrency(item.salePrice, settings.currencySymbol)}
                      </p>
                      {disc > 0 && (
                        <p className="text-[11px] font-semibold text-[#E85D4F] tabular-nums">
                          {disc}% off
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => executeSearch(searchQuery)}
                className="w-full py-2.5 px-4 text-xs font-semibold text-[#0F766E] hover:bg-[#D1FAE5]/30 flex items-center justify-center gap-1.5"
              >
                View all results for &ldquo;{searchQuery.trim()}&rdquo;
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="p-4 text-center space-y-2">
              <p className="text-sm font-medium text-[#1F2937]">
                No exact match for &ldquo;{searchQuery.trim()}&rdquo;
              </p>
              <p className="text-xs text-[#64748B]">Try one of these popular Zeenkart searches:</p>
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {POPULAR_SEARCHES.slice(0, 5).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => executeSearch(term)}
                    className="px-2.5 py-1 text-xs font-medium text-[#1F2937] bg-[#F8FAFC] border border-[#E5E7EB] rounded-md hover:border-[#0F766E] hover:text-[#0F766E]"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 space-y-4">
          {searchHistory.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#1F2937] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                  Recent Searches
                </span>
                <button
                  type="button"
                  onClick={clearSearchHistory}
                  className="text-xs font-medium text-[#0F766E] hover:underline"
                >
                  Clear history
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {searchHistory.map((term) => (
                  <div
                    key={term}
                    className="inline-flex items-center bg-[#F8FAFC] border border-[#E5E7EB] rounded-md overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => executeSearch(term)}
                      className="px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:text-[#0F766E]"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSearchHistoryItem(term)}
                      aria-label={`Remove ${term} from history`}
                      className="px-1.5 py-1 text-[#64748B] hover:text-[#E85D4F]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="text-xs font-semibold text-[#1F2937] inline-flex items-center gap-1.5 mb-2">
              <TrendingUp className="w-3.5 h-3.5 text-[#0F766E]" />
              Popular Searches
            </span>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => executeSearch(term)}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-[#FFFDF7] border border-[#E5E7EB] rounded-md hover:border-[#0F766E] hover:text-[#0F766E] transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div
      className="sticky top-0 z-40 bg-white border-b border-[#E5E7EB]"
      onMouseLeave={() => setActiveMegaCatId(null)}
    >
      {/* Slim Dismissible Announcement Bar (Desktop & Tablet) */}
      {settings.announcementEnabled && settings.announcementText && !announcementDismissed && (
        <div className="hidden sm:flex bg-[#115E59] text-white text-xs h-8 px-4 items-center justify-center relative">
          <p className="truncate pr-8 text-center font-medium">{settings.announcementText}</p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-teal-200 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Header Row */}
      <header className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 lg:gap-6">
        {/* Brand Zone + Mobile Menu */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-2 -ml-1.5 text-[#1F2937] hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link
            to="/"
            className="flex items-center gap-2 whitespace-nowrap shrink-0 group"
            aria-label="Zeenkart Home"
          >
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="Zeenkart"
                referrerPolicy="no-referrer"
                className="h-7 w-auto object-contain"
              />
            ) : (
              <>
                <span className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center font-extrabold text-base tracking-tight shadow-xs group-hover:bg-[#115E59] transition-colors">
                  Z
                </span>
                <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0F766E]">
                  Zeenkart
                </span>
              </>
            )}
          </Link>
        </div>

        {/* Desktop & Tablet Wide Search Bar */}
        <div ref={searchContainerRef} className="hidden md:block flex-1 max-w-2xl relative">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Try Kurtis, Linen Shirt, Earbuds, Ceramic Set or Search by Code..."
              className="w-full pl-10 pr-20 py-2.5 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-[#1F2937] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#0F766E] focus:ring-2 focus:ring-[#D1FAE5] transition-all"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="p-1 text-[#64748B] hover:text-[#1F2937]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {voiceSupported && (
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  aria-label="Voice search"
                  className={`p-1.5 rounded-md transition-colors ${
                    listeningVoice
                      ? 'bg-[#E85D4F] text-white'
                      : 'text-[#64748B] hover:text-[#0F766E] hover:bg-[#D1FAE5]/40'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
          {searchFocused && searchDropdownContent}
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {isAdmin && (
            <Link
              to="/admin"
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F766E] bg-[#D1FAE5]/50 border border-[#0F766E]/20 rounded-lg hover:bg-[#D1FAE5] transition-colors whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin
            </Link>
          )}

          <Link
            to="/track-order"
            className="hidden xl:inline-flex items-center px-2.5 py-2 text-xs font-medium text-[#1F2937] hover:text-[#0F766E] transition-colors whitespace-nowrap"
          >
            Track Order
          </Link>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative flex flex-col items-center justify-center px-2 py-1.5 text-[#1F2937] hover:text-[#0F766E] rounded-lg transition-colors"
          >
            <Heart className="w-5 h-5" />
            <span className="hidden lg:block text-[11px] font-medium mt-0.5 leading-none">
              Wishlist
            </span>
            {wishlistIds.length > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 bg-[#E85D4F] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'My account' : 'Sign in'}
            className="hidden sm:flex flex-col items-center justify-center px-2.5 py-1.5 text-[#1F2937] hover:text-[#0F766E] rounded-lg transition-colors"
          >
            <User className="w-5 h-5" />
            <span className="hidden lg:block text-[11px] font-medium mt-0.5 leading-none max-w-[72px] truncate">
              {user ? profile?.name?.split(' ')[0] || 'Account' : 'Profile'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label="Shopping cart"
            className="relative inline-flex items-center gap-2 px-3 py-2 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="hidden sm:inline">Cart</span>
            <span className="tabular-nums font-mono bg-white/20 px-1.5 py-0.5 rounded text-[11px]">
              {cartCount}
            </span>
          </button>
        </div>
      </header>

      {/* Compact App-Style Mobile Search Bar (< md) */}
      <div ref={mobileSearchRef} className="md:hidden px-3 pb-2.5 bg-white relative">
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search fashion, home, beauty, gadgets..."
            className="w-full pl-9 pr-14 py-2 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-[#1F2937] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#0F766E]"
          />
          <div className="absolute right-2 flex items-center gap-1">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-1 text-[#64748B]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            {voiceSupported && (
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label="Voice search"
                className={`p-1 rounded-md ${
                  listeningVoice ? 'bg-[#E85D4F] text-white' : 'text-[#64748B]'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
        {searchFocused && <div className="relative">{searchDropdownContent}</div>}
      </div>

      {/* Desktop Category Navigation Strip with Clean Mega-Dropdown */}
      <nav
        aria-label="Product categories"
        className="hidden lg:block border-t border-[#E5E7EB] bg-white relative"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-11 flex items-center justify-between gap-5 overflow-x-auto no-scrollbar">
          <Link
            to="/shop"
            onMouseEnter={() => setActiveMegaCatId(null)}
            className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] whitespace-nowrap shrink-0"
          >
            All Products
          </Link>
          {categories.slice(0, 9).map((cat) => {
            const isOpen = activeMegaCatId === cat.id;
            return (
              <Link
                key={cat.id}
                to={`/shop?category=${encodeURIComponent(cat.id)}`}
                onMouseEnter={() => setActiveMegaCatId(cat.id)}
                onClick={() => setActiveMegaCatId(null)}
                className={`inline-flex items-center gap-1 h-full text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isOpen
                    ? 'border-[#0F766E] text-[#0F766E]'
                    : 'border-transparent text-[#1F2937] hover:text-[#0F766E]'
                }`}
              >
                {cat.name}
                <ChevronDown className="w-3 h-3 opacity-60" />
              </Link>
            );
          })}
          <Link
            to="/shop?minDiscount=40"
            onMouseEnter={() => setActiveMegaCatId(null)}
            className="text-xs font-semibold text-[#E85D4F] hover:underline whitespace-nowrap shrink-0"
          >
            Mega Deals
          </Link>
        </div>

        {/* Category Mega-Dropdown */}
        {activeMegaCategory && (
          <div className="absolute left-0 right-0 top-full bg-white border-b border-[#E5E7EB] shadow-lg z-40">
            <div className="max-w-7xl mx-auto px-8 py-6 grid grid-cols-12 gap-6 items-center">
              <div className="col-span-4 space-y-2.5 pr-4 border-r border-[#E5E7EB]">
                <p className="text-xs font-semibold text-[#0F766E]">Department Spotlight</p>
                <h3 className="text-lg font-bold text-[#1F2937]">{activeMegaCategory.name}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  {activeMegaCategory.description ||
                    'Explore top-rated styles, everyday deals, and verified quality picks.'}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <Link
                    to={`/shop?category=${encodeURIComponent(activeMegaCategory.id)}`}
                    onClick={() => setActiveMegaCatId(null)}
                    className="px-3.5 py-2 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59]"
                  >
                    Shop All {activeMegaCategory.name}
                  </Link>
                  <Link
                    to={`/shop?category=${encodeURIComponent(activeMegaCategory.id)}&sort=price_asc`}
                    onClick={() => setActiveMegaCatId(null)}
                    className="px-3.5 py-2 border border-[#E5E7EB] text-[#1F2937] text-xs font-medium rounded-lg hover:border-[#0F766E]"
                  >
                    Budget Picks
                  </Link>
                </div>
              </div>

              <div className="col-span-8">
                {megaProducts.length > 0 ? (
                  <div className="grid grid-cols-3 gap-4">
                    {megaProducts.map((p) => (
                      <Link
                        key={p.id}
                        to={`/product/${p.slug}`}
                        onClick={() => setActiveMegaCatId(null)}
                        className="flex items-center gap-3 p-2.5 rounded-lg border border-[#E5E7EB] hover:border-[#0F766E] bg-[#F8FAFC] transition-colors"
                      >
                        <SafeImage
                          src={p.images[0]}
                          alt={p.name}
                          optimizeWidth={160}
                          className="w-14 h-14 rounded-md object-cover bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1F2937] line-clamp-2">
                            {p.name}
                          </p>
                          <p className="text-xs font-bold text-[#0F766E] tabular-nums mt-1">
                            {formatCurrency(p.salePrice, settings.currencySymbol)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-4 rounded-xl bg-[#FFFDF7] border border-[#E5E7EB]">
                    <div>
                      <p className="text-sm font-semibold text-[#1F2937]">
                        Explore curated picks in {activeMegaCategory.name}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Free delivery on eligible orders · Cash on Delivery available
                      </p>
                    </div>
                    <Link
                      to={`/shop?category=${encodeURIComponent(activeMegaCategory.id)}`}
                      onClick={() => setActiveMegaCatId(null)}
                      className="text-xs font-semibold text-[#0F766E] hover:underline"
                    >
                      Browse now
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/50 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[300px] max-w-[85vw] h-full bg-white flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 h-16 bg-[#0F766E] text-white">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-md bg-white text-[#0F766E] flex items-center justify-center font-extrabold text-sm">
                  Z
                </span>
                <span className="font-bold text-base tracking-tight">Zeenkart</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-teal-100 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="p-3 rounded-lg bg-[#FFFDF7] border border-[#E5E7EB]">
                <p className="text-xs text-[#64748B]">
                  {user ? `Signed in as ${profile?.name || user.email || user.phoneNumber}` : 'Welcome to Zeenkart'}
                </p>
                <Link
                  to={user ? '/account' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-block mt-1.5 text-xs font-semibold text-[#0F766E] hover:underline"
                >
                  {user ? 'Go to My Account & Orders' : 'Sign In / Create Account'}
                </Link>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#64748B] px-2 mb-1.5">Quick Links</p>
                {[
                  { label: 'Home', to: '/' },
                  { label: 'Shop All Products', to: '/shop' },
                  { label: 'Deals Under ₹999', to: '/shop?maxPrice=999' },
                  { label: 'Track Your Order', to: '/track-order' },
                  { label: `Saved Wishlist (${wishlistIds.length})`, to: '/wishlist' },
                  { label: 'Help Center & FAQs', to: '/policy/help' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 text-sm font-medium text-[#1F2937] rounded-lg hover:bg-[#F8FAFC] hover:text-[#0F766E]"
                  >
                    {link.label}
                  </Link>
                ))}
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold text-[#0F766E] bg-[#D1FAE5]/60 rounded-lg mt-2"
                  >
                    <Shield className="w-4 h-4" />
                    Admin Dashboard
                  </Link>
                )}
              </div>

              <div className="space-y-1 pt-4 border-t border-[#E5E7EB]">
                <p className="text-xs font-semibold text-[#64748B] px-2 mb-1.5">Shop by Category</p>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${encodeURIComponent(cat.id)}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 text-sm text-[#1F2937] hover:text-[#0F766E] hover:bg-[#F8FAFC] rounded-lg"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-[#E5E7EB] bg-[#F8FAFC] text-xs text-[#64748B]">
              Customer Support: <span className="font-semibold text-[#1F2937]">{settings.phone}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
