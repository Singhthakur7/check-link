import React, { useEffect, useState } from 'react';
import { Save, Shield } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import { grantAdminRole, saveStoreSettingsAdmin } from '../../services/storeService';
import type { StoreSettings } from '../../types';
import { useAdminData } from '../AdminLayout';
import { ImageUploader } from '../components/ImageUploader';

export function AdminSettingsPage() {
  const { settings } = useAdminData();
  const { showToast } = useToast();

  const [form, setForm] = useState<Omit<StoreSettings, 'updatedAt'>>(() => {
    const { updatedAt: _u, ...rest } = settings;
    return rest;
  });
  const [saving, setSaving] = useState(false);

  // Admin role grant fields
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [grantingAdmin, setGrantingAdmin] = useState(false);

  useEffect(() => {
    const { updatedAt: _u, ...rest } = settings;
    setForm(rest);
  }, [settings]);

  useDocumentSeo({ title: `Store Settings — ${settings.storeName} Admin` });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveStoreSettingsAdmin(form);
      showToast('Store settings saved live to Firebase!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    setGrantingAdmin(true);
    try {
      await grantAdminRole({
        uid: newAdminUid.trim(),
        email: newAdminEmail.trim().toLowerCase(),
        role: 'admin',
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      showToast('Admin role granted securely in /admins collection.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to grant admin role', 'error');
    } finally {
      setGrantingAdmin(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#0A0A0B]">Website Settings</h1>
        <p className="text-sm text-zinc-600">
          Configure store branding, contact info, announcement bar, shipping rules, policies, and SEO defaults
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identity & Contact */}
        <section className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0A0A0B]">Store Identity &amp; Contact</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Store Name *</label>
              <input
                type="text"
                required
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Tagline</label>
              <input
                type="text"
                value={form.tagline || ''}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Support Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={form.whatsapp || ''}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Currency / Symbol</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="w-1/2 px-3 py-2 text-sm border border-zinc-300 rounded-lg font-mono"
                />
                <input
                  type="text"
                  value={form.currencySymbol}
                  onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
                  className="w-1/2 px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Store Address</label>
            <input
              type="text"
              value={form.address || ''}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
            />
          </div>

          <ImageUploader
            label="Store Logo (Optional — defaults to clean wordmark)"
            folder="krona-store/brand"
            multiple={false}
            images={form.logoUrl ? [form.logoUrl] : []}
            onChange={(imgs) => setForm({ ...form, logoUrl: imgs[0] || '' })}
          />
        </section>

        {/* Announcement & Shipping */}
        <section className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0A0A0B]">Announcement Bar &amp; Shipping Rules</h2>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.announcementEnabled)}
              onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
              className="accent-[#0A0A0B]"
            />
            Show top promotional announcement bar
          </label>
          <input
            type="text"
            value={form.announcementText || ''}
            onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
            placeholder="Free Express Delivery above ₹999..."
            className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Free Shipping Above (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.freeShippingThreshold}
                onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Standard Shipping Fee (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.standardShippingFee}
                onChange={(e) => setForm({ ...form, standardShippingFee: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">COD Fee (₹)</label>
              <input
                type="number"
                min={0}
                value={form.codFee || 0}
                onChange={(e) => setForm({ ...form, codFee: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={form.codEnabled !== false}
              onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
              className="accent-[#0A0A0B]"
            />
            Enable Cash on Delivery (COD) at checkout
          </label>
        </section>

        {/* Policies & SEO */}
        <section className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0A0A0B]">Store Policies &amp; SEO Defaults</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Default SEO Title</label>
              <input
                type="text"
                value={form.seoTitle || ''}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Footer Note</label>
              <input
                type="text"
                value={form.footerNote || ''}
                onChange={(e) => setForm({ ...form, footerNote: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Return Policy</label>
            <textarea
              rows={2}
              value={form.returnPolicy || ''}
              onChange={(e) => setForm({ ...form, returnPolicy: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Refund Policy</label>
            <textarea
              rows={2}
              value={form.refundPolicy || ''}
              onChange={(e) => setForm({ ...form, refundPolicy: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Privacy Policy</label>
            <textarea
              rows={2}
              value={form.privacyPolicy || ''}
              onChange={(e) => setForm({ ...form, privacyPolicy: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Terms &amp; Conditions</label>
            <textarea
              rows={2}
              value={form.termsConditions || ''}
              onChange={(e) => setForm({ ...form, termsConditions: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg"
            />
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A0A0B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Settings...' : 'Save All Website Settings'}
        </button>
      </form>

      {/* Admin Access Management */}
      <form
        onSubmit={handleGrantAdmin}
        className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#0A0A0B]" />
          <h2 className="text-sm font-bold text-[#0A0A0B]">Grant Additional Admin Access</h2>
        </div>
        <p className="text-xs text-zinc-600 leading-relaxed">
          Ordinary customers cannot promote themselves; Firestore Security Rules strictly allow only verified administrators to add a user UID to the <code className="font-mono">/admins</code> registry.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={newAdminUid}
            onChange={(e) => setNewAdminUid(e.target.value)}
            placeholder="Firebase User UID"
            className="px-3.5 py-2 text-sm border border-zinc-300 rounded-lg font-mono"
          />
          <input
            type="email"
            required
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            placeholder="Verified Email Address"
            className="px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
          />
        </div>
        <button
          type="submit"
          disabled={grantingAdmin}
          className="px-4 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
        >
          {grantingAdmin ? 'Granting...' : 'Authorize Admin'}
        </button>
      </form>
    </div>
  );
}
