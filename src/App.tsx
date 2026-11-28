import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminProtectedRoute, ProtectedRoute } from './components/ProtectedRoute';
import { LoadingSkeleton } from './components/ui/CommonUI';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { ToastProvider } from './context/ToastContext';
import { StoreLayout } from './layouts/StoreLayout';
import { AccountPage } from './pages/AccountPage';
import { ForgotPasswordPage, LoginPage, SignupPage } from './pages/AuthPages';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { PolicyPage } from './pages/PolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { WishlistPage } from './pages/WishlistPage';

// Code-split Admin Dashboard bundle for fast customer storefront Core Web Vitals
const AdminLayout = lazy(() =>
  import('./admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboardPage = lazy(() =>
  import('./admin/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminOrdersPage = lazy(() =>
  import('./admin/pages/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminProductsPage = lazy(() =>
  import('./admin/pages/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./admin/pages/AdminCatalogExtrasPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminBrandsPage = lazy(() =>
  import('./admin/pages/AdminCatalogExtrasPage').then((m) => ({ default: m.AdminBrandsPage }))
);
const AdminCustomersPage = lazy(() =>
  import('./admin/pages/AdminCatalogExtrasPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminCouponsPage = lazy(() =>
  import('./admin/pages/AdminMarketingPage').then((m) => ({ default: m.AdminCouponsPage }))
);
const AdminReviewsPage = lazy(() =>
  import('./admin/pages/AdminMarketingPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminHomepageEditorPage = lazy(() =>
  import('./admin/pages/AdminMerchandisingPage').then((m) => ({
    default: m.AdminHomepageEditorPage,
  }))
);
const AdminBannersPage = lazy(() =>
  import('./admin/pages/AdminMerchandisingPage').then((m) => ({ default: m.AdminBannersPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('./admin/pages/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./admin/pages/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function AdminFallback() {
  return (
    <div className="min-h-screen bg-[#F8F8F7] p-8 max-w-5xl mx-auto">
      <LoadingSkeleton rows={6} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <StoreProvider>
            <BrowserRouter>
              <Routes>
                {/* Customer Storefront Routes */}
                <Route element={<StoreLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/product/:slug" element={<ProductDetailPage />} />
                  {/* Reference URL structure alias: /s/:store/:category/:slug (e.g. /s/krona-gadgets/wireless-mic/ui7) */}
                  <Route path="/s/:store/:category/:slug" element={<ProductDetailPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/track-order" element={<OrderTrackingPage />} />
                  <Route path="/order-confirmation/:orderId" element={<OrderTrackingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/policy/:type" element={<PolicyPage />} />
                  <Route
                    path="/account"
                    element={
                      <ProtectedRoute>
                        <AccountPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Verified Admin Dashboard Routes (Code Split) */}
                <Route
                  path="/admin"
                  element={
                    <AdminProtectedRoute>
                      <Suspense fallback={<AdminFallback />}>
                        <AdminLayout />
                      </Suspense>
                    </AdminProtectedRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="brands" element={<AdminBrandsPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                  <Route path="coupons" element={<AdminCouponsPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="homepage" element={<AdminHomepageEditorPage />} />
                  <Route path="banners" element={<AdminBannersPage />} />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
