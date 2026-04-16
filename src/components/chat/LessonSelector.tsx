'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, ChevronRight, Clock, Zap } from 'lucide-react';
import { useLessons, Lesson, LessonMastery } from '@/hooks/useLessons';

interface LessonSelectorProps {
  onSelectLesson: (lessonId: string) => void;
  suggestedLessonId?: string | null;
}

function LessonCard({ 
  lesson, 
  mastery, 
  onClick, 
  isSuggested 
}: { 
  lesson: Lesson; 
  mastery?: LessonMastery;
  onClick: () => void;
  isSuggested?: boolean;
}) {
  const status = mastery 
    ? mastery.masteryScore >= 80 ? 'mastered' : mastery.masteryScore > 0 ? 'in-progress' : 'not-started'
    : 'not-started';

  const getStatusColor = () => {
    if (status === 'mastered') return 'bg-emerald-500';
    if (status === 'in-progress') return 'bg-brand-primary';
    return 'bg-gray-200';
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`relative w-full rounded-[2rem] p-6 text-left transition-all ${
        isSuggested 
          ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/30' 
          : 'bg-white shadow-sm ring-1 ring-gray-100 hover:shadow-md'
      }`}
    >
      {isSuggested && (
        <div className="absolute -top-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 shadow-lg">
          <Zap className="h-4 w-4 text-white" />
        </div>
      )}
      
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`h-2 w-2 rounded-full ${getStatusColor()}`} />
            <span className={`text-[10px] font-bold uppercase tracking-widest ${
              isSuggested ? 'text-white/70' : 'text-text-muted'
            }`}>
              {status === 'mastered' ? 'Đã thành thạo' : status === 'in-progress' ? 'Đang học' : 'Chưa bắt đầu'}
            </span>
          </div>
          
          <h3 className={`text-lg font-bold mb-1 ${isSuggested ? 'text-white' : 'text-text-main'}`}>
            {lesson.title}
          </h3>
          
          <p className={`text-sm ${isSuggested ? 'text-white/80' : 'text-text-muted'} line-clamp-2`}>
            {lesson.description}
          </p>

          <div className={`flex items-center gap-4 mt-4 text-xs font-medium ${
            isSuggested ? 'text-white/60' : 'text-text-muted'
          }`}>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {lesson.estimatedTime} phút
            </span>
            <span className="flex items-center gap-1">
              <BookOpen className="h-3 w-3" />
              {lesson.examples.length} câu
            </span>
            {mastery && mastery.masteryScore > 0 && (
              <span className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                {mastery.masteryScore}%
              </span>
            )}
          </div>
        </div>
        
        <ChevronRight className={`h-5 w-5 ${isSuggested ? 'text-white' : 'text-text-muted'}`} />
      </div>
    </motion.button>
  );
}

function CategorySection({ 
  name, 
  lessons, 
  lessonMastery, 
  onSelectLesson,
  suggestedLessonId 
}: { 
  name: string; 
  lessons: Lesson[]; 
  lessonMastery: Record<string, LessonMastery>;
  onSelectLesson: (id: string) => void;
  suggestedLessonId?: string | null;
}) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-text-muted uppercase tracking-widest">{name}</h3>
      <div className="grid gap-4">
        {lessons.map((lesson) => (
          <LessonCard
            key={lesson.id}
            lesson={lesson}
            mastery={lessonMastery[lesson.id]}
            onClick={() => onSelectLesson(lesson.id)}
            isSuggested={lesson.id === suggestedLessonId}
          />
        ))}
      </div>
    </div>
  );
}

export function LessonSelector({ onSelectLesson, suggestedLessonId }: LessonSelectorProps) {
  const { lessons, lessonMastery, categories } = useLessons();

  return (
    <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
      <div className="space-y-8 pb-10">
        <div>
          <h2 className="text-2xl font-bold text-text-main mb-2">Chọn bài học</h2>
          <p className="text-sm font-medium text-text-muted">
            {lessons.length} bài học • Bắt đầu từ bài được gợi ý
          </p>
        </div>

        {suggestedLessonId && (
          <div className="rounded-[2.5rem] bg-amber-50 p-6 ring-1 ring-amber-200">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="h-5 w-5 text-amber-600" />
              <h3 className="text-lg font-bold text-amber-800">Gợi ý cho bạn</h3>
            </div>
            {lessons.filter(l => l.id === suggestedLessonId).map(lesson => (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                mastery={lessonMastery[lesson.id]}
                onClick={() => onSelectLesson(lesson.id)}
                isSuggested
              />
            ))}
          </div>
        )}

        {categories.map((category) => {
          const categoryLessons = lessons.filter(l => 
            category.lessonIds.includes(l.id)
          );
          if (categoryLessons.length === 0) return null;
          
          return (
            <CategorySection
              key={category.id}
              name={category.name}
              lessons={categoryLessons}
              lessonMastery={lessonMastery}
              onSelectLesson={onSelectLesson}
              suggestedLessonId={suggestedLessonId}
            />
          );
        })}

        {categories.length === 0 && (
          <div className="grid gap-4">
            {lessons.map((lesson) => (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                mastery={lessonMastery[lesson.id]}
                onClick={() => onSelectLesson(lesson.id)}
                isSuggested={lesson.id === suggestedLessonId}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}