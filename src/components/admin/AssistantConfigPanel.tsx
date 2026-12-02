'use client';

import React, { useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import {
  AssistantConfig,
  AssistantOrderSummary,
  GiftSizeKey,
} from '../../types/assistant';
import { DEFAULT_ASSISTANT_CONFIG } from '../../lib/assistantDefaults';
import { formatEstimateAmount } from '../../lib/assistantPricing';

interface AssistantConfigPanelProps {
  config: AssistantConfig;
  summaries: AssistantOrderSummary[];
  onSaveConfig: (next: AssistantConfig) => Promise<void>;
  onUpdateSummaryStatus: (
    id: string,
    status: AssistantOrderSummary['status']
  ) => Promise<void>;
  onGoToProductsTab: () => void;
}

const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919344013255'
).replace(/[^0-9]/g, '');

export default function AssistantConfigPanel({
  config,
  summaries,
  onSaveConfig,
  onUpdateSummaryStatus,
  onGoToProductsTab,
}: AssistantConfigPanelProps) {
  const [draft, setDraft] = useState<AssistantConfig>(config);
  const [section, setSection] = useState<
    'summaries' | 'general' | 'bouquet' | 'hamper' | 'resin'
  >('summaries');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  // Sync draft when prop updates from external save/refresh if not actively saving
  const [lastSyncedJson, setLastSyncedJson] = useState(() => JSON.stringify(config));
  const incomingJson = JSON.stringify(config);
  if (incomingJson !== lastSyncedJson) {
    setLastSyncedJson(incomingJson);
    setDraft(config);
  }

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice('');
    try {
      await onSaveConfig(draft);
      setSavedNotice('AI Gift Assistant configuration saved & synced live!');
      setTimeout(() => setSavedNotice(''), 3500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#C5A059]" />
            <h2 className="font-display text-2xl text-[#1C1917]">
              AI Gift Assistant Configurator &amp; Customer Summaries
            </h2>
          </div>
          <p className="text-xs text-[#78716C] mt-0.5">
            Configure every budget tier, question, category link, bouquet, hamper, and Resin Art price centrally without editing code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoToProductsTab}
            className="px-3.5 py-2 rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] hover:bg-[#EFE8E1] text-xs font-semibold text-[#1C1917] cursor-pointer"
          >
            Manage Catalogue Products &amp; Stock →
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save All Assistant Prices'}</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Sub-navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'summaries', label: `Customer Order Summaries (${summaries.length})` },
          { id: 'general', label: 'Questions, Budgets & Category Links' },
          { id: 'bouquet', label: 'Bouquet Pricing & Options' },
          { id: 'hamper', label: 'Hamper Pricing & Options' },
          { id: 'resin', label: 'Resin Art Pricing & Options' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id as typeof section)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold border cursor-pointer transition ${
              section === tab.id
                ? 'bg-[#1C1917] text-white border-[#1C1917]'
                : 'bg-white text-[#6A5B60] border-[#EFE8E1] hover:bg-[#FAF7F2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. CUSTOMER ORDER SUMMARIES */}
      {section === 'summaries' && (
        <div className="space-y-4">
          {summaries.length === 0 ? (
            <div className="bg-white border border-[#EFE8E1] rounded-2xl p-8 text-center space-y-2">
              <ClipboardList className="w-8 h-8 text-[#C5A059] mx-auto" />
              <div className="font-semibold text-sm text-[#1C1917]">
                No AI Assistant order summaries submitted yet
              </div>
              <p className="text-xs text-[#78716C]">
                When a customer completes the guided assistant flow and clicks &ldquo;Continue to WhatsApp&rdquo;, their itemized customization summary and exact printing message appear here automatically.
              </p>
            </div>
          ) : (
            summaries.map((sum) => (
              <div
                key={sum.id}
                className="bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#FAF7F2]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-xs text-[#7A1C3B]">#{sum.id}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#EFE8E1] text-xs font-semibold">
                      {sum.category}{sum.subtype ? ` · ${sum.subtype}` : ''}
                    </span>
                    <span className="text-[11px] text-[#78716C]">
                      {new Date(sum.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={sum.status}
                      onChange={(e) =>
                        onUpdateSummaryStatus(
                          sum.id,
                          e.target.value as AssistantOrderSummary['status']
                        )
                      }
                      className="px-2.5 py-1 rounded-lg border border-[#D5CCC3] text-xs font-semibold bg-white"
                    >
                      {['New', 'Reviewed', 'Confirmed', 'Closed'].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <span className="font-mono font-bold text-sm text-[#7A1C3B]">
                      {formatEstimateAmount(
                        sum.estimatedTotal,
                        sum.estimatedMaxTotal,
                        sum.hasManualConfirmationItems
                      )}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#57534E]">
                  <div><strong>Budget:</strong> {sum.budgetLabel}</div>
                  {sum.occasion && <div><strong>Occasion:</strong> {sum.occasion}</div>}
                  {sum.recipient && <div><strong>Recipient:</strong> {sum.recipient}</div>}
                  {Object.entries(sum.details).map(([k, v]) => (
                    <div key={k} className="sm:col-span-3">
                      <strong>{k}:</strong> {Array.isArray(v) ? v.join(', ') : v}
                    </div>
                  ))}
                </div>

                {sum.wishCardMessage && (
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] text-xs">
                    <strong className="text-[#7A1C3B]">Exact Wish Card Text:</strong>{' '}
                    <span className="whitespace-pre-wrap">{sum.wishCardMessage}</span>
                  </div>
                )}

                {sum.customText && (
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] text-xs">
                    <strong className="text-[#7A1C3B]">Exact Custom Text:</strong>{' '}
                    <span className="whitespace-pre-wrap">{sum.customText}</span>
                  </div>
                )}

                {sum.spotifyCode && (
                  <div className="p-2.5 rounded-xl bg-[#141110] text-[#F7D983] text-xs">
                    <strong>Spotify Code:</strong> <span className="font-mono break-all">{sum.spotifyCode}</span>
                  </div>
                )}

                {sum.uploadedPhotos && sum.uploadedPhotos.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {sum.uploadedPhotos.map((u, idx) => (
                      <a
                        key={u + idx}
                        href={u}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#7A1C3B] underline"
                      >
                        <span>Uploaded Photo {idx + 1}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}

                <div className="text-xs border-t border-[#FAF7F2] pt-2 space-y-1">
                  {sum.lines.map((line, i) => (
                    <div key={i} className="flex justify-between text-[#57534E]">
                      <span>{line.label}</span>
                      <span className="font-mono font-semibold">
                        {formatEstimateAmount(line.amount, line.maxAmount, line.requiresConfirmation)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end">
                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                      `Hello! Following up on your Givento.in Gift Assistant estimate #${sum.id} (${sum.category} - ${formatEstimateAmount(
                        sum.estimatedTotal,
                        sum.estimatedMaxTotal,
                        sum.hasManualConfirmationItems
                      )}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] text-white text-xs font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Open WhatsApp</span>
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 2. GENERAL QUESTIONS, BUDGETS & CATEGORY LINKS */}
      {section === 'general' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="font-display text-lg text-[#1C1917]">Budget Options</h3>
            <div className="space-y-2.5">
              {draft.budgetOptions.map((opt, idx) => (
                <div key={opt.id} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => {
                      const next = [...draft.budgetOptions];
                      next[idx] = { ...opt, label: e.target.value };
                      setDraft({ ...draft, budgetOptions: next });
                    }}
                    placeholder="Label"
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white text-xs font-semibold"
                  />
                  <input
                    type="number"
                    value={opt.min ?? ''}
                    disabled={opt.isCustom}
                    onChange={(e) => {
                      const next = [...draft.budgetOptions];
                      next[idx] = {
                        ...opt,
                        min: e.target.value === '' ? undefined : Number(e.target.value),
                      };
                      setDraft({ ...draft, budgetOptions: next });
                    }}
                    placeholder="Min ₹ (optional)"
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white text-xs font-mono disabled:opacity-50"
                  />
                  <input
                    type="number"
                    value={opt.max ?? ''}
                    disabled={opt.isCustom}
                    onChange={(e) => {
                      const next = [...draft.budgetOptions];
                      next[idx] = {
                        ...opt,
                        max: e.target.value === '' ? undefined : Number(e.target.value),
                      };
                      setDraft({ ...draft, budgetOptions: next });
                    }}
                    placeholder="Max ₹ (optional)"
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white text-xs font-mono disabled:opacity-50"
                  />
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={opt.isActive}
                      onChange={(e) => {
                        const next = [...draft.budgetOptions];
                        next[idx] = { ...opt, isActive: e.target.checked };
                        setDraft({ ...draft, budgetOptions: next });
                      }}
                    />
                    <span>Active</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        budgetOptions: draft.budgetOptions.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-rose-600 text-xs font-semibold justify-self-end cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    budgetOptions: [
                      ...draft.budgetOptions,
                      {
                        id: `budget-${draft.budgetOptions.length + 1}`,
                        label: 'New Budget Tier',
                        min: 500,
                        max: 1500,
                        isActive: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#D5CCC3] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Budget Tier
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="font-display text-lg text-[#1C1917]">
              Customization Questions &amp; Choices
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Question 1 Prompt</label>
                <input
                  type="text"
                  value={draft.questions.q1Prompt}
                  onChange={(e) =>
                    setDraft({ ...draft, questions: { ...draft.questions, q1Prompt: e.target.value } })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Question 2 Prompt (Budget)</label>
                <input
                  type="text"
                  value={draft.questions.q2Prompt}
                  onChange={(e) =>
                    setDraft({ ...draft, questions: { ...draft.questions, q2Prompt: e.target.value } })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Question 3 Prompt (Occasion)</label>
                <input
                  type="text"
                  value={draft.questions.q3Prompt}
                  onChange={(e) =>
                    setDraft({ ...draft, questions: { ...draft.questions, q3Prompt: e.target.value } })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Occasions (comma-separated)</label>
                <input
                  type="text"
                  value={draft.questions.q3Occasions.join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      questions: {
                        ...draft.questions,
                        q3Occasions: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Question 4 Prompt (Recipient)</label>
                <input
                  type="text"
                  value={draft.questions.q4Prompt}
                  onChange={(e) =>
                    setDraft({ ...draft, questions: { ...draft.questions, q4Prompt: e.target.value } })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Recipients (comma-separated)</label>
                <input
                  type="text"
                  value={draft.questions.q4Recipients.join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      questions: {
                        ...draft.questions,
                        q4Recipients: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Resin Product Question</label>
                <input
                  type="text"
                  value={draft.questions.resinMainPrompt}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      questions: { ...draft.questions, resinMainPrompt: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Wish Card Question</label>
                <input
                  type="text"
                  value={draft.questions.wishCardQuestionPrompt}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      questions: { ...draft.questions, wishCardQuestionPrompt: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="font-display text-lg text-[#1C1917]">
              Storefront Category Links &amp; Standard Add-Ons
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  ['jewellery', 'Jewellery Category URL'],
                  ['frames', 'Frames Category URL'],
                  ['photoCards', 'Photo Cards Category URL'],
                  ['bouquets', 'Bouquets Category URL'],
                  ['hampers', 'Gift Hampers Category URL'],
                  ['resinArt', 'Resin Art Category URL'],
                  ['others', 'Others Category URL'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="font-semibold block mb-1">{label}</label>
                  <input
                    type="text"
                    value={draft.categoryLinks[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        categoryLinks: { ...draft.categoryLinks, [key]: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3] font-mono"
                  />
                </div>
              ))}
              <div>
                <label className="font-semibold block mb-1">Standard Category Wish Card Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.genericWishCardPrice}
                  onChange={(e) =>
                    setDraft({ ...draft, genericWishCardPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3] font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Standard Category Gift Wrap Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.genericGiftWrapPrice}
                  onChange={(e) =>
                    setDraft({ ...draft, genericGiftWrapPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3] font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. BOUQUET PRICING & OPTIONS */}
      {section === 'bouquet' && (
        <div className="space-y-5 text-xs">
          {/* Chocolates */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 space-y-3 shadow-xs">
            <h3 className="font-display text-lg text-[#1C1917]">Chocolate Bouquet Catalogue</h3>
            {draft.bouquet.chocolates.map((ch, idx) => (
              <div key={ch.id} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                <input
                  type="text"
                  value={ch.name}
                  onChange={(e) => {
                    const next = [...draft.bouquet.chocolates];
                    next[idx] = { ...ch, name: e.target.value };
                    setDraft({ ...draft, bouquet: { ...draft.bouquet, chocolates: next } });
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-semibold"
                />
                <input
                  type="number"
                  min={0}
                  value={ch.unitPrice}
                  onChange={(e) => {
                    const next = [...draft.bouquet.chocolates];
                    next[idx] = { ...ch, unitPrice: Math.max(0, Number(e.target.value) || 0) };
                    setDraft({ ...draft, bouquet: { ...draft.bouquet, chocolates: next } });
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                />
                <input
                  type="text"
                  value={ch.quantities.join(', ')}
                  onChange={(e) => {
                    const next = [...draft.bouquet.chocolates];
                    next[idx] = {
                      ...ch,
                      quantities: e.target.value
                        .split(',')
                        .map((n) => Math.floor(Number(n.trim())))
                        .filter((n) => Number.isFinite(n) && n > 0),
                    };
                    setDraft({ ...draft, bouquet: { ...draft.bouquet, chocolates: next } });
                  }}
                  placeholder="3, 5, 12"
                  className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                />
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ch.isActive}
                    onChange={(e) => {
                      const next = [...draft.bouquet.chocolates];
                      next[idx] = { ...ch, isActive: e.target.checked };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, chocolates: next } });
                    }}
                  />
                  <span>Active</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      bouquet: {
                        ...draft.bouquet,
                        chocolates: draft.bouquet.chocolates.filter((_, i) => i !== idx),
                      },
                    })
                  }
                  className="text-rose-600 justify-self-end cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  bouquet: {
                    ...draft.bouquet,
                    chocolates: [
                      ...draft.bouquet.chocolates,
                      {
                        id: `choc-${draft.bouquet.chocolates.length + 1}`,
                        name: 'New Chocolate',
                        unitPrice: 20,
                        quantities: [3, 5, 12],
                        isActive: true,
                      },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#D5CCC3] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Chocolate
            </button>
          </div>

          {/* Bouquet Preparation Sizes, Sheets, Flowers & Ribbons */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="font-display text-lg text-[#1C1917]">
              Sheets, Flowers, Pipe Cleaners, Photo Cards &amp; Bouquet Preparation
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1">Sheet Unit Price (₹)</label>
                <input
                  type="number"
                  value={draft.bouquet.sheetUnitPrice}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      bouquet: { ...draft.bouquet, sheetUnitPrice: Math.max(0, Number(e.target.value) || 0) },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3] font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Sheet Colours (comma-separated)</label>
                <input
                  type="text"
                  value={draft.bouquet.sheetColors.join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      bouquet: {
                        ...draft.bouquet,
                        sheetColors: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Artificial Flower Price / pc (₹)</label>
                <input
                  type="number"
                  value={draft.bouquet.artificialFlowerUnitPrice}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      bouquet: {
                        ...draft.bouquet,
                        artificialFlowerUnitPrice: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3] font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Art. Flower Deco Price / pc (₹)</label>
                <input
                  type="number"
                  value={draft.bouquet.artificialDecoUnitPrice}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      bouquet: {
                        ...draft.bouquet,
                        artificialDecoUnitPrice: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3] font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Mini Flower Price / pc (₹)</label>
                <input
                  type="number"
                  value={draft.bouquet.miniFlowerUnitPrice}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      bouquet: {
                        ...draft.bouquet,
                        miniFlowerUnitPrice: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3] font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Wish Card Flat Price (₹)</label>
                <input
                  type="number"
                  value={draft.bouquet.wishCardPrice}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      bouquet: {
                        ...draft.bouquet,
                        wishCardPrice: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3] font-mono"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
              <div className="font-semibold text-sm">Pipe Cleaner Bouquet Prices &amp; Colours</div>
              {draft.bouquet.pipeCleanerTypes.map((pc, idx) => (
                <div key={pc.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                  <input
                    type="text"
                    value={pc.name}
                    onChange={(e) => {
                      const next = [...draft.bouquet.pipeCleanerTypes];
                      next[idx] = { ...pc, name: e.target.value };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, pipeCleanerTypes: next } });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-semibold"
                  />
                  <input
                    type="number"
                    value={pc.unitPrice}
                    onChange={(e) => {
                      const next = [...draft.bouquet.pipeCleanerTypes];
                      next[idx] = { ...pc, unitPrice: Math.max(0, Number(e.target.value) || 0) };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, pipeCleanerTypes: next } });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                    title="Unit price ₹"
                  />
                  <input
                    type="number"
                    value={pc.optionalDecorationPrice}
                    onChange={(e) => {
                      const next = [...draft.bouquet.pipeCleanerTypes];
                      next[idx] = { ...pc, optionalDecorationPrice: Math.max(0, Number(e.target.value) || 0) };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, pipeCleanerTypes: next } });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                    title="Optional decoration extra ₹"
                  />
                  <input
                    type="text"
                    value={pc.colors.join(', ')}
                    onChange={(e) => {
                      const next = [...draft.bouquet.pipeCleanerTypes];
                      next[idx] = {
                        ...pc,
                        colors: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, pipeCleanerTypes: next } });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white"
                    title="Colours"
                  />
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
              <div className="font-semibold text-sm">Photo Card Bouquet Sizes</div>
              {draft.bouquet.photoCardSizes.map((sz, idx) => (
                <div key={sz.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                  <input
                    type="text"
                    value={sz.label}
                    onChange={(e) => {
                      const next = [...draft.bouquet.photoCardSizes];
                      next[idx] = { ...sz, label: e.target.value };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, photoCardSizes: next } });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-semibold"
                  />
                  <input
                    type="number"
                    value={sz.unitPrice}
                    onChange={(e) => {
                      const next = [...draft.bouquet.photoCardSizes];
                      next[idx] = { ...sz, unitPrice: Math.max(0, Number(e.target.value) || 0) };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, photoCardSizes: next } });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                    title="Price per card ₹"
                  />
                  <input
                    type="number"
                    value={sz.stepQuantity}
                    onChange={(e) => {
                      const next = [...draft.bouquet.photoCardSizes];
                      next[idx] = { ...sz, stepQuantity: Math.max(1, Number(e.target.value) || 1) };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, photoCardSizes: next } });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                    title="Quantity multiple step"
                  />
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={sz.isActive}
                      onChange={(e) => {
                        const next = [...draft.bouquet.photoCardSizes];
                        next[idx] = { ...sz, isActive: e.target.checked };
                        setDraft({ ...draft, bouquet: { ...draft.bouquet, photoCardSizes: next } });
                      }}
                    />
                    <span>Active</span>
                  </label>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
              <div className="font-semibold text-sm">Bouquet Preparation Charges by Size</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {draft.bouquet.sizes.map((sz, idx) => (
                  <div key={sz.id} className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] space-y-1.5">
                    <div className="font-semibold">{sz.label}</div>
                    <input
                      type="number"
                      value={sz.preparationCharge}
                      onChange={(e) => {
                        const next = [...draft.bouquet.sizes];
                        next[idx] = { ...sz, preparationCharge: Math.max(0, Number(e.target.value) || 0) };
                        setDraft({ ...draft, bouquet: { ...draft.bouquet, sizes: next } });
                      }}
                      className="w-full px-2.5 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
              <div className="font-semibold text-sm">Ribbon Options &amp; Prices</div>
              {draft.bouquet.ribbons.map((rib, idx) => (
                <div key={rib.id} className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                  <input
                    type="text"
                    value={rib.name}
                    onChange={(e) => {
                      const next = [...draft.bouquet.ribbons];
                      next[idx] = { ...rib, name: e.target.value };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, ribbons: next } });
                    }}
                    className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-semibold"
                  />
                  <input
                    type="number"
                    value={rib.price}
                    onChange={(e) => {
                      const next = [...draft.bouquet.ribbons];
                      next[idx] = { ...rib, price: Math.max(0, Number(e.target.value) || 0) };
                      setDraft({ ...draft, bouquet: { ...draft.bouquet, ribbons: next } });
                    }}
                    className="w-24 px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                  />
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={rib.isActive}
                      onChange={(e) => {
                        const next = [...draft.bouquet.ribbons];
                        next[idx] = { ...rib, isActive: e.target.checked };
                        setDraft({ ...draft, bouquet: { ...draft.bouquet, ribbons: next } });
                      }}
                    />
                    <span>Active</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        bouquet: {
                          ...draft.bouquet,
                          ribbons: draft.bouquet.ribbons.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    bouquet: {
                      ...draft.bouquet,
                      ribbons: [
                        ...draft.bouquet.ribbons,
                        {
                          id: `rib-${draft.bouquet.ribbons.length + 1}`,
                          name: 'New Ribbon',
                          price: 20,
                          isActive: true,
                        },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#D5CCC3] font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Ribbon
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. HAMPER PRICING & OPTIONS */}
      {section === 'hamper' && (
        <div className="space-y-5 text-xs">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="font-display text-lg text-[#1C1917]">
              Hamper Base Prices &amp; Size Decoration Charges
            </h3>

            {draft.hamper.types.map((ht, idx) => (
              <div key={ht.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] space-y-2">
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={ht.name}
                    onChange={(e) => {
                      const next = [...draft.hamper.types];
                      next[idx] = { ...ht, name: e.target.value };
                      setDraft({ ...draft, hamper: { ...draft.hamper, types: next } });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] bg-white font-semibold"
                  />
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={ht.isActive}
                      onChange={(e) => {
                        const next = [...draft.hamper.types];
                        next[idx] = { ...ht, isActive: e.target.checked };
                        setDraft({ ...draft, hamper: { ...draft.hamper, types: next } });
                      }}
                    />
                    <span>Active</span>
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['small', 'medium', 'large'] as GiftSizeKey[]).map((sz) => (
                    <div key={sz}>
                      <label className="block capitalize text-[11px] text-[#78716C]">{sz} Base (₹)</label>
                      <input
                        type="number"
                        value={ht.pricesBySize[sz]}
                        onChange={(e) => {
                          const next = [...draft.hamper.types];
                          next[idx] = {
                            ...ht,
                            pricesBySize: {
                              ...ht.pricesBySize,
                              [sz]: Math.max(0, Number(e.target.value) || 0),
                            },
                          };
                          setDraft({ ...draft, hamper: { ...draft.hamper, types: next } });
                        }}
                        className="w-full px-2.5 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#EFE8E1]">
              {(['small', 'medium', 'large'] as GiftSizeKey[]).map((sz) => (
                <div key={sz}>
                  <label className="font-semibold block capitalize mb-1">{sz} Decoration Charge (₹)</label>
                  <input
                    type="number"
                    value={draft.hamper.decorationChargeBySize[sz]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        hamper: {
                          ...draft.hamper,
                          decorationChargeBySize: {
                            ...draft.hamper.decorationChargeBySize,
                            [sz]: Math.max(0, Number(e.target.value) || 0),
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-xl border border-[#D5CCC3] font-mono"
                  />
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
              <div className="font-semibold text-sm">Hamper Wish Card Printing Tiers</div>
              {draft.hamper.wishCardTiers.map((wt, idx) => (
                <div key={wt.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                  <input
                    type="text"
                    value={wt.label}
                    onChange={(e) => {
                      const next = [...draft.hamper.wishCardTiers];
                      next[idx] = { ...wt, label: e.target.value };
                      setDraft({ ...draft, hamper: { ...draft.hamper, wishCardTiers: next } });
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[#D5CCC3] bg-white font-semibold"
                  />
                  <input
                    type="number"
                    value={wt.price}
                    onChange={(e) => {
                      const next = [...draft.hamper.wishCardTiers];
                      next[idx] = { ...wt, price: Math.max(0, Number(e.target.value) || 0) };
                      setDraft({ ...draft, hamper: { ...draft.hamper, wishCardTiers: next } });
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                  />
                  <input
                    type="number"
                    placeholder="Max ₹ (optional)"
                    value={wt.maxPrice ?? ''}
                    onChange={(e) => {
                      const next = [...draft.hamper.wishCardTiers];
                      next[idx] = {
                        ...wt,
                        maxPrice: e.target.value === '' ? undefined : Number(e.target.value),
                      };
                      setDraft({ ...draft, hamper: { ...draft.hamper, wishCardTiers: next } });
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                  />
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={!!wt.requiresConfirmation}
                      onChange={(e) => {
                        const next = [...draft.hamper.wishCardTiers];
                        next[idx] = { ...wt, requiresConfirmation: e.target.checked };
                        setDraft({ ...draft, hamper: { ...draft.hamper, wishCardTiers: next } });
                      }}
                    />
                    <span>Manual Confirm</span>
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. RESIN ART PRICING & OPTIONS */}
      {section === 'resin' && (
        <div className="space-y-5 text-xs">
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="font-display text-lg text-[#1C1917]">
              Resin Art Base Charges, Photo/Text/Colour Tiers &amp; Shipping
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['Keychain Base (₹)', draft.resin.keychainBasePrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, keychainBasePrice: v } })],
                ['1 Letter (₹)', draft.resin.letterPrices.oneLetter, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, letterPrices: { ...draft.resin.letterPrices, oneLetter: v } } })],
                ['2 Letters (₹)', draft.resin.letterPrices.twoLetters, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, letterPrices: { ...draft.resin.letterPrices, twoLetters: v } } })],
                ['Custom Name (₹)', draft.resin.customNamePrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, customNamePrice: v } })],
                ['Diamond Heart Resin (₹)', draft.resin.diamondHeartBasePrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, diamondHeartBasePrice: v } })],
                ['Diamond Photo Card (₹)', draft.resin.diamondHeartPhotoCardPrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, diamondHeartPhotoCardPrice: v } })],
                ['Diamond Text (₹)', draft.resin.diamondHeartTextPrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, diamondHeartTextPrice: v } })],
                ['Spotify Code (₹)', draft.resin.spotifyCodePrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, spotifyCodePrice: v } })],
                ['Spotify Text (₹)', draft.resin.spotifyTextPrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, spotifyTextPrice: v } })],
                ['Fridge Magnet Extra (₹)', draft.resin.fridgeMagnetExtraPrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, fridgeMagnetExtraPrice: v } })],
                ['Clock Base Price (₹)', draft.resin.clockBasePrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, clockBasePrice: v } })],
                ['Plain Bookmark Base (₹)', draft.resin.bookmarkBasePrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, bookmarkBasePrice: v } })],
                ['Single Colour (₹)', draft.resin.colorPricing.single, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, colorPricing: { ...draft.resin.colorPricing, single: v } } })],
                ['Double Colour (₹)', draft.resin.colorPricing.double, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, colorPricing: { ...draft.resin.colorPricing, double: v } } })],
                ['Triple Colours (₹)', draft.resin.colorPricing.triple, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, colorPricing: { ...draft.resin.colorPricing, triple: v } } })],
                ['Extra 5cm Photo (₹)', draft.resin.additionalPhoto5cmPrice, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, additionalPhoto5cmPrice: v } })],
                ['Frame Shipping TN (₹)', draft.resin.shipping.resinFrameTamilNadu, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, shipping: { ...draft.resin.shipping, resinFrameTamilNadu: v } } })],
                ['Other Resin Shipping TN (₹)', draft.resin.shipping.otherResinProducts, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, shipping: { ...draft.resin.shipping, otherResinProducts: v } } })],
                ['Outside TN Shipping (₹)', draft.resin.shipping.outsideTamilNadu, (v: number) => setDraft({ ...draft, resin: { ...draft.resin, shipping: { ...draft.resin.shipping, outsideTamilNadu: v } } })],
              ].map(([label, val, setter]) => (
                <div key={String(label)}>
                  <label className="font-semibold block mb-1">{String(label)}</label>
                  <input
                    type="number"
                    min={0}
                    value={Number(val)}
                    onChange={(e) => (setter as (v: number) => void)(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D5CCC3] font-mono"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="font-semibold block mb-1">Resin Colours (comma-separated)</label>
                <input
                  type="text"
                  value={draft.resin.colors.join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      resin: {
                        ...draft.resin,
                        colors: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Glitter Options (comma-separated)</label>
                <input
                  type="text"
                  value={draft.resin.glitterColors.join(', ')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      resin: {
                        ...draft.resin,
                        glitterColors: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CCC3]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
              <div className="font-semibold text-sm">Resin Frame Sizes &amp; Sea Theme Charges</div>
              {draft.resin.frameSizes.map((fs, idx) => (
                <div key={fs.id} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                  <span className="font-semibold">{fs.label}</span>
                  <input
                    type="number"
                    value={fs.basePrice}
                    onChange={(e) => {
                      const next = [...draft.resin.frameSizes];
                      next[idx] = { ...fs, basePrice: Math.max(0, Number(e.target.value) || 0) };
                      setDraft({ ...draft, resin: { ...draft.resin, frameSizes: next } });
                    }}
                    className="px-2 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                    title="Frame base price"
                  />
                  <input
                    type="number"
                    placeholder="Sea Theme ₹"
                    value={fs.seaThemePrice ?? ''}
                    onChange={(e) => {
                      const next = [...draft.resin.frameSizes];
                      next[idx] = {
                        ...fs,
                        seaThemePrice: e.target.value === '' ? null : Number(e.target.value),
                      };
                      setDraft({ ...draft, resin: { ...draft.resin, frameSizes: next } });
                    }}
                    className="px-2 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                  />
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={!!fs.seaThemeRequiresConfirmation}
                      onChange={(e) => {
                        const next = [...draft.resin.frameSizes];
                        next[idx] = { ...fs, seaThemeRequiresConfirmation: e.target.checked };
                        setDraft({ ...draft, resin: { ...draft.resin, frameSizes: next } });
                      }}
                    />
                    <span>Sea Confirm</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={fs.isActive}
                      onChange={(e) => {
                        const next = [...draft.resin.frameSizes];
                        next[idx] = { ...fs, isActive: e.target.checked };
                        setDraft({ ...draft, resin: { ...draft.resin, frameSizes: next } });
                      }}
                    />
                    <span>Active</span>
                  </label>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
              <div className="font-semibold text-sm">Decorative Options &amp; Variable Confirmation</div>
              {draft.resin.decorations.map((dec, idx) => (
                <div key={dec.id} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                  <span className="font-semibold">{dec.name}</span>
                  <input
                    type="number"
                    value={dec.price}
                    onChange={(e) => {
                      const next = [...draft.resin.decorations];
                      next[idx] = { ...dec, price: Math.max(0, Number(e.target.value) || 0) };
                      setDraft({ ...draft, resin: { ...draft.resin, decorations: next } });
                    }}
                    className="px-2 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                  />
                  <input
                    type="number"
                    placeholder="Max ₹"
                    value={dec.maxPrice ?? ''}
                    onChange={(e) => {
                      const next = [...draft.resin.decorations];
                      next[idx] = {
                        ...dec,
                        maxPrice: e.target.value === '' ? undefined : Number(e.target.value),
                      };
                      setDraft({ ...draft, resin: { ...draft.resin, decorations: next } });
                    }}
                    className="px-2 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                  />
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={!!dec.requiresConfirmation}
                      onChange={(e) => {
                        const next = [...draft.resin.decorations];
                        next[idx] = { ...dec, requiresConfirmation: e.target.checked };
                        setDraft({ ...draft, resin: { ...draft.resin, decorations: next } });
                      }}
                    />
                    <span>Manual Confirm</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={dec.isActive}
                      onChange={(e) => {
                        const next = [...draft.resin.decorations];
                        next[idx] = { ...dec, isActive: e.target.checked };
                        setDraft({ ...draft, resin: { ...draft.resin, decorations: next } });
                      }}
                    />
                    <span>Active</span>
                  </label>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#EFE8E1] space-y-2">
              <div className="font-semibold text-sm">Resin Photo Size Prices, Text Tiers &amp; Packaging</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {draft.resin.photoSizes.map((ps, idx) => (
                  <div key={ps.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                    <span className="font-semibold">Photo {ps.label}</span>
                    <input
                      type="number"
                      value={ps.price}
                      onChange={(e) => {
                        const next = [...draft.resin.photoSizes];
                        next[idx] = { ...ps, price: Math.max(0, Number(e.target.value) || 0) };
                        setDraft({ ...draft, resin: { ...draft.resin, photoSizes: next } });
                      }}
                      className="w-20 px-2 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {draft.resin.textOptions.map((to, idx) => (
                  <div key={to.id} className="p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] space-y-1">
                    <div className="font-semibold">{to.label}</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={to.price}
                        onChange={(e) => {
                          const next = [...draft.resin.textOptions];
                          next[idx] = { ...to, price: Math.max(0, Number(e.target.value) || 0) };
                          setDraft({ ...draft, resin: { ...draft.resin, textOptions: next } });
                        }}
                        className="w-20 px-2 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={to.maxPrice ?? ''}
                        onChange={(e) => {
                          const next = [...draft.resin.textOptions];
                          next[idx] = {
                            ...to,
                            maxPrice: e.target.value === '' ? undefined : Number(e.target.value),
                          };
                          setDraft({ ...draft, resin: { ...draft.resin, textOptions: next } });
                        }}
                        className="w-20 px-2 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                      />
                      <label className="flex items-center gap-1 text-[11px]">
                        <input
                          type="checkbox"
                          checked={!!to.requiresConfirmation}
                          onChange={(e) => {
                            const next = [...draft.resin.textOptions];
                            next[idx] = { ...to, requiresConfirmation: e.target.checked };
                            setDraft({ ...draft, resin: { ...draft.resin, textOptions: next } });
                          }}
                        />
                        <span>Confirm</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {draft.resin.packagingOptions.map((pkg, idx) => (
                  <div key={pkg.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE8E1]">
                    <span className="font-semibold">{pkg.name}</span>
                    <input
                      type="number"
                      value={pkg.price}
                      onChange={(e) => {
                        const next = [...draft.resin.packagingOptions];
                        next[idx] = { ...pkg, price: Math.max(0, Number(e.target.value) || 0) };
                        setDraft({ ...draft, resin: { ...draft.resin, packagingOptions: next } });
                      }}
                      className="w-24 px-2 py-1 rounded-lg border border-[#D5CCC3] bg-white font-mono"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, resin: DEFAULT_ASSISTANT_CONFIG.resin })}
                className="text-xs text-[#78716C] hover:text-[#7A1C3B] underline cursor-pointer"
              >
                Reset Resin Defaults
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
