import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Grid2X2, Heart, Home, Package, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { wishlistIds } = useStore();

  // Hide on product detail pages & checkout where sticky purchase/action bars are shown
  const isPdpOrCheckout =
    pathname.startsWith('/product/') ||
    pathname.startsWith('/s/') ||
    pathname.startsWith('/checkout');

  if (isPdpOrCheckout) return null;

  const items = [
    { label: 'Home', to: '/', icon: Home, active: pathname === '/' },
    { label: 'Categories', to: '/shop', icon: Grid2X2, active: pathname.startsWith('/shop') },
    {
      label: 'Wishlist',
      to: '/wishlist',
      icon: Heart,
      active: pathname === '/wishlist',
      badge: wishlistIds.length,
    },
    {
      label: 'Orders',
      to: '/track-order',
      icon: Package,
      active: pathname.startsWith('/track-order') || pathname.startsWith('/order-confirmation'),
    },
    {
      label: user ? 'Account' : 'Login',
      to: user ? '/account' : '/login',
      icon: User,
      active: pathname === '/account' || pathname === '/login' || pathname === '/signup',
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white border-t border-[#E5E7EB] shadow-[0_-2px_10px_rgba(15,23,42,0.06)]"
    >
      <div className="grid grid-cols-5 h-14">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                item.active ? 'text-[#0F766E] font-semibold' : 'text-[#64748B]'
              }`}
            >
              <span className="relative">
                <Icon className={`w-5 h-5 ${item.active ? 'stroke-[2.25]' : ''}`} />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 bg-[#E85D4F] text-white text-[9px] font-bold rounded-full flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </span>
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
