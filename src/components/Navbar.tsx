'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  X,
  Heart,
  User,
  ChevronRight,
  Package,
  SlidersHorizontal,
  HelpCircle,
  Truck,
  MessageCircle,
  Calendar,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Category } from '../types';
import { CATEGORIES as DEFAULT_CATEGORIES } from '../data/sampleData';
import { db, subscribeStoreUpdates } from '../lib/database';
import {
  DEFAULT_UPCOMING_EXPO_BANNER_TEXT,
  normalizeFestivalBanner,
  resolveStoreExpos,
} from '../lib/storeTypes';
import ProfileDrawer from './ProfileDrawer';
import BrandWordmark from './BrandWordmark';
import { IS_GIFT_ASSISTANT_LIVE } from '../lib/assistantDefaults';

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  selectedGroup?: string;
  onSelectGroup?: (groupKey: string) => void;
  onOpenProfile?: () => void;
  showSearch?: boolean;
  initialCategories?: Category[];
  initialFestivalBanner?: { enabled: boolean; text: string } | null;
}

export default function Navbar({
  searchQuery = '',
  onSearchChange,
  selectedGroup = 'all',
  onSelectGroup,
  onOpenProfile,
  showSearch,
  initialCategories,
  initialFestivalBanner = null,
}: NavbarProps) {
  void selectedGroup;
  void onSelectGroup;
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Only show search bar on the Home storefront ('/') unless explicitly passed
  const isHomePage = pathname === '/';
  const shouldShowSearch = showSearch !== undefined ? showSearch : isHomePage;

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [prevSearchProp, setPrevSearchProp] = useState(searchQuery);
  const [categories, setCategories] = useState<Category[]>(
    initialCategories && initialCategories.length > 0 ? initialCategories : DEFAULT_CATEGORIES
  );
  const [festivalBanner, setFestivalBanner] = useState<{ enabled: boolean; text: string }>(() =>
    normalizeFestivalBanner(initialFestivalBanner)
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  if (searchQuery !== prevSearchProp) {
    setPrevSearchProp(searchQuery);
    setLocalSearch(searchQuery);
  }

  useEffect(() => {
    let active = true;
    const syncNavbarData = () => {
      Promise.all([db.getCategories(), db.getSettings()]).then(([cats, settings]) => {
        if (!active) return;
        if (cats && cats.length > 0) {
          setCategories(cats);
        }
        if (settings?.festivalBanner) {
          const normalized = normalizeFestivalBanner(settings.festivalBanner);
          const firstUpcoming = resolveStoreExpos(settings.expos).find(
            (ex) => ex.status === 'upcoming'
          );
          if (normalized.text === DEFAULT_UPCOMING_EXPO_BANNER_TEXT && firstUpcoming) {
            const parts = [
              `✨ Upcoming Expo: ${firstUpcoming.title}`,
              firstUpcoming.stallNumber,
              firstUpcoming.date,
            ].filter(Boolean);
            setFestivalBanner({
              enabled: normalized.enabled,
              text: `${parts.join(' · ')} — Tap for Expo details →`,
            });
          } else {
            setFestivalBanner(normalized);
          }
        }
      });
    };
    syncNavbarData();
    const unsub = subscribeStoreUpdates(syncNavbarData, { pollMs: 10000 });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (localSearch.trim()) {
      router.push(`/category/all?q=${encodeURIComponent(localSearch.trim())}`);
    } else if (onSearchChange) {
      onSearchChange('');
      router.push('/category/all');
    } else {
      router.push('/category/all');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalSearch(val);
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  const handleProfileClick = () => {
    if (onOpenProfile) {
      onOpenProfile();
    } else {
      setIsProfileOpen(true);
    }
  };

  const activeCategories = categories.filter((c) => c.isActive !== false);
  const studioLinks: Array<{
    href: string;
    label: string;
    icon: LucideIcon;
    iconClass: string;
    highlight?: boolean;
  }> = [
      {
        href: '/gift-assistant',
        label: 'AI Gift Assistant',
        icon: Sparkles,
        iconClass: 'text-[#C5A059]',
        highlight: true,
      },
      {
        href: '/login',
        label: user ? 'My Account' : 'Customer Sign In / Register',
        icon: User,
        iconClass: 'text-[#7A1C3B]',
      },
      {
        href: '/track',
        label: 'Track Order',
        icon: Package,
        iconClass: 'text-[#7A1C3B]',
      },
      {
        href: '/expos',
        label: 'Expo',
        icon: Calendar,
        iconClass: 'text-[#7A1C3B]',
      },
      {
        href: '/wishlist',
        label: 'My Wishlist',
        icon: Heart,
        iconClass: 'text-[#7A1C3B]',
      },
      {
        href: '/delivery',
        label: 'Delivery & Shipping',
        icon: Truck,
        iconClass: 'text-[#6a5b60]',
      },
      {
        href: '/faq',
        label: 'Help & FAQs',
        icon: HelpCircle,
        iconClass: 'text-[#6a5b60]',
      },
      {
        href: '/about',
        label: 'About Givento Studio',
        icon: Sparkles,
        iconClass: 'text-[#7A1C3B]',
      },
      {
        href: '/contact',
        label: 'Contact & Support',
        icon: MessageCircle,
        iconClass: 'text-[#6a5b60]',
      },
    ];

  return (
    <>
      {festivalBanner.enabled && festivalBanner.text && isHomePage && (
        <Link
          href="/expos"
          aria-label={festivalBanner.text}
          className="block bg-[#5A1230] text-[#FAF7F2] text-[11px] sm:text-xs font-medium py-1.5 border-b border-[#7A1C3B]/60 overflow-hidden givento-marquee-container no-underline"
        >
          <div className="givento-marquee-track">
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                aria-hidden={dupIdx === 1}
                className="flex shrink-0 items-center"
              >
                {[0, 1].map((repeatIdx) => (
                  <span
                    key={repeatIdx}
                    className="inline-flex items-center gap-3 pr-10 whitespace-nowrap"
                  >
                    <span>{festivalBanner.text}</span>
                    <span aria-hidden="true" className="text-[#E5B842]">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </Link>
      )}
      {/* 2. Main Header: Signature Givento Boutique Wine Header */}
      <header className="sticky top-0 z-30 bg-[#7A1C3B] text-white border-b border-[#5E132C] shadow-sm transition-all">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-2 sm:py-2.5">
          {/* Top Row: Hamburger on Left, Centered Brand Identity, Actions on Right */}
          <div className="relative flex items-center justify-between h-10 sm:h-12">
            {/* Left: Animated Morphing Hamburger Menu Button */}
            <div className="flex items-center">
              <motion.button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                aria-label={isMenuOpen ? 'Close main menu' : 'Open main menu'}
                aria-expanded={isMenuOpen}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.84 }}
                animate={
                  isMenuOpen
                    ? { scale: 0.94, backgroundColor: 'rgba(255,255,255,0.22)' }
                    : { scale: 1, backgroundColor: 'rgba(255,255,255,0)' }
                }
                transition={{ type: 'spring', stiffness: 440, damping: 24 }}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <span
                  className="relative w-5 h-4 flex flex-col justify-between items-center"
                  aria-hidden="true"
                >
                  <motion.span
                    animate={isMenuOpen ? { rotate: 45, y: 7 } : { rotate: 0, y: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    className="block w-5 h-0.5 rounded-full bg-current origin-center"
                  />
                  <motion.span
                    animate={isMenuOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
                    transition={{ duration: 0.15 }}
                    className="block w-5 h-0.5 rounded-full bg-current origin-center"
                  />
                  <motion.span
                    animate={isMenuOpen ? { rotate: -45, y: -7 } : { rotate: 0, y: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    className="block w-5 h-0.5 rounded-full bg-current origin-center"
                  />
                </span>
              </motion.button>
            </div>

            {/* Center: Bespoke Givento.in Brand Wordmark */}
            <div className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center text-center">
              <Link
                href="/"
                aria-label="Givento.in Home"
                className="inline-flex items-center no-underline"
              >
                <BrandWordmark variant="light" size="md" />
              </Link>
            </div>

            {/* Right: Profile Action */}
            <div className="flex items-center text-white">
              <motion.button
                type="button"
                onClick={handleProfileClick}
                aria-label="Open profile and studio account"
                aria-expanded={isProfileOpen}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.86 }}
                animate={
                  isProfileOpen
                    ? { rotate: 12, scale: 0.94, backgroundColor: 'rgba(255,255,255,0.18)' }
                    : { rotate: 0, scale: 1, backgroundColor: 'rgba(255,255,255,0)' }
                }
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <User className="w-5 h-5 stroke-[2]" />
                {user && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#7A1C3B]"
                  />
                )}
              </motion.button>
            </div>
          </div>

          {/* Underneath Row: Compact, Sleek Search Bar (Only shown on storefront / discovery pages) */}
          {shouldShowSearch && (
            <div className="mt-2 max-w-md sm:max-w-lg mx-auto">
              <form onSubmit={handleSearchSubmit} className="relative w-full">
                <label htmlFor="givento-search" className="sr-only">
                  Search bouquets, jewellery, frames &amp; more...
                </label>
                <div className="relative flex items-center w-full">
                  <Search className="absolute left-3.5 w-4 h-4 text-[#7A1C3B] pointer-events-none stroke-[2]" />
                  <input
                    id="givento-search"
                    type="search"
                    value={localSearch}
                    onChange={handleInputChange}
                    placeholder="Search bouquets, jewellery, gifts..."
                    autoComplete="off"
                    className="w-full h-10 border border-white/20 focus:border-white/50 rounded-full bg-white pl-10 pr-10 text-xs sm:text-sm font-body text-[#1C1917] placeholder-[#8C827A] focus:outline-none focus:ring-2 focus:ring-white/40 transition-all shadow-xs"
                  />
                  {localSearch ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLocalSearch('');
                        if (onSearchChange) onSearchChange('');
                      }}
                      className="absolute right-3 p-1 rounded-full text-[#8C827A] hover:text-[#1C1917] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      aria-label="Filter or search"
                      className="absolute right-2 w-7 h-7 rounded-full flex items-center justify-center text-[#8C827A] hover:text-[#7A1C3B] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 stroke-[2]" />
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </header>

      {/* 3. Slide-out Hamburger Menu Drawer (Mobile & Desktop) */}
      <AnimatePresence>
        {isMenuOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
              onClick={() => setIsMenuOpen(false)}
              aria-hidden="true"
            />

            {/* Drawer Panel */}
            <motion.aside
              initial={{ x: '-100%', opacity: 0.92 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '-100%', opacity: 0.88 }}
              transition={{ type: 'spring', damping: 28, stiffness: 330, mass: 0.85 }}
              className="relative w-[85vw] sm:w-full max-w-xs rounded-r-3xl sm:rounded-none bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto"
              aria-label="Navigation Menu"
            >
              {/* Header */}
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: 0.04 }}
                className="p-4 border-b border-[#EFE8E1] flex items-center justify-between bg-[#FAF7F2]"
              >
                <Link
                  href="/"
                  aria-label="Givento.in Home"
                  onClick={() => setIsMenuOpen(false)}
                  className="inline-flex items-center no-underline"
                >
                  <BrandWordmark variant="dark" size="sm" />
                </Link>
              ))}

              <hr className="my-3 border-[#EFE8E1]" />

              <span className="text-[11px] font-bold tracking-wider text-[#6a5b60] uppercase px-2 mb-2 block">
                Studio &amp; Orders
              </span>

              {IS_GIFT_ASSISTANT_LIVE && (
                <Link
                  href="/gift-assistant"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-lg text-sm font-semibold text-[#7A1C3B] bg-[#FDF6F8] hover:bg-[#F6E9EE] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C5A059]" />
                    AI Gift Assistant
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#7A1C3B]" />
                </Link>
              )}

              <Link
                href="/login"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-lg text-sm font-medium text-[#231a1d] hover:bg-[#FAF7F2] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#7A1C3B]" />
                  {user ? 'My Account' : 'Customer Sign In / Register'}
                </span>
                <ChevronRight className="w-4 h-4 text-[#9c8b91]" />
              </Link>

              <Link
                href="/track"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-lg text-sm font-medium text-[#231a1d] hover:bg-[#FAF7F2] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#7A1C3B]" />
                  Track Order
                </span>
                <ChevronRight className="w-4 h-4 text-[#9c8b91]" />
              </Link>

              <Link
                href="/wishlist"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-lg text-sm font-medium text-[#231a1d] hover:bg-[#FAF7F2] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#7A1C3B]" />
                  My Wishlist
                </span>
                <ChevronRight className="w-4 h-4 text-[#9c8b91]" />
              </Link>

              <Link
                href="/delivery"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-lg text-sm font-medium text-[#231a1d] hover:bg-[#FAF7F2] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#6a5b60]" />
                  Delivery &amp; Shipping
                </span>
                <ChevronRight className="w-4 h-4 text-[#9c8b91]" />
              </Link>

              <Link
                href="/faq"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-lg text-sm font-medium text-[#231a1d] hover:bg-[#FAF7F2] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#6a5b60]" />
                  Help &amp; FAQs
                </span>
                <ChevronRight className="w-4 h-4 text-[#9c8b91]" />
              </Link>

              <Link
                href="/about"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-lg text-sm font-medium text-[#231a1d] hover:bg-[#FAF7F2] transition-colors"
              >
                <span>About Givento Studio</span>
                <ChevronRight className="w-4 h-4 text-[#9c8b91]" />
              </Link>

                {activeCategories.map((c, idx) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: 0.06 + idx * 0.03,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <Link
                      href={`/category/${c.slug}`}
                      onClick={() => setIsMenuOpen(false)}
                      className="group w-full flex items-center justify-between p-2.5 rounded-xl text-sm font-semibold text-[#231a1d] hover:bg-[#FAF7F2] hover:text-[#7A1C3B] transition-colors text-left cursor-pointer"
                    >
                      <span>{c.name}</span>
                      <ChevronRight className="w-4 h-4 text-[#9c8b91] group-hover:text-[#7A1C3B] group-hover:translate-x-0.5 transition-all" />
                    </Link>
                  </motion.div>
                ))}

                <hr className="my-3 border-[#EFE8E1]" />

                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: 0.08 + activeCategories.length * 0.025,
                  }}
                  className="text-[11px] font-bold tracking-wider text-[#6a5b60] uppercase px-2 mb-2 block"
                >
                  Studio &amp; Orders
                </motion.span>

                {studioLinks.map((item, idx) => {
                  const IconComp = item.icon;
                  return (
                    <motion.div
                      key={item.href}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.24,
                        delay: 0.09 + (activeCategories.length + idx) * 0.025,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setIsMenuOpen(false)}
                        className={`group flex items-center justify-between p-2.5 rounded-xl text-sm transition-colors ${item.highlight
                          ? 'font-semibold text-[#7A1C3B] bg-[#FDF6F8] hover:bg-[#F6E9EE]'
                          : 'font-medium text-[#231a1d] hover:bg-[#FAF7F2] hover:text-[#7A1C3B]'
                          }`}
                      >
                        <span className="flex items-center gap-2">
                          <IconComp
                            className={`w-4 h-4 ${item.iconClass} group-hover:scale-110 transition-transform`}
                          />
                          <span>{item.label}</span>
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 group-hover:translate-x-0.5 transition-all ${item.highlight ? 'text-[#7A1C3B]' : 'text-[#9c8b91] group-hover:text-[#7A1C3B]'
                            }`}
                        />
                      </Link>
                    </motion.div>
                  );
                })}
              </div>

              {/* Footer */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: 0.24 }}
                className="p-4 border-t border-[#EFE8E1] bg-[#FAF7F2]"
              >
                <p className="text-[11px] text-[#78716C] text-center">
                  Handcrafted with love in Adirampattinam, Tamil Nadu
                </p>
              </motion.div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 4. Profile / Sign In Drawer */}
      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </>
  );
}
