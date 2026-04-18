// Persist pronunciation practice history in localStorage.
// Grouped by day for the history panel and streak calculation.

import type { PronunciationAssessment, PronunciationHistoryEntry } from '@/types';

const KEY = 'chinese-chat:pronunciation-history:v2';
const MAX_ENTRIES = 100;

export interface SentenceSummary {
  targetText: string;
  attempts: number;
  bestScore: number;
  lastScore: number;
  lastAt: number;
}

export interface DaySummary {
  dateIso: string; // YYYY-MM-DD
  entries: PronunciationHistoryEntry[];
  sentences: SentenceSummary[];
  averageScore: number;
}

function isBrowser() {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

export function loadHistory(): PronunciationHistoryEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveAll(entries: PronunciationHistoryEntry[]) {
  if (!isBrowser()) return;
  try {
    const trimmed = entries.slice(-MAX_ENTRIES);
    localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    // Quota or serialisation — ignore silently.
  }
}

export function appendHistory(
  assessment: PronunciationAssessment,
  meta: { sourceTargetId?: string | null; sourceTranslation?: string } = {}
): PronunciationHistoryEntry {
  const entry: PronunciationHistoryEntry = {
    id: `pr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    sourceTargetId: meta.sourceTargetId ?? null,
    sourceTranslation: meta.sourceTranslation,
    timestamp: Date.now(),
    assessment,
  };
  const all = loadHistory();
  all.push(entry);
  saveAll(all);
  if (isBrowser()) window.dispatchEvent(new Event('pronunciation-history:changed'));
  return entry;
}

export function clearHistory() {
  if (!isBrowser()) return;
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event('pronunciation-history:changed'));
}

function toDateIso(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function groupByDay(entries: PronunciationHistoryEntry[]): DaySummary[] {
  const byDay = new Map<string, PronunciationHistoryEntry[]>();
  for (const e of entries) {
    const key = toDateIso(e.timestamp);
    const arr = byDay.get(key);
    if (arr) arr.push(e);
    else byDay.set(key, [e]);
  }
  const days: DaySummary[] = [];
  for (const [dateIso, list] of byDay) {
    const bySentence = new Map<string, SentenceSummary>();
    let total = 0;
    for (const e of list) {
      const t = e.assessment.targetText;
      const score = e.assessment.overallScore;
      total += score;
      const existing = bySentence.get(t);
      if (existing) {
        existing.attempts++;
        existing.bestScore = Math.max(existing.bestScore, score);
        if (e.timestamp > existing.lastAt) {
          existing.lastAt = e.timestamp;
          existing.lastScore = score;
        }
      } else {
        bySentence.set(t, {
          targetText: t,
          attempts: 1,
          bestScore: score,
          lastScore: score,
          lastAt: e.timestamp,
        });
      }
    }
    days.push({
      dateIso,
      entries: list.sort((a, b) => b.timestamp - a.timestamp),
      sentences: Array.from(bySentence.values()).sort((a, b) => b.lastAt - a.lastAt),
      averageScore: list.length ? Math.round(total / list.length) : 0,
    });
  }
  return days.sort((a, b) => (a.dateIso < b.dateIso ? 1 : -1));
}

export function calculateHistoryStreak(entries?: PronunciationHistoryEntry[]): number {
  const list = entries ?? loadHistory();
  if (list.length === 0) return 0;
  const days = new Set(list.map(e => toDateIso(e.timestamp)));
  let streak = 0;
  const cursor = new Date();
  // If no entry today, we still count streak up to yesterday
  let checked = 0;
  while (checked < 365) {
    const iso = toDateIso(cursor.getTime());
    if (days.has(iso)) {
      streak++;
    } else if (checked > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
    checked++;
  }
  return streak;
}
