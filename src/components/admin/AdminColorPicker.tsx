'use client';

import React, { useState } from 'react';
import { Plus, RotateCcw, X } from 'lucide-react';
import {
  parseColorToken,
  SWATCH_COLOR_PRESETS,
} from '../../lib/colorSwatches';

interface AdminColorPickerProps {
  label?: string;
  value: string[];
  onChange: (next: string[]) => void;
  inheritSource?: string[];
  onResetToInherit?: () => void;
  isInherited?: boolean;
}

export default function AdminColorPicker({
  label = 'Round Colour Swatches',
  value,
  onChange,
  inheritSource,
  onResetToInherit,
  isInherited,
}: AdminColorPickerProps) {
  const [customName, setCustomName] = useState('');
  const [customHex, setCustomHex] = useState('#7A1C3B');

  const toggleColor = (name: string) => {
    const exists = value.some((c) => parseColorToken(c).label.toLowerCase() === name.toLowerCase());
    if (exists) {
      onChange(value.filter((c) => parseColorToken(c).label.toLowerCase() !== name.toLowerCase()));
    } else {
      onChange([...value, name]);
    }
  };

  const handleAddCustom = () => {
    const trimmed = customName.trim();
    const token = trimmed ? `${trimmed}|${customHex}` : customHex.toUpperCase();
    const exists = value.some((c) => c.toLowerCase() === token.toLowerCase());
    if (!exists) {
      onChange([...value, token]);
    }
    setCustomName('');
  };

  return (
    <div className="p-3 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg space-y-2.5 text-xs font-sans">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#1c1917]">{label}</span>
          {isInherited && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#fbf3e4] text-[#7a1c3b] border border-[#c5a059]/40">
              Inherited from Category
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {inheritSource && inheritSource.length > 0 && onResetToInherit && !isInherited && (
            <button
              type="button"
              onClick={onResetToInherit}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#7a1c3b] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Use Category Defaults</span>
            </button>
          )}
          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[10px] font-semibold text-[#78716c] hover:text-rose-700 cursor-pointer"
            >
              Clear ({value.length})
            </button>
          )}
        </div>
      </div>

      {/* Selected round color chips */}
      {value.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-lg border border-[#EFE8E1]">
          {value.map((token) => {
            const parsed = parseColorToken(token);
            return (
              <span
                key={token}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#faf7f2] border border-[#EFE8E1] text-[11px] font-medium text-[#1c1917]"
              >
                <span
                  className={`w-3 h-3 rounded-full inline-block shrink-0 ${
                    parsed.isLight ? 'border border-[#1c1917]/30' : 'border border-black/15'
                  }`}
                  style={{ backgroundColor: parsed.hex }}
                />
                <span>{parsed.label}</span>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x !== token))}
                  className="text-[#78716c] hover:text-rose-700 cursor-pointer"
                  aria-label={`Remove ${parsed.label}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Preset Swatches */}
      <div className="flex flex-wrap gap-1.5">
        {SWATCH_COLOR_PRESETS.map((preset) => {
          const active = value.some(
            (c) => parseColorToken(c).label.toLowerCase() === preset.name.toLowerCase()
          );
          const isLight = preset.name === 'White' || preset.name === 'Beige' || preset.name === 'Yellow' || preset.name === 'Mint' || preset.name === 'Silver' || preset.name === 'Lavender' || preset.name === 'Rose Gold' || preset.name === 'Peach';
          return (
            <button
              key={preset.name}
              type="button"
              onClick={() => toggleColor(preset.name)}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                active
                  ? 'border-[#7a1c3b] bg-[#F6E9EE] text-[#7a1c3b] font-semibold'
                  : 'border-[#EFE8E1] bg-white text-[#44403c] hover:border-[#7a1c3b]/50'
              }`}
            >
              <span
                className={`w-3 h-3 rounded-full shrink-0 ${
                  isLight ? 'border border-[#1c1917]/30' : 'border border-black/15'
                }`}
                style={{ backgroundColor: preset.hex }}
              />
              <span>{preset.name}</span>
            </button>
          );
        })}
      </div>

      {/* Add Custom Hex + Label */}
      <div className="flex items-center gap-1.5 pt-1">
        <input
          type="color"
          value={customHex}
          onChange={(e) => setCustomHex(e.target.value)}
          className="w-7 h-7 rounded cursor-pointer border border-[#EFE8E1] bg-white p-0.5 shrink-0"
          title="Pick custom colour"
        />
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="Custom colour name (e.g. Emerald)"
          className="flex-1 px-2.5 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-[#7a1c3b]"
        />
        <button
          type="button"
          onClick={handleAddCustom}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#7a1c3b] hover:bg-[#5a1230] text-white rounded-lg text-[11px] font-semibold cursor-pointer shrink-0"
        >
          <Plus className="w-3 h-3" />
          <span>Add</span>
        </button>
      </div>
    </div>
  );
}
