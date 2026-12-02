'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { Category, Product } from '../types';
import { BouquetGroup, BouquetItem, WrappingSheet } from '../types/bouquet';
import { useBasket } from '../context/BasketContext';
import { db, subscribeStoreUpdates } from '../lib/database';
import { DEFAULT_BOUQUET_ITEMS, DEFAULT_WRAPPING_SHEETS, BOUQUET_GROUPS } from '../data/sampleBouquetData';
import { CATEGORIES as DEFAULT_CATEGORIES, PRODUCTS as DEFAULT_PRODUCTS } from '../data/sampleData';
import {
  BOUQUET_MAX_PRODUCTS,
  computeCustomGiftTotals,
  CustomGiftType,
  getAutoBouquetTier,
  getHamperSizeTier,
  HAMPER_CHOCOLATE_CHOICES,
  HAMPER_SIZE_TIERS,
  OPTIONAL_DECOR_CHOICES,
  RESIN_CLOCK_STYLES,
  RESIN_FRAME_AND_CLOCK_SIZES,
  RESIN_KINDS,
  RESIN_PACKING_CHARGE,
  RESIN_WEBSITE_COLORS,
  ResinClockStyleOption,
  ResinKindId,
  ResinSizeOption,
} from '../lib/customGiftConfig';

const GIFT_TYPE_BUTTONS: Array<{ id: CustomGiftType; label: string }> = [
  { id: 'bouquet', label: 'Bouquet' },
  { id: 'hamper', label: 'Hamper' },
  { id: 'resin', label: 'Resin Art' },
];

