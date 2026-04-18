import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface DailyGoal {
  id: string;
  text: string;
  completed: boolean;
  completedAt?: number;
}

export interface PracticeSessionData {
  lessonId: string;
  currentIndex: number;
  totalSentences: number;
  completed: boolean;
  scores: number[];
  startedAt: number;
  completedAt?: number;
}

export type DayStatus = 'active' | 'freeze' | 'miss';

export interface DayActivity {
  date: string;
  practiceMinutes: number;
  sentencesCount: number;
  status: DayStatus;
}

interface ProgressState {
  goals: DailyGoal[];
  practiceTimeMinutes: number;
  sentencesCount: number;
  accuracy: number;
  totalScoreSum: number;
  totalScoreCount: number;
  streak: number;
  bestStreak: number;
  lastPracticeDate: string;
  weeklyActivity: boolean[];
  practiceHistory: Record<string, DayActivity>;
  freezesAvailable: number;
  freezesUsedDates: string[];
  lastFreezeGrantMonth: string;
  currentPracticeSession: PracticeSessionData | null;

  // Actions
  addGoal: (text: string) => void;
  toggleGoal: (id: string) => void;
  removeGoal: (id: string) => void;
  incrementSentences: () => void;
  addPracticeTime: (minutes: number) => void;
  resetDailyIfNeeded: () => void;
  startPracticeSession: (lessonId: string, totalSentences: number) => void;
  recordScore: (score: number) => void;
  advanceSentence: () => void;
  completePracticeSession: () => void;
  clearPracticeSession: () => void;
  syncToDatabase: () => Promise<void>;
  fetchFromDatabase: () => Promise<void>;
}

const getToday = () => new Date().toISOString().split('T')[0];
const getCurrentMonth = () => getToday().slice(0, 7);

const addDays = (dateStr: string, days: number): string => {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const daysBetween = (from: string, to: string): number => {
  const a = new Date(from + 'T00:00:00').getTime();
  const b = new Date(to + 'T00:00:00').getTime();
  return Math.round((b - a) / 86400000);
};

const getWeeklyActivityFromHistory = (
  history: Record<string, DayActivity>
): boolean[] => {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const week: boolean[] = Array(7).fill(false);
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - mondayOffset + i);
    const key = d.toISOString().split('T')[0];
    const entry = history[key];
    if (entry && (entry.status === 'active' || entry.status === 'freeze')) {
      week[i] = true;
    }
  }
  return week;
};

const DEFAULT_GOALS: DailyGoal[] = [
  { id: 'default-1', text: 'Luyện phát âm 10 phút', completed: false },
  { id: 'default-2', text: 'Học 5 từ vựng mới', completed: false },
  { id: 'default-3', text: 'Hoàn thành 1 bài hội thoại', completed: false },
];

const MAX_FREEZE_GAP = 2;
const MAX_FREEZES = 2;
const MAX_HISTORY_DAYS = 30;

const EVICTION_KEYS = [
  'chinese-chat:pronunciation-history:v2',
  'chinese-chat-pronunciation-history',
  'chinese-chat-sessions',
  'chinese-chat-storage',
];

const isQuotaError = (err: unknown): boolean => {
  if (!(err instanceof Error)) return false;
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    /quota/i.test(err.message)
  );
};

