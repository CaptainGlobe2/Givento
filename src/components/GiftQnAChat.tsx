'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  MessageSquare,
  Sparkles,
  X,
  RotateCcw,
  ArrowLeft,
  Send,
  ShoppingBag,
  ExternalLink,
  Check,
} from 'lucide-react';
import { Product } from '../types';
import { SiteSettings } from '../lib/storeTypes';
import { db, subscribeStoreUpdates } from '../lib/database';
import { useBasket } from '../context/BasketContext';
import {
  AiQnaNode,
  AiQnaOption,
  DEFAULT_AI_QNA_NODES,
  DEFAULT_AI_QNA_SUBTITLE,
  DEFAULT_AI_QNA_TITLE,
  QnaPreferenceState,
  answerFreeTextQuery,
  filterProductsByPreferences,
} from '../lib/aiQnaConfig';

interface ChatTurn {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  products?: Product[];
  whatsappUrl?: string;
}

interface SnapshotState {
  currentNodeId: string;
  prefs: QnaPreferenceState;
  turns: ChatTurn[];
}

interface GiftQnAChatProps {
  embeddedPreview?: boolean;
  previewNodes?: AiQnaNode[];
  previewTitle?: string;
  previewSubtitle?: string;
  previewProducts?: Product[];
}

const INITIAL_PREFS: QnaPreferenceState = {
  categorySlugs: [],
  keywords: [],
  selectedLabels: [],
};

