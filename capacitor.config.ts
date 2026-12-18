import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.choose0.popparty',
  appName: 'POP! PARTY',
  webDir: 'dist-android',
  server: {
    androidScheme: 'https',
  },
};

export default config;
