'use client';

import React from 'react';
import { Globe, Mail, Phone } from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from './Icons';

const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919344013255').replace(/[^0-9]/g, '');

const CONTACT_LINKS = [
  {
    id: 'whatsapp',
    label: 'WhatsApp (+91 93440 13255)',
    href: `https://wa.me/${WHATSAPP_NUMBER}`,
    external: true,
    styles:
      'bg-emerald-50 text-emerald-600 border-emerald-200/80 hover:bg-[#25D366] hover:text-white hover:border-[#25D366]',
    renderIcon: () => <WhatsAppIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
  {
    id: 'instagram',
    label: 'Instagram (@givento.in)',
    href: 'https://www.instagram.com/givento.in/',
    external: true,
    styles:
      'bg-[#F6E9EE] text-[#7A1C3B] border-[#FADDE3] hover:bg-[#7A1C3B] hover:text-white hover:border-[#7A1C3B]',
    renderIcon: () => <InstagramIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
  {
    id: 'website',
    label: 'Website (givento.in)',
    href: 'https://givento.in',
    external: true,
    styles:
      'bg-[#FAF2E6] text-[#8E6728] border-[#E8D5B5] hover:bg-[#8E6728] hover:text-white hover:border-[#8E6728]',
    renderIcon: () => <Globe className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
  {
    id: 'phone',
    label: 'Phone (+91 93440 13255)',
    href: 'tel:+919344013255',
    external: false,
    styles:
      'bg-[#FAF7F2] text-[#7A1C3B] border-[#EFE8E1] hover:bg-[#7A1C3B] hover:text-white hover:border-[#7A1C3B]',
    renderIcon: () => <Phone className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
  {
    id: 'email',
    label: 'Email (hello@givento.in)',
    href: 'mailto:hello@givento.in',
    external: false,
    styles:
      'bg-[#FAF7F2] text-[#1C1917] border-[#EFE8E1] hover:bg-[#1C1917] hover:text-white hover:border-[#1C1917]',
    renderIcon: () => <Mail className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
];

export default function HomeContactSection() {
  return (
    <section
      id="contact-strip"
      aria-label="Contact Givento.in"
      className="py-10 sm:py-14 bg-white border-b border-[#EFE8E1]"
    >
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-6 text-center">
        {/* Clean Heading */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7A1C3B]" />
            <span className="font-body text-[11px] font-bold tracking-[0.22em] text-[#7A1C3B] uppercase">
              Direct Contact
            </span>
          </div>
          <h2 className="font-heading font-normal text-2xl sm:text-3xl text-[#1C1917] tracking-tight">
            Connect With Givento.in
          </h2>
        </div>

        {/* Clean Icons-Only Link Row */}
        <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5">
          {CONTACT_LINKS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noopener noreferrer' : undefined}
              aria-label={item.label}
              title={item.label}
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border shadow-xs flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-90 cursor-pointer ${item.styles}`}
            >
              {item.renderIcon()}
              <span className="sr-only">{item.label}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
