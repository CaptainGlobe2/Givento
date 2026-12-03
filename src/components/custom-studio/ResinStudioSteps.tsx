'use client';

import React from 'react';
import { Minus, Plus } from 'lucide-react';
import {
  CustomStudioAdminConfig,
  CustomStudioSelection,
  getResinColourTierCharge,
  getResinPhotoUnitPrice,
  getResinTextPrice,
  RESIN_AVAILABLE_COLOURS,
  RESIN_BOOKMARK_BASE,
  RESIN_CLOCK_BASE,
  RESIN_FRAME_PACKAGING_FEE,
  RESIN_FRAME_SIZES,
  RESIN_GIFT_PACKAGING_FEE,
  RESIN_GLITTER_COLOURS,
  RESIN_KEYCHAIN_TYPES,
  RESIN_MAIN_PRODUCTS,
  RESIN_PHOTO_BASE_SIZES,
  ResinMainProductId,
  ResinTextTypeId,
} from '../../lib/customGiftConfig';

interface ResinStudioStepsProps {
  step: number; // 2 = Main product, 3 = Specific type/size/design, 4 = Colours, Glitter, Photo, Text, Textures & Packaging
  spec: CustomStudioSelection;
  onPatch: (patch: Partial<CustomStudioSelection>) => void;
  onSelectMainProduct: (id: ResinMainProductId) => void;
  adminConfig?: CustomStudioAdminConfig;
}

