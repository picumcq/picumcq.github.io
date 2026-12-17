# PICU MCQ Bank — App

Brand-new Apple-style app (React + Vite + Capacitor) with the same question
bank data as the original website. The original site/repo is untouched.

- **PWA**: installable via Add to Home Screen (iOS Safari) / Install app
  (Android Chrome). Offline via service worker; progress in localStorage.
- **Android APK**: Capacitor project in `android/`. No local Android SDK
  needed — `.github/workflows/build-apk.yml` builds a shareable debug APK
  on GitHub Actions (artifact: `picu-mcq-bank-apk`).
- **iPhone**: no shareable install file without TestFlight ($99/yr) or
  7-day sideloading; the PWA route is the practical one.

## Develop / build
```sh
npm install
npm run dev     # local dev
npm run build   # -> dist/ (relative base: works on any GitHub Pages subpath)
npx cap sync android
```

## Publish (one-time)
Create a NEW GitHub repo, push this folder, enable GitHub Pages
(deploy `dist/`), then share the URL. See PERSONAL-APP-GUIDE.md (Arabic).
