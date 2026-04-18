'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import lessonsJson from '@/data/lessons.json';

interface RawLesson {
  id: string;
  level: number;
  title: string;
  description?: string;
  topics?: string[];
  focus?: { initials: string[]; finals: string[] };
  toneRules?: string[];
  examples: LessonExample[];
  difficulty?: number;
  prerequisiteIds?: string[];
  estimatedTime?: number;
}

interface RawMetadata {
  version?: string;
  name?: string;
  description?: string;
  updatedAt?: string;
  source?: string;
  totalLessons?: number;
  totalExamples?: number;
  levels?: { level: number; name: string; hsk: number; description: string }[];
  categories?: { id: string; name: string; icon?: string }[];
}

interface RawData {
  metadata?: RawMetadata;
  lessons: RawLesson[];
}

const lessonsData = lessonsJson as RawData;

export interface LessonExample {
  text: string;
  pinyin: string;
  translation: string;
}

export interface LessonFocus {
  initials: string[];
  finals: string[];
}

export interface Lesson {
  id: string;
  level: number;
  title: string;
  description: string;
  topics: string[];
  focus: LessonFocus;
  toneRules: string[];
  examples: LessonExample[];
  difficulty: number;
  prerequisiteIds: string[];
  estimatedTime: number;
}

export interface LevelDefinition {
  level: number;
  name: string;
  hsk: string;
  description: string;
  targetScore: number;
  prerequisiteLevel: number | null;
}

export interface CategoryDefinition {
  id: string;
  name: string;
  icon: string;
}

export interface LessonCategory {
  id: string;
  name: string;
  lessonIds: string[];
}

export interface DatasetMetadata {
  version?: string;
  name?: string;
  description?: string;
  updatedAt?: string;
  source?: string;
  totalLessons?: number;
  totalExamples?: number;
  levels?: LevelDefinition[];
  categories?: CategoryDefinition[];
}

export interface LessonsMetadata {
  version: string;
  lastUpdated: string;
  totalLessons: number;
  categories: LessonCategory[];
}

export interface LessonMastery {
  lessonId: string;
  masteryScore: number;
  lastPracticed: number;
  completedExamples: number;
  totalExamples: number;
}

export interface UseLessonsReturn {
  lessons: Lesson[];
  metadata: LessonsMetadata;
  levels: LevelDefinition[];
  categoryDefinitions: CategoryDefinition[];
  currentLesson: Lesson | null;
  lessonMastery: Record<string, LessonMastery>;
  categories: LessonCategory[];
  suggestedNextLesson: Lesson | null;
  isLoading: boolean;
  selectLesson: (lessonId: string) => void;
  updateMastery: (lessonId: string, score: number, completedExamples: number) => void;
  getLessonsByCategory: (categoryId: string) => Lesson[];
  getLessonsByLevel: (level: number) => Lesson[];
  getLessonStatus: (lessonId: string) => 'not-started' | 'in-progress' | 'mastered';
  resetProgress: () => void;
}

const STORAGE_KEY = 'lesson-mastery';
const MASTERY_THRESHOLD = 80;
const MIN_SCORE_FOR_MASTERY = 85;

function loadMastery(): Record<string, LessonMastery> {
  if (typeof window === 'undefined') return {};
  
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

function saveMastery(mastery: Record<string, LessonMastery>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mastery));
  } catch (e) {
    console.error('Failed to save mastery:', e);
  }
}

function calculateMasteryScore(
  previousScore: number,
  newScore: number,
  completedExamples: number,
  totalExamples: number
): number {
  const exampleWeight = 10 / totalExamples;
  const scoreContribution = newScore * exampleWeight;
  const completionBonus = (completedExamples / totalExamples) * 20;
  const newMastery = previousScore * 0.7 + scoreContribution + completionBonus;
  return Math.min(100, Math.max(0, Math.round(newMastery)));
}

function findSuggestedLesson(
  lessons: Lesson[],
  mastery: Record<string, LessonMastery>,
  currentLessonId: string | null
): Lesson | null {
  const availableLessons = lessons.filter(lesson => {
    const lessonMastery = mastery[lesson.id];
    if (lessonMastery && lessonMastery.masteryScore >= MASTERY_THRESHOLD) {
      return false;
    }

    const allPrerequisitesMet = lesson.prerequisiteIds.every(
      prereqId => mastery[prereqId] && mastery[prereqId].masteryScore >= MASTERY_THRESHOLD
    );

    return allPrerequisitesMet;
  });

  if (availableLessons.length === 0) {
    return lessons.find(l => l.id === currentLessonId) || lessons[0];
  }

  const lowestMastery = availableLessons
    .map(lesson => ({
      lesson,
      score: mastery[lesson.id]?.masteryScore || 0
    }))
    .sort((a, b) => a.score - b.score);

  return lowestMastery[0]?.lesson || null;
}

function findNextLesson(
  lessons: Lesson[],
  mastery: Record<string, LessonMastery>,
  currentLessonId: string | null
): Lesson | null {
  const availableLessons = lessons.filter(lesson => {
    const lessonMastery = mastery[lesson.id];
    if (lessonMastery && lessonMastery.masteryScore >= MASTERY_THRESHOLD) {
      return false;
    }
    
    const allPrerequisitesMet = lesson.prerequisiteIds.every(
      prereqId => mastery[prereqId] && mastery[prereqId].masteryScore >= MASTERY_THRESHOLD
    );
    
    return allPrerequisitesMet;
  });

  if (availableLessons.length === 0) {
    return lessons.find(l => l.id === currentLessonId) || lessons[0];
  }

  const lowestMastery = availableLessons
    .map(lesson => ({
      lesson,
      score: mastery[lesson.id]?.masteryScore || 0
    }))
    .sort((a, b) => a.score - b.score);

  return lowestMastery[0]?.lesson || null;
}

