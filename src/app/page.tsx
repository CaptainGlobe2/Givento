import React from 'react';
import HomeClient from '../components/HomeClient';
import { serverStore } from '../lib/serverStore';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const snap = await serverStore.getSnapshot();
  const sortedCategories = [...snap.categories].sort(
    (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
  );

  return (
    <HomeClient
      initialProducts={snap.products}
      initialCategories={sortedCategories}
      initialFestivalBanner={snap.settings?.festivalBanner || null}
      initialWebsiteImages={snap.settings?.websiteImages}
    />
  );
}
