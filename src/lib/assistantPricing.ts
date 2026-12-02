import { Product, ShippingRule } from '../types';
import { getAvailableStock, isProductOutOfStock } from './storeTypes';
import {
  AssistantConfig,
  AssistantOrderSummary,
  AssistantPriceLine,
  BouquetCategoryType,
  GiftMainCategory,
  GiftSizeKey,
  HamperTypeId,
  ResinKeychainType,
  ResinMainProduct,
} from '../types/assistant';

export interface SelectedCatalogProduct {
  productId: string;
  quantity: number;
}

export interface BouquetSelectionState {
  bouquetType: BouquetCategoryType | null;
  chocolates: Array<{ id: string; quantity: number }>;
  artificialFlowerQty: number | null;
  pipeCleanerId: 'lily' | 'sunflower' | null;
  pipeCleanerColor: string;
  pipeCleanerQty: number;
  pipeCleanerExtraDeco: boolean;
  photoCardSizeId: string | null;
  photoCardQty: number;
  photoCardUploads: string[];
  catalogSelections: SelectedCatalogProduct[];
  sheetColor: string;
  sheetQuantity: 0 | 1 | 2;
  ribbonId: string;
  artDecoColor: string;
  artDecoQty: number;
  miniFlowerQty: number;
  addWishCard: 'yes' | 'no' | null;
  wishCardTierId: string;
  wishCardMessage: string;
  sizeId: GiftSizeKey | null;
}

export interface HamperSelectionState {
  hamperTypeId: HamperTypeId | null;
  sizeId: GiftSizeKey | null;
  optionalDecorationIds: string[];
  catalogSelections: SelectedCatalogProduct[];
  addWishCard: 'yes' | 'no' | null;
  wishCardTierId: string;
  wishCardMessage: string;
}

export interface ResinSelectionState {
  mainProduct: ResinMainProduct | null;
  keychainType: ResinKeychainType | null;
  letterCount: 1 | 2;
  letterOne: string;
  letterTwo: string;
  photoKeychainShape: 'Circle' | 'Heart';
  magnetShape: string;
  frameSizeId: string | null;
  seaTheme: boolean;
  clockDesignId: string | null;
  colors: string[];
  glitterColors: string[];
  wantsCustomName: boolean;
  customNameText: string;
  wantsPhoto: boolean;
  photoSizeCm: number;
  photoQuantity: number;
  uploadedPhotos: string[];
  textOptionId: 'none' | 'single_line' | 'multi_line' | 'paragraph';
  customText: string;
  wantsSpotifyCode: boolean;
  spotifyCodeInput: string;
  spotifyCodeUpload: string;
  decorationIds: string[];
  packagingIds: string[];
  shippingZone: 'tamil_nadu' | 'other_india' | 'pickup';
}

export interface CatalogAssistantState {
  selectedProducts: SelectedCatalogProduct[];
  addWishCard: boolean;
  wishCardMessage: string;
  addGiftWrap: boolean;
}

export interface PriceEstimateResult {
  lines: AssistantPriceLine[];
  total: number;
  maxTotal: number;
  hasManualConfirmation: boolean;
}

export function getProductEffectivePrice(p: Product): number | null {
  if (typeof p.price === 'number' && p.price > 0) return p.price;
  if (typeof p.priceFrom === 'number' && p.priceFrom > 0) return p.priceFrom;
  return null;
}

export function filterCatalogByCategoryAndBudget(
  products: Product[],
  categoryMatches: string[],
  budgetMin?: number,
  budgetMax?: number
): { matching: Product[]; alternatives: Product[] } {
  const available = products.filter((p) => {
    if (isProductOutOfStock(p)) return false;
    if (categoryMatches.length === 0) return true;
    const catId = (p.categoryId || '').toLowerCase();
    const realmId = (p.realmId || '').toLowerCase();
    const catName = (p.categoryName || p.realmName || '').toLowerCase();
    return categoryMatches.some((kw) => {
      const k = kw.toLowerCase();
      return catId.includes(k) || realmId.includes(k) || catName.includes(k);
    });
  });

  const matching = available.filter((p) => {
    const price = getProductEffectivePrice(p);
    if (price == null) return false;
    if (budgetMin !== undefined && price < budgetMin) return false;
    if (budgetMax !== undefined && price > budgetMax) return false;
    return true;
  });

  if (matching.length > 0) {
    return { matching, alternatives: [] };
  }

  const target = budgetMax ?? budgetMin ?? 500;
  const alternatives = [...available]
    .filter((p) => getProductEffectivePrice(p) != null)
    .sort((a, b) => {
      const pa = getProductEffectivePrice(a) ?? 99999;
      const pb = getProductEffectivePrice(b) ?? 99999;
      return Math.abs(pa - target) - Math.abs(pb - target);
    })
    .slice(0, 6);

  return { matching: [], alternatives };
}

