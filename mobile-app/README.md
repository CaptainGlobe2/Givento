# Givento.in Mobile App (Capacitor Live URL Shell)

This folder is an isolated Capacitor project (`in.givento.app`) that wraps the live hosted **Givento.in** mobile storefront for **Android** and **iOS** with zero impact on Vercel Next.js builds.

## How to Get an Android APK Without Android Studio
1. Push this repo to GitHub.
2. Open your GitHub repository → **Actions** tab → **Build Givento Android APK** → click **Run workflow** (or it builds automatically on changes under `mobile-app/`).
3. When finished (~2–3 minutes), download the **`Givento-Android-APK`** artifact zip, extract `Givento-Android-App.apk`, transfer it to your phone, and install it.

## Configured Mobile Features
- **Live Storefront Sync:** Loads `https://givento.in` (override with `CAPACITOR_SERVER_URL`) so catalog/order/UI updates go live immediately.
- **Razorpay UPI Intent & WhatsApp:** `MainActivity.java` + `AndroidManifest.xml` (`<queries>`) and `ios/App/App/Info.plist` (`LSApplicationQueriesSchemes`) route `upi://`, `intent://`, `tez://`, `phonepe://`, `paytmmp://`, `bhim://`, `wa.me`, and `whatsapp://` directly to installed phone apps.
- **Offline Fallback Screen:** If opened with no internet connection, shows a branded retry page (`www/index.html`).
- **Branded App Icons & Splash:** Generated from `public/images/givento-logo.png`.

## Moving to a Separate Repo Later
Because `mobile-app/` has its own `package.json`, `capacitor.config.ts`, `android/`, and `ios/`, you can copy `mobile-app/` into its own repository (`givento-mobile`) at any time.

## Building for iPhone (App Store / TestFlight)
Compiling `mobile-app/ios/App` requires **macOS + Xcode** (or a cloud macOS runner such as Codemagic or GitHub Actions `macos-latest`).
