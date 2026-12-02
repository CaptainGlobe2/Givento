export type CustomGiftType = 'bouquet' | 'hamper' | 'resin';

export interface AutoBouquetTier {
  id: 'bq-sm' | 'bq-md' | 'bq-lg' | 'bq-xl';
  label: string;
  rangeLabel: string;
  minItems: number;
  maxItems: number;
  sizePrice: number;
  packingCharge: number;
  workingCharge: number;
}

export const BOUQUET_PACKING_CHARGE = 10;
export const BOUQUET_MAX_PRODUCTS = 18;

export const BOUQUET_AUTO_TIERS: AutoBouquetTier[] = [
  {
    id: 'bq-sm',
    label: 'Small',
    rangeLabel: '1–3 products',
    minItems: 1,
    maxItems: 3,
    sizePrice: 60,
    packingCharge: BOUQUET_PACKING_CHARGE,
    workingCharge: 20,
  },
  {
    id: 'bq-md',
    label: 'Medium',
    rangeLabel: '4–7 products',
    minItems: 4,
    maxItems: 7,
    sizePrice: 80,
    packingCharge: BOUQUET_PACKING_CHARGE,
    workingCharge: 40,
  },
  {
    id: 'bq-lg',
    label: 'Large',
    rangeLabel: '8–12 products',
    minItems: 8,
    maxItems: 12,
    sizePrice: 100,
    packingCharge: BOUQUET_PACKING_CHARGE,
    workingCharge: 60,
  },
  {
    id: 'bq-xl',
    label: 'Extra Large',
    rangeLabel: '13–18 products',
    minItems: 13,
    maxItems: 18,
    sizePrice: 130,
    packingCharge: BOUQUET_PACKING_CHARGE,
    workingCharge: 80,
  },
];

export function getAutoBouquetTier(itemCount: number): AutoBouquetTier {
  const count = Math.max(0, Math.floor(itemCount));
  if (count <= 3) return BOUQUET_AUTO_TIERS[0];
  if (count <= 7) return BOUQUET_AUTO_TIERS[1];
  if (count <= 12) return BOUQUET_AUTO_TIERS[2];
  return BOUQUET_AUTO_TIERS[3];
}

export interface HamperSizeTier {
  id: 'hmp-sm' | 'hmp-md' | 'hmp-lg';
  label: string;
  description: string;
  maxItems: number;
  boxPrice: number;
  packingCharge: number;
  workingCharge: number;
}

export const HAMPER_PACKING_CHARGE = 15;

export const HAMPER_SIZE_TIERS: HamperSizeTier[] = [
  {
    id: 'hmp-sm',
    label: 'Small Hamper',
    description: 'Compact keepsake box for up to 4 treats or gifts.',
    maxItems: 4,
    boxPrice: 180,
    packingCharge: HAMPER_PACKING_CHARGE,
    workingCharge: 40,
  },
  {
    id: 'hmp-md',
    label: 'Medium Hamper',
    description: 'Classic ribbon box ideal for 5 to 7 curated items.',
    maxItems: 7,
    boxPrice: 250,
    packingCharge: HAMPER_PACKING_CHARGE,
    workingCharge: 60,
  },
  {
    id: 'hmp-lg',
    label: 'Large Hamper',
    description: 'Grand keepsake trunk for 8 to 12 treats and keepsakes.',
    maxItems: 12,
    boxPrice: 350,
    packingCharge: HAMPER_PACKING_CHARGE,
    workingCharge: 80,
  },
];

export function getHamperSizeTier(sizeId?: string): HamperSizeTier {
  return HAMPER_SIZE_TIERS.find((t) => t.id === sizeId) || HAMPER_SIZE_TIERS[1];
}

export interface OptionalDecorChoice {
  id: string;
  name: string;
  description: string;
  price: number;
}

export const OPTIONAL_DECOR_CHOICES: OptionalDecorChoice[] = [
  {
    id: 'decor-ribbon',
    name: 'Ribbon',
    description: 'Hand-tied satin ribbon bow finish.',
    price: 25,
  },
  {
    id: 'decor-flower',
    name: 'Flower',
    description: 'Full everlasting crafted floral stem.',
    price: 40,
  },
  {
    id: 'decor-photo-card',
    name: 'Photo Card',
    description: 'Glossy mini keepsake photo print card.',
    price: 30,
  },
  {
    id: 'decor-wish-card',
    name: 'Wish Card',
    description: 'Handwritten personal message wishcard.',
    price: 25,
  },
  {
    id: 'decor-mini-flower',
    name: 'Mini Flower',
    description: 'Delicate mini floral accent cluster.',
    price: 20,
  },
];

