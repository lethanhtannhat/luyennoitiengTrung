'use client';

import { useMemo } from 'react';
import type {
  DetailedPronunciationAssessment,
  PronunciationAssessment,
  SyllableAnalysis,
  SyllableBreakdown,
  ToneContour,
  TonePoint,
} from '@/types';
import { textToPinyin } from '@/lib/pinyin';

const TONE_NAMES: Record<number, SyllableBreakdown['toneName']> = {
  1: 'yinping',
  2: 'yangping',
  3: 'shang',
  4: 'yangru',
  5: 'yinru',
};

// Parse pinyin with tone marks into syllables.
export function parsePinyinToSyllables(pinyin: string, characters: string[]): SyllableBreakdown[] {
  const tokens = pinyin.split(/\s+/).filter(Boolean);
  const out: SyllableBreakdown[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const tone = detectTone(tok);
    const { initial, final } = splitInitialFinal(stripToneMarks(tok));
    out.push({
      character: characters[i] ?? '',
      pinyin: tok,
      initial,
      final,
      tone,
      toneName: TONE_NAMES[tone] ?? 'yinru',
    });
  }
  return out;
}

function detectTone(pinyin: string): number {
  if (/[āēīōūǖ]/i.test(pinyin)) return 1;
  if (/[áéíóúǘ]/i.test(pinyin)) return 2;
  if (/[ǎěǐǒǔǚ]/i.test(pinyin)) return 3;
  if (/[àèìòùǜ]/i.test(pinyin)) return 4;
  return 5;
}

const TONE_MAP: Record<string, string> = {
  'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
  'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
  'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
  'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
  'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
  'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v',
  'ü': 'v',
};
function stripToneMarks(s: string): string {
  return s.split('').map(c => TONE_MAP[c] ?? c).join('').toLowerCase();
}

const INITIALS = [
  'zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
  'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w',
];
function splitInitialFinal(syllable: string): { initial: string; final: string } {
  for (const init of INITIALS) {
    if (syllable.startsWith(init)) {
      return { initial: init, final: syllable.slice(init.length) };
    }
  }
  return { initial: '', final: syllable };
}

// Build expected tone contour from syllable tones (schematic reference shape).
function expectedContourFromTones(syllables: SyllableBreakdown[]): ToneContour | null {
  if (syllables.length === 0) return null;
  const perSyllableMs = 400;
  const stepsPerSyllable = 16;
  const points: TonePoint[] = [];
  const baseHz = 200;
  for (let i = 0; i < syllables.length; i++) {
    const { tone } = syllables[i];
    for (let k = 0; k < stepsPerSyllable; k++) {
      const t = k / (stepsPerSyllable - 1);
      let hz = baseHz;
      switch (tone) {
        case 1: hz = baseHz + 100; break; // high flat
        case 2: hz = baseHz + 40 + t * 90; break; // rising
        case 3: hz = baseHz + 40 - t * 40 + Math.max(0, t - 0.5) * 120; break; // dipping
        case 4: hz = baseHz + 130 - t * 110; break; // falling
        default: hz = baseHz + 30; break; // neutral
      }
      points.push({
        timeMs: i * perSyllableMs + t * perSyllableMs,
        frequencyHz: hz,
        normalized: tone,
      });
    }
  }
  const first = points[0].frequencyHz;
  const last = points[points.length - 1].frequencyHz;
  return {
    points,
    startHz: first,
    endHz: last,
    averageHz: points.reduce((a, p) => a + p.frequencyHz, 0) / points.length,
    direction: first < last ? 'rising' : first > last ? 'falling' : 'flat',
  };
}

export interface DetailedAnalysisResult {
  expectedSyllables: SyllableBreakdown[];
  expectedToneContour: ToneContour | null;
  syllableAnalysis: SyllableAnalysis;
}

export function useDetailedAnalysis(
  assessment: PronunciationAssessment | DetailedPronunciationAssessment | null
): DetailedAnalysisResult | null {
  return useMemo(() => {
    if (!assessment) return null;
    const chars = Array.from(assessment.targetText.replace(/[^\u4e00-\u9fff]/g, ''));
    const expectedSyllables = parsePinyinToSyllables(assessment.targetPinyin || textToPinyin(assessment.targetText), chars);

    // Derive syllable-level scores from character alignment results.
    const correct: string[] = [];
    const partial: string[] = [];
    const wrong: string[] = [];
    const charResults = assessment.characterResults;
    for (const s of expectedSyllables) {
      const cr = charResults.find(c => c.character === s.character);
      if (!cr) { wrong.push(s.pinyin); continue; }
      if (cr.status === 'correct') correct.push(s.pinyin);
      else if (cr.status === 'partial') partial.push(s.pinyin);
      else wrong.push(s.pinyin);

      const base = cr.status === 'correct' ? 90 : cr.status === 'partial' ? 60 : 30;
      s.initialScore = base;
      s.finalScore = base;
      s.toneScore = Math.round((assessment.toneScore ?? base) * (base / 100));
    }

    const n = expectedSyllables.length || 1;
    const syllableAnalysis: SyllableAnalysis = {
      syllables: expectedSyllables,
      correctSyllables: correct,
      partialSyllables: partial,
      wrongSyllables: wrong,
      initialAccuracy: Math.round((correct.length / n) * 100),
      finalAccuracy: Math.round(((correct.length + partial.length * 0.5) / n) * 100),
      toneAccuracy: assessment.toneScore ?? 0,
    };

    return {
      expectedSyllables,
      expectedToneContour: expectedContourFromTones(expectedSyllables),
      syllableAnalysis,
    };
  }, [assessment]);
}
