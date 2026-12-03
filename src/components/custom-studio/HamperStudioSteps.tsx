'use client';

import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Category, Product } from '../../types';
import {
  CustomStudioAdminConfig,
  CustomStudioSelection,
  HAMPER_DECOR_CHARGE_BY_SIZE,
  HAMPER_TYPES,
  HAMPER_WISH_PRINT_OPTIONS,
  StudioSizeId,
} from '../../lib/customGiftConfig';
import {
  StudioCategoryProductPicker,
  StudioChocolatePicker,
  StudioDecorSelectors,
} from './SharedStudioWidgets';

interface HamperStudioStepsProps {
  step: number; // 2 = type & size, 3 = categories + chocolates, 4 = optional decor + wish card
  spec: CustomStudioSelection;
  onPatch: (patch: Partial<CustomStudioSelection>) => void;
  categories: Category[];
  products: Product[];
  adminConfig?: CustomStudioAdminConfig;
}

export function HamperStudioSteps({
  step,
  spec,
  onPatch,
  categories,
  products,
  adminConfig,
}: HamperStudioStepsProps) {
  const [sourceTab, setSourceTab] = useState<'categories' | 'chocolates'>('categories');

  const hType = spec.hamperType || 'premium';
  const hSize: StudioSizeId = spec.hamperSize || 'small';
  const decorFee = HAMPER_DECOR_CHARGE_BY_SIZE[hSize];

  // STEP 2: Choose one of the 3 Hamper Types & Size
  if (step === 2) {
    return (
      <div className="space-y-3 text-xs">
        <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2 font-bold text-[#1C1917]">
          Choose Hamper Type &amp; Size
        </div>

        <div className="space-y-1.5">
          {HAMPER_TYPES.map((ht) => (
            <button
              key={ht.id}
              type="button"
              onClick={() => onPatch({ hamperType: ht.id })}
              className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 font-bold cursor-pointer ${
                hType === ht.id
                  ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                  : 'border-[#EFE8E1] bg-white text-[#1C1917]'
              }`}
            >
              <span>{ht.name}</span>
              <span>₹{ht.prices[hSize]}</span>
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5">
          <p className="font-bold text-[#1C1917]">Select Hamper Size (incl. Decoration Charge)</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(['small', 'medium', 'large'] as const).map((sz) => {
              const activeObj = HAMPER_TYPES.find((t) => t.id === hType) || HAMPER_TYPES[0];
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onPatch({ hamperSize: sz })}
                  className={`rounded-xl border py-2 px-1.5 text-center cursor-pointer ${
                    hSize === sz
                      ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                      : 'border-[#EFE8E1]'
                  }`}
                >
                  <span className="block font-bold capitalize">{sz}</span>
                  <span className="block text-[10px]">
                    Box ₹{activeObj.prices[sz]}
                  </span>
                  <span className="block text-[10px]">
                    Decor ₹{HAMPER_DECOR_CHARGE_BY_SIZE[sz]}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-[#6A5B60]">
            Selected decoration charge: ₹{decorFee} · No bouquet sheets used for hampers.
          </p>
        </div>
      </div>
    );
  }

  // STEP 3: Pick actual products from Givento.in categories + Chocolates
  if (step === 3) {
    return (
      <div className="space-y-3 text-xs">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSourceTab('categories')}
            className={`flex-1 py-1.5 rounded-full font-bold cursor-pointer ${
              sourceTab === 'categories'
                ? 'bg-[#7A1C3B] text-white'
                : 'bg-white border border-[#EFE8E1] text-[#6A5B60]'
            }`}
          >
            Givento.in Categories ({(spec.selectedProducts || []).reduce((s, x) => s + x.quantity, 0)})
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('chocolates')}
            className={`flex-1 py-1.5 rounded-full font-bold cursor-pointer ${
              sourceTab === 'chocolates'
                ? 'bg-[#7A1C3B] text-white'
                : 'bg-white border border-[#EFE8E1] text-[#6A5B60]'
            }`}
          >
            Chocolates ({(spec.chocolateSelections || []).reduce((s, x) => s + x.quantity, 0)})
          </button>
        </div>

        {sourceTab === 'categories' ? (
          <StudioCategoryProductPicker
            categories={categories}
            products={products}
            selectedProducts={spec.selectedProducts || []}
            onChange={(selectedProducts) => onPatch({ selectedProducts })}
          />
        ) : (
          <StudioChocolatePicker
            selections={spec.chocolateSelections || []}
            onChange={(chocolateSelections) => onPatch({ chocolateSelections })}
          />
        )}
      </div>
    );
  }

  // STEP 4: Optional Hamper Decorations (Ribbon, Flowers, Mini Flowers, Photo Cards, Wish Card Printing)
  const photoSz = spec.photoCardSizeCm === 10 ? 10 : 5;
  const photoMult = photoSz === 5 ? 12 : 6;
  const photoUnit = photoSz === 5 ? 5 : 10;
  const curPhotoQty = spec.photoCardQty || 0;
  const paraPrice = Math.min(30, Math.max(25, adminConfig?.hamperWishParagraphPrice ?? 25));

  return (
    <div className="space-y-3 text-xs">
      <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2 font-bold text-[#1C1917]">
        Optional Hamper Decorations
      </div>

      <StudioDecorSelectors
        ribbonId={spec.ribbonId || 'none'}
        onRibbonChange={(ribbonId) => onPatch({ ribbonId })}
        artificialColor={spec.artificialDecorColor || 'Red'}
        onArtificialColorChange={(artificialDecorColor) => onPatch({ artificialDecorColor })}
        artificialQty={spec.artificialDecorQty || 0}
        onArtificialQtyChange={(artificialDecorQty) => onPatch({ artificialDecorQty })}
        miniFlowerQty={spec.miniFlowerQty || 0}
        onMiniFlowerQtyChange={(miniFlowerQty) => onPatch({ miniFlowerQty })}
      />

      {/* Optional Photo Cards */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2">
        <div className="flex justify-between font-bold text-[#1C1917]">
          <span>Photo Cards (optional)</span>
          <span className="text-[#7A1C3B]">₹{curPhotoQty * photoUnit}</span>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => onPatch({ photoCardSizeCm: 5, photoCardQty: curPhotoQty > 0 ? 12 : 0 })}
            className={`flex-1 py-1 rounded-xl border font-bold cursor-pointer ${
              photoSz === 5 ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]' : 'border-[#EFE8E1]'
            }`}
          >
            5 cm (₹5/pc, ×12)
          </button>
          <button
            type="button"
            onClick={() => onPatch({ photoCardSizeCm: 10, photoCardQty: curPhotoQty > 0 ? 6 : 0 })}
            className={`flex-1 py-1 rounded-xl border font-bold cursor-pointer ${
              photoSz === 10 ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]' : 'border-[#EFE8E1]'
            }`}
          >
            10 cm (₹10/pc, ×6)
          </button>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-[#6A5B60]">Quantity ({curPhotoQty} pcs)</span>
          <div className="inline-flex items-center rounded-full border border-[#EFE8E1] px-1">
            <button
              type="button"
              onClick={() => onPatch({ photoCardQty: Math.max(0, curPhotoQty - photoMult) })}
              className="w-5 h-5 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-2 font-bold">{curPhotoQty}</span>
            <button
              type="button"
              onClick={() => onPatch({ photoCardQty: curPhotoQty + photoMult })}
              className="w-5 h-5 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Hamper Wish Card Printing */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2">
        <p className="font-bold text-[#1C1917]">Wish Card Printing (White bg, stylish font)</p>
        <div className="grid grid-cols-2 gap-1">
          {HAMPER_WISH_PRINT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                onPatch({
                  hamperWishType: opt.id,
                  ...(opt.id === 'none' ? { hamperWishMessage: '' } : {}),
                })
              }
              className={`rounded-xl border py-1 px-2 text-left font-bold cursor-pointer ${
                (spec.hamperWishType || 'none') === opt.id
                  ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                  : 'border-[#EFE8E1]'
              }`}
            >
              <span className="block">{opt.label}</span>
              <span className="text-[10px]">
                {opt.id === 'paragraph' ? `₹${paraPrice} (₹25–₹30)` : opt.priceLabel}
              </span>
            </button>
          ))}
        </div>
        {spec.hamperWishType && spec.hamperWishType !== 'none' && (
          <textarea
            rows={2}
            value={spec.hamperWishMessage || ''}
            onChange={(e) => onPatch({ hamperWishMessage: e.target.value })}
            placeholder="Exact wish card message (preserved verbatim)"
            className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] p-2 text-xs focus:border-[#7A1C3B] focus:outline-none resize-none"
          />
        )}
      </div>
    </div>
  );
}
