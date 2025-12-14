import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pinhur.hub',
  appName: 'PINHUR Hub',
  webDir: 'dist',
  server: {
    url: 'https://7f168049-0e44-4938-a26a-6fc8ddb18eda.lovableproject.com?forceHideBadge=true',
    cleartext: true
  }
};

export default config;
