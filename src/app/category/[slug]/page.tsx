import React, { Suspense } from 'react';
import { Metadata } from 'next';
import CategoryPageClient from './CategoryPageClient';
import { serverStore } from '../../../lib/serverStore';

export const dynamic = 'force-dynamic';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const isAll = slug === 'all' || !slug;
  const cat = isAll ? null : await serverStore.getCategoryBySlug(slug);

  const title = isAll
    ? 'All Handcrafted Collections | Givento.in'
    : `${cat?.name || slug.replace(/-/g, ' ')} | Givento.in`;

  const description = isAll
    ? 'Explore our full boutique catalog of everlasting bouquets, stainless steel jewellery, personalized frames, gift hampers and resin art.'
    : cat?.description || `Browse handcrafted ${cat?.name || slug} from Givento Studio in Adirampattinam.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      url: `https://givento.in/category/${slug}`,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const snap = await serverStore.getSnapshot();
  const sortedCategories = [...snap.categories].sort(
    (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
  );

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FCF9F6]">
          <div className="text-center space-y-2">
            <div className="w-8 h-8 border-3 border-[#853648] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-[#8C827A] font-medium">Loading handcrafted collection...</p>
          </div>
        </div>
      }
    >
      <CategoryPageClient
        slug={slug}
        initialProducts={snap.products}
        initialCategories={sortedCategories}
      />
    </Suspense>
  );
}
