'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../lib/database';
import { Category } from '../types';

export interface CircularCategoryItem {
  id: string;
  name: string;
  subtext?: string;
  image?: string;
  icon?: string;
  fallbackSvg?: string;
  groupKey: string;
}

interface CircularCategoriesProps {
  selectedGroup: string;
  onSelectGroup?: (groupKey: string) => void;
  headline?: string;
}

export const CIRCULAR_CATEGORIES: CircularCategoryItem[] = [
  {
    id: 'frames',
    name: 'Frames',
    subtext: 'Frames & Plaques',
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/nikah-frame.svg',
    groupKey: 'frames',
  },
  {
    id: 'bouquets',
    name: 'Bouquets',
    subtext: 'Sunflowers & Roses',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/sunflower-bouquet.svg',
    groupKey: 'bouquets',
  },
  {
    id: 'gift-hampers',
    name: 'Hampers',
    subtext: 'Curated Boxes',
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/gift-for-her.svg',
    groupKey: 'gift-hampers',
  },
  {
    id: 'stainless-steel-jewellery',
    name: 'Jewellery',
    subtext: 'Anti-tarnish',
    image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/starlight-chain.svg',
    groupKey: 'stainless-steel-jewellery',
  },
  {
    id: 'resin-art',
    name: 'Resin Art',
    subtext: 'Clocks & Keepsakes',
    image: 'https://images.unsplash.com/photo-1582738411706-bfc8e691d1c2?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/resin-clock.svg',
    groupKey: 'resin-art',
  },
  {
    id: 'hair-accessories',
    name: 'Hair Clips',
    subtext: 'Crochet Accessories',
    image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/crochet-clips.svg',
    groupKey: 'hair-accessories',
  },
  {
    id: 'crafts',
    name: 'Crafts',
    subtext: 'Handmade Keepsakes',
    image: 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/keepsake-frame.svg',
    groupKey: 'crafts',
  },
  {
    id: 'keychains',
    name: 'Keychains',
    subtext: 'Resin & Name',
    image: 'https://images.unsplash.com/photo-1611591475155-4284ec28d351?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/resin-keychain.svg',
    groupKey: 'keychains',
  },
  {
    id: 'phone-charms',
    name: 'Charms',
    subtext: 'Beaded Straps',
    image: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/charm-anklet.svg',
    groupKey: 'phone-charms',
  },
  {
    id: 'gifts',
    name: 'Gifts',
    subtext: 'Special Occasions',
    image: 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/chocolate-rose.svg',
    groupKey: 'gifts',
  },
  {
    id: 'others',
    name: 'Others',
    subtext: 'Studio Exclusives',
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/wedding-favours.svg',
    groupKey: 'others',
  },
];

const CURATED_IMAGE_BY_KEY = new Map(
  CIRCULAR_CATEGORIES.map((c) => [c.id.toLowerCase(), { image: c.image, fallbackSvg: c.fallbackSvg }])
);

export default function CircularCategories({
  selectedGroup,
  headline,
}: CircularCategoriesProps) {
  const [items, setItems] = useState<CircularCategoryItem[]>(CIRCULAR_CATEGORIES);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    db.getCategories().then((cats: Category[]) => {
      if (!active || !cats || cats.length === 0) return;
      const activeCats = cats.filter((c) => c.isActive !== false);
      if (activeCats.length === 0) return;

      const mapped: CircularCategoryItem[] = activeCats.map((c) => {
        const curated =
          CURATED_IMAGE_BY_KEY.get(c.slug.toLowerCase()) ||
          CURATED_IMAGE_BY_KEY.get(c.id.toLowerCase());
        return {
          id: c.id,
          name: c.plainName || c.name,
          subtext: c.description,
          image: curated?.image,
          fallbackSvg: curated?.fallbackSvg,
          icon: c.icon || '✨',
          groupKey: c.slug || c.id,
        };
      });
      setItems(mapped);
    });
    return () => {
      active = false;
    };
  }, []);

  const scrollCategories = (dir: 'left' | 'right') => {
    if (scrollRef.current) {
      const step = Math.max(240, scrollRef.current.clientWidth * 0.75);
      scrollRef.current.scrollBy({ left: dir === 'left' ? -step : step, behavior: 'smooth' });
    }
  };

  return (
    <section className="bg-white pt-5 pb-3 sm:pt-7 sm:pb-4 border-b border-[#EFE8E1]/60">
      <div className="max-w-[780px] mx-auto px-3 sm:px-6">
        {headline && (
          <h2 className="font-display font-normal text-xl sm:text-2xl text-[#1C1917] tracking-tight mb-4 text-center">
            {headline}
          </h2>
        )}

        {/* Shows 6 circular category images at once on desktop (4 on mobile) with horizontal scroller for the rest */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollCategories('left')}
            aria-label="Scroll categories left"
            className="shrink-0 w-8 h-8 rounded-full border border-[#E7E5E4] bg-white hover:bg-[#FAF7F2] hover:border-[#7A1C3B] text-[#1C1917] flex items-center justify-center shadow-2xs active:scale-90 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={scrollRef}
            className="flex-1 min-w-0 grid grid-flow-col auto-cols-[calc((100%-36px)/4)] sm:auto-cols-[calc((100%-100px)/6)] gap-3 sm:gap-5 overflow-x-auto pb-2.5 pt-1 scroll-smooth touch-pan-x snap-x snap-mandatory [scrollbar-width:thin]"
          >
            {items.map((item, idx) => {
              const isSelected = selectedGroup === item.groupKey || selectedGroup === item.id;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.32, delay: Math.min(idx, 6) * 0.04, ease: [0.22, 1, 0.36, 1] }}
                  whileTap={{ scale: 0.93 }}
                  className="snap-start flex justify-center"
                >
                  <Link
                    href={`/category/${item.groupKey}`}
                    className="group flex flex-col items-center w-full focus:outline-none cursor-pointer"
                  >
                    {/* Circular Avatar Container */}
                    <div
                      className={`w-15 h-15 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-[#FAF7F2] p-0.5 transition-all duration-300 relative flex items-center justify-center ${
                        isSelected
                          ? 'ring-2 ring-[#7A1C3B] ring-offset-2 scale-105 shadow-sm'
                          : 'ring-1 ring-[#EFE8E1] group-hover:scale-105 group-hover:ring-[#7A1C3B]/50'
                      }`}
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          onError={(e) => {
                            if (item.fallbackSvg) {
                              (e.target as HTMLImageElement).src = item.fallbackSvg;
                            }
                          }}
                          className="w-full h-full object-cover rounded-full group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <span className="text-2xl sm:text-3xl select-none">{item.icon || '✨'}</span>
                      )}
                    </div>

                    {/* Category Label */}
                    <span
                      className={`font-sans text-xs sm:text-[13px] leading-tight text-center mt-2 truncate w-full transition-colors ${
                        isSelected
                          ? 'font-bold text-[#7A1C3B]'
                          : 'font-medium text-[#57534E] group-hover:text-[#1C1917]'
                      }`}
                    >
                      {item.name}
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollCategories('right')}
            aria-label="Scroll categories right"
            className="shrink-0 w-8 h-8 rounded-full border border-[#E7E5E4] bg-white hover:bg-[#FAF7F2] hover:border-[#7A1C3B] text-[#1C1917] flex items-center justify-center shadow-2xs active:scale-90 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
