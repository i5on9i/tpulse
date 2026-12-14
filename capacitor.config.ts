import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.tpulse.app',
  appName: 'TPulse',
  webDir: 'dist',
  backgroundColor: '#ffffff',
  android: { allowMixedContent: true },
};
export default config;