const resilientLocalStorage: Storage = {
  get length() {
    return localStorage.length;
  },
  clear: () => localStorage.clear(),
  key: (i) => localStorage.key(i),
  getItem: (k) => localStorage.getItem(k),
  removeItem: (k) => localStorage.removeItem(k),
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (err) {
      if (!isQuotaError(err)) throw err;
      for (const evictKey of EVICTION_KEYS) {
        if (evictKey === k) continue;
        try {
          localStorage.removeItem(evictKey);
          localStorage.setItem(k, v);
          return;
        } catch (retryErr) {
          if (!isQuotaError(retryErr)) throw retryErr;
        }
      }
      console.warn('[useProgressStore] localStorage quota exceeded; progress not persisted this turn.');
    }
  },
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      goals: DEFAULT_GOALS,
      practiceTimeMinutes: 0,
      sentencesCount: 0,
      accuracy: 0,
      totalScoreSum: 0,
      totalScoreCount: 0,
      streak: 0,
      bestStreak: 0,
      lastPracticeDate: '',
      weeklyActivity: Array(7).fill(false),
      practiceHistory: {},
      freezesAvailable: MAX_FREEZES,
      freezesUsedDates: [],
      lastFreezeGrantMonth: getCurrentMonth(),
      currentPracticeSession: null,

      addGoal: (text) =>
        set((state) => ({
          goals: [
            ...state.goals,
            { id: `goal-${Date.now()}`, text, completed: false },
          ],
        })),

      toggleGoal: (id) =>
        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === id
              ? { ...g, completed: !g.completed, completedAt: !g.completed ? Date.now() : undefined }
              : g
          ),
        })),

      removeGoal: (id) =>
        set((state) => ({
          goals: state.goals.filter((g) => g.id !== id),
        })),

      incrementSentences: () =>
        set((state) => ({ sentencesCount: state.sentencesCount + 1 })),

      addPracticeTime: (minutes) => {
        const today = getToday();
        const currentMonth = getCurrentMonth();
        const state = get();

        let freezesAvailable = state.freezesAvailable;
        let lastFreezeGrantMonth = state.lastFreezeGrantMonth;
        if (lastFreezeGrantMonth !== currentMonth) {
          freezesAvailable = MAX_FREEZES;
          lastFreezeGrantMonth = currentMonth;
        }

        let newStreak = state.streak;
        const history = { ...state.practiceHistory };
        let freezesUsedDates = state.freezesUsedDates;

        if (state.lastPracticeDate !== today) {
          const gap = state.lastPracticeDate
            ? daysBetween(state.lastPracticeDate, today)
            : Infinity;

          if (gap === 1 || !state.lastPracticeDate) {
            newStreak = state.lastPracticeDate ? state.streak + 1 : 1;
          } else if (gap > 1 && gap <= MAX_FREEZE_GAP + 1 && freezesAvailable >= gap - 1) {
            const needed = gap - 1;
            const newFreezeDates: string[] = [];
            for (let i = 1; i <= needed; i++) {
              const missDate = addDays(state.lastPracticeDate, i);
              history[missDate] = {
                date: missDate,
                practiceMinutes: 0,
                sentencesCount: 0,
                status: 'freeze',
              };
              newFreezeDates.push(missDate);
            }
            freezesAvailable -= needed;
            freezesUsedDates = [...freezesUsedDates, ...newFreezeDates];
            newStreak = state.streak + 1;
          } else {
            newStreak = 1;
          }
        }

        const existing = history[today];
        history[today] = {
          date: today,
          practiceMinutes: (existing?.practiceMinutes ?? 0) + minutes,
          sentencesCount: existing?.sentencesCount ?? 0,
          status: 'active',
        };

        const bestStreak = Math.max(state.bestStreak, newStreak);

        set({
          practiceTimeMinutes: state.practiceTimeMinutes + minutes,
          lastPracticeDate: today,
          streak: newStreak,
          bestStreak,
          weeklyActivity: getWeeklyActivityFromHistory(history),
          practiceHistory: history,
          freezesAvailable,
          freezesUsedDates,
          lastFreezeGrantMonth,
        });
      },

      startPracticeSession: (lessonId, totalSentences) =>
        set({
          currentPracticeSession: {
            lessonId,
            currentIndex: 0,
            totalSentences,
            completed: false,
            scores: [],
            startedAt: Date.now(),
          },
        }),

      recordScore: (score) =>
        set((state) => {
          if (!state.currentPracticeSession) return {};
          const scores = [...state.currentPracticeSession.scores, score];
          const newSum = state.totalScoreSum + score;
          const newCount = state.totalScoreCount + 1;
          const today = getToday();
          const history = { ...state.practiceHistory };
          const existing = history[today];
          if (existing) {
            history[today] = {
              ...existing,
              sentencesCount: existing.sentencesCount + 1,
            };
          }
          return {
            currentPracticeSession: { ...state.currentPracticeSession, scores },
            totalScoreSum: newSum,
            totalScoreCount: newCount,
            accuracy: Math.round(newSum / newCount),
            sentencesCount: state.sentencesCount + 1,
            practiceHistory: history,
          };
        }),

      advanceSentence: () =>
        set((state) => {
          if (!state.currentPracticeSession) return {};
          const nextIndex = state.currentPracticeSession.currentIndex + 1;
          const completed = nextIndex >= state.currentPracticeSession.totalSentences;
          return {
            currentPracticeSession: {
              ...state.currentPracticeSession,
              currentIndex: nextIndex,
              completed,
              completedAt: completed ? Date.now() : undefined,
            },
          };
        }),

      completePracticeSession: () =>
        set((state) => {
          if (!state.currentPracticeSession) return {};
          return {
            currentPracticeSession: {
              ...state.currentPracticeSession,
              completed: true,
              completedAt: Date.now(),
            },
          };
        }),

      clearPracticeSession: () => set({ currentPracticeSession: null }),

      resetDailyIfNeeded: () => {
        const today = getToday();
        const state = get();
        if (state.lastPracticeDate && state.lastPracticeDate !== today) {
          set({
            practiceTimeMinutes: 0,
            sentencesCount: 0,
            goals: state.goals.map((g) => ({ ...g, completed: false, completedAt: undefined })),
            weeklyActivity: getWeeklyActivityFromHistory(state.practiceHistory),
          });
        }
      },

      syncToDatabase: async () => {
        const { accuracy } = get();
        try {
          await fetch('/api/user/progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lesson_id: 'sync',
              completed: 1,
              score: accuracy,
            }),
          });
        } catch (error) {
          console.error('Error syncing to database:', error);
        }
      },

      fetchFromDatabase: async () => {
        try {
          const res = await fetch('/api/user/progress');
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              const totalTime = data.reduce((acc: number, p: { completed?: number }) => acc + (p.completed || 0), 0);
              const totalScore = data.reduce((acc: number, p: { score?: number }) => acc + (p.score || 0), 0);
              const avgScore = data.length > 0 ? Math.round(totalScore / data.length) : 0;
              set({
                practiceTimeMinutes: totalTime,
                sentencesCount: data.length,
                totalScoreSum: totalScore,
                totalScoreCount: data.length,
                accuracy: avgScore,
              });
            }
          }
        } catch (error) {
          console.error('Error fetching from database:', error);
        }
      },
    }),
    {
      name: 'chinese-chat-progress',
      version: 3,
      storage: createJSONStorage(() => resilientLocalStorage),
      migrate: (persistedState, version) => {
        const s = (persistedState ?? {}) as Partial<ProgressState> & {
          weeklyActivity?: boolean[];
          streak?: number;
          lastPracticeDate?: string;
        };
        if (version < 3) {
          const history: Record<string, DayActivity> = {};
          const streak = s.streak ?? 0;
          if (s.lastPracticeDate && streak > 0) {
            const base: Date = new Date(s.lastPracticeDate + 'T00:00:00');
            for (let i = 0; i < streak; i++) {
              const dd: Date = new Date(base);
              dd.setDate(base.getDate() - i);
              const key = dd.toISOString().split('T')[0];
              history[key] = {
                date: key,
                practiceMinutes: 0,
                sentencesCount: 0,
                status: 'active',
              };
            }
          }
          return {
            ...s,
            practiceHistory: history,
            bestStreak: streak,
            freezesAvailable: MAX_FREEZES,
            freezesUsedDates: [],
            lastFreezeGrantMonth: getCurrentMonth(),
          } as ProgressState;
        }
        return persistedState as ProgressState;
      },
      partialize: (state) => {
        const entries = Object.entries(state.practiceHistory || {})
          .sort(([a], [b]) => b.localeCompare(a))
          .slice(0, MAX_HISTORY_DAYS);
        return {
          goals: (state.goals || []).slice(0, 5),
          practiceTimeMinutes: state.practiceTimeMinutes || 0,
          sentencesCount: state.sentencesCount || 0,
          accuracy: state.accuracy || 0,
          totalScoreSum: state.totalScoreSum || 0,
          totalScoreCount: state.totalScoreCount || 0,
          streak: state.streak || 0,
          bestStreak: state.bestStreak || 0,
          lastPracticeDate: state.lastPracticeDate || '',
          weeklyActivity: state.weeklyActivity || Array(7).fill(false),
          practiceHistory: Object.fromEntries(entries),
          freezesAvailable: state.freezesAvailable ?? MAX_FREEZES,
          freezesUsedDates: (state.freezesUsedDates || []).slice(-14),
          lastFreezeGrantMonth: state.lastFreezeGrantMonth || '',
        };
      },
    }
  )
);
