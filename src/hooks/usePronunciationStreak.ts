'use client';

import { useEffect, useState } from 'react';
import { PronunciationHistoryEntry } from '@/types';
import { calculateHistoryStreak } from '@/lib/pronunciationHistory';

const STORAGE_KEY = 'pronunciation-history';

export function usePronunciationStreak(): { streak: number } {
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const history: PronunciationHistoryEntry[] = JSON.parse(saved);
        setStreak(calculateHistoryStreak(history));
      }
    } catch {
      // ignore parse errors
    }
  }, []);

  return { streak };
}
