'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, ArrowRight } from 'lucide-react';
import Navbar from './Navbar';
import HeroCarousel from './HeroCarousel';
import CircularCategories from './CircularCategories';
import NewArrivalsSection from './NewArrivalsSection';
import CustomerReviewsSection from './CustomerReviewsSection';
import ExpoSection from './ExpoSection';
import HomeContactSection from './HomeContactSection';
import Footer from './Footer';
import { Category, Product } from '../types';
import { IS_GIFT_ASSISTANT_LIVE } from '../lib/assistantDefaults';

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

        {/* Guided AI Gift Assistant CTA Strip */}
        {IS_GIFT_ASSISTANT_LIVE && (
          <section className="py-6 sm:py-8 bg-[#FAF7F2] border-b border-[#EFE8E1]">
            <div className="max-w-[1180px] mx-auto px-4 sm:px-6">
              <div className="bg-[#141110] text-white rounded-3xl p-5 sm:p-7 border border-[#C5A059]/35 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#F7D983]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Interactive Gift &amp; Customisation Consultant</span>
                  </div>
                  <h2 className="font-heading text-xl sm:text-2xl text-white">
                    Build Custom Bouquets, Hampers &amp; Resin Art Within Your Budget
                  </h2>
                  <p className="text-xs sm:text-sm text-[#D6D3D1] max-w-xl">
                    Answer 4 quick questions, customize chocolates, sheets, ribbons, flowers, wish cards &amp; resin keepsakes, and get an instant itemized estimate.
                  </p>
                </div>
                <Link
                  href="/gift-assistant"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#C5A059] hover:bg-[#F7D983] text-[#141110] font-bold text-xs sm:text-sm shrink-0 transition shadow-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Launch AI Gift Assistant</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </section>
        )}

        <CustomerReviewsSection />

        <ExpoSection />

        <HomeContactSection />
      </main>

      <Footer />
    </div>
  );
}
