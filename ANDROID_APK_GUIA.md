# Guía para compilar Crónicas de Hogwarts en APK (Android)

El proyecto ya está configurado con **Capacitor** (`capacitor.config.ts`) y como **PWA instalable** (`vite-plugin-pwa` + íconos 192x192, 512x512 y maskable). Tienes dos formas rápidas de generar tu APK:

## Opción 1: APK nativo con Capacitor + Android Studio (Recomendado)
1. Instala **Node.js** y **Android Studio** (con Android SDK) en tu PC.
2. Descarga o clona este proyecto y ejecuta en la terminal:
   ```bash
   npm install
   npm run build
   npx cap add android
   npx cap sync android
   npx cap open android
   ```
3. En **Android Studio**, espera a que termine Gradle y ve a:
   `Build > Build Bundle(s) / APK(s) > Build APK(s)`.
4. También puedes generarlo directo por terminal dentro de la carpeta `android/`:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   Tu APK quedará en `android/app/build/outputs/apk/debug/app-debug.apk`.

## Opción 2: APK directo desde la web publicada (PWABuilder)
1. Publica la app desde AI Studio (botón **Publish / Deploy**).
2. Entra a **pwabuilder.com**, pega la URL publicada y elige **Package for Stores > Android**.
3. Descarga el archivo `.apk` listo para instalar en cualquier celular Android.
