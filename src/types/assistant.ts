export type GiftMainCategory =
  | 'Bouquet'
  | 'Gift Hamper'
  | 'Resin Art'
  | 'Frames'
  | 'Jewellery'
  | 'Photo Cards'
  | 'Others';

export type BouquetCategoryType =
  | 'Chocolate Bouquet'
  | 'Artificial Flower Bouquet'
  | 'Pipe Cleaner Bouquet'
  | 'Photo Card Bouquet'
  | 'Jewellery Bouquet'
  | 'Mixed Bouquet';

export type HamperTypeId = 'premium' | 'cardboard_box' | 'pvc_bag';
export type GiftSizeKey = 'small' | 'medium' | 'large';
export type ResinMainProduct =
  | 'Resin Keychain'
  | 'Resin Frame'
  | 'Resin Clock'
  | 'Resin Bookmark'
  | 'Resin Fridge Magnet';

export type ResinKeychainType =
  | 'Resin Letter Keychain'
  | 'Resin Photo Keychain'
  | 'Diamond-Cut Heart Keychain'
  | 'Spotify Keychain';

export interface BudgetOption {
  id: string;
  label: string;
  min?: number;
  max?: number;
  isCustom?: boolean;
  isActive: boolean;
}

export interface AssistantQuestionsConfig {
  q1Prompt: string;
  q1Categories: GiftMainCategory[];
  q2Prompt: string;
  q3Prompt: string;
  q3Occasions: string[];
  q4Prompt: string;
  q4Recipients: string[];
  resinMainPrompt: string;
  resinKeychainPrompt: string;
  wishCardPrompt: string;
  wishCardQuestionPrompt: string;
}

export interface ChocolateItemConfig {
  id: string;
  name: string;
  unitPrice: number;
  quantities: number[];
  isActive: boolean;
}

export interface PipeCleanerTypeConfig {
  id: 'lily' | 'sunflower';
  name: string;
  unitPrice: number;
  colors: string[];
  includedNote: string;
  optionalDecorationLabel: string;
  optionalDecorationPrice: number;
  isActive: boolean;
}

export interface PhotoCardSizeConfig {
  id: string;
  label: string;
  unitPrice: number;
  stepQuantity: number;
  presetQuantities: number[];
  isActive: boolean;
}

export interface RibbonOptionConfig {
  id: string;
  name: string;
  price: number;
  isActive: boolean;
}

export interface BouquetSizeChargeConfig {
  id: GiftSizeKey;
  label: string;
  preparationCharge: number;
  guidance: string;
  isActive: boolean;
}

export interface WishCardPriceOption {
  id: string;
  label: string;
  price: number;
  maxPrice?: number;
  requiresConfirmation?: boolean;
  description?: string;
  isActive: boolean;
}

export interface BouquetAssistantConfig {
  chocolates: ChocolateItemConfig[];
  artificialFlowerUnitPrice: number;
  artificialFlowerQuantities: number[];
  pipeCleanerTypes: PipeCleanerTypeConfig[];
  photoCardSizes: PhotoCardSizeConfig[];
  sheetColors: string[];
  sheetUnitPrice: number;
  maxSheets: number;
  ribbons: RibbonOptionConfig[];
  artificialDecoColors: string[];
  artificialDecoUnitPrice: number;
  artificialDecoQuantities: number[];
  miniFlowerUnitPrice: number;
  miniFlowerPresetQuantities: number[];
  wishCardEnabled: boolean;
  wishCardPrice: number;
  wishCardUseTiers: boolean;
  wishCardTiers: WishCardPriceOption[];
  sizes: BouquetSizeChargeConfig[];
}

export interface HamperTypeConfig {
  id: HamperTypeId;
  name: string;
  pricesBySize: Record<GiftSizeKey, number>;
  isActive: boolean;
}

export interface HamperExtraDecorationConfig {
  id: string;
  name: string;
  price: number;
  requiresConfirmation?: boolean;
  isActive: boolean;
}

export interface HamperAssistantConfig {
  types: HamperTypeConfig[];
  decorationChargeBySize: Record<GiftSizeKey, number>;
  optionalDecorations: HamperExtraDecorationConfig[];
  wishCardTiers: WishCardPriceOption[];
}

