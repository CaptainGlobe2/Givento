import { ShippingRule } from '../types';

export type CustomGiftModule = 'resin' | 'bouquet' | 'hamper';

export interface CustomStudioAdminConfig {
  bouquetWishCardPrice?: number;
  resinParagraphTextPrice?: number;
  resinFrameStonesPrice?: number;
  hamperWishParagraphPrice?: number;
  jewelleryCategoryUrl?: string;
}

// ============================================================
// SHARED CHOCOLATES & COMMON BOUQUET / HAMPER DECORS
// ============================================================

export interface ChocolateCatalogItem {
  id: string;
  name: string;
  unitPrice: number;
  allowedQuantities: number[];
}

export const STUDIO_CHOCOLATES: ChocolateCatalogItem[] = [
  { id: 'choc-kitkat', name: 'KitKat', unitPrice: 10, allowedQuantities: [3, 5, 12, 15, 23, 25] },
  { id: 'choc-dairymilk', name: 'Dairy Milk', unitPrice: 10, allowedQuantities: [3, 5, 12, 15, 23, 25] },
  { id: 'choc-munch', name: 'Munch', unitPrice: 10, allowedQuantities: [3, 5, 12, 15, 23, 25] },
  { id: 'choc-5star', name: '5 Star', unitPrice: 10, allowedQuantities: [3, 5, 12, 15, 23, 25] },
  { id: 'choc-milkybar', name: 'Milky Bar', unitPrice: 10, allowedQuantities: [3, 5, 12, 15, 23, 25] },
  { id: 'choc-galaxy', name: 'Galaxy', unitPrice: 120, allowedQuantities: [3, 5] },
  { id: 'choc-ferrero', name: 'Ferrero Rocher', unitPrice: 50, allowedQuantities: [6, 12] },
  { id: 'choc-kinder', name: 'Kinder Bueno', unitPrice: 120, allowedQuantities: [2, 3, 5] },
  { id: 'choc-toblerone', name: 'Toblerone', unitPrice: 140, allowedQuantities: [1, 2, 3] },
];

export const RIBBON_OPTIONS = [
  { id: 'none', name: 'No Ribbon', price: 0 },
  { id: 'pearl-white', name: 'Pearl White Ribbon', price: 30 },
  { id: 'just-for-you', name: 'Just For You White Ribbon', price: 25 },
  { id: 'satin-black', name: 'Satin Black Ribbon', price: 15 },
  { id: 'satin-purple', name: 'Satin Purple Ribbon', price: 15 },
] as const;

export const ARTIFICIAL_DECOR_COLORS = ['Red', 'White', 'Pink'] as const;
export const ARTIFICIAL_DECOR_UNIT_PRICE = 15;
export const ARTIFICIAL_DECOR_QUANTITIES = [0, 3, 4, 5] as const;

export const MINI_FLOWER_UNIT_PRICE = 10;
export const MINI_FLOWER_QUICK_QUANTITIES = [0, 3, 4, 5] as const;

// ============================================================
// MODULE 1: RESIN ART RULES & PRICING
// ============================================================

export type ResinMainProductId =
  | 'resin_keychain'
  | 'resin_frame'
  | 'resin_clock'
  | 'resin_bookmark'
  | 'resin_fridge_magnet';

export const RESIN_MAIN_PRODUCTS: Array<{ id: ResinMainProductId; name: string }> = [
  { id: 'resin_keychain', name: 'Resin Keychain' },
  { id: 'resin_frame', name: 'Resin Frame' },
  { id: 'resin_clock', name: 'Resin Clock' },
  { id: 'resin_bookmark', name: 'Resin Bookmark' },
  { id: 'resin_fridge_magnet', name: 'Resin Fridge Magnet' },
];

export type ResinKeychainTypeId = 'letter' | 'photo' | 'diamond_heart' | 'spotify';

export const RESIN_KEYCHAIN_TYPES: Array<{
  id: ResinKeychainTypeId;
  name: string;
  baseHint: string;
}> = [
  { id: 'letter', name: 'Resin Letter Keychain', baseHint: 'Base ₹10 + Letter ₹40/₹80' },
  { id: 'photo', name: 'Resin Photo Keychain', baseHint: 'Base ₹10 + Shape & Photo' },
  { id: 'diamond_heart', name: 'Diamond-Cut Heart Keychain', baseHint: 'Base ₹10 + Transparent Resin ₹100' },
  { id: 'spotify', name: 'Spotify Keychain', baseHint: 'Base ₹10 + Spotify Code/Text' },
];

