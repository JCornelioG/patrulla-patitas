# 🤖 Runbook: publicar Patrulla Patitas en Google Play

El proyecto Android ya está generado y configurado en el repo: permisos declarados, íconos adaptativos y splash, firma para CI, `versionCode` automático y workflow `android-playstore` en `codemagic.yaml`. Android es **más simple que iOS**: no necesitas Mac para nada y el push no requiere APNs.

Este documento cubre lo que solo tú puedes hacer (cuentas y claves). Los pasos de Firebase y RevenueCat asumen que ya hiciste (o harás) los de [APPSTORE.md](APPSTORE.md) — ambas plataformas comparten proyecto Firebase y proyecto RevenueCat.

## Resumen de cuentas y costos

| Servicio | Costo | Para qué |
|---|---|---|
| Google Play Console | **US$ 25 una sola vez** | Publicar en Play Store |
| Firebase / Codemagic / GitHub | Ya cubiertos por el plan de iOS | Compartidos entre plataformas |

## Valores a reemplazar (además de los de APPSTORE.md)

| Dónde | Qué va ahí |
|---|---|
| `src/config/revenuecat.js` → `REVENUECAT_ANDROID_KEY` | API key pública Android de RevenueCat (`goog_...`) |
| Variable `GOOGLE_SERVICES_JSON` en Codemagic | `google-services.json` real en base64 (paso 1) |
| Keystore `patrulla_keystore` en Codemagic | Clave de firma Android (paso 4) |

---

## Paso 1 — Firebase: agregar la app Android (~10 min)

1. En tu proyecto Firebase (el mismo de iOS) → **Agregar app → Android**, package name exacto: `com.patrullapatitas.app`.
2. Descarga **google-services.json**. No hace falta tocar gradle: el proyecto ya detecta el archivo automáticamente si está en `android/app/`, y en CI se inyecta desde la variable segura.
3. Push en Android: no requiere nada más, FCM funciona directo (sin APNs ni claves extra). Las Cloud Functions que ya escribimos notifican a iOS y Android por igual.
4. **"Continuar con Google" en Android** (vinculación de cuenta): en la consola de Firebase → Configuración del proyecto → tu app Android → agrega las huellas **SHA-1 y SHA-256** del keystore de firma (Codemagic las muestra en Code signing identities, o con `keytool -list -v -keystore tu.keystore`). Luego vuelve a descargar `google-services.json` y reemplaza el de `android/app/`.

## Paso 2 — Cuenta de Google Play Console (~1–2 días por verificación)

1. Entra a <https://play.google.com/console> y paga la inscripción (US$ 25 único).
2. Verifica tu identidad (DNI/pasaporte). Google puede tardar un par de días.
3. **Importante si es cuenta personal nueva**: Google exige que la app pase una **prueba cerrada con al menos 12 testers durante 14 días continuos** antes de poder publicar en producción. Planifícalo: recluta 12+ amigos/familiares con Android desde el inicio.
4. Crea la app: nombre **Patrulla Patitas**, idioma español (Latinoamérica), tipo App, gratis.

## Paso 3 — Suscripción Patitas Plus en Play (~1 h + pruebas)

> La app ya NO simula compras en producción (Fase 13). Mientras no pegues la key `goog_`, el paywall de la build de Play dice "La suscripción aún no está disponible" y no cobra ni regala nada. Para vender de verdad tienes que completar todo este paso.

