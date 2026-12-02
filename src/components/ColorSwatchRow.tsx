'use client';

import React from 'react';
import { parseColorToken } from '../lib/colorSwatches';

interface ColorSwatchRowProps {
  colors: string[];
  selected?: string;
  onSelect?: (token: string, label: string) => void;
  size?: 'xs' | 'sm' | 'md';
  maxVisible?: number;
  showSelectedLabel?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-3 h-3',
  sm: 'w-3.5 h-3.5',
  md: 'w-6 h-6',
};

export function ColorSwatchRow({
  colors,
  selected,
  onSelect,
  size = 'sm',
  maxVisible = 6,
  showSelectedLabel = false,
  className = '',
}: ColorSwatchRowProps) {
  if (!colors || colors.length === 0) return null;

  const visible = colors.slice(0, maxVisible);
  const extraCount = colors.length - visible.length;
  const parsedSelected = selected ? parseColorToken(selected) : null;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {visible.map((raw) => {
        const swatch = parseColorToken(raw);
        const isActive =
          selected !== undefined &&
          (selected === raw || selected === swatch.label || selected === swatch.token);

        const dotClass = `${SIZE_CLASSES[size]} rounded-full inline-block shrink-0 transition-transform ${
          swatch.isLight ? 'border border-[#1C1917]/30' : 'border border-black/15'
        } ${
          isActive
            ? 'ring-2 ring-[#7A1C3B] ring-offset-1 scale-110'
            : onSelect
            ? 'hover:scale-110'
            : ''
        }`;

        if (onSelect) {
          return (
            <button
              key={raw}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSelect(raw, swatch.label);
              }}
              title={swatch.label}
              aria-label={`Colour: ${swatch.label}`}
              aria-pressed={isActive}
              className="inline-flex items-center justify-center rounded-full cursor-pointer focus:outline-none"
            >
              <span className={dotClass} style={{ backgroundColor: swatch.hex }} />
            </button>
          );
        }

        return (
          <span
            key={raw}
            title={swatch.label}
            aria-label={swatch.label}
            className={dotClass}
            style={{ backgroundColor: swatch.hex }}
          />
        );
      })}

      {extraCount > 0 && (
        <span className="text-[10px] font-body font-semibold text-[#6A5B60]">
          +{extraCount}
        </span>
      )}

      {showSelectedLabel && parsedSelected && (
        <span className="text-xs font-body font-semibold text-[#6A5B60] ml-1">
          {parsedSelected.label}
        </span>
      )}
    </div>
  );
}
