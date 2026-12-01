'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Minus, Plus, Check, AlertCircle, Sparkles } from 'lucide-react';
import { Category, Product } from '../../types';
import { AssistantConfig, BouquetCategoryType } from '../../types/assistant';
import {
  BouquetSelectionState,
  getProductEffectivePrice,
} from '../../lib/assistantPricing';
import { getAvailableStock, isProductOutOfStock } from '../../lib/storeTypes';
import AssistantPhotoUpload from './AssistantPhotoUpload';

const BOUQUET_TYPES: BouquetCategoryType[] = [
  'Chocolate Bouquet',
  'Artificial Flower Bouquet',
  'Pipe Cleaner Bouquet',
  'Photo Card Bouquet',
  'Jewellery Bouquet',
  'Mixed Bouquet',
];

interface BouquetAssistantStepProps {
  config: AssistantConfig;
  products: Product[];
  categories: Category[];
  budgetMax?: number;
  budgetLabel: string;
  state: BouquetSelectionState;
  onChange: (next: BouquetSelectionState) => void;
}

export default function BouquetAssistantStep({
  config,
  products,
  categories,
  budgetMax,
  budgetLabel,
  state,
  onChange,
}: BouquetAssistantStepProps) {
  const b = config.bouquet;
  const [mixedCatFilter, setMixedCatFilter] = useState<string>('all');
  const [miniCustomQty, setMiniCustomQty] = useState<string>(
    state.miniFlowerQty > 0 ? String(state.miniFlowerQty) : ''
  );

  const jewelleryProducts = useMemo(() => {
    return products.filter((p) => {
      const cat = `${p.categoryId || ''} ${p.realmId || ''} ${p.categoryName || ''}`.toLowerCase();
      return cat.includes('jewel') || cat.includes('stainless');
    });
  }, [products]);

  const mixedProducts = useMemo(() => {
    return products.filter((p) => {
      if (mixedCatFilter === 'all') return true;
      return p.categoryId === mixedCatFilter || p.realmId === mixedCatFilter;
    });
  }, [products, mixedCatFilter]);

  const selectBouquetType = (type: BouquetCategoryType) => {
    onChange({
      ...state,
      bouquetType: type,
      chocolates: type === 'Chocolate Bouquet' ? state.chocolates : [],
      artificialFlowerQty: type === 'Artificial Flower Bouquet' ? state.artificialFlowerQty : null,
      pipeCleanerId: type === 'Pipe Cleaner Bouquet' ? state.pipeCleanerId : null,
      photoCardSizeId: type === 'Photo Card Bouquet' ? state.photoCardSizeId : null,
      photoCardQty: type === 'Photo Card Bouquet' ? state.photoCardQty : 0,
      catalogSelections:
        type === 'Jewellery Bouquet' || type === 'Mixed Bouquet' ? state.catalogSelections : [],
    });
  };

  const toggleChocolateQty = (chocId: string, qty: number) => {
    const existing = state.chocolates.find((c) => c.id === chocId);
    if (existing && existing.quantity === qty) {
      onChange({
        ...state,
        chocolates: state.chocolates.filter((c) => c.id !== chocId),
      });
    } else if (existing) {
      onChange({
        ...state,
        chocolates: state.chocolates.map((c) => (c.id === chocId ? { ...c, quantity: qty } : c)),
      });
    } else {
      onChange({
        ...state,
        chocolates: [...state.chocolates, { id: chocId, quantity: qty }],
      });
    }
  };

  const adjustCatalogSelection = (prod: Product, nextQty: number) => {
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

  const activePipeCleaner = b.pipeCleanerTypes.find(
    (t) => t.id === state.pipeCleanerId && t.isActive
  );
  const activePhotoCardSize = b.photoCardSizes.find(
    (s) => s.id === state.photoCardSizeId && s.isActive
  );

  const hasCoreSelection = Boolean(
    (state.bouquetType === 'Chocolate Bouquet' && state.chocolates.length > 0) ||
      (state.bouquetType === 'Artificial Flower Bouquet' && state.artificialFlowerQty !== null) ||
      (state.bouquetType === 'Pipe Cleaner Bouquet' && state.pipeCleanerId && state.pipeCleanerQty > 0) ||
      (state.bouquetType === 'Photo Card Bouquet' && state.photoCardSizeId && state.photoCardQty > 0) ||
      ((state.bouquetType === 'Jewellery Bouquet' || state.bouquetType === 'Mixed Bouquet') &&
        state.catalogSelections.length > 0)
  );

  return (
    <div className="space-y-6">
      {/* 1. Bouquet Category Selection */}
      <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
            Step 1 · Bouquet Type
          </span>
          <h3 className="font-heading text-lg sm:text-xl text-[#1C1917]">
            Which type of bouquet would you like?
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {BOUQUET_TYPES.map((type) => {
            const active = state.bouquetType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => selectBouquetType(type)}
                className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#7A1C3B] text-white border-[#7A1C3B] shadow-xs'
                    : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]/40'
                }`}
              >
                <span>{type}</span>
                {active && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Conditional Bouquet Product Module */}
      {state.bouquetType === 'Chocolate Bouquet' && (
        <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
              Step 2 · Chocolate Selection
            </span>
            <h3 className="font-heading text-lg text-[#1C1917]">
              Choose Chocolates &amp; Available Quantities
            </h3>
            <p className="text-xs text-[#78716C]">
              Select one or more chocolates below. Only valid studio quantities are enabled.
            </p>
          </div>

          <div className="space-y-3">
            {b.chocolates
              .filter((c) => c.isActive)
              .map((choc) => {
                const chosen = state.chocolates.find((s) => s.id === choc.id);
                return (
                  <div
                    key={choc.id}
                    className={`p-3.5 rounded-xl border transition ${
                      chosen ? 'border-[#7A1C3B] bg-[#FDF6F8]' : 'border-[#EFE8E1] bg-[#FAF7F2]/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div>
                        <span className="font-semibold text-sm text-[#1C1917]">{choc.name}</span>
                        <span className="ml-2 text-xs font-mono font-bold text-[#7A1C3B]">
                          ₹{choc.unitPrice} / piece
                        </span>
                      </div>
                      {chosen && (
                        <span className="text-xs font-bold text-[#7A1C3B] font-mono">
                          {chosen.quantity} pcs = ₹{(choc.unitPrice * chosen.quantity).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {choc.quantities.map((qty) => {
                        const selected = chosen?.quantity === qty;
                        const subTotal = choc.unitPrice * qty;
                        const over = budgetMax !== undefined && subTotal > budgetMax;
                        return (
                          <button
                            key={qty}
                            type="button"
                            onClick={() => toggleChocolateQty(choc.id, qty)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                              selected
                                ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                                : 'bg-white text-[#1C1917] border-[#D5CCC3] hover:border-[#7A1C3B]'
                            }`}
                          >
                            {qty} pcs (₹{subTotal}){over && !selected ? ' · Above budget' : ''}
                          </button>
                        );
                      })}
                      {chosen && (
                        <button
                          type="button"
                          onClick={() => toggleChocolateQty(choc.id, chosen.quantity)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {state.bouquetType === 'Artificial Flower Bouquet' && (
        <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
              Step 2 · Artificial Flower Selection
            </span>
            <h3 className="font-heading text-lg text-[#1C1917]">
              Select Artificial Flower Quantity (₹{b.artificialFlowerUnitPrice} per flower)
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {b.artificialFlowerQuantities.map((qty) => {
              const active = state.artificialFlowerQty === qty;
              const price = qty * b.artificialFlowerUnitPrice;
              return (
                <button
                  key={qty}
                  type="button"
                  onClick={() => onChange({ ...state, artificialFlowerQty: qty })}
                  className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                    active
                      ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                      : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                  }`}
                >
                  <div className="font-semibold text-sm">{qty} flowers</div>
                  <div className={`text-xs font-mono font-bold mt-0.5 ${active ? 'text-[#F7D983]' : 'text-[#7A1C3B]'}`}>
                    ₹{price}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {state.bouquetType === 'Pipe Cleaner Bouquet' && (
        <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
              Step 2 · Pipe Cleaner Bouquet
            </span>
            <h3 className="font-heading text-lg text-[#1C1917]">
              Select Pipe Cleaner Style &amp; Options
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {b.pipeCleanerTypes
              .filter((t) => t.isActive)
              .map((pc) => {
                const active = state.pipeCleanerId === pc.id;
                return (
                  <button
                    key={pc.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...state,
                        pipeCleanerId: pc.id,
                        pipeCleanerColor: pc.colors[0] || '',
                        pipeCleanerQty: Math.max(1, state.pipeCleanerQty || 1),
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                        : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{pc.name}</span>
                      <span className={`font-mono font-bold text-xs ${active ? 'text-[#F7D983]' : 'text-[#7A1C3B]'}`}>
                        ₹{pc.unitPrice} / flower
                      </span>
                    </div>
                    <p className={`text-xs mt-1 ${active ? 'text-white/85' : 'text-[#78716C]'}`}>
                      {pc.includedNote}
                    </p>
                  </button>
                );
              })}
          </div>

          {activePipeCleaner && (
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] space-y-3">
              {activePipeCleaner.colors.length > 1 && (
                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                    Available Colours:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {activePipeCleaner.colors.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => onChange({ ...state, pipeCleanerColor: col })}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                          state.pipeCleanerColor === col
                            ? 'bg-[#1C1917] text-white border-[#1C1917]'
                            : 'bg-white text-[#1C1917] border-[#D5CCC3]'
                        }`}
                      >
                        {col}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#1C1917]">Quantity of flowers:</span>
                  <div className="text-[11px] text-[#78716C]">
                    Subtotal: ₹{(activePipeCleaner.unitPrice * (state.pipeCleanerQty || 1)).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 bg-white border border-[#D5CCC3] rounded-full px-2 py-1">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...state, pipeCleanerQty: Math.max(1, (state.pipeCleanerQty || 1) - 1) })
                    }
                    className="w-7 h-7 rounded-full hover:bg-[#FAF7F2] flex items-center justify-center cursor-pointer"
                    aria-label="Decrease flowers"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold tabular-nums w-6 text-center">
                    {state.pipeCleanerQty || 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...state, pipeCleanerQty: (state.pipeCleanerQty || 1) + 1 })
                    }
                    className="w-7 h-7 rounded-full hover:bg-[#FAF7F2] flex items-center justify-center cursor-pointer"
                    aria-label="Increase flowers"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#EFE8E1] cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={state.pipeCleanerExtraDeco}
                    onChange={(e) =>
                      onChange({ ...state, pipeCleanerExtraDeco: e.target.checked })
                    }
                    className="rounded text-[#7A1C3B]"
                  />
                  <span className="text-xs font-medium text-[#1C1917]">
                    {activePipeCleaner.optionalDecorationLabel}
                  </span>
                </div>
                <span className="font-mono font-bold text-xs text-[#7A1C3B]">
                  +₹{activePipeCleaner.optionalDecorationPrice}
                </span>
              </label>
            </div>
          )}
        </div>
      )}

      {state.bouquetType === 'Photo Card Bouquet' && (
        <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
              Step 2 · Photo Card Size &amp; Quantity
            </span>
            <h3 className="font-heading text-lg text-[#1C1917]">
              Select Preferred Photo Card Size
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {b.photoCardSizes
              .filter((s) => s.isActive)
              .map((sz) => {
                const active = state.photoCardSizeId === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...state,
                        photoCardSizeId: sz.id,
                        photoCardQty: sz.presetQuantities[0] || sz.stepQuantity,
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                        : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{sz.label}</span>
                      <span className={`font-mono font-bold text-xs ${active ? 'text-[#F7D983]' : 'text-[#7A1C3B]'}`}>
                        ₹{sz.unitPrice} / card
                      </span>
                    </div>
                    <p className={`text-xs mt-1 ${active ? 'text-white/85' : 'text-[#78716C]'}`}>
                      Increases in multiples of {sz.stepQuantity} ({sz.presetQuantities.map((q) => `${q} = ₹${q * sz.unitPrice}`).join(', ')})
                    </p>
                  </button>
                );
              })}
          </div>

          {activePhotoCardSize && (
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#1C1917]">
                    Quantity (multiples of {activePhotoCardSize.stepQuantity}):
                  </span>
                  <div className="text-[11px] text-[#78716C]">
                    Total: ₹{(state.photoCardQty * activePhotoCardSize.unitPrice).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {activePhotoCardSize.presetQuantities.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChange({ ...state, photoCardQty: q })}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                        state.photoCardQty === q
                          ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                          : 'bg-white text-[#1C1917] border-[#D5CCC3]'
                      }`}
                    >
                      {q} pcs (₹{q * activePhotoCardSize.unitPrice})
                    </button>
                  ))}
                  <div className="inline-flex items-center gap-1.5 bg-white border border-[#D5CCC3] rounded-full px-2 py-1">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...state,
                          photoCardQty: Math.max(
                            activePhotoCardSize.stepQuantity,
                            state.photoCardQty - activePhotoCardSize.stepQuantity
                          ),
                        })
                      }
                      className="w-6 h-6 rounded-full hover:bg-[#FAF7F2] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-bold tabular-nums px-1">{state.photoCardQty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...state,
                          photoCardQty: state.photoCardQty + activePhotoCardSize.stepQuantity,
                        })
                      }
                      className="w-6 h-6 rounded-full hover:bg-[#FAF7F2] flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <AssistantPhotoUpload
                label="Upload Customer Photos (Optional)"
                helperText="Upload actual photos to print on your photo cards."
                urls={state.photoCardUploads}
                maxFiles={6}
                onChange={(urls) => onChange({ ...state, photoCardUploads: urls })}
              />
            </div>
          )}
        </div>
      )}

      {state.bouquetType === 'Jewellery Bouquet' && (
        <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                Step 2 · Jewellery Catalogue
              </span>
              <h3 className="font-heading text-lg text-[#1C1917]">
                Select Actual Givento.in Jewellery Pieces
              </h3>
            </div>
            <Link
              href={config.categoryLinks.jewellery || '/category/stainless-steel-jewellery'}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#7A1C3B]/30 bg-[#FAF7F2] text-xs font-semibold text-[#7A1C3B] hover:bg-[#F6E9EE]"
            >
              <span>Browse Jewellery Category</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
            {jewelleryProducts.map((prod) => {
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
                      · {oos ? 'Out of stock' : `${stock} left`}
                    </div>
                  </div>
                  {sel ? (
                    <div className="inline-flex items-center gap-1.5 bg-white border border-[#7A1C3B]/30 rounded-full px-2 py-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustCatalogSelection(prod, sel.quantity - 1)}
                        className="w-5 h-5 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold tabular-nums">{sel.quantity}</span>
                      <button
                        type="button"
                        disabled={sel.quantity >= stock}
                        onClick={() => adjustCatalogSelection(prod, sel.quantity + 1)}
                        className="w-5 h-5 flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={oos}
                      onClick={() => adjustCatalogSelection(prod, 1)}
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
      )}

      {state.bouquetType === 'Mixed Bouquet' && (
        <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
              Step 2 · Mixed Bouquet Catalogue
            </span>
            <h3 className="font-heading text-lg text-[#1C1917]">
              Combine Multiple Actual Givento.in Products
            </h3>
          </div>

          {/* Admin-configured Category Quick Links */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: 'Bouquets', href: config.categoryLinks.bouquets },
              { label: 'Jewellery', href: config.categoryLinks.jewellery },
              { label: 'Frames', href: config.categoryLinks.frames },
              { label: 'Photo Cards', href: config.categoryLinks.photoCards },
              { label: 'Hampers', href: config.categoryLinks.hampers },
              { label: 'Resin Art', href: config.categoryLinks.resinArt },
            ]
              .filter((l) => Boolean(l.href))
              .map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#EFE8E1] hover:border-[#7A1C3B] text-[11px] font-semibold text-[#7A1C3B]"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setMixedCatFilter('all')}
              className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 cursor-pointer border ${
                mixedCatFilter === 'all'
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
                  onClick={() => setMixedCatFilter(c.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 cursor-pointer border ${
                    mixedCatFilter === c.id
                      ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                      : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
            {mixedProducts.map((prod) => {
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
                      · {oos ? 'Out of stock' : `${stock} left`}
                    </div>
                  </div>
                  {sel ? (
                    <div className="inline-flex items-center gap-1.5 bg-white border border-[#7A1C3B]/30 rounded-full px-2 py-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustCatalogSelection(prod, sel.quantity - 1)}
                        className="w-5 h-5 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold tabular-nums">{sel.quantity}</span>
                      <button
                        type="button"
                        disabled={sel.quantity >= stock}
                        onClick={() => adjustCatalogSelection(prod, sel.quantity + 1)}
                        className="w-5 h-5 flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={oos}
                      onClick={() => adjustCatalogSelection(prod, 1)}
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
      )}

      {/* 3. Common Bouquet Customization */}
      {state.bouquetType && hasCoreSelection && (
        <div className="space-y-5">
          {/* A. Bouquet Sheet Colours & Quantity */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                  Step 3A · Bouquet Sheet
                </span>
                <h3 className="font-heading text-lg text-[#1C1917]">
                  Bouquet Sheet Colour &amp; Quantity
                </h3>
              </div>
              <span className="text-xs font-mono font-semibold text-[#7A1C3B]">
                1 sheet = ₹{b.sheetUnitPrice} · 2 sheets = ₹{b.sheetUnitPrice * 2}
              </span>
            </div>
            <p className="text-xs text-[#78716C]">
              Guidance: Small bouquet normally uses 1 sheet; Large bouquet normally uses 2 sheets.
            </p>

            <div className="flex flex-wrap gap-2">
              {b.sheetColors.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...state,
                      sheetColor: col,
                      sheetQuantity: state.sheetQuantity || 1,
                    })
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition ${
                    state.sheetColor === col
                      ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                      : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {[1, 2].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...state,
                      sheetQuantity: qty as 1 | 2,
                      sheetColor: state.sheetColor || b.sheetColors[0] || 'Black',
                    })
                  }
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    state.sheetQuantity === qty
                      ? 'bg-[#1C1917] text-white border-[#1C1917]'
                      : 'bg-white text-[#1C1917] border-[#D5CCC3]'
                  }`}
                >
                  {qty} {qty === 1 ? 'Sheet' : 'Sheets'} (₹{qty * b.sheetUnitPrice})
                </button>
              ))}
            </div>
          </div>

          {/* B. Ribbon Options */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
              Step 3B · Ribbon Selection (Optional)
            </span>
            <h3 className="font-heading text-lg text-[#1C1917]">Choose a Ribbon</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {b.ribbons
                .filter((r) => r.isActive)
                .map((rib) => {
                  const active = state.ribbonId === rib.id;
                  return (
                    <button
                      key={rib.id}
                      type="button"
                      onClick={() =>
                        onChange({ ...state, ribbonId: active ? 'none' : rib.id })
                      }
                      className={`p-3 rounded-xl border text-left flex items-center justify-between text-xs sm:text-sm font-semibold cursor-pointer transition ${
                        active
                          ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                          : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                      }`}
                    >
                      <span>{rib.name}</span>
                      <span className={`font-mono font-bold ${active ? 'text-[#F7D983]' : 'text-[#7A1C3B]'}`}>
                        ₹{rib.price}
                      </span>
                    </button>
                  );
                })}
              <button
                type="button"
                onClick={() => onChange({ ...state, ribbonId: 'none' })}
                className={`p-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  state.ribbonId === 'none'
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-white text-[#78716C] border-[#EFE8E1]'
                }`}
              >
                Skip Ribbon
              </button>
            </div>
          </div>

          {/* C & D. Decorations */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-5 shadow-2xs">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                Step 3C · Artificial Flower Decorations (Optional · ₹{b.artificialDecoUnitPrice}/flower)
              </span>
              <div className="flex flex-wrap gap-2 mt-2">
                {b.artificialDecoColors.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...state,
                        artDecoColor: col,
                        artDecoQty: state.artDecoQty || b.artificialDecoQuantities[0] || 3,
                      })
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                      state.artDecoColor === col
                        ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                        : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1]'
                    }`}
                  >
                    {col}
                  </button>
                ))}
                {state.artDecoQty > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...state, artDecoQty: 0, artDecoColor: '' })}
                    className="px-3 py-1.5 rounded-full text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    None / Skip
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {b.artificialDecoQuantities.map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...state,
                        artDecoQty: state.artDecoQty === qty ? 0 : qty,
                        artDecoColor: state.artDecoColor || b.artificialDecoColors[0] || 'Red',
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      state.artDecoQty === qty
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-white text-[#1C1917] border-[#D5CCC3]'
                    }`}
                  >
                    {qty} pieces (₹{qty * b.artificialDecoUnitPrice})
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFE8E1]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                Step 3D · Mini Flower Decorations (Optional · ₹{b.miniFlowerUnitPrice}/piece)
              </span>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {b.miniFlowerPresetQuantities.map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => {
                      const next = state.miniFlowerQty === qty ? 0 : qty;
                      setMiniCustomQty(next > 0 ? String(next) : '');
                      onChange({ ...state, miniFlowerQty: next });
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      state.miniFlowerQty === qty
                        ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                        : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1]'
                    }`}
                  >
                    {qty} pcs (₹{qty * b.miniFlowerUnitPrice})
                  </button>
                ))}
                <div className="inline-flex items-center gap-1.5">
                  <span className="text-xs text-[#78716C]">Custom qty:</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="e.g. 8"
                    value={miniCustomQty}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setMiniCustomQty(raw);
                      const parsed = Math.max(0, Math.floor(Number(raw) || 0));
                      onChange({ ...state, miniFlowerQty: parsed });
                    }}
                    className="w-20 px-2.5 py-1.5 rounded-xl border border-[#D5CCC3] text-xs font-mono text-[#1C1917]"
                  />
                </div>
                {state.miniFlowerQty > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMiniCustomQty('');
                      onChange({ ...state, miniFlowerQty: 0 });
                    }}
                    className="px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* E. Wish Card */}
          {b.wishCardEnabled && (
            <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                    Step 3E · Wish Card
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
                              ? state.wishCardTierId || b.wishCardTiers.find((t) => t.isActive)?.id || ''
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
                  {b.wishCardUseTiers && (
                    <div className="flex flex-wrap gap-2">
                      {b.wishCardTiers
                        .filter((t) => t.isActive)
                        .map((tier) => (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => onChange({ ...state, wishCardTierId: tier.id })}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                              state.wishCardTierId === tier.id
                                ? 'bg-[#1C1917] text-white border-[#1C1917]'
                                : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1]'
                            }`}
                          >
                            {tier.label} (
                            {tier.maxPrice ? `₹${tier.price}–₹${tier.maxPrice}` : `₹${tier.price}`})
                          </button>
                        ))}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                      {config.questions.wishCardQuestionPrompt}
                    </label>
                    <p className="text-[11px] text-[#78716C] mb-1.5">
                      Printing specification: White background · Stylish font. Your exact spelling and text will be preserved without modification.
                    </p>
                    <textarea
                      rows={3}
                      value={state.wishCardMessage}
                      onChange={(e) => onChange({ ...state, wishCardMessage: e.target.value })}
                      placeholder="Enter your exact wish card message..."
                      className="w-full p-3 rounded-xl border border-[#D5CCC3] bg-white text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:border-[#7A1C3B]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. Bouquet Size & Bouquet Preparation Charge */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                  Step 4 · Bouquet Size &amp; Bouquet Preparation (Required)
                </span>
                <h3 className="font-heading text-lg text-[#1C1917]">
                  Select Bouquet Size
                </h3>
                <p className="text-xs text-[#78716C]">
                  Please explicitly select your bouquet size so Bouquet Preparation charges are calculated accurately.
                </p>
              </div>
              {!state.sizeId && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800 shrink-0">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Select size
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {b.sizes
                .filter((s) => s.isActive)
                .map((sz) => {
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
                          ₹{sz.preparationCharge}
                        </span>
                      </div>
                      <p className={`text-[11px] mt-1 ${active ? 'text-white/85' : 'text-[#78716C]'}`}>
                        Bouquet Preparation · {sz.guidance}
                      </p>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {!hasCoreSelection && state.bouquetType && (
        <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] text-xs text-[#78716C] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C5A059] shrink-0" />
          <span>
            Select your {state.bouquetType.toLowerCase()} items above to unlock sheets, ribbon, decorations, wish card, and bouquet preparation size.
          </span>
        </div>
      )}

      {budgetLabel && (
        <p className="text-[11px] text-[#78716C]">
          Showing real studio prices configured by Givento.in compared live against your {budgetLabel} budget.
        </p>
      )}
    </div>
  );
}
