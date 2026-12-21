import { Capacitor } from '@capacitor/core';
import { revenueCatKey, PLUS_ENTITLEMENT, isRevenueCatConfigured } from '../config/revenuecat';
import { PLUS_ENABLED } from '../config/constants';

// Estado de la suscripción Patitas Plus.
//
//  - 'revenuecat': app nativa + key de RevenueCat → compras REALES con
//    Google Play Billing (Android) o StoreKit (iOS).
//  - 'test':       SOLO en desarrollo (npm run dev). La compra se simula en
//    este dispositivo para probar el paywall. Nunca llega a una build de
//    producción (import.meta.env.DEV es false al compilar).
//  - 'unavailable': producción sin forma real de pagar (web, o app sin key
//    configurada, o la tienda no respondió). El paywall informa y no vende.
//  - 'disabled':   PLUS_ENABLED = false → sin paywall, todo disponible.
//
// REGLA DE PRODUCTO: nada del rescate (alertas, mapa, avistamientos) se
// bloquea detrás de Plus. Plus vende prevención y conveniencia.

const TEST_KEY = 'pp-plus-test';

let plus = false;
let mode = 'unavailable';
const subs = new Set();

function emit() {
  subs.forEach((cb) => cb(plus));
}

export function isPlus() {
  return plus;
}

export function subscriptionMode() {
  return mode;
}

export function onPlusChange(cb) {
  subs.add(cb);
  return () => subs.delete(cb);
}

function setFromCustomerInfo(info) {
  plus = !!info?.entitlements?.active?.[PLUS_ENTITLEMENT];
  emit();
}

// appUserId: el uid de Firebase. Así la suscripción queda asociada a la
// cuenta (y se recupera al vincular Google/Apple en otro teléfono).
export async function initSubscription(appUserId) {
  if (!PLUS_ENABLED) {
    mode = 'disabled';
    plus = true;
    emit();
    return;
  }

  if (Capacitor.isNativePlatform() && isRevenueCatConfigured()) {
    try {
      const { Purchases } = await import('@revenuecat/purchases-capacitor');
      await Purchases.configure({ apiKey: revenueCatKey(), appUserID: appUserId || undefined });
      // El listener recibe CustomerInfo directamente (antes se desestructuraba
      // { customerInfo } y el estado de Plus se perdía en cada actualización).
      await Purchases.addCustomerInfoUpdateListener((customerInfo) => setFromCustomerInfo(customerInfo));
      const { customerInfo } = await Purchases.getCustomerInfo();
      mode = 'revenuecat';
      setFromCustomerInfo(customerInfo);
      return;
    } catch (err) {
      console.warn('RevenueCat no disponible:', err);
    }
  }

  if (import.meta.env.DEV) {
    mode = 'test';
    plus = localStorage.getItem(TEST_KEY) === '1';
  } else {
    mode = 'unavailable';
    plus = false;
  }
  emit();
}

// Planes a mostrar. Con RevenueCat salen de la tienda (precio localizado por
// Google/Apple). En modo prueba (solo desarrollo) usamos precios de
// referencia. En producción sin tienda no se muestran planes.
export async function getPlans() {
  if (mode === 'revenuecat') {
    try {
      const { Purchases } = await import('@revenuecat/purchases-capacitor');
      // getOfferings() devuelve las ofertas directamente (antes se
      // desestructuraba { offerings }, siempre undefined, y se mostraban
      // precios de prueba que terminaban en una compra simulada).
      const offerings = await Purchases.getOfferings();
      const packages = offerings?.current?.availablePackages ?? [];
      return packages.map((pkg) => ({
        id: pkg.identifier,
        title: pkg.packageType === 'ANNUAL' ? 'Anual' : 'Mensual',
        price: pkg.product.priceString,
        period: pkg.packageType === 'ANNUAL' ? '/año' : '/mes',
        tag: pkg.packageType === 'ANNUAL' ? 'Mejor precio' : null,
        pkg,
      }));
    } catch (err) {
      console.warn('No se pudieron cargar las ofertas:', err);
      return [];
    }
  }
  if (mode === 'test') {
    return [
      { id: 'monthly', title: 'Mensual', price: 'S/ 9.90', period: '/mes', tag: null },
      { id: 'yearly', title: 'Anual', price: 'S/ 79.90', period: '/año', tag: 'Ahorra 33%' },
    ];
  }
  return [];
}

// Devuelve { ok, cancelled, message }.
export async function purchase(plan) {
  if (mode === 'disabled') return { ok: true };
  if (mode === 'revenuecat') {
    if (!plan?.pkg) return { ok: false, message: 'Este plan no está disponible. Intenta de nuevo.' };
    const { Purchases } = await import('@revenuecat/purchases-capacitor');
    try {
      const { customerInfo } = await Purchases.purchasePackage({ aPackage: plan.pkg });
      setFromCustomerInfo(customerInfo);
      return plus
        ? { ok: true }
        : { ok: false, message: 'El pago quedó pendiente. Te avisaremos cuando se confirme.' };
    } catch (err) {
      if (err?.userCancelled || err?.code === '1' || err?.code === 1) return { ok: false, cancelled: true };
      console.warn('Compra no completada:', err);
      return { ok: false, message: 'No se pudo completar la compra. No se realizó ningún cobro.' };
    }
  }
  if (mode === 'test') {
    localStorage.setItem(TEST_KEY, '1');
    plus = true;
    emit();
    return { ok: true };
  }
  return { ok: false, message: 'Patitas Plus se contrata desde la app de Android o iPhone.' };
}

export async function restorePurchases() {
  if (mode === 'disabled') return { ok: true };
  if (mode === 'revenuecat') {
    try {
      const { Purchases } = await import('@revenuecat/purchases-capacitor');
      const { customerInfo } = await Purchases.restorePurchases();
      setFromCustomerInfo(customerInfo);
      return plus ? { ok: true } : { ok: false, message: 'No encontramos una suscripción activa en tu cuenta de la tienda.' };
    } catch (err) {
      console.warn('No se pudo restaurar:', err);
      return { ok: false, message: 'No se pudieron restaurar las compras. Intenta de nuevo.' };
    }
  }
  if (mode === 'test') {
    plus = localStorage.getItem(TEST_KEY) === '1';
    emit();
    return { ok: plus };
  }
  return { ok: false, message: 'Patitas Plus se contrata desde la app de Android o iPhone.' };
}
