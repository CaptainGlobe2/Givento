'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { InstagramIcon } from './Icons';

interface ExpoCardData {
  id: string;
  edition: string;
  badge: string;
  statusLabel: string;
  isAttended: boolean;
  title: string;
  summary: string;
  highlights: string[];
  location: string;
  ctaLabel: string;
  ctaHref: string;
}

const EXPO_CARDS: ExpoCardData[] = [
  {
    id: 'upcoming-adirai',
    edition: '01',
    badge: 'Upcoming Expo',
    statusLabel: 'Next Exhibition',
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
    edition: '02',
    badge: 'Attended Expo',
    statusLabel: 'Completed Exhibition',
    isAttended: true,
    title: 'Thanjavur Artisan & Gift Pop-Up',
    summary: 'Thank you to everyone who visited our booth for custom bouquets and personalised frames.',
    highlights: ['Pop-Up Showcase', 'Custom Orders', 'Visitor Favourites'],
    location: 'Thanjavur, Tamil Nadu',
    ctaLabel: 'See Expo Highlights',
    ctaHref: 'https://www.instagram.com/givento.in/',
  },
];

export default function ExpoSection() {
  return (
    <section
      id="expos"
      className="py-12 sm:py-16 bg-[#FAF7F2] border-b border-[#EFE8E1]"
    >
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-7">
        {/* Section Heading */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 pb-3.5 border-b border-[#E9DFD4]">
          <h2 className="font-heading font-normal text-2xl sm:text-3xl md:text-4xl text-[#1C1917] tracking-tight">
            Meet Us at Local Expos
          </h2>

          <a
            href="https://www.instagram.com/givento.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E5D7C8] hover:border-[#7A1C3B]/50 text-xs font-semibold text-[#7A1C3B] hover:text-[#5A1230] shadow-2xs group transition-all self-start sm:self-auto"
          >
            <InstagramIcon className="w-3.5 h-3.5" />
            <span>@givento.in on Instagram</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>

        {/* Asymmetric Dual Editorial Showcase (Zero Prev/Next Buttons) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          {EXPO_CARDS.map((card, idx) => {
            const isSpotlight = !card.isAttended;

            return (
              <motion.article
                key={card.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className={`${
                  isSpotlight
                    ? 'lg:col-span-7 bg-gradient-to-br from-[#7A1C3B] via-[#671531] to-[#480C20] text-white border-[#C5A059]/45 shadow-[0_18px_42px_-16px_rgba(122,28,59,0.45)] ring-1 ring-inset ring-white/10'
                    : 'lg:col-span-5 bg-gradient-to-br from-[#FFFDF9] via-white to-[#F7EFE6] text-[#1C1917] border-[#E4D3C0] shadow-[0_14px_34px_-14px_rgba(60,40,30,0.12)]'
                } relative overflow-hidden rounded-[28px] border flex flex-col justify-between`}
              >
                {/* Decorative Top Hairline Accent */}
                <div
                  aria-hidden="true"
                  className={`h-1 w-full ${
                    isSpotlight
                      ? 'bg-gradient-to-r from-[#F7D983] via-[#C5A059] to-[#F7D983]/30'
                      : 'bg-gradient-to-r from-[#C5A059] via-[#E5C67E] to-[#7A1C3B]/35'
                  }`}
                />

                {/* Soft Ambient Glows */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full blur-2xl ${
                    isSpotlight ? 'bg-[#F7D983]/15' : 'bg-[#C5A059]/12'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-10 -left-10 w-36 h-36 rounded-full blur-2xl ${
                    isSpotlight ? 'bg-white/10' : 'bg-[#7A1C3B]/[0.05]'
                  }`}
                />

                {/* Main Card Content */}
                <div className="relative p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    {/* Top Row: Badges + Edition Tag */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-body font-bold tracking-wider uppercase ${
                            isSpotlight
                              ? 'bg-white/12 border-white/25 text-[#F7D983]'
                              : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-800'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSpotlight ? 'bg-[#F7D983] animate-pulse' : 'bg-emerald-600'
                            }`}
                          />
                          {card.badge}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-body font-medium ${
                            isSpotlight
                              ? 'bg-black/15 border-white/15 text-white/85'
                              : 'bg-[#FAF5EE] border-[#EFE3D6] text-[#6A5B60]'
                          }`}
                        >
                          {card.isAttended ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Calendar className="w-3.5 h-3.5 text-[#F7D983]" />
                          )}
                          <span>{card.statusLabel}</span>
                        </span>
                      </div>

                      <span
                        aria-hidden="true"
                        className={`font-heading text-2xl sm:text-3xl leading-none select-none ${
                          isSpotlight ? 'text-white/20' : 'text-[#C5A059]/45'
                        }`}
                      >
                        {card.edition}
                      </span>
                    </div>

                    {/* Title & Summary */}
                    <div className="space-y-2">
                      <h3
                        className={`font-heading font-normal text-2xl sm:text-[26px] leading-snug tracking-tight ${
                          isSpotlight ? 'text-white' : 'text-[#1C1917]'
                        }`}
                      >
                        {card.title}
                      </h3>

                      <p
                        className={`font-body text-xs sm:text-sm leading-relaxed ${
                          isSpotlight ? 'text-white/82' : 'text-[#5E5450]'
                        }`}
                      >
                        {card.summary}
                      </p>
                    </div>

                    {/* Craft Highlights Pills */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {card.highlights.map((tag) => (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-body font-medium ${
                            isSpotlight
                              ? 'bg-white/10 border-white/15 text-white/90'
                              : 'bg-white border-[#ECE1D5] text-[#6A5B60] shadow-2xs'
                          }`}
                        >
                          <Sparkles
                            className={`w-2.5 h-2.5 ${
                              isSpotlight ? 'text-[#F7D983]' : 'text-[#C5A059]'
                            }`}
                          />
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Ticket-Style Perforated Footer: Venue + CTA */}
                  <div
                    className={`pt-4 border-t border-dashed flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                      isSpotlight ? 'border-[#C5A059]/40' : 'border-[#DFCEBC]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          isSpotlight
                            ? 'bg-white/12 text-[#F7D983]'
                            : 'bg-[#F6E9EE] text-[#7A1C3B]'
                        }`}
                      >
                        <MapPin className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`text-[10px] font-body uppercase tracking-wider block leading-none mb-1 ${
                            isSpotlight ? 'text-white/60' : 'text-[#8C827A]'
                          }`}
                        >
                          Venue City
                        </span>
                        <span
                          className={`text-xs font-body font-semibold truncate block ${
                            isSpotlight ? 'text-white' : 'text-[#1C1917]'
                          }`}
                        >
                          {card.location}
                        </span>
                      </div>
                    </div>

                    <a
                      href={card.ctaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-body text-xs sm:text-sm font-bold shadow-sm hover:shadow-md active:scale-95 transition-all group whitespace-nowrap cursor-pointer ${
                        isSpotlight
                          ? 'bg-[#F7D983] hover:bg-[#F1CD68] text-[#480C20]'
                          : 'bg-[#7A1C3B] hover:bg-[#5E132C] text-white'
                      }`}
                    >
                      <span>{card.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </a>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
