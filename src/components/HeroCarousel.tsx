'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useWebsiteImages } from '../hooks/useWebsiteImages';
import { resolveWebsiteImage } from '../lib/websiteImages';

interface Slide {
  id: string;
  imageSlotKey: string;
  badge: string;
  titleLine1: string;
  titleLine2: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  tintClass: string;
  pillColor: string;
}

const SLIDES: Slide[] = [
  {
    id: 'slide-1',
    imageSlotKey: 'hero.slide1',
    badge: 'Limited Offer',
    titleLine1: 'First Purchase Enjoy',
    titleLine2: 'a Special Offer',
    ctaText: 'Shop Now',
    ctaLink: '/category/all',
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1600&q=85',
    tintClass: 'bg-[#FCECEE]',
    pillColor: '#7A1C3B',
  },
  {
    id: 'slide-2',
    imageSlotKey: 'hero.slide2',
    badge: 'Handcrafted Blooms',
    titleLine1: 'Everlasting Bouquets',
    titleLine2: 'Handcrafted with Love',
    ctaText: 'Shop Now',
    ctaLink: '/category/bouquets',
    image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=1600&q=85',
    tintClass: 'bg-[#EAF3E4]',
    pillColor: '#4A6B3D',
  },
  {
    id: 'slide-3',
    imageSlotKey: 'hero.slide3',
    badge: 'Curated Luxury',
    titleLine1: 'Aesthetic Gift Hampers',
    titleLine2: 'for Every Celebration',
    ctaText: 'Shop Now',
    ctaLink: '/category/gift-hampers',
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1600&q=85',
    tintClass: 'bg-[#FAF2E6]',
    pillColor: '#8E6728',
  },
  {
    id: 'slide-4',
    imageSlotKey: 'hero.slide4',
    badge: 'Anti-Tarnish',
    titleLine1: 'Stainless Steel Luxury',
    titleLine2: 'Everyday Jewellery',
    ctaText: 'Shop Now',
    ctaLink: '/category/stainless-steel-jewellery',
    image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1600&q=85',
    tintClass: 'bg-[#F5EDF6]',
    pillColor: '#6B386C',
  },
];

interface HeroCarouselProps {
  initialWebsiteImages?: Record<string, string>;
}

