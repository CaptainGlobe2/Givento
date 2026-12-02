'use client';

import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { Category, Product } from '../../types';
import {
  ARTIFICIAL_BOUQUET_QUANTITIES,
  ARTIFICIAL_BOUQUET_UNIT_PRICE,
  BOUQUET_CATEGORIES,
  BOUQUET_FLOWER_SHEET_COLORS,
  BOUQUET_SHEET_COLORS,
  BOUQUET_SHEET_UNIT_PRICE,
  BOUQUET_SIZE_PREP,
  BouquetCategoryId,
  CustomStudioAdminConfig,
  CustomStudioSelection,
  getBouquetPieceCount,
  getBouquetSheetCount,
  PIPE_CLEANER_EXTRA_DECOR_PRICE,
  PIPE_CLEANER_LILY_COLORS,
  PIPE_CLEANER_LILY_PRICE,
  PIPE_CLEANER_SUNFLOWER_PRICE,
} from '../../lib/customGiftConfig';
import {
  StudioCategoryProductPicker,
  StudioChocolatePicker,
  StudioDecorSelectors,
} from './SharedStudioWidgets';

interface BouquetStudioStepsProps {
  step: number; // 2 = category, 3 = products, 4 = sheets/decor/wishcard/size
  spec: CustomStudioSelection;
  onPatch: (patch: Partial<CustomStudioSelection>) => void;
  onSelectCategory: (cat: BouquetCategoryId) => void;
  categories: Category[];
  products: Product[];
  adminConfig?: CustomStudioAdminConfig;
}

