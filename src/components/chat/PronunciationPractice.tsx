'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Square, Volume2, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useLessons } from '@/hooks/useLessons';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import {
  appendHistory,
  clearHistory,
  groupByDay,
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
import { PracticeHistoryPanel } from './PracticeHistoryPanel';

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
}

export function PronunciationPractice({ lessonId, targets: providedTargets, onSpeak }: PronunciationPracticeProps) {
  const { lessons } = useLessons();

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
  } = useAudioRecorder();

  const [assessment, setAssessment] = useState<PronunciationAssessment | null>(null);
  const [isScoring, setIsScoring] = useState(false);
  const [history, setHistory] = useState<PronunciationHistoryEntry[]>([]);

  // Cache reference audio features per target text
  const refCacheRef = useRef<Map<string, AudioFeatures>>(new Map());

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  // Reset result when switching target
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
    // Kick off reference fetch in background (non-blocking)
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
      }
    } catch (e) {
      console.error('Scoring failed', e);
    } finally {
      setIsScoring(false);
    }
  }, [target, isListening, stopListening, stopRecording, transcript, confidence, ensureReferenceFeatures]);

  const canRecord = isRecorderSupported && !!target;

  const handlePrev = () => setIndex(i => Math.max(0, i - 1));
  const handleNext = () => setIndex(i => Math.min(targets.length - 1, i + 1));

  const days = useMemo(() => groupByDay(history), [history]);

  if (targets.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-gray-500">
        Chưa có câu luyện tập nào.
      </div>
    );
  }

  return (
    <div className="flex h-full gap-4 overflow-hidden">
      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto pr-2">
        {/* Target card */}
        <div className="rounded-3xl bg-white p-6 ring-1 ring-gray-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-500">
              Câu {index + 1}/{targets.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                disabled={index === 0}
                className="rounded-xl p-2 text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-30"
                aria-label="Câu trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={index === targets.length - 1}
                className="rounded-xl p-2 text-gray-500 transition-colors hover:bg-gray-100 disabled:opacity-30"
                aria-label="Câu sau"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 text-4xl font-bold text-gray-900">{target.text}</div>
          {target.pinyin && <div className="mt-1 text-base font-medium text-brand-primary">{target.pinyin}</div>}
          {target.translation && <div className="mt-1 text-sm text-gray-500">{target.translation}</div>}

          {onSpeak && (
            <button
              type="button"
              onClick={() => onSpeak(target.text)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-primary/10 px-3 py-2 text-xs font-bold text-brand-primary transition-colors hover:bg-brand-primary hover:text-white"
            >
              <Volume2 className="h-4 w-4" /> Nghe mẫu
            </button>
          )}
        </div>

        {/* Recorder */}
        <div className="rounded-3xl bg-white p-6 ring-1 ring-gray-100">
          <WaveformDisplay
            data={isRecording ? waveformLive : (lastWaveform ?? waveformLive)}
            isActive={isRecording}
            height={100}
            empty={recorderError ?? 'Nhấn để bắt đầu'}
          />

          <div className="mt-4 flex items-center justify-center gap-3">
            {!isRecording ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={handleStart}
                disabled={!canRecord || isScoring}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-500 text-white shadow-lg shadow-amber-500/30 transition-colors hover:bg-amber-600 focus:outline-none focus:ring-4 focus:ring-amber-300 disabled:opacity-40"
                aria-label="Bắt đầu ghi âm"
              >
                <Mic className="h-7 w-7" />
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={handleStop}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30 transition-colors hover:bg-red-600 focus:outline-none focus:ring-4 focus:ring-red-300"
                aria-label="Dừng ghi âm"
              >
                <Square className="h-6 w-6" />
              </motion.button>
            )}
            {(assessment || transcript) && !isRecording && (
              <button
                type="button"
                onClick={handleStart}
                className="flex items-center gap-1 rounded-xl bg-gray-100 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-200"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Thử lại
              </button>
            )}
          </div>

          <div className="mt-3 text-center text-xs text-gray-500">
            {isRecording && 'Đang ghi âm...'}
            {!isRecording && isScoring && 'Đang chấm điểm...'}
            {!isRecording && !isScoring && transcript && <>Nhận diện: <strong>{transcript}</strong></>}
            {!isRecording && !isScoring && !transcript && !isSpeechSupported && (
              <span className="text-red-500">Trình duyệt không hỗ trợ nhận diện giọng nói. Hãy dùng Chrome.</span>
            )}
          </div>
        </div>

        {assessment && <PracticeResultPanel assessment={assessment} userWaveform={lastWaveform} />}
      </div>

      {/* History column */}
      <aside className="hidden w-80 shrink-0 overflow-y-auto lg:block">
        <PracticeHistoryPanel
          days={days}
          onSelectSentence={(text) => {
            const idx = targets.findIndex(t => t.text === text);
            if (idx >= 0) setIndex(idx);
          }}
          onClear={() => { clearHistory(); setHistory([]); }}
        />
      </aside>
    </div>
  );
}
