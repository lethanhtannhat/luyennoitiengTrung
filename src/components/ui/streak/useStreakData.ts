'use client';

import { useMemo } from 'react';
import { useProgressStore } from '@/stores/useProgressStore';
import type { DayActivity, DayStatus } from '@/stores/useProgressStore';

export interface CalendarDay {
  date: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  activity?: DayActivity;
  status: DayStatus | 'today' | 'future' | 'empty';
}

const MONTH_LABELS = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
];

const MAX_MONTHS_BACK = 6;

const toKey = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export function useStreakData(monthOffset: number) {
  const history = useProgressStore((s) => s.practiceHistory);

  return useMemo(() => {
    const now = new Date();
    const viewDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstOfMonth = new Date(year, month, 1);
    const firstDayOfWeek = firstOfMonth.getDay();
    const mondayOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    const gridStart = new Date(year, month, 1 - mondayOffset);

    const todayKey = toKey(now);
    const days: CalendarDay[] = [];

    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const key = toKey(d);
      const inMonth = d.getMonth() === month;
      const isToday = key === todayKey;
      const isFuture = d > now && !isToday;
      const activity = history[key];

      let status: CalendarDay['status'];
      if (!inMonth) {
        status = 'empty';
      } else if (isFuture) {
        status = 'future';
      } else if (activity) {
        status = activity.status;
      } else if (isToday) {
        status = 'today';
      } else {
        status = 'miss';
      }

      days.push({
        date: key,
        day: d.getDate(),
        inMonth,
        isToday,
        isFuture,
        activity,
        status,
      });
    }

    const trimmed = days.slice(0, days[35].inMonth || days[35].date >= todayKey ? 42 : 35);

    return {
      days: trimmed,
      monthLabel: `${MONTH_LABELS[month]}, ${year}`,
      canGoNext: monthOffset < 0,
      canGoPrev: monthOffset > -MAX_MONTHS_BACK,
    };
  }, [history, monthOffset]);
}