0. **Requisitos previos**: (a) en Play Console → Configuración → **Perfil de pagos**, crea/vincula tu perfil de comerciante (sin él no se pueden crear productos pagados); (b) sube a la prueba interna un AAB que ya incluya RevenueCat (cualquier build de este repo lo incluye: agrega el permiso de Billing). Google no deja crear suscripciones hasta que exista un AAB con Billing.
1. Play Console → tu app → **Productos → Suscripciones** → crea la suscripción `pp_plus` con dos **base plans**: `monthly` (S/ 9.90) y `yearly` (S/ 79.90). Igual que Apple, Google convierte el precio a la moneda de cada país automáticamente (y puedes ajustar por país).
2. En **RevenueCat** (mismo proyecto del paso iOS): agrega la app **Play Store** con el package `com.patrullapatitas.app`. Te pedirá una **cuenta de servicio de Google Cloud** con acceso a la API de Play (RevenueCat tiene guía paso a paso en su consola; es un JSON que subes una vez).
3. Vincula los productos de Play al entitlement `plus` (el mismo) y agrégalos a la Offering default.
4. Copia la API key pública Android (`goog_...`) → pégala en `src/config/revenuecat.js`. El paywall detecta la plataforma solo.
5. Comisión de Google: 15 % en el primer US$ 1M/año (automático, no hay que inscribirse como con Apple).
6. **Probar el cobro sin pagar**: Play Console → Configuración → **Pruebas de licencia** → agrega tu correo y el de tus testers. Instala la build de prueba interna/cerrada, compra Plus (Google muestra "Pedido de prueba", no cobra) y verifica: se desbloquea la cartilla, "Restaurar compras" funciona tras reinstalar, y en RevenueCat → Customers aparece la compra. En pruebas, la suscripción mensual se renueva cada 5 minutos.
7. Haz un build nuevo en Codemagic después de pegar la key (la key va compilada en la app).

## Paso 4 — Codemagic: compilar y subir (~20 min)

1. **Keystore de firma**: Codemagic → Teams → **Code signing identities → Android keystores** → "Generate new keystore" (o sube uno propio) y nómbralo exactamente **`patrulla_keystore`**. ⚠️ Descarga una copia y guárdala con sus contraseñas: con Play App Signing, Google custodia la clave final, pero esta clave de subida es tuya.
2. ~~Variable `GOOGLE_SERVICES_JSON`~~ — **ya no es necesaria**: el `google-services.json` real está commiteado en `android/app/`. (Sigue soportada como override opcional.)
3. **Cuenta de servicio para publicar**: Play Console → Setup → **API access** → crea/vincula una cuenta de servicio de Google Cloud con rol "Release manager". Descarga su JSON y guárdalo como variable segura **`GCLOUD_SERVICE_ACCOUNT_CREDENTIALS`** (grupo `google_play`). *(La primera subida de AAB debe ser manual en la consola para "estrenar" la app; desde la segunda, publica el CI.)*
4. **Start new build** → workflow `android-playstore`: compila el AAB firmado y lo sube al track **internal**.

## Paso 5 — Completar la ficha (~1 h)

1. **Capturas**: desde cualquier teléfono Android con la build interna instalada (o un emulador de Android Studio). Mínimo 2 de teléfono; recomendado: feed, detalle con mapa, final feliz, paywall.
2. **Gráficos listos en el repo** (carpeta `store/`, regenerables con `node scripts/generate-store-assets.mjs`):
   - `store/icon-512.png` → ícono de la ficha
   - `store/feature-graphic.png` → gráfico destacado 1024×500
3. **Textos listos para pegar**:
   - **Nombre**: Patrulla Patitas
   - **Descripción corta** (máx. 80): `Alerta a tus vecinos si tu mascota se pierde y sigue su rastro en el mapa.`
   - **Descripción completa**:
     > ¿Se perdió tu mascota? Con Patrulla Patitas no la buscas en soledad: activa la alerta y los vecinos cercanos la reciben al instante en su teléfono. Cada avistamiento se marca en el mapa y forma un rastro en tiempo real que guía a tu familia hasta ella.
     >
     > 🚨 UN BOTÓN, TODOS ALERTA
     > Presiona "SE PERDIÓ" y la guardia ciudadana de tu zona recibe la alerta con la foto, las señas y la zona aproximada. El radio de búsqueda se expande automáticamente mientras no aparezca.
     >
     > 👀 CADA OJO SUMA
     > ¿Viste una mascota perdida? Toca "¡Lo vi aquí!" y marca el punto en el mapa. Su rastro de avistamientos se actualiza en vivo para todos.
     >
     > 📄 HERRAMIENTAS DE RESCATE GRATIS
     > Flyer de búsqueda imprimible, notificaciones de mascotas perdidas cerca de ti y final feliz para agradecer a quienes ayudaron. El rescate es y será siempre gratis.
     >
     > 🛡️ PRIVACIDAD PRIMERO
     > Nunca publicamos direcciones exactas: solo zonas aproximadas. Sin registro ni contraseñas.
     >
     > ✨ PATITAS PLUS (opcional)
     > Cartilla sanitaria digital, recordatorios de vacunas y cuidados, chapita QR para el collar y mascotas ilimitadas. Tu suscripción mantiene el rescate gratis para todo el barrio.
     >
     > Hecho con 💛 para las mascotas del Perú.
