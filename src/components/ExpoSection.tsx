'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Calendar, MapPin, Store } from 'lucide-react';
import { InstagramIcon } from './Icons';
import { db, subscribeStoreUpdates } from '../lib/database';
import { ExpoItem, ExpoStatus, INITIAL_EXPOS, resolveStoreExpos } from '../lib/storeTypes';

interface ExpoSectionProps {
  initialExpos?: ExpoItem[];
}

export default function ExpoSection({ initialExpos }: ExpoSectionProps) {
  const [expos, setExpos] = useState<ExpoItem[]>(
    initialExpos && initialExpos.length >= 0 ? initialExpos : INITIAL_EXPOS
  );
  const [activeTab, setActiveTab] = useState<ExpoStatus>('upcoming');

  useEffect(() => {
    let active = true;
    const syncExpos = () => {
      db.getSettings().then((settings) => {
        if (!active || !settings) return;
        setExpos(resolveStoreExpos(settings.expos));
      });
    };
    syncExpos();
    const unsub = subscribeStoreUpdates(syncExpos, { pollMs: 10000 });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const upcomingCount = expos.filter((e) => e.status === 'upcoming').length;
  const attendedCount = expos.filter((e) => e.status === 'attended').length;
  const visibleExpos = expos.filter((e) => e.status === activeTab);

  return (
    <section id="expos" className="py-8 sm:py-12 bg-[#FAF7F2]">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Clean Minimal Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-[#EFE8E1]">
          <h1 className="font-heading font-normal text-3xl sm:text-4xl text-[#1C1917] tracking-tight">
            Expo
          </h1>

          <a
            href="https://www.instagram.com/givento.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A1C3B] hover:text-[#5A1230] group transition self-start sm:self-auto"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>@givento.in</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>

        {/* Two Simple Minimal Filter Buttons: Upcoming Expo & Attended Expo */}
        <div className="flex flex-wrap items-center gap-2.5">
          {[
            { id: 'upcoming' as const, label: 'Upcoming Expo', count: upcomingCount },
            { id: 'attended' as const, label: 'Attended Expo', count: attendedCount },
          ].map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                whileTap={{ scale: 0.96 }}
                className={`relative px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'bg-[#7A1C3B] text-white border-[#7A1C3B] shadow-xs'
                    : 'bg-white text-[#1C1917] border-[#EFE8E1] hover:border-[#7A1C3B]/40'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-[#FAF7F2] text-[#78716C]'
                  }`}
                >
                  {tab.count}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Tab Content with Smooth Transition */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4"
          >
            {visibleExpos.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#EFE8E1] p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#1C1917]">
                  {activeTab === 'upcoming'
                    ? 'No upcoming expo announced right now.'
                    : 'No attended expo listed yet.'}
                </p>
                <p className="text-xs text-[#78716C]">
                  Check back soon or message us on WhatsApp for studio stall dates.
                </p>
              </div>
            ) : (
              visibleExpos.map((expo) => (
                <article
                  key={expo.id}
                  className="rounded-2xl bg-white border border-[#EFE8E1] p-5 sm:p-7 shadow-2xs space-y-4"
                >
                  {/* Top Badge + Date */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`px-3 py-0.5 rounded-full border text-[10px] font-bold tracking-wider uppercase ${
                        expo.status === 'upcoming'
                          ? 'bg-[#F6E9EE] text-[#7A1C3B] border-[#FADDE3]'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {expo.status === 'upcoming' ? 'Upcoming Expo' : 'Attended Expo'}
                    </span>

                    {expo.date && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#78716C]">
                        <Calendar className="w-3.5 h-3.5 text-[#7A1C3B]" />
                        <span>{expo.date}</span>
                      </span>
                    )}
                  </div>

                  {/* First Heading + Small Grey Presented By Subtext */}
                  <div>
                    <h2 className="font-heading font-normal text-xl sm:text-2xl text-[#1C1917] leading-snug">
                      {expo.title}
                    </h2>
                    {expo.presentedBy && (
                      <p className="text-xs text-[#78716C] mt-0.5">
                        Presented by {expo.presentedBy}
                      </p>
                    )}
                  </div>

                  {/* Clean Metadata Row: Location & Stall Number */}
                  {(expo.location || expo.stallNumber) && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#57534E]">
                      {expo.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#7A1C3B] shrink-0" />
                          <span>{expo.location}</span>
                        </span>
                      )}
                      {expo.stallNumber && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917]">
                          <Store className="w-3.5 h-3.5 text-[#7A1C3B] shrink-0" />
                          <span>{expo.stallNumber}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Expo Description */}
                  {expo.description && (
                    <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                      {expo.description}
                    </p>
                  )}

                  {/* Studio Experience & Feedback (No Customer Reviews) */}
                  {expo.studioFeedback && (
                    <div className="rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] px-4 py-3 space-y-1">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                        Our Experience &amp; Feedback
                      </span>
                      <p className="text-xs sm:text-sm text-[#1C1917] leading-relaxed">
                        {expo.studioFeedback}
                      </p>
                    </div>
                  )}

                  {expo.status === 'upcoming' && (
                    <div className="pt-1 flex justify-end">
                      <a
                        href={`https://wa.me/919344013255?text=${encodeURIComponent(
                          `Hi Givento! I'd like details about your stall at ${expo.title}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-[#7A1C3B] hover:underline"
                      >
                        Inquire on WhatsApp →
                      </a>
                    </div>
                  )}
                </article>
              ))
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
