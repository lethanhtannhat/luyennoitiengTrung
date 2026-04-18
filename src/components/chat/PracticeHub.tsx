'use client';

import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, MessageSquare, BookMarked, Volume2, Check, Lock } from 'lucide-react';
import { usePracticeData, MasteryStatus } from '@/hooks/usePracticeData';

interface PracticeHubProps {
  onSelectLesson: (lessonId: string) => void;
  onPracticeSentence?: (id: string, text: string, pinyin: string, translation: string) => void;
  onPracticeVocab?: (id: string, hanzi: string, pinyin: string, translation: string, audioUrl?: string) => void;
  getLessonStatus?: (id: string) => MasteryStatus;
  getSentenceStatus?: (id: string) => MasteryStatus;
  getVocabStatus?: (id: string) => MasteryStatus;
  progressStats?: {
    sentences: { learned: number; inProgress: number; total: number };
    vocabulary: { learned: number; inProgress: number; total: number };
  };
  initialTab?: TabId;
}

const statusCardClass = (status: MasteryStatus): string => {
  if (status === 'high') {
    return 'bg-emerald-50 ring-emerald-300 hover:ring-emerald-400 shadow-emerald-100/60';
  }
  if (status === 'mid') {
    return 'bg-amber-50 ring-amber-300 hover:ring-amber-400';
  }
  if (status === 'low') {
    return 'bg-rose-50 ring-rose-300 hover:ring-rose-400';
  }
  return 'bg-white ring-gray-100 hover:ring-brand-primary/30';
};

type TabId = 'lessons' | 'sentences' | 'vocabulary';

const tabs = [
  { id: 'lessons' as const, label: 'Bài học', icon: BookOpen },
  { id: 'sentences' as const, label: 'Câu', icon: MessageSquare },
  { id: 'vocabulary' as const, label: 'Từ vựng', icon: BookMarked },
];

const levelOptions = [
  { value: 0, label: 'Tất cả' },
  { value: 1, label: 'HSK 1' },
  { value: 2, label: 'HSK 2' },
  { value: 3, label: 'HSK 3' },
  { value: 4, label: 'HSK 4' },
  { value: 5, label: 'HSK 5' },
  { value: 6, label: 'HSK 6' },
];

const categoryIcons: Record<string, string> = {
  greeting: '👋',
  daily: '💬',
  family: '👨‍👩‍👧',
  food: '🍜',
  shopping: '🛒',
  travel: '✈️',
  work: '💼',
  health: '❤️',
  education: '📚',
  culture: '🏯',
  emotion: '😊',
  news: '📰',
};

function StatusBadge({ status }: { status: MasteryStatus }) {
  switch (status) {
    case 'high':
      return (
        <span className="flex items-center gap-1 text-emerald-600 text-xs font-medium">
          <Check className="h-3 w-3" /> Tốt
        </span>
      );
    case 'mid':
      return (
        <span className="flex items-center gap-1 text-amber-600 text-xs font-medium">
          <Check className="h-3 w-3" /> Khá
        </span>
      );
    case 'low':
      return (
        <span className="flex items-center gap-1 text-rose-600 text-xs font-medium">
          <Check className="h-3 w-3" /> Cần luyện thêm
        </span>
      );
    default:
      return null;
  }
}

