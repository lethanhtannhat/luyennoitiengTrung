'use client';

import React from 'react';
import type { SyllableAnalysis, SyllableBreakdown } from '@/types';

interface SyllableBreakdownProps {
  analysis: SyllableAnalysis;
  showDetails?: boolean;
}

const TONE_COLOR: Record<number, string> = {
  1: '#3B82F6',
  2: '#10B981',
  3: '#F59E0B',
  4: '#EF4444',
  5: '#8B5CF6',
};

function statusBgClass(pinyin: string, analysis: SyllableAnalysis): string {
  if (analysis.correctSyllables.includes(pinyin)) return 'bg-emerald-50 ring-emerald-200';
  if (analysis.partialSyllables.includes(pinyin)) return 'bg-amber-50 ring-amber-200';
  return 'bg-red-50 ring-red-200';
}

export function SyllableBreakdownComponent({ analysis, showDetails = true }: SyllableBreakdownProps) {
  if (!analysis.syllables || analysis.syllables.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {analysis.syllables.map((s, i) => (
          <SyllableCard key={i} syllable={s} bgClass={statusBgClass(s.pinyin, analysis)} />
        ))}
      </div>
      {showDetails && (
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-gray-50 p-1.5 text-center">
          <Stat label="Âm đầu" value={analysis.initialAccuracy} />
          <Stat label="Âm cuối" value={analysis.finalAccuracy} />
          <Stat label="Thanh điệu" value={analysis.toneAccuracy} />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-[10px] font-medium uppercase text-gray-500">{label}</div>
      <div className="text-base font-bold text-gray-800">{Math.round(value)}%</div>
    </div>
  );
}

function SyllableCard({ syllable, bgClass }: { syllable: SyllableBreakdown; bgClass: string }) {
  return (
    <div className={`flex flex-col items-center rounded-xl px-2.5 py-1.5 ring-1 ${bgClass}`}>
      <span className="text-lg font-bold text-gray-900">{syllable.character}</span>
      <span className="text-[11px] font-semibold" style={{ color: TONE_COLOR[syllable.tone] }}>
        {syllable.pinyin}
      </span>
      <span className="text-[9px] text-gray-500">
        {syllable.initial || '∅'} + {syllable.final} · T{syllable.tone}
      </span>
    </div>
  );
}

export function SyllableSequence({ syllables }: { syllables: SyllableBreakdown[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {syllables.map((s, i) => (
        <span
          key={i}
          className="rounded-md bg-gray-50 px-2 py-1 text-[11px] font-medium"
          style={{ color: TONE_COLOR[s.tone] }}
        >
          {s.pinyin}
        </span>
      ))}
    </div>
  );
}
