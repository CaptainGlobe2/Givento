'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { InstagramIcon } from './Icons';

const WHATSAPP_INQUIRY_URL =
  'https://wa.me/919344013255?text=Hi%20Givento!%20When%20is%20your%20next%20expo%20stall%3F';

const EXPO_PREVIEW_IMAGE =
  'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=85';

export default function ExpoSection() {
  return (
    <section
      id="expos"
      className="py-12 sm:py-16 bg-white border-b border-[#EFE8E1]"
    >
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Clean Editorial Heading Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#1C1917]/12">
          <h2 className="font-heading font-normal text-2xl sm:text-3xl md:text-4xl text-[#1C1917] tracking-tight">
            Meet Us at Local Expos
          </h2>

          <a
            href="https://www.instagram.com/givento.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-body font-medium text-[#7A1C3B] hover:text-[#1C1917] underline underline-offset-4 decoration-[#7A1C3B]/35 hover:decoration-[#1C1917] transition-colors self-start sm:self-auto"
          >
            <InstagramIcon className="w-3.5 h-3.5" />
            <span>@givento.in on Instagram</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Print-Editorial Split Frame (Upcoming Expo Only — No Next Buttons) */}
        <div className="grid grid-cols-1 md:grid-cols-12 border border-[#DFD3C5] bg-[#FAF7F2]">
          {/* Left Side: Framed Craft Stall Photograph */}
          <div className="md:col-span-5 p-3 sm:p-4 bg-[#F4ECE3] border-b md:border-b-0 md:border-r border-[#DFD3C5] flex flex-col">
            <div className="relative aspect-[4/3] md:aspect-auto md:h-full min-h-[210px] overflow-hidden bg-[#EAE0D5] border border-[#D7C9BA]">
              <img
                src={EXPO_PREVIEW_IMAGE}
                alt="Givento handcrafted gifts and bouquets on display"
                loading="lazy"
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.onerror = null;
                  target.src = '/images/gift-for-her.svg';
                }}
              />
            </div>
          </div>

          {/* Right Side: Minimal Gallery Placard Invitation */}
          <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-[11px] font-body font-semibold tracking-[0.2em] uppercase text-[#7A1C3B]">
                <span>Upcoming Exhibition</span>
                <span className="h-px flex-1 bg-[#DFD3C5]" />
              </div>

              <div className="space-y-2">
                <h3 className="font-heading font-normal text-2xl sm:text-3xl text-[#1C1917] leading-snug tracking-tight">
                  Adirai Handcraft &amp; Boutique Fair
                </h3>
                <p className="font-body text-xs sm:text-sm text-[#5C534E] leading-relaxed max-w-lg">
                  Visit our live stall to explore handcrafted bouquets, Nikah frames, and stainless steel jewellery in person.
                </p>
              </div>

              {/* Clean Typographic Placard Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 border-y border-[#DFD3C5] divide-y sm:divide-y-0 sm:divide-x divide-[#DFD3C5]">
                <div className="py-3 sm:pr-5">
                  <span className="font-body text-[10px] font-semibold tracking-[0.16em] uppercase text-[#8C827A] block mb-1">
                    Location
                  </span>
                  <span className="font-body text-xs sm:text-sm font-medium text-[#1C1917]">
                    Adirampattinam, Tamil Nadu
                  </span>
                </div>

                <div className="py-3 sm:pl-5">
                  <span className="font-body text-[10px] font-semibold tracking-[0.16em] uppercase text-[#8C827A] block mb-1">
                    At the Stall
                  </span>
                  <span className="font-body text-xs sm:text-sm font-medium text-[#1C1917]">
                    Bouquets, Nikah Frames &amp; Jewellery
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <a
                href={WHATSAPP_INQUIRY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#1C1917] hover:bg-[#7A1C3B] text-white font-body text-xs font-semibold tracking-[0.12em] uppercase transition-colors cursor-pointer"
              >
                <span>Inquire Stall Dates</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>

              <span className="font-body text-[11px] text-[#78716C]">
                WhatsApp · +91 93440 13255
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
