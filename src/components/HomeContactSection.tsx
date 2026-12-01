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
    renderIcon: () => <WhatsAppIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
  {
    id: 'instagram',
    label: 'Instagram (@givento.in)',
    href: 'https://www.instagram.com/givento.in/',
    external: true,
    renderIcon: () => <InstagramIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
  {
    id: 'website',
    label: 'Website (givento.in)',
    href: 'https://givento.in',
    external: true,
    renderIcon: () => <Globe className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
  {
    id: 'phone',
    label: 'Phone (+91 93440 13255)',
    href: 'tel:+919344013255',
    external: false,
    renderIcon: () => <Phone className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
  {
    id: 'email',
    label: 'Email (hello@givento.in)',
    href: 'mailto:hello@givento.in',
    external: false,
    renderIcon: () => <Mail className="w-5 h-5 sm:w-6 sm:h-6" />,
  },
];

export default function HomeContactSection() {
  return (
    <section
      id="contact-strip"
      aria-label="Contact Givento.in"
      className="py-10 sm:py-14 bg-[#7A1C3B] text-white border-t border-[#5A1230]"
    >
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-6 text-center">
        {/* Clean Heading */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F7D983]" />
            <span className="font-body text-[11px] font-bold tracking-[0.22em] text-[#F7D983] uppercase">
              Direct Contact
            </span>
          </div>
          <h2 className="font-heading font-normal text-2xl sm:text-3xl text-white tracking-tight">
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
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/12 text-white border border-white/25 hover:bg-white hover:text-[#7A1C3B] hover:border-white shadow-sm flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-90 cursor-pointer"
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
