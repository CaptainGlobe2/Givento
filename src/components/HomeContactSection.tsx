'use client';

import React from 'react';
import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from './Icons';

const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919344013255').replace(/[^0-9]/g, '');

const CONTACT_LINKS = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    handle: '+91 93440 13255',
    href: `https://wa.me/${WHATSAPP_NUMBER}`,
    external: true,
    iconBg: 'bg-emerald-50 text-emerald-600 group-hover:bg-[#25D366] group-hover:text-white',
    renderIcon: () => <WhatsAppIcon className="w-5 h-5" />,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@givento.in',
    href: 'https://www.instagram.com/givento.in/',
    external: true,
    iconBg: 'bg-[#F6E9EE] text-[#7A1C3B] group-hover:bg-[#7A1C3B] group-hover:text-white',
    renderIcon: () => <InstagramIcon className="w-5 h-5" />,
  },
  {
    id: 'website',
    label: 'Website',
    handle: 'givento.in',
    href: 'https://givento.in',
    external: true,
    iconBg: 'bg-[#FAF2E6] text-[#8E6728] group-hover:bg-[#8E6728] group-hover:text-white',
    renderIcon: () => <Globe className="w-5 h-5" />,
  },
  {
    id: 'phone',
    label: 'Call Studio',
    handle: '+91 93440 13255',
    href: 'tel:+919344013255',
    external: false,
    iconBg: 'bg-[#F6E9EE] text-[#7A1C3B] group-hover:bg-[#7A1C3B] group-hover:text-white',
    renderIcon: () => <Phone className="w-5 h-5" />,
  },
  {
    id: 'email',
    label: 'Email',
    handle: 'hello@givento.in',
    href: 'mailto:hello@givento.in',
    external: false,
    iconBg: 'bg-[#F3ECE2] text-[#57534E] group-hover:bg-[#1C1917] group-hover:text-white',
    renderIcon: () => <Mail className="w-5 h-5" />,
  },
];

export default function HomeContactSection() {
  return (
    <section
      id="contact-strip"
      aria-label="Contact Information"
      className="py-10 sm:py-14 bg-white border-b border-[#EFE8E1]"
    >
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Minimal Centered Header */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7A1C3B]" />
            <span className="font-body text-[11px] font-bold tracking-[0.22em] text-[#7A1C3B] uppercase">
              Direct Contact
            </span>
          </div>
          <h2 className="font-heading font-normal text-2xl sm:text-3xl text-[#1C1917] tracking-tight">
            Connect With Givento Studio
          </h2>
        </div>

        {/* Clean Interactive Icon Links */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          {CONTACT_LINKS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noopener noreferrer' : undefined}
              aria-label={`${item.label}: ${item.handle}`}
              className="group min-w-[140px] sm:min-w-[165px] px-4 py-3 rounded-2xl bg-[#FAF7F2] border border-[#EFE8E1] hover:border-[#7A1C3B]/35 hover:bg-white hover:shadow-xs active:scale-95 transition-all flex items-center gap-3 cursor-pointer"
            >
              <span
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${item.iconBg}`}
              >
                {item.renderIcon()}
              </span>
              <span className="min-w-0 text-left">
                <span className="block font-body text-[10px] font-bold uppercase tracking-wider text-[#8C827A]">
                  {item.label}
                </span>
                <span className="block font-body text-xs font-semibold text-[#1C1917] truncate">
                  {item.handle}
                </span>
              </span>
            </a>
          ))}
        </div>

        {/* Minimal Studio Address Line */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-body text-[#78716C] text-center">
          <MapPin className="w-3.5 h-3.5 text-[#7A1C3B] shrink-0" />
          <span>East Coast Road, Adirampattinam, Tamil Nadu · Open 9 AM – 8 PM IST</span>
        </div>
      </div>
    </section>
  );
}
