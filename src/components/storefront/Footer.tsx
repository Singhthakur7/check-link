import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function Footer() {
  const { settings, categories } = useStore();

  return (
    <footer className="bg-[#0A0A0B] text-zinc-300 border-t border-zinc-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="text-lg font-bold text-white tracking-tight inline-block">
              {settings.storeName}
            </Link>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">
              {settings.tagline ||
                'Studio-tested wireless microphones, ANC audio, smartwatches, and creator gear dispatched across India.'}
            </p>
            <div className="space-y-2 pt-2 text-xs text-zinc-400">
              {settings.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-zinc-500" />
                  <span>{settings.address}</span>
                </p>
              )}
              {settings.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 shrink-0 text-zinc-500" />
                  <span>{settings.phone}</span>
                </p>
              )}
              {settings.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 shrink-0 text-zinc-500" />
                  <span>{settings.email}</span>
                </p>
              )}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Categories</h3>
            <ul className="space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/shop?category=${encodeURIComponent(cat.id)}`}
                    className="text-zinc-400 hover:text-white transition-colors"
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
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/track-order" className="text-zinc-400 hover:text-white transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/account" className="text-zinc-400 hover:text-white transition-colors">
                  My Account &amp; Orders
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="text-zinc-400 hover:text-white transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/cart" className="text-zinc-400 hover:text-white transition-colors">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/policy/returns" className="text-zinc-400 hover:text-white transition-colors">
                  Return &amp; Replacement Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Social */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Policies &amp; Connect</h3>
            <ul className="space-y-2.5 text-sm mb-6">
              <li>
                <Link to="/policy/refunds" className="text-zinc-400 hover:text-white transition-colors">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/privacy" className="text-zinc-400 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/terms" className="text-zinc-400 hover:text-white transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              {settings.socialLinks?.instagram && (
                <a
                  href={settings.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram
                </a>
              )}
              {settings.socialLinks?.youtube && (
                <a
                  href={settings.socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  YouTube
                </a>
              )}
              {settings.socialLinks?.twitter && (
                <a
                  href={settings.socialLinks.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  X
                </a>
              )}
              {settings.whatsapp && (
                <a
                  href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </p>
          <p>{settings.footerNote || 'Pan-India Express Dispatch · Cash on Delivery Available'}</p>
        </div>
      </div>
    </footer>
  );
}
