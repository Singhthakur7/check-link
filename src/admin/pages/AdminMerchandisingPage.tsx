import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { Modal, SafeImage } from '../../components/ui/CommonUI';
import { useToast } from '../../context/ToastContext';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import {
  deleteBannerAdmin,
  saveBannerAdmin,
  saveHomepageSectionAdmin,
} from '../../services/storeService';
import type { Banner, HomepageSection } from '../../types';
import { generateId } from '../../utils/format';
import { useAdminData } from '../AdminLayout';
import { ImageUploader } from '../components/ImageUploader';

// ================= HOMEPAGE EDITOR =================

export function AdminHomepageEditorPage() {
  const { homepageSections, settings } = useAdminData();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Omit<HomepageSection, 'updatedAt'> | null>(null);

  useDocumentSeo({ title: `Homepage Editor — ${settings.storeName} Admin` });

  const sorted = [...homepageSections].sort((a, b) => a.order - b.order);

  const toggleVisible = async (sec: HomepageSection) => {
    const { updatedAt: _u, ...rest } = sec;
    await saveHomepageSectionAdmin({ ...rest, visible: !sec.visible });
    showToast(`${sec.title} is now ${!sec.visible ? 'visible' : 'hidden'}`, 'info');
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[target];
    const { updatedAt: _ua, ...ra } = a;
    const { updatedAt: _ub, ...rb } = b;
    await Promise.all([
      saveHomepageSectionAdmin({ ...ra, order: b.order }),
      saveHomepageSectionAdmin({ ...rb, order: a.order }),
    ]);
    showToast('Homepage section order updated live', 'success');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#0A0A0B]">Homepage Section Editor</h1>
        <p className="text-sm text-zinc-600">
          Reorder, rename, or toggle visibility of storefront homepage blocks in real time
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-200">
        {sorted.map((sec, idx) => (
          <div key={sec.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-zinc-400">#{sec.order}</span>
                <p className="text-sm font-bold text-[#0A0A0B]">{sec.title}</p>
                <span className="text-xs text-zinc-500">({sec.type.replace('_', ' ')})</span>
              </div>
              {sec.subtitle && <p className="text-xs text-zinc-500 mt-0.5">{sec.subtitle}</p>}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveOrder(idx, -1)}
                className="p-1.5 border border-zinc-200 rounded text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={idx === sorted.length - 1}
                onClick={() => moveOrder(idx, 1)}
                className="p-1.5 border border-zinc-200 rounded text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => toggleVisible(sec)}
                className="p-1.5 border border-zinc-200 rounded text-zinc-600 hover:bg-zinc-100"
                title={sec.visible ? 'Hide section' : 'Show section'}
              >
                {sec.visible ? <Eye className="w-4 h-4 text-emerald-700" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  const { updatedAt: _u, ...rest } = sec;
                  setEditing(rest);
                }}
                className="p-1.5 border border-zinc-200 rounded text-zinc-600 hover:bg-zinc-100"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit Section — ${editing?.type}`}
      >
        {editing && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveHomepageSectionAdmin(editing);
              showToast('Homepage section updated live', 'success');
              setEditing(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Section Title *</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Subtitle</label>
              <input
                type="text"
                value={editing.subtitle || ''}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-6">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Max Items</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={editing.maxItems || 4}
                  onChange={(e) => setEditing({ ...editing, maxItems: Number(e.target.value) })}
                  className="w-24 px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium mt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.visible}
                  onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
                  className="accent-[#0A0A0B]"
                />
                Visible on storefront
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-semibold border border-zinc-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg"
              >
                Save Section
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

// ================= BANNERS =================

export function AdminBannersPage() {
  const { banners, settings } = useAdminData();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Omit<Banner, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);

  useDocumentSeo({ title: `Banners — ${settings.storeName} Admin` });

  const openNew = () => {
    setEditing({
      id: generateId('bnr'),
      placement: 'hero',
      eyebrow: 'Featured Campaign',
      title: '',
      subtitle: '',
      ctaText: 'Shop Now',
      ctaLink: '/shop',
      image: '',
      order: banners.length + 1,
      active: true,
    });
    setIsNew(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A0A0B]">Hero &amp; Promotional Banners</h1>
          <p className="text-sm text-zinc-600">Upload campaign photography via Cloudinary</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Banner
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {banners.map((b) => (
          <div key={b.id} className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="aspect-video bg-zinc-100">
              <SafeImage src={b.image} alt={b.title} optimizeWidth={800} className="w-full h-full object-cover" />
            </div>
            <div className="p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-zinc-500 uppercase">
                  {b.placement} · {b.active ? 'Active' : 'Hidden'}
                </p>
                <p className="text-sm font-bold text-[#0A0A0B] mt-0.5">{b.title}</p>
                {b.subtitle && <p className="text-xs text-zinc-500 line-clamp-2 mt-1">{b.subtitle}</p>}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const { createdAt: _c, updatedAt: _u, ...rest } = b;
                    setEditing(rest);
                    setIsNew(false);
                  }}
                  className="p-1.5 text-zinc-500 hover:text-[#0A0A0B]"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteBannerAdmin(b.id);
                    showToast('Banner deleted', 'info');
                  }}
                  className="p-1.5 text-zinc-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={isNew ? 'Create Banner' : 'Edit Banner'}
      >
        {editing && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing.title.trim() || !editing.image.trim()) {
                showToast('Title and banner image are required.', 'error');
                return;
              }
              await saveBannerAdmin(editing, isNew);
              showToast('Banner saved live', 'success');
              setEditing(null);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Placement</label>
                <select
                  value={editing.placement}
                  onChange={(e) => setEditing({ ...editing, placement: e.target.value as 'hero' | 'promo' })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                >
                  <option value="hero">Hero Banner</option>
                  <option value="promo">Promotional Spotlight</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Eyebrow Label</label>
                <input
                  type="text"
                  value={editing.eyebrow || ''}
                  onChange={(e) => setEditing({ ...editing, eyebrow: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Headline Title *</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Subtitle</label>
              <textarea
                rows={2}
                value={editing.subtitle || ''}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Button Text</label>
                <input
                  type="text"
                  value={editing.ctaText || ''}
                  onChange={(e) => setEditing({ ...editing, ctaText: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Destination Link</label>
                <input
                  type="text"
                  value={editing.ctaLink || ''}
                  onChange={(e) => setEditing({ ...editing, ctaLink: e.target.value })}
                  placeholder="/product/wireless-mic-ui7"
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg font-mono"
                />
              </div>
            </div>

            <ImageUploader
              label="Banner Image (16:9 Recommended)"
              folder="krona-store/banners"
              multiple={false}
              images={editing.image ? [editing.image] : []}
              onChange={(imgs) => setEditing({ ...editing, image: imgs[0] || '' })}
            />

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="accent-[#0A0A0B]"
              />
              Banner active on storefront
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-semibold border border-zinc-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg"
              >
                Save Banner
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
