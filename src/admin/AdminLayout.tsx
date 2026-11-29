import React, { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  ExternalLink,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  MailCheck,
  Menu,
  MessageSquare,
  Package,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { ZeenkartLogo } from '../components/storefront/ZeenkartSplashAndOnboarding';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase/config';
import {
  formatAuthError,
  loginWithGoogle,
  resendVerificationEmail,
} from '../services/authService';
import {
  seedStarterStorefrontAdmin,
  subscribeAllCustomersAdmin,
  subscribeAllOrdersAdmin,
  subscribeAllProductsAdmin,
  subscribeAllReviewsAdmin,
  subscribeBanners,
  subscribeBrands,
  subscribeCategories,
  subscribeCoupons,
  subscribeHomepageSections,
  subscribeStoreSettings,
} from '../services/storeService';
import type {
  Banner,
  Brand,
  Category,
  Coupon,
  HomepageSection,
  Order,
  Product,
  Review,
  StoreSettings,
  UserProfile,
} from '../types';
import { DEFAULT_STORE_SETTINGS } from '../utils/seedData';

interface AdminDataContextValue {
  products: Product[];
  orders: Order[];
  customers: UserProfile[];
  categories: Category[];
  brands: Brand[];
  coupons: Coupon[];
  banners: Banner[];
  homepageSections: HomepageSection[];
  reviews: Review[];
  settings: StoreSettings;
  loading: boolean;
  dbEmpty: boolean;
  seeding: boolean;
  seedDatabase: () => Promise<void>;
}

const AdminDataContext = createContext<AdminDataContextValue | undefined>(undefined);

export function useAdminData() {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error('useAdminData must be used inside AdminLayout');
  return ctx;
}

const NAV_ITEMS = [
  { to: '/admin', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Orders & Tracking', icon: ShoppingBag, badgeKey: 'orders' as const },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/brands', label: 'Brands', icon: Tag },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare, badgeKey: 'reviews' as const },
  { to: '/admin/homepage', label: 'Homepage Editor', icon: LayoutTemplate },
  { to: '/admin/banners', label: 'Banners', icon: ImageIcon },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { user, isAdmin, loading: authLoading, refreshAdminStatus } = useAuth();
  const { adminUserId, logoutAdminPortal } = useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [homepageSections, setHomepageSections] = useState<HomepageSection[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [dbConnectBusy, setDbConnectBusy] = useState<'google' | 'verify' | 'refresh' | null>(null);
  const [dbConnectMsg, setDbConnectMsg] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin) {
      setLoading(false);
      setSyncError(null);
      return;
    }

    setLoading(true);
    setSyncError(null);
    const onSubError = (collectionLabel: string) => (err: Error) => {
      console.warn(`Admin sync warning (${collectionLabel}):`, err.message);
      setLoading(false);
      setSyncError((prev) =>
        prev
          ? prev
          : `Live sync warning on ${collectionLabel}. Make sure your Admin Database session is connected.`
      );
    };

    const unsubs = [
      subscribeAllProductsAdmin(
        (list) => {
          setProducts(list);
          setLoading(false);
        },
        onSubError('products')
      ),
      subscribeAllOrdersAdmin(
        (list) => {
          setOrders(list);
          setLoading(false);
        },
        onSubError('orders')
      ),
      subscribeAllCustomersAdmin(setCustomers, onSubError('customers')),
      subscribeCategories(true, setCategories, onSubError('categories')),
      subscribeBrands(true, setBrands, onSubError('brands')),
      subscribeCoupons(true, setCoupons, onSubError('coupons')),
      subscribeBanners(true, setBanners, onSubError('banners')),
      subscribeHomepageSections(setHomepageSections, onSubError('homepageSections')),
      subscribeAllReviewsAdmin(setReviews, onSubError('reviews')),
      subscribeStoreSettings(
        (s) => {
          if (s) {
            const isOldBrand = s.storeName?.toLowerCase().includes('krona');
            setSettings({
              ...DEFAULT_STORE_SETTINGS,
              ...s,
              storeName: isOldBrand || !s.storeName ? 'Zeenkart' : s.storeName,
            });
          }
        },
        onSubError('storeSettings')
      ),
    ];

    const fallbackTimer = window.setTimeout(() => setLoading(false), 3000);

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubs.forEach((u) => u());
    };
  }, [authLoading, isAdmin, retryKey]);

  const activeOrderCount = orders.filter((o) =>
    ['placed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery'].includes(o.status)
  ).length;
  const pendingReviewCount = reviews.filter((r) => r.status === 'pending').length;

  const dbEmpty = isAdmin && !loading && products.length === 0 && categories.length === 0;

  const seedDatabase = async () => {
    if (!isAdmin) {
      showToast('Connect your live store database first to sync starter catalog.', 'error');
      return;
    }
    setSeeding(true);
    try {
      await seedStarterStorefrontAdmin();
      showToast(
        'Zeenkart multi-category catalog, banners, coupons & settings saved to Firebase!',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to initialize database', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdminPortal();
    showToast('Signed out of Admin Portal.', 'info');
    navigate('/admin/login', { replace: true });
  };

  const handleConnectGoogleDatabase = async () => {
    setDbConnectBusy('google');
    setDbConnectMsg('');
    try {
      await loginWithGoogle();
      await refreshAdminStatus();
      showToast('Live Store Database connected!', 'success');
    } catch (err) {
      setDbConnectMsg(formatAuthError(err));
    } finally {
      setDbConnectBusy(null);
    }
  };

  const handleResendVerify = async () => {
    setDbConnectBusy('verify');
    setDbConnectMsg('');
    try {
      await resendVerificationEmail();
      setDbConnectMsg(
        `Verification link sent to ${user?.email}. Verify your email and tap "Refresh Sync".`
      );
      showToast('Verification email sent!', 'success');
    } catch (err) {
      setDbConnectMsg(formatAuthError(err));
    } finally {
      setDbConnectBusy(null);
    }
  };

  const handleRefreshDbAccess = async () => {
    setDbConnectBusy('refresh');
    setDbConnectMsg('');
    try {
      await refreshAdminStatus();
      setRetryKey((k) => k + 1);
      showToast('Refreshed live database connection status.', 'info');
    } finally {
      setDbConnectBusy(null);
    }
  };

  const isAdminEmailUnverified =
    Boolean(user) &&
    user?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
    !user?.emailVerified;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#115E59] text-[#D1FAE5]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/15">
        <Link
          to="/admin"
          className="flex items-center gap-2.5 text-base font-bold text-white tracking-tight truncate"
        >
          <ZeenkartLogo size="xs" />
          <span className="truncate">Zeenkart Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-[#D1FAE5] hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badgeCount =
            item.badgeKey === 'orders'
              ? activeOrderCount
              : item.badgeKey === 'reviews'
              ? pendingReviewCount
              : 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FFFDF7] text-[#115E59] font-semibold shadow-xs'
                    : 'text-[#D1FAE5]/85 hover:text-white hover:bg-white/10'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#9F2089] text-white tabular-nums">
                  {badgeCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/15 space-y-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 text-xs font-medium text-[#D1FAE5] hover:text-white hover:bg-white/10 rounded-lg"
        >
          <span>Open Live Storefront</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#D1FAE5]/85 hover:text-white hover:bg-white/10 rounded-lg"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Sign Out ({adminUserId || 'Admin'})</span>
        </button>
      </div>
    </div>
  );

  return (
    <AdminDataContext.Provider
      value={{
        products,
        orders,
        customers,
        categories,
        brands,
        coupons,
        banners,
        homepageSections,
        reviews,
        settings,
        loading,
        dbEmpty,
        seeding,
        seedDatabase,
      }}
    >
      <div className="min-h-screen bg-[#F8FAFC] flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-[#1F2937]/50 backdrop-blur-[2px] flex"
            onClick={() => setSidebarOpen(false)}
          >
            <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main Content Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin menu"
                className="lg:hidden p-2 -ml-2 text-[#1F2937] hover:bg-[#F8FAFC] rounded-lg"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-bold text-[#1F2937] truncate">
                Zeenkart Operations &amp; CMS
              </span>
              {adminUserId && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#115E59]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {adminUserId}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={seedDatabase}
                disabled={seeding || !isAdmin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59] disabled:opacity-50 whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding
                  ? 'Syncing...'
                  : dbEmpty
                  ? 'Initialize Zeenkart Catalog'
                  : 'Sync Zeenkart Starter Data'}
              </button>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E5E7EB] rounded-lg text-[#1F2937] hover:border-[#0F766E] hover:text-[#0F766E] whitespace-nowrap"
              >
                Storefront
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </header>

          {!authLoading && !isAdmin && (
            <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-4">
              <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-amber-950 space-y-1">
                    <p className="font-bold">
                      Admin ID Verified ({adminUserId}) — Connect Live Store Database to Sync Orders &amp; Tracking
                    </p>
                    <p className="text-xs text-amber-900/90 leading-relaxed">
                      {isAdminEmailUnverified
                        ? `Your email (${user?.email}) needs verification before Firestore allows live admin reads/writes.`
                        : `Authorize your Firestore Admin account (${BOOTSTRAPPED_ADMIN_EMAIL}) with one click to load & update live customer orders, courier tracking IDs, products, and settings.`}
                    </p>
                    {dbConnectMsg && (
                      <p className="text-xs font-semibold text-rose-700 pt-1">{dbConnectMsg}</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleConnectGoogleDatabase}
                    disabled={dbConnectBusy !== null}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#115E59] hover:bg-[#0F766E] text-white text-xs font-bold rounded-lg disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {dbConnectBusy === 'google'
                      ? 'Connecting...'
                      : 'Connect Live Database (Google)'}
                  </button>
                  {isAdminEmailUnverified && (
                    <button
                      type="button"
                      onClick={handleResendVerify}
                      disabled={dbConnectBusy !== null}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-amber-300 text-amber-900 text-xs font-semibold rounded-lg hover:bg-amber-100 disabled:opacity-60"
                    >
                      <MailCheck className="w-3.5 h-3.5" />
                      Resend Verification
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRefreshDbAccess}
                    disabled={dbConnectBusy !== null}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-amber-300 text-amber-900 text-xs font-semibold rounded-lg hover:bg-amber-100 disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${dbConnectBusy === 'refresh' ? 'animate-spin' : ''}`}
                    />
                    Refresh Sync
                  </button>
                </div>
              </div>
            </div>
          )}

          {syncError && isAdmin && (
            <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{syncError}</span>
              </div>
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="inline-flex items-center gap-1 px-3 py-1 bg-amber-900 text-white font-semibold rounded-md shrink-0 self-start sm:self-auto"
              >
                <RefreshCw className="w-3 h-3" />
                Retry Sync
              </button>
            </div>
          )}

          {dbEmpty && (
            <div className="bg-[#FFFDF7] border-b border-[#E5E7EB] px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#1F2937]">
              <p>
                Your Firestore database is empty. Click{' '}
                <strong className="text-[#0F766E]">Initialize Zeenkart Catalog</strong> to populate
                the multi-category starter products, banners, coupons, and settings—or add items
                manually below.
              </p>
              <button
                type="button"
                onClick={seedDatabase}
                disabled={seeding}
                className="px-3.5 py-1.5 bg-[#0F766E] text-white font-semibold rounded-lg shrink-0"
              >
                {seeding ? 'Initializing...' : 'Seed Now'}
              </button>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminDataContext.Provider>
  );
}