4. **Data Safety** (Play Console → App content → Data safety) — declara exactamente:
   - **Ubicación → Precisa** (y también Aproximada): recolectada, NO compartida, fines "Funcionalidad de la app". Opcional (el usuario puede negar el permiso). ⚠️ Antes esta guía decía solo "Aproximada", pero Google define aproximada como un área de 3 km² o más; la app pide `ACCESS_FINE_LOCATION` y guarda zonas redondeadas a ~100 m, así que cuenta como **precisa**.
   - **Fotos**: recolectadas (fotos de mascotas), no compartidas, funcionalidad.
   - **Información personal → Nombre y teléfono**: opcionales, ingresados por el usuario, visibles para otros solo mientras su mascota tiene una alerta activa, funcionalidad.
   - **Información personal → Correo electrónico**: opcional, solo si el usuario vincula su cuenta de Google/Apple; fines "Administración de la cuenta".
   - **ID de la app, el dispositivo u otros → ID de usuario y del dispositivo**: identificador anónimo de Firebase/RevenueCat y token de notificaciones (FCM); funcionalidad y administración de la cuenta.
   - **Información financiera → Historial de compras**: recolectado (suscripción), funcionalidad.
   - Datos cifrados en tránsito: sí. Los usuarios pueden pedir que se borren sus datos: sí.
   - **URL de eliminación de cuenta** (App content → Eliminación de datos/cuenta): `https://patrulla-patitas.web.app/eliminar-cuenta.html`. Dentro de la app: Mis mascotas → Eliminar mi cuenta.
5. **Clasificación de contenido** (cuestionario IARC): app utilitaria, sin violencia/apuestas → apto para todos.
6. **Política de privacidad**: la misma URL pública del paso iOS.
7. Declaraciones restantes: sin anuncios; público objetivo 13+; no es app de noticias ni COVID.
8. **Fotos y videos**: la app usa el selector de fotos del sistema para que el
   usuario elija una imagen puntual de su mascota. No declarar acceso amplio a
   la galería; el manifiesto no solicita `READ_MEDIA_IMAGES` ni
   `READ_EXTERNAL_STORAGE`.

## Paso 6 — Testing y producción

1. **Internal testing** (hasta 100 testers por correo): valida push, GPS, cámara y la compra sandbox con "testers de licencia" (Play Console → Setup → License testing — las compras no se cobran).
2. **Closed testing**: promociona la build e invita a tus 12+ testers → deja correr los **14 días** (requisito de cuentas personales nuevas).
3. Solicita acceso a **producción**, completa el cuestionario y publica. La revisión de Google suele tardar de horas a ~2 días.

## Diferencias clave vs. App Store (para tu tranquilidad)

- **No necesitas Mac ni TestFlight**: el AAB se compila en Linux (Codemagic) o incluso en esta PC si instalas Android Studio.
- **Sin APNs**: el push ya funciona con solo el `google-services.json`.
- **La espera grande es la prueba cerrada de 14 días**, no la revisión. Empieza a reclutar testers hoy.
- **Guarda el keystore**: perderlo es recuperable con Play App Signing, pero es trámite. Cópialo en un lugar seguro.

## Después del lanzamiento

- Los comentarios `FUTURO:` del código aplican igual en Android (chapita física, insignias, i18n, veterinarias).
- Monitoreo: Play Console (ANRs/crashes, reseñas) + Firebase + RevenueCat (ingresos de ambas tiendas unificados).
