'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, RotateCcw, ArrowRight, Clock, Target } from 'lucide-react';

interface SessionCompleteProps {
  lessonTitle: string;
  totalSentences: number;
  completedSentences: number;
  averageScore: number;
  practiceTimeMinutes: number;
  onRestart: () => void;
  onNext: () => void;
  onBackToHub: () => void;
}

function ScoreRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const getColor = () => {
    if (score >= 80) return 'text-emerald-500';
    if (score >= 50) return 'text-amber-500';
    return 'text-red-500';
  };

  const getLabel = () => {
    if (score >= 80) return 'Xuất sắc!';
    if (score >= 50) return 'Khá tốt!';
    return 'Cần cải thiện';
  };

  return (
    <div className="relative flex flex-col items-center">
      <svg width="140" height="140" className="-rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="currentColor" strokeWidth="8" className="text-gray-100" />
        <motion.circle
          cx="70" cy="70" r={radius} fill="none" stroke="currentColor" strokeWidth="8"
          strokeLinecap="round"
          className={getColor()}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-3xl font-bold text-text-main"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.8 }}
        >
          {score}%
        </motion.span>
      </div>
      <motion.p
        className={`mt-2 text-sm font-bold ${getColor()}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
      >
        {getLabel()}
      </motion.p>
    </div>
  );
}

export function SessionComplete({
  lessonTitle,
  totalSentences,
  completedSentences,
  averageScore,
  practiceTimeMinutes,
  onRestart,
  onNext,
  onBackToHub,
}: SessionCompleteProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-8 text-center"
      >
        {/* Trophy icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, delay: 0.1 }}
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-500/10"
        >
          <Trophy className="h-8 w-8 text-amber-500" />
        </motion.div>

        {/* Title */}
        <div>
          <h2 className="text-2xl font-bold text-text-main">Hoàn thành!</h2>
          <p className="mt-1 text-sm text-text-muted">{lessonTitle}</p>
        </div>

        {/* Score Ring */}
        <ScoreRing score={averageScore} />

        {/* Stats */}
        <div className="flex justify-center gap-6">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-text-muted" />
            <div className="text-left">
              <p className="text-xs text-text-muted">Câu hoàn thành</p>
              <p className="text-sm font-bold text-text-main">{completedSentences}/{totalSentences}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-text-muted" />
            <div className="text-left">
              <p className="text-xs text-text-muted">Thời gian</p>
              <p className="text-sm font-bold text-text-main">{practiceTimeMinutes} phút</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onNext}
            className="flex items-center justify-center gap-2 rounded-2xl bg-brand-primary px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-primary/20 transition-all hover:opacity-90"
          >
            Bài tiếp theo
            <ArrowRight className="h-4 w-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gray-100 px-6 py-3.5 text-sm font-bold text-text-main transition-all hover:bg-gray-200"
          >
            <RotateCcw className="h-4 w-4" />
            Làm lại
          </motion.button>
          <button
            onClick={onBackToHub}
            className="text-sm font-medium text-text-muted transition-colors hover:text-brand-primary"
          >
            Quay lại trang luyện tập
          </button>
        </div>
      </motion.div>
    </div>
  );
}
