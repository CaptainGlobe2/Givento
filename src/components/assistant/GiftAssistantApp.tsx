'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  Edit3,
  SkipForward,
  Calculator,
  Wallet,
} from 'lucide-react';
import Navbar from '../Navbar';
import { Category, Product, ShippingRule } from '../../types';
import {
  AssistantConfig,
  AssistantOrderSummary,
  BudgetOption,
  GiftMainCategory,
} from '../../types/assistant';
import { DEFAULT_ASSISTANT_CONFIG, mergeAssistantConfig } from '../../lib/assistantDefaults';
import {
  BouquetSelectionState,
  CatalogAssistantState,
  HamperSelectionState,
  ResinSelectionState,
  calculateBouquetEstimate,
  calculateCatalogEstimate,
  calculateHamperEstimate,
  calculateResinEstimate,
  filterCatalogByCategoryAndBudget,
  formatAssistantWhatsAppMessage,
  formatEstimateAmount,
  getProductEffectivePrice,
} from '../../lib/assistantPricing';
import { db, subscribeStoreUpdates } from '../../lib/database';
import BouquetAssistantStep from './BouquetAssistantStep';
import HamperAssistantStep from './HamperAssistantStep';
import ResinAssistantStep from './ResinAssistantStep';
import CatalogAssistantStep from './CatalogAssistantStep';

const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919344013255'
).replace(/[^0-9]/g, '');

const INITIAL_BOUQUET_STATE: BouquetSelectionState = {
  bouquetType: null,
  chocolates: [],
  artificialFlowerQty: null,
  pipeCleanerId: null,
  pipeCleanerColor: 'Pink',
  pipeCleanerQty: 1,
  pipeCleanerExtraDeco: false,
  photoCardSizeId: null,
  photoCardQty: 0,
  photoCardUploads: [],
  catalogSelections: [],
  sheetColor: 'Black',
  sheetQuantity: 1,
  ribbonId: 'none',
  artDecoColor: '',
  artDecoQty: 0,
  miniFlowerQty: 0,
  addWishCard: null,
  wishCardTierId: '',
  wishCardMessage: '',
  sizeId: null,
};

const INITIAL_HAMPER_STATE: HamperSelectionState = {
  hamperTypeId: null,
  sizeId: null,
  optionalDecorationIds: [],
  catalogSelections: [],
  addWishCard: null,
  wishCardTierId: '',
  wishCardMessage: '',
};

const INITIAL_RESIN_STATE: ResinSelectionState = {
  mainProduct: null,
  keychainType: null,
  letterCount: 1,
  letterOne: 'A',
  letterTwo: 'B',
  photoKeychainShape: 'Circle',
  magnetShape: 'Circle',
  frameSizeId: null,
  seaTheme: false,
  clockDesignId: null,
  colors: [],
  glitterColors: [],
  wantsCustomName: false,
  customNameText: '',
  wantsPhoto: false,
  photoSizeCm: 5,
  photoQuantity: 1,
  uploadedPhotos: [],
  textOptionId: 'none',
  customText: '',
  wantsSpotifyCode: false,
  spotifyCodeInput: '',
  spotifyCodeUpload: '',
  decorationIds: [],
  packagingIds: [],
  shippingZone: 'tamil_nadu',
};

const INITIAL_CATALOG_STATE: CatalogAssistantState = {
  selectedProducts: [],
  addWishCard: false,
  wishCardMessage: '',
  addGiftWrap: false,
};

interface GiftAssistantAppProps {
  initialProducts: Product[];
  initialCategories: Category[];
  initialShippingRules: ShippingRule[];
  initialAssistantConfig?: AssistantConfig;
}