function TabButton({ tab, active, onClick }: { tab: typeof tabs[0]; active: boolean; onClick: () => void }) {
  const Icon = tab.icon;
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium transition-all ${
        active
          ? 'bg-brand-primary text-white'
          : 'bg-gray-100 text-text-muted hover:bg-gray-200'
      }`}
    >
      <Icon className="h-4 w-4" />
      {tab.label}
    </button>
  );
}

export function PracticeHub({ onSelectLesson, onPracticeSentence, onPracticeVocab, getLessonStatus: externalGetLessonStatus, getSentenceStatus: externalGetSentenceStatus, getVocabStatus: externalGetVocabStatus, progressStats, initialTab }: PracticeHubProps) {
  const [activeTab, setActiveTab] = useState<TabId>(initialTab || 'lessons');
  const [levelFilter, setLevelFilter] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(0);
  const ITEMS_PER_PAGE = 20;

  const {
    lessons,
    sentencesByLevel,
    vocabularyByLevel,
    getLessonStatus: internalGetLessonStatus,
    getSentenceStatus: internalGetSentenceStatus,
    getVocabStatus: internalGetVocabStatus,
    getLessonsByCategory,
    categoryDefinitions,
    getProgressStats: internalGetProgressStats
} = usePracticeData();

  const getLessonStatus = externalGetLessonStatus ?? internalGetLessonStatus;
  const getSentenceStatus = externalGetSentenceStatus ?? internalGetSentenceStatus;
  const getVocabStatus = externalGetVocabStatus ?? internalGetVocabStatus;
  
  const getUnlockedIndex = <T extends { id: string }>(items: T[], getStatus: (id: string) => MasteryStatus): number => {
    for (let i = 0; i < items.length; i++) {
      const status = getStatus(items[i].id);
      if (status === 'not-started') return i;
    }
    return items.length;
  };
  
  const sortedLessons = useMemo(() => {
    return [...lessons].sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));
  }, [lessons]);
  
  const unlockedLessonIndex = getUnlockedIndex(sortedLessons, getLessonStatus);
  
  const sortedSentences = useMemo(() => {
    let all: { level: number; text: string; pinyin: string; translation: string; id: string }[] = [];
    Object.entries(sentencesByLevel).forEach(([level, sentences]) => {
      const lvl = parseInt(level);
      sentences.forEach((s, i) => {
        all.push({ level: lvl, text: s.text, pinyin: s.pinyin, translation: s.translation, id: `s-${level}-${i}` });
      });
    });
    return all.sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));
  }, [sentencesByLevel]);
  
  const unlockedSentenceIndex = getUnlockedIndex(sortedSentences, getSentenceStatus);
  
  const sortedVocabulary = useMemo(() => {
    let all: { level: number; hanzi: string; pinyin: string; translation: string; audio?: string; id: string }[] = [];
    Object.entries(vocabularyByLevel).forEach(([level, words]) => {
      const lvl = parseInt(level);
      words.forEach((w, i) => {
        all.push({ level: lvl, hanzi: w.hanzi, pinyin: w.pinyin, translation: w.translation, audio: w.audio, id: `v-${level}-${i}` });
      });
    });
    return all.sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));
  }, [vocabularyByLevel]);
  
  const unlockedVocabIndex = getUnlockedIndex(sortedVocabulary, getVocabStatus);

  const isLessonUnlocked = (lesson: typeof sortedLessons[0]): boolean => {
    const idx = sortedLessons.findIndex(l => l.id === lesson.id);
    return idx <= unlockedLessonIndex;
  };

  const isSentenceUnlocked = (sentence: typeof sortedSentences[0]): boolean => {
    const idx = sortedSentences.findIndex(s => s.id === sentence.id);
    return idx <= unlockedSentenceIndex;
  };

  const isVocabUnlocked = (word: typeof sortedVocabulary[0]): boolean => {
    const idx = sortedVocabulary.findIndex(w => w.id === word.id);
    return idx <= unlockedVocabIndex;
  };

  const filteredLessons = useMemo(() => {
    let result = sortedLessons;
    if (categoryFilter) {
      result = result.filter(l => (l.topics || []).includes(categoryFilter));
    }
    const seen = new Set<string>();
    const unique = result.filter(l => {
      if (seen.has(l.title)) return false;
      seen.add(l.title);
      return true;
    });
    return unique.slice(0, 50);
  }, [sortedLessons, categoryFilter]);

  const sentencesForLevel = useMemo(() => {
    if (levelFilter > 0) return sortedSentences.filter(s => s.level === levelFilter);
    return sortedSentences;
  }, [sortedSentences, levelFilter]);

  const filteredSentences = useMemo(() => {
    return sentencesForLevel.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);
  }, [sentencesForLevel, page]);

  const sentencesPageCount = Math.ceil(sentencesForLevel.length / ITEMS_PER_PAGE);

  const vocabularyForLevel = useMemo(() => {
    if (levelFilter > 0) return sortedVocabulary.filter(w => w.level === levelFilter);
    return sortedVocabulary;
  }, [sortedVocabulary, levelFilter]);

  const filteredVocabulary = useMemo(() => {
    return vocabularyForLevel.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);
  }, [vocabularyForLevel, page]);

  const vocabPageCount = Math.ceil(vocabularyForLevel.length / ITEMS_PER_PAGE);

  const handleSelectItem = (type: TabId, id: string) => {
    if (type === 'lessons') {
      onSelectLesson(id);
    }
  };

  return (
    <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
      <div className="space-y-6 pb-10">
        {/* Header */}
        <div>
          <h2 className="text-2xl font-bold text-text-main">Luyện tập</h2>
          <p className="text-sm font-medium text-text-muted mt-1">
            {activeTab === 'lessons' && `${lessons.length} bài học`}
            {activeTab === 'sentences' && 'Luyện câu'}  
            {activeTab === 'vocabulary' && 'Học từ vựng'}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 flex-wrap">
          {tabs.map(tab => (
            <TabButton
              key={tab.id}
              tab={tab}
              active={activeTab === tab.id}
              onClick={() => { setActiveTab(tab.id); setPage(0); }}
            />
          ))}
        </div>

        {/* Filters */}
        {activeTab !== 'lessons' && (
          <select
            value={levelFilter}
            onChange={e => { setLevelFilter(Number(e.target.value)); setPage(0); }}
            className="px-3 py-2 rounded-xl bg-gray-100 text-text-main text-sm font-medium"
          >
            {levelOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )}

        {activeTab === 'lessons' && categoryDefinitions.length > 0 && (
          <select
            value={categoryFilter}
            onChange={e => { setCategoryFilter(e.target.value); setPage(0); }}
            className="px-3 py-2 rounded-xl bg-gray-100 text-text-main text-sm font-medium"
          >
            <option value="">Tất cả danh mục</option>
            {categoryDefinitions.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        )}

        {/* Lessons Tab */}
        {activeTab === 'lessons' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredLessons.map((lesson, i) => {
              const status = getLessonStatus(lesson.id);
              const unlocked = isLessonUnlocked(lesson);
              return (
                <motion.button
                  key={lesson.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  whileHover={unlocked ? { scale: 1.02 } : {}}
                  whileTap={unlocked ? { scale: 0.98 } : {}}
                  onClick={() => unlocked && onSelectLesson(lesson.id)}
                  disabled={!unlocked}
                  className={`text-left p-4 rounded-2xl shadow-sm ring-1 hover:shadow-md transition-all ${unlocked ? statusCardClass(status) : 'bg-gray-50 ring-gray-200 opacity-60 cursor-not-allowed'}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        {!unlocked && <Lock className="h-4 w-4 text-gray-400" />}
                        <h4 className="font-bold text-text-main">{lesson.title}</h4>
                      </div>
                      <p className="text-xs text-text-muted mt-1 line-clamp-2">{lesson.description}</p>
                      <p className="text-xs text-text-muted mt-2">
                        {lesson.examples?.length || 0} câu • HSK {lesson.level}
                      </p>
                    </div>
                    {unlocked && <StatusBadge status={status} />}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Sentences Tab */}
        {activeTab === 'sentences' && (
          <div className="grid grid-cols-1 gap-3">
            {filteredSentences.map((sentence, i) => {
              const status = getSentenceStatus(sentence.id);
              const unlocked = isSentenceUnlocked(sentence);
              return (
                <motion.button
                  key={sentence.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.01 }}
                  whileHover={unlocked ? { scale: 1.01 } : {}}
                  onClick={() => unlocked && onPracticeSentence?.(sentence.id, sentence.text, sentence.pinyin, sentence.translation)}
                  disabled={!unlocked}
                  className={`text-left p-4 rounded-2xl shadow-sm ring-1 transition-all ${unlocked ? statusCardClass(status) : 'bg-gray-50 ring-gray-200 opacity-60 cursor-not-allowed'}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        {!unlocked && <Lock className="h-3 w-3 text-gray-400" />}
                        <p className="text-lg font-bold text-text-main">{sentence.text}</p>
                      </div>
                      <p className="text-sm text-text-muted mt-1">{sentence.pinyin}</p>
                      <p className="text-xs text-text-muted mt-1 opacity-70">{sentence.translation}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xs px-2 py-1 bg-gray-100 rounded-full text-text-muted">
                        HSK {sentence.level}
                      </span>
                      {unlocked && <StatusBadge status={status} />}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Vocabulary Tab */}
        {activeTab === 'vocabulary' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredVocabulary.map((word, i) => {
              const status = getVocabStatus(word.id);
              const unlocked = isVocabUnlocked(word);
              return (
                <motion.button
                  key={word.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.01 }}
                  whileHover={unlocked ? { scale: 1.01 } : {}}
                  onClick={() => unlocked && onPracticeVocab?.(word.id, word.hanzi, word.pinyin, word.translation, word.audio)}
                  disabled={!unlocked}
                  className={`text-left p-4 rounded-2xl shadow-sm ring-1 transition-all ${unlocked ? statusCardClass(status) : 'bg-gray-50 ring-gray-200 opacity-60 cursor-not-allowed'}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        {!unlocked && <Lock className="h-3 w-3 text-gray-400" />}
                        <p className="text-lg font-bold text-text-main">{word.hanzi}</p>
                      </div>
                      <p className="text-sm text-text-muted mt-1">{word.pinyin}</p>
                      <p className="text-xs text-text-muted mt-1 opacity-70">{word.translation}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xs px-2 py-1 bg-gray-100 rounded-full text-text-muted">
                        HSK {word.level}
                      </span>
                      {word.audio && <Volume2 className="h-4 w-4 text-brand-primary" />}
                      {unlocked && <StatusBadge status={status} />}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Pagination for Sentences */}
        {activeTab === 'sentences' && sentencesPageCount > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-3 py-1 rounded bg-gray-100 disabled:opacity-50"
            >
              ← Trước
            </button>
            <span className="px-3 py-1 text-sm text-text-muted">
              {page + 1} / {sentencesPageCount}
            </span>
            <button
              onClick={() => setPage(p => Math.min(sentencesPageCount - 1, p + 1))}
              disabled={page >= sentencesPageCount - 1}
              className="px-3 py-1 rounded bg-gray-100 disabled:opacity-50"
            >
              Sau →
            </button>
          </div>
        )}

        {/* Pagination for Vocabulary */}
        {activeTab === 'vocabulary' && vocabPageCount > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-3 py-1 rounded bg-gray-100 disabled:opacity-50"
            >
              ← Trước
            </button>
            <span className="px-3 py-1 text-sm text-text-muted">
              {page + 1} / {vocabPageCount}
            </span>
            <button
              onClick={() => setPage(p => Math.min(vocabPageCount - 1, p + 1))}
              disabled={page >= vocabPageCount - 1}
              className="px-3 py-1 rounded bg-gray-100 disabled:opacity-50"
            >
              Sau →
            </button>
          </div>
        )}

        {/* Empty State */}
        {activeTab === 'lessons' && filteredLessons.length === 0 && (
          <div className="text-center py-10">
            <p className="text-text-muted">Chưa có bài học trong danh mục này</p>
          </div>
        )}
      </div>
    </div>
  );
}