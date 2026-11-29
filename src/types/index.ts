export type ProductStatus = 'published' | 'draft';

export interface ProductVariant {
  id: string;
  name: string; // e.g., "Type-C + Lightning (3-in-1)" or "Matte Black"
  optionType: string; // e.g., "Connector" or "Finish"
  price: number;
  salePrice: number;
  sku: string;
  stock: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface SubCategoryMeta {
  name: string;
  slug: string;
  count: number;
  image?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  categoryId: string;
  categoryName?: string;
  parentCategory?: string;
  category?: string;
  hsn?: string;
  gst?: number;
  basePrice?: number;
  regularPrice?: number;
  sellingPrice?: number;
  tags?: string;
  rawVariants?: string;
  variantStock?: Record<string, number>;
  shortDescription?: string;
  description?: string;
  price: number;
  salePrice: number;
  stock: number;
  images: string[];
  variants?: ProductVariant[];
  specifications?: ProductSpec[];
  highlights?: string[];
  badges?: string[];
  seoTitle?: string;
  seoDescription?: string;
  status: ProductStatus;
  featured?: boolean;
  bestseller?: boolean;
  trending?: boolean;
  newArrival?: boolean;
  warranty?: string;
  returnPolicy?: string;
  shippingInfo?: string;
  rating?: number;
  reviewCount?: number;
  createdAt: any;
  updatedAt: any;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  order: number;
  visible: boolean;
  productCount?: number;
  subCategories?: SubCategoryMeta[];
  createdAt: any;
  updatedAt: any;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  visible: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  landmark?: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  isDefault?: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  addresses?: Address[];
  accountStatus: 'active' | 'suspended';
  createdAt: any;
  updatedAt: any;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  image: string;
  variantId?: string;
  variantName?: string;
  price: number;
  salePrice: number;
  quantity: number;
  maxStock: number;
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type PaymentMethod = 'cod' | 'online_pending';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  slug: string;
  sku: string;
  image: string;
  variantName?: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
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
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  customerNotes?: string;
  adminNotes?: string;
  trackingNumber?: string;
  shippingProvider?: string;
  statusHistory?: OrderStatusEvent[];
  createdAt: any;
  updatedAt: any;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string;
  comment: string;
  verifiedPurchase?: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  updatedAt: any;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed' | 'free_shipping';
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit: number;
  usageCount: number;
  perCustomerLimit?: number;
  expiresAt?: string;
  active: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface Banner {
  id: string;
  placement: 'hero' | 'promo';
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  image: string;
  order: number;
  active: boolean;
  createdAt: any;
  updatedAt: any;
}

export type HomepageSectionType =
  | 'hero'
  | 'categories'
  | 'featured'
  | 'bestsellers'
  | 'trending'
  | 'new_arrivals'
  | 'promo_banner'
  | 'newsletter';

export interface HomepageSection {
  id: string;
  type: HomepageSectionType;
  title: string;
  subtitle?: string;
  order: number;
  visible: boolean;
  maxItems?: number;
  updatedAt: any;
}

export interface StoreSettings {
  storeName: string;
  tagline?: string;
  logoUrl?: string;
  faviconUrl?: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  currency: string;
  currencySymbol: string;
  announcementEnabled?: boolean;
  announcementText?: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  codEnabled?: boolean;
  codFee?: number;
  returnPolicy?: string;
  refundPolicy?: string;
  privacyPolicy?: string;
  termsConditions?: string;
  footerNote?: string;
  socialLinks?: {
    instagram?: string;
    youtube?: string;
    twitter?: string;
    facebook?: string;
  };
  seoTitle?: string;
  seoDescription?: string;
  updatedAt: any;
}

export interface AdminRole {
  uid: string;
  email: string;
  role: 'super_admin' | 'admin';
  createdAt: any;
}

export interface PinCodeResult {
  serviceable: boolean;
  pinCode?: string;
  zone?: string;
  codAvailable?: boolean;
  estimatedRange?: string;
  minDays?: number;
  maxDays?: number;
  message?: string;
}
