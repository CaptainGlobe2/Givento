import {
  Category,
  PersonalisationField,
  Product,
  ProductVariant,
} from '../types';

export function isColourVariantName(name: string): boolean {
  const n = (name || '').trim().toLowerCase();
  return n === 'colour' || n === 'color';
}

export function getNonColourVariants(variants?: ProductVariant[]): ProductVariant[] {
  return (variants || []).filter(
    (v) => !isColourVariantName(v.name) && Array.isArray(v.options) && v.options.length > 0
  );
}

export function findProductCategory(
  product: Pick<Product, 'categoryId' | 'realmId'>,
  categories?: Category[]
): Category | undefined {
  if (!categories || categories.length === 0) return undefined;
  return categories.find(
    (c) =>
      c.id === product.categoryId ||
      c.slug === product.categoryId ||
      c.id === product.realmId ||
      c.slug === product.realmId
  );
}

export function getEffectiveNonColourVariants(
  product: Pick<Product, 'variants' | 'categoryId' | 'realmId'>,
  categories?: Category[]
): ProductVariant[] {
  const own = getNonColourVariants(product.variants);
  if (own.length > 0) return own;
  const cat = findProductCategory(product, categories);
  return getNonColourVariants(cat?.defaultVariants);
}

export function getEffectivePersonalisationFields(
  product: Pick<Product, 'personalisationFields' | 'categoryId' | 'realmId'>,
  categories?: Category[]
): PersonalisationField[] {
  if (product.personalisationFields && product.personalisationFields.length > 0) {
    return product.personalisationFields;
  }
  const cat = findProductCategory(product, categories);
  return cat?.defaultPersonalisationFields || [];
}
