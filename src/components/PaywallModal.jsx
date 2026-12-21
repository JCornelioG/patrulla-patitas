import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import Icon from './Icons';
import { getPlans, purchase, restorePurchases, subscriptionMode } from '../services/subscription';

const FEATURES = [
  ['health', 'Cartilla sanitaria digital', 'vacunas, tratamientos y peso'],
  ['bellRing', 'Recordatorios de cuidados', 'antiparasitarios, vacunas, citas'],
  ['qr', 'Chapita QR para el collar', 'funciona sin la app instalada'],
  ['file', 'Flyer de búsqueda con QR', 'listo para imprimir y pegar'],
  ['paw', 'Mascotas ilimitadas', 'el plan gratis incluye 2'],
];

// Términos: en iOS el EULA estándar de Apple (exigido para suscripciones);
// en Android y web, los términos propios de la app.
const IS_IOS = Capacitor.getPlatform() === 'ios';
const TERMS_URL = IS_IOS
  ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/'
  : '/terminos.html';
const STORE_LEGAL = IS_IOS
  ? 'Suscripción con renovación automática. El cobro se hace a tu cuenta de Apple y puedes cancelarla cuando quieras desde Ajustes → tu nombre → Suscripciones, al menos 24 horas antes de la renovación.'
  : 'Suscripción con renovación automática. El cobro se hace a tu cuenta de Google Play y puedes cancelarla cuando quieras desde Google Play → Pagos y suscripciones → Suscripciones.';

export default function PaywallModal({ onClose, onPurchased }) {
  const [plans, setPlans] = useState([]);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const mode = subscriptionMode();
  const testMode = mode === 'test';
  const canBuy = mode === 'revenuecat' || testMode;

  useEffect(() => {
    getPlans().then((ps) => {
      setPlans(ps);
      setSelected(ps.find((p) => p.tag)?.id ?? ps[0]?.id ?? null);
      setLoading(false);
    });
  }, []);

  async function handle(action) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await action();
      if (result.ok) {
        onPurchased();
        onClose();
        return;
      }
      if (!result.cancelled && result.message) setMessage(result.message);
    } catch (err) {
      console.warn('Operación de suscripción no completada:', err);
      setMessage('No se pudo completar. Intenta de nuevo.');
    }
    setBusy(false);
  }

  const buy = () => selected && handle(() => purchase(plans.find((p) => p.id === selected)));
  const doRestore = () => handle(() => restorePurchases());

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Patitas Plus">
        <div className="sheet-grip" />
        <h3>Patitas Plus</h3>
        <p className="sheet-sub">
          Cuida a tu mascota antes de que se pierda. El rescate (alertas, mapa y avistamientos)
          <strong> es y será siempre gratis para todos</strong>.
        </p>

        {testMode && <p className="test-chip">Modo de prueba (solo desarrollo): la compra se simula</p>}
        {!canBuy && (
          <p className="test-chip">
            {Capacitor.isNativePlatform()
              ? 'La suscripción aún no está disponible en esta versión.'
              : 'Patitas Plus se contrata desde la app de Android o iPhone.'}
          </p>
        )}
        {canBuy && !loading && plans.length === 0 && (
          <p className="test-chip">No pudimos cargar los planes de la tienda. Revisa tu conexión e intenta de nuevo.</p>
        )}

        <ul className="paywall-features">
          {FEATURES.map(([icon, title, sub]) => (
            <li key={title}>
              <Icon name={icon} size={20} />
              <span>
                <strong>{title}</strong>
                {sub}
              </span>
            </li>
          ))}
        </ul>

        <div className="plan-row">
          {plans.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`plan-card${selected === p.id ? ' sel' : ''}`}
              onClick={() => setSelected(p.id)}
              aria-pressed={selected === p.id}
            >
              {p.tag && <span className="plan-tag">{p.tag}</span>}
              <span className="plan-title">{p.title}</span>
              <span className="plan-price">{p.price}</span>
              <span className="plan-period">{p.period}</span>
            </button>
          ))}
        </div>

        {message && (
          <p className="paywall-legal" role="alert">
            {message}
          </p>
        )}

        {canBuy && plans.length > 0 && (
          <button className="btn btn-primary btn-big" onClick={buy} disabled={busy || !selected}>
            {busy ? 'Procesando…' : 'Suscribirme'}
          </button>
        )}
        <button className="btn btn-ghost btn-big" onClick={onClose} disabled={busy}>
          Ahora no
        </button>

        <p className="paywall-legal">
          {STORE_LEGAL}
          <br />
          <a href={TERMS_URL} target="_blank" rel="noreferrer">
            Términos de uso
          </a>
          {' · '}
          <a href="/privacidad.html" target="_blank" rel="noreferrer">
            Privacidad
          </a>
          {canBuy && (
            <>
              {' · '}
              <button type="button" className="link-btn" onClick={doRestore} disabled={busy}>
                Restaurar compras
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
