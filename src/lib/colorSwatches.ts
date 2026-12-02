import { Category, Product } from '../types';

export interface SwatchPreset {
  name: string;
  hex: string;
}

export const SWATCH_COLOR_PRESETS: SwatchPreset[] = [
  { name: 'Gold', hex: '#D4AF37' },
  { name: 'Silver', hex: '#C0C0C0' },
  { name: 'Rose Gold', hex: '#E0BFB8' },
  { name: 'Black', hex: '#1C1917' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Pink', hex: '#F472B6' },
  { name: 'Red', hex: '#DC2626' },
  { name: 'Burgundy', hex: '#7A1C3B' },
  { name: 'Purple', hex: '#9333EA' },
  { name: 'Lavender', hex: '#C4B5FD' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Sky Blue', hex: '#38BDF8' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Mint', hex: '#6EE7B7' },
  { name: 'Yellow', hex: '#FACC15' },
  { name: 'Peach', hex: '#FDBA74' },
  { name: 'Brown', hex: '#78350F' },
  { name: 'Beige', hex: '#E6D5B8' },
];

const HEX_BY_NAME = new Map<string, string>(
  SWATCH_COLOR_PRESETS.map((p) => [p.name.toLowerCase(), p.hex])
);

const NAME_BY_HEX = new Map<string, string>(
  SWATCH_COLOR_PRESETS.map((p) => [p.hex.toLowerCase(), p.name])
);

function isHexLight(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return (r * 299 + g * 587 + b * 114) / 1000 > 200;
}

export interface ParsedSwatch {
  token: string;
  label: string;
  hex: string;
  isLight: boolean;
}

export function parseColorToken(token: string): ParsedSwatch {
  const trimmed = (token || '').trim();
  if (!trimmed) {
    return { token: 'Default', label: 'Default', hex: '#D5CCC3', isLight: true };
  }

  if (trimmed.includes('|')) {
    const [rawLabel, rawHex] = trimmed.split('|');
    const hex = /^#[0-9a-f]{6}$/i.test((rawHex || '').trim()) ? rawHex.trim() : '#D5CCC3';
    const label = (rawLabel || '').trim() || NAME_BY_HEX.get(hex.toLowerCase()) || hex;
    return { token: trimmed, label, hex, isLight: isHexLight(hex) };
  }

  if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
    const matchedName = NAME_BY_HEX.get(trimmed.toLowerCase());
    return {
      token: trimmed,
      label: matchedName || trimmed.toUpperCase(),
      hex: trimmed,
      isLight: isHexLight(trimmed),
    };
  }

  const presetHex = HEX_BY_NAME.get(trimmed.toLowerCase()) || '#D5CCC3';
  return {
    token: trimmed,
    label: trimmed,
    hex: presetHex,
    isLight: isHexLight(presetHex),
  };
}

export function getEffectiveProductColors(
  product: Pick<Product, 'customColors' | 'variants' | 'categoryId' | 'realmId'>,
  categories?: Category[]
): string[] {
  if (product.customColors !== undefined) {
    return product.customColors;
  }
  const colourVar = (product.variants || []).find((v) => {
    const n = v.name.trim().toLowerCase();
    return n === 'colour' || n === 'color';
  });
  if (colourVar && colourVar.options.length > 0) {
    return colourVar.options;
  }
  if (categories && categories.length > 0) {
    const cat = categories.find(
      (c) =>
        c.id === product.categoryId ||
        c.slug === product.categoryId ||
        c.id === product.realmId ||
        c.slug === product.realmId
    );
    if (cat?.defaultColors && cat.defaultColors.length > 0) {
      return cat.defaultColors;
    }
  }
  return [];
}