export function calculateTierPrice(
  count: number,
  pricing: { single: number; double: number; triple: number }
): number {
  if (count <= 0) return 0;
  if (count === 1) return pricing.single;
  if (count === 2) return pricing.double;
  return pricing.triple;
}

export function calculateResinPhotoUnitPrice(
  config: AssistantConfig['resin'],
  sizeCm: number
): number {
  const exact = config.photoSizes.find((s) => s.isActive && s.sizeCm === sizeCm);
  if (exact) return exact.price;
  const active = [...config.photoSizes]
    .filter((s) => s.isActive)
    .sort((a, b) => a.sizeCm - b.sizeCm);
  if (active.length === 0) return 0;
  const largest = active[active.length - 1];
  if (sizeCm <= largest.sizeCm) {
    const firstHigher = active.find((s) => s.sizeCm >= sizeCm);
    return firstHigher ? firstHigher.price : active[0].price;
  }
  const extraBlocks = Math.ceil((sizeCm - largest.sizeCm) / 5);
  return largest.price + extraBlocks * config.additionalPhoto5cmPrice;
}

function finalizeEstimate(lines: AssistantPriceLine[]): PriceEstimateResult {
  let total = 0;
  let maxTotal = 0;
  let hasManualConfirmation = false;

  for (const line of lines) {
    total += line.amount;
    maxTotal += line.maxAmount !== undefined ? line.maxAmount : line.amount;
    if (line.requiresConfirmation) hasManualConfirmation = true;
  }

  return { lines, total, maxTotal, hasManualConfirmation };
}

