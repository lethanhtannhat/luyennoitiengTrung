'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useProgressStore } from '@/stores/useProgressStore';
import { StreakHeader } from './streak/StreakHeader';
import { MonthGrid } from './streak/MonthGrid';
import { MilestoneBar } from './streak/MilestoneBar';

export function StreakCalendar() {
  const streak = useProgressStore((s) => s.streak);
  const bestStreak = useProgressStore((s) => s.bestStreak);
  const freezesAvailable = useProgressStore((s) => s.freezesAvailable);
  const history = useProgressStore((s) => s.practiceHistory);
  const [monthOffset, setMonthOffset] = useState(0);

  const hasAnyActivity = streak > 0 || Object.keys(history).length > 0;

  if (!hasAnyActivity) {
    return (
      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
        <div className="py-6 text-center">
          <span className="mb-3 block text-4xl">🔥</span>
          <p className="font-medium text-text-main">
            Bắt đầu hành trình học tập!
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Hoàn thành bài học đầu tiên để mở khóa streak
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-100"
    >
      <StreakHeader
        streak={streak}
        bestStreak={bestStreak}
        freezesAvailable={freezesAvailable}
      />

      <div className="h-px bg-gray-100" />

      <MonthGrid
        monthOffset={monthOffset}
        onPrev={() => setMonthOffset((o) => o - 1)}
        onNext={() => setMonthOffset((o) => Math.min(0, o + 1))}
      />

      <div className="h-px bg-gray-100" />

      <MilestoneBar streak={streak} />
    </motion.div>
  );
}
