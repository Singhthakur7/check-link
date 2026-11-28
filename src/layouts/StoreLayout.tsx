import React from 'react';
import { Outlet } from 'react-router-dom';
import { CartDrawer } from '../components/storefront/CartDrawer';
import { Footer } from '../components/storefront/Footer';
import { Header } from '../components/storefront/Header';
import { MobileBottomNav } from '../components/storefront/MobileBottomNav';
import { QuickViewModal } from '../components/storefront/QuickViewModal';

export function StoreLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937] pb-14 lg:pb-0">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
      <QuickViewModal />
    </div>
  );
}
