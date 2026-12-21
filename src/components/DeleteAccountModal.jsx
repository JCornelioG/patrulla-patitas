import { useState } from 'react';
import Icon from './Icons';

// Confirmación para eliminar la cuenta y todos sus datos (requisito de
// Google Play y de la guía 5.1.1(v) del App Store).
export default function DeleteAccountModal({ onCancel, onConfirm }) {
  const [deleting, setDeleting] = useState(false);

  return (
    <div className="overlay" onClick={() => !deleting && onCancel()}>
      <div
        className="modal confirm-modal"
        onClick={(event) => event.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
      >
        <div className="sheet-grip" />
        <span className="confirm-icon danger">
          <Icon name="trash" size={24} />
        </span>
        <h3 id="delete-account-title">¿Eliminar tu cuenta?</h3>
        <p>
          Se borrarán tus mascotas, sus fotos y alertas, tu cartilla sanitaria y recordatorios, tus
          datos de contacto y la vinculación con Google o Apple. Esta acción no se puede deshacer.
        </p>
        <p className="privacy-note">
          Si tienes Patitas Plus, cancela la suscripción en Google Play o en los ajustes de Apple:
          eliminar la cuenta no detiene los cobros de la tienda.
        </p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel} disabled={deleting}>
            Cancelar
          </button>
          <button
            className="btn btn-danger"
            disabled={deleting}
            onClick={async () => {
              setDeleting(true);
              const ok = await onConfirm();
              if (!ok) setDeleting(false);
            }}
          >
            {deleting ? 'Eliminando…' : 'Sí, eliminar todo'}
          </button>
        </div>
      </div>
    </div>
  );
}
