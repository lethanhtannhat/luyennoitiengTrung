'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import lessonsData from '@/data/lessons.json';
import sentencesData from '@/data/sentences.json';
import vocabularyData from '@/data/vocabulary.json';

const STORAGE_KEYS = {
  lessons: 'practice-mastery-lessons',
  sentences: 'practice-mastery-sentences',
  vocabulary: 'practice-mastery-vocabulary'
};

const MASTERY_THRESHOLD = 80;
const PARTIAL_THRESHOLD = 50;

export type MasteryStatus = 'not-started' | 'low' | 'mid' | 'high';

export interface MasteryRecord {
  s: number; // score
  c: number; // completed
}

interface MasteryMap {
  [id: string]: MasteryRecord;
}

export interface Lesson {
  id: string;
  level: number;
  title: string;
  description: string;
  topics: string[];
  examples: { text: string; pinyin: string; translation: string }[];
}

export interface Sentence {
  text: string;
  pinyin: string;
  translation: string;
}

export interface VocabWord {
  hanzi: string;
  pinyin: string;
  translation: string;
  audio?: string;
}

interface RawSentencesData {
  metadata: { totalSentences: number };
  sentencesByLevel: Record<string, Sentence[]>;
}

interface RawVocabData {
  metadata: { totalWords: number };
  vocabulary: Record<string, VocabWord[]>;
}

function loadMastery(key: string): MasteryMap {
  if (typeof window === 'undefined') return {};
  try {
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
  } catch { }
  return {};
}

function saveMastery(key: string, mastery: MasteryMap): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(mastery));
  } catch (e) {
    console.error('Failed to save mastery:', e);
  }
}

function getStatus(mastery: MasteryRecord | undefined): MasteryStatus {
  if (!mastery || mastery.c === 0) return 'not-started';
  if (mastery.s >= MASTERY_THRESHOLD) return 'high';
  if (mastery.s >= PARTIAL_THRESHOLD) return 'mid';
  return 'low';
}

export function usePracticeData() {
  const [lessonsMastery, setLessonsMastery] = useState<MasteryMap>({});
  const [sentencesMastery, setSentencesMastery] = useState<MasteryMap>({});
  const [vocabMastery, setVocabMastery] = useState<MasteryMap>({});

  useEffect(() => {
    setLessonsMastery(loadMastery(STORAGE_KEYS.lessons));
    setSentencesMastery(loadMastery(STORAGE_KEYS.sentences));
    setVocabMastery(loadMastery(STORAGE_KEYS.vocabulary));
  }, []);

  const lessons = useMemo(() => {
    const data = lessonsData as { lessons?: Lesson[] };
    return data.lessons || [];
  }, []);

  const sentencesByLevel = useMemo(() => {
    const data = sentencesData as RawSentencesData;
    return data.sentencesByLevel || {};
  }, []);

  const vocabularyByLevel = useMemo(() => {
    const data = vocabularyData as RawVocabData;
    return data.vocabulary || {};
  }, []);

  const allSentences = useMemo(() => {
    const result: { level: number; data: Sentence; index: number }[] = [];
    Object.entries(sentencesByLevel).forEach(([level, sentences]) => {
      sentences.forEach((sentence, index) => {
        result.push({ level: parseInt(level), data: sentence, index });
      });
    });
    return result;
  }, [sentencesByLevel]);

  const allVocabulary = useMemo(() => {
    const result: { level: number; data: VocabWord; index: number }[] = [];
    Object.entries(vocabularyByLevel).forEach(([level, words]) => {
      words.forEach((word, index) => {
        result.push({ level: parseInt(level), data: word, index });
      });
    });
    return result;
  }, [vocabularyByLevel]);

  const categoryDefinitions = useMemo(() => {
    const categories = new Map<string, string>();
    lessons.forEach(lesson => {
      (lesson.topics || []).forEach(topic => {
        if (!categories.has(topic)) {
          categories.set(topic, topic);
        }
      });
    });
    return Array.from(categories.entries()).map(([id, name]) => ({ id, name }));
  }, [lessons]);

  const updateMastery = useCallback((
    type: 'lessons' | 'sentences' | 'vocabulary',
    id: string,
    score: number,
    completed: number,
    total: number
  ) => {
    const record: MasteryRecord = { s: score, c: completed };

    if (type === 'lessons') {
      const updated = { ...lessonsMastery, [id]: record };
      setLessonsMastery(updated);
      saveMastery(STORAGE_KEYS.lessons, updated);
    } else if (type === 'sentences') {
      const updated = { ...sentencesMastery, [id]: record };
      setSentencesMastery(updated);
      saveMastery(STORAGE_KEYS.sentences, updated);
    } else {
      const updated = { ...vocabMastery, [id]: record };
      setVocabMastery(updated);
      saveMastery(STORAGE_KEYS.vocabulary, updated);
    }
  }, [lessonsMastery, sentencesMastery, vocabMastery]);

  const getLessonStatus = useCallback((id: string) => {
    return getStatus(lessonsMastery[id]);
  }, [lessonsMastery]);

  const getSentenceStatus = useCallback((id: string) => {
    return getStatus(sentencesMastery[id]);
  }, [sentencesMastery]);

  const getVocabStatus = useCallback((id: string) => {
    return getStatus(vocabMastery[id]);
  }, [vocabMastery]);

  const getLessonsByCategory = useCallback((category: string) => {
    return lessons.filter(l => (l.topics || []).includes(category));
  }, [lessons]);

  const getSentencesByLevel = useCallback((level: number) => {
    return sentencesByLevel[level] || [];
  }, [sentencesByLevel]);

  const getVocabByLevel = useCallback((level: number) => {
    return vocabularyByLevel[level] || [];
  }, [vocabularyByLevel]);

  const getProgressStats = useCallback(() => {
    const lessonStats = { learned: 0, inProgress: 0, total: lessons.length };
    Object.values(lessonsMastery).forEach(m => {
      if (m.s >= MASTERY_THRESHOLD) lessonStats.learned++;
      else if (m.s > 0) lessonStats.inProgress++;
    });

    const sentenceStats = { learned: 0, inProgress: 0, total: allSentences.length };
    Object.values(sentencesMastery).forEach(m => {
      if (m.s >= MASTERY_THRESHOLD) sentenceStats.learned++;
      else if (m.s > 0) sentenceStats.inProgress++;
    });

    const vocabStats = { learned: 0, inProgress: 0, total: allVocabulary.length };
    Object.values(vocabMastery).forEach(m => {
      if (m.s >= MASTERY_THRESHOLD) vocabStats.learned++;
      else if (m.s > 0) vocabStats.inProgress++;
    });

    return { lessons: lessonStats, sentences: sentenceStats, vocabulary: vocabStats };
  }, [lessons, lessonsMastery, sentencesMastery, vocabMastery, allSentences, allVocabulary]);

  return {
    lessons,
    sentencesByLevel,
    vocabularyByLevel,
    categoryDefinitions,
    lessonsMastery,
    sentencesMastery,
    vocabMastery,
    updateMastery,
    getLessonStatus,
    getSentenceStatus,
    getVocabStatus,
    getLessonsByCategory,
    getSentencesByLevel,
    getVocabByLevel,
    getProgressStats
  };
}