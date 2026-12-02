import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GiftAssistantApp from '../../components/assistant/GiftAssistantApp';
import { IS_GIFT_ASSISTANT_LIVE } from '../../lib/assistantDefaults';
import { serverStore } from '../../lib/serverStore';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AI Gift Recommendation & Customization Assistant | Givento.in',
  description:
    'Answer guided questions, filter live Givento.in gifts by your budget, customize bouquets, hampers, and resin art, and calculate an instant itemized estimate.',
};

export default async function GiftAssistantPage() {
  if (!IS_GIFT_ASSISTANT_LIVE) {
    notFound();
  }

  const snap = await serverStore.getSnapshot();
  const sortedCategories = [...snap.categories].sort(
    (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
  );
  const activeShipping = snap.shippingRules
    .filter((r) => r.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <GiftAssistantApp
      initialProducts={snap.products}
      initialCategories={sortedCategories}
      initialShippingRules={activeShipping}
      initialAssistantConfig={snap.settings?.assistantConfig}
    />
  );
}