export const RESIN_AVAILABLE_COLOURS = [
  'Pink',
  'Purple',
  'Blue',
  'Golden Flakes',
  'Silver Flakes',
  'Black',
  'White',
  'Green',
  'Yellow',
] as const;

export const RESIN_GLITTER_COLOURS = [
  'Blue Glitter',
  'White Glitter',
  'Red Glitter',
  'Yellow Glitter',
] as const;

export function getResinColourTierCharge(selectedCount: number): number {
  const n = Math.max(0, Math.min(3, Math.floor(selectedCount)));
  if (n === 0) return 0;
  if (n === 1) return 15;
  if (n === 2) return 30;
  return 40;
}

export const RESIN_FRAME_SIZES = [
  { id: '6in', name: '6 Inch', basePrice: 300, seaThemeCharge: 100 },
  { id: '8in', name: '8 Inch', basePrice: 400, seaThemeCharge: 150 },
  { id: '10in', name: '10 Inch', basePrice: 700, seaThemeCharge: 200 },
  { id: '12in', name: '12 Inch', basePrice: 1000, seaThemeCharge: 250 },
  { id: '14in', name: '14 Inch', basePrice: 1500, seaThemeCharge: 300 },
] as const;

export const RESIN_CLOCK_DESIGNS = [
  { id: 'classic_round', name: 'Classic Round Resin Clock Frame', note: 'Included with ₹200 clock base', needsConfirm: false },
  { id: 'geode_edge', name: 'Geode Edge Resin Clock Frame', note: 'Price to be confirmed by Givento.in.', needsConfirm: true },
  { id: 'ocean_wave', name: 'Ocean Wave Clock Frame', note: 'Use Ocean / Sea Theme pricing by frame size', needsConfirm: false },
] as const;

export const RESIN_PHOTO_BASE_SIZES = [5, 10, 15, 20, 25] as const;

export function getResinPhotoUnitPrice(sizeCm: number, mode: 'keychain_magnet' | 'frame_common'): number {
  if (sizeCm <= 5) return 10;
  if (sizeCm <= 10) return 20;
  if (sizeCm <= 15) return 25;
  const extraSteps = Math.ceil((sizeCm - 15) / 5);
  return 25 + extraSteps * (mode === 'keychain_magnet' ? 5 : 50);
}

export type ResinTextTypeId = 'none' | 'single' | 'multi' | 'paragraph';

export function getResinTextPrice(
  textType: ResinTextTypeId,
  adminConfig?: CustomStudioAdminConfig
): number {
  if (textType === 'single') return 15;
  if (textType === 'multi') return 30;
  if (textType === 'paragraph') {
    const raw = adminConfig?.resinParagraphTextPrice ?? 50;
    return Math.min(60, Math.max(50, raw));
  }
  return 0;
}

export const RESIN_BOOKMARK_BASE = 60;
export const RESIN_CLOCK_BASE = 200;
export const RESIN_KEYCHAIN_BASE = 10;
export const RESIN_MAGNET_EXTRA_CHARGE = 15;
export const RESIN_FRAME_PACKAGING_FEE = 50;
export const RESIN_GIFT_PACKAGING_FEE = 20;

// ============================================================
// MODULE 2: BOUQUET RULES & PRICING
// ============================================================

export type BouquetCategoryId =
  | 'chocolate'
  | 'artificial_flower'
  | 'pipe_cleaner'
  | 'photo_card'
  | 'jewellery'
  | 'mixed';

export const BOUQUET_CATEGORIES: Array<{ id: BouquetCategoryId; name: string }> = [
  { id: 'chocolate', name: 'Chocolate Bouquet' },
  { id: 'artificial_flower', name: 'Artificial Flower Bouquet' },
  { id: 'pipe_cleaner', name: 'Pipe Cleaner Bouquet' },
  { id: 'photo_card', name: 'Photo Card Bouquet' },
  { id: 'jewellery', name: 'Jewellery Bouquet' },
  { id: 'mixed', name: 'Mixed Bouquet' },
];

export const ARTIFICIAL_BOUQUET_QUANTITIES = [3, 7, 15, 22] as const;
export const ARTIFICIAL_BOUQUET_UNIT_PRICE = 15;

export const PIPE_CLEANER_LILY_COLORS = ['Pink', 'Violet', 'Blue', 'White'] as const;
export const PIPE_CLEANER_LILY_PRICE = 70;
export const PIPE_CLEANER_SUNFLOWER_PRICE = 80;
export const PIPE_CLEANER_EXTRA_DECOR_PRICE = 30;

