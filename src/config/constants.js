// Ubicación por defecto cuando el GPS no está disponible o el usuario
// no dio permiso: Parque Kennedy, Miraflores, Lima.
export const DEFAULT_LOCATION = { lat: -12.122, lng: -77.03 };

// Radio máximo (en metros) al que llegan las notificaciones push de una
// alerta nueva. Debe coincidir con MAX_ALERT_RADIUS_M en functions/index.js.
export const MAX_ALERT_RADIUS_M = 2500;

// Contacto para reportes de contenido inapropiado (requisito de revisión
// de Apple para apps con contenido generado por usuarios).
export const SUPPORT_EMAIL = 'patitaspatrulla736@gmail.com';

// Límite de mascotas del plan gratuito (Patitas Plus: ilimitadas).
// El rescate (alertas, mapa, avistamientos) NUNCA se limita.
export const FREE_PET_LIMIT = 2;

// Interruptor de la suscripción Patitas Plus.
// true: Plus se vende con pagos reales (Google Play Billing / StoreKit vía
// RevenueCat). Sin key de RevenueCat en producción, el paywall informa que
// no está disponible y NUNCA simula una compra.
// false: sin paywall; todas las funciones quedan disponibles para todos
// (interruptor de emergencia si hubiera un problema con los pagos).
export const PLUS_ENABLED = true;