export function calculateBouquetEstimate(
  config: AssistantConfig,
  products: Product[],
  state: BouquetSelectionState
): PriceEstimateResult {
  const lines: AssistantPriceLine[] = [];
  const b = config.bouquet;

  if (state.bouquetType === 'Chocolate Bouquet') {
    for (const sel of state.chocolates) {
      const cfg = b.chocolates.find((c) => c.id === sel.id && c.isActive);
      if (!cfg) continue;
      if (!cfg.quantities.includes(sel.quantity)) continue;
      const amt = cfg.unitPrice * sel.quantity;
      lines.push({
        label: `${cfg.name} – ${sel.quantity} pieces`,
        amount: amt,
        note: `₹${cfg.unitPrice} × ${sel.quantity}`,
      });
    }
  } else if (state.bouquetType === 'Artificial Flower Bouquet') {
    if (
      state.artificialFlowerQty !== null &&
      b.artificialFlowerQuantities.includes(state.artificialFlowerQty)
    ) {
      lines.push({
        label: `Artificial Flowers – ${state.artificialFlowerQty} pieces`,
        amount: state.artificialFlowerQty * b.artificialFlowerUnitPrice,
        note: `₹${b.artificialFlowerUnitPrice} × ${state.artificialFlowerQty}`,
      });
    }
  } else if (state.bouquetType === 'Pipe Cleaner Bouquet') {
    const pc = b.pipeCleanerTypes.find((t) => t.id === state.pipeCleanerId && t.isActive);
    if (pc && state.pipeCleanerQty > 0) {
      const qty = Math.max(1, Math.floor(state.pipeCleanerQty));
      lines.push({
        label: `${pc.name} (${state.pipeCleanerColor || pc.colors[0]}) – ${qty}`,
        amount: pc.unitPrice * qty,
        note: pc.includedNote,
      });
      if (state.pipeCleanerExtraDeco && pc.optionalDecorationPrice > 0) {
        lines.push({
          label: pc.optionalDecorationLabel,
          amount: pc.optionalDecorationPrice,
        });
      }
    }
  } else if (state.bouquetType === 'Photo Card Bouquet') {
    const sz = b.photoCardSizes.find((s) => s.id === state.photoCardSizeId && s.isActive);
    if (sz && state.photoCardQty > 0) {
      const step = Math.max(1, sz.stepQuantity);
      const validQty = Math.max(step, Math.round(state.photoCardQty / step) * step);
      lines.push({
        label: `${sz.label} – ${validQty} pieces`,
        amount: validQty * sz.unitPrice,
        note: `₹${sz.unitPrice} × ${validQty}`,
      });
    }
  } else if (state.bouquetType === 'Jewellery Bouquet' || state.bouquetType === 'Mixed Bouquet') {
    for (const sel of state.catalogSelections) {
      const prod = products.find((p) => p.id === sel.productId);
      if (!prod || isProductOutOfStock(prod)) continue;
      const unitPrice = getProductEffectivePrice(prod);
      const maxStock = getAvailableStock(prod);
      const qty = Math.max(1, Math.min(maxStock, Math.floor(sel.quantity)));
      if (unitPrice == null) {
        lines.push({
          label: `${prod.name} × ${qty}`,
          amount: 0,
          requiresConfirmation: true,
          note: 'Price on request (to be confirmed by Givento.in)',
        });
      } else {
        lines.push({
          label: `${prod.name} × ${qty}`,
          amount: unitPrice * qty,
          note: `Actual catalogue price: ₹${unitPrice}`,
        });
      }
    }
  }

  // Common Bouquet Customization
  if (state.sheetQuantity > 0 && state.sheetQuantity <= b.maxSheets && state.sheetColor) {
    lines.push({
      label: `Bouquet sheet (${state.sheetColor}) – ${state.sheetQuantity}`,
      amount: state.sheetQuantity * b.sheetUnitPrice,
    });
  }

  if (state.ribbonId && state.ribbonId !== 'none') {
    const rib = b.ribbons.find((r) => r.id === state.ribbonId && r.isActive);
    if (rib) {
      lines.push({
        label: rib.name,
        amount: rib.price,
      });
    }
  }

  if (
    state.artDecoQty > 0 &&
    b.artificialDecoQuantities.includes(state.artDecoQty) &&
    state.artDecoColor
  ) {
    lines.push({
      label: `Artificial Flower Deco (${state.artDecoColor}) – ${state.artDecoQty} pcs`,
      amount: state.artDecoQty * b.artificialDecoUnitPrice,
    });
  }

  if (state.miniFlowerQty > 0) {
    const qty = Math.max(1, Math.floor(state.miniFlowerQty));
    lines.push({
      label: `Mini Flowers – ${qty} pcs`,
      amount: qty * b.miniFlowerUnitPrice,
    });
  }

  if (state.addWishCard === 'yes' && b.wishCardEnabled) {
    if (b.wishCardUseTiers) {
      const tier =
        b.wishCardTiers.find((t) => t.id === state.wishCardTierId && t.isActive) ||
        b.wishCardTiers.find((t) => t.isActive);
      if (tier) {
        lines.push({
          label: `Wish Card (${tier.label})`,
          amount: tier.price,
          maxAmount: tier.maxPrice,
          requiresConfirmation: tier.requiresConfirmation,
          note: 'White background · Stylish font · Exact text preserved',
        });
      }
    } else {
      lines.push({
        label: 'Wish Card (White background · Stylish font)',
        amount: b.wishCardPrice,
        requiresConfirmation: b.wishCardPrice <= 0,
        note: b.wishCardPrice <= 0 ? 'Price to be confirmed by Givento.in' : undefined,
      });
    }
  }

  if (state.sizeId) {
    const sz = b.sizes.find((s) => s.id === state.sizeId && s.isActive);
    if (sz) {
      lines.push({
        label: `Bouquet Preparation (${sz.label})`,
        amount: sz.preparationCharge,
      });
    }
  }

  return finalizeEstimate(lines);
}

