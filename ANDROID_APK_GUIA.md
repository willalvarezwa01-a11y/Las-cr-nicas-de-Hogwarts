# Cómo generar tu APK directo en GitHub (sin instalar Android Studio)

El repositorio ya incluye el flujo automático en `.github/workflows/build-apk.yml`, configurado con **Capacitor**, **Node 24**, **Java 21**, el escudo de Hogwarts como ícono y compilación automática con Gradle.

## Pasos para obtener tu APK

1. **Sube este proyecto a un repositorio en GitHub**
   - Si estás en AI Studio, usa el botón de exportar/conectar a GitHub (o descarga el ZIP y súbelo a un repositorio nuevo en `github.com`).
   - Asegúrate de que la carpeta oculta `.github/workflows/build-apk.yml` esté incluida en tu repositorio.

2. **Ejecuta o revisa GitHub Actions**
   - Entra a tu repositorio en GitHub y abre la pestaña **Actions** (en el menú superior).
   - Verás el workflow **Compilar APK Android (Crónicas de Hogwarts)** corriendo automáticamente al hacer `push` a `main` o `master` (también puedes darle clic al botón **Run workflow** para lanzarlo manualmente).

3. **Descarga e instala el APK**
   - Cuando termine con palomita verde (tarda aprox. 2–3 minutos), entra a la ejecución.
   - Baja hasta la sección **Artifacts** y descarga **`Cronicas-de-Hogwarts-APK`**.
   - Descomprime el ZIP para sacar `Cronicas-de-Hogwarts-firmado.apk` (o `app-debug.apk`), pásalo a tu celular Android y ábrelo para instalarlo.

---

## Opción alternativa (sin GitHub): Android Studio en PC
Si prefieres compilar en tu propia PC con **Node.js 24+** y **Android Studio**:
```bash
npm install --legacy-peer-deps
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
Luego en Android Studio: `Build > Build Bundle(s) / APK(s) > Build APK(s)`.
