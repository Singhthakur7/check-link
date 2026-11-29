import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  saveUserCart,
  saveUserWishlist,
  subscribeBanners,
  subscribeBrands,
  subscribeCategories,
  subscribeHomepageSections,
  subscribePublishedProducts,
  subscribeStoreSettings,
  subscribeUserCart,
  subscribeUserWishlist,
} from '../services/storeService';
import type {
  Banner,
  Brand,
  CartItem,
  Category,
  HomepageSection,
  Product,
  ProductVariant,
  StoreSettings,
} from '../types';
import {
  DEFAULT_STORE_SETTINGS,
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_HOMEPAGE_SECTIONS,
} from '../utils/seedData';
import {
  buildDynamicCategoriesFromProducts,
  fetchAllProductsCatalog,
} from '../utils/productCatalogLoader';
import { slugify } from '../utils/format';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const LOCAL_CART_KEY = 'zeenkart_guest_cart_v1';
const LEGACY_CART_KEY = 'krona_guest_cart_v1';
const LOCAL_WISHLIST_KEY = 'zeenkart_guest_wishlist_v1';
const LEGACY_WISHLIST_KEY = 'krona_guest_wishlist_v1';
const LOCAL_SAVED_FOR_LATER_KEY = 'zeenkart_saved_for_later_v1';
const LOCAL_RECENTLY_VIEWED_KEY = 'zeenkart_recently_viewed_v1';
const LOCAL_SEARCH_HISTORY_KEY = 'zeenkart_search_history_v1';
const LOCAL_ONBOARDING_KEY = 'zeenkart_onboarding_v2';
const LOCAL_LOCATION_KEY = 'zeenkart_delivery_location_v1';
const LOCAL_EXTRAS_KEY = 'zeenkart_user_extras_v1';

export interface OnboardingPreferences {
  completed: boolean;
  gender: 'Female' | 'Male' | '';
  ageGroup: '0-18 years' | '19-24 years' | '25-40 years' | '40+ years' | '';
  language: string;
  permissionsAsked: boolean;
}

export interface DeliveryLocation {
  city: string;
  pinCode: string;
  stateName?: string;
}

export interface BankAccountInfo {
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  verified: boolean;
}

export interface UserExtrasProfile {
  dob: string;
  gender: string;
  maritalStatus: string;
  numberOfKids: string;
  education: string;
  monthlyIncome: string;
  workplace: string;
  upiId: string;
  upiVerified: boolean;
  bankDetails: BankAccountInfo | null;
  shareTextAsImage: boolean;
  sharedProductIds: string[];
  followedShops: string[];
  appRating: number;
}

const DEFAULT_ONBOARDING: OnboardingPreferences = {
  completed: false,
  gender: '',
  ageGroup: '',
  language: 'en',
  permissionsAsked: false,
};

const DEFAULT_LOCATION: DeliveryLocation = {
  city: 'Katni',
  pinCode: '483501',
  stateName: 'Madhya Pradesh',
};

const DEFAULT_USER_EXTRAS: UserExtrasProfile = {
  dob: '',
  gender: 'Male',
  maritalStatus: 'Single',
  numberOfKids: '0',
  education: 'Graduation / B.Tech',
  monthlyIncome: '₹25,000 - ₹50,000',
  workplace: 'Zeenkart Creator Studio',
  upiId: '7581030272@ptsbi',
  upiVerified: true,
  bankDetails: null,
  shareTextAsImage: true,
  sharedProductIds: ['prod_women_printed_gown_485', 'prod_banarasi_silk_saree_391'],
  followedShops: ['Zeen Ethnic Official', 'Aarav Loom Studio', 'SoundPro Studio'],
  appRating: 5,
};