export function calculateHamperEstimate(
  config: AssistantConfig,
  products: Product[],
  state: HamperSelectionState
): PriceEstimateResult {
  const lines: AssistantPriceLine[] = [];
  const h = config.hamper;

  if (state.hamperTypeId && state.sizeId) {
    const hType = h.types.find((t) => t.id === state.hamperTypeId && t.isActive);
    if (hType) {
      const basePrice = hType.pricesBySize[state.sizeId] ?? 0;
      const sizeLabel = state.sizeId.charAt(0).toUpperCase() + state.sizeId.slice(1);
      lines.push({
        label: `${hType.name} (${sizeLabel})`,
        amount: basePrice,
      });
    }
    const decoCharge = h.decorationChargeBySize[state.sizeId] ?? 0;
    const sizeLabel = state.sizeId.charAt(0).toUpperCase() + state.sizeId.slice(1);
    lines.push({
      label: `Hamper Size Decoration Charge (${sizeLabel})`,
      amount: decoCharge,
    });
  }

  for (const decId of state.optionalDecorationIds) {
    const dec = h.optionalDecorations.find((d) => d.id === decId && d.isActive);
    if (dec) {
      lines.push({
        label: dec.name,
        amount: dec.price,
        requiresConfirmation: dec.requiresConfirmation,
      });
    }
  }

  for (const sel of state.catalogSelections) {
    const prod = products.find((p) => p.id === sel.productId);
    if (!prod || isProductOutOfStock(prod)) continue;
    const unitPrice = getProductEffectivePrice(prod);
    const maxStock = getAvailableStock(prod);
    const qty = Math.max(1, Math.min(maxStock, Math.floor(sel.quantity)));
    if (unitPrice == null) {
      lines.push({
        label: `${prod.name} × ${qty}`,
        amount: 0,
        requiresConfirmation: true,
        note: 'Price on request (to be confirmed by Givento.in)',
      });
    } else {
      lines.push({
        label: `${prod.name} × ${qty}`,
        amount: unitPrice * qty,
        note: `Actual catalogue price: ₹${unitPrice}`,
      });
    }
  }

  if (state.addWishCard === 'yes') {
    const tier = h.wishCardTiers.find((t) => t.id === state.wishCardTierId && t.isActive);
    if (tier) {
      lines.push({
        label: `Wish Card Printing (${tier.label})`,
        amount: tier.price,
        maxAmount: tier.maxPrice,
        requiresConfirmation: tier.requiresConfirmation,
        note: 'White background · Stylish font · Exact text preserved',
      });
    }
  }

  return finalizeEstimate(lines);
}