export function useLessons(initialLessonId?: string): UseLessonsReturn {
  const [lessonMastery, setLessonMastery] = useState<Record<string, LessonMastery>>({});
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  interface SourceLesson {
    id: string;
    level: number;
    title: string;
    description?: string;
    topics?: string[];
    focus?: { initials: string[]; finals: string[] };
    toneRules?: string[];
    examples: LessonExample[];
    difficulty?: number;
    prerequisiteIds?: string[];
    estimatedTime?: number;
  }

  const lessonsList = lessonsData.lessons || [];

  const transformLessons = useMemo(() => {
    return lessonsList.map((lesson: SourceLesson) => ({
      id: lesson.id,
      level: lesson.level,
      title: lesson.title,
      description: lesson.description || '',
      topics: lesson.topics || [],
      focus: lesson.focus || { initials: [], finals: [] },
      toneRules: lesson.toneRules || ['tone1', 'tone2', 'tone3', 'tone4'],
      examples: lesson.examples || [],
      difficulty: lesson.difficulty || lesson.level,
      prerequisiteIds: lesson.prerequisiteIds || [],
      estimatedTime: lesson.estimatedTime || 5,
    })) as Lesson[];
  }, []);

  const lessons = useMemo(() => transformLessons, [transformLessons]);

  const meta = lessonsData.metadata || {};

  const metadata = useMemo(() => {
    const cats = (meta.categories || []).map((c: { id: string; name: string }) => ({
      id: c.id,
      name: c.name,
      lessonIds: lessonsList
        .filter((l: SourceLesson) => (l.topics || []).includes(c.id))
        .map((l: SourceLesson) => l.id)
    }));
    return {
      version: meta.version || '2.0',
      lastUpdated: meta.updatedAt || new Date().toISOString(),
      totalLessons: lessonsList.length,
      categories: cats
    } as LessonsMetadata;
  }, []);

  const categories = useMemo(() => metadata.categories, [metadata]);
  const levels = useMemo(() => (meta.levels || []).map((l: { level: number; name: string; hsk: number; description: string }) => ({
    level: l.level,
    name: l.name,
    hsk: `HSK ${l.hsk}`,
    description: l.description,
    targetScore: 0,
    prerequisiteLevel: l.level > 1 ? l.level - 1 : null
  })) as LevelDefinition[], []);
  const categoryDefinitions = useMemo(() => (meta.categories || []).map((c: { id: string; name: string }) => ({
    id: c.id,
    name: c.name,
    icon: 'book'
  })) as CategoryDefinition[], []);

  useEffect(() => {
    const loadedMastery = loadMastery();
    setLessonMastery(loadedMastery);
    
    if (initialLessonId) {
      setCurrentLessonId(initialLessonId);
    } else {
      const firstLesson = lessons.find(l => l.prerequisiteIds.length === 0);
      setCurrentLessonId(firstLesson?.id || null);
    }
    
    setIsLoading(false);
  }, [initialLessonId, lessons]);

  const currentLesson = useMemo(() => 
    lessons.find(l => l.id === currentLessonId) || null,
    [lessons, currentLessonId]
  );

  const suggestedNextLesson = useMemo(() => 
    findSuggestedLesson(lessons, lessonMastery, currentLessonId),
    [lessons, lessonMastery, currentLessonId]
  );

  const selectLesson = useCallback((lessonId: string) => {
    setCurrentLessonId(lessonId);
  }, []);

  const updateMastery = useCallback((
    lessonId: string,
    score: number,
    completedExamples: number
  ) => {
    setLessonMastery(prev => {
      const existing = prev[lessonId] || {
        lessonId,
        masteryScore: 0,
        lastPracticed: 0,
        completedExamples: 0,
        totalExamples: 1
      };

      const lesson = lessons.find(l => l.id === lessonId);
      const totalExamples = lesson?.examples.length || 1;

      const newMasteryScore = calculateMasteryScore(
        existing.masteryScore,
        score,
        completedExamples,
        totalExamples
      );

      const updated: Record<string, LessonMastery> = {
        ...prev,
        [lessonId]: {
          lessonId,
          masteryScore: newMasteryScore,
          lastPracticed: Date.now(),
          completedExamples,
          totalExamples
        }
      };

      saveMastery(updated);
      return updated;
    });
  }, [lessons]);

  const getLessonsByCategory = useCallback((categoryId: string): Lesson[] => {
    const category = categories.find(c => c.id === categoryId);
    if (!category) return [];
    return lessons.filter(l => category.lessonIds.includes(l.id));
  }, [categories, lessons]);

  const getLessonsByLevel = useCallback((level: number): Lesson[] => {
    return lessons.filter(l => l.level === level);
  }, [lessons]);

  const getLessonStatus = useCallback((lessonId: string): 'not-started' | 'in-progress' | 'mastered' => {
    const mastery = lessonMastery[lessonId];
    if (!mastery || mastery.masteryScore === 0) return 'not-started';
    if (mastery.masteryScore >= MASTERY_THRESHOLD) return 'mastered';
    return 'in-progress';
  }, [lessonMastery]);

  const resetProgress = useCallback(() => {
    setLessonMastery({});
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    lessons,
    metadata,
    levels,
    categoryDefinitions,
    currentLesson,
    lessonMastery,
    categories,
    suggestedNextLesson,
    isLoading,
    selectLesson,
    updateMastery,
    getLessonsByCategory,
    getLessonsByLevel,
    getLessonStatus,
    resetProgress
  };
}