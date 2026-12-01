'use client';

import React, { useState } from 'react';
import { Sparkles, Plus, Trash2, Save, RotateCcw, CheckCircle2 } from 'lucide-react';
import { Product } from '../../types';
import { SiteSettings } from '../../lib/storeTypes';
import {
  AiQnaNode,
  AiQnaOption,
  DEFAULT_AI_QNA_NODES,
  DEFAULT_AI_QNA_SUBTITLE,
  DEFAULT_AI_QNA_TITLE,
} from '../../lib/aiQnaConfig';
import GiftQnAChat from '../GiftQnAChat';

interface AdminAiQnaTabProps {
  settings: SiteSettings | null;
  products: Product[];
  onSaveSettings: (nextSettings: SiteSettings) => Promise<void>;
}

export default function AdminAiQnaTab({
  settings,
  products,
  onSaveSettings,
}: AdminAiQnaTabProps) {
  const [enabled, setEnabled] = useState<boolean>(settings?.aiQnaEnabled ?? true);
  const [title, setTitle] = useState<string>(settings?.aiQnaTitle || DEFAULT_AI_QNA_TITLE);
  const [subtitle, setSubtitle] = useState<string>(
    settings?.aiQnaSubtitle || DEFAULT_AI_QNA_SUBTITLE
  );
  const [nodes, setNodes] = useState<AiQnaNode[]>(
    settings?.aiQnaNodes && settings.aiQnaNodes.length > 0
      ? settings.aiQnaNodes
      : DEFAULT_AI_QNA_NODES
  );
  const [activeNodeId, setActiveNodeId] = useState<string>(nodes[0]?.id || 'start');
  const [prevSettings, setPrevSettings] = useState<SiteSettings | null>(settings);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  if (settings !== prevSettings) {
    setPrevSettings(settings);
    if (settings) {
      setEnabled(settings.aiQnaEnabled ?? true);
      setTitle(settings.aiQnaTitle || DEFAULT_AI_QNA_TITLE);
      setSubtitle(settings.aiQnaSubtitle || DEFAULT_AI_QNA_SUBTITLE);
      if (settings.aiQnaNodes && settings.aiQnaNodes.length > 0) {
        setNodes(settings.aiQnaNodes);
      }
    }
  }

  const activeNode = nodes.find((n) => n.id === activeNodeId) || nodes[0] || null;

  const updateNode = (nodeId: string, updater: (node: AiQnaNode) => AiQnaNode) => {
    setNodes((prev) => prev.map((n) => (n.id === nodeId ? updater(n) : n)));
  };

  const handleAddNode = () => {
    const id = `q-${Date.now().toString().slice(-4)}`;
    const newNode: AiQnaNode = {
      id,
      question: 'What preference fits you best?',
      helperText: 'Click an option to continue',
      options: [
        {
          id: `opt-${Date.now()}-1`,
          label: 'Option 1',
          showRecommendations: true,
          answerText: 'Here are matching handcrafted gifts:',
        },
      ],
    };
    setNodes((prev) => [...prev, newNode]);
    setActiveNodeId(id);
  };

  const handleDeleteNode = (nodeId: string) => {
    if (nodes.length <= 1) return;
    setNodes((prev) => {
      const next = prev.filter((n) => n.id !== nodeId);
      if (activeNodeId === nodeId && next[0]) {
        setActiveNodeId(next[0].id);
      }
      return next;
    });
  };

  const handleAddOption = (nodeId: string) => {
    const newOpt: AiQnaOption = {
      id: `opt-${Date.now().toString().slice(-5)}`,
      label: 'New Preference Option',
      showRecommendations: true,
    };
    updateNode(nodeId, (n) => ({
      ...n,
      options: [...n.options, newOpt],
    }));
  };

  const handleUpdateOption = (
    nodeId: string,
    optId: string,
    patch: Partial<AiQnaOption>
  ) => {
    updateNode(nodeId, (n) => ({
      ...n,
      options: n.options.map((opt) => (opt.id === optId ? { ...opt, ...patch } : opt)),
    }));
  };

  const handleDeleteOption = (nodeId: string, optId: string) => {
    updateNode(nodeId, (n) => ({
      ...n,
      options: n.options.filter((opt) => opt.id !== optId),
    }));
  };

  const handleResetDefault = () => {
    setEnabled(true);
    setTitle(DEFAULT_AI_QNA_TITLE);
    setSubtitle(DEFAULT_AI_QNA_SUBTITLE);
    setNodes(DEFAULT_AI_QNA_NODES);
    setActiveNodeId(DEFAULT_AI_QNA_NODES[0].id);
  };

  const handleSave = async () => {
    if (!settings) return;
    setIsSaving(true);
    try {
      await onSaveSettings({
        ...settings,
        aiQnaEnabled: enabled,
        aiQnaTitle: title.trim() || DEFAULT_AI_QNA_TITLE,
        aiQnaSubtitle: subtitle.trim() || DEFAULT_AI_QNA_SUBTITLE,
        aiQnaNodes: nodes,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-[#EFE8E1] rounded-2xl p-5 shadow-xs">
        <div>
          <h2 className="font-display text-2xl text-[#1c1917] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#7a1c3b]" />
            <span>Custom Q&amp;A AI Chat Studio</span>
          </h2>
          <p className="font-sans text-xs text-[#78716c] mt-0.5">
            Configure clickable preference questions &amp; branching follow-up answers shown in the customer Gift Q&amp;A widget.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3 py-1.5 rounded-lg border border-[#EFE8E1] bg-[#faf7f2] hover:bg-white text-xs font-semibold text-[#44403c] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default Q&amp;A</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-1.5 rounded-lg bg-[#7a1c3b] hover:bg-[#5a1230] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            {savedNotice ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            <span>{savedNotice ? 'Saved Live!' : isSaving ? 'Saving...' : 'Save Q&A Chat'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Editor (Col 7) + Live Preview (Col 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* Widget Toggle & Heading */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 shadow-xs space-y-4 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer font-semibold text-[#1c1917]">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded accent-[#7a1c3b]"
              />
              <span>Enable Q&amp;A Gift Assistant Bubble on Customer Storefront</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#1c1917] mb-1">Assistant Title:</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1c1917] mb-1">Subtitle Prompt:</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* Question Nodes Selector */}
          <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 shadow-xs space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f5f5f4] pb-3">
              <div>
                <h3 className="font-display text-lg text-[#1c1917]">
                  Questions &amp; Branching Steps ({nodes.length})
                </h3>
                <p className="text-[11px] text-[#78716c]">
                  Pick a question step to edit its prompt and what happens when customers click each option.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddNode}
                className="px-3 py-1.5 rounded-lg bg-[#faf7f2] hover:bg-[#f5ece1] border border-[#EFE8E1] text-[#7a1c3b] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
            </div>

            {/* Question Step Chips */}
            <div className="flex flex-wrap gap-1.5">
              {nodes.map((n, idx) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setActiveNodeId(n.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    activeNode?.id === n.id
                      ? 'bg-[#7a1c3b] text-white shadow-2xs'
                      : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1] hover:bg-white'
                  }`}
                >
                  Q{idx + 1}: {n.id}
                </button>
              ))}
            </div>

            {activeNode && (
              <div className="space-y-4 pt-2 border-t border-[#f5f5f4]">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 space-y-2">
                    <div>
                      <label className="block font-semibold text-[#1c1917] mb-1">
                        Question Text (Step &ldquo;{activeNode.id}&rdquo;):
                      </label>
                      <input
                        type="text"
                        value={activeNode.question}
                        onChange={(e) =>
                          updateNode(activeNode.id, (n) => ({ ...n, question: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#78716c] mb-1">
                        Optional Helper Hint:
                      </label>
                      <input
                        type="text"
                        value={activeNode.helperText || ''}
                        onChange={(e) =>
                          updateNode(activeNode.id, (n) => ({ ...n, helperText: e.target.value }))
                        }
                        placeholder="e.g. Click an option below to vary recommendations..."
                        className="w-full px-3 py-1.5 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  {nodes.length > 1 && activeNode.id !== nodes[0]?.id && (
                    <button
                      type="button"
                      onClick={() => handleDeleteNode(activeNode.id)}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 cursor-pointer"
                      title="Delete this question step"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Clickable Options for Active Question */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1c1917]">
                      Clickable Options ({activeNode.options.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAddOption(activeNode.id)}
                      className="text-[#7a1c3b] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Option</span>
                    </button>
                  </div>

                  {activeNode.options.map((opt) => (
                    <div
                      key={opt.id}
                      className="p-3 rounded-xl bg-[#faf7f2] border border-[#EFE8E1] space-y-2 relative"
                    >
                      {activeNode.options.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOption(activeNode.id, opt.id)}
                          className="absolute top-2.5 right-2.5 text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          title="Delete option"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pr-6">
                        <div>
                          <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                            Button Option Label:
                          </label>
                          <input
                            type="text"
                            value={opt.label}
                            onChange={(e) =>
                              handleUpdateOption(activeNode.id, opt.id, { label: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs font-medium"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                            When Clicked -&gt; Vary to Next Question:
                          </label>
                          <select
                            value={opt.nextNodeId || ''}
                            onChange={(e) =>
                              handleUpdateOption(activeNode.id, opt.id, {
                                nextNodeId: e.target.value || undefined,
                              })
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                          >
                            <option value="">-- End &amp; Show Answer / Products --</option>
                            {nodes
                              .filter((candidate) => candidate.id !== activeNode.id)
                              .map((candidate) => (
                                <option key={candidate.id} value={candidate.id}>
                                  {candidate.id}: {candidate.question.slice(0, 42)}...
                                </option>
                              ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                            Custom Answer Reply (optional):
                          </label>
                          <input
                            type="text"
                            value={opt.answerText || ''}
                            onChange={(e) =>
                              handleUpdateOption(activeNode.id, opt.id, {
                                answerText: e.target.value || undefined,
                              })
                            }
                            placeholder="Reply shown when customer selects this option..."
                            className="w-full px-2.5 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                            Max Price Filter (₹):
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={opt.maxPrice ?? ''}
                            onChange={(e) =>
                              handleUpdateOption(activeNode.id, opt.id, {
                                maxPrice: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            placeholder="e.g. 799"
                            className="w-full px-2.5 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                        <div>
                          <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                            Product Filter Keywords (comma-separated):
                          </label>
                          <input
                            type="text"
                            value={(opt.filterKeywords || []).join(', ')}
                            onChange={(e) =>
                              handleUpdateOption(activeNode.id, opt.id, {
                                filterKeywords: e.target.value
                                  .split(',')
                                  .map((k) => k.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="e.g. nikah, frame, couple"
                            className="w-full px-2.5 py-1 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                          />
                        </div>

                        <label className="flex items-center gap-2 pt-3 cursor-pointer text-[11px] font-semibold text-[#7a1c3b]">
                          <input
                            type="checkbox"
                            checked={Boolean(opt.showRecommendations)}
                            onChange={(e) =>
                              handleUpdateOption(activeNode.id, opt.id, {
                                showRecommendations: e.target.checked,
                              })
                            }
                            className="rounded accent-[#7a1c3b]"
                          />
                          <span>Show Matching Craft Picks Here</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Interactive Preview */}
        <div className="lg:col-span-5 space-y-2 lg:sticky lg:top-20">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
              Live Q&amp;A Preview (Click Options to Test)
            </span>
          </div>
          <GiftQnAChat
            embeddedPreview
            previewNodes={nodes}
            previewTitle={title}
            previewSubtitle={subtitle}
            previewProducts={products}
          />
        </div>
      </div>
    </div>
  );
}
