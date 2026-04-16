'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { calculateHistoryStreak } from '@/lib/pronunciationHistory';

function subscribe(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', cb);
  window.addEventListener('pronunciation-history:changed', cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener('pronunciation-history:changed', cb);
  };
}

function getSnapshot() {
  return calculateHistoryStreak();
}

function getServerSnapshot() {
  return 0;
}

export function usePronunciationStreak(): { streak: number; refresh: () => void } {
  const streak = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const refresh = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pronunciation-history:changed'));
    }
  }, []);
  return { streak, refresh };
}