export interface HamperChocolateChoice {
  id: string;
  name: string;
  description: string;
  price: number;
}

export const HAMPER_CHOCOLATE_CHOICES: HamperChocolateChoice[] = [
  {
    id: 'choc-kitkat',
    name: 'KitKat Crisp Wafer (4-Finger)',
    description: 'Classic crispy chocolate bar wrapped neatly for gifting.',
    price: 45,
  },
  {
    id: 'choc-silk',
    name: 'Dairy Milk Silk (60g)',
    description: 'Smooth velvety milk chocolate bar for sweet hampers.',
    price: 95,
  },
  {
    id: 'choc-ferrero',
    name: 'Ferrero Rocher (4-Pack)',
    description: 'Gold-wrapped whole hazelnut chocolates.',
    price: 199,
  },
  {
    id: 'choc-almond',
    name: 'Roasted Almond Dark Bar',
    description: 'Rich dark chocolate studded with roasted almonds.',
    price: 160,
  },
];

export interface WrapColorChoice {
  id: string;
  name: string;
  swatch: string;
}

export const BOUQUET_WRAP_COLORS: WrapColorChoice[] = [
  { id: 'wrap-burgundy', name: 'Givento Burgundy & Gold', swatch: '#7A1C3B' },
  { id: 'wrap-ivory', name: 'Cream Ivory & Satin', swatch: '#EFE8E1' },
  { id: 'wrap-blush', name: 'Soft Blush Rose', swatch: '#F2C6D2' },
  { id: 'wrap-charcoal', name: 'Midnight Noir & Gold', swatch: '#231A1D' },
];

export const RESIN_PACKING_CHARGE = 20;
export const RESIN_CLOCK_BASE_PRICE = 200;
export const RESIN_FRAME_BASE_PRICE = 499;

export type ResinKindId =
  | 'resin-keychain'
  | 'resin-bookmark'
  | 'resin-magnet'
  | 'resin-frame'
  | 'resin-clock';

export interface ResinKindConfig {
  id: ResinKindId;
  name: string;
  description: string;
  basePrice: number;
  needsPackaging: boolean;
  needsFrameSize: boolean;
  needsClockStyle: boolean;
  shapes: Array<{ id: string; name: string }>;
}

export const RESIN_KINDS: ResinKindConfig[] = [
  {
    id: 'resin-keychain',
    name: 'Resin Keychain',
    description: 'Hand-poured custom initial or shaped keyring keepsake.',
    basePrice: 199,
    needsPackaging: false,
    needsFrameSize: false,
    needsClockStyle: false,
    shapes: [
      { id: 'initial', name: 'Letter Initial (A–Z)' },
      { id: 'circle', name: 'Circle' },
      { id: 'heart', name: 'Heart' },
      { id: 'square', name: 'Square' },
    ],
  },
  {
    id: 'resin-bookmark',
    name: 'Resin Bookmark',
    description: 'Sleek pressed-floral bookmark with silky tassel.',
    basePrice: 149,
    needsPackaging: false,
    needsFrameSize: false,
    needsClockStyle: false,
    shapes: [
      { id: 'classic', name: 'Classic Rectangle' },
      { id: 'arch', name: 'Soft Arch' },
    ],
  },
  {
    id: 'resin-magnet',
    name: 'Resin Fridge Magnet',
    description: 'Strong-grip mini keepsake magnet for home decor.',
    basePrice: 149,
    needsPackaging: false,
    needsFrameSize: false,
    needsClockStyle: false,
    shapes: [
      { id: 'circle', name: 'Circle' },
      { id: 'heart', name: 'Heart' },
      { id: 'square', name: 'Square' },
    ],
  },
  {
    id: 'resin-frame',
    name: 'Resin Frame',
    description: 'Custom resin keepsake frame with protective studio packaging.',
    basePrice: RESIN_FRAME_BASE_PRICE,
    needsPackaging: true,
    needsFrameSize: true,
    needsClockStyle: false,
    shapes: [
      { id: 'circle', name: 'Circle Frame' },
      { id: 'square', name: 'Square Frame' },
      { id: 'arch', name: 'Arch Frame' },
    ],
  },
  {
    id: 'resin-clock',
    name: 'Resin Clock',
    description: 'Handcrafted wall clock with silent hands and protective packaging.',
    basePrice: RESIN_CLOCK_BASE_PRICE,
    needsPackaging: true,
    needsFrameSize: true,
    needsClockStyle: true,
    shapes: [],
  },
];

