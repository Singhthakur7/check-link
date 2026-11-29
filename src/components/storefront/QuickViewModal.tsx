import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ShoppingBag, Star, Truck } from 'lucide-react';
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

  const activePrice = selectedVariant
    ? selectedVariant.price
    : quickViewProduct.regularPrice ?? quickViewProduct.price;
  const activeSalePrice = selectedVariant
    ? selectedVariant.salePrice
    : quickViewProduct.sellingPrice ?? quickViewProduct.salePrice;
  const activeStock = selectedVariant ? selectedVariant.stock : quickViewProduct.stock;
  const discount = getDiscountPercent(activePrice, activeSalePrice);

  return (
    <Modal open={Boolean(quickViewProduct)} onClose={() => setQuickViewProduct(null)} maxWidth="max-w-3xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="aspect-square rounded-xl bg-[#F8FAFC] overflow-hidden border border-[#E5E7EB]">
          <SafeImage
            src={quickViewProduct.images[0]}
            alt={quickViewProduct.name}
            optimizeWidth={700}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center flex-wrap gap-2 text-xs text-[#64748B]">
            <span className="font-semibold text-[#0F766E]">{quickViewProduct.brand}</span>
            <span>·</span>
            <span className="font-mono">{selectedVariant?.sku || quickViewProduct.sku}</span>
            {quickViewProduct.rating && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 bg-[#D1FAE5] text-[#115E59] font-semibold px-1.5 py-0.5 rounded">
                  {quickViewProduct.rating.toFixed(1)}
                  <Star className="w-3 h-3 fill-[#0F766E] text-[#0F766E]" />
                </span>
              </>
            )}
          </div>

          <h2 className="text-xl font-bold text-[#1F2937] leading-snug">
            {quickViewProduct.name}
          </h2>

          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="text-2xl font-bold text-[#1F2937] tabular-nums">
              {formatCurrency(activeSalePrice, settings.currencySymbol)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-sm text-[#64748B] line-through tabular-nums">
                  {formatCurrency(activePrice, settings.currencySymbol)}
                </span>
                <span className="text-xs font-bold text-[#E85D4F] tabular-nums">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>

          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#115E59] bg-[#FFFDF7] border border-[#E5E7EB] px-2.5 py-1.5 rounded-lg">
            <Truck className="w-3.5 h-3.5 text-[#0F766E]" />
            {activeSalePrice >= settings.freeShippingThreshold
              ? 'Free Delivery & Cash on Delivery Available'
              : 'Fast Pan-India Delivery & Easy Returns'}
          </p>

          <p className="text-sm text-[#64748B] leading-relaxed">
            {quickViewProduct.shortDescription || quickViewProduct.description}
          </p>

          {quickViewProduct.variants && quickViewProduct.variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1F2937]">
                {quickViewProduct.variants[0].optionType || 'Select Option'}
              </p>
              <div className="flex flex-wrap gap-2">
                {quickViewProduct.variants.map((v) => {
                  const active = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-white text-[#1F2937] border-[#E5E7EB] hover:border-[#0F766E]'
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
            <ul className="space-y-1.5 text-xs text-[#64748B] pt-1">
              {quickViewProduct.highlights.slice(0, 3).map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" />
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
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold bg-[#0F766E] text-white rounded-lg hover:bg-[#115E59] transition-colors disabled:bg-[#E5E7EB] disabled:text-[#64748B]"
            >
              <ShoppingBag className="w-4 h-4" />
              {activeStock <= 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button
              type="button"
              disabled={activeStock <= 0}
              onClick={() => {
                addToCart(quickViewProduct, quantity, selectedVariant);
                setQuickViewProduct(null);
                navigate('/checkout');
              }}
              className="px-4 py-3 text-sm font-semibold border border-[#0F766E] text-[#0F766E] bg-[#FFFDF7] rounded-lg hover:bg-[#D1FAE5]/40 transition-colors disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>

          <Link
            to={`/product/${quickViewProduct.slug}`}
            onClick={() => setQuickViewProduct(null)}
            className="block text-center text-xs font-semibold text-[#0F766E] hover:text-[#115E59] underline underline-offset-4 pt-1"
          >
            View full details, size options &amp; PIN code delivery check
          </Link>
        </div>
      </div>
    </Modal>
  );
}
