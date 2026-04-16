'use client';

import React from 'react';
import type { DaySummary, SentenceSummary } from '@/lib/pronunciationHistory';

interface PracticeHistoryPanelProps {
  days: DaySummary[];
  onSelectSentence?: (targetText: string) => void;
  onClear?: () => void;
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function scoreClass(score: number): string {
  if (score >= 90) return 'text-emerald-600';
  if (score >= 75) return 'text-emerald-500';
  if (score >= 60) return 'text-amber-500';
  if (score >= 40) return 'text-orange-500';
  return 'text-red-500';
}

function SentenceRow({
  item,
  onClick,
}: {
  item: SentenceSummary;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-gray-50"
    >
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-gray-800">{item.targetText}</div>
        <div className="text-[11px] text-gray-500">
          {item.attempts} lượt · Cao nhất <span className={scoreClass(item.bestScore)}>{item.bestScore}</span>
        </div>
      </div>
      <div className={`ml-3 text-lg font-bold ${scoreClass(item.lastScore)}`}>{item.lastScore}</div>
    </button>
  );
}

export function PracticeHistoryPanel({ days, onSelectSentence, onClear }: PracticeHistoryPanelProps) {
  if (days.length === 0) {
    return (
      <div className="rounded-2xl bg-gray-50 p-6 text-center text-sm text-gray-500">
        Chưa có lịch sử luyện tập. Hãy luyện tập để theo dõi tiến độ nhé!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-800">Lịch sử luyện tập</h3>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] font-semibold text-gray-500 hover:text-red-500"
          >
            Xoá tất cả
          </button>
        )}
      </div>
      {days.map(day => (
        <div key={day.dateIso} className="rounded-xl ring-1 ring-gray-100">
          <div className="flex items-center justify-between px-2 py-1.5 border-b border-gray-50">
            <span className="text-xs font-bold text-gray-700">{formatDate(day.dateIso)}</span>
            <span className={`text-xs font-bold ${scoreClass(day.averageScore)}`}>
              TB {day.averageScore}
            </span>
          </div>
          <div className="p-1">
            {day.sentences.map(s => (
              <SentenceRow
                key={s.targetText}
                item={s}
                onClick={onSelectSentence ? () => onSelectSentence(s.targetText) : undefined}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
