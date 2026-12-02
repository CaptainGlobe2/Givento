'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from './Navbar';
import HeroCarousel from './HeroCarousel';
import CircularCategories from './CircularCategories';
import NewArrivalsSection from './NewArrivalsSection';
import CustomerReviewsSection from './CustomerReviewsSection';
import ExpoSection from './ExpoSection';
import CustomGiftAiChat from './CustomGiftAiChat';
import HomeContactSection from './HomeContactSection';
import Footer from './Footer';
import { Category, Product } from '../types';

interface HomeClientProps {
  initialProducts: Product[];
  initialCategories: Category[];
  initialFestivalBanner?: { enabled: boolean; text: string } | null;
  initialWebsiteImages?: Record<string, string>;
}

export default function HomeClient({
  initialProducts,
  initialCategories,
  initialFestivalBanner = null,
  initialWebsiteImages,
}: HomeClientProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState<string>('');

  const handleSelectGroup = (groupKey: string) => {
    router.push(`/category/${groupKey}`);
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917] font-body selection:bg-[#f6e9ee] selection:text-[#7a1c3b] pb-24">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        selectedGroup=""
        onSelectGroup={handleSelectGroup}
        initialCategories={initialCategories}
        initialFestivalBanner={initialFestivalBanner}
      />

      <main className="flex-1">
        <HeroCarousel initialWebsiteImages={initialWebsiteImages} />

        <CircularCategories
          selectedGroup=""
          onSelectGroup={handleSelectGroup}
          initialCategories={initialCategories}
          initialWebsiteImages={initialWebsiteImages}
        />

        <NewArrivalsSection initialProducts={initialProducts} />

        <CustomerReviewsSection />

        <ExpoSection />

        <CustomGiftAiChat
          products={initialProducts}
          categories={initialCategories}
        />

        <HomeContactSection />
      </main>

      <Footer />
    </div>
  );
}
