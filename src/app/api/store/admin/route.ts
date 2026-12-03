import { NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '../../../../lib/adminAuth';
import { encryptApiPayload } from '../../../../lib/networkCrypto';
import { getRazorpayServerStatus } from '../../../../lib/razorpayMetadata';
import { serverStore } from '../../../../lib/serverStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = await isAdminRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const snap = await serverStore.getSnapshot();
  return NextResponse.json(
    await encryptApiPayload({
      products: snap.products,
      categories: [...snap.categories].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
      orders: [...snap.orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
      coupons: snap.coupons,
      requests: snap.requests,
      wrappingSheets: snap.wrappingSheets,
      bouquetItems: snap.bouquetItems,
      subcategories: snap.subcategories,
      bouquetSizes: snap.bouquetSizes.filter((b) => b.isActive),
      decorations: snap.decorations.filter((d) => d.isActive),
      shippingRules: snap.shippingRules
        .filter((r) => r.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      expenses: [...snap.expenses].sort(
        (a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime()
      ),
      inventoryTx: [...snap.inventoryTx].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
      statusHistory: snap.statusHistory,
      customizationTypes: snap.customizationTypes.filter((t) => t.isActive),
      customizationOptions: snap.customizationOptions.filter((o) => o.isActive),
      settings: snap.settings,
      users: [...snap.users].sort(
        (a, b) => new Date(b.lastLoginAt).getTime() - new Date(a.lastLoginAt).getTime()
      ),
      assistantSummaries: [...(snap.assistantSummaries || [])].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
      razorpayStatus: getRazorpayServerStatus(),
      syncStatus: serverStore.getSyncStatus(),
    }),
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

export async function POST(request: Request) {
  const authenticated = await isAdminRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action: string;
      payload?: Record<string, unknown>;
    };
    const { action, payload = {} } = body;

    switch (action) {
      case 'addProduct': {
        const result = await serverStore.addProduct(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateProduct': {
        const result = await serverStore.updateProduct(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true, result });
      }
      case 'deleteProduct': {
        const result = await serverStore.deleteProduct(String(payload.id));
        return NextResponse.json({ success: true, result });
      }
      case 'addCategory': {
        const result = await serverStore.addCategory(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateCategory': {
        const result = await serverStore.updateCategory(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true, result });
      }
      case 'deleteCategory': {
        const result = await serverStore.deleteCategory(String(payload.id));
        return NextResponse.json({ success: true, result });
      }
      case 'createManualOrder': {
        const result = await serverStore.createManualOrder(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateOrder': {
        const result = await serverStore.updateOrder(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true, result });
      }
      case 'addCoupon': {
        const result = await serverStore.addCoupon(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'toggleCoupon': {
        await serverStore.toggleCoupon(String(payload.code));
        return NextResponse.json({ success: true });
      }
      case 'deleteCoupon': {
        const result = await serverStore.deleteCoupon(String(payload.code));
        return NextResponse.json({ success: true, result });
      }
      case 'updateRequestStatus': {
        await serverStore.updateRequestStatus(String(payload.id), payload.status as never);
        return NextResponse.json({ success: true });
      }
      case 'updateSettings': {
        const result = await serverStore.updateSettings(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateAssistantConfig': {
        const result = await serverStore.updateAssistantConfig(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateAssistantSummaryStatus': {
        const result = await serverStore.updateAssistantSummaryStatus(
          String(payload.id),
          payload.status as never
        );
        return NextResponse.json({ success: true, result });
      }
      case 'createWrappingSheet': {
        const result = await serverStore.createWrappingSheet(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateWrappingSheet': {
        await serverStore.updateWrappingSheet(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true });
      }
      case 'deleteWrappingSheet': {
        await serverStore.deleteWrappingSheet(String(payload.id));
        return NextResponse.json({ success: true });
      }
      case 'updateBouquetItem': {
        await serverStore.updateBouquetItem(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true });
      }
      case 'createSubcategory': {
        const result = await serverStore.createSubcategory(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateSubcategory': {
        await serverStore.updateSubcategory(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true });
      }
      case 'deleteSubcategory': {
        await serverStore.deleteSubcategory(String(payload.id));
        return NextResponse.json({ success: true });
      }
      case 'updateBouquetSize': {
        await serverStore.updateBouquetSize(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true });
      }
      case 'updateDecoration': {
        await serverStore.updateDecoration(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true });
      }
      case 'addDecoration': {
        const result = await serverStore.addDecoration(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'addInventoryTransaction': {
        const result = await serverStore.addInventoryTransaction(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateShippingRule': {
        await serverStore.updateShippingRule(String(payload.id), payload.updates as never);
        return NextResponse.json({ success: true });
      }
      case 'createExpense': {
        const result = await serverStore.createExpense(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'deleteExpense': {
        await serverStore.deleteExpense(String(payload.id));
        return NextResponse.json({ success: true });
      }
      case 'addCustomizationOption': {
        const result = await serverStore.addCustomizationOption(payload as never);
        return NextResponse.json({ success: true, result });
      }
      case 'updateCustomizationOption': {
        const result = await serverStore.updateCustomizationOption(
          String(payload.id),
          payload.updates as never
        );
        return NextResponse.json({ success: true, result });
      }
      case 'deleteCustomizationOption': {
        const result = await serverStore.deleteCustomizationOption(String(payload.id));
        return NextResponse.json({ success: true, result });
      }
      default:
        return NextResponse.json({ error: `Unknown admin action: ${action}` }, { status: 400 });
    }
  } catch (error) {
    console.error('Admin store mutation error:', error);
    return NextResponse.json({ error: 'Failed to update store.' }, { status: 500 });
  }
}