export function calculateResinEstimate(
  config: AssistantConfig,
  shippingRules: ShippingRule[],
  state: ResinSelectionState
): PriceEstimateResult {
  const lines: AssistantPriceLine[] = [];
  const r = config.resin;

  if (!state.mainProduct) return finalizeEstimate(lines);

  const isKeychain = state.mainProduct === 'Resin Keychain';
  const isFrame = state.mainProduct === 'Resin Frame';

  if (isKeychain && state.keychainType) {
    lines.push({
      label: 'Keychain Base Charge',
      amount: r.keychainBasePrice,
    });

    if (state.keychainType === 'Resin Letter Keychain') {
      const lettersLabel =
        state.letterCount === 2
          ? `Two Transparent Resin Letters (${state.letterOne || 'A'} & ${state.letterTwo || 'B'})`
          : `One Transparent Resin Letter (${state.letterOne || 'A'})`;
      lines.push({
        label: lettersLabel,
        amount: state.letterCount === 2 ? r.letterPrices.twoLetters : r.letterPrices.oneLetter,
      });
    } else if (state.keychainType === 'Diamond-Cut Heart Keychain') {
      lines.push({
        label: 'Diamond-Cut Heart Transparent Resin',
        amount: r.diamondHeartBasePrice,
      });
      if (state.wantsPhoto) {
        lines.push({
          label: 'Photo Card Inside Keychain',
          amount: r.diamondHeartPhotoCardPrice,
        });
      }
      if (state.textOptionId !== 'none') {
        lines.push({
          label: 'Custom Text Inside Heart Keychain',
          amount: r.diamondHeartTextPrice,
        });
      }
    } else if (state.keychainType === 'Spotify Keychain') {
      if (state.wantsSpotifyCode) {
        lines.push({
          label: 'Spotify Code Addition',
          amount: r.spotifyCodePrice,
        });
      }
      if (state.textOptionId !== 'none') {
        lines.push({
          label: 'Spotify Keychain Custom Text',
          amount: r.spotifyTextPrice,
        });
      }
    }
  } else if (isFrame) {
    const fSize = r.frameSizes.find((s) => s.id === state.frameSizeId && s.isActive);
    if (fSize) {
      lines.push({
        label: `Resin Frame (${fSize.label})`,
        amount: fSize.basePrice,
      });
      if (state.seaTheme) {
        if (fSize.seaThemeRequiresConfirmation || fSize.seaThemePrice == null) {
          lines.push({
            label: `Sea Theme (${fSize.label})`,
            amount: 0,
            requiresConfirmation: true,
            note: 'Price to be confirmed by Givento.in.',
          });
        } else {
          lines.push({
            label: `Sea Theme (${fSize.label})`,
            amount: fSize.seaThemePrice,
          });
        }
      }
    }
  } else if (state.mainProduct === 'Resin Clock') {
    lines.push({
      label: 'Clock Base Price',
      amount: r.clockBasePrice,
    });
    const design = r.clockDesigns.find((d) => d.id === state.clockDesignId && d.isActive);
    if (design && (design.extraPrice > 0 || design.requiresConfirmation)) {
      lines.push({
        label: `Clock Design: ${design.name}`,
        amount: design.extraPrice,
        requiresConfirmation: design.requiresConfirmation,
        note: design.requiresConfirmation ? 'Price to be confirmed by Givento.in.' : undefined,
      });
    }
  } else if (state.mainProduct === 'Resin Bookmark') {
    lines.push({
      label: 'Plain Resin Bookmark Base',
      amount: r.bookmarkBasePrice,
    });
    if (state.wantsSpotifyCode) {
      lines.push({
        label: 'Spotify Code (Black Ink)',
        amount: r.spotifyCodePrice,
      });
    }
  } else if (state.mainProduct === 'Resin Fridge Magnet') {
    lines.push({
      label: `Resin Fridge Magnet Attachment Charge (${state.magnetShape || 'Circle'})`,
      amount: r.fridgeMagnetExtraPrice,
    });
  }

  // Colours (1 / 2 / 3)
  if (state.colors.length > 0) {
    const count = Math.min(3, state.colors.length);
    const tierName = count === 1 ? 'Single Colour' : count === 2 ? 'Double Colour' : 'Triple Colours';
    lines.push({
      label: `${tierName} (${state.colors.slice(0, 3).join(', ')})`,
      amount: calculateTierPrice(count, r.colorPricing),
    });
  }

  // Glitter (1 / 2 / 3)
  if (state.glitterColors.length > 0) {
    const count = Math.min(3, state.glitterColors.length);
    const tierName = count === 1 ? 'Single Glitter' : count === 2 ? 'Double Glitter' : 'Triple Glitter';
    lines.push({
      label: `${tierName} (${state.glitterColors.slice(0, 3).join(', ')})`,
      amount: calculateTierPrice(count, r.glitterPricing),
    });
  }

  // Photo customization (Photo Keychain, Frame, Clock, Bookmark, Fridge Magnet — Diamond Heart handles its own ₹30 photo card above)
  const usesStandardPhotoPricing =
    !(isKeychain && state.keychainType === 'Diamond-Cut Heart Keychain') &&
    !(isKeychain && state.keychainType === 'Resin Letter Keychain') &&
    !(isKeychain && state.keychainType === 'Spotify Keychain');

  if (usesStandardPhotoPricing && state.wantsPhoto && state.photoSizeCm > 0) {
    const qty = Math.max(1, Math.floor(state.photoQuantity || 1));
    const unit = calculateResinPhotoUnitPrice(r, state.photoSizeCm);
    lines.push({
      label: `Photo Print (${state.photoSizeCm} cm × ${qty})`,
      amount: unit * qty,
      note: qty > 1 ? `₹${unit} × ${qty}` : undefined,
    });
  }

  // Custom Name (Letter Keychain, Frame, Clock)
  if (state.wantsCustomName && state.customNameText.trim().length >= 0) {
    lines.push({
      label: 'Custom Name Printing',
      amount: r.customNamePrice,
    });
  }

  // Text customization (for products using Single-line / Multi-line / Paragraph tiers)
  const usesStandardTextPricing =
    !(isKeychain && state.keychainType === 'Diamond-Cut Heart Keychain') &&
    !(isKeychain && state.keychainType === 'Spotify Keychain');

  if (usesStandardTextPricing && state.textOptionId !== 'none') {
    const tOpt = r.textOptions.find((t) => t.id === state.textOptionId && t.isActive);
    if (tOpt) {
      lines.push({
        label: tOpt.label,
        amount: tOpt.price,
        maxAmount: tOpt.maxPrice,
        requiresConfirmation: tOpt.requiresConfirmation,
        note: state.mainProduct === 'Resin Bookmark' ? 'Black colour printing only' : undefined,
      });
    }
  }

  // Decorative additions with duplicate-charge prevention
  for (const decId of state.decorationIds) {
    const dec = r.decorations.find((d) => d.id === decId && d.isActive);
    if (!dec) continue;
    if (dec.appliesTo === 'keychain' && !isKeychain && state.mainProduct !== 'Resin Fridge Magnet') continue;
    if (dec.appliesTo === 'frame' && !isFrame && state.mainProduct !== 'Resin Clock') continue;

    // Avoid duplicate charge if already selected via Background Colour or Glitter
    const alreadyCoveredByColor =
      dec.dedupeColorOrGlitterKey &&
      dec.dedupeColorOrGlitterKey !== '__glitter__' &&
      state.colors.includes(dec.dedupeColorOrGlitterKey);
    const alreadyCoveredByGlitter =
      dec.dedupeColorOrGlitterKey === '__glitter__' && state.glitterColors.length > 0;

    if (alreadyCoveredByColor || alreadyCoveredByGlitter) {
      lines.push({
        label: `${dec.name} (already included in colour/glitter selection)`,
        amount: 0,
      });
      continue;
    }

    lines.push({
      label: dec.name,
      amount: dec.price,
      maxAmount: dec.maxPrice,
      requiresConfirmation: dec.requiresConfirmation,
      note: dec.requiresConfirmation ? 'Price to be confirmed by Givento.in.' : undefined,
    });
  }

  // Optional Packaging
  for (const pkgId of state.packagingIds) {
    const pkg = r.packagingOptions.find((p) => p.id === pkgId && p.isActive);
    if (pkg) {
      lines.push({
        label: pkg.name,
        amount: pkg.price,
      });
    }
  }

  // Shipping
  if (state.shippingZone === 'pickup') {
    lines.push({
      label: 'Shipping (Direct Studio Pickup — Adirampattinam)',
      amount: 0,
    });
  } else if (state.shippingZone === 'tamil_nadu') {
    const tnFee = isFrame ? r.shipping.resinFrameTamilNadu : r.shipping.otherResinProducts;
    lines.push({
      label: isFrame
        ? 'Shipping (Resin Frame within Tamil Nadu)'
        : 'Shipping (Resin Keepsakes within Tamil Nadu)',
      amount: tnFee,
      note: tnFee === 0 ? 'Free shipping within Tamil Nadu for Resin Frames' : undefined,
    });
  } else {
    const interstateRule = shippingRules.find((sr) => sr.region === 'interstate' && sr.isActive);
    const outsideFee = r.shipping.outsideTamilNadu ?? interstateRule?.baseCharge ?? 70;
    lines.push({
      label: 'Shipping (Outside Tamil Nadu Courier)',
      amount: outsideFee,
    });
  }

  return finalizeEstimate(lines);
}

