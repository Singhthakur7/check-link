import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Mail, MapPin, Phone, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ZeenkartLogo } from './ZeenkartSplashAndOnboarding';

export function Footer() {
  const { settings, categories } = useStore();

  return (
    <footer className="bg-[#230820] text-pink-100/80 border-t border-[#9F2089]/30 mt-10">
      {/* Compact Value Strip */}
      <div className="border-b border-white/10 bg-[#9F2089]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <RotateCcw className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <p className="font-bold text-white">7 Days Easy Return</p>
              <p className="text-xs text-pink-200/80">Free doorstep pickup &amp; 24hr refund</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <p className="font-bold text-white">100% Secure Online Payments</p>
              <p className="text-xs text-pink-200/80">UPI, Google Pay, PhonePe, Cards &amp; NetBanking</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Truck className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <p className="font-bold text-white">Pan-India Express Delivery</p>
              <p className="text-xs text-pink-200/80">
                {categories.length} departments · 19,000+ serviceable PIN codes
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-10">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2 space-y-3.5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <ZeenkartLogo size="sm" variant="gradient" />
              <span className="text-xl font-extrabold text-white tracking-tight">zeenkart</span>
            </Link>
            <p className="text-xs sm:text-sm text-pink-100/75 leading-relaxed max-w-sm">
              {settings.tagline ||
                'Shop Mobile Accessories, Audio, Smart Watches, Speakers, Computer Gear, Car Accessories & More at lowest wholesale prices.'}
            </p>
            <div className="space-y-1.5 pt-1 text-xs text-pink-100/70">
              {settings.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                  <span>{settings.address}</span>
                </p>
              )}
              {settings.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 shrink-0 text-amber-300" />
                  <span>{settings.phone} (Mon–Sat, 9 AM – 8 PM IST)</span>
                </p>
              )}
              {settings.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 shrink-0 text-amber-300" />
                  <span>{settings.email}</span>
                </p>
              )}
            </div>
          </div>

          {/* Shop Categories */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3.5">
              Shop Categories ({categories.length})
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/categories" className="text-amber-300 font-semibold hover:underline">
                  Browse All {categories.length} Categories →
                </Link>
              </li>
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/shop?category=${encodeURIComponent(cat.id)}`}
                    className="text-pink-100/75 hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* My Zeenkart */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3.5">My Zeenkart</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/orders" className="text-pink-100/75 hover:text-white transition-colors">
                  My Orders &amp; Feedback
                </Link>
              </li>
              <li>
                <Link to="/wallet" className="text-pink-100/75 hover:text-white transition-colors">
                  Zeenkart Wallet &amp; UPI Details
                </Link>
              </li>
              <li>
                <Link to="/account" className="text-pink-100/75 hover:text-white transition-colors">
                  My Account &amp; Profile
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="text-pink-100/75 hover:text-white transition-colors">
                  Wishlisted Products
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="text-pink-100/75 hover:text-white transition-colors">
                  Track Order by ID
                </Link>
              </li>
              <li>
                <Link to="/policy/help" className="text-pink-100/75 hover:text-white transition-colors">
                  Help Centre
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="col-span-2 md:col-span-1">
            <h3 className="text-sm font-bold text-white mb-3.5">Legal &amp; Policies</h3>
            <ul className="space-y-2 text-xs mb-4">
              <li>
                <Link to="/terms" className="text-amber-300 font-bold hover:text-white hover:underline transition-colors">
                  Terms &amp; Conditions (नियम एवं शर्तें)
                </Link>
              </li>
              <li>
                <Link to="/policy/returns" className="text-pink-100/75 hover:text-white transition-colors">
                  7-Day Return Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/returns" className="text-pink-100/75 hover:text-white transition-colors">
                  24hr Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/shipping" className="text-pink-100/75 hover:text-white transition-colors">
                  Free Delivery Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/privacy" className="text-pink-100/75 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/about" className="text-pink-100/75 hover:text-white transition-colors">
                  About Zeenkart
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-pink-200/70">
          <div className="flex flex-wrap items-center gap-3">
            <p>© {new Date().getFullYear()} Zeenkart Commerce. All rights reserved.</p>
            <span>•</span>
            <Link to="/terms" className="text-amber-300 font-bold hover:underline">
              Terms &amp; Conditions
            </Link>
            <span>•</span>
            <Link to="/policy/privacy" className="hover:text-white hover:underline">
              Privacy Policy
            </Link>
          </div>
          <p className="inline-flex items-center gap-1 font-semibold text-white">
            Made with <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" /> for Bharat 🇮🇳 ·
            App Version 30.1 (883)
          </p>
        </div>
      </div>
    </footer>
  );
}
