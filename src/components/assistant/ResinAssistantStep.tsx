'use client';

import React, { useMemo } from 'react';
import { Check, AlertTriangle, Sparkles, Info } from 'lucide-react';
import { AssistantConfig, ResinKeychainType, ResinMainProduct } from '../../types/assistant';
import {
  ResinSelectionState,
  calculateResinPhotoUnitPrice,
  calculateTierPrice,
} from '../../lib/assistantPricing';
import AssistantPhotoUpload from './AssistantPhotoUpload';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const CUSTOM_PHOTO_SIZES = [5, 10, 15, 20, 25, 30];

interface ResinAssistantStepProps {
  config: AssistantConfig;
  state: ResinSelectionState;
  onChange: (next: ResinSelectionState) => void;
}

export default function ResinAssistantStep({
  config,
  state,
  onChange,
}: ResinAssistantStepProps) {
  const r = config.resin;

  const isKeychain = state.mainProduct === 'Resin Keychain';
  const isFrame = state.mainProduct === 'Resin Frame';
  const isClock = state.mainProduct === 'Resin Clock';
  const isBookmark = state.mainProduct === 'Resin Bookmark';
  const isMagnet = state.mainProduct === 'Resin Fridge Magnet';

  const selectMainProduct = (prod: ResinMainProduct) => {
    onChange({
      ...state,
      mainProduct: prod,
      keychainType: prod === 'Resin Keychain' ? state.keychainType : null,
      frameSizeId: prod === 'Resin Frame' ? state.frameSizeId : null,
      seaTheme: prod === 'Resin Frame' ? state.seaTheme : false,
      clockDesignId: prod === 'Resin Clock' ? state.clockDesignId : null,
    });
  };

  const selectKeychainType = (kType: ResinKeychainType) => {
    onChange({
      ...state,
      keychainType: kType,
      wantsPhoto: kType === 'Resin Photo Keychain' ? true : false,
      wantsSpotifyCode: kType === 'Spotify Keychain' ? true : false,
      textOptionId: 'none',
      wantsCustomName: false,
    });
  };

  const toggleColor = (col: string) => {
    const exists = state.colors.includes(col);
    if (exists) {
      onChange({ ...state, colors: state.colors.filter((c) => c !== col) });
    } else if (state.colors.length < 3) {
      onChange({ ...state, colors: [...state.colors, col] });
    } else {
      onChange({ ...state, colors: [...state.colors.slice(1), col] });
    }
  };

  const toggleGlitter = (col: string) => {
    const exists = state.glitterColors.includes(col);
    if (exists) {
      onChange({ ...state, glitterColors: state.glitterColors.filter((c) => c !== col) });
    } else if (state.glitterColors.length < 3) {
      onChange({ ...state, glitterColors: [...state.glitterColors, col] });
    } else {
      onChange({ ...state, glitterColors: [...state.glitterColors.slice(1), col] });
    }
  };

  const toggleDecoration = (id: string) => {
    const exists = state.decorationIds.includes(id);
    onChange({
      ...state,
      decorationIds: exists
        ? state.decorationIds.filter((x) => x !== id)
        : [...state.decorationIds, id],
    });
  };

  const togglePackaging = (id: string) => {
    const exists = state.packagingIds.includes(id);
    onChange({
      ...state,
      packagingIds: exists
        ? state.packagingIds.filter((x) => x !== id)
        : [...state.packagingIds, id],
    });
  };

  const applicableDecorations = useMemo(() => {
    return r.decorations.filter((d) => {
      if (!d.isActive) return false;
      if (d.appliesTo === 'all') return true;
      if (d.appliesTo === 'keychain') return isKeychain || isMagnet;
      if (d.appliesTo === 'frame') return isFrame || isClock;
      return true;
    });
  }, [r.decorations, isKeychain, isMagnet, isFrame, isClock]);

  const showDetailedCustomization = Boolean(
    (isKeychain && state.keychainType) ||
      (isFrame && state.frameSizeId) ||
      isClock ||
      isBookmark ||
      isMagnet
  );

  const showColorSection =
    showDetailedCustomization &&
    !(isKeychain && (state.keychainType === 'Diamond-Cut Heart Keychain' || state.keychainType === 'Spotify Keychain'));

  const showStandardPhotoSection =
    showDetailedCustomization &&
    !(isKeychain && (state.keychainType === 'Resin Letter Keychain' || state.keychainType === 'Spotify Keychain' || state.keychainType === 'Diamond-Cut Heart Keychain'));

  const showCustomNameSection =
    showDetailedCustomization &&
    ((isKeychain && state.keychainType === 'Resin Letter Keychain') || isFrame || isClock);

  const showStandardTextSection =
    showDetailedCustomization &&
    !(isKeychain && (state.keychainType === 'Resin Letter Keychain' || state.keychainType === 'Diamond-Cut Heart Keychain' || state.keychainType === 'Spotify Keychain'));

  const showDecorationsSection =
    showDetailedCustomization &&
    !(isKeychain && (state.keychainType === 'Diamond-Cut Heart Keychain' || state.keychainType === 'Spotify Keychain'));

  const activeFrameSize = r.frameSizes.find((s) => s.id === state.frameSizeId);

  return (
    <div className="space-y-5 bg-[#141110] text-[#FAF7F2] rounded-3xl p-4 sm:p-6 border border-[#C5A059]/35 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C5A059]/25">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#F7D983]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F7D983]">
            Givento.in Resin Art Atelier
          </span>
        </div>
        <span className="text-[11px] text-[#D6D3D1]">
          Black &amp; Metallic Gold Custom Consultant
        </span>
      </div>

      {/* Step 1: ONLY 5 main resin products first */}
      <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#F7D983]">
            Step 1 · Main Resin Product
          </span>
          <h3 className="font-heading text-lg sm:text-xl text-white">
            {config.questions.resinMainPrompt}
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {r.mainProducts
            .filter((m) => m.isActive)
            .map((mp) => {
              const active = state.mainProduct === mp.id;
              return (
                <button
                  key={mp.id}
                  type="button"
                  onClick={() => selectMainProduct(mp.id)}
                  className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                      : 'bg-[#141110] text-[#FAF7F2] border-[#C5A059]/25 hover:border-[#C5A059]'
                  }`}
                >
                  <span>{mp.label}</span>
                  {active && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
        </div>
      </div>

      {/* Conditional Step 2A: Resin Keychain Subtypes */}
      {isKeychain && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#F7D983]">
                Step 2 · Keychain Type (Keychain base: ₹{r.keychainBasePrice})
              </span>
              <h3 className="font-heading text-lg text-white">
                {config.questions.resinKeychainPrompt}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {r.keychainTypes
              .filter((k) => k.isActive)
              .map((kt) => {
                const active = state.keychainType === kt.id;
                return (
                  <button
                    key={kt.id}
                    type="button"
                    onClick={() => selectKeychainType(kt.id)}
                    className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center justify-between ${
                      active
                        ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                        : 'bg-[#141110] text-[#FAF7F2] border-[#C5A059]/25 hover:border-[#C5A059]'
                    }`}
                  >
                    <span>{kt.label}</span>
                    {active && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Letter Keychain Conditional Questions */}
      {isKeychain && state.keychainType === 'Resin Letter Keychain' && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-4">
          <h4 className="font-heading text-base text-[#F7D983]">
            Letter Selection (Keychain base ₹{r.keychainBasePrice})
          </h4>
          <div>
            <label className="block text-xs font-semibold text-[#FAF7F2] mb-2">
              Would you like one letter or two letters?
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...state, letterCount: 1 })}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  state.letterCount === 1
                    ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                    : 'bg-[#141110] text-[#FAF7F2] border-[#C5A059]/30'
                }`}
              >
                One Transparent Letter (₹{r.letterPrices.oneLetter})
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...state, letterCount: 2 })}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  state.letterCount === 2
                    ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                    : 'bg-[#141110] text-[#FAF7F2] border-[#C5A059]/30'
                }`}
              >
                Two Transparent Letters (₹{r.letterPrices.twoLetters})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#D6D3D1] mb-1">
                First Letter (A–Z):
              </label>
              <select
                value={state.letterOne}
                onChange={(e) => onChange({ ...state, letterOne: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#141110] border border-[#C5A059]/40 text-sm text-white"
              >
                {ALPHABET.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            {state.letterCount === 2 && (
              <div>
                <label className="block text-xs font-semibold text-[#D6D3D1] mb-1">
                  Second Letter (A–Z):
                </label>
                <select
                  value={state.letterTwo}
                  onChange={(e) => onChange({ ...state, letterTwo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#141110] border border-[#C5A059]/40 text-sm text-white"
                >
                  {ALPHABET.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Photo Keychain Shape */}
      {isKeychain && state.keychainType === 'Resin Photo Keychain' && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-2.5">
          <label className="block text-xs font-semibold text-[#F7D983]">
            Select Keychain Shape (Keychain base: ₹{r.keychainBasePrice})
          </label>
          <div className="flex flex-wrap gap-2">
            {(['Circle', 'Heart'] as const).map((shape) => (
              <button
                key={shape}
                type="button"
                onClick={() => onChange({ ...state, photoKeychainShape: shape })}
                className={`px-4 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  state.photoKeychainShape === shape
                    ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                    : 'bg-[#141110] text-[#FAF7F2] border-[#C5A059]/30'
                }`}
              >
                {shape}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Diamond-Cut Heart Keychain Conditional Questions */}
      {isKeychain && state.keychainType === 'Diamond-Cut Heart Keychain' && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-heading text-base text-[#F7D983]">Diamond-Cut Heart Keychain</h4>
            <span className="text-xs font-mono text-[#D6D3D1]">
              Base ₹{r.keychainBasePrice} + Transparent Resin ₹{r.diamondHeartBasePrice}
            </span>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#141110] border border-[#C5A059]/25 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={state.wantsPhoto}
                onChange={(e) => onChange({ ...state, wantsPhoto: e.target.checked })}
                className="rounded text-[#C5A059]"
              />
              <span className="text-xs font-semibold text-white">Would you like to add a photo card?</span>
            </div>
            <span className="font-mono text-xs font-bold text-[#F7D983]">
              +₹{r.diamondHeartPhotoCardPrice}
            </span>
          </label>

          {state.wantsPhoto && (
            <AssistantPhotoUpload
              label="Upload Photo for Heart Keychain"
              urls={state.uploadedPhotos}
              maxFiles={2}
              darkTheme
              onChange={(urls) => onChange({ ...state, uploadedPhotos: urls })}
            />
          )}

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#141110] border border-[#C5A059]/25 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={state.textOptionId !== 'none'}
                onChange={(e) =>
                  onChange({
                    ...state,
                    textOptionId: e.target.checked ? 'single_line' : 'none',
                    customText: e.target.checked ? state.customText : '',
                  })
                }
                className="rounded text-[#C5A059]"
              />
              <span className="text-xs font-semibold text-white">Would you like to add text?</span>
            </div>
            <span className="font-mono text-xs font-bold text-[#F7D983]">
              +₹{r.diamondHeartTextPrice}
            </span>
          </label>

          {state.textOptionId !== 'none' && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#D6D3D1]">
                What exact text should be included?
              </label>
              <textarea
                rows={2}
                value={state.customText}
                onChange={(e) => onChange({ ...state, customText: e.target.value })}
                placeholder="Exact message (preserved without auto-changes)..."
                className="w-full p-2.5 rounded-xl bg-[#141110] border border-[#C5A059]/40 text-xs text-white"
              />
            </div>
          )}
        </div>
      )}

      {/* Spotify Keychain Conditional Questions */}
      {isKeychain && state.keychainType === 'Spotify Keychain' && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-heading text-base text-[#F7D983]">Spotify Keychain</h4>
            <span className="text-xs font-mono text-[#D6D3D1]">Keychain base: ₹{r.keychainBasePrice}</span>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#141110] border border-[#C5A059]/25 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={state.wantsSpotifyCode}
                onChange={(e) => onChange({ ...state, wantsSpotifyCode: e.target.checked })}
                className="rounded text-[#C5A059]"
              />
              <span className="text-xs font-semibold text-white">Would you like to add a Spotify code?</span>
            </div>
            <span className="font-mono text-xs font-bold text-[#F7D983]">+₹{r.spotifyCodePrice}</span>
          </label>

          {state.wantsSpotifyCode && (
            <div className="space-y-3 p-3 rounded-xl bg-[#141110] border border-[#C5A059]/25">
              <div>
                <label className="block text-xs font-semibold text-[#F7D983] mb-1">
                  Provide Your Spotify Code (paste code/URI or upload Spotify code image below):
                </label>
                <p className="text-[11px] text-[#A8A29E] mb-1.5">
                  Please provide the actual Spotify code rather than only a song name. We do not invent or generate codes.
                </p>
                <input
                  type="text"
                  value={state.spotifyCodeInput}
                  onChange={(e) => onChange({ ...state, spotifyCodeInput: e.target.value })}
                  placeholder="Paste exact Spotify code URI / link..."
                  className="w-full px-3 py-2 rounded-xl bg-[#1C1917] border border-[#C5A059]/40 text-xs text-white"
                />
              </div>
              <AssistantPhotoUpload
                label="Or Upload Spotify Code Screenshot"
                urls={state.spotifyCodeUpload ? [state.spotifyCodeUpload] : []}
                maxFiles={1}
                darkTheme
                onChange={(urls) => onChange({ ...state, spotifyCodeUpload: urls[0] || '' })}
              />
            </div>
          )}

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#141110] border border-[#C5A059]/25 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={state.textOptionId !== 'none'}
                onChange={(e) =>
                  onChange({
                    ...state,
                    textOptionId: e.target.checked ? 'single_line' : 'none',
                    customText: e.target.checked ? state.customText : '',
                  })
                }
                className="rounded text-[#C5A059]"
              />
              <span className="text-xs font-semibold text-white">Would you like to add custom text?</span>
            </div>
            <span className="font-mono text-xs font-bold text-[#F7D983]">+₹{r.spotifyTextPrice}</span>
          </label>

          {state.textOptionId !== 'none' && (
            <div>
              <label className="block text-xs font-semibold text-[#D6D3D1] mb-1">
                What exact text should be printed?
              </label>
              <textarea
                rows={2}
                value={state.customText}
                onChange={(e) => onChange({ ...state, customText: e.target.value })}
                placeholder="Exact text preserved without rewriting..."
                className="w-full p-2.5 rounded-xl bg-[#141110] border border-[#C5A059]/40 text-xs text-white"
              />
            </div>
          )}
        </div>
      )}

      {/* Resin Fridge Magnet */}
      {isMagnet && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-heading text-base text-[#F7D983]">Resin Fridge Magnet Shape</h4>
            <span className="font-mono text-xs text-[#F7D983]">
              Magnet charge: ₹{r.fridgeMagnetExtraPrice}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {['Circle', 'Heart', 'Hexagon', 'Square'].map((shape) => (
              <button
                key={shape}
                type="button"
                onClick={() => onChange({ ...state, magnetShape: shape })}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  state.magnetShape === shape
                    ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                    : 'bg-[#141110] text-white border-[#C5A059]/30'
                }`}
              >
                {shape}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Resin Frame: Size selection FIRST */}
      {isFrame && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#F7D983]">
              Step 2 · Resin Frame Size (Select Size First)
            </span>
            <h3 className="font-heading text-lg text-white">Resin Frame</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {r.frameSizes
              .filter((s) => s.isActive)
              .map((sz) => {
                const active = state.frameSizeId === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => onChange({ ...state, frameSizeId: sz.id })}
                    className={`p-3 rounded-xl border text-center cursor-pointer transition ${
                      active
                        ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                        : 'bg-[#141110] text-white border-[#C5A059]/25 hover:border-[#C5A059]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{sz.label}</div>
                    <div className="font-mono font-bold text-xs mt-0.5">
                      ₹{sz.basePrice.toLocaleString('en-IN')}
                    </div>
                  </button>
                );
              })}
          </div>

          {activeFrameSize && (
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#141110] border border-[#C5A059]/25 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={state.seaTheme}
                  onChange={(e) => onChange({ ...state, seaTheme: e.target.checked })}
                  className="rounded text-[#C5A059]"
                />
                <div>
                  <span className="text-xs font-semibold text-white">
                    Would you like to add Sea Theme ({activeFrameSize.label})?
                  </span>
                  <div className="text-[11px] text-[#A8A29E]">Optional ocean waves &amp; beach texture</div>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-[#F7D983]">
                {activeFrameSize.seaThemeRequiresConfirmation || activeFrameSize.seaThemePrice == null
                  ? 'To be confirmed'
                  : `+₹${activeFrameSize.seaThemePrice}`}
              </span>
            </label>
          )}
        </div>
      )}

      {/* Resin Clock */}
      {isClock && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#F7D983]">
                Step 2 · Resin Clock Frame Design
              </span>
              <h3 className="font-heading text-lg text-white">Clock Base Price: ₹{r.clockBasePrice}</h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {r.clockDesigns
              .filter((d) => d.isActive)
              .map((design) => {
                const active = state.clockDesignId === design.id;
                return (
                  <button
                    key={design.id}
                    type="button"
                    onClick={() => onChange({ ...state, clockDesignId: design.id })}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      active
                        ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                        : 'bg-[#141110] text-white border-[#C5A059]/25 hover:border-[#C5A059]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{design.name}</div>
                    <div className="text-[11px] font-mono mt-1">
                      {design.requiresConfirmation
                        ? 'Design charge confirmed by Givento.in'
                        : design.extraPrice > 0
                          ? `+₹${design.extraPrice}`
                          : 'Included with ₹200 clock base'}
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Resin Bookmark Mandatory Black Printing Notice + Spotify */}
      {isBookmark && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-heading text-base text-[#F7D983]">Plain Resin Bookmark</h4>
            <span className="font-mono text-xs font-bold text-[#F7D983]">Base: ₹{r.bookmarkBasePrice}</span>
          </div>

          <div className="p-3 rounded-xl bg-amber-950/60 border border-[#F7D983]/50 text-[#F7D983] text-xs flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Printing Notice:</strong> {r.bookmarkPrintingNotice}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#141110] border border-[#C5A059]/25 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={state.wantsSpotifyCode}
                onChange={(e) => onChange({ ...state, wantsSpotifyCode: e.target.checked })}
                className="rounded text-[#C5A059]"
              />
              <span className="text-xs font-semibold text-white">Add Spotify Code</span>
            </div>
            <span className="font-mono text-xs font-bold text-[#F7D983]">+₹{r.spotifyCodePrice}</span>
          </label>

          {state.wantsSpotifyCode && (
            <div className="space-y-2 p-3 rounded-xl bg-[#141110] border border-[#C5A059]/25">
              <input
                type="text"
                value={state.spotifyCodeInput}
                onChange={(e) => onChange({ ...state, spotifyCodeInput: e.target.value })}
                placeholder="Paste exact Spotify code URI..."
                className="w-full px-3 py-2 rounded-xl bg-[#1C1917] border border-[#C5A059]/40 text-xs text-white"
              />
              <AssistantPhotoUpload
                label="Or Upload Spotify Code Screenshot"
                urls={state.spotifyCodeUpload ? [state.spotifyCodeUpload] : []}
                maxFiles={1}
                darkTheme
                onChange={(urls) => onChange({ ...state, spotifyCodeUpload: urls[0] || '' })}
              />
            </div>
          )}
        </div>
      )}

      {/* Common Colour & Glitter Customization */}
      {showColorSection && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-heading text-base text-[#F7D983]">
                Colour Customization (Optional · Up to 3 colours)
              </h4>
              <span className="text-[11px] font-mono text-[#D6D3D1]">
                1: ₹{r.colorPricing.single} · 2: ₹{r.colorPricing.double} · 3: ₹{r.colorPricing.triple}
                {state.colors.length > 0 && ` → ₹${calculateTierPrice(state.colors.length, r.colorPricing)}`}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {r.colors.map((col) => {
                const active = state.colors.includes(col);
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => toggleColor(col)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                      active
                        ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                        : 'bg-[#141110] text-white border-[#C5A059]/25 hover:border-[#C5A059]'
                    }`}
                  >
                    {col}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[#C5A059]/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-heading text-base text-[#F7D983]">
                Glitter Customization (Optional · Up to 3 colours)
              </h4>
              <span className="text-[11px] font-mono text-[#D6D3D1]">
                1: ₹{r.glitterPricing.single} · 2: ₹{r.glitterPricing.double} · 3: ₹{r.glitterPricing.triple}
                {state.glitterColors.length > 0 && ` → ₹${calculateTierPrice(state.glitterColors.length, r.glitterPricing)}`}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {r.glitterColors.map((col) => {
                const active = state.glitterColors.includes(col);
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => toggleGlitter(col)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                      active
                        ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                        : 'bg-[#141110] text-white border-[#C5A059]/25 hover:border-[#C5A059]'
                    }`}
                  >
                    {col}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Photo Customization */}
      {showStandardPhotoSection && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-heading text-base text-[#F7D983]">Photo Customization (Optional)</h4>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...state, wantsPhoto: true })}
                className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                  state.wantsPhoto
                    ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                    : 'bg-[#141110] text-white border-[#C5A059]/30'
                }`}
              >
                Add Photo
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...state, wantsPhoto: false, uploadedPhotos: [], photoQuantity: 1 })
                }
                className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                  !state.wantsPhoto
                    ? 'bg-[#292524] text-white border-white/30'
                    : 'bg-[#141110] text-[#A8A29E] border-[#C5A059]/20'
                }`}
              >
                No Photo
              </button>
            </div>
          </div>

          {state.wantsPhoto && (
            <div className="space-y-3 pt-2 border-t border-[#C5A059]/20">
              <div>
                <label className="block text-xs font-semibold text-[#D6D3D1] mb-1.5">
                  Photo Size (₹{r.additionalPhoto5cmPrice} per additional 5 cm beyond 15 cm):
                </label>
                <div className="flex flex-wrap gap-2">
                  {CUSTOM_PHOTO_SIZES.map((cm) => {
                    const price = calculateResinPhotoUnitPrice(r, cm);
                    return (
                      <button
                        key={cm}
                        type="button"
                        onClick={() => onChange({ ...state, photoSizeCm: cm })}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          state.photoSizeCm === cm
                            ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                            : 'bg-[#141110] text-white border-[#C5A059]/30'
                        }`}
                      >
                        {cm} cm (₹{price})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#D6D3D1]">Photo Quantity:</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={state.photoQuantity}
                  onChange={(e) =>
                    onChange({
                      ...state,
                      photoQuantity: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                    })
                  }
                  className="w-20 px-2.5 py-1.5 rounded-xl bg-[#141110] border border-[#C5A059]/40 text-xs font-mono text-white"
                />
              </div>

              <AssistantPhotoUpload
                label="Upload Photo(s)"
                urls={state.uploadedPhotos}
                maxFiles={6}
                darkTheme
                onChange={(urls) => onChange({ ...state, uploadedPhotos: urls })}
              />
            </div>
          )}
        </div>
      )}

      {/* Custom Name & Text Customization */}
      {(showCustomNameSection || showStandardTextSection) && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-4">
          {showCustomNameSection && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold text-[#F7D983]">
                  Would you like to add a custom name? (+₹{r.customNamePrice})
                </span>
                <div className="flex gap-2">
                  {[true, false].map((val) => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...state,
                          wantsCustomName: val,
                          customNameText: val ? state.customNameText : '',
                        })
                      }
                      className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                        state.wantsCustomName === val
                          ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                          : 'bg-[#141110] text-white border-[#C5A059]/30'
                      }`}
                    >
                      {val ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>
              {state.wantsCustomName && (
                <input
                  type="text"
                  value={state.customNameText}
                  onChange={(e) => onChange({ ...state, customNameText: e.target.value })}
                  placeholder="Enter exact custom name (exact spelling preserved)..."
                  className="w-full px-3 py-2 rounded-xl bg-[#141110] border border-[#C5A059]/40 text-xs text-white"
                />
              )}
            </div>
          )}

          {showStandardTextSection && (
            <div className="space-y-2.5 pt-2 border-t border-[#C5A059]/20">
              <h4 className="font-heading text-base text-[#F7D983]">Text Customization (Optional)</h4>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onChange({ ...state, textOptionId: 'none', customText: '' })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    state.textOptionId === 'none'
                      ? 'bg-[#292524] text-white border-white/30'
                      : 'bg-[#141110] text-[#A8A29E] border-[#C5A059]/20'
                  }`}
                >
                  No Text
                </button>
                {r.textOptions
                  .filter((t) => t.isActive)
                  .map((tOpt) => (
                    <button
                      key={tOpt.id}
                      type="button"
                      onClick={() => onChange({ ...state, textOptionId: tOpt.id })}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                        state.textOptionId === tOpt.id
                          ? 'bg-[#C5A059] text-[#141110] border-[#F7D983]'
                          : 'bg-[#141110] text-white border-[#C5A059]/30'
                      }`}
                    >
                      {tOpt.label} (
                      {tOpt.maxPrice ? `₹${tOpt.price}–₹${tOpt.maxPrice}` : `₹${tOpt.price}`})
                    </button>
                  ))}
              </div>
              {state.textOptionId !== 'none' && (
                <div>
                  <textarea
                    rows={3}
                    value={state.customText}
                    onChange={(e) => onChange({ ...state, customText: e.target.value })}
                    placeholder="Type your exact text (spelling and line breaks preserved without auto-correction)..."
                    className="w-full p-2.5 rounded-xl bg-[#141110] border border-[#C5A059]/40 text-xs text-white"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Decorative Additions (Zero duplicate charges) */}
      {showDecorationsSection && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-3">
          <div>
            <h4 className="font-heading text-base text-[#F7D983]">
              Custom Textures &amp; Decorative Options (Optional)
            </h4>
            <p className="text-[11px] text-[#A8A29E]">
              If Golden Flakes, Silver Flakes, or Glitter are already included in your colour/glitter picks above, they will not be charged twice.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {applicableDecorations.map((dec) => {
              const checked = state.decorationIds.includes(dec.id);
              const coveredByColor =
                (dec.dedupeColorOrGlitterKey === 'Golden Flakes' && state.colors.includes('Golden Flakes')) ||
                (dec.dedupeColorOrGlitterKey === 'Silver Flakes' && state.colors.includes('Silver Flakes')) ||
                (dec.dedupeColorOrGlitterKey === '__glitter__' && state.glitterColors.length > 0);
              return (
                <label
                  key={dec.id}
                  className={`flex items-center justify-between gap-2 p-3 rounded-xl border cursor-pointer ${
                    checked
                      ? 'bg-[#292524] border-[#F7D983]'
                      : 'bg-[#141110] border-[#C5A059]/20 hover:border-[#C5A059]/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDecoration(dec.id)}
                      className="rounded text-[#C5A059]"
                    />
                    <span className="text-xs font-medium text-white">{dec.name}</span>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#F7D983] shrink-0">
                    {coveredByColor
                      ? 'Included'
                      : dec.maxPrice
                        ? `₹${dec.price}–₹${dec.maxPrice}`
                        : `₹${dec.price}`}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Packaging & Shipping */}
      {showDetailedCustomization && (
        <div className="bg-[#1C1917] border border-[#C5A059]/30 rounded-2xl p-4 space-y-4">
          <div className="space-y-2">
            <h4 className="font-heading text-base text-[#F7D983]">Optional Packaging</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {r.packagingOptions
                .filter((p) => p.isActive)
                .map((pkg) => {
                  const checked = state.packagingIds.includes(pkg.id);
                  return (
                    <label
                      key={pkg.id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                        checked ? 'bg-[#292524] border-[#F7D983]' : 'bg-[#141110] border-[#C5A059]/25'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePackaging(pkg.id)}
                          className="rounded text-[#C5A059]"
                        />
                        <span className="text-xs font-medium text-white">{pkg.name}</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#F7D983]">+₹{pkg.price}</span>
                    </label>
                  );
                })}
            </div>
          </div>

          <div className="pt-3 border-t border-[#C5A059]/20 space-y-2">
            <h4 className="font-heading text-base text-[#F7D983]">Delivery Region (Shipping)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...state, shippingZone: 'tamil_nadu' })}
                className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                  state.shippingZone === 'tamil_nadu'
                    ? 'bg-[#C5A059] text-[#141110] border-[#F7D983] font-bold'
                    : 'bg-[#141110] text-white border-[#C5A059]/25'
                }`}
              >
                <div>Within Tamil Nadu</div>
                <div className="font-mono text-[11px] mt-0.5">
                  {isFrame
                    ? r.shipping.resinFrameTamilNadu === 0
                      ? 'FREE (₹0)'
                      : `₹${r.shipping.resinFrameTamilNadu}`
                    : `₹${r.shipping.otherResinProducts}`}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChange({ ...state, shippingZone: 'other_india' })}
                className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                  state.shippingZone === 'other_india'
                    ? 'bg-[#C5A059] text-[#141110] border-[#F7D983] font-bold'
                    : 'bg-[#141110] text-white border-[#C5A059]/25'
                }`}
              >
                <div>Outside Tamil Nadu</div>
                <div className="font-mono text-[11px] mt-0.5">₹{r.shipping.outsideTamilNadu}</div>
              </button>

              <button
                type="button"
                onClick={() => onChange({ ...state, shippingZone: 'pickup' })}
                className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                  state.shippingZone === 'pickup'
                    ? 'bg-[#C5A059] text-[#141110] border-[#F7D983] font-bold'
                    : 'bg-[#141110] text-white border-[#C5A059]/25'
                }`}
              >
                <div>Studio Pickup</div>
                <div className="font-mono text-[11px] mt-0.5">FREE (₹0)</div>
              </button>
            </div>
            {state.shippingZone === 'other_india' && (
              <p className="text-[11px] text-[#D6D3D1] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#F7D983]" />
                Free shipping applies only to Resin Frames within Tamil Nadu; standard courier rates apply outside Tamil Nadu.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
