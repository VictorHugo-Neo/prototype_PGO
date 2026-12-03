import { userService } from '../../services/api';
import type { TourId } from './types';

const LOCAL_PREFIX = 'pgo_tour_seen';

let cache: { token: string | null; tours: Promise<Set<string>> } | null = null;

export function getCurrentUserKey(): string {
  const token = localStorage.getItem('pgo_token');
  if (!token) return 'anon';
  try {
    const payload = token.split('.')[1];
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return String(json.id ?? json.sub ?? 'anon');
  } catch {
    return 'anon';
  }
}

function localKey(tourId: TourId): string {
  return `${LOCAL_PREFIX}:${getCurrentUserKey()}:${tourId}`;
}

function loadCompletedTours(): Promise<Set<string>> {
  const token = localStorage.getItem('pgo_token');
  if (!cache || cache.token !== token) {
    const tours = Promise.resolve()
      .then(() => userService.getMe())
      .then((user) => new Set(user.completed_tours ?? []))
      .catch(() => null)
      .then((serverTours) => {
        if (serverTours) return serverTours;
        const local = new Set<string>();
        const prefix = `${LOCAL_PREFIX}:${getCurrentUserKey()}:`;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key?.startsWith(prefix)) local.add(key.slice(prefix.length));
        }
        return local;
      });
    cache = { token, tours };
  }
  return cache.tours;
}

export async function hasSeenTour(tourId: TourId): Promise<boolean> {
  const tours = await loadCompletedTours();
  return tours.has(tourId);
}

export async function markTourSeen(tourId: TourId): Promise<void> {
  localStorage.setItem(localKey(tourId), 'true');
  const tours = await loadCompletedTours();
  tours.add(tourId);
  try {
    await userService.completeTour(tourId);
  } catch (error) {
    console.error('Não foi possível salvar o guia como concluído no servidor:', error);
  }
}

export function clearTourCache(): void {
  cache = null;
}
