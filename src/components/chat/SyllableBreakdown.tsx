'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { SyllableBreakdown, SyllableAnalysis } from '@/types';

interface SyllableBreakdownProps {
  analysis: SyllableAnalysis;
  showDetails?: boolean;
}

const TONE_COLORS: Record<number, string> = {
  1: '#3B82F6',
  2: '#10B981',
  3: '#F59E0B',
  4: '#EF4444',
  5: '#8B5CF6'
};

const TONE_LABELS: Record<number, string> = {
  1: 'Bình',
  2: 'Thượng',
  3: 'Vãng',
  4: 'Rù',
  5: 'Nhẹ'
};

const INITIAL_DESCRIPTIONS: Record<string, string> = {
  'b': 'Môi, vô thanh',
  'p': 'Môi, hữu thanh',
  'm': 'Môi, mũi',
  'f': 'Môi, răng',
  'd': 'Lưỡi, vô thanh',
  't': 'Lưỡi, hữu thanh',
  'n': 'Lưỡi, mũi',
  'l': 'Lưỡi, bên',
  'g': 'Cuống lưỡi, vô thanh',
  'k': 'Cuống lưỡi, hữu thanh',
  'h': 'Cuống lưỡi, ma sát',
  'j': 'Vòm, đệm',
  'q': 'Vòm, đệm mạnh',
  'x': 'Vòm, ma sát',
  'zh': 'Quặt lưỡi, vô thanh',
  'ch': 'Quặt lưỡi, hữu thanh',
  'sh': 'Quặt lưỡi, ma sát',
  'r': 'Quặt lưỡi, rung',
  'z': 'Răng, vô thanh',
  'c': 'Răng, hữu thanh',
  's': 'Răng, ma sát',
  'y': 'Bán nguyên âm',
  'w': 'Bán nguyên âm'
};

const FINAL_DESCRIPTIONS: Record<string, string> = {
  'a': 'Miệng mở rộng',
  'o': 'Môi tròn',
  'e': 'Miệng hở',
  'i': 'Miệng kéo căng',
  'u': 'Môi tròn, nhỏ',
  'ü': 'Môi tròn, rộng',
  'ai': 'A → I',
  'ei': 'E → I',
  'ui': 'U → I',
  'ao': 'A → O',
  'ou': 'O → U',
  'iu': 'I → U',
  'ie': 'I → E',
  'üe': 'Ü → E',
  'er': 'E + R',
  'an': 'A + N',
  'en': 'E + N',
  'in': 'I + N',
  'un': 'U + N',
  'ün': 'Ü + N',
  'ang': 'A + NG',
  'eng': 'E + NG',
  'ing': 'I + NG',
  'ong': 'O + NG'
};

function getScoreColor(score?: number): string {
  if (score === undefined) return 'text-gray-400';
  if (score >= 80) return 'text-green-600';
  if (score >= 50) return 'text-amber-500';
  return 'text-red-500';
}

function getScoreBg(score?: number): string {
  if (score === undefined) return 'bg-gray-100';
  if (score >= 80) return 'bg-green-100';
  if (score >= 50) return 'bg-amber-100';
  return 'bg-red-100';
}

