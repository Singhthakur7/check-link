import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Camera,
  ChevronDown,
  ChevronRight,
  Clock,
  Grid2X2,
  Heart,
  MapPin,
  Menu,
  Mic,
  Package,
  Scale,
  Search,
  Shield,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, getDiscountPercent } from '../../utils/format';
import { POPULAR_SEARCHES } from '../../utils/seedData';
import { SafeImage } from '../ui/CommonUI';
import { ZeenkartLogo } from './ZeenkartSplashAndOnboarding';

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
    language,
    setLanguageModalOpen,
    t,
    deliveryLocation,
    setLocationModalOpen,
    setAuthSheetOpen,
    replayOnboarding,
  } = useStore();
  const { user, profile, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listeningVoice, setListeningVoice] = useState(false);
  const [activeMegaCatId, setActiveMegaCatId] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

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
          (p.category || '').toLowerCase().includes(q) ||
          (p.parentCategory || '').toLowerCase().includes(q) ||
          (p.tags || '').toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.categoryName || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, searchQuery]);

  const categorySuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return categories
      .filter((c) => c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q))
      .slice(0, 4);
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
    if (!SpeechRec) {
      showToast('Voice search is not supported in this browser. Try typing a keyword.', 'info');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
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
    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden max-h-[70vh] overflow-y-auto">
      {searchQuery.trim() ? (
        <div className="divide-y divide-slate-100">
          {categorySuggestions.length > 0 && (
            <div className="p-3">
              <p className="text-[11px] font-semibold text-slate-500 px-2 mb-1.5">Categories</p>
              <div className="flex flex-wrap gap-1.5 px-1">
                {categorySuggestions.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSearchFocused(false);
                      navigate(`/shop?category=${encodeURIComponent(cat.id)}`);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-[#9F2089] bg-[#FDF2F8] hover:bg-[#FCE7F3] rounded-lg transition-colors"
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
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors"
                  >
                    <SafeImage
                      src={item.images[0]}
                      alt={item.name}
                      optimizeWidth={120}
                      className="w-11 h-11 rounded-lg object-cover bg-slate-50 border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {item.brand} · {item.categoryName}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatCurrency(item.salePrice, settings.currencySymbol)}
                      </p>
                      {disc > 0 && (
                        <p className="text-[11px] font-semibold text-[#038D63] tabular-nums">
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
                className="w-full py-2.5 px-4 text-xs font-bold text-[#9F2089] hover:bg-[#FDF2F8] flex items-center justify-center gap-1.5"
              >
                View all results for &ldquo;{searchQuery.trim()}&rdquo;
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="p-4 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900">
                No exact match for &ldquo;{searchQuery.trim()}&rdquo;
              </p>
              <p className="text-xs text-slate-500">Try one of these popular Zeenkart searches:</p>
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {POPULAR_SEARCHES.slice(0, 6).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => executeSearch(term)}
                    className="px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md hover:border-[#9F2089] hover:text-[#9F2089]"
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
                <span className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Recent Searches
                </span>
                <button
                  type="button"
                  onClick={clearSearchHistory}
                  className="text-xs font-semibold text-[#9F2089] hover:underline"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {searchHistory.map((term) => (
                  <div
                    key={term}
                    className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-md overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => executeSearch(term)}
                      className="px-2.5 py-1 text-xs font-medium text-slate-800 hover:text-[#9F2089]"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSearchHistoryItem(term)}
                      aria-label={`Remove ${term} from history`}
                      className="px-1.5 py-1 text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5 mb-2">
              <TrendingUp className="w-3.5 h-3.5 text-[#9F2089]" />
              Popular Searches
            </span>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => executeSearch(term)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-[#FDF2F8]/60 border border-pink-100 rounded-full hover:border-[#9F2089] hover:text-[#9F2089] transition-colors"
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

  const userDisplayName = user
    ? profile?.name || user.displayName || (user.phoneNumber ? `Shopper ${user.phoneNumber.slice(-4)}` : 'Zeenkart User')
    : null;

  return (
    <div
      className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs"
      onMouseLeave={() => setActiveMegaCatId(null)}
    >
      {/* Main Header Row — Video-Accurate Greeting + Language Pill + Wishlist + Cart */}
      <header className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: User Avatar / Greeting (Mobile matches Video 0:17 "Hello, Let's shop!") + Brand Logo */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-1.5 -ml-1 text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 group"
            aria-label="Zeenkart Home"
          >
            <ZeenkartLogo size="sm" variant="gradient" />
            <div className="flex flex-col">
              <span className="text-base sm:text-xl font-extrabold tracking-tight text-[#230820] leading-none">
                zeenkart
              </span>
              <span className="text-[11px] font-medium text-slate-500 leading-tight truncate max-w-[140px] sm:max-w-none">
                {userDisplayName
                  ? `${t('Hello', 'नमस्ते')}, ${userDisplayName.split(' ')[0]}!`
                  : t("Hello, Let's shop!", 'नमस्ते, खरीदारी करें!')}
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Desktop & Tablet Wide Search Bar */}
        <div ref={searchContainerRef} className="hidden md:block flex-1 max-w-xl relative">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={t(
                'Search Earbuds, Smart Watch, Power Bank, Data Cable, Speaker...',
                'ईयरबड्स, स्मार्ट वॉच, पावर बैंक, केबल, स्पीकर खोजें...'
              )}
              className="w-full pl-10 pr-24 py-2 text-sm bg-slate-50 border border-slate-300 rounded-full text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#9F2089] focus:ring-2 focus:ring-pink-100 transition-all"
            />
            <div className="absolute right-2.5 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label="Voice search"
                title="Voice Search"
                className={`p-1.5 rounded-full transition-colors ${
                  listeningVoice
                    ? 'bg-[#9F2089] text-white animate-pulse'
                    : 'text-slate-500 hover:text-[#9F2089] hover:bg-pink-50'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/categories')}
                aria-label="Browse visual categories"
                title="Browse Categories"
                className="p-1.5 rounded-full text-slate-500 hover:text-[#9F2089] hover:bg-pink-50"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
          </form>
          {searchFocused && searchDropdownContent}
        </div>

        {/* Right: Video-Accurate Language Pill (English | हिंदी) + Wishlist Heart + Cart Badge */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Language Switcher Pill matching Video 0:17 top-right */}
          <button
            type="button"
            onClick={() => setLanguageModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-pink-200 bg-[#FDF2F8] px-2 py-1 text-[11px] font-bold text-[#9F2089] hover:bg-[#FCE7F3] transition-colors"
            title="Change App Language"
          >
            <span className={language === 'en' ? 'text-[#9F2089] underline' : 'text-slate-600'}>
              English
            </span>
            <span className="text-pink-300">|</span>
            <span className={language === 'hi' ? 'text-[#9F2089] underline' : 'text-slate-600'}>
              हिंदी
            </span>
          </button>

          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-[#0F766E] border border-[#0F766E] rounded-lg hover:bg-[#115E59] shadow-2xs"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          )}

          {/* Desktop Categories & Wallet quick links */}
          <Link
            to="/categories"
            className="hidden lg:inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#9F2089]"
          >
            <Grid2X2 className="w-4 h-4" />
            {t('Categories', 'कैटेगरी')}
          </Link>

          <Link
            to="/orders"
            className="hidden xl:inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#9F2089]"
          >
            <Package className="w-4 h-4" />
            {t('My Orders', 'मेरे ऑर्डर')}
          </Link>

          <Link
            to="/wallet"
            className="hidden xl:inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#9F2089]"
          >
            <Wallet className="w-4 h-4" />
            {t('Wallet', 'वॉलेट')}
          </Link>

          <Link
            to="/terms"
            className="hidden lg:inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#9F2089]"
          >
            <Scale className="w-3.5 h-3.5" />
            {t('Terms', 'नियम व शर्तें')}
          </Link>

          {/* Wishlist Heart */}
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-1.5 text-slate-700 hover:text-[#9F2089] rounded-lg transition-colors"
          >
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500/15" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[#9F2089] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          {/* Desktop Account button */}
          <button
            type="button"
            onClick={() => {
              if (user) {
                navigate('/account');
              } else {
                setAuthSheetOpen(true);
              }
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#9F2089] rounded-lg"
          >
            <User className="w-4 h-4" />
            <span className="hidden lg:inline max-w-[80px] truncate">
              {user ? userDisplayName?.split(' ')[0] : t('Sign Up', 'लॉगिन')}
            </span>
          </button>

          {/* Cart Icon with magenta badge matching video */}
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label="Shopping cart"
            className="relative p-1.5 text-slate-800 hover:text-[#9F2089] rounded-lg transition-colors"
          >
            <ShoppingCart className="w-5 h-5 text-[#9F2089]" />
            <span className="absolute -top-0.5 -right-1 min-w-4 h-4 px-1 bg-[#9F2089] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Search Bar ("Search by Keyword or Product ID") — Video 0:17 */}
      <div ref={mobileSearchRef} className="md:hidden px-3 pb-2 bg-white relative">
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder={t(
              'Search by Keyword or Product ID',
              'कीवर्ड या प्रोडक्ट आईडी से खोजें'
            )}
            className="w-full pl-9 pr-16 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-full text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#9F2089]"
          />
          <div className="absolute right-2.5 flex items-center gap-1.5">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-0.5 text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label="Voice search"
              className={`p-1 rounded-full ${
                listeningVoice ? 'bg-[#9F2089] text-white' : 'text-slate-500'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/categories')}
              aria-label="Visual category search"
              className="p-1 text-slate-500"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
        </form>
        {searchFocused && <div className="relative">{searchDropdownContent}</div>}
      </div>

      {/* Location Strip ("Delivering to Katni - 483501 >") — Video 0:17 */}
      {pathname === '/' && (
        <div className="bg-[#FDF2F8] border-t border-pink-100">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-8 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#9F2089] truncate"
            >
              <MapPin className="w-3.5 h-3.5 text-[#9F2089] shrink-0" />
              <span className="truncate">
                {t('Delivering to', 'डिलीवरी स्थान')}{' '}
                <strong className="font-bold text-slate-900">
                  {deliveryLocation.city} - {deliveryLocation.pinCode}
                </strong>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/terms"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F766E] hover:underline"
              >
                <Scale className="w-3 h-3" />
                {t('Terms & Conditions', 'नियम व शर्तें')}
              </Link>
              <button
                type="button"
                onClick={replayOnboarding}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-[#9F2089] hover:underline"
              >
                <Sparkles className="w-3 h-3" />
                {t('Personalize', 'पसंद चुनें')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Sub-Navigation Strip (Clean store navigation — avoids repeating HomePage categories) */}
      {pathname !== '/' && (
        <nav
          aria-label="Product categories"
          className="hidden lg:block border-t border-slate-200 bg-white relative"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 h-10 flex items-center gap-5 overflow-x-auto no-scrollbar">
            <Link
              to="/shop"
              onMouseEnter={() => setActiveMegaCatId(null)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#9F2089] hover:text-[#7A1668] whitespace-nowrap shrink-0"
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              {t(`All Products (${products.length})`, `सभी प्रोडक्ट्स (${products.length})`)}
            </Link>
            {categories.slice(0, 10).map((cat) => {
              const isOpen = activeMegaCatId === cat.id;
              return (
                <Link
                  key={cat.id}
                  to={`/shop?category=${encodeURIComponent(cat.id)}`}
                  onMouseEnter={() => setActiveMegaCatId(cat.id)}
                  onClick={() => setActiveMegaCatId(null)}
                  className={`inline-flex items-center gap-1 h-full text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isOpen
                      ? 'border-[#9F2089] text-[#9F2089] font-semibold'
                      : 'border-transparent text-slate-700 hover:text-[#9F2089]'
                  }`}
                >
                  <span>{cat.name}</span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </Link>
              );
            })}
          </div>

        {/* Category Mega-Dropdown */}
        {activeMegaCategory && (
          <div className="absolute left-0 right-0 top-full bg-white border-b border-slate-200 shadow-xl z-40">
            <div className="max-w-7xl mx-auto px-8 py-5 grid grid-cols-12 gap-6 items-start">
              <div className="col-span-5 space-y-2.5 pr-4 border-r border-slate-100">
                <p className="text-xs font-bold text-[#9F2089]">Parent Category</p>
                <h3 className="text-lg font-bold text-slate-900">
                  {activeMegaCategory.name}{' '}
                  <span className="text-sm font-semibold text-slate-400 tabular-nums">
                    ({activeMegaCategory.productCount ?? 0})
                  </span>
                </h3>
                {activeMegaCategory.subCategories && activeMegaCategory.subCategories.length > 0 && (
                  <div className="pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Sub-Categories
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMegaCategory.subCategories.slice(0, 12).map((sub) => (
                        <Link
                          key={sub.slug}
                          to={`/shop?category=${encodeURIComponent(activeMegaCategory.id)}&sub=${encodeURIComponent(sub.name)}`}
                          onClick={() => setActiveMegaCatId(null)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:border-[#9F2089] hover:text-[#9F2089]"
                        >
                          {sub.name} ({sub.count})
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                <div className="pt-2 flex flex-wrap gap-2">
                  <Link
                    to={`/shop?category=${encodeURIComponent(activeMegaCategory.id)}`}
                    onClick={() => setActiveMegaCatId(null)}
                    className="px-3.5 py-2 bg-[#9F2089] text-white text-xs font-bold rounded-lg hover:bg-[#7A1668]"
                  >
                    View All {activeMegaCategory.name} ({activeMegaCategory.productCount ?? 0})
                  </Link>
                  <Link
                    to={`/categories?cat=${encodeURIComponent(activeMegaCategory.id)}`}
                    onClick={() => setActiveMegaCatId(null)}
                    className="px-3.5 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:border-[#9F2089]"
                  >
                    Browse All Categories
                  </Link>
                </div>
              </div>

              <div className="col-span-7">
                {megaProducts.length > 0 ? (
                  <div className="grid grid-cols-3 gap-4">
                    {megaProducts.map((p) => (
                      <Link
                        key={p.id}
                        to={`/product/${p.slug}`}
                        onClick={() => setActiveMegaCatId(null)}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 hover:border-[#9F2089] bg-slate-50/60 transition-colors"
                      >
                        <SafeImage
                          src={p.images[0]}
                          alt={p.name}
                          loading="lazy"
                          optimizeWidth={160}
                          className="w-14 h-14 rounded-lg object-cover bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 line-clamp-2">
                            {p.name}
                          </p>
                          <p className="text-xs font-bold text-[#9F2089] tabular-nums mt-1">
                            {formatCurrency(p.sellingPrice ?? p.salePrice, settings.currencySymbol)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </nav>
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
            <div className="flex items-center justify-between px-4 h-16 bg-[#230820] text-white">
              <div className="flex items-center gap-2.5">
                <ZeenkartLogo size="sm" variant="gradient" />
                <div>
                  <span className="font-extrabold text-base tracking-tight block leading-none">
                    zeenkart
                  </span>
                  <span className="text-[10px] text-pink-200">Made with love for Bharat</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-pink-200 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="p-3 rounded-xl bg-[#FDF2F8] border border-pink-100">
                <p className="text-xs font-medium text-slate-700">
                  {user
                    ? `Signed in as ${userDisplayName}`
                    : 'Sign up to unlock great deals & track orders'}
                </p>
                {user ? (
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-block mt-1.5 text-xs font-bold text-[#9F2089] hover:underline"
                  >
                    Go to Account & Profile →
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthSheetOpen(true);
                    }}
                    className="mt-2 w-full rounded-lg bg-[#9F2089] py-2 text-xs font-bold text-white"
                  >
                    Login / Sign Up (Mobile, Email & Google)
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1">
                  Zeenkart Navigation
                </p>
                {[
                  { label: 'Home', to: '/' },
                  { label: `All Products (${products.length})`, to: '/shop' },
                  { label: `All Categories (${categories.length})`, to: '/categories' },
                  { label: 'My Orders & Feedback', to: '/orders' },
                  { label: 'Zeenkart Wallet & UPI Details', to: '/wallet' },
                  { label: 'My Account & Settings', to: '/account' },
                  { label: `Wishlisted Products (${wishlistIds.length})`, to: '/wishlist' },
                  { label: 'Terms & Conditions (नियम एवं शर्तें)', to: '/terms' },
                  { label: 'Help Centre & Policies', to: '/policy/help' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 text-sm font-medium text-slate-800 rounded-lg hover:bg-[#FDF2F8] hover:text-[#9F2089]"
                  >
                    {link.label}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    replayOnboarding();
                  }}
                  className="w-full text-left px-3 py-2 text-sm font-semibold text-[#9F2089] rounded-lg hover:bg-[#FDF2F8]"
                >
                  Replay Splash & Onboarding Flow
                </button>
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 text-sm font-bold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg mt-2"
                >
                  <Shield className="w-4 h-4" />
                  {isAdmin ? 'Open Admin Panel' : 'Admin & Supplier Hub Login'}
                </Link>
              </div>

              <div className="space-y-1 pt-3 border-t border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1">
                  Parent Categories ({categories.length})
                </p>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${encodeURIComponent(cat.id)}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-[#9F2089] hover:bg-slate-50 rounded-lg"
                  >
                    <span className="truncate">{cat.name}</span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      ({cat.productCount ?? 0})
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
