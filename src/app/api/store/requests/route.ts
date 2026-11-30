import { NextResponse } from 'next/server';
import { serverStore } from '../../../../lib/serverStore';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      customerName?: string;
      customerPhone?: string;
      email?: string;
      eventType?: string;
      quantity?: number;
      budgetRange?: string;
      notes?: string;
    };

    const customerName = (body.customerName || '').trim();
    const customerPhone = (body.customerPhone || '').trim();
    const notes = (body.notes || '').trim();

    if (!customerName || !notes) {
      return NextResponse.json({ error: 'Name and message are required.' }, { status: 400 });
    }

    const created = await serverStore.createCustomRequest({
      customerName,
      customerPhone: customerPhone || 'Email Inquiry',
      email: body.email?.trim() || undefined,
      eventType: body.eventType?.trim() || 'Custom Inquiry',
      quantity: Math.max(1, Number(body.quantity) || 1),
      budgetRange: body.budgetRange?.trim() || undefined,
      notes,
    });

    return NextResponse.json({ success: true, request: created });
  } catch {
    return NextResponse.json({ error: 'Failed to submit request.' }, { status: 500 });
  }
}