export function calculateCatalogEstimate(
  config: AssistantConfig,
  products: Product[],
  state: CatalogAssistantState
): PriceEstimateResult {
  const lines: AssistantPriceLine[] = [];
  for (const sel of state.selectedProducts) {
    const prod = products.find((p) => p.id === sel.productId);
    if (!prod || isProductOutOfStock(prod)) continue;
    const unit = getProductEffectivePrice(prod);
    const qty = Math.max(1, Math.min(getAvailableStock(prod), Math.floor(sel.quantity)));
    if (unit == null) {
      lines.push({
        label: `${prod.name} × ${qty}`,
        amount: 0,
        requiresConfirmation: true,
        note: 'Price to be confirmed by Givento.in.',
      });
    } else {
      lines.push({
        label: `${prod.name} × ${qty}`,
        amount: unit * qty,
      });
    }
  }

  if (state.addGiftWrap) {
    lines.push({
      label: 'Boutique Gift Wrapping',
      amount: config.genericGiftWrapPrice,
    });
  }

  if (state.addWishCard) {
    lines.push({
      label: 'Wish Card (White background · Stylish font)',
      amount: config.genericWishCardPrice,
      note: 'Exact customer message preserved',
    });
  }

  return finalizeEstimate(lines);
}

export function formatEstimateAmount(
  amount: number,
  maxAmount?: number,
  requiresConfirmation?: boolean
): string {
  if (amount <= 0 && requiresConfirmation && !maxAmount) {
    return 'Price to be confirmed by Givento.in.';
  }
  if (maxAmount !== undefined && maxAmount > amount) {
    return `₹${amount.toLocaleString('en-IN')}–₹${maxAmount.toLocaleString('en-IN')}${
      requiresConfirmation ? ' (to be confirmed)' : ''
    }`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatAssistantWhatsAppMessage(
  summary: Omit<AssistantOrderSummary, 'whatsappMessage'>
): string {
  const header = `🌸 *GIVENTO.IN — CUSTOM GIFT ESTIMATE* 🌸`;
  const meta: string[] = [
    `Reference: #${summary.id}`,
    `Category: *${summary.category}*`,
    summary.subtype ? `Type: *${summary.subtype}*` : '',
    `Budget Selected: *${summary.budgetLabel}*`,
    summary.occasion ? `Occasion: *${summary.occasion}*` : '',
    summary.recipient ? `Recipient: *${summary.recipient}*` : '',
  ].filter(Boolean);

  const detailLines = Object.entries(summary.details)
    .filter(([, v]) => (Array.isArray(v) ? v.length > 0 : Boolean(v)))
    .map(([k, v]) => `• ${k}: ${Array.isArray(v) ? v.join(', ') : v}`);

  const messageParts: string[] = [];
  if (summary.wishCardMessage) {
    messageParts.push(`💌 Wish Card Exact Message (White background, Stylish font):\n"${summary.wishCardMessage}"`);
  }
  if (summary.customText) {
    messageParts.push(`✍️ Exact Custom Printing Text:\n"${summary.customText}"`);
  }
  if (summary.spotifyCode) {
    messageParts.push(`🎵 Spotify Code:\n${summary.spotifyCode}`);
  }
  if (summary.uploadedPhotos && summary.uploadedPhotos.length > 0) {
    messageParts.push(
      `🖼️ Uploaded Customer Photos:\n${summary.uploadedPhotos.map((u, idx) => `${idx + 1}. ${u}`).join('\n')}`
    );
  }

  const priceBreakdown = summary.lines
    .map(
      (line) =>
        `• ${line.label}: ${formatEstimateAmount(line.amount, line.maxAmount, line.requiresConfirmation)}`
    )
    .join('\n');

  const totalText = formatEstimateAmount(
    summary.estimatedTotal,
    summary.estimatedMaxTotal,
    summary.hasManualConfirmationItems
  );

  const sections = [
    header,
    meta.join('\n'),
    detailLines.length > 0 ? `*Customization Details:*\n${detailLines.join('\n')}` : '',
    messageParts.length > 0 ? messageParts.join('\n\n') : '',
    `*Item-Wise Price Breakdown:*\n${priceBreakdown}`,
    `*Final Estimated Total: ${totalText}*`,
    summary.exceedsBudget
      ? `⚠️ Note: Current customization exceeds selected budget (${summary.budgetLabel}).`
      : `✅ Fits within selected budget (${summary.budgetLabel}).`,
    `⚠️ _Please note: This is a customization inquiry and price estimate. Your order is NOT confirmed until Givento.in reviews and confirms availability and payment._`,
  ].filter(Boolean);

  return sections.join('\n\n');
}

