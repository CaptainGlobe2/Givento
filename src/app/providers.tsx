'use client';

import React, { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '../context/AuthContext';
import { BasketProvider } from '../context/BasketContext';
import { WishlistProvider } from '../context/WishlistContext';
import ProfileDrawer from '../components/ProfileDrawer';
import BottomNav from '../components/BottomNav';
import AuthPromptModal from '../components/AuthPromptModal';
import CustomGiftAiChat from '../components/CustomGiftAiChat';
import CapacitorAppBridge from '../components/CapacitorAppBridge';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BasketProvider>
          <WishlistProvider>
            <CapacitorAppBridge />
            {children}
            <ProfileDrawer
              isOpen={isProfileOpen}
              onClose={() => setIsProfileOpen(false)}
            />
            <BottomNav onOpenProfile={() => setIsProfileOpen(true)} />
            <CustomGiftAiChat />
            <AuthPromptModal />
          </WishlistProvider>
        </BasketProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