export default function CustomGiftAiChat() {
  const pathname = usePathname();
  const router = useRouter();
  const { addCustomGiftToBasket } = useBasket();

  const [isOpen, setIsOpen] = useState(false);

  // Live catalog & previous bouquet store data
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [bouquetItems, setBouquetItems] = useState<BouquetItem[]>(DEFAULT_BOUQUET_ITEMS);
  const [wrappingSheets, setWrappingSheets] = useState<WrappingSheet[]>(DEFAULT_WRAPPING_SHEETS);

  useEffect(() => {
    let active = true;
    const syncStore = () => {
      Promise.all([
        db.getProducts(),
        db.getCategories(),
        db.getBouquetItems(),
        db.getWrappingSheets(),
      ])
        .then(([prods, cats, bItems, sheets]) => {
          if (!active) return;
          if (prods && prods.length > 0) setProducts(prods);
          if (cats && cats.length > 0) setCategories(cats);
          if (bItems && bItems.length > 0) setBouquetItems(bItems);
          if (sheets && sheets.length > 0) setWrappingSheets(sheets);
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

  // Wizard state
  const [step, setStep] = useState<number>(1);
  const [giftType, setGiftType] = useState<CustomGiftType | null>(null);

  // Bouquet selections (previous bouquet data)
  const [bouquetGroupFilter, setBouquetGroupFilter] = useState<'all' | BouquetGroup>('all');
  const [bouquetQtys, setBouquetQtys] = useState<Record<string, number>>({});
  const [selectedSheetId, setSelectedSheetId] = useState<string>('s1');

  // Hamper category drilldown + selections
  const [hamperTab, setHamperTab] = useState<'categories' | 'chocolates'>('categories');
  const [activeCategorySlug, setActiveCategorySlug] = useState<string | null>(null);
  const [hamperProductQtys, setHamperProductQtys] = useState<Record<string, number>>({});
  const [chocolateQtys, setChocolateQtys] = useState<Record<string, number>>({});
  const [hamperSizeId, setHamperSizeId] = useState<string>(HAMPER_SIZE_TIERS[1].id);

  // Shared Optional Decorations & Notes (Bouquet & Hamper)
  const [selectedDecorIds, setSelectedDecorIds] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState<string>('');

  // Resin selections
  const [resinKindId, setResinKindId] = useState<ResinKindId>('resin-keychain');
  const [resinSizeId, setResinSizeId] = useState<ResinSizeOption['id']>('sz-6');
  const [resinClockStyleId, setResinClockStyleId] =
    useState<ResinClockStyleOption['id']>('clk-classic');
  const [resinShapeId, setResinShapeId] = useState<string>('initial');
  const [resinColorId, setResinColorId] = useState<string>(RESIN_WEBSITE_COLORS[1].id);
  const [initialLetter, setInitialLetter] = useState<string>('A');

  const [addedFeedback, setAddedFeedback] = useState(false);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive !== false),
    [categories]
  );

  const inStockProducts = useMemo(
    () => products.filter((p) => p.inStock !== false),
    [products]
  );

  const availableSheets = useMemo(
    () => wrappingSheets.filter((s) => s.active !== false && s.stock > 0),
    [wrappingSheets]
  );

  const activeSheetObj = useMemo(
    () => availableSheets.find((s) => s.id === selectedSheetId) || availableSheets[0],
    [availableSheets, selectedSheetId]
  );

  const catalogPriceById = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => map.set(p.id, Number(p.price ?? p.priceFrom ?? 0)));
    return map;
  }, [products]);

  const bouquetPriceById = useMemo(() => {
    const map = new Map<string, number>();
    bouquetItems.forEach((b) => map.set(b.id, Number(b.price) || 0));
    return map;
  }, [bouquetItems]);

  const productsByCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    activeCategories.forEach((c) => map.set(c.slug, []));
    inStockProducts.forEach((p) => {
      const matched = activeCategories.find(
        (c) =>
          c.id === p.categoryId ||
          c.id === p.realmId ||
          c.slug === p.categoryId ||
          c.slug === p.realmId
      );
      if (matched) {
        const list = map.get(matched.slug) || [];
        list.push(p);
        map.set(matched.slug, list);
      }
    });
    return map;
  }, [activeCategories, inStockProducts]);

  const activeResinKind = useMemo(
    () => RESIN_KINDS.find((k) => k.id === resinKindId) || RESIN_KINDS[0],
    [resinKindId]
  );

  const selectedBouquetEntries = useMemo(
    () =>
      Object.entries(bouquetQtys)
        .filter(([, q]) => q > 0)
        .map(([id, quantity]) => ({ id, quantity })),
    [bouquetQtys]
  );

  const selectedHamperProductEntries = useMemo(
    () =>
      Object.entries(hamperProductQtys)
        .filter(([, q]) => q > 0)
        .map(([productId, quantity]) => ({ productId, quantity })),
    [hamperProductQtys]
  );

  const selectedChocolateEntries = useMemo(
    () =>
      Object.entries(chocolateQtys)
        .filter(([, q]) => q > 0)
        .map(([id, quantity]) => ({ id, quantity })),
    [chocolateQtys]
  );

  const bouquetItemCount = useMemo(
    () => selectedBouquetEntries.reduce((sum, x) => sum + x.quantity, 0),
    [selectedBouquetEntries]
  );

  const hamperProductCount = useMemo(
    () => selectedHamperProductEntries.reduce((sum, x) => sum + x.quantity, 0),
    [selectedHamperProductEntries]
  );

  const chocolateCount = useMemo(
    () => selectedChocolateEntries.reduce((sum, x) => sum + x.quantity, 0),
    [selectedChocolateEntries]
  );

  const hamperTier = useMemo(() => getHamperSizeTier(hamperSizeId), [hamperSizeId]);
  const bouquetTier = useMemo(() => getAutoBouquetTier(bouquetItemCount), [bouquetItemCount]);

  const currentSelectionSummary = useMemo(
    () => ({
      giftType: giftType || 'bouquet',
      bouquetItems: giftType === 'bouquet' ? selectedBouquetEntries : [],
      sheetId: giftType === 'bouquet' ? activeSheetObj?.id : undefined,
      selectedProducts: giftType === 'hamper' ? selectedHamperProductEntries : [],
      chocolates: giftType === 'hamper' ? selectedChocolateEntries : [],
      decorIds: giftType === 'resin' ? [] : selectedDecorIds,
      hamperSizeId: giftType === 'hamper' ? hamperSizeId : undefined,
      resinKindId: giftType === 'resin' ? resinKindId : undefined,
      resinSizeId:
        giftType === 'resin' && activeResinKind.needsFrameSize ? resinSizeId : undefined,
      resinClockStyleId:
        giftType === 'resin' && activeResinKind.needsClockStyle ? resinClockStyleId : undefined,
      resinShapeId: giftType === 'resin' ? resinShapeId : undefined,
      resinColorId: giftType === 'resin' ? resinColorId : undefined,
      initialLetter:
        giftType === 'resin' && resinShapeId === 'initial' ? initialLetter : undefined,
      customNote: customNote.trim() || undefined,
    }),
    [
      giftType,
      selectedBouquetEntries,
      activeSheetObj,
      selectedHamperProductEntries,
      selectedChocolateEntries,
      selectedDecorIds,
      hamperSizeId,
      resinKindId,
      activeResinKind,
      resinSizeId,
      resinClockStyleId,
      resinShapeId,
      resinColorId,
      initialLetter,
      customNote,
    ]
  );

  const liveTotals = useMemo(
    () => computeCustomGiftTotals(currentSelectionSummary, catalogPriceById, bouquetPriceById),
    [currentSelectionSummary, catalogPriceById, bouquetPriceById]
  );

  const filteredBouquetItems = useMemo(
    () =>
      bouquetItems.filter(
        (it) => it.stock > 0 && (bouquetGroupFilter === 'all' || it.group === bouquetGroupFilter)
      ),
    [bouquetItems, bouquetGroupFilter]
  );

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const totalSteps = giftType === 'bouquet' ? 4 : giftType ? 5 : 4;

  const handleSelectGiftType = (nextType: CustomGiftType) => {
    if (giftType !== nextType) {
      setBouquetQtys({});
      setHamperProductQtys({});
      setChocolateQtys({});
      setSelectedDecorIds([]);
      setActiveCategorySlug(null);
      setCustomNote('');
      setAddedFeedback(false);
    }
    setGiftType(nextType);
    setStep(2);
  };

  const handleReset = () => {
    setStep(1);
    setGiftType(null);
    setActiveCategorySlug(null);
    setBouquetQtys({});
    setHamperProductQtys({});
    setChocolateQtys({});
    setSelectedDecorIds([]);
    setCustomNote('');
    setAddedFeedback(false);
  };

  const handleSelectResinKind = (kindId: ResinKindId) => {
    setResinKindId(kindId);
    const kind = RESIN_KINDS.find((k) => k.id === kindId) || RESIN_KINDS[0];
    setResinShapeId(kind.shapes[0]?.id || 'classic');
    setStep(3);
  };

  const updateBouquetQty = (id: string, delta: number, maxStock: number) => {
    setBouquetQtys((prev) => {
      const cur = prev[id] || 0;
      const nextVal = Math.max(0, cur + delta);
      if (delta > 0 && (bouquetItemCount >= BOUQUET_MAX_PRODUCTS || nextVal > maxStock)) {
        return prev;
      }
      const next = { ...prev };
      if (nextVal === 0) delete next[id];
      else next[id] = nextVal;
      return next;
    });
  };

  const updateHamperProductQty = (productId: string, delta: number) => {
    setHamperProductQtys((prev) => {
      const cur = prev[productId] || 0;
      const nextVal = Math.max(0, cur + delta);
      if (delta > 0 && hamperProductCount + chocolateCount >= hamperTier.maxItems) {
        return prev;
      }
      const next = { ...prev };
      if (nextVal === 0) delete next[productId];
      else next[productId] = nextVal;
      return next;
    });
  };

  const updateChocolateQty = (chocId: string, delta: number) => {
    setChocolateQtys((prev) => {
      const cur = prev[chocId] || 0;
      const nextVal = Math.max(0, cur + delta);
      if (delta > 0 && hamperProductCount + chocolateCount >= hamperTier.maxItems) {
        return prev;
      }
      const next = { ...prev };
      if (nextVal === 0) delete next[chocId];
      else next[chocId] = nextVal;
      return next;
    });
  };

  const toggleDecor = (id: string) => {
    setSelectedDecorIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const canProceedNext =
    step === 1
      ? Boolean(giftType)
      : giftType === 'bouquet' && step === 2
      ? bouquetItemCount > 0
      : giftType === 'hamper' && step === 3
      ? hamperProductCount + chocolateCount > 0
      : true;

  const buildOrderSummaryText = () => {
    const decorNames = selectedDecorIds
      .map((id) => OPTIONAL_DECOR_CHOICES.find((d) => d.id === id)?.name || '')
      .filter(Boolean);

    const lines: string[] = [
      'Hello Givento.in! Here is my custom gift order:',
      `• Gift Type: ${
        giftType === 'bouquet'
          ? 'Bouquet'
          : giftType === 'hamper'
          ? 'Hamper'
          : activeResinKind.name
      }`,
    ];

    if (giftType === 'bouquet') {
      const bItemNames = selectedBouquetEntries
        .map(({ id, quantity }) => {
          const b = bouquetItems.find((x) => x.id === id);
          return b ? `${quantity}x ${b.name}` : '';
        })
        .filter(Boolean);
      lines.push(`• Auto Bouquet Size: ${liveTotals.sizeLabel} (₹${liveTotals.baseOrSizeFee})`);
      if (activeSheetObj) lines.push(`• Wrapping Sheet: ${activeSheetObj.name}`);
      if (bItemNames.length > 0) lines.push(`• Items: ${bItemNames.join(', ')}`);
      if (decorNames.length > 0) lines.push(`• Decorations: ${decorNames.join(', ')}`);
      lines.push(`• Packing Charge: ₹${liveTotals.packingCharge}`);
      lines.push(`• Working Charge: ₹${liveTotals.workingCharge}`);
    } else if (giftType === 'hamper') {
      const pNames = selectedHamperProductEntries
        .map(({ productId, quantity }) => {
          const p = products.find((x) => x.id === productId);
          return p ? `${quantity}x ${p.name}` : '';
        })
        .filter(Boolean);
      const cNames = selectedChocolateEntries
        .map(({ id, quantity }) => {
          const c = HAMPER_CHOCOLATE_CHOICES.find((x) => x.id === id);
          return c ? `${quantity}x ${c.name}` : '';
        })
        .filter(Boolean);
      lines.push(`• Box Size: ${hamperTier.label} (₹${hamperTier.boxPrice})`);
      if (pNames.length > 0) lines.push(`• Products: ${pNames.join(', ')}`);
      if (cNames.length > 0) lines.push(`• Chocolates: ${cNames.join(', ')}`);
      if (decorNames.length > 0) lines.push(`• Decorations: ${decorNames.join(', ')}`);
      lines.push(`• Packing Charge: ₹${liveTotals.packingCharge}`);
      lines.push(`• Working Charge: ₹${liveTotals.workingCharge}`);
    } else {
      const colorName = RESIN_WEBSITE_COLORS.find((c) => c.id === resinColorId)?.name;
      const shapeName = activeResinKind.shapes.find((s) => s.id === resinShapeId)?.name;
      const sizeObj = RESIN_FRAME_AND_CLOCK_SIZES.find((s) => s.id === resinSizeId);
      const clockStyle = RESIN_CLOCK_STYLES.find((c) => c.id === resinClockStyleId);
      if (activeResinKind.needsClockStyle && clockStyle) {
        lines.push(`• Clock Frame: ${clockStyle.name} (${clockStyle.subtitle})`);
      }
      if (activeResinKind.needsFrameSize && sizeObj) {
        lines.push(`• Frame Size: ${sizeObj.name}`);
      }
      if (shapeName) {
        lines.push(`• Shape: ${resinShapeId === 'initial' ? `Initial ${initialLetter}` : shapeName}`);
      }
      if (colorName) lines.push(`• Colour: ${colorName}`);
      lines.push(
        `• Resin Packaging: ${
          activeResinKind.needsPackaging ? `₹${RESIN_PACKING_CHARGE}` : 'Not required (₹0)'
        }`
      );
      if (liveTotals.workingCharge > 0) lines.push(`• Working Charge: ₹${liveTotals.workingCharge}`);
    }

    if (customNote.trim()) lines.push(`• Note: "${customNote.trim()}"`);
    lines.push(
      liveTotals.hasConfirmedByGivento
        ? `• Base Total: ₹${liveTotals.total} (+ Design charge confirmed by Givento.in)`
        : `• Total: ₹${liveTotals.total}`
    );
    return lines;
  };

  const handleAddToBag = () => {
    if (!giftType) return;
    const summaryLines = buildOrderSummaryText();
    const decorNames = selectedDecorIds
      .map((id) => OPTIONAL_DECOR_CHOICES.find((d) => d.id === id)?.name || '')
      .filter(Boolean);

    const key = [
      giftType,
      selectedSheetId,
      hamperSizeId,
      resinKindId,
      resinSizeId,
      resinClockStyleId,
      resinShapeId,
      resinColorId,
      initialLetter,
      selectedBouquetEntries.map((x) => `${x.id}:${x.quantity}`).join(','),
      selectedHamperProductEntries.map((x) => `${x.productId}:${x.quantity}`).join(','),
      selectedChocolateEntries.map((x) => `${x.id}:${x.quantity}`).join(','),
      selectedDecorIds.join('+'),
      customNote.trim(),
    ].join('|');

    const title =
      giftType === 'bouquet'
        ? `Custom Bouquet · ${bouquetTier.label}`
        : giftType === 'hamper'
        ? `Custom Hamper · ${hamperTier.label}`
        : activeResinKind.name;

    const image =
      giftType === 'bouquet'
        ? '/images/sunflower-bouquet.svg'
        : giftType === 'hamper'
        ? '/images/gift-for-her.svg'
        : resinKindId === 'resin-clock'
        ? '/images/resin-clock.svg'
        : '/images/resin-keychain.svg';

    const ok = addCustomGiftToBasket({
      key,
      name: title,
      description: summaryLines.slice(1, 4).join(' · '),
      image,
      totalPrice: liveTotals.total,
      hasConfirmedByGivento: liveTotals.hasConfirmedByGivento,
      spec: currentSelectionSummary,
      personalisation: {
        Summary: liveTotals.sizeLabel,
        ...(decorNames.length > 0 ? { Decorations: decorNames.join(', ') } : {}),
        ...(liveTotals.packingCharge > 0 ? { Packing: `₹${liveTotals.packingCharge}` } : {}),
        ...(liveTotals.workingCharge > 0 ? { Working: `₹${liveTotals.workingCharge}` } : {}),
        ...(customNote.trim() ? { Message: customNote.trim() } : {}),
      },
    });

    if (ok) {
      setAddedFeedback(true);
      setIsOpen(false);
      router.push('/cart');
    }
  };

  const whatsappUrl = `https://wa.me/919344013255?text=${encodeURIComponent(
    buildOrderSummaryText().join('\n')
  )}`;

  const activeCategoryObj = activeCategories.find((c) => c.slug === activeCategorySlug) || null;
  const activeCategoryProducts = activeCategorySlug
    ? productsByCategory.get(activeCategorySlug) || []
    : [];

  return (
    <div className="fixed bottom-20 right-3 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end">
      {/* Expanded Corner Chat Card */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Givento Custom Gift AI Chat"
          className="mb-3 w-[calc(100vw-24px)] sm:w-[390px] max-h-[76vh] bg-white rounded-3xl border border-[#EFE8E1] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Compact Chat Header */}
          <div className="px-4 py-3 bg-[#7A1C3B] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-[#FBF3E4] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight truncate">Givento Gift AI</p>
                <p className="text-[11px] text-white/80 leading-tight">
                  Step {step} of {totalSteps}
                  {giftType ? ` · Total ₹${liveTotals.total}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {giftType && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Restart chat"
                  className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI chat"
                className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Step Content */}
          <div className="p-4 overflow-y-auto space-y-3 bg-[#FAF7F2] flex-1">
            {/* STEP 1: Simple 3 Buttons */}
            {step === 1 && (
              <div className="space-y-3">
                <div className="bg-white border border-[#EFE8E1] rounded-2xl rounded-tl-xs px-3.5 py-2.5 text-xs text-[#1C1917]">
                  Hi! Choose what you would like to customise:
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {GIFT_TYPE_BUTTONS.map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => handleSelectGiftType(btn.id)}
                      className="w-full px-4 py-3 rounded-2xl border border-[#EFE8E1] bg-white hover:border-[#7A1C3B] hover:bg-[#F6E9EE]/60 text-left text-sm font-bold text-[#1C1917] flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span>{btn.label}</span>
                      <ArrowRight className="w-4 h-4 text-[#7A1C3B]" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* BOUQUET STEP 2: Previous Bouquet Data (Items) + Auto Size */}
            {giftType === 'bouquet' && step === 2 && (
              <div className="space-y-3">
                <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 space-y-1">
                  <p className="text-xs font-bold text-[#1C1917]">
                    Pick your bouquet items (up to 18)
                  </p>
                  <p className="text-[11px] text-[#7A1C3B] font-semibold">
                    {bouquetItemCount > 0
                      ? `Auto Size: ${bouquetTier.label} (${bouquetTier.rangeLabel}) · ₹${bouquetTier.sizePrice}`
                      : '1–3: ₹60 · 4–7: ₹80 · 8–12: ₹100 · 13–18: ₹130'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {BOUQUET_GROUPS.map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setBouquetGroupFilter(g.key)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                        bouquetGroupFilter === g.key
                          ? 'bg-[#7A1C3B] text-white'
                          : 'bg-white border border-[#EFE8E1] text-[#6A5B60]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                  {filteredBouquetItems.map((it) => {
                    const qty = bouquetQtys[it.id] || 0;
                    return (
                      <div
                        key={it.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 bg-white ${
                          qty > 0 ? 'border-[#7A1C3B]' : 'border-[#EFE8E1]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1C1917] truncate">{it.name}</p>
                          <p className="text-[11px] font-semibold text-[#7A1C3B]">₹{it.price}</p>
                        </div>

                        {qty > 0 ? (
                          <div className="inline-flex items-center rounded-full border border-[#7A1C3B] px-1">
                            <button
                              type="button"
                              onClick={() => updateBouquetQty(it.id, -1, it.stock)}
                              className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-1.5 text-xs font-bold text-[#1C1917]">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateBouquetQty(it.id, 1, it.stock)}
                              disabled={bouquetItemCount >= BOUQUET_MAX_PRODUCTS || qty >= it.stock}
                              className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] disabled:opacity-35 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateBouquetQty(it.id, 1, it.stock)}
                            disabled={bouquetItemCount >= BOUQUET_MAX_PRODUCTS}
                            className="px-3 py-1 rounded-full bg-[#7A1C3B] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* BOUQUET STEP 3: Previous Wrapping Sheets & Optional Decorations */}
            {giftType === 'bouquet' && step === 3 && (
              <div className="space-y-3">
                <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs space-y-0.5">
                  <p className="font-bold text-[#1C1917]">
                    {bouquetTier.label} Bouquet ({bouquetItemCount} items)
                  </p>
                  <p className="text-[11px] text-[#6A5B60]">
                    Size ₹{bouquetTier.sizePrice} · Packing ₹{bouquetTier.packingCharge} · Working ₹
                    {bouquetTier.workingCharge}
                  </p>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#1C1917] block mb-1.5">
                    Wrapping sheet
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {availableSheets.map((s) => {
                      const active = activeSheetObj?.id === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedSheetId(s.id)}
                          className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs cursor-pointer ${
                            active
                              ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                              : 'border-[#EFE8E1] bg-white'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded border border-black/15 shrink-0"
                            style={{ backgroundColor: s.base }}
                          />
                          <span className="font-semibold text-[#1C1917] truncate">{s.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#1C1917] block mb-1.5">
                    Add Optional Decorations
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {OPTIONAL_DECOR_CHOICES.map((d) => {
                      const checked = selectedDecorIds.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleDecor(d.id)}
                          className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs cursor-pointer ${
                            checked
                              ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                              : 'border-[#EFE8E1] bg-white'
                          }`}
                        >
                          <span className="font-semibold text-[#1C1917]">{d.name}</span>
                          <span className="font-bold text-[#7A1C3B]">+₹{d.price}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Card wish note (optional)"
                  className="w-full rounded-xl border border-[#EFE8E1] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#7A1C3B] focus:outline-none"
                />
              </div>
            )}

            {/* HAMPER STEP 2: Box Size */}
            {giftType === 'hamper' && step === 2 && (
              <div className="space-y-2.5">
                <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs text-[#1C1917]">
                  Select your hamper box size (₹15 packing included):
                </div>

                {HAMPER_SIZE_TIERS.map((tier) => {
                  const active = hamperSizeId === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        setHamperSizeId(tier.id);
                        setStep(3);
                      }}
                      className={`w-full text-left rounded-2xl border px-3.5 py-2.5 cursor-pointer ${
                        active ? 'border-[#7A1C3B] bg-[#F6E9EE]' : 'border-[#EFE8E1] bg-white'
                      }`}
                    >
                      <div className="flex justify-between text-xs font-bold text-[#1C1917]">
                        <span>{tier.label}</span>
                        <span className="text-[#7A1C3B]">₹{tier.boxPrice}</span>
                      </div>
                      <p className="text-[11px] text-[#6A5B60] mt-0.5">
                        {tier.description} Packing ₹{tier.packingCharge} · Working ₹{tier.workingCharge}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* HAMPER STEP 3: Pick Products from Givento.in Categories + Chocolates */}
            {giftType === 'hamper' && step === 3 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 bg-white border border-[#EFE8E1] rounded-2xl px-3 py-2 text-xs">
                  <span className="font-bold text-[#1C1917]">Pick Products from Givento.in</span>
                  <span className="font-bold text-[#7A1C3B]">
                    {hamperProductCount + chocolateCount}/{hamperTier.maxItems}
                  </span>
                </div>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setHamperTab('categories');
                      setActiveCategorySlug(null);
                    }}
                    className={`flex-1 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      hamperTab === 'categories'
                        ? 'bg-[#7A1C3B] text-white'
                        : 'bg-white border border-[#EFE8E1] text-[#6A5B60]'
                    }`}
                  >
                    Categories
                  </button>
                  <button
                    type="button"
                    onClick={() => setHamperTab('chocolates')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      hamperTab === 'chocolates'
                        ? 'bg-[#7A1C3B] text-white'
                        : 'bg-white border border-[#EFE8E1] text-[#6A5B60]'
                    }`}
                  >
                    Chocolates ({chocolateCount})
                  </button>
                </div>

                {hamperTab === 'categories' ? (
                  activeCategoryObj ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setActiveCategorySlug(null)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A1C3B] cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>Back to Categories ({activeCategoryObj.name})</span>
                      </button>

                      <div className="space-y-1.5 max-h-[230px] overflow-y-auto pr-0.5">
                        {activeCategoryProducts.map((p) => {
                          const qty = hamperProductQtys[p.id] || 0;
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
                                {p.shortDescription && (
                                  <p className="text-[10px] text-[#6A5B60] truncate">
                                    {p.shortDescription}
                                  </p>
                                )}
                                <p className="text-[11px] font-bold text-[#7A1C3B]">
                                  {price > 0 ? `₹${price}` : 'Ask price'}
                                </p>
                              </div>

                              {qty > 0 ? (
                                <div className="inline-flex items-center rounded-full border border-[#7A1C3B] px-1">
                                  <button
                                    type="button"
                                    onClick={() => updateHamperProductQty(p.id, -1)}
                                    className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="px-1.5 text-xs font-bold">{qty}</span>
                                  <button
                                    type="button"
                                    onClick={() => updateHamperProductQty(p.id, 1)}
                                    disabled={hamperProductCount + chocolateCount >= hamperTier.maxItems}
                                    className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] disabled:opacity-35 cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => updateHamperProductQty(p.id, 1)}
                                  disabled={hamperProductCount + chocolateCount >= hamperTier.maxItems}
                                  className="px-3 py-1 rounded-full bg-[#7A1C3B] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Add
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 max-h-[240px] overflow-y-auto">
                      {activeCategories.map((c) => {
                        const list = productsByCategory.get(c.slug) || [];
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setActiveCategorySlug(c.slug)}
                            className="text-left rounded-xl border border-[#EFE8E1] bg-white hover:border-[#7A1C3B] px-3 py-2 cursor-pointer"
                          >
                            <p className="text-xs font-bold text-[#1C1917] truncate">{c.name}</p>
                            <p className="text-[10px] text-[#6A5B60]">{list.length} items →</p>
                          </button>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <div className="space-y-1.5 max-h-[230px] overflow-y-auto">
                    {HAMPER_CHOCOLATE_CHOICES.map((ch) => {
                      const qty = chocolateQtys[ch.id] || 0;
                      return (
                        <div
                          key={ch.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 bg-white ${
                            qty > 0 ? 'border-[#7A1C3B]' : 'border-[#EFE8E1]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1C1917]">{ch.name}</p>
                            <p className="text-[10px] text-[#6A5B60] truncate">{ch.description}</p>
                            <p className="text-[11px] font-bold text-[#7A1C3B]">₹{ch.price}</p>
                          </div>

                          {qty > 0 ? (
                            <div className="inline-flex items-center rounded-full border border-[#7A1C3B] px-1">
                              <button
                                type="button"
                                onClick={() => updateChocolateQty(ch.id, -1)}
                                className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-1.5 text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                onClick={() => updateChocolateQty(ch.id, 1)}
                                disabled={hamperProductCount + chocolateCount >= hamperTier.maxItems}
                                className="w-6 h-6 flex items-center justify-center text-[#7A1C3B] disabled:opacity-35 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => updateChocolateQty(ch.id, 1)}
                              disabled={hamperProductCount + chocolateCount >= hamperTier.maxItems}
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
            )}

            {/* HAMPER STEP 4: Optional Decorations */}
            {giftType === 'hamper' && step === 4 && (
              <div className="space-y-3">
                <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1C1917]">
                  Add Optional Decorations
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {OPTIONAL_DECOR_CHOICES.map((d) => {
                    const checked = selectedDecorIds.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => toggleDecor(d.id)}
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs cursor-pointer ${
                          checked ? 'border-[#7A1C3B] bg-[#F6E9EE]' : 'border-[#EFE8E1] bg-white'
                        }`}
                      >
                        <span className="font-semibold text-[#1C1917]">{d.name}</span>
                        <span className="font-bold text-[#7A1C3B]">+₹{d.price}</span>
                      </button>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Card wish note (optional)"
                  className="w-full rounded-xl border border-[#EFE8E1] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#7A1C3B] focus:outline-none"
                />
              </div>
            )}

            {/* RESIN STEP 2: 5 Simple Buttons */}
            {giftType === 'resin' && step === 2 && (
              <div className="space-y-2.5">
                <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1C1917]">
                  Choose your resin art
                </div>

                <div className="space-y-1.5">
                  {RESIN_KINDS.map((kind) => {
                    const active = resinKindId === kind.id;
                    return (
                      <button
                        key={kind.id}
                        type="button"
                        onClick={() => handleSelectResinKind(kind.id)}
                        className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
                          active
                            ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                            : 'border-[#EFE8E1] bg-white text-[#1C1917] hover:border-[#7A1C3B]/50'
                        }`}
                      >
                        <span>{kind.name}</span>
                        <span className="text-[#7A1C3B]">
                          {kind.id === 'resin-clock' ? 'Base ₹200' : `₹${kind.basePrice}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* RESIN STEP 3: Shape / Size / Clock Design & Website Colors */}
            {giftType === 'resin' && step === 3 && (
              <div className="space-y-3">
                {activeResinKind.needsClockStyle && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#1C1917] block">
                      Clock Base Price: ₹200
                    </span>
                    {RESIN_CLOCK_STYLES.map((clk) => (
                      <button
                        key={clk.id}
                        type="button"
                        onClick={() => setResinClockStyleId(clk.id)}
                        className={`w-full text-left rounded-xl border px-3 py-2 text-xs cursor-pointer ${
                          resinClockStyleId === clk.id
                            ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                            : 'border-[#EFE8E1] bg-white'
                        }`}
                      >
                        <p className="font-bold text-[#1C1917]">{clk.name}</p>
                        <p className="text-[11px] text-[#7A1C3B]">{clk.subtitle}</p>
                      </button>
                    ))}
                  </div>
                )}

                {activeResinKind.needsFrameSize && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#1C1917] block">
                      {activeResinKind.id === 'resin-clock' ? 'Clock Frame Size' : 'Resin Frame Size'}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {RESIN_FRAME_AND_CLOCK_SIZES.map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => setResinSizeId(sz.id)}
                          className={`rounded-xl border px-2.5 py-2 text-left text-[11px] cursor-pointer ${
                            resinSizeId === sz.id
                              ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                              : 'border-[#EFE8E1] bg-white'
                          }`}
                        >
                          <p className="font-bold text-[#1C1917]">{sz.name}</p>
                          <p className="text-[#7A1C3B]">Working ₹{sz.workingCharge}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeResinKind.shapes.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#1C1917] block">Shape</span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeResinKind.shapes.map((shp) => (
                        <button
                          key={shp.id}
                          type="button"
                          onClick={() => setResinShapeId(shp.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                            resinShapeId === shp.id
                              ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                              : 'border-[#EFE8E1] bg-white text-[#1C1917]'
                          }`}
                        >
                          {shp.name}
                        </button>
                      ))}
                    </div>

                    {resinShapeId === 'initial' && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setInitialLetter(ch)}
                            className={`w-6 h-6 rounded text-[11px] font-bold cursor-pointer ${
                              initialLetter === ch
                                ? 'bg-[#7A1C3B] text-white'
                                : 'bg-white border border-[#EFE8E1] text-[#1C1917]'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#1C1917] block">Colour</span>
                  <div className="flex flex-wrap gap-1.5">
                    {RESIN_WEBSITE_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setResinColorId(c.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                          resinColorId === c.id
                            ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                            : 'border-[#EFE8E1] bg-white'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: c.swatch }}
                        />
                        <span>{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* RESIN STEP 4: Notice, Packaging & Note */}
            {giftType === 'resin' && step === 4 && (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#C5A059]/40 bg-[#FBF3E4] px-3 py-2 text-xs text-[#1C1917]">
                  <strong>Printing Notice:</strong> Printing is available only in <strong>BLACK</strong> colour.
                </div>

                <div className="rounded-xl border border-[#EFE8E1] bg-white px-3 py-2 text-xs text-[#1C1917]">
                  <strong>Resin Packaging:</strong>{' '}
                  {activeResinKind.needsPackaging
                    ? `₹${RESIN_PACKING_CHARGE} (for Frame & Clock)`
                    : 'Not needed'}
                </div>

                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Name or text to embed (optional)"
                  className="w-full rounded-xl border border-[#EFE8E1] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#7A1C3B] focus:outline-none"
                />
              </div>
            )}

            {/* FINAL SUMMARY STEP */}
            {((giftType === 'bouquet' && step === 4) ||
              ((giftType === 'hamper' || giftType === 'resin') && step === 5)) && (
              <div className="space-y-3">
                <div className="rounded-2xl border border-[#EFE8E1] bg-white p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between font-bold text-[#1C1917]">
                    <span>
                      {giftType === 'bouquet'
                        ? `Auto Size (${bouquetTier.label})`
                        : giftType === 'hamper'
                        ? `Box (${hamperTier.label})`
                        : activeResinKind.name}
                    </span>
                    <span>₹{liveTotals.baseOrSizeFee}</span>
                  </div>

                  {liveTotals.productsSubtotal > 0 && (
                    <div className="flex justify-between text-[#6A5B60]">
                      <span>Items</span>
                      <span>₹{liveTotals.productsSubtotal}</span>
                    </div>
                  )}

                  {liveTotals.chocolatesSubtotal > 0 && (
                    <div className="flex justify-between text-[#6A5B60]">
                      <span>Chocolates</span>
                      <span>₹{liveTotals.chocolatesSubtotal}</span>
                    </div>
                  )}

                  {liveTotals.decorSubtotal > 0 && (
                    <div className="flex justify-between text-[#6A5B60]">
                      <span>Decorations</span>
                      <span>₹{liveTotals.decorSubtotal}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#6A5B60]">
                    <span>Packing Charge</span>
                    <span>{liveTotals.packingCharge > 0 ? `₹${liveTotals.packingCharge}` : '₹0'}</span>
                  </div>

                  {liveTotals.workingCharge > 0 && (
                    <div className="flex justify-between text-[#6A5B60]">
                      <span>Working Charge</span>
                      <span>₹{liveTotals.workingCharge}</span>
                    </div>
                  )}

                  {liveTotals.hasConfirmedByGivento && (
                    <p className="text-[11px] font-semibold text-[#7A1C3B] pt-1">
                      Design charge confirmed by Givento.in
                    </p>
                  )}

                  <div className="pt-2 border-t border-[#EFE8E1] flex justify-between font-bold text-sm text-[#7A1C3B]">
                    <span>Total</span>
                    <span>₹{liveTotals.total.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleAddToBag}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs font-bold cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{addedFeedback ? 'Added' : 'Add to Bag'}</span>
                  </button>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-[#FBF3E4] text-[#7A1C3B] border border-[#C5A059]/40 text-xs font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Step Footer Navigation */}
          {step > 1 && (
            <div className="px-4 py-2.5 bg-white border-t border-[#EFE8E1] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveCategorySlug(null);
                  setStep((s) => Math.max(1, s - 1));
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#EFE8E1] text-xs font-bold text-[#1C1917] cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Back</span>
              </button>

              {step < totalSteps ? (
                <button
                  type="button"
                  disabled={!canProceedNext}
                  onClick={() => {
                    setActiveCategorySlug(null);
                    setStep((s) => Math.min(totalSteps, s + 1));
                  }}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#7A1C3B] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A1C3B]">
                  <Check className="w-3.5 h-3.5" />
                  <span>Ready</span>
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating Bottom Corner AI Icon Button */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isOpen ? 'Close AI chat' : 'Open AI gift chat'}
        className="w-12 h-12 sm:w-auto sm:h-11 sm:px-4 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white shadow-lg border border-white/25 flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <>
            <MessageCircle className="w-5 h-5" />
            <span className="hidden sm:inline text-xs font-bold">Gift AI Chat</span>
          </>
        )}
      </button>
    </div>
  );
}
