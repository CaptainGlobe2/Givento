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
  Sparkles,
} from 'lucide-react';
import { InstagramIcon } from './Icons';

interface ExpoSlide {
  id: string;
  badge: string;
  badgeStyle: string;
  dotColor: string;
  statusLabel: string;
  eyebrowNote: string;
  isAttended: boolean;
  title: string;
  summary: string;
  highlights: string[];
  location: string;
  ctaLabel: string;
  ctaHref: string;
}

const EXPO_SLIDES: ExpoSlide[] = [
  {
    id: 'upcoming-adirai',
    badge: 'Upcoming Expo',
    badgeStyle: 'bg-[#7A1C3B]/10 text-[#7A1C3B] border-[#7A1C3B]/20',
    dotColor: 'bg-[#7A1C3B]',
    statusLabel: 'Next Exhibition',
    eyebrowNote: 'Live Studio Stall',
    isAttended: false,
    title: 'Adirai Handcraft & Boutique Fair',
    summary: 'Shop our handcrafted bouquets, Nikah frames, and stainless steel jewellery live.',
    highlights: ['Custom Bouquets', 'Nikah Frames', 'Stainless Jewellery'],
    location: 'Adirampattinam, Tamil Nadu',
    ctaLabel: 'Inquire Stall Dates',
    ctaHref: 'https://wa.me/919344013255?text=Hi%20Givento!%20When%20is%20your%20next%20expo%20stall?',
  },
  {
    id: 'attended-thanjavur',
    badge: 'Attended Expo',
    badgeStyle: 'bg-emerald-500/10 text-emerald-800 border-emerald-500/25',
    dotColor: 'bg-emerald-600',
    statusLabel: 'Completed Exhibition',
    eyebrowNote: 'Expo Highlights',
    isAttended: true,
    title: 'Thanjavur Artisan & Gift Pop-Up',
    summary: 'Thank you to everyone who visited our booth for custom bouquets and personalised frames.',
    highlights: ['Pop-Up Showcase', 'Custom Orders', 'Loved by Visitors'],
    location: 'Thanjavur, Tamil Nadu',
    ctaLabel: 'See Expo Highlights',
    ctaHref: 'https://www.instagram.com/givento.in/',
  },
];

export default function ExpoSection() {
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
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 pb-3.5 border-b border-[#E9DFD4]">
          <div>
            <h2 className="font-heading font-normal text-2xl sm:text-3xl md:text-4xl text-[#1C1917] tracking-tight">
              Meet Us at Local Expos
            </h2>
          </div>

          <a
            href="https://www.instagram.com/givento.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E5D7C8] hover:border-[#7A1C3B]/50 text-xs font-semibold text-[#7A1C3B] hover:text-[#5A1230] shadow-2xs group transition-all self-start sm:self-auto"
          >
            <InstagramIcon className="w-3.5 h-3.5" />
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
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#E2D3C4] bg-white hover:bg-[#7A1C3B] hover:border-[#7A1C3B] hover:text-white text-[#7A1C3B] flex items-center justify-center shrink-0 shadow-xs active:scale-90 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div className="flex-1 min-w-0 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFFDF9] via-white to-[#FDF5EE] border border-[#E5D5C4] shadow-[0_14px_38px_-14px_rgba(122,28,59,0.12)]">
            {/* Subtle Gold-to-Wine Boutique Top Border Hairline */}
            <div
              aria-hidden="true"
              className="h-1 w-full bg-gradient-to-r from-[#7A1C3B] via-[#C5A059] to-[#7A1C3B]/40"
            />

            {/* Soft Decorative Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-[#C5A059]/10 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-[#7A1C3B]/[0.05] blur-2xl"
            />

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeSlide.id}
                initial={{ opacity: 0, x: direction > 0 ? 48 : -48 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction > 0 ? -48 : 48 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex flex-col md:flex-row items-stretch touch-pan-y"
              >
                {/* Left / Main Story Details */}
                <div className="flex-1 p-5 sm:p-7 space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-body font-bold tracking-wider uppercase ${activeSlide.badgeStyle}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${activeSlide.dotColor} ${
                          !activeSlide.isAttended ? 'animate-pulse' : ''
                        }`}
                      />
                      {activeSlide.badge}
                    </span>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF5EE] border border-[#EFE3D6] text-[11px] font-body font-medium text-[#6A5B60]">
                      {activeSlide.isAttended ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Calendar className="w-3.5 h-3.5 text-[#C5A059]" />
                      )}
                      <span>{activeSlide.statusLabel}</span>
                    </span>
                  </div>

                  <h3 className="font-heading font-normal text-xl sm:text-2xl md:text-[28px] text-[#1C1917] leading-snug tracking-tight">
                    {activeSlide.title}
                  </h3>

                  <p className="font-body text-xs sm:text-sm text-[#5E5450] leading-relaxed max-w-xl">
                    {activeSlide.summary}
                  </p>

                  {/* Highlight Tags */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {activeSlide.highlights.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#EDE3D8] text-[11px] font-body font-medium text-[#6A5B60] shadow-2xs"
                      >
                        <Sparkles className="w-2.5 h-2.5 text-[#C5A059]" />
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right Invitation Action Column */}
                <div className="md:w-72 bg-[#FAF4EC]/80 border-t md:border-t-0 md:border-l border-[#EFE4D7] p-5 sm:p-6 flex flex-col justify-between gap-4 shrink-0">
                  <div className="space-y-2">
                    <span className="text-[10px] font-body font-bold tracking-[0.18em] uppercase text-[#C5A059] block">
                      {activeSlide.eyebrowNote}
                    </span>

                    <div className="flex items-center gap-2.5 bg-white/90 border border-[#EAE0D5] rounded-2xl px-3.5 py-2.5 shadow-2xs">
                      <span className="w-8 h-8 rounded-full bg-[#F6E9EE] text-[#7A1C3B] flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-[10px] font-body text-[#8C827A] block leading-none mb-1">
                          Venue City
                        </span>
                        <span className="text-xs font-body font-semibold text-[#1C1917] truncate block">
                          {activeSlide.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  <a
                    href={activeSlide.ctaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-full bg-[#7A1C3B] hover:bg-[#5E132C] text-white font-body text-xs sm:text-sm font-semibold shadow-sm hover:shadow-md active:scale-95 transition-all group cursor-pointer"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next expo"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#E2D3C4] bg-white hover:bg-[#7A1C3B] hover:border-[#7A1C3B] hover:text-white text-[#7A1C3B] flex items-center justify-center shrink-0 shadow-xs active:scale-90 transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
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
                idx === activeIndex ? 'w-8 bg-[#7A1C3B]' : 'w-2 bg-[#DBC8B8] hover:bg-[#7A1C3B]/50'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