export function BouquetStudioSteps({
  step,
  spec,
  onPatch,
  onSelectCategory,
  categories,
  products,
  adminConfig,
}: BouquetStudioStepsProps) {
  const bCat = spec.bouquetCategory || 'chocolate';

  // STEP 2: Choose Bouquet Category
  if (step === 2) {
    return (
      <div className="space-y-2.5">
        <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1C1917]">
          Which bouquet style would you like?
        </div>

        <div className="space-y-1.5">
          {BOUQUET_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCategory(c.id)}
              className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
                spec.bouquetCategory === c.id
                  ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                  : 'border-[#EFE8E1] bg-white text-[#1C1917] hover:border-[#7A1C3B]/50'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // STEP 3: Category-Specific Selection
  if (step === 3) {
    if (bCat === 'chocolate') {
      return (
        <div className="space-y-2.5">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2 text-xs font-bold text-[#1C1917]">
            Select chocolates &amp; quantities
          </div>
          <StudioChocolatePicker
            selections={spec.chocolateSelections || []}
            onChange={(chocolateSelections) => onPatch({ chocolateSelections })}
          />
        </div>
      );
    }

    if (bCat === 'artificial_flower') {
      return (
        <div className="space-y-2.5 text-xs">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5">
            <p className="font-bold text-[#1C1917]">Artificial Flower Bouquet (₹15 per flower)</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {ARTIFICIAL_BOUQUET_QUANTITIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onPatch({ artificialFlowerQty: q })}
                className={`rounded-xl border px-3 py-2.5 text-left font-bold cursor-pointer ${
                  (spec.artificialFlowerQty || 3) === q
                    ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                    : 'border-[#EFE8E1] bg-white text-[#1C1917]'
                }`}
              >
                <span className="block">{q} Flowers</span>
                <span className="text-[11px]">₹{q * ARTIFICIAL_BOUQUET_UNIT_PRICE}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (bCat === 'pipe_cleaner') {
      const lilyQty = spec.pipeLilyQty ?? 0;
      const sunQty = spec.pipeSunflowerQty ?? 0;
      return (
        <div className="space-y-3 text-xs">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2 font-bold text-[#1C1917]">
            Pipe Cleaner Bouquet
          </div>

          {/* Lily Flower Bouquet */}
          <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-bold text-[#1C1917]">Lily Flower (₹{PIPE_CLEANER_LILY_PRICE}/pc)</p>
                <p className="text-[10px] text-[#6A5B60]">Includes leaf and spring decoration</p>
              </div>
              <div className="inline-flex items-center rounded-full border border-[#EFE8E1] px-1">
                <button
                  type="button"
                  onClick={() => onPatch({ pipeLilyQty: Math.max(0, lilyQty - 1) })}
                  className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="px-2 font-bold">{lilyQty}</span>
                <button
                  type="button"
                  onClick={() => onPatch({ pipeLilyQty: lilyQty + 1 })}
                  className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {lilyQty > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-[#EFE8E1]">
                <div className="flex flex-wrap gap-1">
                  {PIPE_CLEANER_LILY_COLORS.map((clr) => (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => onPatch({ pipeLilyColor: clr })}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                        (spec.pipeLilyColor || 'Pink') === clr
                          ? 'bg-[#7A1C3B] text-white'
                          : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                      }`}
                    >
                      {clr}
                    </button>
                  ))}
                </div>
                <label className="flex items-center justify-between cursor-pointer text-[11px]">
                  <span className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(spec.pipeLilyExtraDecor)}
                      onChange={(e) => onPatch({ pipeLilyExtraDecor: e.target.checked })}
                    />
                    <span>Optional leaf &amp; daisy decoration</span>
                  </span>
                  <span className="font-bold text-[#7A1C3B]">+₹{PIPE_CLEANER_EXTRA_DECOR_PRICE}</span>
                </label>
              </div>
            )}
          </div>

          {/* Sunflower Bouquet */}
          <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-bold text-[#1C1917]">
                  Sunflower (₹{PIPE_CLEANER_SUNFLOWER_PRICE}/pc)
                </p>
                <p className="text-[10px] text-[#6A5B60]">With stick and leaf</p>
              </div>
              <div className="inline-flex items-center rounded-full border border-[#EFE8E1] px-1">
                <button
                  type="button"
                  onClick={() => onPatch({ pipeSunflowerQty: Math.max(0, sunQty - 1) })}
                  className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="px-2 font-bold">{sunQty}</span>
                <button
                  type="button"
                  onClick={() => onPatch({ pipeSunflowerQty: sunQty + 1 })}
                  className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {sunQty > 0 && (
              <label className="flex items-center justify-between cursor-pointer text-[11px] pt-1 border-t border-[#EFE8E1]">
                <span className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(spec.pipeSunflowerExtraDecor)}
                    onChange={(e) => onPatch({ pipeSunflowerExtraDecor: e.target.checked })}
                  />
                  <span>Optional daisy decoration</span>
                </span>
                <span className="font-bold text-[#7A1C3B]">+₹{PIPE_CLEANER_EXTRA_DECOR_PRICE}</span>
              </label>
            )}
          </div>
        </div>
      );
    }

    if (bCat === 'photo_card') {
      const sz = spec.photoCardSizeCm === 10 ? 10 : 5;
      const stepMult = sz === 5 ? 12 : 6;
      const unit = sz === 5 ? 5 : 10;
      const curQty = Math.max(stepMult, spec.photoCardQty || stepMult);

      return (
        <div className="space-y-3 text-xs">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 font-bold text-[#1C1917]">
            Photo Card Size &amp; Quantity
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPatch({ photoCardSizeCm: 5, photoCardQty: 12 })}
              className={`rounded-xl border p-2.5 text-left font-bold cursor-pointer ${
                sz === 5 ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]' : 'border-[#EFE8E1] bg-white'
              }`}
            >
              <span className="block">5 cm Photo Cards</span>
              <span className="text-[11px]">₹5/card (×12)</span>
            </button>
            <button
              type="button"
              onClick={() => onPatch({ photoCardSizeCm: 10, photoCardQty: 6 })}
              className={`rounded-xl border p-2.5 text-left font-bold cursor-pointer ${
                sz === 10 ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]' : 'border-[#EFE8E1] bg-white'
              }`}
            >
              <span className="block">10 cm Photo Cards</span>
              <span className="text-[11px]">₹10/card (×6)</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-[#EFE8E1] p-3 flex items-center justify-between">
            <div>
              <p className="font-bold text-[#1C1917]">{curQty} pieces</p>
              <p className="text-[11px] text-[#7A1C3B] font-bold">₹{curQty * unit}</p>
            </div>
            <div className="inline-flex items-center rounded-full border border-[#7A1C3B] px-1">
              <button
                type="button"
                onClick={() =>
                  onPatch({ photoCardQty: Math.max(stepMult, curQty - stepMult) })
                }
                className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="px-2 font-bold">{curQty}</span>
              <button
                type="button"
                onClick={() => onPatch({ photoCardQty: curQty + stepMult })}
                className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (bCat === 'jewellery') {
      const configuredUrl = adminConfig?.jewelleryCategoryUrl || '/category/starlight-chains';
      return (
        <div className="space-y-2.5">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2 text-xs font-bold text-[#1C1917]">
            Jewellery Bouquet — Select jewellery items
          </div>
          <StudioCategoryProductPicker
            categories={categories}
            products={products}
            selectedProducts={spec.selectedProducts || []}
            onChange={(selectedProducts) => onPatch({ selectedProducts })}
            restrictToSlug="jewellery"
            customCategoryLink={configuredUrl}
            customLinkLabel="Open Givento.in Jewellery Category"
          />
        </div>
      );
    }

    // Mixed Bouquet
    return (
      <div className="space-y-2.5">
        <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2 text-xs font-bold text-[#1C1917]">
          Mixed Bouquet — Combine products from categories
        </div>
        <StudioCategoryProductPicker
          categories={categories}
          products={products}
          selectedProducts={spec.selectedProducts || []}
          onChange={(selectedProducts) => onPatch({ selectedProducts })}
        />
      </div>
    );
  }

  // STEP 4: Common Bouquet Customization (Sheets, Ribbon, Art Flower Decor, Mini Flower, Wish Card, Size Preparation)
  const isFlowerBouquet = bCat === 'artificial_flower' || bCat === 'pipe_cleaner';
  const pieceCount = getBouquetPieceCount(spec);
  const sheetQty = getBouquetSheetCount(pieceCount);
  const availableSheetColors = isFlowerBouquet ? BOUQUET_FLOWER_SHEET_COLORS : BOUQUET_SHEET_COLORS;
  const activeSheetColor = availableSheetColors.includes((spec.bouquetSheetColor || 'Black') as never)
    ? spec.bouquetSheetColor || 'Black'
    : 'Black';
  const wishConfiguredPrice = adminConfig?.bouquetWishCardPrice ?? 0;

  return (
    <div className="space-y-3 text-xs">
      {/* A. Bouquet Sheet Colours (Sheet count calculated automatically by piece count) */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2">
        <div className="flex justify-between font-bold text-[#1C1917]">
          <span>Bouquet Sheet Colour</span>
          <span className="text-[#7A1C3B]">
            {sheetQty} {sheetQty === 1 ? 'sheet' : 'sheets'} · ₹{sheetQty * BOUQUET_SHEET_UNIT_PRICE}
          </span>
        </div>
        <p className="text-[10px] text-[#6A5B60]">
          Auto sheet count for {pieceCount} {pieceCount === 1 ? 'piece' : 'pieces'}: {sheetQty} × ₹{BOUQUET_SHEET_UNIT_PRICE} (1–5 pcs: 1 · 6–8: 2 · 9–15: 3 · 16–25: 4)
        </p>

        <div className="flex flex-wrap gap-1">
          {availableSheetColors.map((clr) => (
            <button
              key={clr}
              type="button"
              onClick={() => onPatch({ bouquetSheetColor: clr })}
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                activeSheetColor === clr
                  ? 'bg-[#7A1C3B] text-white'
                  : 'bg-[#FAF7F2] border border-[#EFE8E1]'
              }`}
            >
              {clr}
            </button>
          ))}
        </div>
      </div>

      {/* B/C/D. Ribbon, Artificial Flower & Mini Flower Decorations */}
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

      {/* E. Wish Card */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-[#1C1917]">Would you like to add a wish card?</p>
            <p className="text-[10px] text-[#6A5B60]">
              White background, stylish font ·{' '}
              {wishConfiguredPrice > 0
                ? `₹${wishConfiguredPrice}`
                : 'Price to be confirmed by Givento.in.'}
            </p>
          </div>
          <div className="flex gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onPatch({ wantWishCard: true })}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                spec.wantWishCard ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => onPatch({ wantWishCard: false, wishCardMessage: '' })}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                !spec.wantWishCard ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
              }`}
            >
              No
            </button>
          </div>
        </div>
        {spec.wantWishCard && (
          <textarea
            rows={2}
            value={spec.wishCardMessage || ''}
            onChange={(e) => onPatch({ wishCardMessage: e.target.value })}
            placeholder="What message would you like printed on your wish card?"
            className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] p-2 text-xs focus:border-[#7A1C3B] focus:outline-none resize-none"
          />
        )}
      </div>

      {/* 6. Bouquet Size & Bouquet Preparation Charge */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5">
        <p className="font-bold text-[#1C1917]">Select Bouquet Size &amp; Preparation</p>
        <div className="grid grid-cols-3 gap-1.5">
          {BOUQUET_SIZE_PREP.map((sz) => (
            <button
              key={sz.id}
              type="button"
              onClick={() => onPatch({ bouquetSize: sz.id })}
              className={`rounded-xl border py-2 px-1 text-center font-bold cursor-pointer ${
                (spec.bouquetSize || 'small') === sz.id
                  ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                  : 'border-[#EFE8E1]'
              }`}
            >
              <span className="block">{sz.name}</span>
              <span className="text-[11px]">₹{sz.charge}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
