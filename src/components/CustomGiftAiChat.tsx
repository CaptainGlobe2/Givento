'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Edit3,
  MessageCircle,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { Category, Product, ShippingRule } from '../types';
import { SiteSettings } from '../lib/storeTypes';
import { useBasket } from '../context/BasketContext';
import { db, subscribeStoreUpdates } from '../lib/database';
import { CATEGORIES as DEFAULT_CATEGORIES, PRODUCTS as DEFAULT_PRODUCTS } from '../data/sampleData';
import {
  BOUQUET_CATEGORIES,
  BouquetCategoryId,
  computeCustomStudioTotals,
  CustomGiftModule,
  CustomStudioSelection,
  HAMPER_TYPES,
  RESIN_MAIN_PRODUCTS,
  ResinMainProductId,
} from '../lib/customGiftConfig';
import { ResinStudioSteps } from './custom-studio/ResinStudioSteps';
import { BouquetStudioSteps } from './custom-studio/BouquetStudioSteps';
import { HamperStudioSteps } from './custom-studio/HamperStudioSteps';

const INITIAL_SPEC: CustomStudioSelection = {
  module: 'resin',
  shippingRegion: 'tamil_nadu',
  resinProduct: 'resin_keychain',
  resinKeychainType: 'letter',
  letterCount: 1,
  letters: ['A', 'B'],
  resinColours: [],
  glitterColours: [],
  resinFrameSizeId: '6in',
  resinClockDesignId: 'classic_round',
  resinTextType: 'none',
  photoSizeCm: 5,
  photoQty: 1,
  bouquetCategory: 'chocolate',
  chocolateSelections: [],
  artificialFlowerQty: 3,
  pipeLilyQty: 0,
  pipeLilyColor: 'Pink',
  pipeSunflowerQty: 0,
  photoCardSizeCm: 5,
  photoCardQty: 12,
  selectedProducts: [],
  bouquetSheetColor: 'Black',
  bouquetSheetQty: 1,
  ribbonId: 'none',
  artificialDecorColor: 'Red',
  artificialDecorQty: 0,
  miniFlowerQty: 0,
  bouquetSize: 'small',
  hamperType: 'premium',
  hamperSize: 'small',
  hamperWishType: 'none',
};

const MODULE_OPTIONS: Array<{ id: CustomGiftModule; label: string }> = [
  { id: 'bouquet', label: 'Bouquet' },
  { id: 'hamper', label: 'Hamper' },
  { id: 'resin', label: 'Resin Art' },
];

