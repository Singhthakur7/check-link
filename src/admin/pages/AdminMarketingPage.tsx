import React, { useState } from 'react';
import { Check, Edit2, Plus, Star, Trash2, X } from 'lucide-react';
import { Modal } from '../../components/ui/CommonUI';
import { useToast } from '../../context/ToastContext';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import {
  deleteCouponAdmin,
  deleteReviewAdmin,
  moderateReviewAdmin,
  saveCouponAdmin,
} from '../../services/storeService';
import type { Coupon } from '../../types';
import { formatCurrency, formatDate, generateId } from '../../utils/format';
import { useAdminData } from '../AdminLayout';

// ================= COUPONS =================

export function AdminCouponsPage() {
  const { coupons, settings } = useAdminData();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Omit<Coupon, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);

  useDocumentSeo({ title: `Coupons — ${settings.storeName} Admin` });

  const openNew = () => {
    setEditing({
      id: generateId('cpn'),
      code: '',
      type: 'percentage',
      value: 10,
      minOrderAmount: 999,
      maxDiscount: 500,
      usageLimit: 100,
      usageCount: 0,
      perCustomerLimit: 1,
      expiresAt: '2027-12-31',
      active: true,
    });
    setIsNew(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.code.trim()) return;
    try {
      await saveCouponAdmin(editing, isNew);
      showToast(isNew ? 'Coupon created' : 'Coupon updated', 'success');
      setEditing(null);
    } catch {
      showToast('Failed to save coupon', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A0A0B]">Coupons &amp; Discounts</h1>
          <p className="text-sm text-zinc-600">Manage percentage, fixed, and free-shipping promos</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg"
        >
          <Plus className="w-4 h-4" />
          New Coupon
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Discount</th>
                <th className="px-4 py-3 font-semibold">Min Order</th>
                <th className="px-4 py-3 font-semibold">Usage</th>
                <th className="px-4 py-3 font-semibold">Expires</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {coupons.map((c) => (
                <tr key={c.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-mono font-bold text-[#0A0A0B]">{c.code}</td>
                  <td className="px-4 py-3">
                    {c.type === 'percentage'
                      ? `${c.value}% OFF${c.maxDiscount ? ` (up to ${formatCurrency(c.maxDiscount, settings.currencySymbol)})` : ''}`
                      : c.type === 'fixed'
                      ? `${formatCurrency(c.value, settings.currencySymbol)} OFF`
                      : 'Free Shipping'}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatCurrency(c.minOrderAmount, settings.currencySymbol)}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {c.usageCount} / {c.usageLimit === 0 ? '∞' : c.usageLimit}
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{c.expiresAt || 'No expiry'}</td>
                  <td className="px-4 py-3">
                    <span className={c.active ? 'text-emerald-700 font-semibold' : 'text-zinc-400'}>
                      {c.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const { createdAt: _c, updatedAt: _u, ...rest } = c;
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
                          await deleteCouponAdmin(c.id);
                          showToast('Coupon deleted', 'info');
                        }}
                        className="p-1.5 text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={isNew ? 'Create Coupon' : `Edit Coupon ${editing?.code}`}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={editing.code}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                  placeholder="DIWALI15"
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Type *</label>
                <select
                  value={editing.type}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      type: e.target.value as 'percentage' | 'fixed' | 'free_shipping',
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                >
                  <option value="percentage">Percentage Discount (%)</option>
                  <option value="fixed">Fixed Amount Off (₹)</option>
                  <option value="free_shipping">Free Shipping</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Discount Value ({editing.type === 'percentage' ? '%' : '₹'})
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.value}
                  onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Minimum Order (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.minOrderAmount}
                  onChange={(e) => setEditing({ ...editing, minOrderAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Max Discount Cap (₹, 0 = none)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.maxDiscount || 0}
                  onChange={(e) => setEditing({ ...editing, maxDiscount: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Global Usage Limit (0 = unlimited)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.usageLimit}
                  onChange={(e) => setEditing({ ...editing, usageLimit: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Per-Customer Limit
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.perCustomerLimit || 1}
                  onChange={(e) => setEditing({ ...editing, perCustomerLimit: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={editing.expiresAt || ''}
                  onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="accent-[#0A0A0B]"
              />
              Coupon active for customers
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
                Save Coupon
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

// ================= REVIEWS =================

export function AdminReviewsPage() {
  const { reviews, products, settings } = useAdminData();
  const { showToast } = useToast();

  useDocumentSeo({ title: `Reviews — ${settings.storeName} Admin` });

  const productName = (productId: string) =>
    products.find((p) => p.id === productId)?.name || productId;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0A0A0B]">Customer Reviews</h1>
        <p className="text-sm text-zinc-600">Approve, reject, or delete product reviews</p>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#0A0A0B]">{rev.userName}</span>
                  <span className="text-zinc-400">·</span>
                  <span className="text-zinc-600">{productName(rev.productId)}</span>
                  <span className="text-zinc-400">·</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    {rev.rating}/5
                  </span>
                  <span className="text-zinc-400">·</span>
                  <span
                    className={`font-semibold capitalize ${
                      rev.status === 'approved'
                        ? 'text-emerald-700'
                        : rev.status === 'rejected'
                        ? 'text-red-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {rev.status}
                  </span>
                </div>
                {rev.title && <p className="text-sm font-semibold text-[#0A0A0B]">{rev.title}</p>}
                <p className="text-sm text-zinc-600">{rev.comment}</p>
                <p className="text-[11px] text-zinc-400">{formatDate(rev.createdAt)}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {rev.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateReviewAdmin(rev.id, 'approved');
                      showToast('Review approved and published', 'success');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                )}
                {rev.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateReviewAdmin(rev.id, 'rejected');
                      showToast('Review rejected', 'info');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-zinc-300 text-zinc-700 text-xs font-semibold rounded-lg hover:bg-zinc-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await deleteReviewAdmin(rev.id);
                    showToast('Review deleted', 'info');
                  }}
                  className="p-1.5 text-zinc-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