export default function HeroCarousel({ initialWebsiteImages }: HeroCarouselProps) {
  const websiteImages = useWebsiteImages(initialWebsiteImages);
  const [current, setCurrent] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const touchStartXRef = useRef<number | null>(null);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    setIsPaused(false);
    if (startX === null) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const deltaX = endX - startX;
    if (deltaX <= -40) {
      nextSlide();
    } else if (deltaX >= 40) {
      prevSlide();
    }
  };

  // Auto-rotation every 5 seconds
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(interval);
  }, [isPaused, nextSlide]);

  return (
    <section
      aria-label="Hero Banner"
      className="w-full bg-[#FAF7F2] pt-2 pb-4 px-3 sm:px-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="max-w-[1180px] mx-auto">
        {/* Rounded Hero Banner Card — Soft Boutique Editorial Glass & Warm Linen */}
        <div className="relative w-full rounded-[28px] sm:rounded-[38px] overflow-hidden border border-[#EAE0D5] shadow-[0_14px_38px_-14px_rgba(122,28,59,0.14)] bg-[#FAF7F2] touch-pan-y">
          {/* Slides Container */}
          <div className="relative min-h-[300px] sm:min-h-[360px] md:min-h-[410px] flex items-center">
            {SLIDES.map((slide, idx) => {
              const isActive = idx === current;
              return (
                <div
                  key={slide.id}
                  className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                    isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  {/* 1. High-Resolution Background Image with Gentle Drift */}
                  <img
                    src={resolveWebsiteImage(websiteImages, slide.imageSlotKey, slide.image)}
                    alt={`${slide.titleLine1} ${slide.titleLine2}`}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.onerror = null;
                      target.src = '/images/sunflower-bouquet.svg';
                    }}
                    className={`absolute inset-0 w-full h-full object-cover object-right sm:object-center transition-transform duration-[6000ms] ease-out ${
                      isActive ? 'scale-105' : 'scale-100'
                    }`}
                  />

                  {/* 2. Silk Linen Left Wash — Natural light transition into photography */}
                  <div className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2]/95 via-[#FAF7F2]/80 via-48% sm:via-42% to-transparent pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/12 via-transparent to-white/15 pointer-events-none" />

                  {/* Subtle inner champagne frame hairline */}
                  <div className="absolute inset-2.5 sm:inset-3.5 rounded-[20px] sm:rounded-[28px] border border-white/45 pointer-events-none" />

                  {/* 3. Editorial Content Block */}
                  <div className="relative w-full h-full min-h-[300px] sm:min-h-[360px] md:min-h-[410px] px-6 sm:px-11 md:px-16 pt-7 pb-14 sm:py-10 flex items-center z-10">
                    <div
                      className={`max-w-[82%] sm:max-w-[56%] md:max-w-lg space-y-3 sm:space-y-4 text-left transition-all duration-700 ease-out ${
                        isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                      }`}
                    >
                      {/* Boutique Frosted Pill Tag */}
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/85 backdrop-blur-md border border-[#C5A059]/45 text-[#7A1C3B] text-[10px] sm:text-[11px] font-body font-bold tracking-[0.16em] uppercase shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C5A059]" />
                          <span>{slide.badge}</span>
                        </span>
                      </div>

                      {/* Aesthetic 2-Line Serif Display Headline with Italic Burgundy Accent */}
                      <h2 className="font-heading font-normal text-[1.45rem] sm:text-3xl md:text-4xl lg:text-[2.75rem] text-[#1C1917] tracking-tight leading-[1.15]">
                        <span className="block">{slide.titleLine1}</span>
                        <span className="block italic text-[#7A1C3B]">{slide.titleLine2}</span>
                      </h2>

                      {/* Signature Burgundy Boutique CTA */}
                      <div className="pt-1.5">
                        <Link
                          href={slide.ctaLink}
                          className="inline-flex items-center gap-3 pl-5 pr-1.5 py-1.5 rounded-full bg-[#7A1C3B] hover:bg-[#5E132C] text-white font-body text-xs sm:text-sm font-semibold tracking-wide transition-all duration-300 shadow-[0_8px_22px_rgba(122,28,59,0.22)] hover:shadow-[0_10px_26px_rgba(122,28,59,0.3)] group cursor-pointer active:scale-95"
                        >
                          <span>{slide.ctaText}</span>
                          <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FAF7F2] text-[#7A1C3B] flex items-center justify-center group-hover:scale-105 group-hover:rotate-45 transition-transform duration-300 shadow-2xs">
                            <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
                          </span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subtle Glass Left / Right Carousel Controls */}
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous slide"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/80 hover:bg-white text-[#1C1917] hover:text-[#7A1C3B] backdrop-blur-md border border-white/80 flex items-center justify-center shadow-xs transition-all active:scale-90 cursor-pointer hidden sm:flex"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next slide"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/80 hover:bg-white text-[#1C1917] hover:text-[#7A1C3B] backdrop-blur-md border border-white/80 flex items-center justify-center shadow-xs transition-all active:scale-90 cursor-pointer hidden sm:flex"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Mobile Compact Frosted Carousel Controls */}
          <div className="absolute bottom-3 right-3.5 z-20 flex sm:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous slide"
              className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-md text-[#1C1917] border border-white/80 flex items-center justify-center shadow-xs active:scale-90 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next slide"
              className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-md text-[#1C1917] border border-white/80 flex items-center justify-center shadow-xs active:scale-90 transition cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Floating Frosted Glass Indicator Pill */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20">
            <div className="bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-full shadow-xs flex items-center gap-1.5 border border-white/80">
              {SLIDES.map((slide, idx) => {
                const isActive = idx === current;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setCurrent(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'w-6 sm:w-7 h-1.5 rounded-full bg-[#7A1C3B]'
                        : 'w-1.5 h-1.5 rounded-full bg-[#C5A059]/45 hover:bg-[#7A1C3B]/60'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
