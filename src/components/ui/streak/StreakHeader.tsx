'use client';

import React from 'react';
import { Flame, Snowflake, Trophy } from 'lucide-react';

interface StreakHeaderProps {
  streak: number;
  bestStreak: number;
  freezesAvailable: number;
}

export function StreakHeader({ streak, bestStreak, freezesAvailable }: StreakHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10">
          <Flame className="h-4 w-4 text-amber-500" />
        </div>
        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold text-amber-500">{streak}</span>
            <span className="text-[10px] text-text-muted">ngày</span>
          </div>
          <p className="text-[10px] text-text-muted">streak hiện tại</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div
          className="flex items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1.5"
          title={`Kỷ lục dài nhất: ${bestStreak} ngày`}
        >
          <Trophy className="h-3.5 w-3.5 text-amber-600" />
          <span className="text-xs font-bold text-text-main">{bestStreak}</span>
        </div>
        <div
          className="flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1.5"
          title={`${freezesAvailable} streak freeze khả dụng`}
        >
          <Snowflake className="h-3.5 w-3.5 text-sky-500" />
          <span className="text-xs font-bold text-sky-700">{freezesAvailable}</span>
        </div>
      </div>
    </div>
  );
}
