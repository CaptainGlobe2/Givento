'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db, subscribeStoreUpdates } from '../lib/database';
import { useWebsiteImages } from '../hooks/useWebsiteImages';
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
  initialCategories?: Category[];
  initialWebsiteImages?: Record<string, string>;
}

export const CIRCULAR_CATEGORIES: CircularCategoryItem[] = [
  {
    id: 'stainless-steel-jewellery',
    name: 'Jewellery',
    subtext: 'Anti-tarnish',
    image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/starlight-chain.svg',
    groupKey: 'stainless-steel-jewellery',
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
    id: 'hair-accessories',
    name: 'Hair Clips',
    subtext: 'Crochet Accessories',
    image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/crochet-clips.svg',
    groupKey: 'hair-accessories',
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
    id: 'others',
    name: 'Others',
    subtext: 'Studio Exclusives',
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/wedding-favours.svg',
    groupKey: 'others',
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
    id: 'frames',
    name: 'Frames',
    subtext: 'Frames & Plaques',
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=320&q=80',
    fallbackSvg: '/images/nikah-frame.svg',
    groupKey: 'frames',
  },
];

const CURATED_IMAGE_BY_KEY = new Map(
  CIRCULAR_CATEGORIES.map((c) => [c.id.toLowerCase(), { image: c.image, fallbackSvg: c.fallbackSvg }])
);

function mapCategoriesToCircularItems(cats?: Category[]): CircularCategoryItem[] {
  if (!cats || cats.length === 0) return CIRCULAR_CATEGORIES;
  const activeCats = cats.filter((c) => c.isActive !== false);
  if (activeCats.length === 0) return CIRCULAR_CATEGORIES;
  return activeCats.map((c) => {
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
}

export default function CircularCategories({
  selectedGroup,
  headline,
  initialCategories,
  initialWebsiteImages,
}: CircularCategoriesProps) {
  const websiteImages = useWebsiteImages(initialWebsiteImages);
  const [items, setItems] = useState<CircularCategoryItem[]>(() =>
    mapCategoriesToCircularItems(initialCategories)
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const userInteractedRef = useRef(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    let active = true;
    const syncCategories = () => {
      db.getCategories().then((cats: Category[]) => {
        if (!active || !cats || cats.length === 0) return;
        setItems(mapCategoriesToCircularItems(cats));
        if (!userInteractedRef.current && scrollRef.current) {
          scrollRef.current.scrollLeft = 0;
        }
      });
    };
    syncCategories();
    const unsub = subscribeStoreUpdates(syncCategories, { pollMs: 10000 });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      if (!userInteractedRef.current && scrollRef.current && scrollRef.current.scrollLeft !== 0) {
        scrollRef.current.scrollLeft = 0;
      }
      updateScrollState();
    });
    window.addEventListener('resize', updateScrollState);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [items, updateScrollState]);

  const scrollCategories = (dir: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    userInteractedRef.current = true;
    const step = Math.max(240, el.clientWidth * 0.8);
    el.scrollBy({ left: dir === 'left' ? -step : step, behavior: 'smooth' });
  };

  return (
    <section className="bg-gradient-to-b from-[#FAF7F2] via-white to-white pt-4 pb-5 sm:pt-6 sm:pb-6 border-b border-[#EFE8E1]/70">
      <div className="max-w-[1180px] mx-auto px-3 sm:px-6">
        {headline && (
          <h2 className="font-display font-normal text-xl sm:text-2xl text-[#1C1917] tracking-tight mb-4 text-center">
            {headline}
          </h2>
        )}

        {/* Desktop: 6 visible circles with crisp < > buttons. Mobile: touch swipe without < > buttons */}
        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() => scrollCategories('left')}
            disabled={!canScrollLeft}
            aria-label="Scroll categories left"
            className="hidden sm:flex shrink-0 w-9 h-9 rounded-full border border-[#D5CCC3] bg-white hover:bg-[#FAF7F2] hover:border-[#7A1C3B] text-[#1C1917] disabled:opacity-35 disabled:cursor-not-allowed items-center justify-center shadow-xs active:scale-90 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={scrollRef}
            onScroll={updateScrollState}
            onTouchStart={() => {
              userInteractedRef.current = true;
            }}
            onWheel={() => {
              userInteractedRef.current = true;
            }}
            onPointerDown={() => {
              userInteractedRef.current = true;
            }}
            style={{ overflowAnchor: 'none' }}
            className="flex-1 min-w-0 grid grid-flow-col auto-cols-[calc((100%-36px)/4.2)] sm:auto-cols-[calc((100%-100px)/6)] gap-3 sm:gap-5 overflow-x-auto scrollbar-none pb-2 pt-1 touch-pan-x"
          >
            {items.map((item, idx) => {
              const isSelected = selectedGroup === item.groupKey || selectedGroup === item.id;
              const categoryImage =
                websiteImages[`category.${item.groupKey}`] ||
                websiteImages[`category.${item.id}`] ||
                item.image;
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
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-white p-1 transition-all duration-300 relative flex items-center justify-center shadow-2xs ${isSelected
                          ? 'ring-2 ring-[#7A1C3B] ring-offset-2 scale-105 shadow-sm'
                          : 'ring-1 ring-[#E6DACF] group-hover:scale-105 group-hover:ring-[#C5A059]'
                        }`}
                    >
                      {categoryImage ? (
                        <img
                          src={categoryImage}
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
                      className={`font-body text-[11px] sm:text-[13px] leading-snug text-center mt-2 line-clamp-2 w-full px-0.5 transition-colors ${isSelected
                          ? 'font-bold text-[#7A1C3B]'
                          : 'font-medium text-[#4A4244] group-hover:text-[#7A1C3B]'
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
            disabled={!canScrollRight}
            aria-label="Scroll categories right"
            className="hidden sm:flex shrink-0 w-9 h-9 rounded-full border border-[#D5CCC3] bg-white hover:bg-[#FAF7F2] hover:border-[#7A1C3B] text-[#1C1917] disabled:opacity-35 disabled:cursor-not-allowed items-center justify-center shadow-xs active:scale-90 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
