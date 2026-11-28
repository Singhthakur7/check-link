import React from 'react';
import { Outlet } from 'react-router-dom';
import { CartDrawer } from '../components/storefront/CartDrawer';
import { Footer } from '../components/storefront/Footer';
import { Header } from '../components/storefront/Header';
import { QuickViewModal } from '../components/storefront/QuickViewModal';

export function StoreLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0A0A0B]">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <QuickViewModal />
    </div>
  );
}
