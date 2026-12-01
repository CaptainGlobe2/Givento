'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles, X, HeartHandshake, Palette, ShieldCheck } from 'lucide-react';
import BrandWordmark from './BrandWordmark';
import { useWebsiteImages } from '../hooks/useWebsiteImages';
import { resolveWebsiteImage } from '../lib/websiteImages';

interface WelcomeModalProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

export default function WelcomeModal({ forceOpen, onClose }: WelcomeModalProps) {
  const pathname = usePathname();
  const websiteImages = useWebsiteImages();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleCustomOpen = () => setIsOpen(true);
    window.addEventListener('open-welcome-modal', handleCustomOpen);

    if (forceOpen !== undefined || pathname !== '/') {
      return () => {
        window.removeEventListener('open-welcome-modal', handleCustomOpen);
      };
    }

    const alreadyWelcomed = localStorage.getItem('givento_welcomed_v2');
    if (!alreadyWelcomed) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 450);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('open-welcome-modal', handleCustomOpen);
      };
    }

    return () => {
      window.removeEventListener('open-welcome-modal', handleCustomOpen);
    };
  }, [forceOpen, pathname]);

  const effectiveOpen = forceOpen !== undefined ? forceOpen : isOpen;

  const handleClose = () => {
    localStorage.setItem('givento_welcomed_v2', 'true');
    setIsOpen(false);
    if (onClose) onClose();
  };

  const heroMainImg = resolveWebsiteImage(websiteImages, 'banner.welcomeHeroMain');
  const leftCardImg = resolveWebsiteImage(websiteImages, 'banner.welcomeLeft');
  const rightCardImg = resolveWebsiteImage(websiteImages, 'banner.welcomeRight');

  return (
    <AnimatePresence>
      {effectiveOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 overflow-y-auto"
        >
          {/* Blurred Atmospheric Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#1C1917]/65 backdrop-blur-md"
          />

          {/* Editorial Boutique Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-[780px] rounded-[32px] bg-[#FAF7F2] border border-[#E5DACD] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-[1.05fr_1fr]"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close welcome screen"
              className="absolute top-4 right-4 z-30 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-[#EFE8E1] text-[#57534E] hover:text-[#7A1C3B] flex items-center justify-center shadow-xs transition cursor-pointer active:scale-90"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Left Column: Visual Curated Bento Showcase */}
            <div className="relative bg-gradient-to-br from-[#5A1230] via-[#7A1C3B] to-[#3E0B1F] p-5 sm:p-7 flex flex-col justify-between overflow-hidden min-h-[260px] sm:min-h-[360px]">
              {/* Subtle Radial Champagne Glow */}
              <div
                aria-hidden="true"
                className="absolute -top-20 -right-20 w-64 h-64 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(247, 217, 131, 0.24) 0%, rgba(247, 217, 131, 0) 70%)',
                }}
              />

              {/* Top Studio Badge */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/20 backdrop-blur-xs text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FBF3E4]">
                  <Sparkles className="w-3 h-3 text-[#F7D983]" />
                  <span>Handcrafted Atelier</span>
                </span>
              </div>

              {/* Layered Bento Photo Grid */}
              <div className="relative z-10 grid grid-cols-12 gap-2.5 sm:gap-3 items-end my-4">
                {/* Main Featured Vertical Card */}
                <div className="col-span-7 relative aspect-[4/4.8] rounded-2xl overflow-hidden border border-white/20 shadow-lg bg-[#FAF7F2]">
                  <img
                    src={heroMainImg}
                    alt="Bespoke Givento Hampers & Gifts"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.onerror = null;
                      target.src = '/images/gift-for-her.svg';
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/70 via-black/25 to-transparent">
                    <span className="text-[10px] font-semibold text-white tracking-wide block">
                      Curated Celebration Hampers
                    </span>
                  </div>
                </div>

                {/* Stacked Secondary Visual Cards */}
                <div className="col-span-5 flex flex-col gap-2.5 sm:gap-3">
                  <div className="relative aspect-[4/3.6] rounded-2xl overflow-hidden border border-white/20 shadow-md bg-[#FAF7F2]">
                    <img
                      src={leftCardImg}
                      alt="Everlasting Bouquets"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/images/sunflower-bouquet.svg';
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-0 px-2 py-1.5 bg-gradient-to-t from-black/65 to-transparent">
                      <span className="text-[9px] font-semibold text-white block truncate">
                        Paper Bouquets
                      </span>
                    </div>
                  </div>

                  <div className="relative aspect-[4/3.6] rounded-2xl overflow-hidden border border-white/20 shadow-md bg-[#FAF7F2]">
                    <img
                      src={rightCardImg}
                      alt="Anti-Tarnish Jewellery"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/images/starlight-chain.svg';
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-0 px-2 py-1.5 bg-gradient-to-t from-black/65 to-transparent">
                      <span className="text-[9px] font-semibold text-white block truncate">
                        18k PVD Jewellery
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Studio Origin Caption */}
              <div className="relative z-10 text-[11px] font-body text-[#FBF3E4]/85 flex items-center justify-between border-t border-white/15 pt-3">
                <span>Adirampattinam · Tamil Nadu</span>
                <span className="text-[#F7D983] font-semibold">Est. 2023</span>
              </div>
            </div>

            {/* Right Column: Clean Luxury Copy & CTA */}
            <div className="p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-[#FAF7F2]">
              <div className="space-y-4">
                <BrandWordmark variant="dark" size="sm" />

                <div className="space-y-2.5 pt-1">
                  <h2
                    id="welcome-modal-title"
                    className="font-heading font-normal text-2xl sm:text-[2rem] text-[#1C1917] leading-[1.12] tracking-tight"
                  >
                    Gifts Crafted for{' '}
                    <span className="italic font-display text-[#7A1C3B]">
                      Meaningful Moments
                    </span>
                  </h2>
                  <p className="font-body text-xs sm:text-sm text-[#57534E] leading-relaxed">
                    Discover bespoke everlasting bouquets, gold-foiled Nikah keepsakes, botanical resin art, and waterproof everyday jewellery — made to order from our family workshop.
                  </p>
                </div>

                {/* Compact Signature Highlights */}
                <div className="grid grid-cols-1 gap-2 pt-1">
                  <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-white border border-[#EFE8E1]">
                    <div className="w-7 h-7 rounded-xl bg-[#F6E9EE] text-[#7A1C3B] flex items-center justify-center shrink-0">
                      <Palette className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-xs font-body text-[#1C1917]">
                      <span className="font-semibold">Custom Names &amp; Calligraphy</span>
                      <span className="text-[#78716C] block text-[11px]">
                        Personalised gift wrapping &amp; wax-sealed notes
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-white border border-[#EFE8E1]">
                    <div className="w-7 h-7 rounded-xl bg-[#F6E9EE] text-[#7A1C3B] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-xs font-body text-[#1C1917]">
                      <span className="font-semibold">Small-Batch Quality</span>
                      <span className="text-[#78716C] block text-[11px]">
                        Archival frames, Italian crepe blooms &amp; 316L steel
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-3.5 px-6 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white font-body font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Explore Storefront</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-between text-[11px] font-body text-[#78716C] px-1">
                  <span className="inline-flex items-center gap-1">
                    <HeartHandshake className="w-3.5 h-3.5 text-[#7A1C3B]" />
                    <span>Trusted by 1,000+ families</span>
                  </span>
                  <Link
                    href="/about"
                    onClick={handleClose}
                    className="font-semibold text-[#7A1C3B] hover:underline"
                  >
                    Our Story →
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
