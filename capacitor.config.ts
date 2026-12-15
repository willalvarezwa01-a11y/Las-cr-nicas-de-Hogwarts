import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cronicashogwarts.pixelrpg',
  appName: 'Crónicas de Hogwarts',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0b0f19',
    allowMixedContent: false,
  },
};

export default config;
