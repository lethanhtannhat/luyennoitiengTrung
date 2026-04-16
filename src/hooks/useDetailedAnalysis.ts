'use client';

import { useMemo } from 'react';
import {
  SyllableBreakdown,
  SyllableAnalysis,
  ToneContour,
  TonePoint,
  DetailedPronunciationAssessment
} from '@/types';

const PINYIN_INITIALS = [
  'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h',
  'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'
];

const PINYIN_FINALS = [
  'a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er',
  'an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong',
  'ia', 'ie', 'iao', 'iu', 'ian', 'iang', 'iong', 'ua', 'uo', 'uai', 'ui', 'uan', 'uang', 'üan'
];

const TONE_NAMES: Record<number, SyllableBreakdown['toneName']> = {
  1: 'yinping',
  2: 'yangping',
  3: 'shang',
  4: 'yangru',
  5: 'yinru'
};

const TONE_CONTOURS: Record<number, { start: number; end: number; direction: ToneContour['direction'] }> = {
  1: { start: 5, end: 5, direction: 'flat' },
  2: { start: 3, end: 7, direction: 'rising' },
  3: { start: 4, end: 2, direction: 'dipping' },
  4: { start: 7, end: 2, direction: 'falling' },
  5: { start: 5, end: 5, direction: 'flat' }
};

export interface DetailedAnalysisResult {
  expectedSyllables: SyllableBreakdown[];
  syllableAnalysis: SyllableAnalysis | null;
  expectedToneContour: ToneContour | null;
  phonemeFeedback: string[];
  improvementTips: string[];
}

export function useDetailedAnalysis(assessment: DetailedPronunciationAssessment | null) {
  const analysis = useMemo(() => {
    if (!assessment) return null;

    const targetPinyin = assessment.targetPinyin || '';
    const expectedSyllables = parsePinyinString(targetPinyin);

    const syllableAnalysis = calculateSyllableAnalysis(
      expectedSyllables,
      assessment.matchedCharacters,
      assessment.partialCharacters,
      assessment.characterResults
    );

    const expectedToneContour = generateExpectedToneContour(
      expectedSyllables,
      assessment.audioMetrics?.durationMs || 2000
    );

    const { phonemeFeedback, improvementTips } = generateFeedback(
      expectedSyllables,
      syllableAnalysis,
      assessment
    );

    return {
      expectedSyllables,
      syllableAnalysis,
      expectedToneContour,
      phonemeFeedback,
      improvementTips
    };
  }, [assessment]);

  return analysis;
}

function parsePinyinString(pinyinString: string): SyllableBreakdown[] {
  if (!pinyinString) return [];

  const syllables: SyllableBreakdown[] = [];
  const parts = pinyinString.split(' ').filter(p => p.trim());

  for (const part of parts) {
    const parsed = parseSyllable(part);
    if (parsed) {
      syllables.push(parsed);
    }
  }

  return syllables;
}

function parseSyllable(pinyin: string): SyllableBreakdown | null {
  if (!pinyin) return null;

  const toneMatch = pinyin.match(/^(.+?)(\d)$/);
  let basePinyin = pinyin;
  let tone = 5;

  if (toneMatch) {
    basePinyin = toneMatch[1];
    tone = parseInt(toneMatch[2], 10);
  }

  let initial = '';
  let final = basePinyin;

  for (const init of PINYIN_INITIALS.sort((a, b) => b.length - a.length)) {
    if (basePinyin.startsWith(init) && init.length > initial.length) {
      initial = init;
      final = basePinyin.slice(init.length);
      break;
    }
  }

  if (!final) {
    final = basePinyin;
  }

  if (!PINYIN_FINALS.includes(final)) {
    final = '';
  }

  return {
    character: '',
    pinyin: pinyin,
    initial,
    final,
    tone,
    toneName: TONE_NAMES[tone] || 'yinping'
  };
}

function calculateSyllableAnalysis(
  expected: SyllableBreakdown[],
  matched: string[],
  partial: string[],
  characterResults: any[]
): SyllableAnalysis {
  const syllables = expected.map((exp, idx) => {
    const charResult = characterResults?.[idx];
    return {
      ...exp,
      initialScore: charResult?.status === 'correct' ? 100 : charResult?.status === 'partial' ? 50 : 0,
      finalScore: charResult?.status === 'correct' ? 100 : charResult?.status === 'partial' ? 50 : 0,
      toneScore: charResult?.status === 'correct' ? 100 : charResult?.status === 'partial' ? 50 : 0
    };
  });

  const correctSyllables = matched;
  const partialSyllables = partial;
  const wrongSyllables = syllables
    .filter((s, i) => !matched.includes(s.pinyin) && !partial.includes(s.pinyin))
    .map(s => s.pinyin);

  const totalSyllables = syllables.length || 1;
  const initialCorrect = syllables.filter(s => s.initialScore === 100).length;
  const finalCorrect = syllables.filter(s => s.finalScore === 100).length;
  const toneCorrect = syllables.filter(s => s.toneScore === 100).length;

  return {
    syllables,
    correctSyllables,
    partialSyllables,
    wrongSyllables,
    initialAccuracy: (initialCorrect / totalSyllables) * 100,
    finalAccuracy: (finalCorrect / totalSyllables) * 100,
    toneAccuracy: (toneCorrect / totalSyllables) * 100
  };
}

