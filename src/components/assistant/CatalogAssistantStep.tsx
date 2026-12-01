'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Plus, Minus, Check, AlertTriangle, Search } from 'lucide-react';
import { Product } from '../../types';
import { AssistantConfig, GiftMainCategory } from '../../types/assistant';
import {
  CatalogAssistantState,
  SelectedCatalogProduct,
  filterCatalogByCategoryAndBudget,
  getProductEffectivePrice,
} from '../../lib/assistantPricing';
import { getAvailableStock, isProductOutOfStock } from '../../lib/storeTypes';

interface CatalogAssistantStepProps {
  category: GiftMainCategory;
  config: AssistantConfig;
  products: Product[];
  budgetMin?: number;
  budgetMax?: number;
  budgetLabel: string;
  state: CatalogAssistantState;
  onChange: (next: CatalogAssistantState) => void;
}

const CATEGORY_MATCH_MAP: Record<string, string[]> = {
  Frames: ['frames', 'frame'],
  Jewellery: ['stainless-steel-jewellery', 'jewellery', 'jewelry'],
  'Photo Cards': ['photo', 'crafts', 'polaroid'],
  Others: [],
};

export default function CatalogAssistantStep({
  category,
  config,
  products,
  budgetMin,
  budgetMax,
  budgetLabel,
  state,
  onChange,
}: CatalogAssistantStepProps) {
  const [search, setSearch] = useState('');

  const categoryUrl = useMemo(() => {
    if (category === 'Frames') return config.categoryLinks.frames;
    if (category === 'Jewellery') return config.categoryLinks.jewellery;
    if (category === 'Photo Cards') return config.categoryLinks.photoCards;
    return config.categoryLinks.others;
  }, [category, config.categoryLinks]);

  const { matching, alternatives } = useMemo(() => {
    const keywords = CATEGORY_MATCH_MAP[category] || [];
    return filterCatalogByCategoryAndBudget(products, keywords, budgetMin, budgetMax);
  }, [products, category, budgetMin, budgetMax]);

  const visibleList = useMemo(() => {
    const base = matching.length > 0 ? matching : alternatives;
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q) ||
        (p.shortDescription || '').toLowerCase().includes(q)
    );
  }, [matching, alternatives, search]);

  const getQty = (productId: string) =>
    state.selectedProducts.find((s) => s.productId === productId)?.quantity || 0;

  const setProductQty = (prod: Product, nextQty: number) => {
    if (isProductOutOfStock(prod)) return;
    const maxStock = getAvailableStock(prod);
    const clamped = Math.max(0, Math.min(maxStock, Math.floor(nextQty)));
    const nextSelections: SelectedCatalogProduct[] =
      clamped === 0
        ? state.selectedProducts.filter((s) => s.productId !== prod.id)
        : state.selectedProducts.some((s) => s.productId === prod.id)
          ? state.selectedProducts.map((s) =>
              s.productId === prod.id ? { ...s, quantity: clamped } : s
            )
          : [...state.selectedProducts, { productId: prod.id, quantity: clamped }];

    onChange({ ...state, selectedProducts: nextSelections });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#EFE8E1] rounded-2xl p-4 shadow-2xs">
        <div>
          <h3 className="font-heading text-lg text-[#1C1917]">
            Live {category} Catalogue ({budgetLabel})
          </h3>
          <p className="text-xs text-[#78716C]">
            Select actual Givento.in products with live store pricing and stock availability.
          </p>
        </div>

        <Link
          href={categoryUrl || '/category/all'}
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#7A1C3B]/30 bg-[#FAF7F2] hover:bg-[#F6E9EE] text-[#7A1C3B] text-xs font-semibold shrink-0 transition"
        >
          <span>Browse Full {category} Category</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {matching.length === 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>No exact {category} items match your {budgetLabel} budget right now.</strong>
            <p className="mt-0.5 text-amber-800">
              Here are the nearest available alternatives from our live catalogue sorted closest to your budget:
            </p>
          </div>
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${category} products...`}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#EFE8E1] text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:border-[#7A1C3B]"
        />
      </div>

      {visibleList.length === 0 ? (
        <div className="p-6 bg-white border border-[#EFE8E1] rounded-2xl text-center text-xs text-[#78716C]">
          No products found matching your filter. Try clearing the search or opening the full category page above.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleList.map((prod) => {
            const qty = getQty(prod.id);
            const price = getProductEffectivePrice(prod);
            const stock = getAvailableStock(prod);
            const oos = isProductOutOfStock(prod);

            return (
              <div
                key={prod.id}
                className={`p-3.5 rounded-2xl border transition flex items-start gap-3 ${
                  qty > 0
                    ? 'bg-[#FDF6F8] border-[#7A1C3B]'
                    : 'bg-white border-[#EFE8E1] hover:border-[#D5CCC3]'
                }`}
              >
                {prod.images?.[0] && (
                  <img
                    src={prod.images[0]}
                    alt={prod.name}
                    className="w-16 h-16 rounded-xl object-cover bg-[#FAF7F2] border border-[#EFE8E1] shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/product/${prod.slug}`}
                      target="_blank"
                      className="font-semibold text-sm text-[#1C1917] hover:text-[#7A1C3B] truncate"
                    >
                      {prod.name}
                    </Link>
                    <span className="font-mono font-bold text-sm text-[#7A1C3B] shrink-0">
                      {price != null ? `₹${price.toLocaleString('en-IN')}` : 'Price on request'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#78716C] mt-0.5 flex items-center gap-2">
                    <span>{prod.categoryName || category}</span>
                    <span>•</span>
                    <span className={oos ? 'text-rose-600 font-semibold' : 'text-emerald-700'}>
                      {oos ? 'Out of Stock' : `${stock} in stock`}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    {qty > 0 ? (
                      <div className="inline-flex items-center gap-2 bg-white border border-[#7A1C3B]/30 rounded-full px-2 py-1">
                        <button
                          type="button"
                          onClick={() => setProductQty(prod, qty - 1)}
                          className="w-6 h-6 rounded-full hover:bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] cursor-pointer"
                          aria-label={`Decrease ${prod.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold tabular-nums w-5 text-center">{qty}</span>
                        <button
                          type="button"
                          disabled={qty >= stock}
                          onClick={() => setProductQty(prod, qty + 1)}
                          className="w-6 h-6 rounded-full hover:bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] disabled:opacity-40 cursor-pointer"
                          aria-label={`Increase ${prod.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={oos}
                        onClick={() => setProductQty(prod, 1)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] disabled:bg-[#E7E5E4] disabled:text-[#78716C] text-white text-xs font-semibold cursor-pointer transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{oos ? 'Unavailable' : 'Select Product'}</span>
                      </button>
                    )}

                    {qty > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A1C3B]">
                        <Check className="w-3.5 h-3.5" />
                        Selected
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Optional Gift Extras */}
      <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 space-y-3">
        <h4 className="font-semibold text-sm text-[#1C1917]">Optional Add-Ons</h4>

        <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#EFE8E1] hover:bg-[#FAF7F2] cursor-pointer">
          <div className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={state.addGiftWrap}
              onChange={(e) => onChange({ ...state, addGiftWrap: e.target.checked })}
              className="rounded text-[#7A1C3B]"
            />
            <span className="text-xs sm:text-sm font-medium text-[#1C1917]">
              Boutique Gift Wrapping
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-[#7A1C3B]">
            +₹{config.genericGiftWrapPrice}
          </span>
        </label>

        <div className="p-3 rounded-xl border border-[#EFE8E1] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-medium text-[#1C1917]">
              {config.questions.wishCardPrompt}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...state, addWishCard: true })}
                className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                  state.addWishCard
                    ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                    : 'bg-white text-[#1C1917] border-[#D5CCC3]'
                }`}
              >
                Yes (+₹{config.genericWishCardPrice})
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...state, addWishCard: false, wishCardMessage: '' })}
                className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                  !state.addWishCard
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-white text-[#1C1917] border-[#D5CCC3]'
                }`}
              >
                No
              </button>
            </div>
          </div>

          {state.addWishCard && (
            <div className="space-y-1.5 pt-1">
              <label className="block text-xs font-semibold text-[#1C1917]">
                {config.questions.wishCardQuestionPrompt}
              </label>
              <p className="text-[11px] text-[#78716C]">
                Printed on White background in Stylish font. Your exact spelling and text are preserved without modification.
              </p>
              <textarea
                rows={3}
                value={state.wishCardMessage}
                onChange={(e) => onChange({ ...state, wishCardMessage: e.target.value })}
                placeholder="Type your exact wish card message here..."
                className="w-full p-2.5 rounded-xl border border-[#D5CCC3] bg-white text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:border-[#7A1C3B]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
