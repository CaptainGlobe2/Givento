'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Plus, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Category, Product } from '../types';
import { CATEGORIES as DEFAULT_CATEGORIES, PRODUCTS as DEFAULT_PRODUCTS } from '../data/sampleData';
import { db, getStockCondition, isProductOutOfStock, subscribeStoreUpdates } from '../lib/database';
import { getEffectiveProductColors, parseColorToken } from '../lib/colorSwatches';
import { ColorSwatchRow } from './ColorSwatchRow';
import { useWebsiteImages } from '../hooks/useWebsiteImages';
import { resolveWebsiteImage } from '../lib/websiteImages';
import { useBasket } from '../context/BasketContext';

interface NewArrivalsSectionProps {
  initialProducts?: Product[];
}

export default function NewArrivalsSection({ initialProducts }: NewArrivalsSectionProps) {
  const websiteImages = useWebsiteImages();
  const catalogFallbackImage = resolveWebsiteImage(websiteImages, 'banner.catalogBackdrop');
  const [products, setProducts] = useState<Product[]>(
    initialProducts && initialProducts.length > 0 ? initialProducts : DEFAULT_PRODUCTS
  );
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const { addToBasket } = useBasket();

  // Load products from live database and sync on focus/cross-tab changes
  useEffect(() => {
    let active = true;
    const syncProducts = () => {
      Promise.all([db.getProducts(), db.getCategories()]).then(([prods, cats]) => {
        if (!active) return;
        if (prods && prods.length > 0) setProducts(prods);
        if (cats && cats.length > 0) setCategories(cats);
      });
    };
    syncProducts();
    const unsub = subscribeStoreUpdates(syncProducts, { pollMs: 10000 });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Quick 1-tap add to bag
  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();

    if (isProductOutOfStock(product)) return;
    const cardColors = getEffectiveProductColors(product, categories);
    const chosen = selectedColors[product.id] ?? cardColors[0];
    const variants = chosen ? { Colour: parseColorToken(chosen).label } : undefined;
    const added = addToBasket(product, 1, variants);
    if (!added) return;
    setAddedIds((prev) => ({ ...prev, [product.id]: true }));

    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1400);
  };

  // Scroll carousel left/right on desktop
  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -280 : 280;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <section className="pt-4 pb-10 sm:pb-14 bg-white border-b border-[#EFE8E1]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        {/* Section Header: "New Arrivals" on Left, "See all" on Right */}
        <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7 pb-3 border-b border-[#EFE8E1]">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7A1C3B]" />
              <span className="font-body text-[11px] font-bold tracking-[0.22em] text-[#7A1C3B] uppercase">
                Fresh From Our Studio
              </span>
            </div>
            <h2 className="font-heading font-normal text-2xl sm:text-3xl md:text-4xl tracking-tight text-[#1C1917]">
              New Arrivals
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/category/all"
              className="font-body text-xs sm:text-sm font-semibold text-[#7A1C3B] hover:text-[#5A1230] active:scale-95 transition-all"
            >
              See all
            </Link>

            {/* Carousel Arrow Controls (Visible on Mobile & Desktop) */}
            <div className="flex items-center gap-1.5 ml-1">
              <button
                type="button"
                onClick={() => scroll('left')}
                aria-label="Scroll left"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#E7E5E4] hover:bg-[#FAF7F2] text-[#1C1917] flex items-center justify-center active:scale-90 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                aria-label="Scroll right"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#E7E5E4] hover:bg-[#FAF7F2] text-[#1C1917] flex items-center justify-center active:scale-90 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Product Carousel (Portrait Cards Matching User Reference Screenshot) */}
        <div
          ref={scrollContainerRef}
          className="flex gap-3.5 sm:gap-5 overflow-x-auto pb-4 pt-1 scrollbar-none snap-x snap-mandatory scroll-smooth"
        >
          {products.map((p, idx) => {
            const isAdded = !!addedIds[p.id];
            const stockCondition = getStockCondition(p);
            const outOfStock = isProductOutOfStock(p);
            const priceDisplay =
              typeof p.price === 'number'
                ? `${p.from ? 'from ' : ''}₹${p.price.toLocaleString('en-IN')}`
                : typeof p.priceFrom === 'number'
                ? `from ₹${p.priceFrom.toLocaleString('en-IN')}`
                : 'Price on chat';

            const mainImage = p.images?.[0] || catalogFallbackImage;
            const cardColors = getEffectiveProductColors(p, categories);
            const activeColor = selectedColors[p.id] ?? cardColors[0];

            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.35, delay: Math.min(idx, 5) * 0.05, ease: [0.22, 1, 0.36, 1] }}
                whileTap={{ scale: 0.97 }}
                className="group flex flex-col w-[155px] sm:w-[195px] md:w-[220px] shrink-0 snap-start select-none"
              >
                {/* Image Card Container with Rounded Corners & Floating "+" Button */}
                <div className="relative aspect-[3/3.8] w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-[#F5F2EB] shadow-2xs">
                  <Link href={`/product/${p.slug}`} className="block w-full h-full">
                    <img
                      src={mainImage}
                      alt={p.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = catalogFallbackImage;
                      }}
                    />
                  </Link>

                  {/* Stock Condition Badge (Top-Left: In Stock / Limited Stock Only / Out of Stock) */}
                  <span
                    className={`font-body absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[9px] font-bold backdrop-blur-xs shadow-2xs z-10 ${
                      stockCondition.status === 'out_of_stock'
                        ? 'bg-rose-50/95 text-[#B3261E] border border-rose-200'
                        : stockCondition.status === 'limited_stock'
                          ? 'bg-amber-50/95 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50/95 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {stockCondition.label}
                  </span>

                  {/* Floating Quick Add "+" Button (Top-Right as in Reference Screenshot) */}
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={(e) => handleQuickAdd(e, p)}
                    aria-label={outOfStock ? `${p.name} is out of stock` : isAdded ? 'Added to bag' : `Add ${p.name} to bag`}
                    className={`absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shadow-xs transition-all z-10 ${
                      outOfStock
                        ? 'bg-[#E7E5E4]/90 text-[#78716C] cursor-not-allowed'
                        : isAdded
                          ? 'bg-[#7A1C3B] text-white scale-105 active:scale-90 cursor-pointer'
                          : 'bg-white/95 backdrop-blur-xs text-[#1C1917] hover:bg-[#1C1917] hover:text-white active:scale-90 cursor-pointer'
                    }`}
                  >
                    {isAdded ? (
                      <Check className="w-4 h-4 stroke-[2.8]" />
                    ) : (
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                    )}
                  </button>
                </div>

                {/* Below Card: Editorial Title & Price Matching Site Typography */}
                <Link href={`/product/${p.slug}`} className="block group mt-2.5 space-y-0.5">
                  <h3 className="font-heading font-normal text-sm sm:text-[15px] text-[#1C1917] truncate leading-snug group-hover:text-[#7A1C3B] transition-colors">
                    {p.name}
                  </h3>
                  <div className="font-body font-bold text-xs sm:text-sm text-[#7A1C3B] tabular-nums">
                    {priceDisplay}
                  </div>
                </Link>
                {cardColors.length > 0 && (
                  <ColorSwatchRow
                    colors={cardColors}
                    selected={activeColor}
                    onSelect={(token) => setSelectedColors((prev) => ({ ...prev, [p.id]: token }))}
                    size="xs"
                    maxVisible={6}
                    className="mt-1.5"
                  />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
