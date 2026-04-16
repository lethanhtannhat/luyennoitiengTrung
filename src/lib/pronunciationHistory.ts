import { PronunciationHistoryEntry } from '@/types';

export interface DaySummary {
  attempts: number;
  averageScore: number;
  key: string;
  label: string;
}

export interface SentenceSummary {
  attempts: number;
  averageScore: number;
  bestScore: number;
  lastAttemptAt: number;
  targetText: string;
}

export function formatDayKey(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDayLabel(key: string): string {
  const [, month, day] = key.split('-');
  return `${day}/${month}`;
}

export function averageHistoryScore(entries: PronunciationHistoryEntry[]): number {
  if (entries.length === 0) {
    return 0;
  }

  const total = entries.reduce((sum, entry) => sum + entry.assessment.overallScore, 0);
  return Math.round(total / entries.length);
}

export function buildDaySummaries(history: PronunciationHistoryEntry[]): DaySummary[] {
  const map = new Map<string, PronunciationHistoryEntry[]>();

  history.forEach((entry) => {
    const key = formatDayKey(entry.timestamp);
    const existing = map.get(key) || [];
    existing.push(entry);
    map.set(key, existing);
  });

  return [...map.entries()]
    .map(([key, entries]) => ({
      attempts: entries.length,
      averageScore: averageHistoryScore(entries),
      key,
      label: formatDayLabel(key),
    }))
    .sort((left, right) => right.key.localeCompare(left.key))
    .slice(0, 7)
    .reverse();
}

export function buildSentenceSummaries(history: PronunciationHistoryEntry[]): SentenceSummary[] {
  const map = new Map<string, PronunciationHistoryEntry[]>();

  history.forEach((entry) => {
    const key = entry.assessment.targetText;
    const existing = map.get(key) || [];
    existing.push(entry);
    map.set(key, existing);
  });

  return [...map.entries()]
    .map(([targetText, entries]) => ({
      attempts: entries.length,
      averageScore: averageHistoryScore(entries),
      bestScore: Math.max(...entries.map((entry) => entry.assessment.overallScore)),
      lastAttemptAt: Math.max(...entries.map((entry) => entry.timestamp)),
      targetText,
    }))
    .sort((left, right) => right.lastAttemptAt - left.lastAttemptAt)
    .slice(0, 6);
}

export function calculateHistoryStreak(history: PronunciationHistoryEntry[]): number {
  if (history.length === 0) {
    return 0;
  }

  const uniqueDays = [...new Set(history.map((entry) => formatDayKey(entry.timestamp)))].sort().reverse();
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  let streak = 0;
  for (const dayKey of uniqueDays) {
    const currentKey = formatDayKey(cursor.getTime());
    if (dayKey !== currentKey) {
      break;
    }

    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
