'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Check, Target } from 'lucide-react';
import { useProgressStore } from '@/stores/useProgressStore';

export function GoalsList() {
  const { goals, addGoal, toggleGoal, removeGoal, resetDailyIfNeeded } = useProgressStore();
  const [newGoalText, setNewGoalText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [showConfetti, setShowConfetti] = useState<string | null>(null);

  useEffect(() => {
    resetDailyIfNeeded();
  }, [resetDailyIfNeeded]);

  const completedCount = goals.filter((g) => g.completed).length;
  const progressPercent = goals.length > 0 ? (completedCount / goals.length) * 100 : 0;

  const handleToggle = (id: string) => {
    const goal = goals.find((g) => g.id === id);
    if (goal && !goal.completed) {
      setShowConfetti(id);
      setTimeout(() => setShowConfetti(null), 800);
    }
    toggleGoal(id);
  };

  const handleAdd = () => {
    if (newGoalText.trim()) {
      addGoal(newGoalText.trim());
      setNewGoalText('');
      setIsAdding(false);
    }
  };

  if (goals.length === 0 && !isAdding) {
    return (
      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
        <div className="text-center py-8">
          <span className="text-4xl mb-4 block">🎯</span>
          <p className="text-text-main font-medium">Hãy tạo mục tiêu đầu tiên của bạn!</p>
          <button
            onClick={() => setIsAdding(true)}
            className="mt-4 flex items-center gap-2 mx-auto rounded-2xl bg-brand-primary px-6 py-3 text-sm font-bold text-white transition-all hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Tạo mục tiêu
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-primary/10">
            <Target className="h-5 w-5 text-brand-primary" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-text-main">Hôm nay</h3>
            <p className="text-xs text-text-muted">
              {completedCount}/{goals.length} hoàn thành
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-text-muted transition-all hover:bg-brand-primary/10 hover:text-brand-primary"
          aria-label="Thêm mục tiêu"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mb-4 mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-100">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>

      {/* Goals List */}
      <ul className="space-y-2">
        <AnimatePresence>
          {goals.map((goal) => (
            <motion.li
              key={goal.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10, height: 0 }}
              whileHover={{ scale: 1.02, y: -2 }}
              className="flex items-center gap-3 rounded-2xl px-4 py-3 transition-colors hover:bg-gray-50 group"
            >
              <button
                onClick={() => handleToggle(goal.id)}
                className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                  goal.completed
                    ? 'border-brand-primary bg-brand-primary'
                    : 'border-gray-300 hover:border-brand-primary'
                }`}
                role="checkbox"
                aria-checked={goal.completed}
                aria-label={goal.text}
              >
                {goal.completed && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500 }}
                  >
                    <Check className="h-3.5 w-3.5 text-white" />
                  </motion.div>
                )}
                {showConfetti === goal.id && (
                  <motion.div
                    initial={{ scale: 0, opacity: 1 }}
                    animate={{ scale: 2.5, opacity: 0 }}
                    className="absolute inset-0 rounded-lg bg-brand-primary/30"
                  />
                )}
              </button>
              <span
                className={`flex-1 text-sm font-medium transition-all ${
                  goal.completed ? 'text-text-muted line-through' : 'text-text-main'
                }`}
              >
                {goal.text}
              </span>
              <button
                onClick={() => removeGoal(goal.id)}
                className="opacity-0 group-hover:opacity-100 flex h-6 w-6 items-center justify-center rounded-lg text-text-muted transition-all hover:bg-red-50 hover:text-red-500"
                aria-label={`Xóa: ${goal.text}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {/* Add Goal Input */}
      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 flex items-center gap-2"
          >
            <input
              type="text"
              value={newGoalText}
              onChange={(e) => setNewGoalText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              placeholder="Nhập mục tiêu mới..."
              className="flex-1 rounded-xl bg-gray-50 px-4 py-2.5 text-sm outline-none ring-1 ring-gray-100 focus:ring-brand-primary"
              autoFocus
            />
            <button
              onClick={handleAdd}
              className="rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-bold text-white transition-all hover:opacity-90"
            >
              Thêm
            </button>
            <button
              onClick={() => { setIsAdding(false); setNewGoalText(''); }}
              className="rounded-xl px-3 py-2.5 text-sm text-text-muted transition-all hover:bg-gray-100"
            >
              Hủy
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