export interface ResinColorTierPricing {
  single: number;
  double: number;
  triple: number;
}

export interface ResinPhotoSizeConfig {
  id: string;
  label: string;
  sizeCm: number;
  price: number;
  isActive: boolean;
}

export interface ResinTextOptionConfig {
  id: 'single_line' | 'multi_line' | 'paragraph';
  label: string;
  price: number;
  maxPrice?: number;
  requiresConfirmation?: boolean;
  isActive: boolean;
}

export interface ResinFrameSizeConfig {
  id: string;
  label: string;
  basePrice: number;
  seaThemePrice: number | null;
  seaThemeRequiresConfirmation?: boolean;
  isActive: boolean;
}

export interface ResinClockDesignConfig {
  id: string;
  name: string;
  extraPrice: number;
  requiresConfirmation?: boolean;
  isActive: boolean;
}

export interface ResinDecorativeConfig {
  id: string;
  name: string;
  appliesTo: 'all' | 'keychain' | 'frame';
  price: number;
  maxPrice?: number;
  requiresConfirmation?: boolean;
  dedupeColorOrGlitterKey?: string;
  isActive: boolean;
}

export interface ResinPackagingConfig {
  id: string;
  name: string;
  price: number;
  isActive: boolean;
}

export interface ResinAssistantConfig {
  mainProducts: Array<{ id: ResinMainProduct; label: string; isActive: boolean }>;
  keychainTypes: Array<{ id: ResinKeychainType; label: string; isActive: boolean }>;
  keychainBasePrice: number;
  letterPrices: { oneLetter: number; twoLetters: number };
  customNamePrice: number;
  diamondHeartBasePrice: number;
  diamondHeartPhotoCardPrice: number;
  diamondHeartTextPrice: number;
  spotifyCodePrice: number;
  spotifyTextPrice: number;
  fridgeMagnetExtraPrice: number;
  clockBasePrice: number;
  clockDesigns: ResinClockDesignConfig[];
  bookmarkBasePrice: number;
  bookmarkPrintingNotice: string;
  colors: string[];
  colorPricing: ResinColorTierPricing;
  glitterColors: string[];
  glitterPricing: ResinColorTierPricing;
  photoSizes: ResinPhotoSizeConfig[];
  additionalPhoto5cmPrice: number;
  textOptions: ResinTextOptionConfig[];
  frameSizes: ResinFrameSizeConfig[];
  decorations: ResinDecorativeConfig[];
  packagingOptions: ResinPackagingConfig[];
  shipping: {
    resinFrameTamilNadu: number;
    otherResinProducts: number;
    outsideTamilNadu: number;
  };
}

export interface CategoryLinksConfig {
  jewellery: string;
  frames: string;
  photoCards: string;
  bouquets: string;
  hampers: string;
  resinArt: string;
  others: string;
}

export interface AssistantConfig {
  budgetOptions: BudgetOption[];
  questions: AssistantQuestionsConfig;
  categoryLinks: CategoryLinksConfig;
  bouquet: BouquetAssistantConfig;
  hamper: HamperAssistantConfig;
  resin: ResinAssistantConfig;
  genericWishCardPrice: number;
  genericGiftWrapPrice: number;
}

export interface AssistantPriceLine {
  label: string;
  amount: number;
  maxAmount?: number;
  note?: string;
  requiresConfirmation?: boolean;
}

export interface AssistantOrderSummary {
  id: string;
  createdAt: string;
  category: GiftMainCategory;
  budgetLabel: string;
  budgetMin?: number;
  budgetMax?: number;
  occasion?: string;
  recipient?: string;
  subtype?: string;
  details: Record<string, string | string[]>;
  wishCardMessage?: string;
  customText?: string;
  spotifyCode?: string;
  uploadedPhotos?: string[];
  lines: AssistantPriceLine[];
  estimatedTotal: number;
  estimatedMaxTotal?: number;
  hasManualConfirmationItems: boolean;
  exceedsBudget: boolean;
  status: 'New' | 'Reviewed' | 'Confirmed' | 'Closed';
  whatsappMessage: string;
}
