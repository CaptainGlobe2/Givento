'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

interface CapacitorWindow {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      App?: {
        addListener?: (
          eventName: string,
          cb: (data: { canGoBack?: boolean }) => void
        ) => Promise<{ remove: () => Promise<void> }>;
        exitApp?: () => Promise<void>;
      };
      Browser?: {
        open?: (opts: { url: string }) => Promise<void>;
      };
      SplashScreen?: {
        hide?: () => Promise<void>;
      };
    };
  };
}

export default function CapacitorAppBridge() {
  const pathname = usePathname();

  useEffect(() => {
    const cap = (window as unknown as CapacitorWindow).Capacitor;
    if (!cap?.isNativePlatform?.()) return;

    cap.Plugins?.SplashScreen?.hide?.().catch(() => {});

    let removeBackListener: (() => Promise<void>) | undefined;
    cap.Plugins?.App?.addListener?.('backButton', ({ canGoBack }) => {
      if (canGoBack && window.location.pathname !== '/') {
        window.history.back();
      } else if (pathname !== '/') {
        window.history.back();
      } else {
        cap.Plugins?.App?.exitApp?.();
      }
    }).then((handle) => {
      removeBackListener = handle?.remove;
    });

    const handleExternalClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      const anchor = target?.closest?.('a') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (
        href.startsWith('https://wa.me/') ||
        href.startsWith('https://api.whatsapp.com/') ||
        href.startsWith('https://instagram.com/') ||
        href.startsWith('https://www.instagram.com/')
      ) {
        if (cap.Plugins?.Browser?.open) {
          ev.preventDefault();
          cap.Plugins.Browser.open({ url: href }).catch(() => {
            window.location.href = href;
          });
        }
      }
    };

    document.addEventListener('click', handleExternalClick, true);
    return () => {
      document.removeEventListener('click', handleExternalClick, true);
      removeBackListener?.().catch(() => {});
    };
  }, [pathname]);

  return null;
}
