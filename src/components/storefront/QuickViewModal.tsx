import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { ProductVariant } from '../../types';
import { formatCurrency, getDiscountPercent } from '../../utils/format';
import { Modal, SafeImage } from '../ui/CommonUI';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, setCartDrawerOpen, settings } = useStore();
  const navigate = useNavigate();

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedVariant(quickViewProduct.variants?.[0]);
      setQuantity(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const activePrice = selectedVariant ? selectedVariant.price : quickViewProduct.price;
  const activeSalePrice = selectedVariant ? selectedVariant.salePrice : quickViewProduct.salePrice;
  const activeStock = selectedVariant ? selectedVariant.stock : quickViewProduct.stock;
  const discount = getDiscountPercent(activePrice, activeSalePrice);

  return (
    <Modal open={Boolean(quickViewProduct)} onClose={() => setQuickViewProduct(null)} maxWidth="max-w-3xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="aspect-square rounded-xl bg-[#F6F6F4] overflow-hidden border border-zinc-200/70">
          <SafeImage
            src={quickViewProduct.images[0]}
            alt={quickViewProduct.name}
            optimizeWidth={700}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span>{quickViewProduct.brand}</span>
            <span>·</span>
            <span className="font-mono">{selectedVariant?.sku || quickViewProduct.sku}</span>
            {quickViewProduct.rating && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-zinc-700 font-medium">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  {quickViewProduct.rating.toFixed(1)}
                </span>
              </>
            )}
          </div>

          <h2 className="text-xl font-bold text-[#0A0A0B] leading-snug">
            {quickViewProduct.name}
          </h2>

          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl font-bold text-[#0A0A0B] tabular-nums">
              {formatCurrency(activeSalePrice, settings.currencySymbol)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-sm text-zinc-400 line-through tabular-nums">
                  {formatCurrency(activePrice, settings.currencySymbol)}
                </span>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-zinc-600 leading-relaxed">
            {quickViewProduct.shortDescription || quickViewProduct.description}
          </p>

          {quickViewProduct.variants && quickViewProduct.variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-700">
                {quickViewProduct.variants[0].optionType || 'Option'}
              </p>
              <div className="flex flex-wrap gap-2">
                {quickViewProduct.variants.map((v) => {
                  const active = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#0A0A0B] text-white border-[#0A0A0B]'
                          : 'bg-white text-zinc-700 border-zinc-300 hover:border-[#0A0A0B]'
                      }`}
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {quickViewProduct.highlights && quickViewProduct.highlights.length > 0 && (
            <ul className="space-y-1.5 text-xs text-zinc-600 pt-1">
              {quickViewProduct.highlights.slice(0, 3).map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={activeStock <= 0}
              onClick={() => {
                addToCart(quickViewProduct, quantity, selectedVariant);
                setQuickViewProduct(null);
                setCartDrawerOpen(true);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold bg-[#0A0A0B] text-white rounded-lg hover:bg-zinc-800 transition-colors disabled:bg-zinc-200 disabled:text-zinc-500"
            >
              <ShoppingBag className="w-4 h-4" />
              {activeStock <= 0 ? 'Out of Stock' : 'Add to Bag'}
            </button>
            <button
              type="button"
              disabled={activeStock <= 0}
              onClick={() => {
                addToCart(quickViewProduct, quantity, selectedVariant);
                setQuickViewProduct(null);
                navigate('/checkout');
              }}
              className="px-4 py-3 text-sm font-semibold border border-zinc-300 text-[#0A0A0B] rounded-lg hover:bg-zinc-50 transition-colors disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>

          <Link
            to={`/product/${quickViewProduct.slug}`}
            onClick={() => setQuickViewProduct(null)}
            className="block text-center text-xs font-medium text-zinc-600 hover:text-[#0A0A0B] underline underline-offset-4 pt-1"
          >
            View full specifications &amp; PIN code delivery check
          </Link>
        </div>
      </div>
    </Modal>
  );
}
