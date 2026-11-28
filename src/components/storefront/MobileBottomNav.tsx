import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Grid2X2, Home, Package, User, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { t } = useStore();

  // Hide on product detail pages & checkout where sticky purchase/action bars are shown
  const isPdpOrCheckout =
    pathname.startsWith('/product/') ||
    pathname.startsWith('/s/') ||
    pathname.startsWith('/checkout');

  if (isPdpOrCheckout) return null;

  // Section 13: Exact 5 Fixed Bottom Navigation Items:
  // 1. Home  2. Categories  3. My Orders  4. Wallet  5. Account
  const items = [
    {
      label: t('Home', 'होम'),
      to: '/',
      icon: Home,
      active: pathname === '/',
    },
    {
      label: t('Categories', 'कैटेगरी'),
      to: '/categories',
      icon: Grid2X2,
      active: pathname.startsWith('/categories') || pathname.startsWith('/shop'),
    },
    {
      label: t('My Orders', 'मेरे ऑर्डर'),
      to: '/orders',
      icon: Package,
      active:
        pathname.startsWith('/orders') ||
        pathname.startsWith('/track-order') ||
        pathname.startsWith('/order-confirmation'),
    },
    {
      label: t('Wallet', 'वॉलेट'),
      to: '/wallet',
      icon: Wallet,
      active: pathname.startsWith('/wallet'),
    },
    {
      label: t('Account', 'अकाउंट'),
      to: '/account',
      icon: User,
      active: pathname.startsWith('/account') || pathname === '/login' || pathname === '/signup',
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white border-t border-slate-200 shadow-[0_-2px_12px_rgba(15,23,42,0.06)]"
    >
      <div className="grid grid-cols-5 h-14">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
                item.active
                  ? 'text-[#9F2089] font-bold'
                  : 'text-slate-500 font-medium hover:text-slate-800'
              }`}
            >
              {item.active && (
                <span className="absolute top-0 inset-x-3 h-0.5 rounded-b-full bg-[#9F2089]" />
              )}
              <Icon className={`w-5 h-5 ${item.active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className="leading-none truncate max-w-[68px]">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
