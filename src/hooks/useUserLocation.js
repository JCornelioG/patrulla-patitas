import { useCallback, useEffect, useRef, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import { DEFAULT_LOCATION } from '../config/constants';

// Ubicación real del usuario vía GPS (plugin de Capacitor; en web usa
// navigator.geolocation). Mientras no haya permiso o señal, se usa la
// ubicación por defecto (Lima) solo para dibujar el mapa.
//
//  - isReal:  true cuando hay una lectura GPS real. Sin ella NO se publica
//             nada (alertas, zona de notificaciones) con DEFAULT_LOCATION.
//  - settled: true cuando el primer intento terminó (con o sin éxito), para
//             registrar el push con la zona correcta y no con la de defecto.
//  - refresh: vuelve a pedir la ubicación (p. ej. tras activar el GPS).
export function useUserLocation() {
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [isReal, setIsReal] = useState(false);
  const [accuracy, setAccuracy] = useState(null);
  const [settled, setSettled] = useState(false);
  const [locating, setLocating] = useState(true);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    setLocating(true);
    try {
      const pos = await Geolocation.getCurrentPosition({
        // El punto azul es privado y sí debe usar la mejor precisión del
        // dispositivo. El redondeo a ~100 m se aplica recién al PUBLICAR
        // una alerta o avistamiento (App.jsx), no al ubicar al usuario.
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      });
      if (alive.current) {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setAccuracy(Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null);
        setIsReal(true);
      }
    } catch {
      // Sin permiso o sin señal: seguimos con la ubicación por defecto.
    } finally {
      if (alive.current) {
        setSettled(true);
        setLocating(false);
      }
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    refresh();
    return () => {
      alive.current = false;
    };
  }, [refresh]);

  return { location, isReal, accuracy, settled, locating, refresh };
}
