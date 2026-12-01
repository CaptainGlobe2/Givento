import { Product } from '../types';

export interface AiQnaOption {
  id: string;
  label: string;
  nextNodeId?: string;
  answerText?: string;
  filterCategorySlug?: string;
  filterKeywords?: string[];
  minPrice?: number;
  maxPrice?: number;
  requirePersonalised?: boolean;
  showRecommendations?: boolean;
  whatsappPrompt?: string;
}

export interface AiQnaNode {
  id: string;
  question: string;
  helperText?: string;
  options: AiQnaOption[];
}

export interface QnaPreferenceState {
  categorySlugs: string[];
  keywords: string[];
  minPrice?: number;
  maxPrice?: number;
  requirePersonalised?: boolean;
  selectedLabels: string[];
}

export const DEFAULT_AI_QNA_TITLE = 'Givento Gift Assistant';
export const DEFAULT_AI_QNA_SUBTITLE = 'Pick an option below to find the right craft or answer';

export const DEFAULT_AI_QNA_NODES: AiQnaNode[] = [
  {
    id: 'start',
    question: 'Hi! What would you like help with today?',
    helperText: 'Click an option below and your next questions will adapt automatically.',
    options: [
      {
        id: 'opt-bouquet',
        label: '💐 Forever / Crochet Bouquets',
        nextNodeId: 'bouquet-style',
        filterCategorySlug: 'bouquets',
        filterKeywords: ['bouquet', 'sunflower', 'rose', 'lily', 'crochet'],
      },
      {
        id: 'opt-frames',
        label: '💍 Nikah & Personalised Frames',
        nextNodeId: 'frame-style',
        filterCategorySlug: 'keepsakes',
        filterKeywords: ['nikah', 'frame', 'wedding', 'vows', 'calendar'],
      },
      {
        id: 'opt-hamper',
        label: '🎁 Custom Gift Hampers',
        nextNodeId: 'hamper-for',
        filterCategorySlug: 'hampers',
        filterKeywords: ['hamper', 'gift', 'box', 'combo'],
      },
      {
        id: 'opt-jewellery',
        label: '✨ Anti-Tarnish Jewellery',
        nextNodeId: 'jewellery-type',
        filterCategorySlug: 'jewellery',
        filterKeywords: ['bracelet', 'earring', 'necklace', 'jewellery', 'pendant'],
      },
      {
        id: 'opt-resin',
        label: '🪵 Resin Keychains & Keepsakes',
        nextNodeId: 'budget',
        filterCategorySlug: 'resin',
        filterKeywords: ['resin', 'keychain', 'floral', 'preserved'],
      },
      {
        id: 'opt-help',
        label: '❓ Delivery, Pricing & Studio Help',
        nextNodeId: 'studio-help',
      },
    ],
  },
  {
    id: 'bouquet-style',
    question: 'What kind of bouquet are you looking for?',
    options: [
      {
        id: 'opt-bq-sunflower',
        label: '🌻 Sunflower / Floral Stem Bouquet',
        nextNodeId: 'budget',
        filterKeywords: ['sunflower', 'daisy', 'lily', 'tulip'],
      },
      {
        id: 'opt-bq-rose',
        label: '🌹 Romantic Rose Bouquet',
        nextNodeId: 'budget',
        filterKeywords: ['rose', 'red', 'valentine', 'love'],
      },
      {
        id: 'opt-bq-mini',
        label: '🎀 Budget Mini / Desk Bouquet',
        nextNodeId: 'budget',
        filterKeywords: ['mini', 'single', 'pot', 'desk'],
        maxPrice: 499,
      },
      {
        id: 'opt-bq-custom',
        label: '✨ Build Your Own Custom Bouquet',
        answerText:
          'You can handpick stems, wrapping sheet, ribbon & message directly in our Custom Bouquet Studio! I can also shortlist ready bouquets within your budget.',
        nextNodeId: 'budget',
      },
    ],
  },
  {
    id: 'frame-style',
    question: 'Which keepsake / frame occasion fits best?',
    options: [
      {
        id: 'opt-fr-nikah',
        label: '🕌 Nikah / Nikkah Nama Frame',
        nextNodeId: 'personalise',
        filterKeywords: ['nikah', 'wedding', 'ayat', 'couple'],
      },
      {
        id: 'opt-fr-anniv',
        label: '💑 Anniversary / Couple Keepsake',
        nextNodeId: 'personalise',
        filterKeywords: ['anniversary', 'calendar', 'couple', 'love', 'photo'],
      },
      {
        id: 'opt-fr-birthday',
        label: '🎂 Birthday / Friend Memory Frame',
        nextNodeId: 'budget',
        filterKeywords: ['birthday', 'frame', 'memory', 'friend'],
      },
    ],
  },
  {
    id: 'hamper-for',
    question: 'Who is this custom gift hamper curated for?',
    options: [
      {
        id: 'opt-hm-her',
        label: '👩 Gift for Her / Sister / Bestie',
        nextNodeId: 'budget',
        filterKeywords: ['her', 'hamper', 'scrunchies', 'bracelet', 'chocolate'],
      },
      {
        id: 'opt-hm-him',
        label: '👨 Gift for Him / Husband / Brother',
        nextNodeId: 'budget',
        filterKeywords: ['him', 'wallet', 'keychain', 'hamper'],
      },
      {
        id: 'opt-hm-wedding',
        label: '🎉 Wedding / Bulk Return Favours',
        answerText:
          'We craft custom bulk favours for Nikah, Engagement, Birthday & Haldi celebrations with custom tags!',
        showRecommendations: true,
        whatsappPrompt: 'Hi Givento! I would like bulk gifting / return favour pricing.',
      },
    ],
  },
  {
    id: 'jewellery-type',
    question: 'Which jewellery piece catches your eye?',
    options: [
      {
        id: 'opt-jw-bracelet',
        label: '💫 Bracelets & Bangles',
        nextNodeId: 'budget',
        filterKeywords: ['bracelet', 'tennis', 'bangle', 'chain'],
      },
      {
        id: 'opt-jw-earrings',
        label: '🌸 Earrings & Studs',
        nextNodeId: 'budget',
        filterKeywords: ['earring', 'jhumka', 'hoop', 'stud'],
      },
      {
        id: 'opt-jw-set',
        label: '💎 Pendant & Layered Necklaces',
        nextNodeId: 'budget',
        filterKeywords: ['necklace', 'pendant', 'chain', 'locket'],
      },
    ],
  },
  {
    id: 'budget',
    question: 'What is your preferred budget range?',
    options: [
      {
        id: 'opt-b-399',
        label: '💰 Under ₹399',
        minPrice: 0,
        maxPrice: 399,
        nextNodeId: 'personalise',
      },
      {
        id: 'opt-b-799',
        label: '🎀 ₹400 – ₹799',
        minPrice: 400,
        maxPrice: 799,
        nextNodeId: 'personalise',
      },
      {
        id: 'opt-b-1499',
        label: '✨ ₹800 – ₹1,499',
        minPrice: 800,
        maxPrice: 1499,
        nextNodeId: 'personalise',
      },
      {
        id: 'opt-b-any',
        label: '👑 ₹1,500+ / Any Budget',
        minPrice: 0,
        nextNodeId: 'personalise',
      },
    ],
  },
  {
    id: 'personalise',
    question: 'Would you like names, dates, or a custom gift message included?',
    options: [
      {
        id: 'opt-p-yes',
        label: '✍️ Yes — Custom / Personalised',
        requirePersonalised: true,
        showRecommendations: true,
        answerText: 'Here are the best handcrafted picks matching your exact preferences & customisation choice:',
      },
      {
        id: 'opt-p-no',
        label: '⚡ Quick Gift (All Matching Picks)',
        requirePersonalised: false,
        showRecommendations: true,
        answerText: 'Here are top studio picks curated from your selections:',
      },
    ],
  },
  {
    id: 'studio-help',
    question: 'Choose a topic for instant studio details:',
    options: [
      {
        id: 'opt-help-delivery',
        label: '🚚 Delivery Time & Shipping Charges',
        answerText:
          'We dispatch handcrafted orders within 24–48 hours from Adirampattinam! Adirampattinam Local ₹30 (Free over ₹499), Tamil Nadu Express ₹50 (Free over ₹899), Pan-India ₹70 (Free over ₹999), and Studio Direct Pickup is Free.',
      },
      {
        id: 'opt-help-custom',
        label: '✍️ How Customisation & Notes Work',
        answerText:
          'For personalised products, enable Custom Notes or enter your names, dates, and gift card message right on the product page before adding to cart. Our artisans send proof updates via WhatsApp when needed!',
      },
      {
        id: 'opt-help-track',
        label: '📦 Track My Order',
        answerText:
          'Visit the Track Order page from the bottom bar and enter your Order ID (e.g. GVN-512093) or phone number to see live crafting & courier status.',
      },
      {
        id: 'opt-help-wa',
        label: '💬 Chat Directly on WhatsApp',
        answerText: 'You can chat directly with our craft desk anytime at +91 93440 13255.',
        whatsappPrompt: 'Hello Givento! I have a question before placing my order.',
      },
    ],
  },
];

