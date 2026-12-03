import { useCallback, useEffect, useState } from 'react';
import type { TourId } from '../types';
import { hasSeenTour, markTourSeen } from '../storage';

/**
 * Controla a exibição de um guia.
 * - Abre automaticamente (e de forma obrigatória) na primeira vez que o usuário usa a tela,
 *   conforme o registro salvo no backend.
 * - Depois pode ser reaberto a qualquer momento via `openTour`.
 */
export function useTour(tourId: TourId | null, ready: boolean) {
  const [isOpen, setIsOpen] = useState(false);
  const [mandatory, setMandatory] = useState(false);

  useEffect(() => {
    if (!ready || !tourId) return;
    let cancelled = false;
    let timeout: number | undefined;

    hasSeenTour(tourId).then((seen) => {
      if (cancelled || seen) return;
      // Espera o layout estabilizar antes de medir os elementos.
      timeout = window.setTimeout(() => {
        setMandatory(true);
        setIsOpen(true);
      }, 400);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [ready, tourId]);

  const openTour = useCallback(() => {
    setMandatory(false);
    setIsOpen(true);
  }, []);

  const finishTour = useCallback(() => {
    if (tourId) void markTourSeen(tourId);
    setIsOpen(false);
    setMandatory(false);
  }, [tourId]);

  const closeTour = useCallback(() => {
    setIsOpen(false);
  }, []);

  return { isOpen, mandatory, openTour, finishTour, closeTour };
}