export default function CustomGiftAiChat() {
  const pathname = usePathname();
  const router = useRouter();
  const { addCustomGiftToBasket } = useBasket();

  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<number>(1); // 1 = Module, 2..4 = Wizard Steps, 5 = Summary
  const [hasPickedModule, setHasPickedModule] = useState(false);
  const [spec, setSpec] = useState<CustomStudioSelection>(INITIAL_SPEC);
  const [budgetText, setBudgetText] = useState<string>('');

  // Store catalog & configurable settings
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [shippingRules, setShippingRules] = useState<ShippingRule[]>([]);

  useEffect(() => {
    let active = true;
    const syncStore = () => {
      Promise.all([
        db.getProducts(),
        db.getCategories(),
        db.getSettings(),
        db.getShippingRules(),
      ])
        .then(([prods, cats, sett, rules]) => {
          if (!active) return;
          if (prods && prods.length > 0) setProducts(prods);
          if (cats && cats.length > 0) setCategories(cats);
          if (sett) setSettings(sett);
          if (rules && rules.length > 0) setShippingRules(rules);
        })
        .catch(() => {});
    };
    syncStore();
    const unsub = subscribeStoreUpdates(syncStore, { pollMs: 12000 });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const catalogPriceById = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      map.set(p.id, Number(p.price ?? p.priceFrom ?? 0));
    });
    return map;
  }, [products]);

  const effectiveSpec = useMemo<CustomStudioSelection>(() => {
    const parsedBudget = Number(budgetText);
    return {
      ...spec,
      budget: parsedBudget > 0 ? parsedBudget : undefined,
    };
  }, [spec, budgetText]);

  const totals = useMemo(
    () =>
      computeCustomStudioTotals(
        effectiveSpec,
        catalogPriceById,
        settings?.customStudioConfig,
        shippingRules,
        true
      ),
    [effectiveSpec, catalogPriceById, settings, shippingRules]
  );

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const patchSpec = (patch: Partial<CustomStudioSelection>) => {
    setSpec((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectModule = (mod: CustomGiftModule) => {
    setSpec({ ...INITIAL_SPEC, module: mod });
    setHasPickedModule(true);
    setStep(2);
  };

  const handleSelectResinProduct = (id: ResinMainProductId) => {
    patchSpec({ resinProduct: id });
    setStep(3);
  };

  const handleSelectBouquetCategory = (cat: BouquetCategoryId) => {
    patchSpec({ bouquetCategory: cat, selectedProducts: [], chocolateSelections: [] });
    setStep(3);
  };

  const handleRestart = () => {
    setStep(1);
    setHasPickedModule(false);
    setSpec(INITIAL_SPEC);
    setBudgetText('');
  };

  const selectedProductDetails = (spec.selectedProducts || [])
    .map((sp) => {
      const p = products.find((x) => x.id === sp.productId);
      const unit = Number(p?.price ?? p?.priceFrom ?? 0);
      return p ? `${sp.quantity}x ${p.name}${unit > 0 ? ` (₹${unit * sp.quantity})` : ''}` : '';
    })
    .filter(Boolean);

  const selectedTitle =
    spec.module === 'resin'
      ? RESIN_MAIN_PRODUCTS.find((p) => p.id === spec.resinProduct)?.name || 'Resin Art'
      : spec.module === 'bouquet'
      ? BOUQUET_CATEGORIES.find((c) => c.id === spec.bouquetCategory)?.name || 'Bouquet'
      : HAMPER_TYPES.find((h) => h.id === spec.hamperType)?.name || 'Hamper';

  const canProceedNext =
    step === 1
      ? hasPickedModule
      : spec.module === 'bouquet' && step === 3
      ? (() => {
          if (spec.bouquetCategory === 'chocolate') {
            return (spec.chocolateSelections || []).some((x) => x.quantity > 0);
          }
          if (spec.bouquetCategory === 'pipe_cleaner') {
            return (spec.pipeLilyQty || 0) + (spec.pipeSunflowerQty || 0) > 0;
          }
          if (spec.bouquetCategory === 'jewellery' || spec.bouquetCategory === 'mixed') {
            return (spec.selectedProducts || []).length > 0;
          }
          return true;
        })()
      : spec.module === 'hamper' && step === 3
      ? (spec.selectedProducts || []).length > 0 ||
        (spec.chocolateSelections || []).some((x) => x.quantity > 0)
      : true;

  const buildWhatsAppText = () => {
    const lines: string[] = [
      'Hello Givento.in! Custom Order Summary:',
      `• Category: ${spec.module === 'resin' ? 'Resin Art' : spec.module === 'bouquet' ? 'Bouquet' : 'Hamper'}`,
      `• Product: ${selectedTitle}`,
    ];
    if (selectedProductDetails.length > 0) {
      lines.push(`• Selected Products: ${selectedProductDetails.join(', ')}`);
    }
    totals.lineItems.forEach((li) => {
      lines.push(
        `• ${li.label}: ${li.needsConfirmation ? li.note || 'Price to be confirmed by Givento.in.' : `₹${li.amount}`}`
      );
    });
    if (spec.customNameText) lines.push(`• Custom Name: "${spec.customNameText}"`);
    if (spec.resinCustomText) lines.push(`• Custom Text: "${spec.resinCustomText}"`);
    if (spec.spotifyCodeText) lines.push(`• Spotify Song/Code: ${spec.spotifyCodeText}`);
    if (spec.wishCardMessage) lines.push(`• Wish Card Message: "${spec.wishCardMessage}"`);
    if (spec.hamperWishMessage) lines.push(`• Wish Card Message: "${spec.hamperWishMessage}"`);
    if (spec.wantPhoto) {
      lines.push(`• Photos: ${spec.photoQty || 1} × ${spec.photoSizeCm || 5} cm (will share on WhatsApp)`);
    }
    if (effectiveSpec.budget) {
      lines.push(
        totals.exceedsBudget
          ? `• Budget: ₹${effectiveSpec.budget} (Exceeds by ₹${totals.budgetDifference})`
          : `• Budget: ₹${effectiveSpec.budget} (Within budget)`
      );
    }
    lines.push(
      `• Estimated Total: ₹${totals.total.toLocaleString('en-IN')}${
        totals.needsConfirmation ? ' (+ items to be confirmed by Givento.in)' : ''
      }`
    );
    return lines.join('\n');
  };

  const whatsappHref = `https://wa.me/919344013255?text=${encodeURIComponent(buildWhatsAppText())}`;

  const handleAddToBag = () => {
    const key = JSON.stringify({
      m: spec.module,
      rp: spec.resinProduct,
      rk: spec.resinKeychainType,
      rl: spec.letters,
      rc: spec.resinColours,
      rg: spec.glitterColours,
      bc: spec.bouquetCategory,
      bs: spec.bouquetSize,
      ht: spec.hamperType,
      hs: spec.hamperSize,
      sp: spec.selectedProducts,
      cs: spec.chocolateSelections,
      tx: spec.resinCustomText || spec.customNameText || spec.wishCardMessage || spec.hamperWishMessage,
    });

    const image =
      spec.module === 'bouquet'
        ? '/images/sunflower-bouquet.svg'
        : spec.module === 'hamper'
        ? '/images/gift-for-her.svg'
        : spec.resinProduct === 'resin_clock'
        ? '/images/resin-clock.svg'
        : '/images/resin-keychain.svg';

    const ok = addCustomGiftToBasket({
      key,
      name: selectedTitle,
      description: totals.lineItems
        .slice(0, 3)
        .map((li) => li.label)
        .join(' · '),
      image,
      totalPrice: totals.subtotalBeforeShipping,
      hasConfirmedByGivento: totals.needsConfirmation,
      spec: effectiveSpec,
      personalisation: {
        Category: spec.module,
        Product: selectedTitle,
        ...(selectedProductDetails.length > 0 ? { Products: selectedProductDetails.join(', ') } : {}),
        ...(spec.customNameText ? { 'Custom Name': spec.customNameText } : {}),
        ...(spec.resinCustomText ? { 'Custom Text': spec.resinCustomText } : {}),
        ...(spec.wishCardMessage ? { 'Wish Card': spec.wishCardMessage } : {}),
        ...(spec.hamperWishMessage ? { 'Wish Card': spec.hamperWishMessage } : {}),
      },
    });
    if (ok) {
      setIsOpen(false);
      router.push('/cart');
    }
  };

  return (
    <div className="fixed bottom-20 right-3 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end">
      {isOpen && (
        <div
          role="dialog"
          aria-label="Givento Custom Gift Builder"
          className="mb-3 w-[calc(100vw-24px)] sm:w-[400px] max-h-[78vh] bg-white rounded-3xl border border-[#EFE8E1] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Compact Header */}
          <div className="px-4 py-3 bg-[#7A1C3B] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-[#FBF3E4] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight truncate">Givento Custom</p>
                <p className="text-[11px] text-white/80 leading-tight">
                  Step {step} of 5{hasPickedModule ? ` · ₹${totals.total.toLocaleString('en-IN')}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart selection"
                className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close custom studio"
                className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Step Body */}
          <div className="p-4 overflow-y-auto space-y-3 bg-[#FAF7F2] flex-1">
            {/* STEP 1: Bouquet, Hamper, Resin Art + Optional Budget */}
            {step === 1 && (
              <div className="space-y-3">
                <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1C1917]">
                  What would you like to customize?
                </div>

                <div className="space-y-1.5">
                  {MODULE_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectModule(m.id)}
                      className="w-full px-4 py-3 rounded-2xl border border-[#EFE8E1] bg-white hover:border-[#7A1C3B] hover:bg-[#F6E9EE]/60 text-left text-sm font-bold text-[#1C1917] flex items-center justify-between cursor-pointer"
                    >
                      <span>{m.label}</span>
                      <ArrowRight className="w-4 h-4 text-[#7A1C3B]" />
                    </button>
                  ))}
                </div>

                <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 text-xs space-y-1">
                  <label className="font-bold text-[#1C1917] block">
                    Your Budget (₹, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={budgetText}
                    onChange={(e) => setBudgetText(e.target.value)}
                    placeholder="e.g. 500"
                    className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-1.5 text-xs focus:border-[#7A1C3B] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* RESIN ART STEPS 2-4 */}
            {spec.module === 'resin' && step >= 2 && step <= 4 && (
              <ResinStudioSteps
                step={step}
                spec={spec}
                onPatch={patchSpec}
                onSelectMainProduct={handleSelectResinProduct}
                adminConfig={settings?.customStudioConfig}
              />
            )}

            {/* BOUQUET STEPS 2-4 */}
            {spec.module === 'bouquet' && step >= 2 && step <= 4 && (
              <BouquetStudioSteps
                step={step}
                spec={spec}
                onPatch={patchSpec}
                onSelectCategory={handleSelectBouquetCategory}
                categories={categories}
                products={products}
                adminConfig={settings?.customStudioConfig}
              />
            )}

            {/* HAMPER STEPS 2-4 */}
            {spec.module === 'hamper' && step >= 2 && step <= 4 && (
              <HamperStudioSteps
                step={step}
                spec={spec}
                onPatch={patchSpec}
                categories={categories}
                products={products}
                adminConfig={settings?.customStudioConfig}
              />
            )}

            {/* STEP 5: FINAL ORDER SUMMARY */}
            {step === 5 && (
              <div className="space-y-3 text-xs">
                <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3.5 space-y-2">
                  <div className="flex items-center justify-between border-b border-[#EFE8E1] pb-1.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7A1C3B] block">
                        {spec.module === 'resin'
                          ? 'Resin Art'
                          : spec.module === 'bouquet'
                          ? 'Bouquet'
                          : 'Hamper'}
                      </span>
                      <p className="text-sm font-bold text-[#1C1917]">{selectedTitle}</p>
                    </div>
                    <span className="text-xs font-bold text-[#7A1C3B]">
                      Base ₹{totals.basePrice}
                    </span>
                  </div>

                  {/* Shipping Region Selector for Resin */}
                  {spec.module === 'resin' && (
                    <div className="flex items-center justify-between gap-2 py-1 border-b border-[#EFE8E1]">
                      <span className="font-semibold text-[#6A5B60]">Delivery location:</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => patchSpec({ shippingRegion: 'tamil_nadu' })}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            (spec.shippingRegion || 'tamil_nadu') === 'tamil_nadu'
                              ? 'bg-[#7A1C3B] text-white'
                              : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                          }`}
                        >
                          Tamil Nadu
                        </button>
                        <button
                          type="button"
                          onClick={() => patchSpec({ shippingRegion: 'outside_tn' })}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            spec.shippingRegion === 'outside_tn'
                              ? 'bg-[#7A1C3B] text-white'
                              : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                          }`}
                        >
                          Outside TN
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Itemized Breakdown */}
                  <div className="space-y-1">
                    {totals.lineItems.map((li, idx) => (
                      <div key={idx} className="flex justify-between gap-2 text-[#1C1917]">
                        <span className="text-[#6A5B60]">{li.label}</span>
                        <span className="font-bold shrink-0">
                          {li.needsConfirmation
                            ? 'Confirmed by Givento.in'
                            : li.amount > 0
                            ? `₹${li.amount}`
                            : li.note || '₹0'}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Personalisation Text Preserved Verbatim */}
                  {(selectedProductDetails.length > 0 ||
                    spec.customNameText ||
                    spec.resinCustomText ||
                    spec.spotifyCodeText ||
                    spec.wishCardMessage ||
                    spec.hamperWishMessage ||
                    spec.wantPhoto) && (
                    <div className="pt-2 border-t border-[#EFE8E1] space-y-1 text-[11px] text-[#6A5B60]">
                      {selectedProductDetails.length > 0 && (
                        <p>
                          <strong>Products:</strong> {selectedProductDetails.join(', ')}
                        </p>
                      )}
                      {spec.wantPhoto && (
                        <p>
                          <strong>Photo:</strong> {spec.photoQty || 1} × {spec.photoSizeCm || 5} cm
                          (collected on WhatsApp)
                        </p>
                      )}
                      {spec.spotifyCodeText && (
                        <p>
                          <strong>Spotify Code:</strong> {spec.spotifyCodeText}
                        </p>
                      )}
                      {(spec.customNameText || spec.resinCustomText) && (
                        <p>
                          <strong>Exact Text:</strong> &ldquo;
                          {spec.customNameText || spec.resinCustomText}&rdquo;
                        </p>
                      )}
                      {(spec.wishCardMessage || spec.hamperWishMessage) && (
                        <p>
                          <strong>Wish Card Message:</strong> &ldquo;
                          {spec.wishCardMessage || spec.hamperWishMessage}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {totals.needsConfirmation && (
                    <p className="rounded-xl bg-[#FBF3E4] border border-[#C5A059]/40 px-2.5 py-1.5 text-[11px] font-bold text-[#7A1C3B]">
                      Price to be confirmed by Givento.in.
                    </p>
                  )}

                  {/* Budget Comparison & Edit Budget */}
                  <div className="pt-2 border-t border-[#EFE8E1] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#6A5B60]">Compare Budget (₹):</span>
                      <input
                        type="number"
                        min={0}
                        value={budgetText}
                        onChange={(e) => setBudgetText(e.target.value)}
                        placeholder="Optional"
                        className="w-24 rounded-lg border border-[#EFE8E1] bg-[#FAF7F2] px-2 py-1 text-xs text-right tabular-nums"
                      />
                    </div>
                    {effectiveSpec.budget && (
                      <p
                        className={`text-[11px] font-bold ${
                          totals.exceedsBudget ? 'text-[#B3261E]' : 'text-emerald-700'
                        }`}
                      >
                        {totals.exceedsBudget
                          ? `Exceeds your ₹${effectiveSpec.budget} budget by ₹${totals.budgetDifference}`
                          : `Within your ₹${effectiveSpec.budget} budget`}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#EFE8E1] flex justify-between items-center text-sm font-bold text-[#7A1C3B]">
                    <span>Final Estimated Total</span>
                    <span>₹{totals.total.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Required Final Summary Actions */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-white border border-[#EFE8E1] text-xs font-bold text-[#1C1917] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Customization</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-white border border-[#EFE8E1] text-xs font-bold text-[#1C1917] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restart Selection</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleAddToBag}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs font-bold cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add to Bag</span>
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#FBF3E4] text-[#7A1C3B] border border-[#C5A059]/40 text-xs font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Continue to WhatsApp</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Step Footer Navigation */}
          {step > 1 && step < 5 && (
            <div className="px-4 py-2.5 bg-white border-t border-[#EFE8E1] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#EFE8E1] text-xs font-bold text-[#1C1917] cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Back</span>
              </button>

              <button
                type="button"
                disabled={!canProceedNext}
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#7A1C3B] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                <span>{step === 4 ? 'View Summary' : 'Next'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Bottom Corner Custom Button (Exact icon kept, label changed to Custom) */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isOpen ? 'Close Custom studio' : 'Open Custom studio'}
        className="w-12 h-12 sm:w-auto sm:h-11 sm:px-4 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white shadow-lg border border-white/25 flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <>
            <MessageCircle className="w-5 h-5" />
            <span className="hidden sm:inline text-xs font-bold">Custom</span>
          </>
        )}
      </button>
    </div>
  );
}
