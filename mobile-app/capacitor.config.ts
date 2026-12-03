import type { CapacitorConfig } from '@capacitor/cli';

const liveUrl = (process.env.CAPACITOR_SERVER_URL || 'https://givento.in').trim();
const isHttp = liveUrl.startsWith('http://');

const config: CapacitorConfig = {
  appId: 'in.givento.app',
  appName: 'Givento',
  webDir: 'www',
  server: {
    url: liveUrl,
    cleartext: isHttp,
    allowNavigation: [
      'givento.in',
      '*.givento.in',
      'checkout.razorpay.com',
      'api.razorpay.com',
      '*.razorpay.com',
      '*.supabase.co',
    ],
  },
  android: {
    allowMixedContent: isHttp,
    backgroundColor: '#FAF7F2',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#FAF7F2',
    allowsLinkPreview: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1200,
      backgroundColor: '#FAF7F2',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#FAF7F2',
    },
  },
};

export default config;