export interface ResinSizeOption {
  id: 'sz-6' | 'sz-8' | 'sz-10' | 'sz-12' | 'sz-12-grand';
  name: string;
  sizePrice: number;
  workingCharge: number;
}

export const RESIN_FRAME_AND_CLOCK_SIZES: ResinSizeOption[] = [
  { id: 'sz-6', name: '6 inch', sizePrice: 0, workingCharge: 40 },
  { id: 'sz-8', name: '8 inch', sizePrice: 0, workingCharge: 40 },
  { id: 'sz-10', name: '10 inch', sizePrice: 0, workingCharge: 60 },
  { id: 'sz-12', name: '12 inch', sizePrice: 0, workingCharge: 80 },
  { id: 'sz-12-grand', name: '12 inch (Grand Heavy Pour)', sizePrice: 0, workingCharge: 100 },
];

export interface ResinClockStyleOption {
  id: 'clk-classic' | 'clk-geode' | 'clk-ocean';
  name: string;
  subtitle: string;
  designCharge: number;
  confirmedByGivento: boolean;
}

export const RESIN_CLOCK_STYLES: ResinClockStyleOption[] = [
  {
    id: 'clk-classic',
    name: 'Classic Round Resin Clock Frame',
    subtitle: 'Included with ₹200 clock base',
    designCharge: 0,
    confirmedByGivento: false,
  },
  {
    id: 'clk-geode',
    name: 'Geode Edge Resin Clock Frame',
    subtitle: 'Design charge confirmed by Givento.in',
    designCharge: 0,
    confirmedByGivento: true,
  },
  {
    id: 'clk-ocean',
    name: 'Ocean Wave Clock Frame',
    subtitle: 'Design charge confirmed by Givento.in',
    designCharge: 0,
    confirmedByGivento: true,
  },
];

export interface ResinColorChoice {
  id: string;
  name: string;
  swatch: string;
  accent: string;
}

export const RESIN_WEBSITE_COLORS: ResinColorChoice[] = [
  { id: 'clr-clear', name: 'Crystal Clear', swatch: '#FAF7F2', accent: '#EFE8E1' },
  { id: 'clr-wine', name: 'Givento Burgundy Wine', swatch: '#7A1C3B', accent: '#5A1230' },
  { id: 'clr-blush', name: 'Blush Rose Quartz', swatch: '#F6E9EE', accent: '#D88EA2' },
  { id: 'clr-gold', name: 'Warm Cream & Gold', swatch: '#FBF3E4', accent: '#C5A059' },
  { id: 'clr-ink', name: 'Charcoal Ink', swatch: '#1C1917', accent: '#44403C' },
];

export interface CustomGiftSelectionSummary {
  giftType: CustomGiftType;
  bouquetItems?: Array<{ id: string; quantity: number }>;
  sheetId?: string;
  selectedProducts?: Array<{ productId: string; quantity: number }>;
  chocolates?: Array<{ id: string; quantity: number }>;
  decorIds?: string[];
  wrapColorId?: string;
  hamperSizeId?: string;
  resinKindId?: ResinKindId;
  resinSizeId?: ResinSizeOption['id'];
  resinClockStyleId?: ResinClockStyleOption['id'];
  resinShapeId?: string;
  resinColorId?: string;
  initialLetter?: string;
  customNote?: string;
}

