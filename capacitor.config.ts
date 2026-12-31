import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.salikworks.khatabol',
  appName: 'KhataPro',
  webDir: 'dist',
  plugins: {
    StatusBar: { overlaysWebView: false, backgroundColor: '#1B5E20', style: 'LIGHT' },
    SplashScreen: { launchShowDuration: 1500, launchAutoHide: true, backgroundColor: '#F7F6F2', showSpinner: false }
  }
};

export default config;
