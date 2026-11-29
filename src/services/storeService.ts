import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase/config';
import type {
  AdminRole,
  Banner,
  Brand,
  CartItem,
  Category,
  Coupon,
  HomepageSection,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  Review,
  StoreSettings,
  UserProfile,
} from '../types';
import { generateId, generateOrderNumber, slugify, toJsDate } from '../utils/format';
import {
  DEFAULT_STORE_SETTINGS,
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_HOMEPAGE_SECTIONS,
  SEED_PRODUCTS,
} from '../utils/seedData';

// ---------- Real-Time Public & Admin Listeners ----------

export function subscribePublishedProducts(
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'products'), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Product)
        .sort((a, b) => toJsDate(b.createdAt).getTime() - toJsDate(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );
}

export function subscribeAllProductsAdmin(
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'products'),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Product)
        .sort((a, b) => toJsDate(b.updatedAt).getTime() - toJsDate(a.updatedAt).getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );
}

export function subscribeCategories(
  includeHidden: boolean,
  onData: (categories: Category[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = includeHidden
    ? collection(db, 'categories')
    : query(collection(db, 'categories'), where('visible', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Category)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'categories');
    }
  );
}

export function subscribeBrands(
  includeHidden: boolean,
  onData: (brands: Brand[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = includeHidden
    ? collection(db, 'brands')
    : query(collection(db, 'brands'), where('visible', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Brand)
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'brands');
    }
  );
}

export function subscribeBanners(
  includeInactive: boolean,
  onData: (banners: Banner[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = includeInactive
    ? collection(db, 'banners')
    : query(collection(db, 'banners'), where('active', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Banner)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'banners');
    }
  );
}

export function subscribeHomepageSections(
  onData: (sections: HomepageSection[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'homepageSections'),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as HomepageSection)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'homepageSections');
    }
  );
}

export function subscribeStoreSettings(
  onData: (settings: StoreSettings | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'storeSettings', 'general'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as StoreSettings) : null);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, 'storeSettings/general');
    }
  );
}

export function subscribeCustomerOrders(
  userId: string,
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => toJsDate(b.createdAt).getTime() - toJsDate(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  );
}

export function subscribeAllOrdersAdmin(
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'orders'),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => toJsDate(b.createdAt).getTime() - toJsDate(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  );
}

export function subscribeAllCustomersAdmin(
  onData: (users: UserProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'users'),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as UserProfile)
        .sort((a, b) => toJsDate(b.createdAt).getTime() - toJsDate(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'users');
    }
  );
}

export function subscribeCoupons(
  includeInactive: boolean,
  onData: (coupons: Coupon[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = includeInactive
    ? collection(db, 'coupons')
    : query(collection(db, 'coupons'), where('active', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Coupon)
        .sort((a, b) => a.code.localeCompare(b.code));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'coupons');
    }
  );
}

export function subscribeApprovedReviews(
  productId: string,
  onData: (reviews: Review[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'reviews'),
    where('productId', '==', productId),
    where('status', '==', 'approved')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Review)
        .sort((a, b) => toJsDate(b.createdAt).getTime() - toJsDate(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'reviews');
    }
  );
}

export function subscribeAllReviewsAdmin(
  onData: (reviews: Review[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'reviews'),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as Review)
        .sort((a, b) => toJsDate(b.createdAt).getTime() - toJsDate(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'reviews');
    }
  );
}

// ---------- Cart & Wishlist Cloud Sync ----------

export async function saveUserCart(uid: string, items: CartItem[]): Promise<void> {
  const ref = doc(db, 'carts', uid);
  try {
    await setDoc(ref, {
      uid,
      items: items.slice(0, 50),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `carts/${uid}`);
  }
}

export function subscribeUserCart(uid: string, onData: (items: CartItem[]) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'carts', uid),
    (snap) => {
      if (snap.exists()) {
        onData((snap.data().items as CartItem[]) || []);
      } else {
        onData([]);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, `carts/${uid}`)
  );
}

