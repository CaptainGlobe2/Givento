import { NextResponse } from 'next/server';
import { serverStore } from '../../../../lib/serverStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snap = await serverStore.getSnapshot();
  return NextResponse.json(
    {
      products: snap.products,
      categories: [...snap.categories].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
      subcategories: snap.subcategories,
      coupons: snap.coupons.filter((c) => c.isActive),
      wrappingSheets: snap.wrappingSheets,
      bouquetItems: snap.bouquetItems,
      bouquetSizes: snap.bouquetSizes.filter((b) => b.isActive),
      decorations: snap.decorations.filter((d) => d.isActive),
      shippingRules: snap.shippingRules
        .filter((r) => r.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      customizationTypes: snap.customizationTypes.filter((t) => t.isActive),
      customizationOptions: snap.customizationOptions.filter((o) => o.isActive),
      settings: snap.settings,
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
