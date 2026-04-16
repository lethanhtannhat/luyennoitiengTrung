'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { DetailedPronunciationAssessment, PronunciationAssessment } from '@/types';
import { useDetailedAnalysis } from '@/hooks/useDetailedAnalysis';
import { ToneVisualizer } from './ToneVisualizer';
import { SyllableBreakdownComponent } from './SyllableBreakdown';

interface PracticeResultPanelProps {
  assessment: PronunciationAssessment | DetailedPronunciationAssessment | null;
}

function scoreTone(score: number): { color: string; label: string } {
  if (score >= 90) return { color: 'text-emerald-600', label: 'Xuất sắc' };
  if (score >= 75) return { color: 'text-emerald-500', label: 'Rất tốt' };
  if (score >= 60) return { color: 'text-amber-500', label: 'Tốt' };
  if (score >= 40) return { color: 'text-orange-500', label: 'Cần luyện thêm' };
  return { color: 'text-red-500', label: 'Cần cải thiện' };
}

function SubScore({ label, value }: { label: string; value: number }) {
  const t = scoreTone(value);
  return (
    <div className="rounded-lg bg-gray-50 p-1.5 text-center">
      <div className="text-[8px] font-bold uppercase text-gray-500 truncate">{label}</div>
      <div className={`text-base font-bold ${t.color}`}>{Math.round(value)}</div>
    </div>
  );
}

export function PracticeResultPanel({ assessment }: PracticeResultPanelProps) {
  const detailed = useDetailedAnalysis(assessment);

  if (!assessment) return null;

  const tone = scoreTone(assessment.overallScore);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-1.5 rounded-2xl bg-white p-2.5 ring-1 ring-gray-100 overflow-hidden"
      aria-live="polite"
    >
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Điểm tổng</div>
          <div className={`text-2xl font-extrabold ${tone.color}`}>
            {Math.round(assessment.overallScore)}
            <span className="ml-0.5 text-xs font-semibold text-gray-400">/100</span>
          </div>
          <div className={`text-[10px] font-semibold ${tone.color}`}>{tone.label}</div>
        </div>
        <div className="text-right text-[10px] text-gray-500">
          <div>Bạn đọc: <span className="font-semibold text-gray-800">{assessment.recognizedText || '—'}</span></div>
        </div>
      </div>

      {/* Sub-scores grid */}
      <div className="grid grid-cols-5 gap-1">
        <SubScore label="Chính xác" value={assessment.accuracyScore} />
        <SubScore label="Lưu loát" value={assessment.fluencyScore} />
        <SubScore label="Thanh điệu" value={assessment.toneScore} />
        <SubScore label="Rõ ràng" value={assessment.clarityScore} />
        <SubScore label="Nhịp điệu" value={assessment.rhythmScore} />
      </div>

      {/* Visualizations */}
      {detailed?.expectedToneContour && (
        <div className="flex flex-col items-center">
          <div className="text-[10px] font-semibold text-gray-600">Thanh điệu mục tiêu</div>
          <ToneVisualizer expectedContour={detailed.expectedToneContour} width={280} height={50} />
        </div>
      )}

      {/* Syllable breakdown */}
      {detailed?.syllableAnalysis && (
        <div>
          <div className="text-[10px] font-semibold text-gray-600">Phân tích từng âm tiết</div>
          <SyllableBreakdownComponent analysis={detailed.syllableAnalysis} />
        </div>
      )}

      {/* Feedback */}
      {assessment.feedback?.length > 0 && (
        <ul className="space-y-0.5 rounded-xl bg-amber-50 p-1.5 text-xs text-amber-900 ring-1 ring-amber-100">
          {assessment.feedback.map((tip, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span>•</span><span>{tip}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}
