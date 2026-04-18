'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { getNextMilestone } from './milestones';

interface MilestoneBarProps {
  streak: number;
}

export function MilestoneBar({ streak }: MilestoneBarProps) {
  const next = getNextMilestone(streak);

  if (!next) {
    return (
      <div className="rounded-xl bg-gradient-to-r from-amber-100 to-amber-50 p-3 text-center">
        <span className="text-sm font-bold text-amber-700">
          👑 Bạn đã đạt mức cao nhất!
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-text-main">
          {next.target.emoji} Mốc kế tiếp: {next.target.label}
        </span>
        <span className="text-text-muted">
          {streak}/{next.target.days}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${next.progress * 100}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
        />
      </div>
      <p className="text-[10px] text-text-muted">
        Còn {next.remaining} ngày để đạt mốc {next.target.label.toLowerCase()}
      </p>
    </div>
  );
}
