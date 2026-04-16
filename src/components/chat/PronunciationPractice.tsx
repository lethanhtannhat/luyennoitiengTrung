'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Mic,
  RefreshCcw,
  ChevronRight,
  ChevronLeft,
  History,
  Target,
  BookOpen,
  Sparkles,
  Lightbulb,
  X
} from 'lucide-react';
import { PronunciationAssessment, PronunciationHistoryEntry } from '@/types';
import { aiService } from '@/services/ai.service';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { useLessons, Lesson, LessonExample } from '@/hooks/useLessons';
import {
  buildDaySummaries,
  buildSentenceSummaries,
  calculateHistoryStreak,
  averageHistoryScore,
  formatDayKey
} from '@/lib/pronunciationHistory';
import { PracticeResultPanel } from './PracticeResultPanel';
import { PracticeHistoryPanel } from './PracticeHistoryPanel';
import { WaveformDisplay } from './WaveformDisplay';

interface PronunciationPracticeProps {
  lessonId?: string;
  targets?: Array<{
    id: string;
    text: string;
    translation?: string;
    pinyin?: string;
  }>;
  onSpeak: (text: string) => void;
}

const STORAGE_KEY = 'pronunciation-history';

export function PronunciationPractice({ lessonId, targets: providedTargets, onSpeak }: PronunciationPracticeProps) {
  const [activeTargetIndex, setActiveTargetIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [assessment, setAssessment] = useState<PronunciationAssessment | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<PronunciationHistoryEntry[]>([]);

  const { currentLesson, lessonMastery, selectLesson, updateMastery, getLessonStatus } = useLessons(lessonId);
  const lessonStatus = lessonId ? getLessonStatus(lessonId) : 'not-started';
  const mastery = lessonId ? lessonMastery[lessonId] : null;

  const targets = currentLesson?.examples.map((ex: LessonExample, idx: number) => ({
    id: `${currentLesson.id}-${idx}`,
    text: ex.text,
    translation: ex.translation,
    pinyin: ex.pinyin
  })) || providedTargets || [];

  const activeTarget = targets[activeTargetIndex];
  const { isListening, transcript, confidence, isSupported, startListening, stopListening, resetTranscript } = useSpeechRecognition({ lang: 'zh-CN' });
  
  // Audio recorder for capturing actual audio for detailed scoring
  const { audioMetrics, isRecording: isAudioRecording, startRecording: startAudioRecording, stopRecording: stopAudioRecording, waveformData } = useAudioRecorder();
  
  const isEvaluatingRef = useRef(false);
  const lastEvaluatedRef = useRef<string>('');

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse history:', e);
      }
    }
  }, []);

  // Derived stats for history panel
  const daySummaries = buildDaySummaries(history);
  const sentenceSummaries = buildSentenceSummaries(history);
  const streak = calculateHistoryStreak(history);

  const todayKey = formatDayKey(Date.now());
  const todayEntries = history.filter(h => formatDayKey(h.timestamp) === todayKey);
  const todayAverage = averageHistoryScore(todayEntries);
  const todayCount = todayEntries.length;

  const evaluateResult = useCallback(async (recognizedText: string, recognizedConfidence: number | undefined) => {
    if (!activeTarget || isEvaluatingRef.current) return;
    isEvaluatingRef.current = true;
    setIsEvaluating(true);

    try {
      const result = await aiService.evaluatePronunciation(
        activeTarget.text,
        recognizedText,
        recognizedConfidence ?? 0,
        audioMetrics
      );

      if (result) {
        setAssessment(result);

        const newEntry: PronunciationHistoryEntry = {
          id: `practice-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
          assessment: result
        };
        const updatedHistory = [newEntry, ...history];
        setHistory(updatedHistory);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
      }
    } catch (error) {
      console.error('Evaluation failed:', error);
    } finally {
      setIsEvaluating(false);
      isEvaluatingRef.current = false;
    }
  }, [activeTarget, history, audioMetrics]);

  // When speech recognition stops and we have a transcript, evaluate it
  useEffect(() => {
    if (!isListening && transcript && !isEvaluatingRef.current && transcript !== lastEvaluatedRef.current) {
      lastEvaluatedRef.current = transcript;
      evaluateResult(transcript, confidence);
    }
  }, [isListening, transcript, confidence, evaluateResult]);

  const handleRecord = () => {
    if (!activeTarget || isEvaluating) return;

    if (isListening) {
      // Stop both speech recognition and audio recording
      stopListening();
      stopAudioRecording();
    } else {
      resetTranscript();
      lastEvaluatedRef.current = '';
      setAssessment(null);
      setIsRecording(true);
      // Start audio recording first, then speech recognition
      startAudioRecording();
      startListening();
    }
  };

  const handleSelectTarget = (index: number) => {
    if (index === activeTargetIndex) return;
    setActiveTargetIndex(index);
    setAssessment(null);
    resetTranscript();
    lastEvaluatedRef.current = '';
    if (isListening) stopListening();
  };

  // Sync isRecording with isListening
  useEffect(() => {
    if (!isListening) {
      setIsRecording(false);
    }
  }, [isListening]);

  const nextTarget = () => {
    if (activeTargetIndex < targets.length - 1) {
      handleSelectTarget(activeTargetIndex + 1);
    }
  };

  const prevTarget = () => {
    if (activeTargetIndex > 0) {
      handleSelectTarget(activeTargetIndex - 1);
    }
  };

  const isLastExample = activeTargetIndex === targets.length - 1;
  const isFirstExample = activeTargetIndex === 0;
  const progress = targets.length > 0 ? ((activeTargetIndex + 1) / targets.length) * 100 : 0;
  const hasPracticedAll = progress === 100;

  const handleComplete = () => {
    if (lessonId) {
      // Silent completion - no notification
    }
  };

  useEffect(() => {
    if (lessonId && assessment) {
      const score = (assessment.accuracyScore + assessment.toneScore) / 2;
      const completed = activeTargetIndex + 1;
      updateMastery(lessonId, score, completed);
    }
  }, [assessment, lessonId, activeTargetIndex, updateMastery]);

  if (targets.length === 0 && !currentLesson) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-[3rem] bg-brand-primary/10 text-brand-primary">
          <History className="h-12 w-12" />
        </div>
        <h3 className="text-2xl font-bold text-text-main">No Practice Material Yet</h3>
        <p className="mt-2 max-w-sm text-sm font-medium text-text-muted">
           Hãy trò chuyện với Xiao Ming trước để thu thập các câu hội thoại cần luyện tập nhé!
        </p>
      </div>
    );
  }

  if (targets.length === 0 && currentLesson) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-[3rem] bg-brand-primary/10 text-brand-primary">
          <BookOpen className="h-12 w-12" />
        </div>
        <h3 className="text-2xl font-bold text-text-main">{currentLesson.title}</h3>
        <p className="mt-2 max-w-sm text-sm font-medium text-text-muted">
          {currentLesson.description}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 h-full min-h-0">
      {/* Header - Ultra compact */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          {currentLesson ? (
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-brand-primary" />
              <h2 className="text-sm font-bold text-text-main">{currentLesson.title}</h2>
              {lessonStatus === 'mastered' && (
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              )}
            </div>
          ) : (
            <h2 className="text-sm font-bold text-text-main">Luyện phát âm</h2>
          )}
        </div>
        <button
           onClick={() => setShowHistory(!showHistory)}
           className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold ${
             showHistory ? 'bg-brand-primary text-white' : 'bg-white text-text-muted ring-1 ring-gray-100'
           }`}
        >
          <History className="h-3 w-3" />
        </button>
      </div>

      {/* Progress bar inline */}
      {currentLesson && targets.length > 1 && (
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="flex-1 h-1 rounded-full bg-gray-100">
            <motion.div 
              className="h-full bg-brand-primary rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[10px] text-text-muted">{Math.round(progress)}%</span>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {showHistory ? (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex-1"
            >
              <PracticeHistoryPanel
                daySummaries={daySummaries}
                history={history}
                sentenceSummaries={sentenceSummaries}
                streak={streak}
                todayAverage={todayAverage}
                todayCount={todayCount}
              />
            </motion.div>
          ) : (
            <motion.div
              key="practice"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="flex flex-col gap-2 h-full"
            >
              {/* Main practice area - Ultra compact */}
              <div className="flex flex-col gap-2 flex-1 min-h-0">
                {/* Target Card - Ultra compact */}
                <div className="relative overflow-hidden rounded-[1.25rem] bg-white p-3 shadow-sm ring-1 ring-gray-100 flex-shrink-0">
                  <div className="absolute right-0 top-0 p-2 opacity-5">
                    <Target className="h-12 w-12" />
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-1">
                      <span className="inline-block rounded-full bg-brand-primary/10 px-1.5 py-0.5 text-[9px] font-bold text-brand-primary uppercase ring-1 ring-brand-primary/20">
                        {activeTargetIndex + 1}/{targets.length}
                      </span>
                      {lessonId && mastery && (
                        <span className="text-[9px] font-medium text-amber-500">★{mastery.masteryScore}%</span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-text-main leading-tight mb-0.5">
                      {activeTarget.text}
                    </h3>
                    
                    {activeTarget.pinyin && (
                      <p className="text-[10px] font-medium text-text-muted/70">
                        {activeTarget.pinyin}
                      </p>
                    )}
                    
                    {activeTarget.translation && (
                      <p className="text-[10px] font-medium text-text-muted/60">
                        {activeTarget.translation}
                      </p>
                    )}
                  </div>
                </div>

                {/* Controls Row - Ultra compact */}
                <div className="flex items-center justify-center gap-2 p-2 bg-white rounded-[0.75rem] shadow-sm ring-1 ring-gray-100 flex-shrink-0">
                  <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onSpeak(activeTarget.text)}
                      className="flex h-8 w-8 items-center justify-center rounded-md bg-bg-main text-text-main shadow ring-1 ring-gray-100 transition-all hover:bg-brand-primary hover:text-white"
                      title="Nghe mẫu"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </motion.button>

                  <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleRecord}
                      disabled={isEvaluating || !isSupported}
                      className={`flex h-10 w-10 items-center justify-center rounded-lg shadow-md transition-all ${
                        isRecording
                        ? 'bg-red-500 text-white animate-pulse'
                        : 'bg-brand-primary text-white'
                      } disabled:opacity-40`}
                      title={!isSupported ? 'Trình duyệt không hỗ trợ ghi âm' : isRecording ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
                  >
                      {isEvaluating ? (
                        <RefreshCcw className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                  </motion.button>

<motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => { setAssessment(null); resetTranscript(); lastEvaluatedRef.current = ''; }}
                      className="flex h-8 w-8 items-center justify-center rounded-md bg-bg-main text-text-main shadow ring-1 ring-gray-100 transition-all hover:bg-gray-200"
                      title="Thử lại"
                    >
                      <RefreshCcw className="h-3.5 w-3.5" />
                  </motion.button>
                </div>

                {/* Waveform Display */}
                {(isRecording || waveformData) && (
                  <div className="bg-white rounded-[0.75rem] p-2 shadow-sm ring-1 ring-gray-100 flex-shrink-0">
                    <WaveformDisplay
                      waveformData={waveformData}
                      isRecording={isRecording}
                      width={280}
                      height={50}
                    />
                  </div>
                )}

                {/* Score Panel */}
                <div className="flex-1 min-h-0 overflow-y-auto">
                  <AnimatePresence mode="wait">
                    {assessment ? (
                      <motion.div
                        key="result"
                        initial={{ opacity: 0, y: 3 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -3 }}
                        className="bg-white rounded-[1.25rem] p-2 shadow-md ring-1 ring-gray-100"
                      >
                        <PracticeResultPanel
                          assessment={assessment}
                          targetText={activeTarget.text}
                        />
                        <div className="flex justify-between mt-1.5 gap-1.5">
                          <motion.button
                            whileHover={{ x: -1 }}
                            onClick={prevTarget}
                            disabled={isFirstExample}
                            className="flex items-center gap-0.5 rounded-md bg-white px-2 py-1.5 font-bold text-text-main ring-1 ring-gray-200 text-[10px] transition-all hover:bg-gray-50 disabled:opacity-30"
                          >
                            <ChevronLeft className="h-3 w-3" />
                            Trước
                          </motion.button>
                          <motion.button
                            whileHover={{ x: 1 }}
                            onClick={isLastExample ? handleComplete : nextTarget}
                            className="flex items-center gap-0.5 rounded-md bg-text-main px-3 py-1.5 font-bold text-white text-[10px] shadow transition-all hover:bg-black"
                          >
                            {isLastExample ? '✓ Xong' : 'Tiếp '}
                            {!isLastExample && <ChevronRight className="h-3 w-3" />}
                          </motion.button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="placeholder"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center p-3 bg-white rounded-[1.25rem] shadow-sm ring-1 ring-gray-100"
                      >
                        <p className="text-[10px] font-medium text-text-muted">Nhấn mic để luyện tập</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
