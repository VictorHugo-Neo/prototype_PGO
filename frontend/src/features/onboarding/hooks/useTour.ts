import { useCallback, useEffect, useState } from 'react';
import type { TourId } from '../types';
import { hasSeenTour, markTourSeen } from '../storage';

export function useTour(tourId: TourId | null, ready: boolean) {
  const [isOpen, setIsOpen] = useState(false);
  const [mandatory, setMandatory] = useState(false);

  useEffect(() => {
    if (!ready || !tourId) return;
    let cancelled = false;
    let timeout: number | undefined;

    hasSeenTour(tourId).then((seen) => {
      if (cancelled || seen) return;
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