export function computeCustomGiftTotals(
  input: CustomGiftSelectionSummary,
  catalogPriceById: Map<string, number>,
  bouquetPriceById?: Map<string, number>
): {
  productsSubtotal: number;
  chocolatesSubtotal: number;
  decorSubtotal: number;
  baseOrSizeFee: number;
  packingCharge: number;
  workingCharge: number;
  total: number;
  totalItemsCount: number;
  sizeLabel: string;
  hasConfirmedByGivento: boolean;
} {
  const bouquetItemsSubtotal = (input.bouquetItems || []).reduce((sum, b) => {
    const unit = bouquetPriceById?.get(b.id) ?? 0;
    return sum + unit * Math.max(1, b.quantity);
  }, 0);

  const bouquetItemsQty = (input.bouquetItems || []).reduce(
    (sum, b) => sum + Math.max(1, b.quantity),
    0
  );

  const catalogSubtotal = (input.selectedProducts || []).reduce((sum, line) => {
    const unit = catalogPriceById.get(line.productId) ?? 0;
    return sum + unit * Math.max(1, line.quantity);
  }, 0);

  const catalogQty = (input.selectedProducts || []).reduce(
    (sum, l) => sum + Math.max(1, l.quantity),
    0
  );

  const productsSubtotal = bouquetItemsQty > 0 ? bouquetItemsSubtotal + catalogSubtotal : catalogSubtotal;
  const selectedProductQty = bouquetItemsQty > 0 ? bouquetItemsQty + catalogQty : catalogQty;

  const chocolatesSubtotal = (input.chocolates || []).reduce((sum, c) => {
    const found = HAMPER_CHOCOLATE_CHOICES.find((x) => x.id === c.id);
    return sum + (found ? found.price * Math.max(1, c.quantity) : 0);
  }, 0);

  const selectedChocQty = (input.chocolates || []).reduce(
    (sum, c) => sum + Math.max(1, c.quantity),
    0
  );

  const decorSubtotal = (input.decorIds || []).reduce((sum, id) => {
    const found = OPTIONAL_DECOR_CHOICES.find((d) => d.id === id);
    return sum + (found ? found.price : 0);
  }, 0);

  if (input.giftType === 'bouquet') {
    const tier = getAutoBouquetTier(selectedProductQty);
    const total =
      productsSubtotal +
      decorSubtotal +
      tier.sizePrice +
      tier.packingCharge +
      tier.workingCharge;
    return {
      productsSubtotal,
      chocolatesSubtotal: 0,
      decorSubtotal,
      baseOrSizeFee: tier.sizePrice,
      packingCharge: tier.packingCharge,
      workingCharge: tier.workingCharge,
      total,
      totalItemsCount: selectedProductQty,
      sizeLabel: `${tier.label} (${tier.rangeLabel})`,
      hasConfirmedByGivento: false,
    };
  }

  if (input.giftType === 'hamper') {
    const tier = getHamperSizeTier(input.hamperSizeId);
    const total =
      productsSubtotal +
      chocolatesSubtotal +
      decorSubtotal +
      tier.boxPrice +
      tier.packingCharge +
      tier.workingCharge;
    return {
      productsSubtotal,
      chocolatesSubtotal,
      decorSubtotal,
      baseOrSizeFee: tier.boxPrice,
      packingCharge: tier.packingCharge,
      workingCharge: tier.workingCharge,
      total,
      totalItemsCount: selectedProductQty + selectedChocQty,
      sizeLabel: tier.label,
      hasConfirmedByGivento: false,
    };
  }

  // Resin
  const kind = RESIN_KINDS.find((k) => k.id === input.resinKindId) || RESIN_KINDS[0];
  const sizeObj = kind.needsFrameSize
    ? RESIN_FRAME_AND_CLOCK_SIZES.find((s) => s.id === input.resinSizeId) ||
      RESIN_FRAME_AND_CLOCK_SIZES[0]
    : null;
  const clockStyle = kind.needsClockStyle
    ? RESIN_CLOCK_STYLES.find((c) => c.id === input.resinClockStyleId) || RESIN_CLOCK_STYLES[0]
    : null;

  const baseOrSizeFee = kind.basePrice + (sizeObj ? sizeObj.sizePrice : 0) + (clockStyle ? clockStyle.designCharge : 0);
  const packingCharge = kind.needsPackaging ? RESIN_PACKING_CHARGE : 0;
  const workingCharge = sizeObj ? sizeObj.workingCharge : 0;
  const total = baseOrSizeFee + packingCharge + workingCharge;

  return {
    productsSubtotal: 0,
    chocolatesSubtotal: 0,
    decorSubtotal: 0,
    baseOrSizeFee,
    packingCharge,
    workingCharge,
    total,
    totalItemsCount: 1,
    sizeLabel: sizeObj ? sizeObj.name : kind.name,
    hasConfirmedByGivento: Boolean(clockStyle?.confirmedByGivento),
  };
}
