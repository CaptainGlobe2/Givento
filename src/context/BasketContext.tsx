'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { BasketItem, Product } from '../types';
import { CustomBouquetLine } from '../types/bouquet';
import type { CustomGiftSelectionSummary } from '../lib/customGiftConfig';
import { useAuth } from './AuthContext';
import { getAvailableStock, isProductOutOfStock } from '../lib/storeTypes';

interface BasketContextType {
  items: BasketItem[];
  isOpen: boolean;
  itemCount: number;
  subtotal: number;
  giftWrap: boolean;
  giftNote: string;
  sendAsGift: boolean;
  giftWrapFee: number;
  total: number;
  setGiftWrap: (val: boolean) => void;
  setGiftNote: (val: string) => void;
  setSendAsGift: (val: boolean) => void;
  addToBasket: (
    product: Product,
    quantity?: number,
    selectedVariants?: Record<string, string>,
    personalisationData?: Record<string, string>,
    photoUrl?: string
  ) => boolean;
  addCustomBouquetToBasket: (bouquet: CustomBouquetLine) => boolean;
  addCustomGiftToBasket: (payload: {
    key: string;
    name: string;
    description: string;
    image?: string;
    totalPrice: number;
    hasConfirmedByGivento?: boolean;
    spec: CustomGiftSelectionSummary;
    personalisation: Record<string, string>;
  }) => boolean;
  removeFromBasket: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearBasket: () => void;
  openBasket: () => void;
  closeBasket: () => void;
  buildWhatsAppMessage: () => string;
}

const BasketContext = createContext<BasketContextType | undefined>(undefined);

