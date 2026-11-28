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
  SEED_PRODUCTS,
} from '../utils/seedData';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const LOCAL_CART_KEY = 'krona_guest_cart_v1';
const LOCAL_WISHLIST_KEY = 'krona_guest_wishlist_v1';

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
  cartCount: number;
  cartSubtotal: number;
  wishlistIds: string[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  updateCartQuantity: (productId: string, variantId: string | undefined, quantity: number) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [dbProducts, setDbProducts] = useState<Product[] | null>(null);
  const [dbCategories, setDbCategories] = useState<Category[] | null>(null);
  const [dbBrands, setDbBrands] = useState<Brand[] | null>(null);
  const [dbBanners, setDbBanners] = useState<Banner[] | null>(null);
  const [dbSections, setDbSections] = useState<HomepageSection[] | null>(null);
  const [dbSettings, setDbSettings] = useState<StoreSettings | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => readLocalJson<CartItem[]>(LOCAL_CART_KEY, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readLocalJson<string[]>(LOCAL_WISHLIST_KEY, [])
  );
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Real-time catalog subscriptions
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
      setCart(readLocalJson<CartItem[]>(LOCAL_CART_KEY, []));
      setWishlistIds(readLocalJson<string[]>(LOCAL_WISHLIST_KEY, []));
      return;
    }

    let initializedCart = false;
    const unsubCart = subscribeUserCart(user.uid, (cloudItems) => {
      if (!initializedCart) {
        initializedCart = true;
        const guestItems = readLocalJson<CartItem[]>(LOCAL_CART_KEY, []);
        if (guestItems.length > 0 && cloudItems.length === 0) {
          saveUserCart(user.uid, guestItems).catch(() => {});
          window.localStorage.removeItem(LOCAL_CART_KEY);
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
        const guestWish = readLocalJson<string[]>(LOCAL_WISHLIST_KEY, []);
        if (guestWish.length > 0 && cloudIds.length === 0) {
          saveUserWishlist(user.uid, guestWish).catch(() => {});
          window.localStorage.removeItem(LOCAL_WISHLIST_KEY);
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

  const loadingCatalog = dbProducts === null;
  const isDatabaseSeeded = Boolean(dbProducts && dbProducts.length > 0);

  // Use live Firestore data whenever populated; provide starter storefront catalog until Admin runs one-click seed
  const products: Product[] = useMemo(() => {
    if (dbProducts && dbProducts.length > 0) return dbProducts;
    if (dbProducts === null) return [];
    return SEED_PRODUCTS.map((p) => ({
      ...p,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
  }, [dbProducts]);

  const categories: Category[] = useMemo(() => {
    if (dbCategories && dbCategories.length > 0) return dbCategories;
    return SEED_CATEGORIES.map((c) => ({
      ...c,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
  }, [dbCategories]);

  const brands: Brand[] = useMemo(() => {
    if (dbBrands && dbBrands.length > 0) return dbBrands;
    return SEED_BRANDS.map((b) => ({
      ...b,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
  }, [dbBrands]);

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

  const settings: StoreSettings = useMemo(() => {
    return dbSettings || DEFAULT_STORE_SETTINGS;
  }, [dbSettings]);

  const persistCart = useCallback(
    (nextItems: CartItem[]) => {
      setCart(nextItems);
      if (user) {
        saveUserCart(user.uid, nextItems).catch(() => {});
      } else {
        try {
          window.localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(nextItems));
        } catch {
          // Ignore storage quota errors
        }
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
        try {
          window.localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(nextIds));
        } catch {
          // Ignore storage quota errors
        }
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
      showToast(`Added "${product.name}" to your bag`, 'success');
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
      showToast('Removed item from bag', 'info');
    },
    [cart, persistCart, showToast]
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
        cartCount,
        cartSubtotal,
        wishlistIds,
        cartDrawerOpen,
        setCartDrawerOpen,
        quickViewProduct,
        setQuickViewProduct,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isWishlisted,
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
