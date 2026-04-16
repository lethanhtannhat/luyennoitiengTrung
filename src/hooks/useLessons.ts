'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import lessonsData from '@/data/lessons.json';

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

export function useLessons(initialLessonId?: string): UseLessonsReturn {
  const [lessonMastery, setLessonMastery] = useState<Record<string, LessonMastery>>({});
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const lessons = useMemo(() => lessonsData.lessons as Lesson[], []);
  const metadata = useMemo(() => lessonsData.metadata as LessonsMetadata, []);
  const categories = useMemo(() => metadata.categories, [metadata]);
  const levels = useMemo(() => (lessonsData as Record<string, unknown>).levels as LevelDefinition[] ?? [], []);
  const categoryDefinitions = useMemo(() => (lessonsData as Record<string, unknown>).categoryDefinitions as CategoryDefinition[] ?? [], []);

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