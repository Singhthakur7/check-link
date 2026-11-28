import React, { useMemo, useState } from 'react';
import {
  Copy,
  Edit2,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmationDialog, Modal, SafeImage } from '../../components/ui/CommonUI';
import { useToast } from '../../context/ToastContext';
import { useDocumentSeo } from '../../hooks/useDocumentTitle';
import { deleteProductAdmin, saveProductAdmin } from '../../services/storeService';
import type { Product, ProductSpec, ProductVariant } from '../../types';
import { formatCurrency, generateId, getDiscountPercent, slugify } from '../../utils/format';
import { useAdminData } from '../AdminLayout';
import { ImageUploader } from '../components/ImageUploader';

type ProductDraft = Omit<Product, 'createdAt' | 'updatedAt'>;

function createBlankProduct(defaultCategoryId: string, defaultCategoryName: string): ProductDraft {
  return {
    id: generateId('prod'),
    name: '',
    slug: '',
    sku: `KRN-${Math.floor(1000 + Math.random() * 9000)}`,
    brand: 'Krona Acoustics',
    categoryId: defaultCategoryId || 'cat_wireless_mics',
    categoryName: defaultCategoryName || 'Wireless Mics',
    shortDescription: '',
    description: '',
    price: 2999,
    salePrice: 1499,
    stock: 25,
    images: [],
    variants: [],
    specifications: [
      { label: 'Connectivity', value: 'Wireless 2.4GHz / Bluetooth 5.4' },
      { label: 'Warranty', value: '6 Months Store Replacement' },
    ],
    highlights: ['Studio-tested build quality', 'Pan-India COD eligible'],
    badges: [],
    seoTitle: '',
    seoDescription: '',
    status: 'published',
    featured: false,
    bestseller: false,
    trending: false,
    newArrival: true,
    warranty: '6 Months Store Replacement Warranty',
    returnPolicy: '7-Day Easy Replacement Policy',
    shippingInfo: 'Dispatched within 24 hours from New Delhi',
    rating: 4.8,
    reviewCount: 0,
  };
}

