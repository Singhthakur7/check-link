import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function Footer() {
  const { settings, categories } = useStore();

  return (
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800 mt-14">
      {/* Compact Value Strip */}
      <div className="border-b border-slate-800/90 bg-[#115E59]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <Truck className="w-5 h-5 text-[#D1FAE5] shrink-0" />
            <div>
              <p className="font-semibold text-white">Free Pan-India Delivery</p>
              <p className="text-xs text-slate-400">
                Free shipping on orders above ₹{settings.freeShippingThreshold}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <RotateCcw className="w-5 h-5 text-[#D1FAE5] shrink-0" />
            <div>
              <p className="font-semibold text-white">7-Day Easy Returns</p>
              <p className="text-xs text-slate-400">Doorstep pickup &amp; quick refunds</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#D1FAE5] shrink-0" />
            <div>
              <p className="font-semibold text-white">Cash on Delivery &amp; Verified Quality</p>
              <p className="text-xs text-slate-400">19,000+ serviceable Indian PIN codes</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-10">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center font-extrabold text-base">
                Z
              </span>
              <span className="text-xl font-extrabold text-white tracking-tight">Zeenkart</span>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              {settings.tagline ||
                'Smart everyday shopping for fashion, home, beauty, and electronics across India at honest direct value prices.'}
            </p>
            <div className="space-y-2 pt-1 text-xs text-slate-400">
              {settings.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#D1FAE5]" />
                  <span>{settings.address}</span>
                </p>
              )}
              {settings.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 shrink-0 text-[#D1FAE5]" />
                  <span>{settings.phone} (Mon–Sat, 9 AM – 8 PM IST)</span>
                </p>
              )}
              {settings.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 shrink-0 text-[#D1FAE5]" />
                  <span>{settings.email}</span>
                </p>
              )}
            </div>
          </div>

          {/* Shop Categories */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Top Categories</h3>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/shop?category=${encodeURIComponent(cat.id)}`}
                    className="text-slate-400 hover:text-[#D1FAE5] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Customer Care</h3>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link to="/policy/about" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  About Zeenkart
                </Link>
              </li>
              <li>
                <Link to="/policy/contact" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/policy/help" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Help Center
                </Link>
              </li>
              <li>
                <Link to="/policy/faq" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  FAQs
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/policy/careers" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Careers at Zeenkart
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Social */}
          <div className="col-span-2 md:col-span-1">
            <h3 className="text-sm font-semibold text-white mb-4">Policies</h3>
            <ul className="space-y-2.5 text-xs sm:text-sm mb-5">
              <li>
                <Link to="/policy/shipping" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/returns" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Return Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/refunds" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/privacy" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/terms" className="text-slate-400 hover:text-[#D1FAE5] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-400">
              {settings.socialLinks?.instagram && (
                <a
                  href={settings.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#D1FAE5] transition-colors"
                >
                  Instagram
                </a>
              )}
              {settings.socialLinks?.youtube && (
                <a
                  href={settings.socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#D1FAE5] transition-colors"
                >
                  YouTube
                </a>
              )}
              {settings.socialLinks?.facebook && (
                <a
                  href={settings.socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#D1FAE5] transition-colors"
                >
                  Facebook
                </a>
              )}
              {settings.whatsapp && (
                <a
                  href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#D1FAE5] transition-colors"
                >
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Zeenkart Commerce. All rights reserved.</p>
          <p>{settings.footerNote || 'Zeenkart · Trusted Pan-India Delivery & Easy Returns'}</p>
        </div>
      </div>
    </footer>
  );
}