export const BOUQUET_SHEET_COLORS = ['Black', 'White', 'Purple', 'Blue', 'Yellow', 'Green'] as const;
export const BOUQUET_FLOWER_SHEET_COLORS = [
  ...BOUQUET_SHEET_COLORS,
  'Net Black',
  'Net White',
] as const;
export const BOUQUET_SHEET_UNIT_PRICE = 20;

export function getBouquetPieceCount(input: {
  bouquetCategory?: BouquetCategoryId;
  chocolateSelections?: Array<{ id: string; quantity: number }>;
  artificialFlowerQty?: number;
  pipeLilyQty?: number;
  pipeSunflowerQty?: number;
  photoCardSizeCm?: 5 | 10;
  photoCardQty?: number;
  selectedProducts?: Array<{ productId: string; quantity: number }>;
}): number {
  const bCat = input.bouquetCategory || 'chocolate';
  if (bCat === 'chocolate') {
    return (input.chocolateSelections || []).reduce((s, x) => s + Math.max(0, x.quantity || 0), 0);
  }
  if (bCat === 'artificial_flower') {
    return Math.max(0, input.artificialFlowerQty || 3);
  }
  if (bCat === 'pipe_cleaner') {
    return Math.max(0, (input.pipeLilyQty || 0) + (input.pipeSunflowerQty || 0));
  }
  if (bCat === 'photo_card') {
    const sz = input.photoCardSizeCm === 10 ? 10 : 5;
    return Math.max(sz === 5 ? 12 : 6, input.photoCardQty || (sz === 5 ? 12 : 6));
  }
  return (input.selectedProducts || []).reduce((s, x) => s + Math.max(0, x.quantity || 0), 0);
}

export function getBouquetSheetCount(pieceCount: number): 1 | 2 | 3 | 4 {
  if (pieceCount <= 5) return 1;
  if (pieceCount <= 8) return 2;
  if (pieceCount <= 15) return 3;
  return 4;
}

export const BOUQUET_SIZE_PREP = [
  { id: 'small', name: 'Small', charge: 60 },
  { id: 'medium', name: 'Medium', charge: 100 },
  { id: 'large', name: 'Large', charge: 120 },
] as const;

// ============================================================
// MODULE 3: HAMPER RULES & PRICING
// ============================================================

export type HamperTypeId = 'premium' | 'cardboard' | 'pvc';
export type StudioSizeId = 'small' | 'medium' | 'large';

export const HAMPER_TYPES: Array<{
  id: HamperTypeId;
  name: string;
  prices: Record<StudioSizeId, number>;
}> = [
  { id: 'premium', name: 'Premium Gift Hamper', prices: { small: 250, medium: 300, large: 350 } },
  { id: 'cardboard', name: 'Cardboard Box Gift Hamper', prices: { small: 20, medium: 50, large: 40 } },
  { id: 'pvc', name: 'Transparent PVC Bag Gift Hamper', prices: { small: 100, medium: 150, large: 200 } },
];

export const HAMPER_DECOR_CHARGE_BY_SIZE: Record<StudioSizeId, number> = {
  small: 60,
  medium: 100,
  large: 150,
};

export type HamperWishPrintType = 'none' | 'short' | 'lines3' | 'lines6_10' | 'paragraph';

export const HAMPER_WISH_PRINT_OPTIONS: Array<{
  id: HamperWishPrintType;
  label: string;
  priceLabel: string;
  fixedPrice: number;
}> = [
  { id: 'none', label: 'No Wish Card', priceLabel: '₹0', fixedPrice: 0 },
  { id: 'short', label: 'Short message', priceLabel: '₹10', fixedPrice: 10 },
  { id: 'lines3', label: '3 lines', priceLabel: '₹15', fixedPrice: 15 },
  { id: 'lines6_10', label: '6–10 lines', priceLabel: '₹20', fixedPrice: 20 },
  { id: 'paragraph', label: 'Paragraph', priceLabel: '₹25–₹30', fixedPrice: 25 },
];

// ============================================================
// COMPLETE CUSTOM SELECTION SPEC + AUTHORITATIVE CALCULATOR
// ============================================================

export interface CustomStudioSelection {
  module: CustomGiftModule;
  shippingRegion?: 'tamil_nadu' | 'outside_tn';

