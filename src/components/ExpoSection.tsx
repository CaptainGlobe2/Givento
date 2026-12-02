'use client';

import React, { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import { InstagramIcon } from './Icons';

interface ExpoSlide {
  id: string;
  badge: string;
  badgeStyle: string;
  statusLabel: string;
  isAttended: boolean;
  title: string;
  summary: string;
  location: string;
  ctaLabel: string;
  ctaHref: string;
}

const EXPO_SLIDES: ExpoSlide[] = [
  {
    id: 'upcoming-adirai',
    badge: 'Upcoming Expo',
    badgeStyle: 'bg-[#F6E9EE] text-[#7A1C3B] border-[#FADDE3]',
    statusLabel: '',
    isAttended: false,
    title: 'Adirai Handcraft & Boutique Fair',
    summary: 'Shop our bouquets, Nikah frames, and stainless steel jewellery live.',
    location: 'Adirampattinam, Tamil Nadu',
    ctaLabel: 'Inquire Stall Dates →',
    ctaHref: 'https://wa.me/919344013255?text=Hi%20Givento!%20When%20is%20your%20next%20expo%20stall?',
  },
  {
    id: 'attended-thanjavur',
    badge: 'Attended Expo',
    badgeStyle: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    statusLabel: 'Completed Exhibition',
    isAttended: true,
    title: 'Thanjavur Artisan & Gift Pop-Up',
    summary: 'Thank you to everyone who visited our booth for custom bouquets and frames.',
    location: 'Thanjavur, Tamil Nadu',
    ctaLabel: 'See Expo Highlights →',
    ctaHref: 'https://www.instagram.com/givento.in/',
  },
];

interface ExpoSectionProps {
  compact?: boolean;
}

export default function ExpoSection({ compact = false }: ExpoSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef<number | null>(null);

  const goNext = useCallback(() => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % EXPO_SLIDES.length);
  }, []);

  const goPrev = useCallback(() => {
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + EXPO_SLIDES.length) % EXPO_SLIDES.length);
  }, []);

  const goToIndex = (index: number) => {
    if (index === activeIndex) return;
    setDirection(index > activeIndex ? 1 : -1);
    setActiveIndex(index);
  };

  const activeSlide = EXPO_SLIDES[activeIndex];

  if (compact) {
    return (
      <div
        className="rounded-2xl bg-white border border-[#EFE8E1] p-3.5 space-y-2.5 shadow-2xs"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const start = touchStartX.current;
          touchStartX.current = null;
          if (start === null) return;
          const delta = (e.changedTouches[0]?.clientX ?? start) - start;
          if (delta <= -40) goNext();
          else if (delta >= 40) goPrev();
        }}
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#FAF7F2]">
          <h3 className="font-heading text-sm font-semibold text-[#1C1917]">
            Meet Us at Local Expos
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous expo"
              className="w-6 h-6 rounded-full border border-[#EFE8E1] bg-[#FAF7F2] hover:border-[#7A1C3B] text-[#1C1917] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next expo"
              className="w-6 h-6 rounded-full border border-[#EFE8E1] bg-[#FAF7F2] hover:border-[#7A1C3B] text-[#1C1917] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeSlide.id}
            initial={{ opacity: 0, x: direction > 0 ? 24 : -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -24 : 24 }}
            transition={{ duration: 0.22 }}
            className="space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[9px] font-bold tracking-wider uppercase ${activeSlide.badgeStyle}`}
              >
                {activeSlide.badge}
              </span>
              {activeSlide.statusLabel && (
                <span className="text-[11px] text-[#8C827A] inline-flex items-center gap-1">
                  {activeSlide.isAttended ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Calendar className="w-3 h-3 text-[#7A1C3B]" />
                  )}
                  <span>{activeSlide.statusLabel}</span>
                </span>
              )}
            </div>

            <p className="font-heading text-sm font-semibold text-[#1C1917] leading-snug">
              {activeSlide.title}
            </p>
            <p className="text-[11px] text-[#78716C] leading-relaxed">
              {activeSlide.summary}
            </p>

            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#FAF7F2]">
              <span className="flex items-center gap-1 text-[11px] text-[#8C827A] truncate">
                <MapPin className="w-3 h-3 text-[#7A1C3B] shrink-0" />
                <span className="truncate">{activeSlide.location}</span>
              </span>
              <a
                href={activeSlide.ctaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-[#7A1C3B] hover:underline whitespace-nowrap shrink-0"
              >
                {activeSlide.ctaLabel}
              </a>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            {EXPO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goToIndex(idx)}
                aria-label={`Show ${slide.badge}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex ? 'w-5 bg-[#7A1C3B]' : 'w-1.5 bg-[#D5CCC3]'
                }`}
              />
            ))}
          </div>
          <a
            href="https://www.instagram.com/givento.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#7A1C3B] hover:underline"
          >
            <InstagramIcon className="w-3 h-3" />
            <span>@givento.in</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <section
      id="expos"
      className="py-10 sm:py-14 bg-[#FAF7F2] border-b border-[#EFE8E1]"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        touchStartX.current = null;
        if (start === null) return;
        const delta = (e.changedTouches[0]?.clientX ?? start) - start;
        if (delta <= -40) goNext();
        else if (delta >= 40) goPrev();
      }}
    >
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Section Heading */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 pb-3 border-b border-[#EFE8E1]">
          <div>
            <h2 className="font-heading font-normal text-2xl sm:text-3xl md:text-4xl text-[#1C1917] tracking-tight">
              Meet Us at Local Expos
            </h2>
          </div>

          <a
            href="https://www.instagram.com/givento.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A1C3B] hover:text-[#5A1230] group transition self-start sm:self-auto"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>@givento.in on Instagram</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>

        {/* Single-Row Sliding Expo Card (1 Slide Visible at a Time: Upcoming -> Attended) */}
        <div className="relative flex items-center gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous expo"
            className="w-9 h-9 rounded-full border border-[#D5CCC3] bg-white hover:bg-[#FAF7F2] hover:border-[#7A1C3B] text-[#1C1917] flex items-center justify-center shrink-0 shadow-2xs active:scale-90 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 min-w-0 overflow-hidden rounded-3xl bg-white border border-[#EFE8E1] shadow-2xs">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeSlide.id}
                initial={{ opacity: 0, x: direction > 0 ? 48 : -48 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction > 0 ? -48 : 48 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="p-5 sm:px-7 sm:py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 touch-pan-y"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`px-3 py-0.5 rounded-full border text-[10px] font-body font-bold tracking-wider uppercase ${activeSlide.badgeStyle}`}
                    >
                      {activeSlide.badge}
                    </span>
                    {activeSlide.statusLabel && (
                      <span className="text-xs font-body text-[#8C827A] inline-flex items-center gap-1">
                        {activeSlide.isAttended ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Calendar className="w-3.5 h-3.5 text-[#7A1C3B]" />
                        )}
                        <span>{activeSlide.statusLabel}</span>
                      </span>
                    )}
                  </div>

                  <h3 className="font-heading font-normal text-lg sm:text-2xl text-[#1C1917] leading-snug">
                    {activeSlide.title}
                  </h3>

                  <p className="font-body text-xs sm:text-sm text-[#78716C] leading-relaxed">
                    {activeSlide.summary}
                  </p>
                </div>

                <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-[#FAF7F2] shrink-0">
                  <div className="flex items-center gap-1.5 text-xs font-body text-[#8C827A]">
                    <MapPin className="w-3.5 h-3.5 text-[#7A1C3B] shrink-0" />
                    <span>{activeSlide.location}</span>
                  </div>

                  <a
                    href={activeSlide.ctaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-body text-xs sm:text-sm font-bold text-[#7A1C3B] hover:underline whitespace-nowrap active:scale-95 transition-transform"
                  >
                    {activeSlide.ctaLabel}
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next expo"
            className="w-9 h-9 rounded-full border border-[#D5CCC3] bg-white hover:bg-[#FAF7F2] hover:border-[#7A1C3B] text-[#1C1917] flex items-center justify-center shrink-0 shadow-2xs active:scale-90 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Minimal Slider Dots */}
        <div className="flex items-center justify-center gap-2 pt-1">
          {EXPO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => goToIndex(idx)}
              aria-label={`Show ${slide.badge}`}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                idx === activeIndex ? 'w-7 bg-[#7A1C3B]' : 'w-2 bg-[#D5CCC3] hover:bg-[#7A1C3B]/50'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
