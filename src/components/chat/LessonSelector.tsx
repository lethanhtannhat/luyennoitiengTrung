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
          
          <div className="flex items-center gap-2 mb-1">
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
              isSuggested ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'
            }`}>
              HSK {lesson.level}
            </span>
            <h3 className={`text-lg font-bold ${isSuggested ? 'text-white' : 'text-text-main'}`}>
              {lesson.title}
            </h3>
          </div>
          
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
  const { lessons, lessonMastery, levels, categoryDefinitions, getLessonsByLevel } = useLessons();
  const [selectedLevel, setSelectedLevel] = React.useState<number | null>(null);
  const [selectedTopic, setSelectedTopic] = React.useState<string | null>(null);

  const filteredLessons = React.useMemo(() => {
    let result = lessons;
    if (selectedLevel !== null) result = result.filter(l => l.level === selectedLevel);
    if (selectedTopic) result = result.filter(l => l.topics.includes(selectedTopic));
    return result;
  }, [lessons, selectedLevel, selectedTopic]);

  return (
    <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
      <div className="space-y-6 pb-10">
        <div>
          <h2 className="text-2xl font-bold text-text-main mb-2">Chọn bài học</h2>
          <p className="text-sm font-medium text-text-muted">
            {lessons.length} bài học • {lessons.reduce((s, l) => s + l.examples.length, 0)} câu luyện tập
          </p>
        </div>

        {/* Level filter */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-text-muted mb-2">Trình độ</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedLevel(null)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                selectedLevel === null ? 'bg-brand-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Tất cả
            </button>
            {levels.map(lv => {
              const count = getLessonsByLevel(lv.level).length;
              return (
                <button
                  key={lv.level}
                  type="button"
                  onClick={() => setSelectedLevel(lv.level)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    selectedLevel === lv.level ? 'bg-brand-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {lv.hsk} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Topic filter */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-text-muted mb-2">Chủ đề</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedTopic(null)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                !selectedTopic ? 'bg-brand-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Tất cả
            </button>
            {categoryDefinitions.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedTopic(cat.id)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                  selectedTopic === cat.id ? 'bg-brand-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Suggested lesson */}
        {suggestedLessonId && !selectedLevel && !selectedTopic && (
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

        {/* Filtered lessons */}
        <div>
          <p className="text-xs font-medium text-text-muted mb-3">
            {filteredLessons.length} bài học
          </p>
          <div className="grid gap-4">
            {filteredLessons.map((lesson) => (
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
      </div>
    </div>
  );
}