export function filterProductsByPreferences(
  products: Product[],
  prefs: QnaPreferenceState,
  limit = 4
): Product[] {
  const candidates = products.filter((p) => p.isAiRecommendable !== false && p.inStock !== false);
  const scored = candidates.map((p) => {
    let score = p.featured ? 2 : 0;
    const catText = `${p.categoryId || ''} ${p.categoryName || ''} ${p.realmId || ''} ${p.realmName || ''} ${p.artCategory || ''}`.toLowerCase();
    const searchText = `${p.name} ${p.shortDescription} ${p.description} ${catText}`.toLowerCase();
    const effectivePrice = Number(p.price ?? p.priceFrom ?? 0);

    if (prefs.categorySlugs.length > 0) {
      const catHit = prefs.categorySlugs.some((slug) => catText.includes(slug.toLowerCase()));
      score += catHit ? 10 : -3;
    }

    if (prefs.keywords.length > 0) {
      let kwHits = 0;
      for (const kw of prefs.keywords) {
        if (searchText.includes(kw.toLowerCase())) kwHits += 1;
      }
      score += kwHits * 4;
    }

    if (prefs.minPrice !== undefined && effectivePrice > 0 && effectivePrice < prefs.minPrice) {
      score -= 4;
    }
    if (prefs.maxPrice !== undefined && effectivePrice > prefs.maxPrice) {
      score -= 6;
    } else if (prefs.maxPrice !== undefined && effectivePrice > 0 && effectivePrice <= prefs.maxPrice) {
      score += 3;
    }

    if (prefs.requirePersonalised && p.isPersonalised) {
      score += 5;
    }

    return { product: p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const positive = scored.filter((s) => s.score > 0).map((s) => s.product);
  if (positive.length > 0) return positive.slice(0, limit);
  return candidates.slice(0, limit);
}

export function answerFreeTextQuery(
  rawQuery: string,
  products: Product[]
): { reply: string; matchedProducts: Product[]; whatsappPrompt?: string } {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      reply: 'Please select an option above or type a craft name, occasion, or budget (e.g. "sunflower under 500").',
      matchedProducts: [],
    };
  }

  if (q.includes('delivery') || q.includes('shipping') || q.includes('charge') || q.includes('fee')) {
    return {
      reply:
        'Adirampattinam Local delivery is ₹30 (Free above ₹499), Tamil Nadu Express ₹50 (Free above ₹899), Pan-India Courier ₹70 (Free above ₹999), and Studio Pickup is Free.',
      matchedProducts: [],
    };
  }

  if (q.includes('track') || q.includes('order status')) {
    return {
      reply:
        'Open the Orders / Track tab from the bottom navigation and enter your Order ID or phone number for live workshop & courier updates.',
      matchedProducts: [],
    };
  }

  if (q.includes('whatsapp') || q.includes('contact') || q.includes('call') || q.includes('bulk')) {
    return {
      reply: 'Reach our studio directly on WhatsApp (+91 93440 13255) for custom/bulk assistance.',
      matchedProducts: [],
      whatsappPrompt: `Hello Givento! ${rawQuery.trim()}`,
    };
  }

  const priceMatch = q.match(/(?:under|below|max|₹|rs\.?)\s*(\d{2,5})/i);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : undefined;
  const tokens = q
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['under', 'below', 'gift', 'need', 'want', 'for', 'with', 'show'].includes(w));

  const matched = filterProductsByPreferences(
    products,
    {
      categorySlugs: [],
      keywords: tokens,
      maxPrice,
      selectedLabels: [],
    },
    4
  );

  if (matched.length > 0) {
    return {
      reply: `Here are the top crafts matching "${rawQuery.trim()}":`,
      matchedProducts: matched,
    };
  }

  return {
    reply: 'Here are some popular studio creations, or pick a Q&A option above to narrow down your preferences:',
    matchedProducts: products.filter((p) => p.inStock !== false).slice(0, 3),
  };
}
