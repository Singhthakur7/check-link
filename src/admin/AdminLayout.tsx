import React, { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Database,
  ExternalLink,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { logoutUser } from '../services/authService';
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
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/brands', label: 'Brands', icon: Tag },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/homepage', label: 'Homepage Editor', icon: LayoutTemplate },
  { to: '/admin/banners', label: 'Banners', icon: ImageIcon },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { user } = useAuth();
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

  useEffect(() => {
    const unsubs = [
      subscribeAllProductsAdmin((list) => {
        setProducts(list);
        setLoading(false);
      }),
      subscribeAllOrdersAdmin(setOrders),
      subscribeAllCustomersAdmin(setCustomers),
      subscribeCategories(true, setCategories),
      subscribeBrands(true, setBrands),
      subscribeCoupons(true, setCoupons),
      subscribeBanners(true, setBanners),
      subscribeHomepageSections(setHomepageSections),
      subscribeAllReviewsAdmin(setReviews),
      subscribeStoreSettings((s) => {
        if (s) {
          const isOldBrand = s.storeName?.toLowerCase().includes('krona');
          setSettings({
            ...DEFAULT_STORE_SETTINGS,
            ...s,
            storeName: isOldBrand || !s.storeName ? 'Zeenkart' : s.storeName,
          });
        }
      }),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  const dbEmpty = !loading && products.length === 0 && categories.length === 0;

  const seedDatabase = async () => {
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
    await logoutUser();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#115E59] text-[#D1FAE5]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/15">
        <Link to="/admin" className="flex items-center gap-2.5 text-base font-bold text-white tracking-tight truncate">
          <span className="w-7 h-7 rounded-lg bg-[#FFFDF7] text-[#115E59] font-extrabold flex items-center justify-center text-sm shrink-0">
            Z
          </span>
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
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FFFDF7] text-[#115E59] font-semibold shadow-xs'
                    : 'text-[#D1FAE5]/85 hover:text-white hover:bg-white/10'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/15 space-y-2">
        <Link
          to="/"
          className="flex items-center justify-between px-3 py-2 text-xs font-medium text-[#D1FAE5] hover:text-white hover:bg-white/10 rounded-lg"
        >
          <span>View Live Storefront</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#D1FAE5]/80 hover:text-white hover:bg-white/10 rounded-lg"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out ({user?.email?.split('@')[0]})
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
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={seedDatabase}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F766E] text-white text-xs font-semibold rounded-lg hover:bg-[#115E59] disabled:opacity-50 whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding
                  ? 'Syncing...'
                  : dbEmpty
                  ? 'Initialize Zeenkart Catalog'
                  : 'Sync Zeenkart Starter Data'}
              </button>
              <Link
                to="/"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E5E7EB] rounded-lg text-[#1F2937] hover:border-[#0F766E] hover:text-[#0F766E] whitespace-nowrap"
              >
                Storefront
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </header>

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
