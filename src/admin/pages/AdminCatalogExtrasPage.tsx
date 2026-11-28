import React, { useMemo, useState } from 'react';
import { Edit2, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmationDialog, Modal, SafeImage } from '../../components/ui/CommonUI';
import { useToast } from '../../context/ToastContext';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import {
  deleteBrandAdmin,
  deleteCategoryAdmin,
  saveBrandAdmin,
  saveCategoryAdmin,
  updateCustomerStatusAdmin,
} from '../../services/storeService';
import type { Brand, Category, UserProfile } from '../../types';
import { formatCurrency, formatDate, generateId, slugify } from '../../utils/format';
import { useAdminData } from '../AdminLayout';
import { ImageUploader } from '../components/ImageUploader';

// ================= CATEGORIES =================

export function AdminCategoriesPage() {
  const { categories, settings } = useAdminData();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Omit<Category, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  useDocumentSeo({ title: `Categories — ${settings.storeName} Admin` });

  const openNew = () => {
    setEditing({
      id: generateId('cat'),
      name: '',
      slug: '',
      description: '',
      image: '',
      order: categories.length + 1,
      visible: true,
    });
    setIsNew(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    setSaving(true);
    try {
      await saveCategoryAdmin({ ...editing, slug: slugify(editing.slug || editing.name) }, isNew);
      showToast(isNew ? 'Category created' : 'Category updated', 'success');
      setEditing(null);
    } catch {
      showToast('Failed to save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A0A0B]">Categories</h1>
          <p className="text-sm text-zinc-600">{categories.length} storefront categories</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-4"
          >
            <SafeImage
              src={cat.image}
              alt={cat.name}
              optimizeWidth={160}
              className="w-16 h-16 rounded-lg object-cover bg-zinc-100 border border-zinc-200 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-[#0A0A0B] truncate">{cat.name}</p>
              <p className="text-xs text-zinc-500">
                Order #{cat.order} · {cat.visible ? 'Visible' : 'Hidden'}
              </p>
              {cat.description && (
                <p className="text-xs text-zinc-500 line-clamp-1 mt-0.5">{cat.description}</p>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const { createdAt: _c, updatedAt: _u, ...rest } = cat;
                  setEditing(rest);
                  setIsNew(false);
                }}
                className="p-1.5 text-zinc-500 hover:text-[#0A0A0B]"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleting(cat)}
                className="p-1.5 text-zinc-400 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={isNew ? 'Create Category' : 'Edit Category'}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      name: e.target.value,
                      slug: isNew ? slugify(e.target.value) : editing.slug,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Slug *</label>
                <input
                  type="text"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <ImageUploader
              label="Category Thumbnail"
              folder="krona-store/categories"
              multiple={false}
              images={editing.image ? [editing.image] : []}
              onChange={(imgs) => setEditing({ ...editing, image: imgs[0] || '' })}
            />
            <div className="flex items-center gap-6">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={editing.order}
                  onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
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
                disabled={saving}
                className="px-5 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg"
              >
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await deleteCategoryAdmin(deleting.id);
          showToast('Category deleted', 'info');
          setDeleting(null);
        }}
        title="Delete category?"
        message={`Remove "${deleting?.name}" from categories?`}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}

// ================= BRANDS =================

export function AdminBrandsPage() {
  const { brands, settings } = useAdminData();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);

  useDocumentSeo({ title: `Brands — ${settings.storeName} Admin` });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    try {
      await saveBrandAdmin(
        { id: generateId('brand'), name: name.trim(), slug: slugify(name), logo: '', visible: true },
        true
      );
      setName('');
      showToast('Brand added', 'success');
    } catch {
      showToast('Failed to add brand', 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-[#0A0A0B]">Brands</h1>
        <p className="text-sm text-zinc-600">Manage storefront brand filters</p>
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add new brand (e.g. SoundPro Studio)"
          className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg"
        />
        <button
          type="submit"
          disabled={adding}
          className="px-5 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg"
        >
          Add Brand
        </button>
      </form>

      <div className="bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-100">
        {brands.map((b) => (
          <div key={b.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
            <div>
              <p className="font-semibold text-[#0A0A0B]">{b.name}</p>
              <p className="text-xs text-zinc-500 font-mono">{b.slug}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await deleteBrandAdmin(b.id);
                showToast('Brand deleted', 'info');
              }}
              className="p-1.5 text-zinc-400 hover:text-red-600"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ================= CUSTOMERS =================

export function AdminCustomersPage() {
  const { customers, orders, settings } = useAdminData();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<UserProfile | null>(null);

  useDocumentSeo({ title: `Customers — ${settings.storeName} Admin` });

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .map((c) => {
        const custOrders = orders.filter((o) => o.userId === c.uid);
        const totalSpent = custOrders
          .filter((o) => o.status !== 'cancelled')
          .reduce((s, o) => s + o.total, 0);
        return { ...c, orderCount: custOrders.length, totalSpent, custOrders };
      })
      .filter((c) => {
        if (!q) return true;
        return `${c.name} ${c.email} ${c.phone || ''}`.toLowerCase().includes(q);
      });
  }, [customers, orders, search]);

  const toggleStatus = async (c: UserProfile) => {
    const next = c.accountStatus === 'active' ? 'suspended' : 'active';
    try {
      await updateCustomerStatusAdmin(c.uid, next);
      showToast(`Customer account marked ${next}`, 'info');
    } catch {
      showToast('Could not update customer status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0A0A0B]">Customers</h1>
        <p className="text-sm text-zinc-600 tabular-nums">{customers.length} registered accounts</p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer by name, email, phone..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg"
        />
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold text-right">Orders</th>
                <th className="px-4 py-3 font-semibold text-right">Total Spend</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {enriched.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                enriched.map((c) => (
                  <tr key={c.uid} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A0A0B]">{c.name}</p>
                      <p className="text-zinc-500">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-600">{c.phone || '—'}</td>
                    <td className="px-4 py-3 text-zinc-500">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{c.orderCount}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(c.totalSpent, settings.currencySymbol)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-semibold capitalize ${
                          c.accountStatus === 'active' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {c.accountStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-zinc-300 rounded text-[#0A0A0B] hover:bg-zinc-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(c)}
                          className="px-2.5 py-1 border border-zinc-300 rounded text-zinc-700 hover:bg-zinc-100"
                        >
                          {c.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer ? `Customer Profile — ${selectedCustomer.name}` : ''}
      >
        {selectedCustomer && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#F8F8F7] border border-zinc-200">
              <div>
                <p className="text-zinc-500">Email</p>
                <p className="font-semibold text-[#0A0A0B]">{selectedCustomer.email}</p>
              </div>
              <div>
                <p className="text-zinc-500">Phone</p>
                <p className="font-mono font-semibold text-[#0A0A0B]">{selectedCustomer.phone || '—'}</p>
              </div>
              <div>
                <p className="text-zinc-500">Account Status</p>
                <p className="font-semibold capitalize">{selectedCustomer.accountStatus}</p>
              </div>
              <div>
                <p className="text-zinc-500">Registered</p>
                <p className="font-semibold">{formatDate(selectedCustomer.createdAt)}</p>
              </div>
            </div>

            <div>
              <p className="font-bold text-[#0A0A0B] mb-2">Order History</p>
              {orders.filter((o) => o.userId === selectedCustomer.uid).length === 0 ? (
                <p className="text-zinc-500">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-xl">
                  {orders
                    .filter((o) => o.userId === selectedCustomer.uid)
                    .map((o) => (
                      <div key={o.id} className="p-3 flex items-center justify-between">
                        <div>
                          <p className="font-mono font-bold text-[#0A0A0B]">{o.orderNumber}</p>
                          <p className="text-zinc-500">{formatDate(o.createdAt)} · {o.status}</p>
                        </div>
                        <span className="font-bold tabular-nums">
                          {formatCurrency(o.total, settings.currencySymbol)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
