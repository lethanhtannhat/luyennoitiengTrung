'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Target, Award, CheckCircle2, AlertCircle, Mic, Waves } from 'lucide-react';
import { PronunciationAssessment, PronunciationCharacterResult } from '@/types';
import { useDetailedAnalysis } from '@/hooks/useDetailedAnalysis';
import { ToneVisualizer } from './ToneVisualizer';
import { SyllableBreakdownComponent } from './SyllableBreakdown';

interface PracticeResultPanelProps {
  assessment: PronunciationAssessment;
  targetText: string;
}

function isChineseCharacter(character: string): boolean {
  return /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/u.test(character);
}

function getStatusColor(status: PronunciationCharacterResult['status'] | 'neutral') {
  if (status === 'correct') return 'text-emerald-500 bg-emerald-50 ring-emerald-100';
  if (status === 'partial') return 'text-amber-500 bg-amber-50 ring-amber-100';
  if (status === 'wrong') return 'text-rose-500 bg-rose-50 ring-rose-100';
  return 'text-text-muted bg-gray-50 ring-gray-100';
}

function MiniStat({ label, value, icon: Icon }: { 
  label: string; 
  value: number; 
  icon: React.ElementType;
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-bg-main p-4 ring-1 ring-gray-100">
      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white shadow-sm">
        <Icon className="h-4 w-4 text-brand-primary" />
      </div>
      <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{label}</p>
      <p className="text-lg font-bold text-text-main">{value}</p>
    </div>
  );
}

export function PracticeResultPanel({ assessment, targetText }: PracticeResultPanelProps) {
  const detailedAnalysis = useDetailedAnalysis(assessment as any);
  let charIdx = 0;

  return (
    <div className="space-y-3">
      {/* Header with score */}
      <div className="flex items-center gap-3">
        <div className="relative flex h-12 w-12 items-center justify-center">
          <svg className="h-full w-full -rotate-90">
              <circle cx="24" cy="24" r="20" fill="transparent" stroke="#F3F4F6" strokeWidth="4"/>
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="transparent"
                stroke="#7C3AED"
                strokeWidth="4"
                strokeDasharray={`${(assessment.overallScore / 100) * 125.6} 125.6`}
                strokeLinecap="round"
              />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-bold text-text-main">{assessment.overallScore}</span>
          </div>
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold text-text-main">{assessment.summary}</p>
          <div className="flex items-center gap-1 text-[9px] text-text-muted">
            <Award className="h-2.5 w-2.5" />
            <span>AI analyzed</span>
          </div>
        </div>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-4 gap-1.5">
        <div className="rounded-lg bg-gray-50 p-1.5 text-center">
          <p className="text-[8px] text-gray-400 uppercase">Accuracy</p>
          <p className="text-sm font-bold text-gray-700">{assessment.accuracyScore}</p>
        </div>
        <div className="rounded-lg bg-gray-50 p-1.5 text-center">
          <p className="text-[8px] text-gray-400 uppercase">Tone</p>
          <p className="text-sm font-bold text-gray-700">{assessment.toneScore}</p>
        </div>
        <div className="rounded-lg bg-gray-50 p-1.5 text-center">
          <p className="text-[8px] text-gray-400 uppercase">Fluency</p>
          <p className="text-sm font-bold text-gray-700">{assessment.fluencyScore}</p>
        </div>
        <div className="rounded-lg bg-gray-50 p-1.5 text-center">
          <p className="text-[8px] text-gray-400 uppercase">Clarity</p>
          <p className="text-sm font-bold text-gray-700">{assessment.clarityScore}</p>
        </div>
      </div>

      {/* Detailed Analysis Section */}
      {detailedAnalysis && detailedAnalysis.syllableAnalysis && (
        <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-gray-100">
          <div className="mb-2 flex items-center gap-1.5">
            <Waves className="h-3.5 w-3.5 text-brand-primary" />
            <p className="text-[10px] font-bold text-text-main">Phân tích chi tiết</p>
          </div>
          
          {/* Tone Visualizer */}
          {detailedAnalysis.expectedToneContour && (
            <div className="mb-3">
              <ToneVisualizer expectedContour={detailedAnalysis.expectedToneContour} />
            </div>
          )}

          {/* Syllable Breakdown */}
          <SyllableBreakdownComponent analysis={detailedAnalysis.syllableAnalysis} showDetails={true} />
        </div>
      )}

      {/* Character Breakdown */}
      <div className="rounded-xl bg-gray-50 p-3">
         <p className="mb-2 text-[9px] font-bold text-text-muted uppercase tracking-wider">Phân tích từng ký tự</p>
         <div className="flex flex-wrap gap-2">
            {Array.from(targetText).map((char, i) => {
              if (!isChineseCharacter(char)) return <span key={i} className="text-lg font-bold text-text-muted self-center">{char}</span>;
              const result = assessment.characterResults[charIdx++];
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold shadow-sm ring-1.5 ${getStatusColor(result?.status || 'neutral')}`}>
                    {char}
                  </div>
                  <span className="text-[8px] font-bold text-text-muted uppercase">{result?.expectedPinyin}</span>
                </div>
              );
            })}
         </div>
      </div>

      {/* Feedback */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-100">
           <div className="mb-1.5 flex items-center gap-1.5 text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <p className="text-[9px] font-bold uppercase">Ưu điểm</p>
           </div>
           <p className="text-[10px] font-medium text-emerald-800 leading-tight">
             {assessment.matchedCharacters.length > 0 ? assessment.matchedCharacters.join(', ') : 'Tiếp tục luyện tập'}
           </p>
        </div>
        
        <div className="rounded-xl bg-rose-50 p-3 ring-1 ring-rose-100">
           <div className="mb-1.5 flex items-center gap-1.5 text-rose-600">
              <AlertCircle className="h-3.5 w-3.5" />
              <p className="text-[9px] font-bold uppercase">Cần cải thiện</p>
           </div>
           <p className="text-[10px] font-medium text-rose-800 leading-tight">
             {assessment.missingCharacters.length > 0 ? assessment.missingCharacters.join(', ') : 'Phát âm tốt!'}
           </p>
        </div>
      </div>

      {/* Tips */}
    </div>
  );
}