export default function GiftQnAChat({
  embeddedPreview = false,
  previewNodes,
  previewTitle,
  previewSubtitle,
  previewProducts,
}: GiftQnAChatProps) {
  const pathname = usePathname();
  const { addToBasket } = useBasket();

  const [isOpen, setIsOpen] = useState(embeddedPreview);
  const [products, setProducts] = useState<Product[]>(previewProducts || []);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState<string>('');
  const [prefs, setPrefs] = useState<QnaPreferenceState>(INITIAL_PREFS);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [historyStack, setHistoryStack] = useState<SnapshotState[]>([]);
  const [freeInput, setFreeInput] = useState('');
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);

  const nodes = useMemo(() => {
    if (previewNodes && previewNodes.length > 0) return previewNodes;
    if (settings?.aiQnaNodes && settings.aiQnaNodes.length > 0) return settings.aiQnaNodes;
    return DEFAULT_AI_QNA_NODES;
  }, [previewNodes, settings]);

  const title = previewTitle || settings?.aiQnaTitle || DEFAULT_AI_QNA_TITLE;
  const subtitle = previewSubtitle || settings?.aiQnaSubtitle || DEFAULT_AI_QNA_SUBTITLE;

  const firstNode = nodes[0] || DEFAULT_AI_QNA_NODES[0];
  const resolvedNodeId = currentNodeId || firstNode.id;
  const currentNode = nodes.find((n) => n.id === resolvedNodeId) || null;
  const displayedTurns: ChatTurn[] =
    turns.length > 0
      ? turns
      : firstNode
        ? [{ id: `turn-init-${firstNode.id}`, role: 'assistant', text: firstNode.question }]
        : [];

  // Load live products & Q&A settings for storefront
  useEffect(() => {
    if (embeddedPreview) return;
    let active = true;
    const syncData = () => {
      Promise.all([db.getProducts(), db.getSettings()]).then(([prods, cfg]) => {
        if (!active) return;
        setProducts(prods);
        setSettings(cfg);
      });
    };
    syncData();
    const unsub = subscribeStoreUpdates(syncData, { pollMs: 15000 });
    return () => {
      active = false;
      unsub();
    };
  }, [embeddedPreview]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns.length, resolvedNodeId, isOpen]);

  // Hide floating widget on admin pages
  if (!embeddedPreview && pathname?.startsWith('/admin')) {
    return null;
  }

  // Respect admin enable/disable toggle on live storefront
  if (!embeddedPreview && settings?.aiQnaEnabled === false) {
    return null;
  }

  const effectiveProducts = previewProducts && previewProducts.length > 0 ? previewProducts : products;

  const handleRestart = () => {
    const startNode = nodes[0] || DEFAULT_AI_QNA_NODES[0];
    setPrefs(INITIAL_PREFS);
    setHistoryStack([]);
    setCurrentNodeId(startNode.id);
    msgCounterRef.current += 1;
    setTurns([
      {
        id: `turn-reset-${msgCounterRef.current}`,
        role: 'assistant',
        text: startNode.question,
      },
    ]);
  };

  const handleBack = () => {
    const last = historyStack[historyStack.length - 1];
    if (!last) return;
    setHistoryStack((prev) => prev.slice(0, -1));
    setCurrentNodeId(last.currentNodeId);
    setPrefs(last.prefs);
    setTurns(last.turns);
  };

  const handleSelectOption = (option: AiQnaOption) => {
    setHistoryStack((prev) => [
      ...prev,
      {
        currentNodeId: resolvedNodeId,
        prefs,
        turns: displayedTurns,
      },
    ]);

    const nextPrefs: QnaPreferenceState = {
      categorySlugs: option.filterCategorySlug
        ? Array.from(new Set([...prefs.categorySlugs, option.filterCategorySlug]))
        : prefs.categorySlugs,
      keywords:
        option.filterKeywords && option.filterKeywords.length > 0
          ? Array.from(new Set([...prefs.keywords, ...option.filterKeywords]))
          : prefs.keywords,
      minPrice: option.minPrice !== undefined ? option.minPrice : prefs.minPrice,
      maxPrice: option.maxPrice !== undefined ? option.maxPrice : prefs.maxPrice,
      requirePersonalised:
        option.requirePersonalised !== undefined
          ? option.requirePersonalised
          : prefs.requirePersonalised,
      selectedLabels: [...prefs.selectedLabels, option.label],
    };

    msgCounterRef.current += 1;
    const nextTurns: ChatTurn[] = [
      ...displayedTurns,
      {
        id: `user-${msgCounterRef.current}-${option.id}`,
        role: 'user',
        text: option.label,
      },
    ];

    const nextNode = option.nextNodeId ? nodes.find((n) => n.id === option.nextNodeId) : undefined;
    const shouldShowRecs = Boolean(option.showRecommendations || (!nextNode && !option.whatsappPrompt));
    const matchedProducts = shouldShowRecs
      ? filterProductsByPreferences(effectiveProducts, nextPrefs, 4)
      : undefined;

    const whatsappUrl = option.whatsappPrompt
      ? `https://wa.me/919344013255?text=${encodeURIComponent(option.whatsappPrompt)}`
      : undefined;

    if (option.answerText || matchedProducts || whatsappUrl) {
      msgCounterRef.current += 1;
      nextTurns.push({
        id: `bot-ans-${msgCounterRef.current}`,
        role: 'assistant',
        text:
          option.answerText ||
          (matchedProducts && matchedProducts.length > 0
            ? 'Based on your preferences, here are our top handcrafted recommendations:'
            : 'Let me help you with that!'),
        products: matchedProducts,
        whatsappUrl,
      });
    }

    if (nextNode) {
      msgCounterRef.current += 1;
      nextTurns.push({
        id: `bot-q-${msgCounterRef.current}`,
        role: 'assistant',
        text: nextNode.question,
      });
      setCurrentNodeId(nextNode.id);
    } else {
      setCurrentNodeId('__done__');
    }

    setPrefs(nextPrefs);
    setTurns(nextTurns);
  };

  const handleSendFreeText = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = freeInput.trim();
    if (!trimmed) return;

    setHistoryStack((prev) => [
      ...prev,
      { currentNodeId: resolvedNodeId, prefs, turns: displayedTurns },
    ]);

    const result = answerFreeTextQuery(trimmed, effectiveProducts);
    const whatsappUrl = result.whatsappPrompt
      ? `https://wa.me/919344013255?text=${encodeURIComponent(result.whatsappPrompt)}`
      : undefined;

    msgCounterRef.current += 1;
    const userSeq = msgCounterRef.current;
    msgCounterRef.current += 1;
    const botSeq = msgCounterRef.current;

    setTurns([
      ...displayedTurns,
      { id: `user-txt-${userSeq}`, role: 'user', text: trimmed },
      {
        id: `bot-txt-${botSeq}`,
        role: 'assistant',
        text: result.reply,
        products: result.matchedProducts.length > 0 ? result.matchedProducts : undefined,
        whatsappUrl,
      },
    ]);
    setFreeInput('');
  };

  const handleQuickAdd = (product: Product) => {
    addToBasket(product, 1);
    setAddedProductId(product.id);
    setTimeout(() => setAddedProductId(null), 1600);
  };

  const chatPanel = (
    <div
      className={`flex flex-col bg-white border border-[#EFE8E1] shadow-2xl overflow-hidden ${
        embeddedPreview
          ? 'w-full h-[500px] rounded-2xl'
          : 'w-[calc(100vw-24px)] sm:w-[375px] h-[510px] max-h-[74vh] rounded-3xl'
      }`}
    >
      {/* Header */}
      <div className="bg-[#7A1C3B] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-[#FBF3E4]" />
          </div>
          <div className="min-w-0">
            <h4 className="font-heading text-sm font-semibold leading-tight truncate">{title}</h4>
            <p className="text-[11px] text-white/80 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {historyStack.length > 0 && (
            <button
              type="button"
              onClick={handleBack}
              title="Previous question"
              className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleRestart}
            title="Start over"
            className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          {!embeddedPreview && (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation Feed + Interactive Q&A Options */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAF7F2]/60 text-xs">
        {displayedTurns.map((turn) => (
          <div
            key={turn.id}
            className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-2xs ${
                turn.role === 'user'
                  ? 'bg-[#7A1C3B] text-white rounded-br-sm font-medium'
                  : 'bg-white border border-[#EFE8E1] text-[#1C1917] rounded-bl-sm'
              }`}
            >
              {turn.text}
            </div>

            {turn.whatsappUrl && (
              <a
                href={turn.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white text-[11px] font-bold shadow-xs transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Open WhatsApp Chat</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            {turn.products && turn.products.length > 0 && (
              <div className="mt-2 w-full space-y-2">
                {turn.products.map((prod) => (
                  <div
                    key={`${turn.id}-${prod.id}`}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white border border-[#EFE8E1] shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={prod.images?.[0] || '/images/sunflower-bouquet.svg'}
                        alt={prod.name}
                        className="w-11 h-11 rounded-lg object-cover border border-[#F5EFE8] shrink-0"
                      />
                      <div className="min-w-0">
                        <Link
                          href={`/product/${prod.slug}`}
                          className="font-semibold text-[#1C1917] hover:text-[#7A1C3B] text-xs block truncate"
                        >
                          {prod.name}
                        </Link>
                        <div className="text-[11px] font-bold text-[#7A1C3B] tabular-nums">
                          {prod.price
                            ? `₹${prod.price.toLocaleString('en-IN')}`
                            : prod.priceFrom
                              ? `From ₹${prod.priceFrom.toLocaleString('en-IN')}`
                              : 'Ask Price'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!embeddedPreview && (
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(prod)}
                          className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${
                            addedProductId === prod.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#FAF7F2] hover:bg-[#7A1C3B] text-[#7A1C3B] hover:text-white border border-[#EFE8E1]'
                          }`}
                        >
                          {addedProductId === prod.id ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3 h-3" />
                              <span>Add</span>
                            </>
                          )}
                        </button>
                      )}
                      <Link
                        href={`/product/${prod.slug}`}
                        className="px-2 py-1.5 rounded-lg border border-[#EFE8E1] text-[10px] font-semibold text-[#44403C] hover:bg-[#FAF7F2]"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Current Interactive Clickable Q&A Options */}
        {currentNode && currentNode.options.length > 0 && (
          <div className="pt-1 space-y-1.5">
            {currentNode.helperText && (
              <p className="text-[10px] text-[#78716C] font-medium px-0.5">
                {currentNode.helperText}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {currentNode.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-[#7A1C3B] text-[#7A1C3B] hover:text-white border border-[#E5D5D9] text-[11px] font-semibold shadow-2xs transition cursor-pointer text-left"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {resolvedNodeId === '__done__' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleRestart}
              className="px-3 py-1.5 rounded-full bg-[#FAF7F2] hover:bg-white border border-[#EFE8E1] text-[#7A1C3B] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Ask Another Question</span>
            </button>
          </div>
        )}
      </div>

      {/* Free-text Question Input */}
      <form
        onSubmit={handleSendFreeText}
        className="p-2.5 bg-white border-t border-[#EFE8E1] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={freeInput}
          onChange={(e) => setFreeInput(e.target.value)}
          placeholder="Or type occasion / budget (e.g. nikah under 900)..."
          className="flex-1 min-w-0 px-3 py-2 rounded-full bg-[#FAF7F2] border border-[#EFE8E1] text-xs text-[#1C1917] placeholder:text-[#8C827A] focus:outline-none focus:border-[#7A1C3B]"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="w-8 h-8 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white flex items-center justify-center shrink-0 transition cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );

  if (embeddedPreview) {
    return chatPanel;
  }

  return (
    <div className="fixed bottom-20 right-3 sm:right-5 z-40">
      {isOpen ? (
        chatPanel
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Givento AI Q&A Gift Assistant"
          className="group flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] text-white shadow-lg border border-white/15 transition active:scale-95 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#FBF3E4]" />
          <span className="text-xs font-bold tracking-wide">Gift Q&amp;A</span>
        </button>
      )}
    </div>
  );
}