export function ResinStudioSteps({
  step,
  spec,
  onPatch,
  onSelectMainProduct,
  adminConfig,
}: ResinStudioStepsProps) {
  const product = spec.resinProduct || 'resin_keychain';
  const kcType = spec.resinKeychainType || 'letter';
  const selectedColours = spec.resinColours || [];
  const selectedGlitters = spec.glitterColours || [];
  const isFrameOrClock = product === 'resin_frame' || product === 'resin_clock';

  const toggleFromUpToThree = (list: string[], val: string): string[] => {
    if (list.includes(val)) return list.filter((x) => x !== val);
    if (list.length >= 3) return [...list.slice(1), val];
    return [...list, val];
  };

  // STEP 2: Main Product Selection (ONLY the 5 main options before showing customizations)
  if (step === 2) {
    return (
      <div className="space-y-2.5">
        <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1C1917]">
          Which resin product would you like to customize?
        </div>

        <div className="space-y-1.5">
          {RESIN_MAIN_PRODUCTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectMainProduct(p.id)}
              className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
                spec.resinProduct === p.id
                  ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                  : 'border-[#EFE8E1] bg-white text-[#1C1917] hover:border-[#7A1C3B]/50'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // STEP 3: Keychain subtype / Frame size first / Clock design / Magnet shape / Bookmark notice
  if (step === 3) {
    if (product === 'resin_keychain') {
      return (
        <div className="space-y-3">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1C1917]">
            Which type of resin keychain would you like?
          </div>

          <div className="space-y-1.5">
            {RESIN_KEYCHAIN_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onPatch({ resinKeychainType: t.id })}
                className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-xs cursor-pointer ${
                  kcType === t.id
                    ? 'border-[#7A1C3B] bg-[#F6E9EE]'
                    : 'border-[#EFE8E1] bg-white hover:border-[#D5CCC3]'
                }`}
              >
                <span className="font-bold text-[#1C1917]">{t.name}</span>
                <span className="text-[10px] font-semibold text-[#7A1C3B]">{t.baseHint}</span>
              </button>
            ))}
          </div>

          {/* A. Letter Keychain immediate questions */}
          {kcType === 'letter' && (
            <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2.5 text-xs">
              <div>
                <p className="font-bold text-[#1C1917] mb-1">
                  Would you like one letter or two letters?
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onPatch({ letterCount: 1, letters: [(spec.letters?.[0] || 'A')] })
                    }
                    className={`flex-1 py-1.5 rounded-xl border font-bold cursor-pointer ${
                      (spec.letterCount || 1) === 1
                        ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                        : 'border-[#EFE8E1]'
                    }`}
                  >
                    One Letter (₹40)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onPatch({
                        letterCount: 2,
                        letters: [spec.letters?.[0] || 'A', spec.letters?.[1] || 'B'],
                      })
                    }
                    className={`flex-1 py-1.5 rounded-xl border font-bold cursor-pointer ${
                      spec.letterCount === 2
                        ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                        : 'border-[#EFE8E1]'
                    }`}
                  >
                    Two Letters (₹80)
                  </button>
                </div>
              </div>

              {[0, ...(spec.letterCount === 2 ? [1] : [])].map((slot) => (
                <div key={slot}>
                  <p className="text-[11px] font-bold text-[#1C1917] mb-1">
                    Which letter would you like{spec.letterCount === 2 ? ` (#${slot + 1})` : ''}?
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => {
                      const active = (spec.letters?.[slot] || (slot === 0 ? 'A' : 'B')) === ch;
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => {
                            const next = [...(spec.letters || ['A', 'B'])];
                            next[slot] = ch;
                            onPatch({ letters: next });
                          }}
                          className={`w-6 h-6 rounded text-[11px] font-bold cursor-pointer ${
                            active
                              ? 'bg-[#7A1C3B] text-white'
                              : 'bg-[#FAF7F2] border border-[#EFE8E1] text-[#1C1917]'
                          }`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* B. Photo Keychain shape */}
          {kcType === 'photo' && (
            <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5 text-xs">
              <p className="font-bold text-[#1C1917]">Select shape</p>
              <div className="flex gap-2">
                {(['Circle', 'Heart'] as const).map((shp) => (
                  <button
                    key={shp}
                    type="button"
                    onClick={() => onPatch({ resinShape: shp })}
                    className={`flex-1 py-1.5 rounded-xl border font-bold cursor-pointer ${
                      (spec.resinShape || 'Circle') === shp
                        ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                        : 'border-[#EFE8E1]'
                    }`}
                  >
                    {shp}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* C. Diamond-Cut Heart Keychain specifics */}
          {kcType === 'diamond_heart' && (
            <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2.5 text-xs">
              <p className="text-[11px] text-[#6A5B60]">
                Base ₹10 + Transparent Resin ₹100
              </p>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#1C1917]">Would you like to add a photo card? (+₹25)</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onPatch({ wantPhotoCard: true })}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      spec.wantPhotoCard ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => onPatch({ wantPhotoCard: false })}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      !spec.wantPhotoCard ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1C1917]">Would you like to add text? (+₹20)</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => onPatch({ wantKeychainText: true })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        spec.wantKeychainText ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => onPatch({ wantKeychainText: false, resinCustomText: '' })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        !spec.wantKeychainText ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
                {spec.wantKeychainText && (
                  <input
                    type="text"
                    value={spec.resinCustomText || ''}
                    onChange={(e) => onPatch({ resinCustomText: e.target.value })}
                    placeholder="Exact text to include"
                    className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-1.5 text-xs focus:border-[#7A1C3B] focus:outline-none"
                  />
                )}
              </div>
            </div>
          )}

          {/* D. Spotify Keychain specifics */}
          {kcType === 'spotify' && (
            <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2.5 text-xs">
              <p className="text-[11px] text-[#6A5B60]">
                Rectangular resin keychain featuring Spotify song name (our team provides the song code).
              </p>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1C1917]">Add Spotify code? (+₹15)</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => onPatch({ wantSpotifyCode: true })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        spec.wantSpotifyCode ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => onPatch({ wantSpotifyCode: false, spotifyCodeText: '' })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        !spec.wantSpotifyCode ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
                {spec.wantSpotifyCode && (
                  <input
                    type="text"
                    value={spec.spotifyCodeText || ''}
                    onChange={(e) => onPatch({ spotifyCodeText: e.target.value })}
                    placeholder="Song name / Spotify link or code"
                    className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-1.5 text-xs focus:border-[#7A1C3B] focus:outline-none"
                  />
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1C1917]">Add custom text? (+₹10)</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => onPatch({ wantKeychainText: true })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        spec.wantKeychainText ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => onPatch({ wantKeychainText: false, resinCustomText: '' })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        !spec.wantKeychainText ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
                {spec.wantKeychainText && (
                  <input
                    type="text"
                    value={spec.resinCustomText || ''}
                    onChange={(e) => onPatch({ resinCustomText: e.target.value })}
                    placeholder="Exact text to print"
                    className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-1.5 text-xs focus:border-[#7A1C3B] focus:outline-none"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (product === 'resin_frame') {
      return (
        <div className="space-y-3">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1C1917]">
            Select Resin Frame size first
          </div>

          <div className="space-y-1.5">
            {RESIN_FRAME_SIZES.map((sz) => (
              <button
                key={sz.id}
                type="button"
                onClick={() => onPatch({ resinFrameSizeId: sz.id })}
                className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer ${
                  (spec.resinFrameSizeId || '6in') === sz.id
                    ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                    : 'border-[#EFE8E1] bg-white text-[#1C1917]'
                }`}
              >
                <span>{sz.name} Resin Frame</span>
                <span>₹{sz.basePrice.toLocaleString('en-IN')}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (product === 'resin_clock') {
      return (
        <div className="space-y-3">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs space-y-0.5">
            <p className="font-bold text-[#7A1C3B]">Clock Base Price: ₹{RESIN_CLOCK_BASE} (default)</p>
            <p className="text-[11px] text-[#6A5B60]">
              First select your Resin Clock Frame size (+₹{RESIN_CLOCK_BASE} clock base included)
            </p>
          </div>

          <div className="space-y-1.5">
            {RESIN_FRAME_SIZES.map((sz) => (
              <button
                key={sz.id}
                type="button"
                onClick={() => onPatch({ resinFrameSizeId: sz.id })}
                className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer ${
                  (spec.resinFrameSizeId || '6in') === sz.id
                    ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                    : 'border-[#EFE8E1] bg-white text-[#1C1917]'
                }`}
              >
                <span>{sz.name} Resin Frame</span>
                <span className="text-right">
                  ₹{sz.basePrice.toLocaleString('en-IN')}
                  <span className="block text-[10px] font-medium text-[#6A5B60]">
                    Total w/ clock ₹{(sz.basePrice + RESIN_CLOCK_BASE).toLocaleString('en-IN')}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (product === 'resin_bookmark') {
      return (
        <div className="space-y-3">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1C1917]">
            Plain Resin Bookmark Base: ₹{RESIN_BOOKMARK_BASE}
          </div>

          <div className="rounded-xl border border-[#C5A059]/50 bg-[#FBF3E4] p-3 text-xs text-[#1C1917]">
            <strong className="text-[#7A1C3B]">Important Printing Requirement:</strong> Resin Bookmark printing is available only in <strong>BLACK</strong> colour.
          </div>

          <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1C1917]">Add Spotify code? (+₹15)</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => onPatch({ wantSpotifyCode: true })}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    spec.wantSpotifyCode ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => onPatch({ wantSpotifyCode: false, spotifyCodeText: '' })}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    !spec.wantSpotifyCode ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                  }`}
                >
                  No
                </button>
              </div>
            </div>
            {spec.wantSpotifyCode && (
              <input
                type="text"
                value={spec.spotifyCodeText || ''}
                onChange={(e) => onPatch({ spotifyCodeText: e.target.value })}
                placeholder="Song name / Spotify code"
                className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-1.5 text-xs focus:border-[#7A1C3B] focus:outline-none"
              />
            )}
          </div>
        </div>
      );
    }

    // Resin Fridge Magnet (shape Circle, Heart, Square only — no Hexagon)
    return (
      <div className="space-y-3">
        <div className="bg-white border border-[#EFE8E1] rounded-2xl px-3.5 py-2.5 text-xs space-y-0.5">
          <p className="font-bold text-[#1C1917]">Resin Fridge Magnet</p>
          <p className="text-[11px] text-[#7A1C3B] font-semibold">Additional fridge magnet charge: ₹15</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5 text-xs">
          <p className="font-bold text-[#1C1917]">Which shape would you like?</p>
          <div className="flex gap-1.5">
            {(['Circle', 'Heart', 'Square'] as const).map((shp) => (
              <button
                key={shp}
                type="button"
                onClick={() => onPatch({ resinShape: shp })}
                className={`flex-1 py-1.5 rounded-xl border font-bold cursor-pointer ${
                  (spec.resinShape || 'Circle') === shp
                    ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                    : 'border-[#EFE8E1]'
                }`}
              >
                {shp}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // STEP 4: Common Customizations (Colours, Glitter, Photo Size/Qty, Text, Textures, Sea Theme, Packaging)
  const needsCommonText =
    product === 'resin_frame' ||
    product === 'resin_clock' ||
    product === 'resin_bookmark' ||
    product === 'resin_fridge_magnet' ||
    (product === 'resin_keychain' && kcType === 'photo');

  const needsPhotoStep =
    product === 'resin_frame' ||
    product === 'resin_clock' ||
    product === 'resin_bookmark' ||
    product === 'resin_fridge_magnet' ||
    (product === 'resin_keychain' && kcType === 'photo');

  const selectedFrameSize =
    RESIN_FRAME_SIZES.find((s) => s.id === spec.resinFrameSizeId) || RESIN_FRAME_SIZES[0];

  const colourCharge = getResinColourTierCharge(selectedColours.length);
  const glitterCharge = spec.wantGlitter ? getResinColourTierCharge(selectedGlitters.length) : 0;

  return (
    <div className="space-y-3 text-xs">
      {/* Colour Customization */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5">
        <div className="flex justify-between font-bold text-[#1C1917]">
          <span>Colours (max 3 · 1:₹15 / 2:₹30 / 3:₹40)</span>
          <span className="text-[#7A1C3B]">₹{colourCharge}</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {RESIN_AVAILABLE_COLOURS.map((clr) => {
            const active = selectedColours.includes(clr);
            return (
              <button
                key={clr}
                type="button"
                onClick={() =>
                  onPatch({ resinColours: toggleFromUpToThree(selectedColours, clr) })
                }
                className={`px-2 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                  active
                    ? 'bg-[#7A1C3B] text-white'
                    : 'bg-[#FAF7F2] border border-[#EFE8E1] text-[#1C1917]'
                }`}
              >
                {clr}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Glitter Customization */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[#1C1917]">Would you like glitter? (optional)</span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onPatch({ wantGlitter: true })}
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                spec.wantGlitter ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => onPatch({ wantGlitter: false, glitterColours: [] })}
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                !spec.wantGlitter ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
              }`}
            >
              No
            </button>
          </div>
        </div>
        {spec.wantGlitter && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#6A5B60]">
              <span>Pick glitter colours (1:₹15 / 2:₹30 / 3:₹40)</span>
              <span className="font-bold text-[#7A1C3B]">₹{glitterCharge}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {RESIN_GLITTER_COLOURS.map((g) => {
                const active = selectedGlitters.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      onPatch({ glitterColours: toggleFromUpToThree(selectedGlitters, g) })
                    }
                    className={`px-2 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#7A1C3B] text-white'
                        : 'bg-[#FAF7F2] border border-[#EFE8E1] text-[#1C1917]'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Letter Keychain Custom Name */}
      {product === 'resin_keychain' && kcType === 'letter' && (
        <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#1C1917]">
              Would you like to add a custom name? (+₹25)
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => onPatch({ wantCustomName: true })}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  spec.wantCustomName ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                }`}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => onPatch({ wantCustomName: false, customNameText: '' })}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  !spec.wantCustomName ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                }`}
              >
                No
              </button>
            </div>
          </div>
          {spec.wantCustomName && (
            <input
              type="text"
              value={spec.customNameText || ''}
              onChange={(e) => onPatch({ customNameText: e.target.value })}
              placeholder="Exact spelling preserved"
              className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] px-3 py-1.5 text-xs focus:border-[#7A1C3B] focus:outline-none"
            />
          )}
        </div>
      )}

      {/* Photo Size & Quantity (Collected via WhatsApp — NO website file upload!) */}
      {needsPhotoStep && (
        <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#1C1917]">Add custom photo(s)?</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() =>
                  onPatch({ wantPhoto: true, photoSizeCm: spec.photoSizeCm || 5, photoQty: spec.photoQty || 1 })
                }
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  spec.wantPhoto ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                }`}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => onPatch({ wantPhoto: false, photoQty: 0 })}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  !spec.wantPhoto ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                }`}
              >
                No
              </button>
            </div>
          </div>
          {spec.wantPhoto && (
            <div className="space-y-1.5">
              <p className="text-[10px] text-[#6A5B60]">
                Photos will be asked on WhatsApp (no upload on website).
              </p>
              <div className="flex flex-wrap gap-1">
                {RESIN_PHOTO_BASE_SIZES.map((cm) => {
                  const unitPrice = getResinPhotoUnitPrice(
                    cm,
                    isFrameOrClock ? 'frame_common' : 'keychain_magnet'
                  );
                  return (
                    <button
                      key={cm}
                      type="button"
                      onClick={() => onPatch({ photoSizeCm: cm })}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                        (spec.photoSizeCm || 5) === cm
                          ? 'bg-[#7A1C3B] text-white'
                          : 'bg-[#FAF7F2] border border-[#EFE8E1]'
                      }`}
                    >
                      {cm} cm (₹{unitPrice})
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[11px] font-semibold text-[#1C1917]">Photo quantity</span>
                <div className="inline-flex items-center rounded-full border border-[#EFE8E1] px-1">
                  <button
                    type="button"
                    onClick={() => onPatch({ photoQty: Math.max(1, (spec.photoQty || 1) - 1) })}
                    className="w-5 h-5 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="px-2 font-bold">{spec.photoQty || 1}</span>
                  <button
                    type="button"
                    onClick={() => onPatch({ photoQty: (spec.photoQty || 1) + 1 })}
                    className="w-5 h-5 flex items-center justify-center text-[#7A1C3B] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Text Customization (Single / Multi / Paragraph) */}
      {needsCommonText && (
        <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5">
          <p className="font-bold text-[#1C1917]">
            Custom text / name
            {product === 'resin_bookmark' ? ' (BLACK printing only)' : ''}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { id: 'none', label: 'No Text (₹0)' },
                { id: 'single', label: 'Single-line (₹15)' },
                { id: 'multi', label: 'Multi-line (₹30)' },
                {
                  id: 'paragraph',
                  label: `Paragraph (₹${getResinTextPrice('paragraph', adminConfig)})`,
                },
              ] as Array<{ id: ResinTextTypeId; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onPatch({
                    resinTextType: opt.id,
                    ...(opt.id === 'none' ? { resinCustomText: '' } : {}),
                  })
                }
                className={`py-1 px-2 rounded-xl border text-[11px] font-bold cursor-pointer ${
                  (spec.resinTextType || 'none') === opt.id
                    ? 'border-[#7A1C3B] bg-[#F6E9EE] text-[#7A1C3B]'
                    : 'border-[#EFE8E1]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {spec.resinTextType && spec.resinTextType !== 'none' && (
            <textarea
              rows={2}
              value={spec.resinCustomText || ''}
              onChange={(e) => onPatch({ resinCustomText: e.target.value })}
              placeholder="Enter exact message (preserved as written)"
              className="w-full rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] p-2 text-xs focus:border-[#7A1C3B] focus:outline-none resize-none"
            />
          )}
        </div>
      )}

      {/* Optional Ocean / Sea Theme (Resin Frame & Resin Clock) */}
      {(product === 'resin_frame' || product === 'resin_clock') && (
        <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 flex items-center justify-between">
          <div>
            <p className="font-bold text-[#1C1917]">Add Ocean / Sea Theme?</p>
            <p className="text-[10px] text-[#6A5B60]">
              {selectedFrameSize.name}: +₹{selectedFrameSize.seaThemeCharge}
            </p>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onPatch({ wantSeaTheme: true })}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                spec.wantSeaTheme ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => onPatch({ wantSeaTheme: false })}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                !spec.wantSeaTheme ? 'bg-[#7A1C3B] text-white' : 'bg-[#FAF7F2] border border-[#EFE8E1]'
              }`}
            >
              No
            </button>
          </div>
        </div>
      )}

      {/* Textures & Decorative Additions */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5">
        <p className="font-bold text-[#1C1917]">Textures &amp; Decorative Additions</p>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onPatch({ wantGoldenFlakes: !spec.wantGoldenFlakes })}
            className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold text-left cursor-pointer ${
              spec.wantGoldenFlakes ? 'border-[#7A1C3B] bg-[#F6E9EE]' : 'border-[#EFE8E1]'
            }`}
          >
            Golden Flakes {selectedColours.includes('Golden Flakes') ? '(In colour)' : '(+₹20)'}
          </button>
          <button
            type="button"
            onClick={() => onPatch({ wantSilverFlakes: !spec.wantSilverFlakes })}
            className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold text-left cursor-pointer ${
              spec.wantSilverFlakes ? 'border-[#7A1C3B] bg-[#F6E9EE]' : 'border-[#EFE8E1]'
            }`}
          >
            Silver Flakes {selectedColours.includes('Silver Flakes') ? '(In colour)' : '(+₹20)'}
          </button>
          <button
            type="button"
            onClick={() => onPatch({ wantPearls: !spec.wantPearls })}
            className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold text-left cursor-pointer ${
              spec.wantPearls ? 'border-[#7A1C3B] bg-[#F6E9EE]' : 'border-[#EFE8E1]'
            }`}
          >
            Pearls (+₹{isFrameOrClock ? 50 : 20})
          </button>
          <button
            type="button"
            onClick={() => onPatch({ wantStones: !spec.wantStones })}
            className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold text-left cursor-pointer ${
              spec.wantStones ? 'border-[#7A1C3B] bg-[#F6E9EE]' : 'border-[#EFE8E1]'
            }`}
          >
            Stones {isFrameOrClock ? '(₹120–₹200)' : '(+₹30)'}
          </button>
        </div>
      </div>

      {/* Optional Packaging */}
      <div className="bg-white rounded-2xl border border-[#EFE8E1] p-3 space-y-1.5">
        <p className="font-bold text-[#1C1917]">Optional Packaging</p>
        <div className="space-y-1">
          {product === 'resin_frame' && (
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(spec.wantResinFramePackaging)}
                  onChange={(e) => onPatch({ wantResinFramePackaging: e.target.checked })}
                />
                <span>Resin Frame Packaging</span>
              </span>
              <span className="font-bold text-[#7A1C3B]">+₹{RESIN_FRAME_PACKAGING_FEE}</span>
            </label>
          )}
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(spec.wantGiftPackaging)}
                onChange={(e) => onPatch({ wantGiftPackaging: e.target.checked })}
              />
              <span>Gift Packaging</span>
            </span>
            <span className="font-bold text-[#7A1C3B]">+₹{RESIN_GIFT_PACKAGING_FEE}</span>
          </label>
        </div>
      </div>
    </div>
  );
}