export default function GiftAssistantApp({
  initialProducts,
  initialCategories,
  initialShippingRules,
  initialAssistantConfig,
}: GiftAssistantAppProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [shippingRules, setShippingRules] = useState<ShippingRule[]>(initialShippingRules);
  const [config, setConfig] = useState<AssistantConfig>(() =>
    mergeAssistantConfig(initialAssistantConfig || DEFAULT_ASSISTANT_CONFIG)
  );

  // Q&A Wizard Step (1 = Q1, 2 = Q2, 3 = Q3, 4 = Q4, 5 = Customize, 6 = Summary)
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);

  // Main Q&A State
  const [selectedCategory, setSelectedCategory] = useState<GiftMainCategory | null>(null);
  const [selectedBudgetId, setSelectedBudgetId] = useState<string>('');
  const [customBudgetInput, setCustomBudgetInput] = useState<string>('');
  const [budgetError, setBudgetError] = useState<string>('');
  const [occasion, setOccasion] = useState<string>('');
  const [recipient, setRecipient] = useState<string>('');

  // Customization Module States
  const [bouquetState, setBouquetState] = useState<BouquetSelectionState>(INITIAL_BOUQUET_STATE);
  const [hamperState, setHamperState] = useState<HamperSelectionState>(INITIAL_HAMPER_STATE);
  const [resinState, setResinState] = useState<ResinSelectionState>(INITIAL_RESIN_STATE);
  const [catalogState, setCatalogState] = useState<CatalogAssistantState>(INITIAL_CATALOG_STATE);

  const [validationMsg, setValidationMsg] = useState<string>('');
  const [submittingSummary, setSubmittingSummary] = useState<boolean>(false);
  const [savedSummaryId, setSavedSummaryId] = useState<string | null>(null);
  const [draftMeta, setDraftMeta] = useState<{ id: string; createdAt: string }>(() => ({
    id: `AST-${Math.floor(100000 + Math.random() * 900000)}`,
    createdAt: new Date().toISOString(),
  }));

  // Live store & admin config sync (no manual refresh needed)
  useEffect(() => {
    let active = true;
    const syncStore = () => {
      Promise.all([
        db.getProducts(),
        db.getCategories(),
        db.getShippingRules(),
        db.getAssistantConfig(),
      ]).then(([p, c, s, ac]) => {
        if (!active) return;
        if (p?.length) setProducts(p);
        if (c?.length) setCategories(c);
        if (s?.length) setShippingRules(s);
        if (ac) setConfig(ac);
      });
    };
    syncStore();
    const unsub = subscribeStoreUpdates(syncStore, { pollMs: 10000 });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Resolve Budget Bounds
  const activeBudgetOption: BudgetOption | undefined = useMemo(
    () => config.budgetOptions.find((b) => b.id === selectedBudgetId && b.isActive),
    [config.budgetOptions, selectedBudgetId]
  );

  const resolvedBudget = useMemo(() => {
    if (!activeBudgetOption) return { label: '', min: undefined, max: undefined, valid: false };
    if (activeBudgetOption.isCustom) {
      const val = Number(customBudgetInput);
      const valid = Number.isFinite(val) && val > 0;
      return {
        label: valid ? `Custom Budget (₹${Math.round(val).toLocaleString('en-IN')})` : 'Custom Budget',
        min: undefined,
        max: valid ? Math.round(val) : undefined,
        valid,
      };
    }
    return {
      label: activeBudgetOption.label,
      min: activeBudgetOption.min,
      max: activeBudgetOption.max,
      valid: true,
    };
  }, [activeBudgetOption, customBudgetInput]);

  // Budget-Filtered Recommendations for Banner
  const recommendedProducts = useMemo(() => {
    if (!selectedCategory || !resolvedBudget.valid) return { matching: [], alternatives: [] };
    const map: Record<GiftMainCategory, string[]> = {
      Bouquet: ['bouquets', 'bouquet'],
      'Gift Hamper': ['gift-hampers', 'hamper'],
      'Resin Art': ['resin-art', 'resin'],
      Frames: ['frames', 'frame'],
      Jewellery: ['stainless-steel-jewellery', 'jewel'],
      'Photo Cards': ['crafts', 'photo'],
      Others: ['others', 'gifts'],
    };
    return filterCatalogByCategoryAndBudget(
      products,
      map[selectedCategory] || [],
      resolvedBudget.min,
      resolvedBudget.max
    );
  }, [products, selectedCategory, resolvedBudget]);

  // Live Automatic Price Calculator
  const estimate = useMemo(() => {
    if (selectedCategory === 'Bouquet') {
      return calculateBouquetEstimate(config, products, bouquetState);
    }
    if (selectedCategory === 'Gift Hamper') {
      return calculateHamperEstimate(config, products, hamperState);
    }
    if (selectedCategory === 'Resin Art') {
      return calculateResinEstimate(config, shippingRules, resinState);
    }
    if (selectedCategory) {
      return calculateCatalogEstimate(config, products, catalogState);
    }
    return { lines: [], total: 0, maxTotal: 0, hasManualConfirmation: false };
  }, [
    selectedCategory,
    config,
    products,
    shippingRules,
    bouquetState,
    hamperState,
    resinState,
    catalogState,
  ]);

  const exceedsBudget =
    resolvedBudget.max !== undefined && estimate.total > resolvedBudget.max;
  const overBudgetAmount =
    resolvedBudget.max !== undefined && estimate.total > resolvedBudget.max
      ? estimate.total - resolvedBudget.max
      : 0;

  // Build Complete Order Summary Object
  const buildOrderSummaryObject = (): AssistantOrderSummary | null => {
    if (!selectedCategory || !resolvedBudget.valid) return null;

    const details: Record<string, string | string[]> = {};
    let subtype = '';
    let wishCardMessage: string | undefined;
    let customText: string | undefined;
    let spotifyCode: string | undefined;
    let uploadedPhotos: string[] = [];

    if (selectedCategory === 'Bouquet') {
      subtype = bouquetState.bouquetType || 'Custom Bouquet';
      if (bouquetState.bouquetType === 'Pipe Cleaner Bouquet' && bouquetState.pipeCleanerColor) {
        details['Flower Colour'] = bouquetState.pipeCleanerColor;
      }
      if (bouquetState.sheetQuantity > 0) {
        details['Bouquet Sheet'] = `${bouquetState.sheetColor} (${bouquetState.sheetQuantity} sheet${bouquetState.sheetQuantity > 1 ? 's' : ''})`;
      }
      if (bouquetState.ribbonId && bouquetState.ribbonId !== 'none') {
        const rib = config.bouquet.ribbons.find((r) => r.id === bouquetState.ribbonId);
        if (rib) details['Ribbon'] = rib.name;
      }
      if (bouquetState.artDecoQty > 0) {
        details['Artificial Flower Decorations'] = `${bouquetState.artDecoColor} × ${bouquetState.artDecoQty}`;
      }
      if (bouquetState.miniFlowerQty > 0) {
        details['Mini Flower Decorations'] = `${bouquetState.miniFlowerQty} pieces`;
      }
      if (bouquetState.sizeId) {
        details['Bouquet Size'] = `${bouquetState.sizeId.charAt(0).toUpperCase() + bouquetState.sizeId.slice(1)} (Bouquet Preparation included)`;
      }
      if (bouquetState.addWishCard === 'yes' && bouquetState.wishCardMessage) {
        wishCardMessage = bouquetState.wishCardMessage;
      }
      uploadedPhotos = bouquetState.photoCardUploads;
    } else if (selectedCategory === 'Gift Hamper') {
      const ht = config.hamper.types.find((t) => t.id === hamperState.hamperTypeId);
      subtype = ht ? `${ht.name} (${hamperState.sizeId || 'Standard'})` : 'Custom Gift Hamper';
      if (hamperState.optionalDecorationIds.length > 0) {
        details['Optional Decorations'] = hamperState.optionalDecorationIds
          .map((id) => config.hamper.optionalDecorations.find((d) => d.id === id)?.name || id);
      }
      if (hamperState.addWishCard === 'yes' && hamperState.wishCardMessage) {
        wishCardMessage = hamperState.wishCardMessage;
      }
    } else if (selectedCategory === 'Resin Art') {
      subtype =
        resinState.mainProduct === 'Resin Keychain' && resinState.keychainType
          ? `${resinState.mainProduct} — ${resinState.keychainType}`
          : resinState.mainProduct || 'Resin Art';
      if (resinState.mainProduct === 'Resin Frame' && resinState.frameSizeId) {
        const fs = config.resin.frameSizes.find((f) => f.id === resinState.frameSizeId);
        if (fs) details['Frame Size'] = fs.label;
        if (resinState.seaTheme) details['Sea Theme'] = 'Yes';
      }
      if (resinState.mainProduct === 'Resin Keychain' && resinState.keychainType === 'Resin Letter Keychain') {
        details['Selected Letter(s)'] =
          resinState.letterCount === 2
            ? `${resinState.letterOne} & ${resinState.letterTwo}`
            : resinState.letterOne;
      }
      if (resinState.mainProduct === 'Resin Keychain' && resinState.keychainType === 'Resin Photo Keychain') {
        details['Keychain Shape'] = resinState.photoKeychainShape;
      }
      if (resinState.mainProduct === 'Resin Fridge Magnet') {
        details['Magnet Shape'] = resinState.magnetShape;
      }
      if (resinState.colors.length > 0) details['Colours'] = resinState.colors;
      if (resinState.glitterColors.length > 0) details['Glitter'] = resinState.glitterColors;
      if (resinState.wantsPhoto) {
        details['Photo Specs'] = `${resinState.photoSizeCm} cm × ${resinState.photoQuantity}`;
      }
      if (resinState.wantsCustomName && resinState.customNameText) {
        details['Custom Name'] = resinState.customNameText;
      }
      if (resinState.textOptionId !== 'none' && resinState.customText) {
        customText = resinState.customText;
      }
      if (resinState.mainProduct === 'Resin Bookmark') {
        details['Printing Note'] = config.resin.bookmarkPrintingNotice;
      }
      if (resinState.wantsSpotifyCode) {
        spotifyCode =
          [resinState.spotifyCodeInput, resinState.spotifyCodeUpload].filter(Boolean).join(' | ') ||
          'Customer will share Spotify code on chat';
      }
      if (resinState.decorationIds.length > 0) {
        details['Decorative Additions'] = resinState.decorationIds
          .map((id) => config.resin.decorations.find((d) => d.id === id)?.name || id);
      }
      if (resinState.packagingIds.length > 0) {
        details['Packaging'] = resinState.packagingIds
          .map((id) => config.resin.packagingOptions.find((p) => p.id === id)?.name || id);
      }
      details['Shipping Location'] =
        resinState.shippingZone === 'tamil_nadu'
          ? 'Within Tamil Nadu'
          : resinState.shippingZone === 'pickup'
            ? 'Direct Studio Pickup (Adirampattinam)'
            : 'Outside Tamil Nadu';
      uploadedPhotos = resinState.uploadedPhotos;
    } else {
      subtype = selectedCategory;
      if (catalogState.addGiftWrap) details['Gift Wrapping'] = 'Yes';
      if (catalogState.addWishCard && catalogState.wishCardMessage) {
        wishCardMessage = catalogState.wishCardMessage;
      }
    }

    const baseSummary: Omit<AssistantOrderSummary, 'whatsappMessage'> = {
      id: savedSummaryId || draftMeta.id,
      createdAt: draftMeta.createdAt,
      category: selectedCategory,
      budgetLabel: resolvedBudget.label,
      budgetMin: resolvedBudget.min,
      budgetMax: resolvedBudget.max,
      occasion: occasion || undefined,
      recipient: recipient || undefined,
      subtype,
      details,
      wishCardMessage,
      customText,
      spotifyCode,
      uploadedPhotos: uploadedPhotos.length > 0 ? uploadedPhotos : undefined,
      lines: estimate.lines,
      estimatedTotal: estimate.total,
      estimatedMaxTotal:
        estimate.maxTotal > estimate.total ? estimate.maxTotal : undefined,
      hasManualConfirmationItems: estimate.hasManualConfirmation,
      exceedsBudget,
      status: 'New',
    };

    return {
      ...baseSummary,
      whatsappMessage: formatAssistantWhatsAppMessage(baseSummary),
    };
  };

  const handleContinueFromQ2 = () => {
    if (!resolvedBudget.valid) {
      setBudgetError('Please choose a budget tier or enter a valid custom budget amount (₹) to continue.');
      return;
    }
    setBudgetError('');
    setStep(3);
  };

  const handleProceedToSummary = () => {
    setValidationMsg('');
    if (selectedCategory === 'Bouquet') {
      if (!bouquetState.bouquetType) {
        setValidationMsg('Please choose a bouquet category.');
        return;
      }
      if (estimate.lines.length === 0) {
        setValidationMsg('Please select at least one item for your bouquet.');
        return;
      }
      if (!bouquetState.sizeId) {
        setValidationMsg('Please choose your Bouquet Size (Small, Medium, or Large) so Bouquet Preparation can be calculated.');
        return;
      }
      if (bouquetState.addWishCard === 'yes' && !bouquetState.wishCardMessage.trim()) {
        setValidationMsg('Please enter the exact message to be printed on your wish card.');
        return;
      }
    } else if (selectedCategory === 'Gift Hamper') {
      if (!hamperState.hamperTypeId || !hamperState.sizeId) {
        setValidationMsg('Please select both Hamper Type and Hamper Size.');
        return;
      }
      if (hamperState.addWishCard === 'yes' && !hamperState.wishCardMessage.trim()) {
        setValidationMsg('Please enter the exact message to be printed on your wish card.');
        return;
      }
    } else if (selectedCategory === 'Resin Art') {
      if (!resinState.mainProduct) {
        setValidationMsg('Please choose which resin product you would like to customize.');
        return;
      }
      if (resinState.mainProduct === 'Resin Keychain' && !resinState.keychainType) {
        setValidationMsg('Please select a Resin Keychain type.');
        return;
      }
      if (resinState.mainProduct === 'Resin Frame' && !resinState.frameSizeId) {
        setValidationMsg('Please select your Resin Frame size.');
        return;
      }
    } else if (catalogState.selectedProducts.length === 0) {
      setValidationMsg(`Please select at least one product from ${selectedCategory}.`);
      return;
    }

    setDraftMeta({
      id: `AST-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
    });
    setStep(6);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueToWhatsApp = async () => {
    const summary = buildOrderSummaryObject();
    if (!summary) return;
    setSubmittingSummary(true);
    try {
      const saved = await db.saveAssistantSummary(summary);
      setSavedSummaryId(saved.id);
      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(saved.whatsappMessage)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } catch {
      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(summary.whatsappMessage)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setSubmittingSummary(false);
    }
  };

  const handleRestart = () => {
    setStep(1);
    setSelectedCategory(null);
    setSelectedBudgetId('');
    setCustomBudgetInput('');
    setBudgetError('');
    setOccasion('');
    setRecipient('');
    setBouquetState(INITIAL_BOUQUET_STATE);
    setHamperState(INITIAL_HAMPER_STATE);
    setResinState(INITIAL_RESIN_STATE);
    setCatalogState(INITIAL_CATALOG_STATE);
    setValidationMsg('');
    setSavedSummaryId(null);
    setDraftMeta({
      id: `AST-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
    });
  };

  const summaryPreview = step === 6 ? buildOrderSummaryObject() : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917] font-sans pb-28">
      <Navbar initialCategories={categories} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="bg-[#141110] text-white rounded-3xl p-5 sm:p-7 border border-[#C5A059]/35 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#F7D983]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Givento.in Guided Gift Consultant</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl text-white tracking-tight">
              AI Gift Recommendation &amp; Customization Assistant
            </h1>
            <p className="text-xs sm:text-sm text-[#D6D3D1] max-w-2xl">
              Answer a few guided questions, customize using only actual Givento.in options &amp; live catalogue prices, and get an instant itemized estimate.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-[#C5A059]/40 text-xs font-semibold text-[#F7D983] shrink-0 self-start sm:self-auto cursor-pointer transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
          {[
            { num: 1, label: '1. Gift Type' },
            { num: 2, label: '2. Budget' },
            { num: 3, label: '3. Occasion' },
            { num: 4, label: '4. Recipient' },
            { num: 5, label: '5. Customize' },
            { num: 6, label: '6. Summary' },
          ].map((s) => {
            const active = step === s.num;
            const completed = step > s.num;
            const clickable =
              completed || (s.num === 5 && selectedCategory && resolvedBudget.valid);
            return (
              <button
                key={s.num}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && setStep(s.num as typeof step)}
                className={`px-3.5 py-1.5 rounded-full whitespace-nowrap border transition ${
                  active
                    ? 'bg-[#7A1C3B] text-white border-[#7A1C3B] shadow-2xs'
                    : completed
                      ? 'bg-[#F6E9EE] text-[#7A1C3B] border-[#ECD1DC] cursor-pointer'
                      : 'bg-white text-[#8C827A] border-[#EFE8E1] opacity-70'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* QUESTION 1: What are you looking for? */}
        {step === 1 && (
          <section className="bg-white border border-[#EFE8E1] rounded-3xl p-5 sm:p-8 space-y-5 shadow-2xs max-w-3xl mx-auto w-full">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                Question 1 of 4
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl text-[#1C1917] mt-1">
                {config.questions.q1Prompt}
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {config.questions.q1Categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setStep(2);
                    }}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#7A1C3B] text-white border-[#7A1C3B] shadow-sm'
                        : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                    }`}
                  >
                    <span className="font-semibold text-sm sm:text-base">{cat}</span>
                    <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* QUESTION 2: What's your budget? (MANDATORY) */}
        {step === 2 && (
          <section className="bg-white border border-[#EFE8E1] rounded-3xl p-5 sm:p-8 space-y-5 shadow-2xs max-w-3xl mx-auto w-full">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                  Question 2 of 4 · Mandatory
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl text-[#1C1917] mt-1">
                  {config.questions.q2Prompt}
                </h2>
                <p className="text-xs text-[#78716C] mt-1">
                  Required so we can match live catalogue items and notify you if your selections exceed your budget.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A1C3B] hover:underline cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {config.budgetOptions
                .filter((b) => b.isActive)
                .map((opt) => {
                  const active = selectedBudgetId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedBudgetId(opt.id);
                        setBudgetError('');
                        if (!opt.isCustom) {
                          setStep(3);
                        }
                      }}
                      className={`p-3.5 rounded-2xl border text-left font-semibold text-xs sm:text-sm transition cursor-pointer flex items-center justify-between ${
                        active
                          ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                          : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
                    </button>
                  );
                })}
            </div>

            {activeBudgetOption?.isCustom && (
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFE8E1] space-y-2.5">
                <label className="block text-xs font-semibold text-[#1C1917]">
                  Enter your custom budget (₹):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={50}
                    placeholder="e.g. 750"
                    value={customBudgetInput}
                    onChange={(e) => {
                      setCustomBudgetInput(e.target.value);
                      setBudgetError('');
                    }}
                    className="flex-1 max-w-xs px-3.5 py-2 rounded-xl border border-[#D5CCC3] bg-white text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleContinueFromQ2}
                    className="px-5 py-2 rounded-xl bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    Continue →
                  </button>
                </div>
              </div>
            )}

            {budgetError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {budgetError}
              </div>
            )}
          </section>
        )}

        {/* QUESTION 3: Occasion (Optional) */}
        {step === 3 && (
          <section className="bg-white border border-[#EFE8E1] rounded-3xl p-5 sm:p-8 space-y-5 shadow-2xs max-w-3xl mx-auto w-full">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                  Question 3 of 4 · Optional
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl text-[#1C1917] mt-1">
                  {config.questions.q3Prompt}
                </h2>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A1C3B] hover:underline cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOccasion('');
                    setStep(4);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#D5CCC3] bg-[#FAF7F2] hover:bg-[#EFE8E1] text-xs font-semibold text-[#1C1917] cursor-pointer"
                >
                  <span>Skip</span>
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {config.questions.q3Occasions.map((occ) => (
                <button
                  key={occ}
                  type="button"
                  onClick={() => {
                    setOccasion(occ);
                    setStep(4);
                  }}
                  className={`p-3.5 rounded-2xl border text-left font-semibold text-xs sm:text-sm transition cursor-pointer flex items-center justify-between ${
                    occasion === occ
                      ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                      : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                  }`}
                >
                  <span>{occ}</span>
                  <ChevronRight className="w-4 h-4 opacity-70" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* QUESTION 4: Who is the gift for? (Optional) */}
        {step === 4 && (
          <section className="bg-white border border-[#EFE8E1] rounded-3xl p-5 sm:p-8 space-y-5 shadow-2xs max-w-3xl mx-auto w-full">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                  Question 4 of 4 · Optional
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl text-[#1C1917] mt-1">
                  {config.questions.q4Prompt}
                </h2>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A1C3B] hover:underline cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecipient('');
                    setStep(5);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#D5CCC3] bg-[#FAF7F2] hover:bg-[#EFE8E1] text-xs font-semibold text-[#1C1917] cursor-pointer"
                >
                  <span>Skip</span>
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {config.questions.q4Recipients.map((rec) => (
                <button
                  key={rec}
                  type="button"
                  onClick={() => {
                    setRecipient(rec);
                    setStep(5);
                  }}
                  className={`p-3.5 rounded-2xl border text-left font-semibold text-xs sm:text-sm transition cursor-pointer flex items-center justify-between ${
                    recipient === rec
                      ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                      : 'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]'
                  }`}
                >
                  <span>{rec}</span>
                  <ChevronRight className="w-4 h-4 opacity-70" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* STEP 5: Customization Module + Live Price Calculator */}
        {step === 5 && selectedCategory && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
            <div className="space-y-5 min-w-0">
              {/* Budget Recommendation Snapshot */}
              <div className="bg-white border border-[#EFE8E1] rounded-2xl p-4 shadow-2xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#7A1C3B]">
                    <Wallet className="w-4 h-4 text-[#C5A059]" />
                    <span>
                      {selectedCategory} · Budget: {resolvedBudget.label}
                      {occasion ? ` · ${occasion}` : ''}
                      {recipient ? ` · For ${recipient}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-semibold text-[#7A1C3B] hover:underline cursor-pointer"
                  >
                    Change Answers
                  </button>
                </div>

                {recommendedProducts.matching.length > 0 ? (
                  <div className="text-xs text-[#57534E]">
                    <strong>Matching live catalogue picks in your budget:</strong>{' '}
                    {recommendedProducts.matching
                      .slice(0, 4)
                      .map((p) => `${p.name} (₹${getProductEffectivePrice(p)})`)
                      .join(' · ')}
                  </div>
                ) : recommendedProducts.alternatives.length > 0 ? (
                  <div className="text-xs text-[#78716C]">
                    No ready-made catalogue product in <strong>{selectedCategory}</strong> is under{' '}
                    <strong>{resolvedBudget.label}</strong> — customize your own below or check closest studio picks:{' '}
                    {recommendedProducts.alternatives
                      .slice(0, 3)
                      .map((p) => `${p.name} (₹${getProductEffectivePrice(p)})`)
                      .join(' · ')}
                  </div>
                ) : null}
              </div>

              {selectedCategory === 'Bouquet' && (
                <BouquetAssistantStep
                  config={config}
                  products={products}
                  categories={categories}
                  budgetMax={resolvedBudget.max}
                  budgetLabel={resolvedBudget.label}
                  state={bouquetState}
                  onChange={setBouquetState}
                />
              )}

              {selectedCategory === 'Gift Hamper' && (
                <HamperAssistantStep
                  config={config}
                  products={products}
                  categories={categories}
                  budgetMax={resolvedBudget.max}
                  budgetLabel={resolvedBudget.label}
                  state={hamperState}
                  onChange={setHamperState}
                />
              )}

              {selectedCategory === 'Resin Art' && (
                <ResinAssistantStep
                  config={config}
                  state={resinState}
                  onChange={setResinState}
                />
              )}

              {(selectedCategory === 'Frames' ||
                selectedCategory === 'Jewellery' ||
                selectedCategory === 'Photo Cards' ||
                selectedCategory === 'Others') && (
                <CatalogAssistantStep
                  category={selectedCategory}
                  config={config}
                  products={products}
                  budgetMin={resolvedBudget.min}
                  budgetMax={resolvedBudget.max}
                  budgetLabel={resolvedBudget.label}
                  state={catalogState}
                  onChange={setCatalogState}
                />
              )}
            </div>

            {/* Sticky Live Automatic Price Calculator */}
            <aside className="lg:sticky lg:top-24 bg-white border border-[#EFE8E1] rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFE8E1]">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-[#7A1C3B]" />
                  <h3 className="font-heading text-lg text-[#1C1917]">Live Price Breakdown</h3>
                </div>
                <span className="text-[11px] font-mono font-semibold text-[#78716C]">
                  {resolvedBudget.label}
                </span>
              </div>

              {estimate.lines.length === 0 ? (
                <p className="text-xs text-[#78716C] py-4 text-center">
                  Make your selections on the left to see an instant itemized price calculation.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1 text-xs">
                  {estimate.lines.map((line, i) => (
                    <div key={`${line.label}-${i}`} className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[#1C1917] font-medium">{line.label}</div>
                        {line.note && <div className="text-[10px] text-[#78716C]">{line.note}</div>}
                      </div>
                      <span className="font-mono font-bold text-[#7A1C3B] shrink-0">
                        {formatEstimateAmount(line.amount, line.maxAmount, line.requiresConfirmation)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#1C1917]">Estimated Total</span>
                  <span className="font-mono font-bold text-lg text-[#7A1C3B]">
                    {formatEstimateAmount(
                      estimate.total,
                      estimate.maxTotal > estimate.total ? estimate.maxTotal : undefined,
                      estimate.hasManualConfirmation
                    )}
                  </span>
                </div>

                {estimate.hasManualConfirmation && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                    Includes one or more options where the exact price is to be confirmed by Givento.in.
                  </p>
                )}

                {exceedsBudget ? (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <strong>Exceeds your budget by ₹{overBudgetAmount.toLocaleString('en-IN')}.</strong>{' '}
                      Your selections have been kept intact—adjust or keep them as you prefer.
                    </div>
                  </div>
                ) : (
                  estimate.total > 0 &&
                  resolvedBudget.max !== undefined && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Fits within your selected {resolvedBudget.label} budget!</span>
                    </div>
                  )
                )}

                {validationMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    {validationMsg}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleProceedToSummary}
                  className="w-full py-3 px-4 rounded-xl bg-[#7A1C3B] hover:bg-[#5A1230] text-white font-bold text-xs sm:text-sm cursor-pointer transition shadow-xs"
                >
                  Review Complete Order Summary →
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* STEP 6: Complete Customer Order Summary */}
        {step === 6 && summaryPreview && (
          <section className="bg-white border border-[#EFE8E1] rounded-3xl p-5 sm:p-8 shadow-sm max-w-3xl mx-auto w-full space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFE8E1]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                  Step 6 · Final Order Estimate Summary
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl text-[#1C1917] mt-0.5">
                  Review Your Custom Gift Summary
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#EFE8E1] font-mono text-xs font-bold text-[#7A1C3B]">
                #{summaryPreview.id}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm bg-[#FAF7F2] rounded-2xl p-4 border border-[#EFE8E1]">
              <div>
                <span className="text-[#78716C]">Gift Category:</span>{' '}
                <strong className="text-[#1C1917]">{summaryPreview.category}</strong>
              </div>
              <div>
                <span className="text-[#78716C]">Selected Budget:</span>{' '}
                <strong className="text-[#1C1917]">{summaryPreview.budgetLabel}</strong>
              </div>
              {summaryPreview.subtype && (
                <div>
                  <span className="text-[#78716C]">Selected Type:</span>{' '}
                  <strong className="text-[#1C1917]">{summaryPreview.subtype}</strong>
                </div>
              )}
              {summaryPreview.occasion && (
                <div>
                  <span className="text-[#78716C]">Occasion:</span>{' '}
                  <strong className="text-[#1C1917]">{summaryPreview.occasion}</strong>
                </div>
              )}
              {summaryPreview.recipient && (
                <div>
                  <span className="text-[#78716C]">Recipient:</span>{' '}
                  <strong className="text-[#1C1917]">{summaryPreview.recipient}</strong>
                </div>
              )}
              {Object.entries(summaryPreview.details).map(([k, val]) => (
                <div key={k} className="sm:col-span-2">
                  <span className="text-[#78716C]">{k}:</span>{' '}
                  <strong className="text-[#1C1917]">
                    {Array.isArray(val) ? val.join(', ') : val}
                  </strong>
                </div>
              ))}
            </div>

            {summaryPreview.wishCardMessage && (
              <div className="p-4 rounded-2xl bg-white border-2 border-[#EFE8E1] space-y-1">
                <div className="text-xs font-bold text-[#7A1C3B]">
                  Exact Wish Card Message (White background · Stylish font):
                </div>
                <pre className="whitespace-pre-wrap font-serif text-sm text-[#1C1917] bg-[#FAF7F2] p-3 rounded-xl border border-[#EFE8E1]">
                  {summaryPreview.wishCardMessage}
                </pre>
              </div>
            )}

            {summaryPreview.customText && (
              <div className="p-4 rounded-2xl bg-white border-2 border-[#EFE8E1] space-y-1">
                <div className="text-xs font-bold text-[#7A1C3B]">
                  Exact Custom Printing Text (Preserved verbatim):
                </div>
                <pre className="whitespace-pre-wrap font-sans text-sm text-[#1C1917] bg-[#FAF7F2] p-3 rounded-xl border border-[#EFE8E1]">
                  {summaryPreview.customText}
                </pre>
              </div>
            )}

            {summaryPreview.spotifyCode && (
              <div className="p-3.5 rounded-2xl bg-[#141110] text-[#FAF7F2] text-xs space-y-1">
                <div className="font-bold text-[#F7D983]">Spotify Code Provided:</div>
                <div className="break-all font-mono">{summaryPreview.spotifyCode}</div>
              </div>
            )}

            {summaryPreview.uploadedPhotos && summaryPreview.uploadedPhotos.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#1C1917]">Uploaded Customer Photos:</div>
                <div className="flex flex-wrap gap-2">
                  {summaryPreview.uploadedPhotos.map((u, idx) => (
                    <a
                      key={u + idx}
                      href={u}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#7A1C3B] underline bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-[#EFE8E1]"
                    >
                      View Uploaded Photo {idx + 1}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Item-Wise Breakdown */}
            <div className="space-y-2 border-t border-[#EFE8E1] pt-4">
              <h3 className="font-heading text-lg text-[#1C1917]">Item-Wise Price Breakdown</h3>
              <div className="space-y-2 text-xs sm:text-sm">
                {summaryPreview.lines.map((line, i) => (
                  <div key={`${line.label}-${i}`} className="flex justify-between gap-3 py-1 border-b border-[#FAF7F2]">
                    <span className="text-[#1C1917]">{line.label}</span>
                    <span className="font-mono font-bold text-[#7A1C3B] shrink-0">
                      {formatEstimateAmount(line.amount, line.maxAmount, line.requiresConfirmation)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center pt-3 text-base sm:text-lg font-bold">
                <span>Final Estimated Price</span>
                <span className="font-mono text-[#7A1C3B]">
                  {formatEstimateAmount(
                    summaryPreview.estimatedTotal,
                    summaryPreview.estimatedMaxTotal,
                    summaryPreview.hasManualConfirmationItems
                  )}
                </span>
              </div>

              {summaryPreview.exceedsBudget && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Note: Your customized estimate exceeds your selected {summaryPreview.budgetLabel} budget. You can edit customization below or continue to WhatsApp as-is.
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EFE8E1] text-xs text-[#57534E]">
              <strong>Order Confirmation Policy:</strong> Clicking &ldquo;Continue to WhatsApp&rdquo; sends this complete estimate to our studio desk and saves your summary for owner review. <strong>Your order is not confirmed</strong> until Givento.in verifies stock availability and confirms payment.
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(5)}
                className="flex-1 py-3 px-4 rounded-xl border border-[#D5CCC3] bg-white hover:bg-[#FAF7F2] text-xs sm:text-sm font-semibold text-[#1C1917] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Customization</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="py-3 px-4 rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] hover:bg-[#EFE8E1] text-xs sm:text-sm font-semibold text-[#57534E] flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Selection</span>
              </button>

              <button
                type="button"
                disabled={submittingSummary}
                onClick={handleContinueToWhatsApp}
                className="flex-[1.3] py-3 px-5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{submittingSummary ? 'Preparing Estimate...' : 'Continue to WhatsApp'}</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

