'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Minus, Plus } from 'lucide-react';
import { Category, Product } from '../../types';
import {
  ARTIFICIAL_DECOR_COLORS,
  ARTIFICIAL_DECOR_QUANTITIES,
  ARTIFICIAL_DECOR_UNIT_PRICE,
  MINI_FLOWER_QUICK_QUANTITIES,
  MINI_FLOWER_UNIT_PRICE,
  RIBBON_OPTIONS,
  STUDIO_CHOCOLATES,
} from '../../lib/customGiftConfig';

interface StudioChocolatePickerProps {
  selections: Array<{ id: string; quantity: number }>;
  onChange: (next: Array<{ id: string; quantity: number }>) => void;
}

export function StudioChocolatePicker({ selections, onChange }: StudioChocolatePickerProps) {
  const getQty = (id: string) => selections.find((s) => s.id === id)?.quantity || 0;

  const setQty = (id: string, qty: number) => {
    const filtered = selections.filter((s) => s.id !== id);
    if (qty > 0) filtered.push({ id, quantity: qty });
    onChange(filtered);
  };

  return (
    <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
      {STUDIO_CHOCOLATES.map((choc) => {
        const curQty = getQty(choc.id);
        return (
          <div
            key={choc.id}
            className={`rounded-xl border px-3 py-2 bg-white space-y-1.5 ${
              curQty > 0 ? 'border-[#7A1C3B]' : 'border-[#EFE8E1]'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#1C1917]">{choc.name}</span>
              <span className="font-bold text-[#7A1C3B]">
                ₹{choc.unitPrice}/pc
                {curQty > 0 ? ` · ₹${choc.unitPrice * curQty}` : ''}
              </span>
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setQty(choc.id, 0)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                  curQty === 0
                    ? 'bg-[#7A1C3B] text-white'
                    : 'bg-[#FAF7F2] border border-[#EFE8E1] text-[#6A5B60]'
                }`}
              >
                None
              </button>
              {choc.allowedQuantities.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQty(choc.id, q)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                    curQty === q
                      ? 'bg-[#7A1C3B] text-white'
                      : 'bg-white border border-[#EFE8E1] text-[#1C1917] hover:border-[#7A1C3B]/60'
                  }`}
                >
                  {q} (₹{choc.unitPrice * q})
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface StudioCategoryProductPickerProps {
  categories: Category[];
  products: Product[];
  selectedProducts: Array<{ productId: string; quantity: number }>;
  onChange: (next: Array<{ productId: string; quantity: number }>) => void;
  restrictToSlug?: string;
  customCategoryLink?: string;
  customLinkLabel?: string;
}

export function StudioCategoryProductPicker({
  categories,
  products,
  selectedProducts,
  onChange,
  restrictToSlug,
  customCategoryLink,
  customLinkLabel,
}: StudioCategoryProductPickerProps) {
  const [activeCatSlug, setActiveCatSlug] = useState<string | null>(restrictToSlug || null);

  const activeCategories = categories.filter((c) => c.isActive !== false);
  const inStockProducts = products.filter((p) => p.inStock !== false);

  const getCategoryProducts = (slug: string) => {
    const cat = activeCategories.find((c) => c.slug === slug);
    return inStockProducts.filter((p) => {
      if (restrictToSlug && slug === restrictToSlug) {
        return (
          p.categoryId === slug ||
          p.realmId === slug ||
          (p.categoryName || '').toLowerCase().includes('jewel') ||
          (p.realmName || '').toLowerCase().includes('jewel')
        );
      }
      if (!cat) return false;
      return (
        p.categoryId === cat.id ||
        p.realmId === cat.id ||
        p.categoryId === cat.slug ||
        p.realmId === cat.slug
      );
    });
  };

  const getQty = (pid: string) => selectedProducts.find((s) => s.productId === pid)?.quantity || 0;

  const updateQty = (pid: string, delta: number) => {
    const nextQty = Math.max(0, getQty(pid) + delta);
    const filtered = selectedProducts.filter((s) => s.productId !== pid);
    if (nextQty > 0) filtered.push({ productId: pid, quantity: nextQty });
    onChange(filtered);
  };

  const currentSlug = restrictToSlug || activeCatSlug;
  const currentCat = activeCategories.find((c) => c.slug === currentSlug);
  const currentProducts = currentSlug ? getCategoryProducts(currentSlug) : [];

  return (
    <div className="space-y-2.5">
      {customCategoryLink && (
        <Link
          href={customCategoryLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#7A1C3B] bg-[#FBF3E4] border border-[#C5A059]/40 rounded-full px-3 py-1 hover:bg-[#f6ebd3]"
        >
          <span>{customLinkLabel || 'Browse Givento.in Category Page'}</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      )}

      {currentSlug ? (
        <div className="space-y-2">
          {!restrictToSlug && (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveCatSlug(null)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A1C3B] cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>All Categories ({currentCat?.name || currentSlug})</span>
              </button>
              <Link
                href={`/category/${currentSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#6A5B60] hover:text-[#7A1C3B]"
              >
                <span>Open Page</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </Link>
            </div>
          )}

          {currentProducts.length === 0 ? (
            <p className="text-[11px] text-[#6A5B60] bg-white rounded-xl border border-[#EFE8E1] p-3 text-center">
              No active products found in this category.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-0.5">
              {currentProducts.map((p) => {
                const qty = getQty(p.id);
                const price = Number(p.price ?? p.priceFrom ?? 0);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 bg-white ${
                      qty > 0 ? 'border-[#7A1C3B]' : 'border-[#EFE8E1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1C1917] truncate">{p.name}</p>
                      <p className="text-[11px] font-bold text-[#7A1C3B]">
                        {price > 0 ? `₹${price}` : 'Price to be confirmed by Givento.in.'}
                      </p>
                    </div>

                    {qty > 0 ? (
                      <div className="inline-flex items-center rounded-full border border-[#7A1C3B] px-1">
                        <button
                          type="button"
                          onClick={() => updateQty(p.id, -1)}
                          className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-1.5 text-xs font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(p.id, 1)}
                          className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateQty(p.id, 1)}
                        className="px-3 py-1 rounded-full bg-[#7A1C3B] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-1.5 max-h-[220px] overflow-y-auto">
          {activeCategories.map((c) => {
            const count = getCategoryProducts(c.slug).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveCatSlug(c.slug)}
                className="text-left rounded-xl border border-[#EFE8E1] bg-white hover:border-[#7A1C3B] px-3 py-2 cursor-pointer"
              >
                <p className="text-xs font-bold text-[#1C1917] truncate">{c.name}</p>
                <p className="text-[10px] text-[#6A5B60]">{count} items →</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface StudioDecorSelectorsProps {
  ribbonId: string;
  onRibbonChange: (id: string) => void;
  artificialColor: string;
  onArtificialColorChange: (c: string) => void;
  artificialQty: number;
  onArtificialQtyChange: (q: number) => void;
  miniFlowerQty: number;
  onMiniFlowerQtyChange: (q: number) => void;
}

export function StudioDecorSelectors({
  ribbonId,
  onRibbonChange,
  artificialColor,
  onArtificialColorChange,
  artificialQty,
  onArtificialQtyChange,
  miniFlowerQty,
  onMiniFlowerQtyChange,
}: StudioDecorSelectorsProps) {
  return (
    <div className="space-y-3">
      {/* Ribbon Options */}
      <div>
        <span className="text-[11px] font-bold text-[#1C1917] block mb-1">Ribbon</span>
        <div className="grid grid-cols-1 gap-1">
          {RIBBON_OPTIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onRibbonChange(r.id)}
              className={`flex justify-between rounded-xl border px-2.5 py-1.5 text-xs cursor-pointer ${
                ribbonId === r.id ? 'border-[#7A1C3B] bg-[#F6E9EE]' : 'border-[#EFE8E1] bg-white'
              }`}
            >
              <span className="font-semibold text-[#1C1917]">{r.name}</span>
              <span className="font-bold text-[#7A1C3B]">{r.price > 0 ? `₹${r.price}` : '₹0'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Artificial Flower Decorations: Colour first, then Quantity with prices */}
      <div className="bg-white rounded-xl border border-[#EFE8E1] p-2.5 space-y-2">
        <div className="flex justify-between text-[11px] font-bold text-[#1C1917]">
          <span>Artificial Flower Decor (₹{ARTIFICIAL_DECOR_UNIT_PRICE}/pc)</span>
          <span className="text-[#7A1C3B]">₹{artificialQty * ARTIFICIAL_DECOR_UNIT_PRICE}</span>
        </div>
        <div>
          <span className="text-[10px] font-semibold text-[#6A5B60] block mb-1">1. Choose Colour</span>
          <div className="flex flex-wrap gap-1">
            {ARTIFICIAL_DECOR_COLORS.map((clr) => (
              <button
                key={clr}
                type="button"
                onClick={() => onArtificialColorChange(clr)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                  artificialColor === clr
                    ? 'bg-[#7A1C3B] text-white'
                    : 'bg-[#FAF7F2] border border-[#EFE8E1] text-[#1C1917]'
                }`}
              >
                {clr}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="text-[10px] font-semibold text-[#6A5B60] block mb-1">2. Select Quantity &amp; Price</span>
          <div className="flex flex-wrap gap-1">
            {ARTIFICIAL_DECOR_QUANTITIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onArtificialQtyChange(q)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  artificialQty === q
                    ? 'bg-[#7A1C3B] text-white'
                    : 'bg-[#FAF7F2] border border-[#EFE8E1] text-[#1C1917]'
                }`}
              >
                {q === 0 ? 'None (₹0)' : `${q} pcs (₹${q * ARTIFICIAL_DECOR_UNIT_PRICE})`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mini Flower Decorations */}
      <div className="bg-white rounded-xl border border-[#EFE8E1] p-2.5 space-y-1.5">
        <div className="flex justify-between items-center text-[11px] font-bold text-[#1C1917]">
          <span>Mini Flower Decor (₹{MINI_FLOWER_UNIT_PRICE}/pc)</span>
          <span className="text-[#7A1C3B]">₹{miniFlowerQty * MINI_FLOWER_UNIT_PRICE}</span>
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex flex-wrap gap-1">
            {MINI_FLOWER_QUICK_QUANTITIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onMiniFlowerQtyChange(q)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  miniFlowerQty === q
                    ? 'bg-[#7A1C3B] text-white'
                    : 'bg-[#FAF7F2] border border-[#EFE8E1] text-[#1C1917]'
                }`}
              >
                {q === 0 ? 'None (₹0)' : `${q} (₹${q * MINI_FLOWER_UNIT_PRICE})`}
              </button>
            ))}
          </div>
          <div className="inline-flex items-center rounded-full border border-[#EFE8E1] px-1">
            <button
              type="button"
              onClick={() => onMiniFlowerQtyChange(Math.max(0, miniFlowerQty - 1))}
              className="w-5 h-5 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-1.5 text-xs font-bold">{miniFlowerQty}</span>
            <button
              type="button"
              onClick={() => onMiniFlowerQtyChange(miniFlowerQty + 1)}
              className="w-5 h-5 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