interface StoreContextValue {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  banners: Banner[];
  homepageSections: HomepageSection[];
  settings: StoreSettings;
  loadingCatalog: boolean;
  isDatabaseSeeded: boolean;
  cart: CartItem[];
  savedForLater: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  wishlistIds: string[];
  recentlyViewedIds: string[];
  searchHistory: string[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  updateCartQuantity: (productId: string, variantId: string | undefined, quantity: number) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  saveItemForLater: (productId: string, variantId?: string) => void;
  moveSavedToCart: (productId: string, variantId?: string) => void;
  removeSavedForLater: (productId: string, variantId?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  recordRecentlyViewed: (productId: string) => void;
  addSearchHistory: (term: string) => void;
  removeSearchHistoryItem: (term: string) => void;
  clearSearchHistory: () => void;
  // Video-referenced Onboarding, Splash, Language, Location & Extras
  showSplash: boolean;
  setShowSplash: (show: boolean) => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  onboardingPrefs: OnboardingPreferences;
  updateOnboardingPrefs: (partial: Partial<OnboardingPreferences>) => void;
  replayOnboarding: () => void;
  language: string;
  setLanguage: (langCode: string) => void;
  languageModalOpen: boolean;
  setLanguageModalOpen: (open: boolean) => void;
  t: (enText: string, hiText?: string) => string;
  deliveryLocation: DeliveryLocation;
  setDeliveryLocation: (loc: DeliveryLocation) => void;
  locationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  authSheetOpen: boolean;
  setAuthSheetOpen: (open: boolean) => void;
  easyReturnModalOpen: boolean;
  setEasyReturnModalOpen: (open: boolean) => void;
  userExtras: UserExtrasProfile;
  updateUserExtras: (partial: Partial<UserExtrasProfile>) => void;
  recordSharedProduct: (productId: string) => void;
  toggleFollowShop: (shopName: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function readLocalJson<T>(key: string, fallback: T, legacyKey?: string): T {
  try {
    const raw = window.localStorage.getItem(key) || (legacyKey ? window.localStorage.getItem(legacyKey) : null);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [jsonProducts, setJsonProducts] = useState<Product[] | null>(null);
  const [loadingJsonCatalog, setLoadingJsonCatalog] = useState<boolean>(true);
  const [dbProducts, setDbProducts] = useState<Product[] | null>(null);
  const [dbCategories, setDbCategories] = useState<Category[] | null>(null);
  const [dbBrands, setDbBrands] = useState<Brand[] | null>(null);
  const [dbBanners, setDbBanners] = useState<Banner[] | null>(null);
  const [dbSections, setDbSections] = useState<HomepageSection[] | null>(null);
  const [dbSettings, setDbSettings] = useState<StoreSettings | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() =>
    readLocalJson<CartItem[]>(LOCAL_CART_KEY, [], LEGACY_CART_KEY)
  );
  const [savedForLater, setSavedForLater] = useState<CartItem[]>(() =>
    readLocalJson<CartItem[]>(LOCAL_SAVED_FOR_LATER_KEY, [])
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readLocalJson<string[]>(LOCAL_WISHLIST_KEY, [], LEGACY_WISHLIST_KEY)
  );
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    readLocalJson<string[]>(LOCAL_RECENTLY_VIEWED_KEY, [])
  );
  const [searchHistory, setSearchHistory] = useState<string[]>(() =>
    readLocalJson<string[]>(LOCAL_SEARCH_HISTORY_KEY, [])
  );

  const [onboardingPrefs, setOnboardingPrefs] = useState<OnboardingPreferences>(() =>
    readLocalJson<OnboardingPreferences>(LOCAL_ONBOARDING_KEY, DEFAULT_ONBOARDING)
  );
  // Show brief splash screen on initial load just like the reference video
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      const seenSession = window.sessionStorage.getItem('zeenkart_splash_seen');
      if (seenSession) return false;
      window.sessionStorage.setItem('zeenkart_splash_seen', '1');
      return true;
    } catch {
      return false;
    }
  });
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(false);
  const [languageModalOpen, setLanguageModalOpen] = useState<boolean>(false);
  const [locationModalOpen, setLocationModalOpen] = useState<boolean>(false);
  const [authSheetOpen, setAuthSheetOpen] = useState<boolean>(false);
  const [easyReturnModalOpen, setEasyReturnModalOpen] = useState<boolean>(false);

