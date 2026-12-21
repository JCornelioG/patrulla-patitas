import Icon from './Icons';

// Confirmación de "Se perdió". Sin una lectura GPS real no se publica la
// alerta: caería en la ubicación por defecto (Miraflores) y avisaría a los
// vecinos equivocados.
export default function LostConfirmModal({ pet, hasLocation, locating, onRetryLocation, onCancel, onConfirm }) {
  return (
    <div className="overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Confirmar alerta">
        <div className="sheet-grip" />
        <h3>¿Se perdió {pet.name}?</h3>
        {hasLocation ? (
          <p>
            Vamos a marcar tu zona actual (aproximada) como última ubicación conocida y a notificar de
            inmediato a los vecinos con la app que estén cerca.
          </p>
        ) : (
          <p>
            {locating
              ? 'Buscando tu ubicación…'
              : 'No pudimos obtener tu ubicación. Activa la ubicación del teléfono (y el permiso para Patrulla Patitas) para publicar la alerta en la zona correcta.'}
          </p>
        )}
        <p className="privacy-note">
          <Icon name="shield" size={15} />
          Nunca compartimos tu dirección exacta, solo una zona aproximada.
        </p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>
            Cancelar
          </button>
          {hasLocation ? (
            <button className="btn btn-primary" onClick={onConfirm}>
              <Icon name="alert" size={16} />
              Activar alerta
            </button>
          ) : (
            <button className="btn btn-primary" onClick={onRetryLocation} disabled={locating}>
              {locating ? 'Buscando…' : 'Reintentar ubicación'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