  // --- Resin State ---
  resinProduct?: ResinMainProductId;
  resinKeychainType?: ResinKeychainTypeId;
  letterCount?: 1 | 2;
  letters?: string[];
  wantCustomName?: boolean;
  customNameText?: string;
  resinShape?: 'Circle' | 'Heart' | 'Square';
  resinColours?: string[];
  wantGlitter?: boolean;
  glitterColours?: string[];
  wantPhoto?: boolean;
  photoSizeCm?: number;
  photoQty?: number;
  wantPhotoCard?: boolean; // Diamond-cut heart keychain
  wantSpotifyCode?: boolean;
  spotifyCodeText?: string;
  resinTextType?: ResinTextTypeId;
  wantKeychainText?: boolean; // Diamond-cut / Spotify
  resinCustomText?: string;
  resinFrameSizeId?: '6in' | '8in' | '10in' | '12in' | '14in';
  wantSeaTheme?: boolean;
  resinClockDesignId?: 'classic_round' | 'geode_edge' | 'ocean_wave';
  wantGoldenFlakes?: boolean;
  wantSilverFlakes?: boolean;
  wantPearls?: boolean;
  wantStones?: boolean;
  wantResinFramePackaging?: boolean;
  wantGiftPackaging?: boolean;

  // --- Bouquet State ---
  bouquetCategory?: BouquetCategoryId;
  chocolateSelections?: Array<{ id: string; quantity: number }>;
  artificialFlowerQty?: number; // 3 | 7 | 15 | 22
  pipeLilyQty?: number;
  pipeLilyColor?: string;
  pipeLilyExtraDecor?: boolean;
  pipeSunflowerQty?: number;
  pipeSunflowerExtraDecor?: boolean;
  photoCardSizeCm?: 5 | 10;
  photoCardQty?: number;
  selectedProducts?: Array<{ productId: string; quantity: number }>;
  bouquetSheetColor?: string;
  ribbonId?: string;
  artificialDecorColor?: string;
  artificialDecorQty?: number;
  miniFlowerQty?: number;
  wantWishCard?: boolean;
  wishCardMessage?: string;
  bouquetSize?: StudioSizeId;

  // --- Hamper State ---
  hamperType?: HamperTypeId;
  hamperSize?: StudioSizeId;
  hamperWishType?: HamperWishPrintType;
  hamperWishMessage?: string;
}

export interface StudioLineItem {
  label: string;
  amount: number;
  note?: string;
  needsConfirmation?: boolean;
}

export interface StudioCalculationResult {
  lineItems: StudioLineItem[];
  basePrice: number;
  subtotalBeforeShipping: number;
  shippingCharge: number;
  total: number;
  needsConfirmation: boolean;
}

export function computeResinShipping(
  resinProduct: ResinMainProductId | undefined,
  region: 'tamil_nadu' | 'outside_tn',
  subtotalBeforeShipping: number,
  shippingRules?: ShippingRule[]
): { fee: number; label: string } {
  const interstateRule = shippingRules?.find((r) => r.region === 'interstate' && r.isActive);
  const interstateBase = interstateRule?.baseCharge ?? 70;
  const interstateFreeThreshold = interstateRule?.freeThreshold ?? 999;

  if (resinProduct === 'resin_frame') {
    if (region === 'tamil_nadu') {
      return { fee: 0, label: 'Free shipping within Tamil Nadu' };
    }
    const fee =
      interstateFreeThreshold > 0 && subtotalBeforeShipping >= interstateFreeThreshold
        ? 0
        : interstateBase;
    return {
      fee,
      label: fee === 0 ? `Free Pan-India Courier (≥ ₹${interstateFreeThreshold})` : 'Outside Tamil Nadu Courier',
    };
  }

  if (region === 'tamil_nadu') {
    return { fee: 60, label: 'Resin Standard Shipping (Tamil Nadu)' };
  }
  const fee =
    interstateFreeThreshold > 0 && subtotalBeforeShipping >= interstateFreeThreshold
      ? 0
      : Math.max(60, interstateBase);
  return {
    fee,
    label: fee === 0 ? `Free Pan-India Courier (≥ ₹${interstateFreeThreshold})` : 'Outside Tamil Nadu Courier',
  };
}