export async function saveUserWishlist(uid: string, productIds: string[]): Promise<void> {
  const ref = doc(db, 'wishlists', uid);
  try {
    await setDoc(ref, {
      uid,
      productIds: productIds.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wishlists/${uid}`);
  }
}

export function subscribeUserWishlist(
  uid: string,
  onData: (productIds: string[]) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'wishlists', uid),
    (snap) => {
      if (snap.exists()) {
        onData((snap.data().productIds as string[]) || []);
      } else {
        onData([]);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, `wishlists/${uid}`)
  );
}

// ---------- Coupon Validation ----------

export async function validateCouponCode(
  code: string,
  subtotal: number,
  userId?: string
): Promise<{ valid: boolean; coupon?: Coupon; discount: number; freeShipping: boolean; message: string }> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discount: 0, freeShipping: false, message: 'Enter a coupon code.' };
  }

  try {
    const q = query(
      collection(db, 'coupons'),
      where('code', '==', normalized),
      where('active', '==', true)
    );
    const snap = await getDocs(q);
    const fallbackSeedCoupon = SEED_COUPONS.find(
      (c) => c.code.toUpperCase() === normalized && c.active
    );
    if (snap.empty && !fallbackSeedCoupon) {
      return { valid: false, discount: 0, freeShipping: false, message: 'Invalid or inactive coupon code.' };
    }

    const coupon: Coupon = !snap.empty
      ? (snap.docs[0].data() as Coupon)
      : ({
          ...fallbackSeedCoupon!,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as Coupon);
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return { valid: false, discount: 0, freeShipping: false, message: 'This coupon has expired.' };
    }
    if (coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit) {
      return { valid: false, discount: 0, freeShipping: false, message: 'Coupon usage limit reached.' };
    }
    if (subtotal < coupon.minOrderAmount) {
      return {
        valid: false,
        discount: 0,
        freeShipping: false,
        message: `Minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required.`,
      };
    }

    if (userId && coupon.perCustomerLimit && coupon.perCustomerLimit > 0) {
      const userOrdersSnap = await getDocs(
        query(collection(db, 'orders'), where('userId', '==', userId))
      );
      const usedCount = userOrdersSnap.docs.filter(
        (d) => (d.data() as Order).couponCode === normalized && (d.data() as Order).status !== 'cancelled'
      ).length;
      if (usedCount >= coupon.perCustomerLimit) {
        return {
          valid: false,
          discount: 0,
          freeShipping: false,
          message: 'You have already used this coupon the maximum number of times.',
        };
      }
    }

    let discount = 0;
    let freeShipping = false;
    if (coupon.type === 'percentage') {
      discount = Math.round((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount && coupon.maxDiscount > 0) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
    } else if (coupon.type === 'fixed') {
      discount = Math.min(coupon.value, subtotal);
    } else if (coupon.type === 'free_shipping') {
      freeShipping = true;
    }

    return {
      valid: true,
      coupon,
      discount,
      freeShipping,
      message:
        coupon.type === 'free_shipping'
          ? `Coupon ${normalized} applied — Free Shipping unlocked!`
          : `Coupon ${normalized} applied — You save ₹${discount.toLocaleString('en-IN')}!`,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'coupons');
  }
}

// ---------- Atomic Order Placement (Transaction) ----------

export interface CreateOrderInput {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    landmark?: string;
    city: string;
    state: string;
    pinCode: string;
    country: string;
  };
  items: CartItem[];
  coupon?: Coupon | null;
  paymentMethod: PaymentMethod;
  customerNotes?: string;
  settings: StoreSettings;
}

export async function placeOrderAtomic(input: CreateOrderInput): Promise<Order> {
  if (!auth.currentUser || auth.currentUser.uid !== input.userId) {
    throw new Error('You must be signed in to place an order.');
  }
  if (!input.items.length) {
    throw new Error('Your cart is empty.');
  }

  const orderId = generateId('ord');
  const orderNumber = generateOrderNumber();
  const orderRef = doc(db, 'orders', orderId);
  const logId = generateId('olog');
  const logRef = doc(db, 'orderStatusLogs', logId);
  const nowIso = new Date().toISOString();

  try {
    const createdOrder = await runTransaction(db, async (tx) => {
      const snapshots: OrderItemSnapshot[] = [];
      let verifiedSubtotal = 0;

      // Read all products inside transaction to guarantee real prices & stock
      for (const cartItem of input.items) {
        const prodRef = doc(db, 'products', cartItem.productId);
        const prodSnap = await tx.get(prodRef);

        let unitPrice = cartItem.salePrice;
        let originalPrice = cartItem.price;
        let sku = cartItem.sku;
        let prodName = cartItem.name;

        if (prodSnap.exists()) {
          const liveProduct = prodSnap.data() as Product;
          if (liveProduct.status !== 'published') {
            throw new Error(`"${liveProduct.name}" is currently unavailable.`);
          }
          if (liveProduct.stock < cartItem.quantity) {
            throw new Error(
              `Only ${liveProduct.stock} unit(s) left in stock for "${liveProduct.name}".`
            );
          }
          const matchedVariant = cartItem.variantId
            ? liveProduct.variants?.find((v) => v.id === cartItem.variantId)
            : undefined;
          unitPrice = matchedVariant ? matchedVariant.salePrice : liveProduct.salePrice;
          originalPrice = matchedVariant ? matchedVariant.price : liveProduct.price;
          sku = matchedVariant ? matchedVariant.sku : liveProduct.sku;
          prodName = liveProduct.name;

          tx.update(prodRef, {
            stock: liveProduct.stock - cartItem.quantity,
            updatedAt: serverTimestamp(),
          });
        }

        const lineTotal = unitPrice * cartItem.quantity;
        verifiedSubtotal += lineTotal;
        snapshots.push({
          productId: cartItem.productId,
          name: prodName.slice(0, 160),
          slug: cartItem.slug,
          sku: sku.slice(0, 64),
          image: cartItem.image,
          ...(cartItem.variantName ? { variantName: cartItem.variantName } : {}),
          unitPrice,
          originalPrice,
          quantity: cartItem.quantity,
          lineTotal,
        });
      }

      // Re-validate coupon inside transaction if applied
      let discount = 0;
      let freeShippingFromCoupon = false;
      let appliedCode: string | undefined;

      if (input.coupon?.id) {
        const couponRef = doc(db, 'coupons', input.coupon.id);
        const couponSnap = await tx.get(couponRef);
        const liveCoupon: Coupon | undefined = couponSnap.exists()
          ? (couponSnap.data() as Coupon)
          : input.coupon;

        if (liveCoupon) {
          const notExpired = !liveCoupon.expiresAt || new Date(liveCoupon.expiresAt) >= new Date();
          const underLimit = liveCoupon.usageLimit === 0 || liveCoupon.usageCount < liveCoupon.usageLimit;
          if (liveCoupon.active && notExpired && underLimit && verifiedSubtotal >= liveCoupon.minOrderAmount) {
            appliedCode = liveCoupon.code;
            if (liveCoupon.type === 'percentage') {
              discount = Math.round((verifiedSubtotal * liveCoupon.value) / 100);
              if (liveCoupon.maxDiscount && liveCoupon.maxDiscount > 0) {
                discount = Math.min(discount, liveCoupon.maxDiscount);
              }
            } else if (liveCoupon.type === 'fixed') {
              discount = Math.min(liveCoupon.value, verifiedSubtotal);
            } else if (liveCoupon.type === 'free_shipping') {
              freeShippingFromCoupon = true;
            }
            if (couponSnap.exists()) {
              tx.update(couponRef, {
                usageCount: liveCoupon.usageCount + 1,
                updatedAt: serverTimestamp(),
              });
            }
          }
        }
      }

      const qualifiesFreeShipping =
        freeShippingFromCoupon || verifiedSubtotal >= input.settings.freeShippingThreshold;
      const shippingCharge = qualifiesFreeShipping ? 0 : input.settings.standardShippingFee;
      const total = Math.max(0, verifiedSubtotal - discount + shippingCharge);

      const hasVerifiedOnlinePayment = Boolean(
        input.customerNotes &&
          (input.customerNotes.includes('Online Payment ID:') ||
            input.customerNotes.includes('Razorpay Payment ID:'))
      );

      const orderPayload: Order = {
        id: orderId,
        orderNumber,
        userId: input.userId,
        customerName: input.customerName.trim().slice(0, 120),
        customerEmail: input.customerEmail.trim().slice(0, 160),
        customerPhone: input.customerPhone.trim().slice(0, 20),
        shippingAddress: {
          line1: input.shippingAddress.line1.trim().slice(0, 240),
          ...(input.shippingAddress.landmark?.trim()
            ? { landmark: input.shippingAddress.landmark.trim().slice(0, 120) }
            : {}),
          city: input.shippingAddress.city.trim().slice(0, 80),
          state: input.shippingAddress.state.trim().slice(0, 80),
          pinCode: input.shippingAddress.pinCode.trim().slice(0, 12),
          country: (input.shippingAddress.country || 'India').trim().slice(0, 60),
        },
        items: snapshots,
        subtotal: verifiedSubtotal,
        discount,
        ...(appliedCode ? { couponCode: appliedCode } : {}),
        shippingCharge,
        total,
        paymentMethod: 'online_pending',
        paymentStatus: hasVerifiedOnlinePayment ? 'paid' : 'pending',
        status: 'placed',
        ...(input.customerNotes?.trim()
          ? { customerNotes: input.customerNotes.trim().slice(0, 500) }
          : {}),
        statusHistory: [
          {
            status: 'placed',
            timestamp: nowIso,
            note: hasVerifiedOnlinePayment
              ? 'Order placed & payment verified via Secure Online Payment'
              : 'Order created — Awaiting verified online payment confirmation',
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      tx.set(orderRef, orderPayload);
      tx.set(logRef, {
        id: logId,
        orderId,
        userId: input.userId,
        status: 'placed',
        note: 'Order placed by customer',
        actorUid: input.userId,
        createdAt: serverTimestamp(),
      });

      return orderPayload;
    });

    // Clear cloud cart
    await saveUserCart(input.userId, []);
    return createdOrder;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('stock') || error.message.includes('unavailable'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function cancelCustomerOrder(order: Order): Promise<void> {
  const ref = doc(db, 'orders', order.id);
  const nextHistory = [
    ...(order.statusHistory || []),
    { status: 'cancelled' as OrderStatus, timestamp: new Date().toISOString(), note: 'Cancelled by customer before confirmation' },
  ];
  try {
    await updateDoc(ref, {
      status: 'cancelled',
      statusHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function updateOrderAdmin(
  order: Order,
  updates: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    trackingNumber?: string;
    shippingProvider?: string;
    adminNotes?: string;
    statusNote?: string;
  }
): Promise<void> {
  const ref = doc(db, 'orders', order.id);
  const nextStatus = updates.status || order.status;
  const cleanTracking =
    updates.trackingNumber !== undefined
      ? updates.trackingNumber.trim().slice(0, 100)
      : (order.trackingNumber || '');
  const cleanProvider =
    updates.shippingProvider !== undefined
      ? updates.shippingProvider.trim().slice(0, 80)
      : (order.shippingProvider || '');
  const cleanNote = (updates.statusNote || '').trim().slice(0, 300);

  const statusChanged = Boolean(updates.status && updates.status !== order.status);
  const trackingChanged =
    (updates.trackingNumber !== undefined && cleanTracking !== (order.trackingNumber || '')) ||
    (updates.shippingProvider !== undefined && cleanProvider !== (order.shippingProvider || ''));

  const nextHistory = [...(order.statusHistory || [])];
  let historyNote = cleanNote;

  if (statusChanged || trackingChanged || cleanNote) {
    if (!historyNote) {
      const statusText = nextStatus.replace(/_/g, ' ');
      const courierBits = [
        cleanProvider ? `via ${cleanProvider}` : '',
        cleanTracking ? `Tracking ID: ${cleanTracking}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      historyNote = courierBits
        ? `Status: ${statusText} (${courierBits})`
        : `Status updated to ${statusText}`;
    } else if (cleanTracking && !historyNote.includes(cleanTracking)) {
      const courierPrefix = cleanProvider ? `${cleanProvider} · ` : '';
      historyNote = `${historyNote} (${courierPrefix}Tracking ID: ${cleanTracking})`;
    }

    nextHistory.push({
      status: nextStatus,
      timestamp: new Date().toISOString(),
      note: historyNote.slice(0, 380),
    });
  }

  // Keep within Firestore rules cap (max 50 entries)
  const boundedHistory = nextHistory.slice(-50);

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
    statusHistory: boundedHistory,
  };
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.paymentStatus !== undefined) payload.paymentStatus = updates.paymentStatus;
  if (updates.trackingNumber !== undefined) payload.trackingNumber = cleanTracking;
  if (updates.shippingProvider !== undefined) payload.shippingProvider = cleanProvider;
  if (updates.adminNotes !== undefined) payload.adminNotes = updates.adminNotes.trim().slice(0, 1000);

  try {
    await updateDoc(ref, payload);
    if ((statusChanged || trackingChanged || cleanNote) && auth.currentUser) {
      const logId = generateId('olog');
      await setDoc(doc(db, 'orderStatusLogs', logId), {
        id: logId,
        orderId: order.id,
        userId: order.userId,
        status: nextStatus,
        note: (historyNote || 'Updated by store admin').slice(0, 400),
        actorUid: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

// ---------- Reviews & Newsletter ----------

export async function submitProductReview(input: {
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string;
  comment: string;
  isAdmin?: boolean;
}): Promise<void> {
  const id = generateId('rev');
  const payload = {
    id,
    productId: input.productId,
    userId: input.userId,
    userName: input.userName.trim().slice(0, 100),
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    ...(input.title?.trim() ? { title: input.title.trim().slice(0, 120) } : {}),
    comment: input.comment.trim().slice(0, 1500),
    verifiedPurchase: false,
    status: input.isAdmin ? 'approved' : 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function moderateReviewAdmin(
  reviewId: string,
  status: 'approved' | 'rejected'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function deleteReviewAdmin(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

export async function subscribeNewsletter(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  const id = generateId('sub');
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      id,
      email: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `newsletterSubscribers/${id}`);
  }
}

// ---------- Admin Product / Category / Brand / Coupon / Banner / CMS CRUD ----------

export async function saveProductAdmin(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = isNew ? product.id || generateId('prod') : product.id;
  const ref = doc(db, 'products', id);
  const sanitized = {
    ...product,
    id,
    slug: slugify(product.slug || product.name),
    price: Number(product.price) || 0,
    salePrice: Math.min(Number(product.salePrice) || 0, Number(product.price) || 0),
    stock: Math.max(0, Math.round(Number(product.stock) || 0)),
    images: product.images.filter(Boolean).slice(0, 12),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(ref, { ...sanitized, createdAt: serverTimestamp() });
    } else {
      const existingSnap = await getDoc(ref);
      const prevCreatedAt = existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp();
      await setDoc(ref, { ...sanitized, createdAt: prevCreatedAt });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `products/${id}`);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function saveCategoryAdmin(
  category: Omit<Category, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = isNew ? category.id || generateId('cat') : category.id;
  const ref = doc(db, 'categories', id);
  const payload = {
    ...category,
    id,
    slug: slugify(category.slug || category.name),
    order: Number(category.order) || 0,
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      const snap = await getDoc(ref);
      await setDoc(ref, { ...payload, createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `categories/${id}`);
  }
}

export async function deleteCategoryAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function saveBrandAdmin(
  brand: Omit<Brand, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = isNew ? brand.id || generateId('brand') : brand.id;
  const ref = doc(db, 'brands', id);
  const payload = {
    ...brand,
    id,
    slug: slugify(brand.slug || brand.name),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      const snap = await getDoc(ref);
      await setDoc(ref, { ...payload, createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `brands/${id}`);
  }
}

export async function deleteBrandAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'brands', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `brands/${id}`);
  }
}

export async function saveCouponAdmin(
  coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = isNew ? coupon.id || generateId('cpn') : coupon.id;
  const ref = doc(db, 'coupons', id);
  const payload = {
    ...coupon,
    id,
    code: coupon.code.trim().toUpperCase().slice(0, 40),
    value: Number(coupon.value) || 0,
    minOrderAmount: Number(coupon.minOrderAmount) || 0,
    usageLimit: Number(coupon.usageLimit) || 0,
    usageCount: Number(coupon.usageCount) || 0,
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      const snap = await getDoc(ref);
      await setDoc(ref, { ...payload, createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `coupons/${id}`);
  }
}

export async function deleteCouponAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${id}`);
  }
}

export async function saveBannerAdmin(
  banner: Omit<Banner, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = isNew ? banner.id || generateId('bnr') : banner.id;
  const ref = doc(db, 'banners', id);
  const payload = {
    ...banner,
    id,
    order: Number(banner.order) || 0,
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      const snap = await getDoc(ref);
      await setDoc(ref, { ...payload, createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `banners/${id}`);
  }
}

export async function deleteBannerAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'banners', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${id}`);
  }
}

export async function saveHomepageSectionAdmin(
  section: Omit<HomepageSection, 'updatedAt'>
): Promise<void> {
  const ref = doc(db, 'homepageSections', section.id);
  try {
    await setDoc(ref, {
      ...section,
      order: Number(section.order) || 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homepageSections/${section.id}`);
  }
}

export async function saveStoreSettingsAdmin(
  settings: Omit<StoreSettings, 'updatedAt'>
): Promise<void> {
  const ref = doc(db, 'storeSettings', 'general');
  try {
    await setDoc(ref, {
      ...settings,
      freeShippingThreshold: Number(settings.freeShippingThreshold) || 0,
      standardShippingFee: Number(settings.standardShippingFee) || 0,
      codFee: Number(settings.codFee) || 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storeSettings/general');
  }
}

export async function updateCustomerStatusAdmin(
  uid: string,
  accountStatus: 'active' | 'suspended'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      accountStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function grantAdminRole(roleData: Omit<AdminRole, 'createdAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'admins', roleData.uid), {
      ...roleData,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${roleData.uid}`);
  }
}

// ---------- One-Click Starter Storefront Seeder (Admin Only) ----------

export async function seedStarterStorefrontAdmin(): Promise<void> {
  const batch = writeBatch(db);

  for (const cat of SEED_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      ...cat,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const brand of SEED_BRANDS) {
    batch.set(doc(db, 'brands', brand.id), {
      ...brand,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const prod of SEED_PRODUCTS) {
    batch.set(doc(db, 'products', prod.id), {
      ...prod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const banner of SEED_BANNERS) {
    batch.set(doc(db, 'banners', banner.id), {
      ...banner,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const sec of SEED_HOMEPAGE_SECTIONS) {
    batch.set(doc(db, 'homepageSections', sec.id), {
      ...sec,
      updatedAt: serverTimestamp(),
    });
  }

  for (const coupon of SEED_COUPONS) {
    batch.set(doc(db, 'coupons', coupon.id), {
      ...coupon,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const { updatedAt: _u, ...settingsRest } = DEFAULT_STORE_SETTINGS;
  batch.set(doc(db, 'storeSettings', 'general'), {
    ...settingsRest,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}
