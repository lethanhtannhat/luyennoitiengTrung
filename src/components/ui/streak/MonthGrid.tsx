'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayCell } from './DayCell';
import { useStreakData } from './useStreakData';
import { MILESTONES } from './milestones';
import { useProgressStore } from '@/stores/useProgressStore';

const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

interface MonthGridProps {
  monthOffset: number;
  onPrev: () => void;
  onNext: () => void;
}

export function MonthGrid({ monthOffset, onPrev, onNext }: MonthGridProps) {
  const { days, monthLabel, canGoNext, canGoPrev } = useStreakData(monthOffset);
  const streak = useProgressStore((s) => s.streak);

  const milestoneDates = new Set<string>();
  const activeDays = days.filter((d) => d.status === 'active');
  activeDays.forEach((d, idx) => {
    const approxStreakPos = streak - (activeDays.length - 1 - idx);
    if (MILESTONES.some((m) => m.days === approxStreakPos)) {
      milestoneDates.add(d.date);
    }
  });

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <button
          onClick={onPrev}
          disabled={!canGoPrev}
          aria-label="Tháng trước"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-gray-100 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <AnimatePresence mode="wait">
          <motion.span
            key={monthLabel}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2 }}
            className="text-sm font-semibold text-text-main"
          >
            {monthLabel}
          </motion.span>
        </AnimatePresence>
        <button
          onClick={onNext}
          disabled={!canGoNext}
          aria-label="Tháng sau"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-gray-100 disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {DAY_LABELS.map((label) => (
          <div
            key={label}
            className="text-center text-[10px] font-bold uppercase text-text-muted"
          >
            {label}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={monthOffset}
          initial={{ opacity: 0, x: monthOffset > 0 ? 20 : -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: monthOffset > 0 ? -20 : 20 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-7 gap-1"
        >
          {days.map((d) => (
            <DayCell
              key={d.date}
              day={d}
              isMilestone={milestoneDates.has(d.date)}
            />
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
