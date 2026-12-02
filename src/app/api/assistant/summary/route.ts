import { NextResponse } from 'next/server';
import { IS_GIFT_ASSISTANT_LIVE } from '../../../../lib/assistantDefaults';
import { serverStore } from '../../../../lib/serverStore';
import { AssistantOrderSummary } from '../../../../types/assistant';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!IS_GIFT_ASSISTANT_LIVE) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  try {
    const body = (await request.json()) as Partial<AssistantOrderSummary>;
    if (!body || !body.category || !body.budgetLabel || !Array.isArray(body.lines)) {
      return NextResponse.json(
        { error: 'Invalid assistant summary payload.' },
        { status: 400 }
      );
    }

    const record: AssistantOrderSummary = {
      id: body.id || `AST-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: body.createdAt || new Date().toISOString(),
      category: body.category,
      budgetLabel: body.budgetLabel,
      budgetMin: typeof body.budgetMin === 'number' ? body.budgetMin : undefined,
      budgetMax: typeof body.budgetMax === 'number' ? body.budgetMax : undefined,
      occasion: body.occasion || undefined,
      recipient: body.recipient || undefined,
      subtype: body.subtype || undefined,
      details: body.details || {},
      wishCardMessage: body.wishCardMessage !== undefined ? body.wishCardMessage : undefined,
      customText: body.customText !== undefined ? body.customText : undefined,
      spotifyCode: body.spotifyCode !== undefined ? body.spotifyCode : undefined,
      uploadedPhotos: Array.isArray(body.uploadedPhotos) ? body.uploadedPhotos : undefined,
      lines: body.lines,
      estimatedTotal: Number(body.estimatedTotal) || 0,
      estimatedMaxTotal:
        typeof body.estimatedMaxTotal === 'number' ? body.estimatedMaxTotal : undefined,
      hasManualConfirmationItems: Boolean(body.hasManualConfirmationItems),
      exceedsBudget: Boolean(body.exceedsBudget),
      status: 'New',
      whatsappMessage: String(body.whatsappMessage || ''),
    };

    const saved = await serverStore.addAssistantSummary(record);
    return NextResponse.json({ success: true, summary: saved });
  } catch (err) {
    console.error('Assistant summary save error:', err);
    return NextResponse.json({ error: 'Failed to save order summary.' }, { status: 500 });
  }
}
