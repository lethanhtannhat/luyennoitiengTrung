# Refactor Practice Section - Plan

## Mục tiêu

Refactor màn Practice Hub để hỗ trợ 3 data sources:
- Lessons (200 bài từ lessons.json)
- Sentences (22k câu từ sentences.json)  
- Vocabulary (5k từ từ vocabulary.json)

Với tính năng đánh dấu đã học (mastery tracking) giống Duolingo.

---

## Hiện trạng

### Data Files
| File | Nội dung | Số lượng | Audio |
|------|----------|---------|-------|
| lessons.json | 200 bài học | ~2000 examples | TTS API |
| sentences.json | 22,239 câu | HSK 1-4 | TTS API |
| vocabulary.json | 5,000 từ | HSK 1-6 | ✅ có sẵn |

### Components cần refactor
- `PracticeHub.tsx` - hiển thị danh sách
- `PronunciationPractice.tsx` - màn practice chính

### Mastery system hiện tại
- Lưu localStorage key: `lesson-mastery`
- Score: 0-100, threshold 80 = mastered
- States: not-started | in-progress | mastered

---

## Kế hoạch

### Bước 1: Tạo usePracticeData hook

```typescript
// src/hooks/usePracticeData.ts

import { useState, useEffect, useMemo } from 'react';
import lessonsData from '@/data/lessons.json';
import sentencesData from '@/data/sentences.json';
import vocabularyData from '@/data/vocabulary.json';

// Storage keys
const STORAGE_KEYS = {
  lessons: 'practice-mastery-lessons',
  sentences: 'practice-mastery-sentences', 
  vocabulary: 'practice-mastery-vocabulary'
};

export interface MasteryRecord {
  id: string;
  score: number;        // 0-100
  lastPracticed: number; // timestamp
  completed: number;   // count
  total: number;
}

export interface PracticeDataReturn {
  // Lessons
  lessons: Lesson[];
  getLessonStatus: (id: string) => Status;
  getLessonsByCategory: (cat: string) => Lesson[];
  
  // Sentences
  sentences: Sentence[];
  getSentenceStatus: (id: string) => Status;
  getSentencesByLevel: (level: number) => Sentence[];
  
  // Vocabulary
  vocabulary: VocabWord[];
  getVocabStatus: (id: string) => Status;
  getVocabByLevel: (level: number) => VocabWord[];
  
  // Common
  updateMastery: (type: 'lesson'|'sentence'|'vocab', id: string, score: number, completed: number, total: number) => void;
  getProgressStats: () => { learned: number; inProgress: number; total: number };
}

// Status enum
type Status = 'not-started' | 'in-progress' | 'mastered';
const MASTERY_THRESHOLD = 80;
```

#### Functions cần implement:
- `loadMastery(type)` - load từ localStorage
- `saveMastery(type, mastery)` - save xuống localStorage
- `updateMastery(type, id, score, completed, total)` - cập nhật score
- `getStatus(type, id)` - lấy status hiện tại
- `getByLevel(type, level)` - filter theo level
- `getByCategory(type, category)` - filter theo category

---

### Bước 2: Refactor PracticeHub.tsx - 3 Tabs

```typescript
// Tab structure
type Tab = 'lessons' | 'sentences' | 'vocabulary';

const tabs = [
  { id: 'lessons', label: 'Bài học', count: 200 },
  { id: 'sentences', label: 'Câu', count: 22239 },
  { id: 'vocabulary', label: 'Từ vựng', count: 5000 }
];
```

#### Tab: Lessons
- Hiển thị grid các lesson cards
- Filter: dropdown category (greeting, daily, family, etc.)
- Status badge: ✓ (mastered), 🔄 (in-progress)
- Click → mở PronunciationPractice với lesson targets

#### Tab: Sentences  
- Hiển thị grid các sentence cards
- Filter: HSK level dropdown (1, 2, 3, 4)
- Status badge
- Click → practice câu đó

#### Tab: Vocabulary
- Hiển thị grid các vocab cards
- Filter: HSK level (1-6)
- Icon 🔊 nếu có audio_url
- Status badge
- Click → practice từ đó

---

### Bước 3: Refactor PronunciationPractice.tsx

```typescript
// Targets có thể từ 3 nguồn
interface PracticeTarget {
  id: string;
  type: 'lesson' | 'sentence' | 'vocab';
  text: string;
  pinyin?: string;
  translation?: string;
  audioUrl?: string;  // vocabulary có sẵn
}

// Khi complete → update mastery đúng type
const handleComplete = (target: PracticeTarget) => {
  updateMastery(target.type, target.id, newScore, completed, total);
};
```

---

### Bước 4: UI Components

#### StatusBadge
```tsx
const StatusBadge = ({ status }: { status: Status }) => {
  switch (status) {
    case 'mastered': return <span className="text-green-500">✓</span>;
    case 'in-progress': return <span className="text-amber-500">🔄</span>;
    default: return null;
  }
};
```

#### Tab Buttons
```tsx
const TabButton = ({ tab, active, onClick }: TabButtonProps) => (
  <button className={cn(
    "px-4 py-2 rounded-full",
    active ? "bg-brand-primary text-white" : "bg-gray-100"
  )}>
    {tab.label} ({tab.count})
  </button>
);
```

#### LevelFilter
```tsx
const LevelFilter = ({ value, onChange }: { value: number; onChange: (n: number) => void }) => (
  <select value={value} onChange={e => onChange(Number(e.target.value))}>
    <option value={0}>Tất cả levels</option>
    <option value={1}>HSK 1</option>
    <option value={2}>HSK 2</option>
    ...
  </select>
);
```

---

## File changes

| File | Action |
|------|--------|
| src/hooks/usePracticeData.ts | Tạo mới |
| src/components/chat/PracticeHub.tsx | Refactor lớn |
| src/components/chat/PronunciationPractice.tsx | Thêm type support |
| src/components/chat/LessonSelector.tsx | Giữ nguyên hoặc remove |
| src/hooks/useLessons.ts | Giữ nguyên (legacy) |

---

## Implementation order

1. Tạo `usePracticeData.ts` - hook chính
2. Tạo UI components (StatusBadge, TabButton, LevelFilter)
3. Refactor `PracticeHub.tsx` - thêm 3 tabs
4. Update `PronunciationPractice.tsx` - support 3 target types
5. Test flow: lessons → sentences → vocabulary

---

## Duolingo-style mastery visual

```
┌─────────────────────────────────────────┐
│  🔥 Streak: 5 ngày                    │
├─────────────────────────────────────────┤
│  [ Bài học ] [ Câu ] [ Từ vựng ]      │
├─────────────────────────────────────────┤
│                                         │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐    │
│  │ ✓ Chào  │ │ 🔄 Câu  │ │   Từ   │    │
│  │  hỏi   │ │  số 1   │ │  vựng  │    │
│  │ 10 câu  │ │  Level  │ │  🔊   │    │
│  └─────────┘ └─────────┘ └─────────┘    │
│                                         │
└─────────────────────────────────────────┘
```

```css
/* Status indicators */
.mastered { 
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
}

.in-progress {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}
```

---

## Câu hỏi trước khi implement

1. [OK] Giữ nguyên cả 3 data sources?
2. [OK] 3 tabs riêng biệt?
3. [OK] Không cần search?
4. [OK] Mastery tracking giống Duolingo?

**Sẵn sàng implement?**