export function computeCustomStudioTotals(
  input: CustomStudioSelection,
  catalogPriceById: Map<string, number>,
  adminConfig?: CustomStudioAdminConfig,
  shippingRules?: ShippingRule[],
  includeShipping = true
): StudioCalculationResult {
  const lineItems: StudioLineItem[] = [];
  let needsConfirmation = false;
  let basePrice = 0;

  if (input.module === 'resin') {
    const product = input.resinProduct || 'resin_keychain';
    const isFrameOrClock = product === 'resin_frame' || product === 'resin_clock';

    // 1. Base product price
    if (product === 'resin_keychain') {
      const kcType = input.resinKeychainType || 'letter';
      lineItems.push({ label: 'Keychain base', amount: RESIN_KEYCHAIN_BASE });
      basePrice += RESIN_KEYCHAIN_BASE;

      if (kcType === 'letter') {
        const count = input.letterCount === 2 ? 2 : 1;
        const letterAmt = count === 2 ? 80 : 40;
        lineItems.push({
          label: `${count === 2 ? 'Two' : 'One'} transparent resin ${count === 2 ? 'letters' : 'letter'} (${(input.letters || ['A']).slice(0, count).join(', ')})`,
          amount: letterAmt,
        });
        basePrice += letterAmt;
        if (input.wantCustomName) {
          lineItems.push({ label: 'Custom name printing', amount: 25 });
        }
      } else if (kcType === 'photo') {
        if (input.resinShape) {
          lineItems.push({ label: `Shape: ${input.resinShape}`, amount: 0 });
        }
      } else if (kcType === 'diamond_heart') {
        lineItems.push({ label: 'Transparent diamond-cut heart resin', amount: 100 });
        basePrice += 100;
        if (input.wantPhotoCard) {
          lineItems.push({ label: 'Photo card', amount: 25 });
        }
        if (input.wantKeychainText) {
          lineItems.push({ label: 'Text customization', amount: 20 });
        }
      } else if (kcType === 'spotify') {
        if (input.wantSpotifyCode) {
          lineItems.push({ label: 'Spotify code', amount: 15 });
        }
        if (input.wantKeychainText) {
          lineItems.push({ label: 'Text customization', amount: 10 });
        }
      }
    } else if (product === 'resin_fridge_magnet') {
      lineItems.push({ label: 'Fridge magnet charge', amount: RESIN_MAGNET_EXTRA_CHARGE });
      basePrice += RESIN_MAGNET_EXTRA_CHARGE;
    } else if (product === 'resin_frame') {
      const size =
        RESIN_FRAME_SIZES.find((s) => s.id === input.resinFrameSizeId) || RESIN_FRAME_SIZES[0];
      lineItems.push({ label: `Resin Frame (${size.name})`, amount: size.basePrice });
      basePrice += size.basePrice;
      if (input.wantSeaTheme) {
        lineItems.push({ label: `Sea Theme (${size.name})`, amount: size.seaThemeCharge });
      }
    } else if (product === 'resin_clock') {
      const size =
        RESIN_FRAME_SIZES.find((s) => s.id === input.resinFrameSizeId) || RESIN_FRAME_SIZES[0];
      lineItems.push({ label: 'Clock Base Price', amount: RESIN_CLOCK_BASE });
      basePrice += RESIN_CLOCK_BASE;
      lineItems.push({ label: `Resin Clock Frame (${size.name})`, amount: size.basePrice });
      basePrice += size.basePrice;
      if (input.wantSeaTheme) {
        lineItems.push({ label: `Ocean / Sea Theme (${size.name})`, amount: size.seaThemeCharge });
      }
    } else if (product === 'resin_bookmark') {
      lineItems.push({ label: 'Plain Resin Bookmark Base', amount: RESIN_BOOKMARK_BASE });
      basePrice += RESIN_BOOKMARK_BASE;
      if (input.wantSpotifyCode) {
        lineItems.push({ label: 'Spotify code', amount: 15 });
      }
    }

    // 2. Colour customization
    const selectedColours = (input.resinColours || []).slice(0, 3);
    const colourAmt = getResinColourTierCharge(selectedColours.length);
    if (colourAmt > 0) {
      lineItems.push({
        label: `Colours (${selectedColours.join(', ')})`,
        amount: colourAmt,
      });
    }

    // 3. Glitter customization (same colour pricing; avoid duplicate decorative charge!)
    const selectedGlitters = input.wantGlitter ? (input.glitterColours || []).slice(0, 3) : [];
    const glitterColourAmt = getResinColourTierCharge(selectedGlitters.length);
    if (glitterColourAmt > 0) {
      lineItems.push({
        label: `Glitter (${selectedGlitters.join(', ')})`,
        amount: glitterColourAmt,
      });
    }

    // 4. Photo customization
    if (input.wantPhoto && (input.photoQty || 0) > 0) {
      const sizeCm = input.photoSizeCm || 5;
      const qty = Math.max(1, input.photoQty || 1);
      const unitPhoto = getResinPhotoUnitPrice(
        sizeCm,
        product === 'resin_keychain' || product === 'resin_fridge_magnet' || product === 'resin_bookmark'
          ? 'keychain_magnet'
          : 'frame_common'
      );
      lineItems.push({
        label: `Photo (${qty} × ${sizeCm} cm)`,
        amount: unitPhoto * qty,
      });
    }

    // 5. Text customization (single/multi/paragraph; skip if handled by keychain-specific toggle above)
    const usesCommonText =
      product === 'resin_frame' ||
      product === 'resin_clock' ||
      product === 'resin_bookmark' ||
      product === 'resin_fridge_magnet' ||
      (product === 'resin_keychain' && input.resinKeychainType === 'photo');

    if (usesCommonText && input.resinTextType && input.resinTextType !== 'none') {
      const textAmt = getResinTextPrice(input.resinTextType, adminConfig);
      const label =
        input.resinTextType === 'single'
          ? 'Single-line text'
          : input.resinTextType === 'multi'
          ? 'Multi-line text'
          : 'Paragraph text (₹50–₹60)';
      lineItems.push({ label, amount: textAmt });
    }

    // 6. Textures & Decorative additions (avoiding duplicate charges if chosen in colours/glitter!)
    const hasGoldenInColour = selectedColours.includes('Golden Flakes');
    const hasSilverInColour = selectedColours.includes('Silver Flakes');

    if (input.wantGoldenFlakes && !hasGoldenInColour) {
      lineItems.push({ label: 'Golden flakes', amount: 20 });
    }
    if (input.wantSilverFlakes && !hasSilverInColour) {
      lineItems.push({ label: 'Silver flakes', amount: 20 });
    }
    if (input.wantPearls) {
      lineItems.push({ label: 'Pearls', amount: isFrameOrClock ? 50 : 20 });
    }
    if (input.wantStones) {
      if (isFrameOrClock) {
        const confStones = adminConfig?.resinFrameStonesPrice ?? 0;
        if (confStones >= 120) {
          lineItems.push({ label: 'Stones decoration', amount: confStones });
        } else {
          needsConfirmation = true;
          lineItems.push({
            label: 'Stones decoration (₹120–₹200)',
            amount: 0,
            note: 'Price to be confirmed by Givento.in.',
            needsConfirmation: true,
          });
        }
      } else {
        lineItems.push({ label: 'Stones decoration', amount: 30 });
      }
    }

    // 7. Optional Packaging
    if (product === 'resin_frame' && input.wantResinFramePackaging) {
      lineItems.push({ label: 'Resin Frame Packaging', amount: RESIN_FRAME_PACKAGING_FEE });
    }
    if (input.wantGiftPackaging) {
      lineItems.push({ label: 'Gift Packaging', amount: RESIN_GIFT_PACKAGING_FEE });
    }

    const subtotalBeforeShipping = lineItems.reduce((s, x) => s + x.amount, 0);
    const region = input.shippingRegion || 'tamil_nadu';
    const shipInfo = includeShipping
      ? computeResinShipping(product, region, subtotalBeforeShipping, shippingRules)
      : { fee: 0, label: 'Calculated at checkout' };

    if (includeShipping) {
      lineItems.push({ label: `Shipping (${shipInfo.label})`, amount: shipInfo.fee });
    }

    const total = subtotalBeforeShipping + shipInfo.fee;
    return {
      lineItems,
      basePrice,
      subtotalBeforeShipping,
      shippingCharge: shipInfo.fee,
      total,
      needsConfirmation,
    };
  }

  if (input.module === 'bouquet') {
    const bCat = input.bouquetCategory || 'chocolate';

    if (bCat === 'chocolate') {
      (input.chocolateSelections || []).forEach((sel) => {
        const choc = STUDIO_CHOCOLATES.find((c) => c.id === sel.id);
        if (choc && sel.quantity > 0) {
          const amt = choc.unitPrice * sel.quantity;
          lineItems.push({ label: `${sel.quantity} × ${choc.name}`, amount: amt });
          basePrice += amt;
        }
      });
    } else if (bCat === 'artificial_flower') {
      const qty = input.artificialFlowerQty || 3;
      const amt = qty * ARTIFICIAL_BOUQUET_UNIT_PRICE;
      lineItems.push({ label: `${qty} Artificial Flowers (₹15/pc)`, amount: amt });
      basePrice += amt;
    } else if (bCat === 'pipe_cleaner') {
      const lilyQty = Math.max(0, input.pipeLilyQty || 0);
      if (lilyQty > 0) {
        const amt = lilyQty * PIPE_CLEANER_LILY_PRICE;
        lineItems.push({
          label: `${lilyQty} × Pipe Cleaner Lily (${input.pipeLilyColor || 'Pink'}, incl. leaf & spring)`,
          amount: amt,
        });
        basePrice += amt;
        if (input.pipeLilyExtraDecor) {
          lineItems.push({ label: 'Lily optional leaf & daisy decoration', amount: PIPE_CLEANER_EXTRA_DECOR_PRICE });
        }
      }
      const sunQty = Math.max(0, input.pipeSunflowerQty || 0);
      if (sunQty > 0) {
        const amt = sunQty * PIPE_CLEANER_SUNFLOWER_PRICE;
        lineItems.push({
          label: `${sunQty} × Pipe Cleaner Sunflower (with stick & leaf)`,
          amount: amt,
        });
        basePrice += amt;
        if (input.pipeSunflowerExtraDecor) {
          lineItems.push({ label: 'Sunflower optional daisy decoration', amount: PIPE_CLEANER_EXTRA_DECOR_PRICE });
        }
      }
    } else if (bCat === 'photo_card') {
      const sz = input.photoCardSizeCm === 10 ? 10 : 5;
      const qty = Math.max(sz === 5 ? 12 : 6, input.photoCardQty || (sz === 5 ? 12 : 6));
      const unit = sz === 5 ? 5 : 10;
      const amt = qty * unit;
      lineItems.push({ label: `${qty} × ${sz} cm Photo Cards (₹${unit}/card)`, amount: amt });
      basePrice += amt;
    } else if (bCat === 'jewellery' || bCat === 'mixed') {
      (input.selectedProducts || []).forEach((sp) => {
        const unit = catalogPriceById.get(sp.productId) ?? 0;
        const qty = Math.max(1, sp.quantity);
        if (unit > 0) {
          lineItems.push({ label: `${qty} × Catalog Item`, amount: unit * qty });
          basePrice += unit * qty;
        } else {
          needsConfirmation = true;
          lineItems.push({
            label: `${qty} × Catalog Item`,
            amount: 0,
            note: 'Price to be confirmed by Givento.in.',
            needsConfirmation: true,
          });
        }
      });
    }

    // Common bouquet customizations (auto sheet count based on piece count)
    const pieceCount = getBouquetPieceCount(input);
    const sheetQty = getBouquetSheetCount(pieceCount);
    const isFlowerBouquet = bCat === 'artificial_flower' || bCat === 'pipe_cleaner';
    const chosenSheet =
      !isFlowerBouquet && (input.bouquetSheetColor === 'Net Black' || input.bouquetSheetColor === 'Net White')
        ? 'Black'
        : input.bouquetSheetColor || 'Black';
    lineItems.push({
      label: `${sheetQty} × ${chosenSheet} Bouquet Sheet (${pieceCount} pcs)`,
      amount: sheetQty * BOUQUET_SHEET_UNIT_PRICE,
    });

    const ribbon = RIBBON_OPTIONS.find((r) => r.id === input.ribbonId) || RIBBON_OPTIONS[0];
    if (ribbon.price > 0) {
      lineItems.push({ label: ribbon.name, amount: ribbon.price });
    }

    const artDecQty = Math.max(0, input.artificialDecorQty || 0);
    if (artDecQty > 0) {
      lineItems.push({
        label: `${artDecQty} × Artificial Flower Decor (${input.artificialDecorColor || 'Red'})`,
        amount: artDecQty * ARTIFICIAL_DECOR_UNIT_PRICE,
      });
    }

    const miniQty = Math.max(0, input.miniFlowerQty || 0);
    if (miniQty > 0) {
      lineItems.push({
        label: `${miniQty} × Mini Flower Decor`,
        amount: miniQty * MINI_FLOWER_UNIT_PRICE,
      });
    }

    if (input.wantWishCard) {
      const wishPrice = adminConfig?.bouquetWishCardPrice ?? 0;
      if (wishPrice > 0) {
        lineItems.push({ label: 'Wish Card (White bg, stylish font)', amount: wishPrice });
      } else {
        needsConfirmation = true;
        lineItems.push({
          label: 'Wish Card (White bg, stylish font)',
          amount: 0,
          note: 'Price to be confirmed by Givento.in.',
          needsConfirmation: true,
        });
      }
    }

    const prepSize =
      BOUQUET_SIZE_PREP.find((s) => s.id === input.bouquetSize) || BOUQUET_SIZE_PREP[0];
    lineItems.push({
      label: `Bouquet Preparation (${prepSize.name})`,
      amount: prepSize.charge,
    });

    const total = lineItems.reduce((s, x) => s + x.amount, 0);
    return {
      lineItems,
      basePrice,
      subtotalBeforeShipping: total,
      shippingCharge: 0,
      total,
      needsConfirmation,
    };
  }

  // MODULE 3: HAMPER
  const hamperType = HAMPER_TYPES.find((h) => h.id === input.hamperType) || HAMPER_TYPES[0];
  const hamperSize: StudioSizeId = input.hamperSize || 'small';
  const hamperBase = hamperType.prices[hamperSize];
  const decorFee = HAMPER_DECOR_CHARGE_BY_SIZE[hamperSize];

  lineItems.push({ label: `${hamperType.name} (${hamperSize})`, amount: hamperBase });
  basePrice += hamperBase;
  lineItems.push({ label: `Decoration Charge (${hamperSize})`, amount: decorFee });

  // Catalog items
  (input.selectedProducts || []).forEach((sp) => {
    const unit = catalogPriceById.get(sp.productId) ?? 0;
    const qty = Math.max(1, sp.quantity);
    if (unit > 0) {
      lineItems.push({ label: `${qty} × Store Product`, amount: unit * qty });
    } else {
      needsConfirmation = true;
      lineItems.push({
        label: `${qty} × Store Product`,
        amount: 0,
        note: 'Price to be confirmed by Givento.in.',
        needsConfirmation: true,
      });
    }
  });

  // Chocolates
  (input.chocolateSelections || []).forEach((sel) => {
    const choc = STUDIO_CHOCOLATES.find((c) => c.id === sel.id);
    if (choc && sel.quantity > 0) {
      lineItems.push({
        label: `${sel.quantity} × ${choc.name}`,
        amount: choc.unitPrice * sel.quantity,
      });
    }
  });

  // Optional Bouquet-style Decorations for Hamper (No bouquet sheets)
  const ribbon = RIBBON_OPTIONS.find((r) => r.id === input.ribbonId) || RIBBON_OPTIONS[0];
  if (ribbon.price > 0) {
    lineItems.push({ label: ribbon.name, amount: ribbon.price });
  }

  const artDecQty = Math.max(0, input.artificialDecorQty || 0);
  if (artDecQty > 0) {
    lineItems.push({
      label: `${artDecQty} × Artificial Flower Decor (${input.artificialDecorColor || 'Red'})`,
      amount: artDecQty * ARTIFICIAL_DECOR_UNIT_PRICE,
    });
  }

  const miniQty = Math.max(0, input.miniFlowerQty || 0);
  if (miniQty > 0) {
    lineItems.push({
      label: `${miniQty} × Mini Flower Decor`,
      amount: miniQty * MINI_FLOWER_UNIT_PRICE,
    });
  }

  if ((input.photoCardQty || 0) > 0) {
    const sz = input.photoCardSizeCm === 10 ? 10 : 5;
    const unit = sz === 5 ? 5 : 10;
    lineItems.push({
      label: `${input.photoCardQty} × ${sz} cm Photo Cards`,
      amount: (input.photoCardQty || 0) * unit,
    });
  }

  if (input.hamperWishType && input.hamperWishType !== 'none') {
    if (input.hamperWishType === 'paragraph') {
      const confPara = adminConfig?.hamperWishParagraphPrice ?? 25;
      lineItems.push({
        label: 'Wish Card Printing (Paragraph ₹25–₹30)',
        amount: Math.min(30, Math.max(25, confPara)),
      });
    } else {
      const opt = HAMPER_WISH_PRINT_OPTIONS.find((o) => o.id === input.hamperWishType);
      if (opt) {
        lineItems.push({
          label: `Wish Card Printing (${opt.label})`,
          amount: opt.fixedPrice,
        });
      }
    }
  }

  const total = lineItems.reduce((s, x) => s + x.amount, 0);
  return {
    lineItems,
    basePrice,
    subtotalBeforeShipping: total,
    shippingCharge: 0,
    total,
    needsConfirmation,
  };
}
