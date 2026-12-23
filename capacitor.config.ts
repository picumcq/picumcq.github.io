import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "com.sajjadalkadhem.picumcqbank",
  appName: "Sanad PICU",
  webDir: "dist",
  backgroundColor: "#f2f2f7",
  plugins: { SplashScreen: { launchShowDuration: 700, backgroundColor: "#f2f2f7", showSpinner: false } },
};
export default config;
