'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Square, Volume2, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useLessons } from '@/hooks/useLessons';
import { useProgressStore } from '@/stores/useProgressStore';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import {
  appendHistory,
  loadHistory,
} from '@/lib/pronunciationHistory';
import {
  decodeBlob,
  extractFeatures,
  compareFeatures,
  featuresToMetrics,
  type AudioFeatures,
} from '@/lib/audioAnalysis';
import type {
  PronunciationAssessment,
  PronunciationHistoryEntry,
} from '@/types';
import { WaveformDisplay } from './WaveformDisplay';
import { PracticeResultPanel } from './PracticeResultPanel';

interface Target {
  id: string;
  text: string;
  pinyin?: string;
  translation?: string;
}

interface PronunciationPracticeProps {
  lessonId?: string;
  targets?: Target[];
  onSpeak?: (text: string) => void;
  onSessionComplete?: () => void;
  onItemComplete?: (targetId: string, score: number) => void;
}

export function PronunciationPractice({ lessonId, targets: providedTargets, onSpeak, onSessionComplete, onItemComplete }: PronunciationPracticeProps) {
  const { lessons } = useLessons();
  const startPracticeSession = useProgressStore(s => s.startPracticeSession);
  const recordScore = useProgressStore(s => s.recordScore);
  const [history, setHistory] = useState<PronunciationHistoryEntry[]>([]);
  const scoredIdsRef = useRef<Set<string>>(new Set());

  const targets = useMemo<Target[]>(() => {
    if (providedTargets && providedTargets.length) return providedTargets;
    if (lessonId) {
      const lesson = lessons.find(l => l.id === lessonId);
      if (lesson) {
        return lesson.examples.map((e, i) => ({
          id: `${lesson.id}-${i}`,
          text: e.text,
          pinyin: e.pinyin,
          translation: e.translation,
        }));
      }
    }
    return [];
  }, [providedTargets, lessonId, lessons]);

  const [index, setIndex] = useState(0);
  const target = targets[index];

  const {
    isListening,
    transcript,
    confidence,
    isSupported: isSpeechSupported,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition({ lang: 'zh-CN' });

  const {
    isRecording,
    isSupported: isRecorderSupported,
    error: recorderError,
    waveformLive,
    lastWaveform,
    startRecording,
    stopRecording,
    reset: resetRecorder,
  } = useAudioRecorder({
    onSilence: () => handleStopRef.current(),
    silenceThreshold: 1500,
    maxDurationMs: 8000,
  });

  const [assessment, setAssessment] = useState<PronunciationAssessment | null>(null);
  const [isScoring, setIsScoring] = useState(false);
  const refCacheRef = useRef<Map<string, AudioFeatures>>(new Map());
  const handleStopRef = useRef<() => void>(() => {});

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  useEffect(() => {
    if (lessonId && targets.length > 0) {
      scoredIdsRef.current = new Set();
      startPracticeSession(lessonId, targets.length);
    }
  }, [lessonId, targets.length, startPracticeSession]);

  useEffect(() => {
    setAssessment(null);
    resetTranscript();
    resetRecorder();
  }, [index, resetTranscript, resetRecorder]);

  const ensureReferenceFeatures = useCallback(async (text: string): Promise<AudioFeatures | null> => {
    const cached = refCacheRef.current.get(text);
    if (cached) return cached;
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) return null;
      const blob = await res.blob();
      const buf = await decodeBlob(blob);
      const feats = extractFeatures(buf);
      refCacheRef.current.set(text, feats);
      return feats;
    } catch (e) {
      console.warn('Reference audio unavailable', e);
      return null;
    }
  }, []);

  const handleStart = useCallback(async () => {
    if (!target) return;
    setAssessment(null);
    resetTranscript();
    resetRecorder();
    ensureReferenceFeatures(target.text);
    await startRecording();
    if (isSpeechSupported) startListening();
  }, [target, resetTranscript, resetRecorder, startRecording, startListening, isSpeechSupported, ensureReferenceFeatures]);

  const handleStop = useCallback(async () => {
    if (!target) return;
    if (isListening) stopListening();
    const recResult = await stopRecording();
    setIsScoring(true);
    try {
      const refFeatures = await ensureReferenceFeatures(target.text);
      const comparison = recResult && refFeatures ? compareFeatures(recResult.features, refFeatures) : undefined;
      const res = await fetch('/api/pronunciation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetText: target.text,
          recognizedText: transcript,
          confidence,
          audioMetrics: recResult ? featuresToMetrics(recResult.features) : undefined,
          comparison,
        }),
      });
      const data = await res.json();
      if (data.assessment) {
        setAssessment(data.assessment);
        const entry = appendHistory(data.assessment, {
          sourceTargetId: target.id,
          sourceTranslation: target.translation,
        });
        setHistory(prev => [...prev, entry]);
        const score = typeof data.assessment?.overallScore === 'number' ? data.assessment.overallScore : 0;
        recordScore(score);
        onItemComplete?.(target.id, score);
      }
    } catch (e) {
      console.error('Scoring failed', e);
    } finally {
      setIsScoring(false);
    }
  }, [target, isListening, stopListening, stopRecording, transcript, confidence, ensureReferenceFeatures, recordScore, onItemComplete]);

  useEffect(() => {
    handleStopRef.current = handleStop;
  }, [handleStop]);

  const canRecord = isRecorderSupported && !!target;
  const handlePrev = () => setIndex(i => Math.max(0, i - 1));
  const handleNext = () => setIndex(i => Math.min(targets.length - 1, i + 1));

  if (targets.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-gray-500">
        Chưa có câu luyện tập nào.
      </div>
    );
  }

  return (
    <div className="flex h-full gap-2 overflow-hidden">
      <div className="flex-1 min-w-0 flex flex-col gap-1.5 overflow-hidden">
        <div className="shrink-0 rounded-xl bg-white p-2 ring-1 ring-gray-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-500">
              Câu {index + 1}/{targets.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                disabled={index === 0}
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-30"
                aria-label="Câu trước"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={index === targets.length - 1}
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-30"
                aria-label="Câu sau"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-1 text-xl font-bold text-gray-900">{target.text}</div>
          {target.pinyin && <div className="text-sm font-medium text-brand-primary">{target.pinyin}</div>}
          {target.translation && <div className="text-xs text-gray-500">{target.translation}</div>}

          {onSpeak && (
            <button
              type="button"
              onClick={() => onSpeak(target.text)}
              className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-brand-primary/10 px-2 py-1 text-xs font-bold text-brand-primary transition-colors hover:bg-brand-primary hover:text-white"
            >
              <Volume2 className="h-3.5 w-3.5" /> Nghe mẫu
            </button>
          )}
        </div>

        <div className="shrink-0 rounded-xl bg-white p-2 ring-1 ring-gray-100">
          <WaveformDisplay
            data={isRecording ? waveformLive : (lastWaveform ?? waveformLive)}
            isActive={isRecording}
            height={48}
            empty={recorderError ?? 'Nhấn để bắt đầu'}
          />

          <div className="mt-1.5 flex items-center justify-center gap-2">
            {!isRecording ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={handleStart}
                disabled={!canRecord || isScoring}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 text-white shadow-lg shadow-amber-500/30 transition-colors hover:bg-amber-600 disabled:opacity-40"
                aria-label="Bắt đầu ghi âm"
              >
                <Mic className="h-5 w-5" />
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={handleStop}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30 transition-colors hover:bg-red-600"
                aria-label="Dừng ghi âm"
              >
                <Square className="h-5 w-5" />
              </motion.button>
            )}
            {(assessment || transcript) && !isRecording && (
              <button
                type="button"
                onClick={handleStart}
                className="flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-200"
              >
                <RotateCcw className="h-3 w-3" /> Thử lại
              </button>
            )}
          </div>

          <div className="mt-1 text-center text-xs text-gray-500">
            {isRecording && 'Đang ghi âm...'}
            {!isRecording && isScoring && 'Đang chấm điểm...'}
            {!isRecording && !isScoring && transcript && <>Nhận diện: <strong>{transcript}</strong></>}
            {!isRecording && !isScoring && !transcript && !isSpeechSupported && (
              <span className="text-red-500">Trình duyệt không hỗ trợ nhận diện giọng nói. Hãy dùng Chrome.</span>
            )}
          </div>

          {assessment && (
            <div className="mt-2 flex justify-center">
              <button
                type="button"
                onClick={() => onSessionComplete?.()}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-600"
              >
                Hoàn thành bài học
              </button>
            </div>
          )}
        </div>
      </div>

      <aside className="flex-1 min-w-0 overflow-y-auto">
        {assessment ? (
          <PracticeResultPanel assessment={assessment} />
        ) : (
          <div className="rounded-xl bg-gray-50 p-4 text-center text-xs text-gray-400">
            Chưa có kết quả
          </div>
        )}
      </aside>
    </div>
  );
}