export function SyllableBreakdownComponent({ analysis, showDetails = true }: SyllableBreakdownProps) {
  if (!analysis || analysis.syllables.length === 0) {
    return (
      <div className="text-xs text-gray-400 p-2">
        Chưa có dữ liệu phân tích âm tiết
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Accuracy summary */}
      <div className="flex gap-2 mb-3">
        <div className={`flex-1 rounded-md px-2 py-1.5 ${getScoreBg(analysis.initialAccuracy)}`}>
          <div className="text-[9px] text-gray-500 font-medium">Âm đầu</div>
          <div className={`text-sm font-bold ${getScoreColor(analysis.initialAccuracy)}`}>
            {Math.round(analysis.initialAccuracy)}%
          </div>
        </div>
        <div className={`flex-1 rounded-md px-2 py-1.5 ${getScoreBg(analysis.finalAccuracy)}`}>
          <div className="text-[9px] text-gray-500 font-medium">Âm cuối</div>
          <div className={`text-sm font-bold ${getScoreColor(analysis.finalAccuracy)}`}>
            {Math.round(analysis.finalAccuracy)}%
          </div>
        </div>
        <div className={`flex-1 rounded-md px-2 py-1.5 ${getScoreBg(analysis.toneAccuracy)}`}>
          <div className="text-[9px] text-gray-500 font-medium">Thanh điệu</div>
          <div className={`text-sm font-bold ${getScoreColor(analysis.toneAccuracy)}`}>
            {Math.round(analysis.toneAccuracy)}%
          </div>
        </div>
      </div>

      {/* Syllable breakdown */}
      {showDetails && (
        <div className="space-y-1.5">
          {analysis.syllables.map((syllable, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 border border-gray-100"
            >
              {/* Character */}
              <div className="w-8 text-center">
                <span className="text-base font-bold text-gray-800">
                  {syllable.character || '?'}
                </span>
              </div>

              {/* Pinyin with tone */}
              <div className="flex flex-col">
                <span className="text-sm font-bold text-gray-700">
                  {syllable.pinyin}
                </span>
                {showDetails && (
                  <span className="text-[9px] text-gray-400">
                    {TONE_LABELS[syllable.tone]}
                  </span>
                )}
              </div>

              {/* Initial */}
              <div className={`flex-1 rounded px-1.5 py-0.5 ${getScoreBg(syllable.initialScore)}`}>
                <div className="text-[9px] text-gray-400">Đầu</div>
                <div className={`text-xs font-bold ${getScoreColor(syllable.initialScore)}`}>
                  {syllable.initial || '-'}
                </div>
                {showDetails && syllable.initial && (
                  <div className="text-[8px] text-gray-400 leading-tight">
                    {INITIAL_DESCRIPTIONS[syllable.initial] || ''}
                  </div>
                )}
              </div>

              {/* Final */}
              <div className={`flex-1 rounded px-1.5 py-0.5 ${getScoreBg(syllable.finalScore)}`}>
                <div className="text-[9px] text-gray-400">Cuối</div>
                <div className={`text-xs font-bold ${getScoreColor(syllable.finalScore)}`}>
                  {syllable.final || '-'}
                </div>
                {showDetails && syllable.final && (
                  <div className="text-[8px] text-gray-400 leading-tight">
                    {FINAL_DESCRIPTIONS[syllable.final] || ''}
                  </div>
                )}
              </div>

              {/* Tone */}
              <div className={`w-8 rounded px-1.5 py-0.5 ${getScoreBg(syllable.toneScore)}`}>
                <div className="text-[9px] text-gray-400">Tone</div>
                <div 
                  className="text-sm font-bold"
                  style={{ color: TONE_COLORS[syllable.tone] }}
                >
                  {syllable.tone}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

interface SyllableCardProps {
  syllable: SyllableBreakdown;
}

export function SyllableCard({ syllable }: SyllableCardProps) {
  return (
    <div className="inline-flex flex-col items-center p-2 rounded-lg bg-white border border-gray-200 shadow-sm">
      <span className="text-xl font-bold text-gray-800">{syllable.character || '?'}</span>
      <span className="text-sm font-medium text-gray-600">{syllable.pinyin}</span>
      <div 
        className="mt-1 px-2 py-0.5 rounded-full text-xs font-bold text-white"
        style={{ backgroundColor: TONE_COLORS[syllable.tone] }}
      >
        {TONE_LABELS[syllable.tone]}
      </div>
      <div className="mt-1 text-[9px] text-gray-400 text-center">
        {syllable.initial}/{syllable.final}
      </div>
    </div>
  );
}

export function SyllableSequence({ syllables }: { syllables: SyllableBreakdown[] }) {
  return (
    <div className="flex gap-2 justify-center">
      {syllables.map((s, i) => (
        <React.Fragment key={i}>
          <SyllableCard syllable={s} />
          {i < syllables.length - 1 && (
            <div className="flex items-center text-gray-300">→</div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}