function generateExpectedToneContour(
  syllables: SyllableBreakdown[],
  durationMs: number
): ToneContour | null {
  if (syllables.length === 0) return null;

  const points: TonePoint[] = [];
  const timePerSyllable = durationMs / syllables.length;
  const baseHz = 200;

  let currentTime = 0;
  for (const syllable of syllables) {
    const contour = TONE_CONTOURS[syllable.tone] || TONE_CONTOURS[1];
    const steps = 5;

    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const normalized = contour.start + (contour.end - contour.start) * t;
      const hz = baseHz + (normalized / 10) * 150;
      points.push({
        timeMs: currentTime + (timePerSyllable * t),
        frequencyHz: hz,
        normalized
      });
    }
    currentTime += timePerSyllable;
  }

  const hzValues = points.map(p => p.frequencyHz);
  const avgHz = hzValues.reduce((a, b) => a + b, 0) / hzValues.length;

  const firstHz = hzValues[0];
  const lastHz = hzValues[hzValues.length - 1];
  let direction: ToneContour['direction'] = 'flat';
  if (lastHz > firstHz + 20) direction = 'rising';
  else if (lastHz < firstHz - 20) direction = 'falling';
  else if (syllables.some(s => s.tone === 3)) direction = 'dipping';

  return {
    points,
    startHz: firstHz,
    endHz: lastHz,
    averageHz: avgHz,
    direction
  };
}

function generateFeedback(
  expected: SyllableBreakdown[],
  analysis: SyllableAnalysis,
  assessment: any
): { phonemeFeedback: string[]; improvementTips: string[] } {
  const feedback: string[] = [];
  const tips: string[] = [];

  if (analysis.initialAccuracy < 100) {
    const weakInitials = expected
      .filter((s, i) => analysis.syllables[i]?.initialScore !== 100)
      .map(s => s.initial);

    if (weakInitials.length > 0) {
      feedback.push(`Âm đầu cần cải thiện: ${[...new Set(weakInitials)].join(', ')}`);
      tips.push('Luyện âm đầu riêng biệt trước khi ghép với âm cuối');
    }
  }

  if (analysis.finalAccuracy < 100) {
    const weakFinals = expected
      .filter((s, i) => analysis.syllables[i]?.finalScore !== 100)
      .map(s => s.final);

    if (weakFinals.length > 0) {
      feedback.push(`Âm cuối cần cải thiện: ${[...new Set(weakFinals)].join(', ')}`);
      tips.push('Chú ý cách phát âm âm cuối - có thể cần mở rộng hoặc thu hẹp miệng');
    }
  }

  if (analysis.toneAccuracy < 100) {
    const wrongTones = expected
      .filter((s, i) => analysis.syllables[i]?.toneScore !== 100)
      .map(s => `${s.pinyin} (thanh ${s.tone})`);

    if (wrongTones.length > 0) {
      feedback.push(`Thanh điệu cần cải thiện: ${wrongTones.join(', ')}`);
      tips.push('Luyện thanh điệu với âm thanh cao/thấp rõ ràng');
    }
  }

  if (assessment.fluencyScore && assessment.fluencyScore < 70) {
    tips.push('Cố gắng nói liên tục, hạn chế dừng giữa câu');
  }

  if (assessment.clarityScore && assessment.clarityScore < 70) {
    tips.push('Phát âm rõ ràng hơn, đặc biệt là các phụ âm');
  }

  if (feedback.length === 0) {
    feedback.push('Phát âm rất tốt! Tiếp tục duy trì nhé!');
  }

  if (tips.length === 0) {
    tips.push('Luyện tập đều đặn để duy trì và cải thiện thêm');
  }

  return { phonemeFeedback: feedback, improvementTips: tips };
}

export function parsePinyinToSyllables(pinyin: string): SyllableBreakdown[] {
  return parsePinyinString(pinyin);
}

export function getToneName(tone: number): string {
  const names: Record<number, string> = {
    1: 'Bình (Tầng)',
    2: 'Thượng (Shǎng)',
    3: 'Vãng (Qù)',
    4: 'Rù (Rù)',
    5: 'Nhẹ (Qīng)'
  };
  return names[tone] || 'Nhẹ';
}

export function getToneDescription(tone: number): string {
  const descriptions: Record<number, string> = {
    1: 'Âm cao, ổn định',
    2: 'Âm từ thấp lên cao',
    3: 'Âm từ cao xuống thấp rồi lên',
    4: 'Âm từ cao xuống thấp nhanh',
    5: 'Âm nhẹ, ngắn'
  };
  return descriptions[tone] || '';
}