'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Snowflake } from 'lucide-react';
import type { CalendarDay } from './useStreakData';

interface DayCellProps {
  day: CalendarDay;
  isMilestone?: boolean;
}

export function DayCell({ day, isMilestone }: DayCellProps) {
  const [showTip, setShowTip] = useState(false);

  if (day.status === 'empty') {
    return <div className="h-7 w-7" aria-hidden />;
  }

  const baseCell =
    'relative flex h-7 w-7 items-center justify-center rounded-md text-[11px] font-bold transition-all';

  const variants: Record<string, string> = {
    active: 'bg-amber-500 text-white shadow-sm shadow-amber-500/40',
    freeze: 'bg-sky-400 text-white shadow-sm shadow-sky-400/30',
    miss: 'bg-gray-100 text-gray-400',
    today: 'bg-white text-amber-500 ring-2 ring-amber-500 ring-offset-2 animate-pulse',
    future: 'bg-gray-50 text-gray-300 pointer-events-none',
  };

  const ariaLabel = (() => {
    const base = `Ngày ${day.day}`;
    if (day.status === 'active') {
      const mins = day.activity?.practiceMinutes ?? 0;
      const cnt = day.activity?.sentencesCount ?? 0;
      return `${base}, đã học ${mins} phút, ${cnt} câu`;
    }
    if (day.status === 'freeze') return `${base}, đã dùng streak freeze`;
    if (day.status === 'miss') return `${base}, chưa học`;
    if (day.status === 'today') return `${base}, hôm nay`;
    return base;
  })();

  const tooltipText = (() => {
    if (day.status === 'active' && day.activity) {
      return `${day.activity.practiceMinutes} phút • ${day.activity.sentencesCount} câu`;
    }
    if (day.status === 'freeze') return 'Streak Freeze ❄';
    if (day.status === 'today') return 'Hôm nay';
    if (day.status === 'miss') return 'Chưa học';
    return '';
  })();

  return (
    <div
      className="relative"
      onMouseEnter={() => setShowTip(true)}
      onMouseLeave={() => setShowTip(false)}
      onFocus={() => setShowTip(true)}
      onBlur={() => setShowTip(false)}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        whileHover={day.status === 'future' ? undefined : { scale: 1.08 }}
        tabIndex={day.status === 'future' ? -1 : 0}
        role="button"
        aria-label={ariaLabel}
        className={`${baseCell} ${variants[day.status] ?? variants.miss}`}
      >
        {day.status === 'active' && <Flame className="h-3 w-3" />}
        {day.status === 'freeze' && <Snowflake className="h-3 w-3" />}
        {(day.status === 'miss' || day.status === 'today' || day.status === 'future') && (
          <span>{day.day}</span>
        )}
        {isMilestone && day.status === 'active' && (
          <span className="absolute -top-1 -right-1 text-xs">⭐</span>
        )}
      </motion.div>
      {showTip && tooltipText && (
        <div
          role="tooltip"
          className="pointer-events-none absolute left-1/2 top-full z-10 mt-1 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-2 py-1 text-[10px] font-medium text-white shadow-lg"
        >
          {tooltipText}
        </div>
      )}
    </div>
  );
}
