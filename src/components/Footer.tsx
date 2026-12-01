'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react';
import BrandWordmark from './BrandWordmark';
import { InstagramIcon } from './Icons';

export default function Footer() {
  const pathname = usePathname();

  // Preserve page visibility rule (Footer renders on /about)
  if (pathname !== '/about') {
    return null;
  }

  return (
    <footer className="relative bg-gradient-to-b from-[#5A1230] to-[#3B0A1E] text-[#F3E6EB] mt-14 pt-12 pb-28 sm:pb-24 border-t border-[#C5A059]/30 overflow-hidden">
      {/* Subtle Top Champagne Ambient Glow */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[520px] h-28 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at top, rgba(247, 217, 131, 0.14) 0%, rgba(247, 217, 131, 0) 75%)',
        }}
      />

      <div className="relative z-10 max-w-[1180px] mx-auto px-4 sm:px-6 space-y-10">
        {/* Executive Top Studio Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-white/12">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#F7D983]">
              <Sparkles className="w-3 h-3" />
              <span>Bespoke Craft Atelier · Est. 2023</span>
            </div>
            <h3 className="font-heading font-normal text-xl sm:text-2xl text-white tracking-tight">
              Need help customising a wedding keepsake or celebration box?
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="https://wa.me/919344013255"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#5A1230] hover:bg-[#FBF3E4] font-body font-bold text-xs shadow-sm transition active:scale-95"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>WhatsApp Studio Desk</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://www.instagram.com/givento.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/20 text-white font-body font-semibold text-xs transition active:scale-95"
            >
              <InstagramIcon className="w-3.5 h-3.5 text-[#F7D983]" />
              <span>@givento.in</span>
            </a>
          </div>
        </div>

        {/* 4 Column Architectural Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1.25fr] gap-8 sm:gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" aria-label="Givento.in Home" className="inline-flex items-center no-underline">
              <BrandWordmark variant="light" size="md" />
            </Link>
            <p className="font-body text-xs sm:text-sm text-[#EEDBE3]/85 leading-relaxed max-w-sm">
              Handcrafted everlasting crepe bouquets, gold-foiled Nikah &amp; keepsake frames, botanical resin art, and waterproof anti-tarnish jewellery made with devotion in Adirampattinam.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-body text-[#F7D983]">
              <span className="px-2.5 py-1 rounded-full bg-white/8 border border-white/12">
                Handcrafted Daily
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/8 border border-white/12">
                Pan-India Parceling
              </span>
            </div>
          </div>

          {/* Collections Column */}
          <div className="space-y-3">
            <h4 className="font-heading font-normal text-sm text-[#F7D983] uppercase tracking-[0.18em]">
              Collections
            </h4>
            <nav aria-label="Footer Collections" className="flex flex-col gap-2 text-xs sm:text-sm font-body">
              <Link href="/category/all" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                All Collections
              </Link>
              <Link href="/category/bouquets" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                Everlasting Bouquets
              </Link>
              <Link href="/category/frames" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                Nikah &amp; Keepsake Frames
              </Link>
              <Link href="/category/stainless-steel-jewellery" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                18k PVD Jewellery
              </Link>
              <Link href="/category/gift-hampers" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                Curated Gift Hampers
              </Link>
            </nav>
          </div>

          {/* Client Care Column */}
          <div className="space-y-3">
            <h4 className="font-heading font-normal text-sm text-[#F7D983] uppercase tracking-[0.18em]">
              Client Care
            </h4>
            <nav aria-label="Footer Help" className="flex flex-col gap-2 text-xs sm:text-sm font-body">
              <Link href="/about" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                About Our Studio
              </Link>
              <Link href="/track" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                Track Your Parcel
              </Link>
              <Link href="/delivery" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                Delivery &amp; Packing
              </Link>
              <Link href="/faq" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                Help &amp; FAQs
              </Link>
              <Link href="/contact" className="text-[#F3E6EB]/90 hover:text-white transition-colors w-fit">
                Contact Studio
              </Link>
            </nav>
          </div>

          {/* Studio Desk Column */}
          <div className="space-y-3">
            <h4 className="font-heading font-normal text-sm text-[#F7D983] uppercase tracking-[0.18em]">
              Studio Desk
            </h4>
            <div className="space-y-2.5 text-xs sm:text-sm font-body text-[#F3E6EB]/90">
              <a
                href="tel:9344013255"
                className="flex items-center gap-2 hover:text-white transition-colors w-fit"
              >
                <Phone className="w-3.5 h-3.5 text-[#F7D983] shrink-0" />
                <span>+91 93440 13255</span>
              </a>
              <a
                href="mailto:hello@givento.in"
                className="flex items-center gap-2 hover:text-white transition-colors w-fit"
              >
                <Mail className="w-3.5 h-3.5 text-[#F7D983] shrink-0" />
                <span>hello@givento.in</span>
              </a>
              <div className="flex items-start gap-2 leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-[#F7D983] shrink-0 mt-0.5" />
                <span>East Coast Road, Adirampattinam, Tamil Nadu 614701</span>
              </div>
              <p className="text-[11px] text-[#E5C9D3]/80 m-0 pt-0.5">
                Studio Hours: Mon – Sun, 9:00 AM – 8:00 PM IST
              </p>
            </div>
          </div>
        </div>

        {/* Legal & Attribution Bottom Bar */}
        <div className="border-t border-white/12 pt-5 text-xs font-body text-[#DFC4CE] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 Givento.in · All rights reserved.</span>
          <span>Handcrafted in Adirampattinam, Tamil Nadu</span>
        </div>
      </div>
    </footer>
  );
}
