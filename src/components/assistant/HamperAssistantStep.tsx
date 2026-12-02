'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Minus, Plus, Search, ExternalLink, AlertTriangle } from 'lucide-react';
import { Category, Product } from '../../types';
import { AssistantConfig, GiftSizeKey } from '../../types/assistant';
import {
  HamperSelectionState,
  getProductEffectivePrice,
} from '../../lib/assistantPricing';
import { getAvailableStock, isProductOutOfStock } from '../../lib/storeTypes';

interface HamperAssistantStepProps {
  config: AssistantConfig;
  products: Product[];
  categories: Category[];
  budgetMax?: number;
  budgetLabel: string;
  state: HamperSelectionState;
  onChange: (next: HamperSelectionState) => void;
}

const HAMPER_SIZES: Array<{ id: GiftSizeKey; label: string }> = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
];

export default function HamperAssistantStep({
  config,
  products,
  categories,
  budgetMax,
  budgetLabel,
  state,
  onChange,
}: HamperAssistantStepProps) {
  const h = config.hamper;
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter && p.realmId !== catFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q)
      );
    });
  }, [products, catFilter, search]);

  const adjustProduct = (prod: Product, nextQty: number) => {
    if (isProductOutOfStock(prod)) return;
    const stock = getAvailableStock(prod);
    const clamped = Math.max(0, Math.min(stock, Math.floor(nextQty)));
    const next =
      clamped === 0
        ? state.catalogSelections.filter((s) => s.productId !== prod.id)
        : state.catalogSelections.some((s) => s.productId === prod.id)
          ? state.catalogSelections.map((s) =>
              s.productId === prod.id ? { ...s, quantity: clamped } : s
            )
          : [...state.catalogSelections, { productId: prod.id, quantity: clamped }];
    onChange({ ...state, catalogSelections: next });
  };

  const toggleOptionalDeco = (id: string) => {
    const exists = state.optionalDecorationIds.includes(id);
    onChange({
      ...state,
      optionalDecorationIds: exists
        ? state.optionalDecorationIds.filter((x) => x !== id)
        : [...state.optionalDecorationIds, id],
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Hamper Type (Only the 3 approved types) */}
      <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
            Step 1 · Select Gift Hamper Type
          </span>
          <h3 className="font-heading text-lg sm:text-xl text-[#1C1917]">
            Choose Your Gift Hamper Style
          </h3>
          <p className="text-xs text-[#78716C]">
            Bouquet sheets are not used for gift hampers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {h.types
            .filter((t) => t.isActive)
            .map((t) => {
              const active = state.hamperTypeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChange({ ...state, hamperTypeId: t.id })}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-[#7A1C3B] text-white border-[#7A1C3B] shadow-xs'
                      : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{t.name}</span>
                    {active && <Check className="w-4 h-4 shrink-0" />}
                  </div>
                  <div className={`text-[11px] font-mono mt-1.5 ${active ? 'text-[#F7D983]' : 'text-[#78716C]'}`}>
                    S: ₹{t.pricesBySize.small} · M: ₹{t.pricesBySize.medium} · L: ₹{t.pricesBySize.large}
                  </div>
                </button>
              );
            })}
        </div>
      </div>

      {/* 2. Hamper Size & Decoration Charge */}
      {state.hamperTypeId && (
        <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
              Step 2 · Hamper Size &amp; Decoration Charge
            </span>
            <h3 className="font-heading text-lg text-[#1C1917]">Select Hamper Size</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {HAMPER_SIZES.map((sz) => {
              const chosenType = h.types.find((t) => t.id === state.hamperTypeId);
              const base = chosenType?.pricesBySize[sz.id] ?? 0;
              const deco = h.decorationChargeBySize[sz.id] ?? 0;
              const active = state.sizeId === sz.id;
              return (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => onChange({ ...state, sizeId: sz.id })}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-[#7A1C3B] text-white border-[#7A1C3B] shadow-xs'
                      : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{sz.label}</span>
                    <span className={`font-mono font-bold text-xs ${active ? 'text-[#F7D983]' : 'text-[#7A1C3B]'}`}>
                      ₹{base + deco}
                    </span>
                  </div>
                  <p className={`text-[11px] mt-1 ${active ? 'text-white/85' : 'text-[#78716C]'}`}>
                    Base ₹{base} + Decoration ₹{deco}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Select Actual Products from Givento.in Categories */}
      {state.hamperTypeId && state.sizeId && (
        <>
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                  Step 3 · Add Live Store Products Inside Your Hamper
                </span>
                <h3 className="font-heading text-lg text-[#1C1917]">
                  Pick Products from Givento.in Categories ({budgetLabel})
                </h3>
              </div>
              <Link
                href={config.categoryLinks.hampers || '/category/gift-hampers'}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A1C3B] hover:underline"
              >
                <span>Open Hampers Category</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            {budgetMax !== undefined && (
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] text-xs text-[#57534E] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#C5A059] shrink-0" />
                <span>
                  Products marked <strong>Within Budget</strong> fit under your remaining ₹{budgetMax.toLocaleString('en-IN')} limit.
                </span>
              </div>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search gifts, jewellery, frames, keychains..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#EFE8E1] text-xs sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCatFilter('all')}
                className={`px-3 py-1 rounded-full text-xs font-semibold border shrink-0 cursor-pointer ${
                  catFilter === 'all'
                    ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                    : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1]'
                }`}
              >
                All Categories
              </button>
              {categories
                .filter((c) => c.isActive !== false)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCatFilter(c.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border shrink-0 cursor-pointer ${
                      catFilter === c.id
                        ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                        : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1]'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
              {filteredProducts.map((prod) => {
                const sel = state.catalogSelections.find((s) => s.productId === prod.id);
                const price = getProductEffectivePrice(prod);
                const stock = getAvailableStock(prod);
                const oos = isProductOutOfStock(prod);
                return (
                  <div
                    key={prod.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      sel ? 'border-[#7A1C3B] bg-[#FDF6F8]' : 'border-[#EFE8E1] bg-[#FAF7F2]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1C1917] truncate">{prod.name}</div>
                      <div className="text-[11px] text-[#78716C]">
                        <span className="font-mono font-bold text-[#7A1C3B]">
                          {price != null ? `₹${price}` : 'Price on request'}
                        </span>{' '}
                        · {oos ? 'Out of stock' : `${stock} in stock`}
                      </div>
                    </div>
                    {sel ? (
                      <div className="inline-flex items-center gap-1.5 bg-white border border-[#7A1C3B]/30 rounded-full px-2 py-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustProduct(prod, sel.quantity - 1)}
                          className="w-5 h-5 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold tabular-nums">{sel.quantity}</span>
                        <button
                          type="button"
                          disabled={sel.quantity >= stock}
                          onClick={() => adjustProduct(prod, sel.quantity + 1)}
                          className="w-5 h-5 flex items-center justify-center cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={oos}
                        onClick={() => adjustProduct(prod, 1)}
                        className="px-2.5 py-1 rounded-full bg-[#7A1C3B] disabled:bg-[#E7E5E4] text-white disabled:text-[#78716C] text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        {oos ? 'OOS' : '+ Add'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Optional Hamper Decorations */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
              Step 4 · Optional Hamper Decorations
            </span>
            <h3 className="font-heading text-lg text-[#1C1917]">
              Add Optional Decorations
            </h3>
            <div className="space-y-2">
              {h.optionalDecorations
                .filter((d) => d.isActive)
                .map((dec) => {
                  const checked = state.optionalDecorationIds.includes(dec.id);
                  return (
                    <label
                      key={dec.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer ${
                        checked ? 'border-[#7A1C3B] bg-[#FDF6F8]' : 'border-[#EFE8E1] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOptionalDeco(dec.id)}
                          className="rounded text-[#7A1C3B]"
                        />
                        <span className="text-xs sm:text-sm font-medium text-[#1C1917]">{dec.name}</span>
                      </div>
                      <span className="font-mono font-bold text-xs text-[#7A1C3B]">+₹{dec.price}</span>
                    </label>
                  );
                })}
            </div>
          </div>

          {/* 5. Optional Wish Card */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                  Step 5 · Optional Wish Card Printing
                </span>
                <h3 className="font-heading text-lg text-[#1C1917]">
                  {config.questions.wishCardPrompt}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {(['yes', 'no'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...state,
                        addWishCard: opt,
                        wishCardTierId:
                          opt === 'yes'
                            ? state.wishCardTierId || h.wishCardTiers.find((t) => t.isActive)?.id || ''
                            : '',
                        wishCardMessage: opt === 'yes' ? state.wishCardMessage : '',
                      })
                    }
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold border capitalize cursor-pointer ${
                      state.addWishCard === opt
                        ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                        : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {state.addWishCard === 'yes' && (
              <div className="space-y-3 pt-2 border-t border-[#EFE8E1]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {h.wishCardTiers
                    .filter((t) => t.isActive)
                    .map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => onChange({ ...state, wishCardTierId: tier.id })}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          state.wishCardTierId === tier.id
                            ? 'bg-[#1C1917] text-white border-[#1C1917]'
                            : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{tier.label}</span>
                          <span className="font-mono text-[#C5A059]">
                            {tier.maxPrice ? `₹${tier.price}–₹${tier.maxPrice}` : `₹${tier.price}`}
                          </span>
                        </div>
                        {tier.description && (
                          <div className="text-[10px] opacity-80 mt-0.5">{tier.description}</div>
                        )}
                      </button>
                    ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    {config.questions.wishCardQuestionPrompt}
                  </label>
                  <p className="text-[11px] text-[#78716C] mb-1.5">
                    Printed on White background in Stylish font. Exact customer text is preserved without rewriting or auto-correcting.
                  </p>
                  <textarea
                    rows={3}
                    value={state.wishCardMessage}
                    onChange={(e) => onChange({ ...state, wishCardMessage: e.target.value })}
                    placeholder="Write your exact message..."
                    className="w-full p-3 rounded-xl border border-[#D5CCC3] bg-white text-xs sm:text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
