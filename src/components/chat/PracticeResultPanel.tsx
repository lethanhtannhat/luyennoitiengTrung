'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { DetailedPronunciationAssessment, PronunciationAssessment } from '@/types';
import { useDetailedAnalysis } from '@/hooks/useDetailedAnalysis';
import { ToneVisualizer } from './ToneVisualizer';
import { SyllableBreakdownComponent } from './SyllableBreakdown';
import { WaveformDisplay } from './WaveformDisplay';

interface PracticeResultPanelProps {
  assessment: PronunciationAssessment | DetailedPronunciationAssessment | null;
  userWaveform?: number[] | null;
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
    <div className="rounded-2xl bg-gray-50 p-3">
      <div className="text-[10px] font-bold uppercase tracking-wide text-gray-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${t.color}`}>{Math.round(value)}</div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
        <div
          className="h-full rounded-full bg-current transition-all"
          style={{ width: `${Math.max(2, Math.min(100, value))}%`, color: 'currentColor' }}
        />
      </div>
    </div>
  );
}

export function PracticeResultPanel({ assessment, userWaveform }: PracticeResultPanelProps) {
  const detailed = useDetailedAnalysis(assessment);

  if (!assessment) return null;

  const tone = scoreTone(assessment.overallScore);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-gray-100"
      aria-live="polite"
    >
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-gray-500">Điểm tổng</div>
          <div className={`text-5xl font-extrabold ${tone.color}`}>
            {Math.round(assessment.overallScore)}
            <span className="ml-1 text-base font-semibold text-gray-400">/100</span>
          </div>
          <div className={`text-sm font-semibold ${tone.color}`}>{tone.label}</div>
        </div>
        <div className="text-right text-xs text-gray-500">
          <div>Bạn đọc: <span className="font-semibold text-gray-800">{assessment.recognizedText || '—'}</span></div>
          <div className="mt-0.5">{assessment.recognizedPinyin || ''}</div>
        </div>
      </div>

      {/* Sub-scores grid */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <SubScore label="Độ chính xác" value={assessment.accuracyScore} />
        <SubScore label="Lưu loát" value={assessment.fluencyScore} />
        <SubScore label="Thanh điệu" value={assessment.toneScore} />
        <SubScore label="Rõ ràng" value={assessment.clarityScore} />
        <SubScore label="Nhịp điệu" value={assessment.rhythmScore} />
      </div>

      {/* Visualizations */}
      <div className="grid gap-4 md:grid-cols-2">
        {userWaveform && userWaveform.length > 0 && (
          <div>
            <div className="mb-1 text-xs font-semibold text-gray-600">Dạng sóng của bạn</div>
            <WaveformDisplay data={userWaveform} />
          </div>
        )}
        {detailed?.expectedToneContour && (
          <div>
            <div className="mb-1 text-xs font-semibold text-gray-600">Thanh điệu mục tiêu</div>
            <ToneVisualizer expectedContour={detailed.expectedToneContour} width={320} height={90} />
          </div>
        )}
      </div>

      {/* Syllable breakdown */}
      {detailed?.syllableAnalysis && (
        <div>
          <div className="mb-2 text-xs font-semibold text-gray-600">Phân tích từng âm tiết</div>
          <SyllableBreakdownComponent analysis={detailed.syllableAnalysis} />
        </div>
      )}

      {/* Feedback */}
      {assessment.feedback?.length > 0 && (
        <ul className="space-y-1 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-100">
          {assessment.feedback.map((tip, i) => (
            <li key={i} className="flex items-start gap-2">
              <span>•</span><span>{tip}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}
