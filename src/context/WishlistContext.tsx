'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../types';
import { useAuth } from './AuthContext';

interface WishlistContextType {
  wishlist: Product[];
  wishlistCount: number;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (product: Product) => boolean;
  addToWishlist: (product: Product) => boolean;
  removeFromWishlist: (productId: string) => void;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user, displayName, customerPhone, requireAuth } = useAuth();
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const storageKey = user ? `givento_wishlist_${user.id}` : 'givento_wishlist';

  const persistWishlist = (next: Product[]) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (!user) {
        setWishlist([]);
        setIsLoaded(true);
        return;
      }
      try {
        const saved =
          localStorage.getItem(`givento_wishlist_${user.id}`) ||
          localStorage.getItem('givento_wishlist');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setWishlist(parsed);
            setIsLoaded(true);
            return;
          }
        }
        setWishlist([]);
      } catch {
        setWishlist([]);
      } finally {
        setIsLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  // Sync live wishlist count to Admin Users table when signed in
  useEffect(() => {
    if (!isLoaded || !user?.email) return;
    fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: user.id,
        email: user.email,
        fullName: displayName !== 'Guest' ? displayName : undefined,
        phone: customerPhone || undefined,
        wishlistCount: wishlist.length,
      }),
    }).catch(() => {});
  }, [wishlist, isLoaded, user, displayName, customerPhone]);

  const isInWishlist = (productId: string) => {
    if (!user) return false;
    return wishlist.some((p) => p.id === productId);
  };

  const performToggle = (product: Product) => {
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      const next = exists ? prev.filter((p) => p.id !== product.id) : [...prev, product];
      persistWishlist(next);
      return next;
    });
  };

  const performAdd = (product: Product) => {
    setWishlist((prev) => {
      if (prev.some((p) => p.id === product.id)) return prev;
      const next = [...prev, product];
      persistWishlist(next);
      return next;
    });
  };

  const toggleWishlist = (product: Product): boolean => {
    return requireAuth('Sign in with your email to save gifts to your wishlist.', () => {
      performToggle(product);
    });
  };

  const addToWishlist = (product: Product): boolean => {
    return requireAuth('Sign in with your email to save gifts to your wishlist.', () => {
      performAdd(product);
    });
  };

  const removeFromWishlist = (productId: string) => {
    setWishlist((prev) => {
      const next = prev.filter((p) => p.id !== productId);
      persistWishlist(next);
      return next;
    });
  };

  const clearWishlist = () => {
    persistWishlist([]);
    setWishlist([]);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: user ? wishlist.length : 0,
        isInWishlist,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    return {
      wishlist: [],
      wishlistCount: 0,
      isInWishlist: () => false,
      toggleWishlist: () => false,
      addToWishlist: () => false,
      removeFromWishlist: () => {},
      clearWishlist: () => {},
    };
  }
  return context;
}
