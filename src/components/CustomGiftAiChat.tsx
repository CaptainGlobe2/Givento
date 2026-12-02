'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Layers,
  MessageCircle,
  Minus,
  Package,
  Palette,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { Category, Product } from '../types';
import { useBasket } from '../context/BasketContext';
import { db, subscribeStoreUpdates } from '../lib/database';
import {
  BOUQUET_MAX_PRODUCTS,
  BOUQUET_WRAP_COLORS,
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

interface CustomGiftAiChatProps {
  products: Product[];
  categories: Category[];
}

const GIFT_TYPE_CARDS: Array<{
  id: CustomGiftType;
  title: string;
  description: string;
  badge: string;
}> = [
  {
    id: 'bouquet',
    title: 'Custom Bouquet',
    description:
      'Pick products from our categories, auto-size your wrap tier, and add optional decorations.',
    badge: 'Auto-Sized Wrap',
  },
  {
    id: 'hamper',
    title: 'Custom Hamper',
    description:
      'Build a keepsake gift box with Givento products, chocolates, and ribbon finishes.',
    badge: 'Box + Chocolates',
  },
  {
    id: 'resin',
    title: 'Custom Resin Art',
    description:
      'Design resin keychains, bookmarks, fridge magnets, frames, or custom wall clocks.',
    badge: 'Hand-Poured',
  },
];

export default function CustomGiftAiChat({
  products: initialProducts,
  categories: initialCategories,
}: CustomGiftAiChatProps) {
  const router = useRouter();
  const { addCustomGiftToBasket } = useBasket();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);

  useEffect(() => {
    let active = true;
    const syncStore = () => {
      Promise.all([db.getProducts(), db.getCategories()])
        .then(([prods, cats]) => {
          if (!active) return;
          if (prods && prods.length > 0) setProducts(prods);
          if (cats && cats.length > 0) setCategories(cats);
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

  // Wizard step state: Step 1 = Gift Type; 2..totalSteps adapt per giftType
  const [step, setStep] = useState<number>(1);
  const [giftType, setGiftType] = useState<CustomGiftType | null>(null);

  // Category drill-down state ("Pick Products from Givento.in Categories")
  const [activeCategorySlug, setActiveCategorySlug] = useState<string | null>(null);
  const [hamperSourceTab, setHamperSourceTab] = useState<'categories' | 'chocolates'>('categories');

  // Product & chocolate selections
  const [productQtys, setProductQtys] = useState<Record<string, number>>({});
  const [chocolateQtys, setChocolateQtys] = useState<Record<string, number>>({});

  // Bouquet & Hamper options
  const [wrapColorId, setWrapColorId] = useState<string>(BOUQUET_WRAP_COLORS[0].id);
  const [hamperSizeId, setHamperSizeId] = useState<string>(HAMPER_SIZE_TIERS[1].id);
  const [selectedDecorIds, setSelectedDecorIds] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState<string>('');

  // Resin options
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

  const catalogPriceById = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      map.set(p.id, Number(p.price ?? p.priceFrom ?? 0));
    });
    return map;
  }, [products]);

  const productsByCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    activeCategories.forEach((c) => map.set(c.slug, []));
    inStockProducts.forEach((p) => {
      const matchedCat = activeCategories.find(
        (c) =>
          c.id === p.categoryId ||
          c.id === p.realmId ||
          c.slug === p.categoryId ||
          c.slug === p.realmId
      );
      if (matchedCat) {
        const list = map.get(matchedCat.slug) || [];
        list.push(p);
        map.set(matchedCat.slug, list);
      }
    });
    return map;
  }, [activeCategories, inStockProducts]);

  const activeResinKind = useMemo(
    () => RESIN_KINDS.find((k) => k.id === resinKindId) || RESIN_KINDS[0],
    [resinKindId]
  );

  const selectedProductEntries = useMemo(
    () =>
      Object.entries(productQtys)
        .filter(([, q]) => q > 0)
        .map(([productId, quantity]) => ({ productId, quantity })),
    [productQtys]
  );

  const selectedChocolateEntries = useMemo(
    () =>
      Object.entries(chocolateQtys)
        .filter(([, q]) => q > 0)
        .map(([id, quantity]) => ({ id, quantity })),
    [chocolateQtys]
  );

  const totalSelectedProductCount = useMemo(
    () => selectedProductEntries.reduce((sum, l) => sum + l.quantity, 0),
    [selectedProductEntries]
  );

  const totalSelectedChocolateCount = useMemo(
    () => selectedChocolateEntries.reduce((sum, l) => sum + l.quantity, 0),
    [selectedChocolateEntries]
  );

  const hamperTier = useMemo(() => getHamperSizeTier(hamperSizeId), [hamperSizeId]);
  const bouquetTier = useMemo(
    () => getAutoBouquetTier(totalSelectedProductCount),
    [totalSelectedProductCount]
  );

  const currentSelectionSummary = useMemo(
    () => ({
      giftType: giftType || 'bouquet',
      selectedProducts: selectedProductEntries,
      chocolates: giftType === 'hamper' ? selectedChocolateEntries : [],
      decorIds: giftType === 'resin' ? [] : selectedDecorIds,
      wrapColorId: giftType === 'bouquet' ? wrapColorId : undefined,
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
      selectedProductEntries,
      selectedChocolateEntries,
      selectedDecorIds,
      wrapColorId,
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
    () => computeCustomGiftTotals(currentSelectionSummary, catalogPriceById),
    [currentSelectionSummary, catalogPriceById]
  );

  const totalSteps = giftType === 'bouquet' ? 4 : giftType ? 5 : 4;

  const handleSelectGiftType = (nextType: CustomGiftType) => {
    if (giftType !== nextType) {
      setProductQtys({});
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
    setProductQtys({});
    setChocolateQtys({});
    setSelectedDecorIds([]);
    setCustomNote('');
    setAddedFeedback(false);
  };

  const handleSelectResinKind = (kindId: ResinKindId) => {
    setResinKindId(kindId);
    const kind = RESIN_KINDS.find((k) => k.id === kindId) || RESIN_KINDS[0];
    setResinShapeId(kind.shapes[0]?.id || 'classic');
  };

  const updateProductQty = (productId: string, delta: number) => {
    setProductQtys((prev) => {
      const current = prev[productId] || 0;
      const nextQty = Math.max(0, current + delta);
      if (delta > 0) {
        if (giftType === 'bouquet' && totalSelectedProductCount >= BOUQUET_MAX_PRODUCTS) {
          return prev;
        }
        if (
          giftType === 'hamper' &&
          totalSelectedProductCount + totalSelectedChocolateCount >= hamperTier.maxItems
        ) {
          return prev;
        }
      }
      const next = { ...prev };
      if (nextQty === 0) delete next[productId];
      else next[productId] = nextQty;
      return next;
    });
  };

  const updateChocolateQty = (chocId: string, delta: number) => {
    setChocolateQtys((prev) => {
      const current = prev[chocId] || 0;
      const nextQty = Math.max(0, current + delta);
      if (
        delta > 0 &&
        giftType === 'hamper' &&
        totalSelectedProductCount + totalSelectedChocolateCount >= hamperTier.maxItems
      ) {
        return prev;
      }
      const next = { ...prev };
      if (nextQty === 0) delete next[chocId];
      else next[chocId] = nextQty;
      return next;
    });
  };

  const toggleDecor = (decorId: string) => {
    setSelectedDecorIds((prev) =>
      prev.includes(decorId) ? prev.filter((x) => x !== decorId) : [...prev, decorId]
    );
  };

  const canProceedNext = useMemo(() => {
    if (step === 1) return Boolean(giftType);
    if (giftType === 'bouquet' && step === 2) return totalSelectedProductCount > 0;
    if (giftType === 'hamper' && step === 3) {
      return totalSelectedProductCount + totalSelectedChocolateCount > 0;
    }
    return true;
  }, [step, giftType, totalSelectedProductCount, totalSelectedChocolateCount]);

  const buildOrderSummaryText = () => {
    const productLines = selectedProductEntries
      .map(({ productId, quantity }) => {
        const p = products.find((x) => x.id === productId);
        return p ? `${quantity}x ${p.name}` : '';
      })
      .filter(Boolean);

    const chocLines = selectedChocolateEntries
      .map(({ id, quantity }) => {
        const c = HAMPER_CHOCOLATE_CHOICES.find((x) => x.id === id);
        return c ? `${quantity}x ${c.name}` : '';
      })
      .filter(Boolean);

    const decorLines = selectedDecorIds
      .map((id) => OPTIONAL_DECOR_CHOICES.find((d) => d.id === id)?.name || '')
      .filter(Boolean);

    const lines: string[] = [
      `Hello Givento.in! Here is my custom gift request:`,
      `• Gift Type: ${
        giftType === 'bouquet'
          ? 'Custom Bouquet'
          : giftType === 'hamper'
          ? 'Custom Hamper'
          : activeResinKind.name
      }`,
    ];

    if (giftType === 'bouquet') {
      const wrap = BOUQUET_WRAP_COLORS.find((w) => w.id === wrapColorId)?.name;
      lines.push(`• Auto Bouquet Size: ${liveTotals.sizeLabel} (₹${liveTotals.baseOrSizeFee})`);
      if (wrap) lines.push(`• Wrap Style: ${wrap}`);
      if (productLines.length > 0) lines.push(`• Products: ${productLines.join(', ')}`);
      if (decorLines.length > 0) lines.push(`• Optional Decorations: ${decorLines.join(', ')}`);
      lines.push(`• Packing Charge: ₹${liveTotals.packingCharge}`);
      lines.push(`• Working Charge: ₹${liveTotals.workingCharge}`);
    } else if (giftType === 'hamper') {
      lines.push(`• Hamper Box: ${hamperTier.label} (₹${hamperTier.boxPrice})`);
      if (productLines.length > 0) lines.push(`• Products: ${productLines.join(', ')}`);
      if (chocLines.length > 0) lines.push(`• Chocolates: ${chocLines.join(', ')}`);
      if (decorLines.length > 0) lines.push(`• Optional Decorations: ${decorLines.join(', ')}`);
      lines.push(`• Packing Charge: ₹${liveTotals.packingCharge}`);
      lines.push(`• Working Charge: ₹${liveTotals.workingCharge}`);
    } else {
      const colorName = RESIN_WEBSITE_COLORS.find((c) => c.id === resinColorId)?.name;
      const shapeName = activeResinKind.shapes.find((s) => s.id === resinShapeId)?.name;
      const sizeObj = RESIN_FRAME_AND_CLOCK_SIZES.find((s) => s.id === resinSizeId);
      const clockStyle = RESIN_CLOCK_STYLES.find((c) => c.id === resinClockStyleId);
      if (activeResinKind.needsClockStyle && clockStyle) {
        lines.push(`• Clock Frame Style: ${clockStyle.name} (${clockStyle.subtitle})`);
      }
      if (activeResinKind.needsFrameSize && sizeObj) {
        lines.push(`• Frame Size: ${sizeObj.name}`);
      }
      if (shapeName) {
        lines.push(
          `• Shape: ${resinShapeId === 'initial' ? `Initial ${initialLetter}` : shapeName}`
        );
      }
      if (colorName) lines.push(`• Colour Theme: ${colorName}`);
      lines.push(
        `• Resin Packaging: ${
          activeResinKind.needsPackaging ? `₹${RESIN_PACKING_CHARGE}` : 'Not required (₹0)'
        }`
      );
      if (liveTotals.workingCharge > 0) {
        lines.push(`• Working Charge: ₹${liveTotals.workingCharge}`);
      }
    }

    if (customNote.trim()) {
      lines.push(`• Custom Message / Text: "${customNote.trim()}"`);
    }
    lines.push(
      liveTotals.hasConfirmedByGivento
        ? `• Estimated Base Total: ₹${liveTotals.total} (+ Design charge confirmed by Givento.in)`
        : `• Total Amount: ₹${liveTotals.total}`
    );

    return lines;
  };

  const handleAddToBag = () => {
    if (!giftType) return;
    const summaryLines = buildOrderSummaryText();
    const productNames = selectedProductEntries
      .map(({ productId, quantity }) => {
        const p = products.find((x) => x.id === productId);
        return p ? `${quantity}x ${p.name}` : '';
      })
      .filter(Boolean);
    const chocNames = selectedChocolateEntries
      .map(({ id, quantity }) => {
        const c = HAMPER_CHOCOLATE_CHOICES.find((x) => x.id === id);
        return c ? `${quantity}x ${c.name}` : '';
      })
      .filter(Boolean);
    const decorNames = selectedDecorIds
      .map((id) => OPTIONAL_DECOR_CHOICES.find((d) => d.id === id)?.name || '')
      .filter(Boolean);

    const personalisation: Record<string, string> = {
      Summary: liveTotals.sizeLabel,
      ...(productNames.length > 0 ? { Products: productNames.join(', ') } : {}),
      ...(chocNames.length > 0 ? { Chocolates: chocNames.join(', ') } : {}),
      ...(decorNames.length > 0 ? { Decorations: decorNames.join(', ') } : {}),
      ...(liveTotals.packingCharge > 0 ? { Packing: `₹${liveTotals.packingCharge}` } : {}),
      ...(liveTotals.workingCharge > 0 ? { Working: `₹${liveTotals.workingCharge}` } : {}),
      ...(customNote.trim() ? { Message: customNote.trim() } : {}),
    };

    const key = [
      giftType,
      hamperSizeId,
      resinKindId,
      resinSizeId,
      resinClockStyleId,
      resinShapeId,
      resinColorId,
      wrapColorId,
      initialLetter,
      selectedProductEntries.map((x) => `${x.productId}:${x.quantity}`).join(','),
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
      personalisation,
    });

    if (ok) {
      setAddedFeedback(true);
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

  const renderCategoryDrilldown = (mode: 'bouquet' | 'hamper') => {
    const cap = mode === 'bouquet' ? BOUQUET_MAX_PRODUCTS : hamperTier.maxItems;
    const used =
      mode === 'bouquet'
        ? totalSelectedProductCount
        : totalSelectedProductCount + totalSelectedChocolateCount;

    if (activeCategoryObj) {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveCategorySlug(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A1C3B] hover:text-[#5A1230] px-3 py-1.5 rounded-full bg-[#F6E9EE] border border-[#EFE8E1] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Categories</span>
            </button>
            <span className="text-xs font-semibold text-[#6A5B60]">
              {activeCategoryObj.name} · Selected {used}/{cap}
            </span>
          </div>

          {activeCategoryProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#EFE8E1] bg-[#FAF7F2] p-5 text-center text-xs text-[#6A5B60]">
              No active products in this category right now. Pick another category to mix items.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
              {activeCategoryProducts.map((p) => {
                const qty = productQtys[p.id] || 0;
                const price = Number(p.price ?? p.priceFrom ?? 0);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-colors ${
                      qty > 0
                        ? 'border-[#7A1C3B] bg-[#F6E9EE]/60'
                        : 'border-[#EFE8E1] bg-white hover:border-[#D5CCC3]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={p.images?.[0] || '/images/sunflower-bouquet.svg'}
                        alt={p.name}
                        className="w-11 h-11 rounded-xl object-cover border border-[#EFE8E1] bg-[#FAF7F2] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#1C1917] truncate">
                          {p.name}
                        </p>
                        {p.shortDescription && (
                          <p className="text-[11px] text-[#6A5B60] truncate">
                            {p.shortDescription}
                          </p>
                        )}
                        <p className="text-xs font-bold text-[#7A1C3B] mt-0.5 tabular-nums">
                          {price > 0 ? `₹${price}` : 'Price on Request'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {qty > 0 ? (
                        <div className="inline-flex items-center rounded-full border border-[#7A1C3B] bg-white px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => updateProductQty(p.id, -1)}
                            aria-label={`Remove one ${p.name}`}
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[#7A1C3B] hover:bg-[#F6E9EE] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold text-[#1C1917] tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateProductQty(p.id, 1)}
                            disabled={used >= cap}
                            aria-label={`Add one ${p.name}`}
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[#7A1C3B] hover:bg-[#F6E9EE] disabled:opacity-35 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateProductQty(p.id, 1)}
                          disabled={used >= cap}
                          className="px-3 py-1.5 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {activeCategories.map((cat) => {
          const catProds = productsByCategory.get(cat.slug) || [];
          const pickedInCat = catProds.reduce((s, p) => s + (productQtys[p.id] || 0), 0);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategorySlug(cat.slug)}
              className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                pickedInCat > 0
                  ? 'border-[#7A1C3B] bg-[#F6E9EE]/60'
                  : 'border-[#EFE8E1] bg-white hover:border-[#7A1C3B]/50 hover:bg-[#FAF7F2]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs sm:text-sm font-bold text-[#1C1917] truncate">
                  {cat.name}
                </span>
                {pickedInCat > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#7A1C3B] text-white text-[10px] font-bold">
                    {pickedInCat}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#6A5B60]">
                {catProds.length} {catProds.length === 1 ? 'product' : 'products'} →
              </p>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <section
      id="custom-ai-chat"
      aria-label="Custom Gift Assistant"
      className="py-10 sm:py-12 px-4 sm:px-6 bg-[#FAF7F2] border-t border-[#EFE8E1]"
    >
      <div className="max-w-[920px] mx-auto">
        {/* Compact Clean Studio Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A1C3B] bg-[#F6E9EE] px-3 py-1 rounded-full border border-[#FADDE3]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Givento Custom Gift Assistant</span>
            </span>
            <h2 className="font-display font-normal text-2xl sm:text-3xl text-[#1C1917] mt-2">
              Build your custom gift step by step
            </h2>
            <p className="text-xs sm:text-sm text-[#6A5B60] mt-1">
              Answer one short question at a time to calculate clear studio pricing and order smoothly.
            </p>
          </div>

          {giftType && (
            <button
              type="button"
              onClick={handleReset}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-[#6A5B60] bg-white border border-[#EFE8E1] hover:text-[#7A1C3B] hover:border-[#7A1C3B]/40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Start Over</span>
            </button>
          )}
        </div>

        {/* Single-View Step Card */}
        <div className="bg-white rounded-3xl border border-[#EFE8E1] shadow-sm overflow-hidden">
          {/* Progress Bar Header */}
          <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#EFE8E1] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#7A1C3B]">
              <span>
                Step {step} of {totalSteps}
              </span>
              {giftType && (
                <>
                  <span className="text-[#D5CCC3]">·</span>
                  <span className="text-[#1C1917] capitalize">{giftType}</span>
                </>
              )}
            </div>

            {giftType && (
              <div className="text-xs font-bold text-[#1C1917] tabular-nums">
                Est. Total:{' '}
                <span className="text-[#7A1C3B]">
                  ₹{liveTotals.total.toLocaleString('en-IN')}
                </span>
                {liveTotals.hasConfirmedByGivento && (
                  <span className="ml-1 text-[10px] font-medium text-[#6A5B60]">
                    (+ Design charge)
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Step Body — One Focused Screen At A Time */}
          <div className="p-5 sm:p-7 space-y-5">
            {/* STEP 1: GIFT TYPE */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                    What custom gift would you like to create?
                  </h3>
                  <p className="text-xs text-[#6A5B60] mt-0.5">
                    Select one option to move to the next step.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {GIFT_TYPE_CARDS.map((card) => {
                    const selected = giftType === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => handleSelectGiftType(card.id)}
                        className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                          selected
                            ? 'border-[#7A1C3B] bg-[#F6E9EE]/70 shadow-xs'
                            : 'border-[#EFE8E1] bg-[#FAF7F2]/60 hover:border-[#7A1C3B]/50 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FBF3E4] text-[#7A1C3B] border border-[#C5A059]/30">
                            {card.badge}
                          </span>
                          <h4 className="text-base font-bold text-[#1C1917]">{card.title}</h4>
                          <p className="text-xs text-[#6A5B60] leading-relaxed">
                            {card.description}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#7A1C3B]">
                          <span>Select</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* BOUQUET STEP 2: Pick Products from Givento.in Categories */}
            {giftType === 'bouquet' && step === 2 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                      Pick Products from Givento.in Categories
                    </h3>
                    <p className="text-xs text-[#6A5B60] mt-0.5">
                      Click any category to view its products. Bouquet size selects automatically based on product count (up to 18 items).
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#FBF3E4] border border-[#C5A059]/40 px-3 py-1.5 text-xs shrink-0">
                    <span className="font-bold text-[#7A1C3B]">
                      {totalSelectedProductCount > 0
                        ? `Auto Size: ${bouquetTier.label} (₹${bouquetTier.sizePrice})`
                        : '0 selected · Auto size updates live'}
                    </span>
                    <span className="block text-[10px] text-[#6A5B60]">
                      1–3: ₹60 · 4–7: ₹80 · 8–12: ₹100 · 13–18: ₹130
                    </span>
                  </div>
                </div>

                {renderCategoryDrilldown('bouquet')}
              </div>
            )}

            {/* BOUQUET STEP 3: Wrap Color, Auto Size Info & Optional Decorations */}
            {giftType === 'bouquet' && step === 3 && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                    Bouquet wrap &amp; optional decorations
                  </h3>
                  <p className="text-xs text-[#6A5B60] mt-0.5">
                    Your bouquet size was automatically selected for {totalSelectedProductCount}{' '}
                    {totalSelectedProductCount === 1 ? 'product' : 'products'}.
                  </p>
                </div>

                {/* Auto Size & Mandatory Studio Charges Banner */}
                <div className="rounded-2xl border border-[#EFE8E1] bg-[#FAF7F2] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-[#6A5B60]">Auto Bouquet Size</span>
                    <p className="font-bold text-[#1C1917]">
                      {bouquetTier.label} ({bouquetTier.rangeLabel}) — ₹{bouquetTier.sizePrice}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#6A5B60]">Packing Charge</span>
                    <p className="font-bold text-[#1C1917]">₹{bouquetTier.packingCharge}</p>
                  </div>
                  <div>
                    <span className="text-[#6A5B60]">Working Charge ({bouquetTier.label})</span>
                    <p className="font-bold text-[#1C1917]">₹{bouquetTier.workingCharge}</p>
                  </div>
                </div>

                {/* Wrap Color */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#1C1917] block">
                    Wrapping sheet colour
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {BOUQUET_WRAP_COLORS.map((wc) => {
                      const active = wrapColorId === wc.id;
                      return (
                        <button
                          key={wc.id}
                          type="button"
                          onClick={() => setWrapColorId(wc.id)}
                          className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs cursor-pointer ${
                            active
                              ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                              : 'border-[#EFE8E1] bg-white hover:border-[#D5CCC3]'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: wc.swatch }}
                          />
                          <span className="font-semibold text-[#1C1917] leading-tight">
                            {wc.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Decorations */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#1C1917] block">
                    Add Optional Decorations
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {OPTIONAL_DECOR_CHOICES.map((d) => {
                      const checked = selectedDecorIds.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleDecor(d.id)}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left cursor-pointer ${
                            checked
                              ? 'border-[#7A1C3B] bg-[#F6E9EE]/70'
                              : 'border-[#EFE8E1] bg-white hover:border-[#D5CCC3]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1C1917]">{d.name}</p>
                            <p className="text-[11px] text-[#6A5B60] truncate">{d.description}</p>
                          </div>
                          <span className="text-xs font-bold text-[#7A1C3B] shrink-0">
                            +₹{d.price}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Greeting Note */}
                <div>
                  <label className="text-xs font-bold text-[#1C1917] block mb-1">
                    Custom gift note / message (optional)
                  </label>
                  <input
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="e.g. Happy Birthday Amina! Warm wishes ✨"
                    className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-2 text-xs text-[#1C1917] focus:border-[#7A1C3B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* HAMPER STEP 2: Hamper Box Size & Charges */}
            {giftType === 'hamper' && step === 2 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                    Choose your hamper box size
                  </h3>
                  <p className="text-xs text-[#6A5B60] mt-0.5">
                    Every hamper includes crisp ₹{hamperTier.packingCharge} studio packing charge and crafting working charge by size.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {HAMPER_SIZE_TIERS.map((tier) => {
                    const active = hamperSizeId === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setHamperSizeId(tier.id)}
                        className={`text-left rounded-2xl border p-4 space-y-2 cursor-pointer transition-all ${
                          active
                            ? 'border-[#7A1C3B] bg-[#F6E9EE]/70 shadow-xs'
                            : 'border-[#EFE8E1] bg-white hover:border-[#7A1C3B]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#1C1917]">{tier.label}</span>
                          {active && (
                            <span className="w-5 h-5 rounded-full bg-[#7A1C3B] text-white flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6A5B60] leading-relaxed">{tier.description}</p>
                        <div className="pt-1 border-t border-[#EFE8E1] text-[11px] space-y-0.5 text-[#1C1917]">
                          <p>
                            Box: <strong>₹{tier.boxPrice}</strong> · Packing:{' '}
                            <strong>₹{tier.packingCharge}</strong>
                          </p>
                          <p>
                            Working Charge: <strong>₹{tier.workingCharge}</strong>
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* HAMPER STEP 3: Pick Products from Categories + Chocolates */}
            {giftType === 'hamper' && step === 3 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                      Pick Products from Givento.in Categories &amp; Chocolates
                    </h3>
                    <p className="text-xs text-[#6A5B60] mt-0.5">
                      Mix category products and chocolate treats inside your {hamperTier.label} (up to {hamperTier.maxItems} items).
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#FBF3E4] border border-[#C5A059]/40 text-xs font-bold text-[#7A1C3B] shrink-0">
                    Chosen: {totalSelectedProductCount + totalSelectedChocolateCount}/
                    {hamperTier.maxItems}
                  </span>
                </div>

                {/* Clean 2-tab switch: Categories vs Chocolates */}
                <div className="inline-flex rounded-full bg-[#FAF7F2] border border-[#EFE8E1] p-1">
                  <button
                    type="button"
                    onClick={() => setHamperSourceTab('categories')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      hamperSourceTab === 'categories'
                        ? 'bg-[#7A1C3B] text-white'
                        : 'text-[#6A5B60] hover:text-[#1C1917]'
                    }`}
                  >
                    Givento.in Categories
                  </button>
                  <button
                    type="button"
                    onClick={() => setHamperSourceTab('chocolates')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      hamperSourceTab === 'chocolates'
                        ? 'bg-[#7A1C3B] text-white'
                        : 'text-[#6A5B60] hover:text-[#1C1917]'
                    }`}
                  >
                    🍫 Chocolate Options ({totalSelectedChocolateCount})
                  </button>
                </div>

                {hamperSourceTab === 'categories' ? (
                  renderCategoryDrilldown('hamper')
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {HAMPER_CHOCOLATE_CHOICES.map((choc) => {
                      const qty = chocolateQtys[choc.id] || 0;
                      const used = totalSelectedProductCount + totalSelectedChocolateCount;
                      return (
                        <div
                          key={choc.id}
                          className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                            qty > 0
                              ? 'border-[#7A1C3B] bg-[#F6E9EE]/60'
                              : 'border-[#EFE8E1] bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#1C1917]">
                              {choc.name}
                            </p>
                            <p className="text-[11px] text-[#6A5B60] mt-0.5">{choc.description}</p>
                            <p className="text-xs font-bold text-[#7A1C3B] mt-1">₹{choc.price}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {qty > 0 ? (
                              <div className="inline-flex items-center rounded-full border border-[#7A1C3B] bg-white px-1 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => updateChocolateQty(choc.id, -1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#7A1C3B] hover:bg-[#F6E9EE] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2 text-xs font-bold text-[#1C1917] tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateChocolateQty(choc.id, 1)}
                                  disabled={used >= hamperTier.maxItems}
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#7A1C3B] hover:bg-[#F6E9EE] disabled:opacity-35 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => updateChocolateQty(choc.id, 1)}
                                disabled={used >= hamperTier.maxItems}
                                className="px-3 py-1.5 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                              >
                                Add
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* HAMPER STEP 4: Add Optional Decorations & Note */}
            {giftType === 'hamper' && step === 4 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                    Add Optional Decorations
                  </h3>
                  <p className="text-xs text-[#6A5B60] mt-0.5">
                    Enhance your hamper with optional finishing accents and your personal wish note.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OPTIONAL_DECOR_CHOICES.map((d) => {
                    const checked = selectedDecorIds.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => toggleDecor(d.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left cursor-pointer ${
                          checked
                            ? 'border-[#7A1C3B] bg-[#F6E9EE]/70'
                            : 'border-[#EFE8E1] bg-white hover:border-[#D5CCC3]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1C1917]">{d.name}</p>
                          <p className="text-[11px] text-[#6A5B60] truncate">{d.description}</p>
                        </div>
                        <span className="text-xs font-bold text-[#7A1C3B] shrink-0">
                          +₹{d.price}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="text-xs font-bold text-[#1C1917] block mb-1">
                    Custom gift card message (optional)
                  </label>
                  <input
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="Write your wish card text..."
                    className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-2 text-xs text-[#1C1917] focus:border-[#7A1C3B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* RESIN STEP 2: Choose Resin Product Type */}
            {giftType === 'resin' && step === 2 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                    Choose your resin keepsake
                  </h3>
                  <p className="text-xs text-[#6A5B60] mt-0.5">
                    Pick a resin piece. Resin packaging (₹{RESIN_PACKING_CHARGE}) applies only to Resin Frame and Resin Clock.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {RESIN_KINDS.map((kind) => {
                    const active = resinKindId === kind.id;
                    return (
                      <button
                        key={kind.id}
                        type="button"
                        onClick={() => handleSelectResinKind(kind.id)}
                        className={`text-left rounded-2xl border p-3.5 space-y-1.5 cursor-pointer transition-all ${
                          active
                            ? 'border-[#7A1C3B] bg-[#F6E9EE]/70 shadow-xs'
                            : 'border-[#EFE8E1] bg-white hover:border-[#7A1C3B]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#1C1917]">{kind.name}</span>
                          {active && (
                            <span className="w-5 h-5 rounded-full bg-[#7A1C3B] text-white flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6A5B60] leading-relaxed">
                          {kind.description}
                        </p>
                        <p className="text-xs font-bold text-[#7A1C3B] pt-1">
                          {kind.id === 'resin-clock'
                            ? `Clock Base Price: ₹${kind.basePrice}`
                            : `Base: ₹${kind.basePrice}`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* RESIN STEP 3: Sizes / Clock Frame Styles / Magnet Shapes / Website Colours */}
            {giftType === 'resin' && step === 3 && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                    Customise {activeResinKind.name}
                  </h3>
                  <p className="text-xs text-[#6A5B60] mt-0.5">
                    Select size, design, shape, and Givento studio colour palette.
                  </p>
                </div>

                {/* Clock Frame Design (for Resin Clock only) */}
                {activeResinKind.needsClockStyle && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1C1917]">
                        Clock Frame Design (Clock Base Price: ₹200)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {RESIN_CLOCK_STYLES.map((clk) => {
                        const active = resinClockStyleId === clk.id;
                        return (
                          <button
                            key={clk.id}
                            type="button"
                            onClick={() => setResinClockStyleId(clk.id)}
                            className={`text-left rounded-2xl border p-3 cursor-pointer ${
                              active
                                ? 'border-[#7A1C3B] bg-[#F6E9EE]/70'
                                : 'border-[#EFE8E1] bg-white hover:border-[#D5CCC3]'
                            }`}
                          >
                            <p className="text-xs font-bold text-[#1C1917]">{clk.name}</p>
                            <p className="text-[11px] text-[#7A1C3B] font-semibold mt-1">
                              {clk.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Frame & Clock Sizes (identical sizes for Resin Frame & Resin Clock) */}
                {activeResinKind.needsFrameSize && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#1C1917] block">
                      {activeResinKind.id === 'resin-clock'
                        ? 'Resin Clock Frame Size (matches Resin Frame sizes)'
                        : 'Resin Frame Size'}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {RESIN_FRAME_AND_CLOCK_SIZES.map((sz) => {
                        const active = resinSizeId === sz.id;
                        return (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => setResinSizeId(sz.id)}
                            className={`text-left rounded-xl border p-2.5 text-xs cursor-pointer ${
                              active
                                ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                                : 'border-[#EFE8E1] bg-white hover:border-[#D5CCC3]'
                            }`}
                          >
                            <p className="font-bold text-[#1C1917]">{sz.name}</p>
                            <p className="text-[11px] text-[#7A1C3B] font-semibold">
                              Working Charge: ₹{sz.workingCharge}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Shapes (Fridge Magnet = Circle, Heart, Square only — no Hexagon) */}
                {activeResinKind.shapes.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#1C1917] block">
                      {activeResinKind.id === 'resin-magnet'
                        ? 'Resin Fridge Magnet Shape (Circle, Heart & Square)'
                        : 'Shape'}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeResinKind.shapes.map((shp) => {
                        const active = resinShapeId === shp.id;
                        return (
                          <button
                            key={shp.id}
                            type="button"
                            onClick={() => setResinShapeId(shp.id)}
                            className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                              active
                                ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                                : 'border-[#EFE8E1] bg-white text-[#1C1917] hover:border-[#D5CCC3]'
                            }`}
                          >
                            {shp.name}
                          </button>
                        );
                      })}
                    </div>

                    {resinShapeId === 'initial' && (
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] p-2.5 flex flex-wrap gap-1">
                        {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setInitialLetter(ch)}
                            className={`w-6 h-6 rounded-md text-[11px] font-bold cursor-pointer ${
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

                {/* Website Color Theme */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#1C1917] flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#7A1C3B]" />
                    <span>Givento Website Colour Theme</span>
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {RESIN_WEBSITE_COLORS.map((clr) => {
                      const active = resinColorId === clr.id;
                      return (
                        <button
                          key={clr.id}
                          type="button"
                          onClick={() => setResinColorId(clr.id)}
                          className={`flex items-center gap-2 rounded-xl border p-2 text-left text-[11px] cursor-pointer ${
                            active
                              ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                              : 'border-[#EFE8E1] bg-white hover:border-[#D5CCC3]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: clr.swatch }}
                          />
                          <span className="font-semibold text-[#1C1917] leading-tight">
                            {clr.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* RESIN STEP 4: Printing Notice, Packaging Status & Personalisation Text */}
            {giftType === 'resin' && step === 4 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                    Inscription &amp; printing notice
                  </h3>
                  <p className="text-xs text-[#6A5B60] mt-0.5">
                    Add custom text or placement notes for your {activeResinKind.name}.
                  </p>
                </div>

                {/* General Black Printing Notice */}
                <div className="rounded-2xl border border-[#C5A059]/40 bg-[#FBF3E4] p-3 text-xs text-[#1C1917]">
                  <strong className="text-[#7A1C3B]">Printing Notice:</strong> Custom printing is
                  available only in <strong>BLACK</strong> colour.
                </div>

                {/* Packaging Rule Display */}
                <div className="rounded-2xl border border-[#EFE8E1] bg-[#FAF7F2] p-3 text-xs text-[#1C1917]">
                  <strong>Resin Packaging:</strong>{' '}
                  {activeResinKind.needsPackaging
                    ? `₹${RESIN_PACKING_CHARGE} protective packaging included for ${activeResinKind.name}.`
                    : `No resin packaging fee required for ${activeResinKind.name} (only Resin Frame & Resin Clock require protective packaging).`}
                </div>

                <div>
                  <label className="text-xs font-bold text-[#1C1917] block mb-1">
                    Name / Date / Custom Note (optional)
                  </label>
                  <input
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="e.g. Amina & Faris · Add gold flakes along edge"
                    className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-2 text-xs text-[#1C1917] focus:border-[#7A1C3B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* FINAL REVIEW STEP (Step 4 for Bouquet, Step 5 for Hamper & Resin) */}
            {((giftType === 'bouquet' && step === 4) ||
              ((giftType === 'hamper' || giftType === 'resin') && step === 5)) && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg sm:text-xl text-[#1C1917]">
                    Your custom gift summary
                  </h3>
                  <p className="text-xs text-[#6A5B60] mt-0.5">
                    Review your itemized pricing breakdown before adding to bag or sending on WhatsApp.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EFE8E1] bg-[#FAF7F2] p-4 space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-[#1C1917]">
                    <span>
                      {giftType === 'bouquet'
                        ? `Auto Bouquet Size (${bouquetTier.label} · ${bouquetTier.rangeLabel})`
                        : giftType === 'hamper'
                        ? `Hamper Box (${hamperTier.label})`
                        : activeResinKind.name}
                    </span>
                    <span className="tabular-nums">₹{liveTotals.baseOrSizeFee}</span>
                  </div>

                  {liveTotals.productsSubtotal > 0 && (
                    <div className="flex justify-between text-[#6A5B60]">
                      <span>Selected Products ({totalSelectedProductCount})</span>
                      <span className="font-semibold text-[#1C1917] tabular-nums">
                        ₹{liveTotals.productsSubtotal}
                      </span>
                    </div>
                  )}

                  {liveTotals.chocolatesSubtotal > 0 && (
                    <div className="flex justify-between text-[#6A5B60]">
                      <span>Selected Chocolates ({totalSelectedChocolateCount})</span>
                      <span className="font-semibold text-[#1C1917] tabular-nums">
                        ₹{liveTotals.chocolatesSubtotal}
                      </span>
                    </div>
                  )}

                  {liveTotals.decorSubtotal > 0 && (
                    <div className="flex justify-between text-[#6A5B60]">
                      <span>Optional Decorations ({selectedDecorIds.length})</span>
                      <span className="font-semibold text-[#1C1917] tabular-nums">
                        ₹{liveTotals.decorSubtotal}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#6A5B60]">
                    <span className="flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-[#7A1C3B]" />
                      <span>Packing Charge</span>
                    </span>
                    <span className="font-semibold text-[#1C1917] tabular-nums">
                      {liveTotals.packingCharge > 0 ? `₹${liveTotals.packingCharge}` : '₹0 (Not needed)'}
                    </span>
                  </div>

                  {liveTotals.workingCharge > 0 && (
                    <div className="flex justify-between text-[#6A5B60]">
                      <span className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-[#7A1C3B]" />
                        <span>Working Charge</span>
                      </span>
                      <span className="font-semibold text-[#1C1917] tabular-nums">
                        ₹{liveTotals.workingCharge}
                      </span>
                    </div>
                  )}

                  {liveTotals.hasConfirmedByGivento && (
                    <div className="rounded-xl bg-[#FBF3E4] border border-[#C5A059]/40 px-3 py-2 text-[11px] font-semibold text-[#7A1C3B]">
                      Design charge confirmed by Givento.in on WhatsApp for selected clock style.
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#EFE8E1] flex justify-between items-center text-sm font-bold text-[#7A1C3B]">
                    <span>Total Estimated Amount</span>
                    <span className="text-lg tabular-nums">
                      ₹{liveTotals.total.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={handleAddToBag}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{addedFeedback ? 'Added to Bag' : 'Add to Bag & Checkout'}</span>
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#FBF3E4] hover:bg-[#f4e6c9] text-[#7A1C3B] border border-[#C5A059]/40 text-xs sm:text-sm font-bold transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Send on WhatsApp</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Step-by-Step Bottom Navigation Bar */}
          {step > 1 && (
            <div className="px-5 py-3.5 bg-[#FAF7F2] border-t border-[#EFE8E1] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveCategorySlug(null);
                  setStep((s) => Math.max(1, s - 1));
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#EFE8E1] text-xs font-bold text-[#1C1917] hover:border-[#7A1C3B]/40 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous Step</span>
              </button>

              {step < totalSteps && (
                <button
                  type="button"
                  disabled={!canProceedNext}
                  onClick={() => {
                    setActiveCategorySlug(null);
                    setStep((s) => Math.min(totalSteps, s + 1));
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  <span>Next Step</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
