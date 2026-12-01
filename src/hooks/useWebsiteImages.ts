'use client';

import { useEffect, useState } from 'react';
import { db, subscribeStoreUpdates } from '../lib/database';

/**
 * Subscribe to live `settings.websiteImages` updates so changes saved in Admin
 * automatically propagate across every storefront section and page.
 */
export function useWebsiteImages(initialImages?: Record<string, string>) {
  const [websiteImages, setWebsiteImages] = useState<Record<string, string>>(initialImages || {});

  useEffect(() => {
    let active = true;

    const syncImages = () => {
      db.getSettings()
        .then((settings) => {
          if (!active) return;
          if (settings?.websiteImages) {
            setWebsiteImages(settings.websiteImages);
          }
        })
        .catch(() => {
          // keep currently loaded or default images on transient network error
        });
    };

    syncImages();
    const unsub = subscribeStoreUpdates(syncImages, { pollMs: 10000 });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  return websiteImages;
}
