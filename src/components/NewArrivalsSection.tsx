'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Plus, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Product } from '../types';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/sampleData';
import { db, getAvailableStock, isProductOutOfStock, subscribeStoreUpdates } from '../lib/database';
import { useBasket } from '../context/BasketContext';

interface NewArrivalsSectionProps {
  initialProducts?: Product[];
}

export default function NewArrivalsSection({ initialProducts }: NewArrivalsSectionProps) {
  const [products, setProducts] = useState<Product[]>(
    initialProducts && initialProducts.length > 0 ? initialProducts : DEFAULT_PRODUCTS
  );
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const { addToBasket } = useBasket();

  // Load products from live database and sync on focus/cross-tab changes
  useEffect(() => {
    let active = true;
    const syncProducts = () => {
      db.getProducts().then((prods) => {
        if (active && prods && prods.length > 0) {
          setProducts(prods);
        }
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
    const added = addToBasket(product, 1);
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
        {/* Section Header: "New Arrivals" on Left, "See all" on Right (Matching Reference Screenshot) */}
        <div className="flex items-center justify-between gap-4 mb-4 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917] font-sans">
            New Arrivals
          </h2>

          <div className="flex items-center gap-3">
            <Link
              href="/category/all"
              className="text-xs sm:text-sm font-medium text-[#78716C] hover:text-[#1C1917] active:scale-95 transition-all font-sans"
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
            const stock = getAvailableStock(p);
            const outOfStock = isProductOutOfStock(p);
            const priceDisplay =
              typeof p.price === 'number'
                ? `${p.from ? 'from ' : ''}₹${p.price.toLocaleString('en-IN')}`
                : typeof p.priceFrom === 'number'
                ? `from ₹${p.priceFrom.toLocaleString('en-IN')}`
                : 'Price on chat';

            const mainImage =
              p.images?.[0] ||
              'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80';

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
                        target.src =
                          'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80';
                      }}
                    />
                  </Link>

                  {/* Stock Badge (Top-Left) */}
                  <span
                    className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[9px] font-bold backdrop-blur-xs shadow-2xs z-10 ${
                      outOfStock
                        ? 'bg-rose-50/95 text-[#B3261E] border border-rose-200'
                        : stock <= 5
                          ? 'bg-amber-50/95 text-amber-800 border border-amber-200'
                          : 'bg-white/90 text-[#57534E] border border-[#EFE8E1]'
                    }`}
                  >
                    {outOfStock ? 'Out of Stock' : stock <= 5 ? `Only ${stock} left` : `${stock} in stock`}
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

                {/* Below Card: Title & Price (Matching Reference Font Hierarchy) */}
                <Link href={`/product/${p.slug}`} className="block group mt-2.5">
                  <h3 className="font-medium text-xs sm:text-sm text-[#57534E] truncate leading-snug group-hover:text-[#7A1C3B] transition-colors">
                    {p.name}
                  </h3>
                  <div className="font-bold text-xs sm:text-sm text-[#1C1917] mt-0.5 tabular-nums">
                    {priceDisplay}
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