export function AdminProductsPage() {
  const { products, categories, brands, settings } = useAdminData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<ProductDraft | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);

  useDocumentSeo({ title: `Products — ${settings.storeName} Admin` });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.brand} ${p.categoryName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, statusFilter]);

  const openNew = () => {
    const firstCat = categories[0];
    setEditing(createBlankProduct(firstCat?.id || 'cat_general', firstCat?.name || 'Electronics'));
    setIsNew(true);
  };

  const openEdit = (p: Product) => {
    const { createdAt: _c, updatedAt: _u, ...rest } = p;
    setEditing({
      ...rest,
      variants: rest.variants ? [...rest.variants] : [],
      specifications: rest.specifications ? [...rest.specifications] : [],
      highlights: rest.highlights ? [...rest.highlights] : [],
      badges: rest.badges ? [...rest.badges] : [],
    });
    setIsNew(false);
  };

  const handleDuplicate = async (p: Product) => {
    const { createdAt: _c, updatedAt: _u, ...rest } = p;
    const copy: ProductDraft = {
      ...rest,
      id: generateId('prod'),
      name: `${p.name} (Copy)`,
      slug: `${slugify(p.slug || p.name)}-${Math.random().toString(36).slice(2, 5)}`,
      sku: `${p.sku}-COPY`,
      status: 'draft',
    };
    try {
      await saveProductAdmin(copy, true);
      showToast('Product duplicated as draft', 'success');
    } catch {
      showToast('Failed to duplicate product', 'error');
    }
  };

  const handleTogglePublish = async (p: Product) => {
    const { createdAt: _c, updatedAt: _u, ...rest } = p;
    const nextStatus = p.status === 'published' ? 'draft' : 'published';
    try {
      await saveProductAdmin({ ...rest, status: nextStatus }, false);
      showToast(`Product marked as ${nextStatus}`, 'info');
    } catch {
      showToast('Failed to update status', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.name.trim().length < 2) return showToast('Product name is required.', 'error');
    if (editing.images.length === 0) return showToast('Add at least one product image.', 'error');
    if (editing.salePrice > editing.price) {
      return showToast('Sale price cannot exceed original MRP price.', 'error');
    }

    const matchedCat = categories.find((c) => c.id === editing.categoryId);
    const finalPayload: ProductDraft = {
      ...editing,
      slug: slugify(editing.slug || editing.name),
      categoryName: matchedCat?.name || editing.categoryName || 'Electronics',
      specifications: (editing.specifications || []).filter((s) => s.label.trim() && s.value.trim()),
      highlights: (editing.highlights || []).map((h) => h.trim()).filter(Boolean),
      badges: (editing.badges || []).map((b) => b.trim()).filter(Boolean),
      variants: (editing.variants || []).filter((v) => v.name.trim()),
    };

    setSaving(true);
    try {
      await saveProductAdmin(finalPayload, isNew);
      showToast(isNew ? 'Product created in Firebase' : 'Product updated', 'success');
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteProductAdmin(deleting.id);
      showToast('Product deleted', 'info');
      setDeleting(null);
    } catch {
      showToast('Failed to delete product', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A0A0B]">Products</h1>
          <p className="text-sm text-zinc-600 tabular-nums">
            {products.length} products in Firebase catalog
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, brand..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-white border border-zinc-200 rounded-lg">
          {(['all', 'published', 'draft'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
                statusFilter === st ? 'bg-[#0A0A0B] text-white' : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Products Data Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold text-right">Price</th>
                <th className="px-4 py-3 font-semibold text-right">Stock</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    No products found. Click "Add Product" or initialize the starter storefront.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const disc = getDiscountPercent(p.price, p.salePrice);
                  return (
                    <tr key={p.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <SafeImage
                            src={p.images[0]}
                            alt={p.name}
                            optimizeWidth={100}
                            className="w-10 h-10 rounded-lg object-cover bg-zinc-100 border border-zinc-200 shrink-0"
                          />
                          <div className="min-w-0 max-w-xs">
                            <p className="font-semibold text-[#0A0A0B] truncate">{p.name}</p>
                            <p className="text-zinc-500 truncate">
                              {p.brand}
                              {p.featured ? ' · Featured' : ''}
                              {p.bestseller ? ' · Bestseller' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-600">{p.sku}</td>
                      <td className="px-4 py-3 text-zinc-700">{p.categoryName || p.categoryId}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p className="font-bold text-[#0A0A0B]">
                          {formatCurrency(p.salePrice, settings.currencySymbol)}
                        </p>
                        {disc > 0 && (
                          <p className="text-[11px] text-zinc-400 line-through">
                            {formatCurrency(p.price, settings.currencySymbol)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        <span className={p.stock <= 5 ? 'text-red-700 font-bold' : 'text-zinc-800'}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-semibold capitalize ${
                            p.status === 'published' ? 'text-emerald-700' : 'text-zinc-500'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(p)}
                            title={p.status === 'published' ? 'Unpublish' : 'Publish'}
                            className="p-1.5 text-zinc-500 hover:text-[#0A0A0B] rounded hover:bg-zinc-100"
                          >
                            {p.status === 'published' ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p)}
                            title="Duplicate"
                            className="p-1.5 text-zinc-500 hover:text-[#0A0A0B] rounded hover:bg-zinc-100"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            title="Edit"
                            className="p-1.5 text-zinc-500 hover:text-[#0A0A0B] rounded hover:bg-zinc-100"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(p)}
                            title="Delete"
                            className="p-1.5 text-zinc-400 hover:text-red-600 rounded hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Editor Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={isNew ? 'Add New Product' : `Edit Product — ${editing?.sku}`}
        maxWidth="max-w-4xl"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Product Name *</label>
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
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">SKU *</label>
                <input
                  type="text"
                  required
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Category *</label>
                <select
                  value={editing.categoryId}
                  onChange={(e) => {
                    const cat = categories.find((c) => c.id === e.target.value);
                    setEditing({
                      ...editing,
                      categoryId: e.target.value,
                      categoryName: cat?.name || editing.categoryName,
                    });
                  }}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  {categories.length === 0 && <option value="cat_general">General Electronics</option>}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Brand *</label>
                <input
                  type="text"
                  list="brand-suggestions"
                  required
                  value={editing.brand}
                  onChange={(e) => setEditing({ ...editing, brand: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
                <datalist id="brand-suggestions">
                  {brands.map((b) => (
                    <option key={b.id} value={b.name} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">MRP Price (₹) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Sale Price (₹) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editing.salePrice}
                    onChange={(e) => setEditing({ ...editing, salePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Stock Qty *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editing.stock}
                    onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Cloudinary Multi-Image Manager */}
            <ImageUploader
              images={editing.images}
              onChange={(imgs) => setEditing({ ...editing, images: imgs })}
              folder="krona-store/products"
              multiple
            />

            {/* Descriptions */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={editing.shortDescription || ''}
                  onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Description</label>
                <textarea
                  rows={4}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
            </div>

            {/* Highlights & Specifications */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Product Highlights (one per line)
                </label>
                <textarea
                  rows={4}
                  value={(editing.highlights || []).join('\n')}
                  onChange={(e) =>
                    setEditing({ ...editing, highlights: e.target.value.split('\n') })
                  }
                  className="w-full px-3.5 py-2 text-xs border border-zinc-300 rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-700">Specifications</label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        specifications: [...(editing.specifications || []), { label: '', value: '' }],
                      })
                    }
                    className="text-xs font-semibold text-[#0A0A0B] hover:underline"
                  >
                    + Add Spec
                  </button>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {(editing.specifications || []).map((spec: ProductSpec, idx: number) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Label"
                        value={spec.label}
                        onChange={(e) => {
                          const next = [...(editing.specifications || [])];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setEditing({ ...editing, specifications: next });
                        }}
                        className="w-2/5 px-2 py-1.5 text-xs border border-zinc-300 rounded"
                      />
                      <input
                        type="text"
                        placeholder="Value"
                        value={spec.value}
                        onChange={(e) => {
                          const next = [...(editing.specifications || [])];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setEditing({ ...editing, specifications: next });
                        }}
                        className="flex-1 px-2 py-1.5 text-xs border border-zinc-300 rounded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            specifications: (editing.specifications || []).filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1 text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Variants Builder */}
            <div className="space-y-2 border-t border-zinc-200 pt-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-700">Product Variants (Optional)</label>
                <button
                  type="button"
                  onClick={() => {
                    const newVar: ProductVariant = {
                      id: generateId('var'),
                      name: '',
                      optionType: 'Edition',
                      price: editing.price,
                      salePrice: editing.salePrice,
                      sku: `${editing.sku}-V${(editing.variants?.length || 0) + 1}`,
                      stock: 10,
                    };
                    setEditing({ ...editing, variants: [...(editing.variants || []), newVar] });
                  }}
                  className="text-xs font-semibold text-[#0A0A0B] hover:underline"
                >
                  + Add Variant
                </button>
              </div>
              {(editing.variants || []).map((v, idx) => (
                <div key={v.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Variant Name (e.g. Type-C)"
                    value={v.name}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setEditing({ ...editing, variants: next });
                    }}
                    className="col-span-4 px-2.5 py-1.5 text-xs border border-zinc-300 rounded"
                  />
                  <input
                    type="text"
                    placeholder="SKU"
                    value={v.sku}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[idx] = { ...next[idx], sku: e.target.value };
                      setEditing({ ...editing, variants: next });
                    }}
                    className="col-span-3 px-2.5 py-1.5 text-xs border border-zinc-300 rounded font-mono"
                  />
                  <input
                    type="number"
                    placeholder="Sale ₹"
                    value={v.salePrice}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[idx] = { ...next[idx], salePrice: Number(e.target.value) };
                      setEditing({ ...editing, variants: next });
                    }}
                    className="col-span-2 px-2 py-1.5 text-xs border border-zinc-300 rounded tabular-nums"
                  />
                  <input
                    type="number"
                    placeholder="Stock"
                    value={v.stock}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[idx] = { ...next[idx], stock: Number(e.target.value) };
                      setEditing({ ...editing, variants: next });
                    }}
                    className="col-span-2 px-2 py-1.5 text-xs border border-zinc-300 rounded tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        variants: (editing.variants || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="col-span-1 p-1 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Merchandising Visibility & SEO */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-zinc-200 pt-4">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-zinc-700">Visibility &amp; Merchandising</p>
                <div className="flex flex-wrap gap-4 text-xs">
                  {(
                    [
                      ['featured', 'Featured'],
                      ['bestseller', 'Bestseller'],
                      ['trending', 'Trending'],
                      ['newArrival', 'New Arrival'],
                    ] as const
                  ).map(([field, lbl]) => (
                    <label key={field} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing[field])}
                        onChange={(e) => setEditing({ ...editing, [field]: e.target.checked })}
                        className="accent-[#0A0A0B]"
                      />
                      {lbl}
                    </label>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })
                    }
                    className="px-3 py-1.5 text-xs border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Single Tag (e.g. Bestseller)"
                    value={editing.badges?.[0] || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, badges: e.target.value ? [e.target.value] : [] })
                    }
                    className="flex-1 px-3 py-1.5 text-xs border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-700">SEO Metadata</p>
                <input
                  type="text"
                  placeholder="SEO Page Title"
                  value={editing.seoTitle || ''}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-zinc-300 rounded-lg"
                />
                <input
                  type="text"
                  placeholder="SEO Meta Description"
                  value={editing.seoDescription || ''}
                  onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-zinc-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-semibold border border-zinc-300 rounded-lg hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
              >
                {saving ? 'Saving...' : isNew ? 'Create Product' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete product?"
        message={`Permanently delete "${deleting?.name}" from Firebase? Historical order snapshots remain unaffected.`}
        confirmLabel="Delete Product"
        danger
      />
    </div>
  );
}
