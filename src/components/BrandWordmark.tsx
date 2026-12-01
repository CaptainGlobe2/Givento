'use client';

import React, { useId } from 'react';

interface BrandWordmarkProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function BrandWordmark({
  variant = 'light',
  size = 'md',
  className = '',
}: BrandWordmarkProps) {
  const uid = useId().replace(/:/g, '');
  const isLight = variant === 'light';
  const isSmall = size === 'sm';
  const isLarge = size === 'lg';

  const foilClass = isLight ? 'givento-foil-light' : 'givento-foil-dark';
  const goldFoilClass = isLight ? 'givento-foil-gold-light' : 'givento-foil-gold-dark';
  const goldAccent = isLight ? '#F7D983' : '#B98A2E';
  const sealFill = isLight ? 'rgba(247, 217, 131, 0.14)' : 'rgba(122, 28, 59, 0.08)';
  const sealStroke = isLight ? 'rgba(247, 217, 131, 0.55)' : 'rgba(185, 138, 46, 0.5)';

  const gradId = `givento-crest-${uid}`;
  const lineGradId = `givento-line-${uid}`;

  return (
    <span
      className={`group relative inline-flex items-center gap-2 select-none leading-none active:scale-[0.97] transition-transform duration-200 ${className}`}
    >
      {/* Subtle Ambient Aura on dark/burgundy surfaces */}
      {isLight && (
        <span
          aria-hidden="true"
          className="absolute -inset-x-4 -inset-y-2 rounded-full pointer-events-none opacity-75 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(247, 217, 131, 0.16) 0%, rgba(247, 217, 131, 0) 72%)',
          }}
        />
      )}

      {/* Bespoke Studio Medallion Emblem */}
      <svg
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 transition-transform duration-500 group-hover:rotate-6 group-hover:scale-105 ${
          isSmall
            ? 'w-5 h-5'
            : isLarge
              ? 'w-8 h-8 sm:w-9 sm:h-9'
              : 'w-6 h-6 sm:w-7 sm:h-7'
        }`}
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={goldAccent} stopOpacity="1" />
            <stop offset="55%" stopColor={isLight ? '#FFF5D6' : '#7A1C3B'} stopOpacity="0.95" />
            <stop offset="100%" stopColor={goldAccent} stopOpacity="0.65" />
          </linearGradient>
        </defs>
        {/* Outer Scalloped Studio Seal */}
        <circle cx="18" cy="18" r="16" fill={sealFill} stroke={sealStroke} strokeWidth="1.2" />
        <circle cx="18" cy="18" r="12.5" stroke={sealStroke} strokeWidth="0.7" strokeDasharray="1.8 2.2" />
        {/* Delicate 4-Petal Floral Star */}
        <path
          d="M18 8.5C19.6 13.6 22.4 16.4 27.5 18C22.4 19.6 19.6 22.4 18 27.5C16.4 22.4 13.6 19.6 8.5 18C13.6 16.4 16.4 13.6 18 8.5Z"
          stroke={`url(#${gradId})`}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="18" r="2.2" fill={goldAccent} />
      </svg>

      {/* Architectural Editorial Typographic Lockup */}
      <span className="relative flex flex-col items-start">
        <span
          className={`relative inline-flex items-center font-brand font-semibold tracking-[0.015em] ${
            isSmall
              ? 'text-[19px]'
              : isLarge
                ? 'text-[26px] sm:text-[32px]'
                : 'text-[21px] sm:text-[26px]'
          }`}
        >
          {/* Dotless i crowned with animated North Star + clean serif flow */}
          <span className={`relative z-10 font-bold leading-none ${foilClass}`}>G</span>
          <span className="relative inline-block leading-none">
            <span className={foilClass}>{'\u0131'}</span>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 -top-[0.05em] w-[0.38em] h-[0.38em] pointer-events-none givento-star-twinkle"
            >
              <path
                d="M8 0.6L9.4 6.1L15.4 8L9.4 9.9L8 15.4L6.6 9.9L0.6 8L6.6 6.1L8 0.6Z"
                fill={goldAccent}
              />
            </svg>
          </span>
          <span className={foilClass}>ven</span>
          <span className={`italic font-semibold pr-[1.5px] ${foilClass}`}>to</span>

          {/* Refined Couture Domain Capsule Badge (.in) */}
          <span
            className={`ml-1.5 inline-flex items-center justify-center rounded-full border font-body font-bold uppercase tracking-[0.2em] transition-all duration-300 group-hover:tracking-[0.24em] ${
              isSmall
                ? 'px-1.5 py-[2px] text-[9px]'
                : isLarge
                  ? 'px-2 py-[3px] text-[10px] sm:text-[11px]'
                  : 'px-1.5 py-[2px] text-[9px] sm:text-[10px]'
            } ${
              isLight
                ? 'bg-white/10 border-[#F7D983]/45'
                : 'bg-[#7A1C3B]/[0.06] border-[#B98A2E]/45'
            }`}
          >
            <span className={goldFoilClass}>.in</span>
          </span>
        </span>

        {/* Tapered Champagne-Gold Signature Underline */}
        <svg
          viewBox="0 0 120 4"
          fill="none"
          aria-hidden="true"
          className="w-full h-[3px] mt-[2px] opacity-80 group-hover:opacity-100 transition-opacity duration-300"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={lineGradId} x1="0" y1="2" x2="120" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={goldAccent} stopOpacity="0.9" />
              <stop offset="55%" stopColor={goldAccent} stopOpacity="0.55" />
              <stop offset="100%" stopColor={goldAccent} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 2H118" stroke={`url(#${lineGradId})`} strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </span>
    </span>
  );
}