export function BasketProvider({ children }: { children: React.ReactNode }) {
  const { user, displayName, customerPhone, requireAuth } = useAuth();
  const [items, setItems] = useState<BasketItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftNote, setGiftNote] = useState('');
  const [sendAsGift, setSendAsGift] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const basketStorageKey = user ? `givento_basket_${user.id}` : 'givento_basket';

  const persistBasketItems = (nextItems: BasketItem[]) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(basketStorageKey, JSON.stringify(nextItems));
    } catch {
      // ignore storage error
    }
  };

  // Load saved basket from localStorage asynchronously on client mount / auth change
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (!user) {
        setItems([]);
        setIsLoaded(true);
        return;
      }
      try {
        const saved =
          localStorage.getItem(`givento_basket_${user.id}`) ||
          localStorage.getItem('givento_basket');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        } else {
          setItems([]);
        }
        const savedGift = localStorage.getItem('givento_gift_prefs');
        if (savedGift) {
          const parsed = JSON.parse(savedGift);
          setGiftWrap(!!parsed.giftWrap);
          setGiftNote(parsed.giftNote || '');
          setSendAsGift(!!parsed.sendAsGift);
        }
      } catch {
        // ignore storage error
      } finally {
        setIsLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  // Sync gift prefs after initial client load
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(
        'givento_gift_prefs',
        JSON.stringify({ giftWrap, giftNote, sendAsGift })
      );
    } catch {
      // ignore
    }
  }, [giftWrap, giftNote, sendAsGift, isLoaded]);

  // Sync live cart count to Admin Users table when signed in
  useEffect(() => {
    if (!isLoaded || !user?.email) return;
    const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
    fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: user.id,
        email: user.email,
        fullName: displayName !== 'Guest' ? displayName : undefined,
        phone: customerPhone || undefined,
        cartCount: totalCount,
      }),
    }).catch(() => {});
  }, [items, isLoaded, user, displayName, customerPhone]);

  const performAddToBasket = (
    product: Product,
    quantity = 1,
    selectedVariants?: Record<string, string>,
    personalisationData?: Record<string, string>,
    photoUrl?: string
  ) => {
    if (isProductOutOfStock(product)) return;
    const maxStock = getAvailableStock(product);

    setItems((prev) => {
      const totalInCartForProduct = prev
        .filter((i) => i.product.id === product.id)
        .reduce((sum, i) => sum + i.quantity, 0);
      const allowedAdd = Math.max(0, maxStock - totalInCartForProduct);
      if (allowedAdd <= 0) return prev;
      const addQty = Math.min(quantity, allowedAdd);

      const existingIndex = prev.findIndex(
        (i) =>
          i.product.id === product.id &&
          JSON.stringify(i.selectedVariants || {}) === JSON.stringify(selectedVariants || {}) &&
          JSON.stringify(i.personalisationData || {}) === JSON.stringify(personalisationData || {}) &&
          (i.photoUrl || '') === (photoUrl || '')
      );

      let next: BasketItem[];
      if (existingIndex > -1) {
        next = prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + addQty } : item
        );
      } else {
        const newItem: BasketItem = {
          id: `${product.id}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          product,
          quantity: addQty,
          selectedVariants,
          personalisationData,
          ...(photoUrl ? { photoUrl } : {}),
        };
        next = [...prev, newItem];
      }

      persistBasketItems(next);
      return next;
    });
  };

  const addToBasket = (
    product: Product,
    quantity = 1,
    selectedVariants?: Record<string, string>,
    personalisationData?: Record<string, string>,
    photoUrl?: string
  ): boolean => {
    if (isProductOutOfStock(product)) return false;
    return requireAuth('Sign in with your email to add items to your cart.', () => {
      performAddToBasket(product, quantity, selectedVariants, personalisationData, photoUrl);
    });
  };

  const performAddCustomBouquetToBasket = (bouquet: CustomBouquetLine) => {
    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.isCustomBouquet && i.customBouquet?.key === bouquet.key
      );

      let next: BasketItem[];
      if (existingIndex > -1) {
        next = prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        const customProduct: Product = {
          id: `bouquet-${bouquet.key}`,
          slug: 'custom-bouquet',
          name: `Your Own Bouquet (${bouquet.sheetName} sheet)`,
          realmId: 'bloom-glade',
          realmName: 'Bloom Glade',
          priceType: 'fixed',
          price: bouquet.totalPrice,
          shortDescription: bouquet.description,
          description: bouquet.description,
          images: ['/images/sunflower-bouquet.svg'],
          inStock: true,
        };

        const newItem: BasketItem = {
          id: `cb-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          product: customProduct,
          quantity: 1,
          isCustomBouquet: true,
          customBouquet: bouquet,
        };
        next = [...prev, newItem];
      }

      persistBasketItems(next);
      return next;
    });
  };

  const addCustomBouquetToBasket = (bouquet: CustomBouquetLine): boolean => {
    return requireAuth('Sign in with your email to add your custom bouquet to cart.', () => {
      performAddCustomBouquetToBasket(bouquet);
    });
  };

  const performAddCustomGiftToBasket = (payload: {
    key: string;
    name: string;
    description: string;
    image?: string;
    totalPrice: number;
    hasConfirmedByGivento?: boolean;
    spec: CustomGiftSelectionSummary;
    personalisation: Record<string, string>;
  }) => {
    setItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.customGiftSpec?.key === payload.key);
      let next: BasketItem[];
      if (existingIndex > -1) {
        next = prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        const customProduct: Product = {
          id: `custom-gift-${payload.key}`,
          slug: 'custom-gift',
          name: payload.name,
          realmId: payload.spec.giftType,
          realmName:
            payload.spec.giftType === 'bouquet'
              ? 'Custom Bouquet'
              : payload.spec.giftType === 'hamper'
              ? 'Custom Hamper'
              : 'Custom Resin',
          priceType: payload.hasConfirmedByGivento ? 'on_request' : 'fixed',
          price: payload.hasConfirmedByGivento ? null : payload.totalPrice,
          priceFrom: payload.hasConfirmedByGivento ? payload.totalPrice : undefined,
          shortDescription: payload.description,
          description: payload.description,
          images: [payload.image || '/images/sunflower-bouquet.svg'],
          inStock: true,
          isPersonalised: true,
        };
        const newItem: BasketItem = {
          id: `cg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          product: customProduct,
          quantity: 1,
          personalisationData: payload.personalisation,
          customGiftSpec: {
            ...payload.spec,
            key: payload.key,
            totalPrice: payload.totalPrice,
            hasConfirmedByGivento: payload.hasConfirmedByGivento,
          },
        };
        next = [...prev, newItem];
      }
      persistBasketItems(next);
      return next;
    });
  };

  const addCustomGiftToBasket = (payload: {
    key: string;
    name: string;
    description: string;
    image?: string;
    totalPrice: number;
    hasConfirmedByGivento?: boolean;
    spec: CustomGiftSelectionSummary;
    personalisation: Record<string, string>;
  }): boolean => {
    return requireAuth('Sign in with your email to add your custom gift to cart.', () => {
      performAddCustomGiftToBasket(payload);
    });
  };

  const removeFromBasket = (itemId: string) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== itemId);
      persistBasketItems(next);
      return next;
    });
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromBasket(itemId);
      return;
    }
    setItems((prev) => {
      const target = prev.find((i) => i.id === itemId);
      const maxStock =
        target && !target.isCustomBouquet && !target.customGiftSpec
          ? getAvailableStock(target.product)
          : 999;
      const clampedQty = maxStock > 0 ? Math.min(quantity, maxStock) : quantity;
      const next = prev.map((i) => (i.id === itemId ? { ...i, quantity: clampedQty } : i));
      persistBasketItems(next);
      return next;
    });
  };

  const clearBasket = () => {
    persistBasketItems([]);
    setItems([]);
  };

  const openBasket = () => setIsOpen(true);
  const closeBasket = () => setIsOpen(false);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const subtotal = items.reduce((sum, item) => {
    const itemPrice = item.isCustomBouquet && item.customBouquet
      ? item.customBouquet.totalPrice
      : (item.product.price ?? item.product.priceFrom ?? 0);
    return sum + itemPrice * item.quantity;
  }, 0);

  const giftWrapFee = giftWrap ? 49 : 0;
  const total = subtotal + giftWrapFee;

  const buildWhatsAppMessage = () => {
    if (items.length === 0) {
      return encodeURIComponent("Hi Givento! I'm browsing your treasures on givento.in and wanted to ask a question.");
    }

    let text = `Hello Givento! 🌸\nI'd like to place an order from givento.in:\n\n`;

    items.forEach((item, index) => {
      if (item.isCustomBouquet && item.customBouquet) {
        const lineTotal = item.customBouquet.totalPrice * item.quantity;
        text += `${index + 1}. *Your Own Bouquet* (x${item.quantity}) - ₹${lineTotal}\n`;
        text += `   • Sheet: ${item.customBouquet.sheetName}\n`;
        if (item.customBouquet.selectedSizeName) {
          text += `   • Size: ${item.customBouquet.selectedSizeName}\n`;
        }
        text += `   • Items: ${item.customBouquet.items.map((it) => `${it.quantity}x ${it.name}`).join(', ')}\n`;
        if (item.customBouquet.decorations && item.customBouquet.decorations.length > 0) {
          text += `   • Decorations: ${item.customBouquet.decorations.map((d) => d.name).join(', ')}\n`;
        }
        if (item.customBouquet.cardMessage) {
          text += `   • Handwritten Card: "${item.customBouquet.cardMessage}"\n`;
        }
        if (item.customBouquet.hasPhotos) {
          text += `   • 📷 Photo prints included: [Customer will send photos on WhatsApp]\n`;
        }
        text += `\n`;
        return;
      }

      const priceText = item.product.price
        ? `₹${item.product.price}`
        : item.product.priceFrom
        ? `From ₹${item.product.priceFrom}`
        : 'Price on Request';

      text += `${index + 1}. *${item.product.name}* (x${item.quantity}) - ${priceText}\n`;

      if (item.selectedVariants && Object.keys(item.selectedVariants).length > 0) {
        text += `   • Variant: ${Object.entries(item.selectedVariants)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ')}\n`;
      }

      if (item.personalisationData && Object.keys(item.personalisationData).length > 0) {
        text += `   • Personalisation:\n`;
        Object.entries(item.personalisationData).forEach(([k, v]) => {
          if (v) text += `     - ${k}: ${v}\n`;
        });
      }
      if (item.photoUrl) {
        text += `   • Reference Photo: ${item.photoUrl}\n`;
      }
      text += `\n`;
    });

    if (giftWrap) {
      text += `🎁 *Gift Wrapping:* Yes (+₹49, kraft paper & wax seal)\n`;
    }
    if (giftNote) {
      text += `💌 *Handwritten Gift Note:* "${giftNote}"\n`;
    }
    if (sendAsGift) {
      text += `🤫 *Direct Surprise:* Send directly to recipient (hide price invoice)\n`;
    }

    text += `\n*Estimated Total:* ₹${total}\n`;
    text += `Please let me know the availability, delivery fee, and payment details! Thank you ✨`;

    return encodeURIComponent(text);
  };

  return (
    <BasketContext.Provider
      value={{
        items,
        isOpen,
        itemCount,
        subtotal,
        giftWrap,
        giftNote,
        sendAsGift,
        giftWrapFee,
        total,
        setGiftWrap,
        setGiftNote,
        setSendAsGift,
        addToBasket,
        addCustomBouquetToBasket,
        addCustomGiftToBasket,
        removeFromBasket,
        updateQuantity,
        clearBasket,
        openBasket,
        closeBasket,
        buildWhatsAppMessage,
      }}
    >
      {children}
    </BasketContext.Provider>
  );
}

export function useBasket() {
  const context = useContext(BasketContext);
  if (!context) {
    throw new Error('useBasket must be used within a BasketProvider');
  }
  return context;
}