  const [deliveryLocation, setDeliveryLocationState] = useState<DeliveryLocation>(() =>
    readLocalJson<DeliveryLocation>(LOCAL_LOCATION_KEY, DEFAULT_LOCATION)
  );
  const [userExtras, setUserExtras] = useState<UserExtrasProfile>(() =>
    readLocalJson<UserExtrasProfile>(LOCAL_EXTRAS_KEY, DEFAULT_USER_EXTRAS)
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Auto-fade splash screen after 1.6s
  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  // Dynamic fetch of /all_products.json from public folder on load
  useEffect(() => {
    let active = true;
    setLoadingJsonCatalog(true);
    fetchAllProductsCatalog()
      .then((loaded) => {
        if (!active) return;
        setJsonProducts(loaded);
        setLoadingJsonCatalog(false);
      })
      .catch(() => {
        if (!active) return;
        setJsonProducts([]);
        setLoadingJsonCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Real-time catalog subscriptions (preserving existing Firestore listeners)
  useEffect(() => {
    const unsubs = [
      subscribePublishedProducts(
        (items) => setDbProducts(items),
        () => setDbProducts([])
      ),
      subscribeCategories(false, (items) => setDbCategories(items)),
      subscribeBrands(false, (items) => setDbBrands(items)),
      subscribeBanners(false, (items) => setDbBanners(items)),
      subscribeHomepageSections((items) => setDbSections(items)),
      subscribeStoreSettings((settings) => setDbSettings(settings)),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  // Cloud cart & wishlist sync for authenticated users
  useEffect(() => {
    if (!user) {
      setCart(readLocalJson<CartItem[]>(LOCAL_CART_KEY, [], LEGACY_CART_KEY));
      setWishlistIds(readLocalJson<string[]>(LOCAL_WISHLIST_KEY, [], LEGACY_WISHLIST_KEY));
      return;
    }

    let initializedCart = false;
    const unsubCart = subscribeUserCart(user.uid, (cloudItems) => {
      if (!initializedCart) {
        initializedCart = true;
        const guestItems = readLocalJson<CartItem[]>(LOCAL_CART_KEY, [], LEGACY_CART_KEY);
        if (guestItems.length > 0 && cloudItems.length === 0) {
          saveUserCart(user.uid, guestItems).catch(() => {});
          window.localStorage.removeItem(LOCAL_CART_KEY);
          window.localStorage.removeItem(LEGACY_CART_KEY);
          setCart(guestItems);
          return;
        }
      }
      setCart(cloudItems);
    });

    let initializedWish = false;
    const unsubWish = subscribeUserWishlist(user.uid, (cloudIds) => {
      if (!initializedWish) {
        initializedWish = true;
        const guestWish = readLocalJson<string[]>(LOCAL_WISHLIST_KEY, [], LEGACY_WISHLIST_KEY);
        if (guestWish.length > 0 && cloudIds.length === 0) {
          saveUserWishlist(user.uid, guestWish).catch(() => {});
          window.localStorage.removeItem(LOCAL_WISHLIST_KEY);
          window.localStorage.removeItem(LEGACY_WISHLIST_KEY);
          setWishlistIds(guestWish);
          return;
        }
      }
      setWishlistIds(cloudIds);
    });

    return () => {
      unsubCart();
      unsubWish();
    };
  }, [user]);

  const loadingCatalog = loadingJsonCatalog;
  const isDatabaseSeeded = Boolean(
    (jsonProducts && jsonProducts.length > 0) || (dbProducts && dbProducts.length > 0)
  );

  // All products dynamically fetched from /all_products.json
  const products: Product[] = useMemo(() => {
    if (jsonProducts && jsonProducts.length > 0) {
      return jsonProducts;
    }
    if (dbProducts && dbProducts.length > 0) {
      return dbProducts;
    }
    return [];
  }, [jsonProducts, dbProducts]);

  // Automatically generate parent categories from parentCategory and sub-categories from category
  const categories: Category[] = useMemo(() => {
    if (products.length > 0) {
      return buildDynamicCategoriesFromProducts(products);
    }
    if (dbCategories && dbCategories.length > 0) {
      return dbCategories;
    }
    return SEED_CATEGORIES.map((c) => ({
      ...c,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
  }, [products, dbCategories]);

  const brands: Brand[] = useMemo(() => {
    if (products.length > 0) {
      const brandSet = new Map<string, Brand>();
      for (const p of products) {
        const bName = (p.brand || '').trim();
        if (!bName) continue;
        const bSlug = slugify(bName);
        if (bSlug && !brandSet.has(bSlug)) {
          brandSet.set(bSlug, {
            id: bSlug,
            name: bName,
            slug: bSlug,
            visible: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      }
      if (brandSet.size > 0) {
        return Array.from(brandSet.values());
      }
    }
    if (dbBrands && dbBrands.length > 0) return dbBrands;
    return SEED_BRANDS.map((b) => ({
      ...b,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
  }, [products, dbBrands]);

  const banners: Banner[] = useMemo(() => {
    if (dbBanners && dbBanners.length > 0) return dbBanners;
    return SEED_BANNERS.map((b) => ({
      ...b,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
  }, [dbBanners]);

  const homepageSections: HomepageSection[] = useMemo(() => {
    if (dbSections && dbSections.length > 0) return dbSections;
    return SEED_HOMEPAGE_SECTIONS.map((s) => ({
      ...s,
      updatedAt: new Date().toISOString(),
    }));
  }, [dbSections]);

  // Enforce Zeenkart brand identity
  const settings: StoreSettings = useMemo(() => {
    if (!dbSettings) return DEFAULT_STORE_SETTINGS;
    const isOldBrand =
      dbSettings.storeName?.toLowerCase().includes('krona') ||
      dbSettings.storeName?.toLowerCase().includes('meesho');
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...dbSettings,
      storeName: isOldBrand || !dbSettings.storeName ? 'Zeenkart' : dbSettings.storeName,
    };
  }, [dbSettings]);

  const updateOnboardingPrefs = useCallback((partial: Partial<OnboardingPreferences>) => {
    setOnboardingPrefs((prev) => {
      const next = { ...prev, ...partial };
      writeLocalJson(LOCAL_ONBOARDING_KEY, next);
      return next;
    });
  }, []);

  const replayOnboarding = useCallback(() => {
    setShowSplash(true);
    setOnboardingOpen(true);
  }, []);

  const setLanguage = useCallback(
    (langCode: string) => {
      updateOnboardingPrefs({ language: langCode });
      showToast(
        langCode === 'hi' ? 'भाषा हिंदी में बदल दी गई है' : `Language updated to ${langCode.toUpperCase()}`,
        'success'
      );
    },
    [updateOnboardingPrefs, showToast]
  );

  const t = useCallback(
    (enText: string, hiText?: string) => {
      if (onboardingPrefs.language === 'hi' && hiText) return hiText;
      return enText;
    },
    [onboardingPrefs.language]
  );

  const setDeliveryLocation = useCallback(
    (loc: DeliveryLocation) => {
      setDeliveryLocationState(loc);
      writeLocalJson(LOCAL_LOCATION_KEY, loc);
      showToast(`Delivering to ${loc.city} - ${loc.pinCode}`, 'success');
    },
    [showToast]
  );

  const updateUserExtras = useCallback((partial: Partial<UserExtrasProfile>) => {
    setUserExtras((prev) => {
      const next = { ...prev, ...partial };
      writeLocalJson(LOCAL_EXTRAS_KEY, next);
      return next;
    });
  }, []);

  const recordSharedProduct = useCallback((productId: string) => {
    setUserExtras((prev) => {
      const exists = prev.sharedProductIds.includes(productId);
      const nextIds = exists
        ? prev.sharedProductIds
        : [productId, ...prev.sharedProductIds].slice(0, 20);
      const next = { ...prev, sharedProductIds: nextIds };
      writeLocalJson(LOCAL_EXTRAS_KEY, next);
      return next;
    });
  }, []);

  const toggleFollowShop = useCallback(
    (shopName: string) => {
      setUserExtras((prev) => {
        const exists = prev.followedShops.includes(shopName);
        const nextShops = exists
          ? prev.followedShops.filter((s) => s !== shopName)
          : [...prev.followedShops, shopName];
        const next = { ...prev, followedShops: nextShops };
        writeLocalJson(LOCAL_EXTRAS_KEY, next);
        showToast(exists ? `Unfollowed ${shopName}` : `Following ${shopName}`, 'info');
        return next;
      });
    },
    [showToast]
  );

  const persistCart = useCallback(
    (nextItems: CartItem[]) => {
      setCart(nextItems);
      if (user) {
        saveUserCart(user.uid, nextItems).catch(() => {});
      } else {
        writeLocalJson(LOCAL_CART_KEY, nextItems);
      }
    },
    [user]
  );

  const persistWishlist = useCallback(
    (nextIds: string[]) => {
      setWishlistIds(nextIds);
      if (user) {
        saveUserWishlist(user.uid, nextIds).catch(() => {});
      } else {
        writeLocalJson(LOCAL_WISHLIST_KEY, nextIds);
      }
    },
    [user]
  );

  const addToCart = useCallback(
    (product: Product, quantity = 1, variant?: ProductVariant) => {
      const activeVariant = variant || product.variants?.[0];
      const maxStock = activeVariant ? activeVariant.stock : product.stock;
      if (maxStock <= 0) {
        showToast('This item is currently out of stock.', 'error');
        return;
      }

      const itemKeyVariantId = activeVariant?.id;
      const existingIndex = cart.findIndex(
        (item) => item.productId === product.id && item.variantId === itemKeyVariantId
      );

      let nextCart: CartItem[];
      if (existingIndex >= 0) {
        nextCart = cart.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: Math.min(maxStock, item.quantity + quantity) }
            : item
        );
      } else {
        const newItem: CartItem = {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          sku: activeVariant ? activeVariant.sku : product.sku,
          image: product.images[0] || '',
          ...(activeVariant ? { variantId: activeVariant.id, variantName: activeVariant.name } : {}),
          price: activeVariant ? activeVariant.price : product.price,
          salePrice: activeVariant ? activeVariant.salePrice : product.salePrice,
          quantity: Math.min(maxStock, Math.max(1, quantity)),
          maxStock,
        };
        nextCart = [...cart, newItem];
      }

      persistCart(nextCart);
      showToast(`Added "${product.name}" to your cart`, 'success');
    },
    [cart, persistCart, showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, variantId: string | undefined, quantity: number) => {
      if (quantity <= 0) {
        persistCart(
          cart.filter((item) => !(item.productId === productId && item.variantId === variantId))
        );
        return;
      }
      persistCart(
        cart.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: Math.min(item.maxStock || 20, quantity) }
            : item
        )
      );
    },
    [cart, persistCart]
  );

  const removeFromCart = useCallback(
    (productId: string, variantId?: string) => {
      persistCart(
        cart.filter((item) => !(item.productId === productId && item.variantId === variantId))
      );
      showToast('Removed item from cart', 'info');
    },
    [cart, persistCart, showToast]
  );

  const saveItemForLater = useCallback(
    (productId: string, variantId?: string) => {
      const target = cart.find(
        (item) => item.productId === productId && item.variantId === variantId
      );
      if (!target) return;

      persistCart(
        cart.filter((item) => !(item.productId === productId && item.variantId === variantId))
      );

      setSavedForLater((prev) => {
        const filtered = prev.filter(
          (item) => !(item.productId === productId && item.variantId === variantId)
        );
        const next = [target, ...filtered].slice(0, 20);
        writeLocalJson(LOCAL_SAVED_FOR_LATER_KEY, next);
        return next;
      });
      showToast('Saved for later', 'info');
    },
    [cart, persistCart, showToast]
  );

  const moveSavedToCart = useCallback(
    (productId: string, variantId?: string) => {
      const target = savedForLater.find(
        (item) => item.productId === productId && item.variantId === variantId
      );
      if (!target) return;

      setSavedForLater((prev) => {
        const next = prev.filter(
          (item) => !(item.productId === productId && item.variantId === variantId)
        );
        writeLocalJson(LOCAL_SAVED_FOR_LATER_KEY, next);
        return next;
      });

      const existingIdx = cart.findIndex(
        (item) => item.productId === productId && item.variantId === variantId
      );
      const nextCart =
        existingIdx >= 0
          ? cart.map((item, idx) =>
              idx === existingIdx
                ? { ...item, quantity: Math.min(item.maxStock || 20, item.quantity + target.quantity) }
                : item
            )
          : [...cart, target];
      persistCart(nextCart);
      showToast('Moved back to cart', 'success');
    },
    [savedForLater, cart, persistCart, showToast]
  );

  const removeSavedForLater = useCallback(
    (productId: string, variantId?: string) => {
      setSavedForLater((prev) => {
        const next = prev.filter(
          (item) => !(item.productId === productId && item.variantId === variantId)
        );
        writeLocalJson(LOCAL_SAVED_FOR_LATER_KEY, next);
        return next;
      });
      showToast('Removed from saved items', 'info');
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    persistCart([]);
  }, [persistCart]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];
      persistWishlist(next);
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', 'info');
    },
    [wishlistIds, persistWishlist, showToast]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const recordRecentlyViewed = useCallback((productId: string) => {
    if (!productId) return;
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 12);
      writeLocalJson(LOCAL_RECENTLY_VIEWED_KEY, next);
      return next;
    });
  }, []);

  const addSearchHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setSearchHistory((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      writeLocalJson(LOCAL_SEARCH_HISTORY_KEY, next);
      return next;
    });
  }, []);

  const removeSearchHistoryItem = useCallback((term: string) => {
    setSearchHistory((prev) => {
      const next = prev.filter((item) => item !== term);
      writeLocalJson(LOCAL_SEARCH_HISTORY_KEY, next);
      return next;
    });
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    writeLocalJson(LOCAL_SEARCH_HISTORY_KEY, []);
  }, []);

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.salePrice * item.quantity, 0),
    [cart]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        brands,
        banners,
        homepageSections,
        settings,
        loadingCatalog,
        isDatabaseSeeded,
        cart,
        savedForLater,
        cartCount,
        cartSubtotal,
        wishlistIds,
        recentlyViewedIds,
        searchHistory,
        cartDrawerOpen,
        setCartDrawerOpen,
        quickViewProduct,
        setQuickViewProduct,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        saveItemForLater,
        moveSavedToCart,
        removeSavedForLater,
        clearCart,
        toggleWishlist,
        isWishlisted,
        recordRecentlyViewed,
        addSearchHistory,
        removeSearchHistoryItem,
        clearSearchHistory,
        showSplash,
        setShowSplash,
        onboardingOpen,
        setOnboardingOpen,
        onboardingPrefs,
        updateOnboardingPrefs,
        replayOnboarding,
        language: onboardingPrefs.language || 'en',
        setLanguage,
        languageModalOpen,
        setLanguageModalOpen,
        t,
        deliveryLocation,
        setDeliveryLocation,
        locationModalOpen,
        setLocationModalOpen,
        authSheetOpen,
        setAuthSheetOpen,
        easyReturnModalOpen,
        setEasyReturnModalOpen,
        userExtras,
        updateUserExtras,
        recordSharedProduct,
        toggleFollowShop,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
