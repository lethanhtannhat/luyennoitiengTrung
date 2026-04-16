// Pronunciation scoring: combines text-match (from speech recognition)
// with audio features + reference comparison to produce differentiated scores.

import type {
  PronunciationAssessment,
  PronunciationAudioMetrics,
  PronunciationCharacterResult,
} from '@/types';
import type { ComparisonResult } from './audioAnalysis';
import { textToPinyin, extractChinese } from './pinyin';

export interface BuildInput {
  targetText: string;
  recognizedText: string;
  confidence?: number;
  audioMetrics?: PronunciationAudioMetrics;
  comparison?: ComparisonResult;
}

function clamp(v: number, lo = 0, hi = 100): number {
  return Math.max(lo, Math.min(hi, v));
}

// ---- Character-level alignment ----

function alignCharacters(target: string, recognized: string): PronunciationCharacterResult[] {
  const t = Array.from(extractChinese(target));
  const r = Array.from(extractChinese(recognized));
  const results: PronunciationCharacterResult[] = [];

  // Simple LCS-based alignment
  const m = t.length, n = r.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = t[i - 1] === r[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  const matched = new Set<number>();
  const matchedR = new Set<number>();
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (t[i - 1] === r[j - 1]) {
      matched.add(i - 1);
      matchedR.add(j - 1);
      i--; j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }

  for (let k = 0; k < t.length; k++) {
    const ch = t[k];
    const expectedPinyin = textToPinyin(ch);
    if (matched.has(k)) {
      results.push({ character: ch, status: 'correct', expectedPinyin, actualCharacter: ch, actualPinyin: expectedPinyin });
    } else {
      // Check same-pinyin partial match from unmatched recognized chars
      const partial = r.find((rc, idx) => !matchedR.has(idx) && textToPinyin(rc).replace(/[̄́̌̀]/g, '') === expectedPinyin.replace(/[̄́̌̀]/g, ''));
      if (partial) {
        results.push({ character: ch, status: 'partial', expectedPinyin, actualCharacter: partial, actualPinyin: textToPinyin(partial) });
      } else {
        results.push({ character: ch, status: 'wrong', expectedPinyin });
      }
    }
  }
  return results;
}

// ---- Sub-scores ----

function scoreAccuracy(chars: PronunciationCharacterResult[], confidence?: number): number {
  if (chars.length === 0) return 0;
  let pts = 0;
  for (const c of chars) {
    if (c.status === 'correct') pts += 1;
    else if (c.status === 'partial') pts += 0.5;
  }
  const ratio = pts / chars.length;
  // Confidence modulates: high confidence boosts, low penalises
  const conf = typeof confidence === 'number' ? confidence : 0.8;
  const confAdj = 0.85 + conf * 0.15; // 0.85..1.0
  return clamp(ratio * 100 * confAdj);
}

function scoreCompleteness(chars: PronunciationCharacterResult[]): number {
  if (chars.length === 0) return 0;
  const spoken = chars.filter(c => c.status !== 'wrong').length;
  return clamp((spoken / chars.length) * 100);
}

// Fluency: based on speech ratio and pause count
function scoreFluency(m?: PronunciationAudioMetrics): number {
  if (!m) return 70; // neutral when unknown
  const ratio = m.speechRatio ?? 0;
  let score = clamp(40 + ratio * 70); // ratio 1 → 110 → clamped
  // Penalise long pauses
  score -= m.longPauseCount * 8;
  score -= Math.max(0, m.pauseCount - 2) * 3;
  // Duration sanity
  if (m.durationMs < 300) score -= 15; // too short
  if (m.durationMs > 8000) score -= 10; // too long/dragged
  return clamp(score);
}

// Tone: pitch shape similarity vs reference. Without reference, use pitch variability heuristic.
function scoreTone(m?: PronunciationAudioMetrics, cmp?: ComparisonResult): number {
  if (cmp) {
    // Pitch shape is the dominant signal
    const shape = cmp.pitchShapeSimilarity; // 0..1
    const rangeMatch = 1 - Math.min(1, Math.abs(1 - cmp.pitchRangeRatio));
    return clamp(shape * 80 + rangeMatch * 20);
  }
  if (!m || !m.pitchStdDevHz) return 65;
  // Some pitch variation = engaged with tones. Too flat = bad.
  const variation = m.pitchStdDevHz;
  const normalized = Math.min(1, variation / 40); // 40Hz stddev ~ healthy
  return clamp(40 + normalized * 60);
}

// Clarity: based on peak RMS vs average (contrast) and voiced frame count
function scoreClarity(m?: PronunciationAudioMetrics, cmp?: ComparisonResult): number {
  if (cmp) {
    // Energy shape match + adequate loudness
    const shape = cmp.energyShapeSimilarity;
    return clamp(shape * 85 + 15);
  }
  if (!m) return 70;
  if (m.voicedFrameCount < 5) return clamp(30);
  const contrast = m.peakRms > 0 ? m.averageRms / m.peakRms : 0; // 0..1
  // Moderate contrast ~0.3 ideal; too low = mumble, too high = clipping/noise
  const ideal = 1 - Math.min(1, Math.abs(contrast - 0.35) / 0.35);
  let score = 50 + ideal * 40;
  if (m.averageRms < 0.01) score -= 20; // too quiet
  return clamp(score);
}

// Rhythm: duration and pause structure vs reference, else heuristic
function scoreRhythm(m?: PronunciationAudioMetrics, cmp?: ComparisonResult): number {
  if (cmp) {
    const durMatch = 1 - Math.min(1, Math.abs(1 - cmp.durationRatio));
    const energyShape = cmp.energyShapeSimilarity;
    return clamp(durMatch * 50 + energyShape * 50);
  }
  if (!m) return 70;
  // Prefer 1 speech segment (no long pauses), duration 500-4000ms
  let score = 80;
  score -= m.longPauseCount * 15;
  if (m.durationMs < 400 || m.durationMs > 6000) score -= 20;
  return clamp(score);
}

// Audio-composite score
function scoreAudio(fluency: number, tone: number, clarity: number, rhythm: number): number {
  return clamp(fluency * 0.3 + tone * 0.3 + clarity * 0.2 + rhythm * 0.2);
}

// ---- Summary & feedback ----

function buildFeedback(
  accuracy: number,
  fluency: number,
  tone: number,
  clarity: number,
  rhythm: number
): string[] {
  const tips: string[] = [];
  if (accuracy < 70) tips.push('Đọc lại chính xác từng chữ, chậm hơn để phát âm rõ.');
  if (tone < 65) tips.push('Chú ý thanh điệu — thử nhấn nhá cao/thấp giống audio mẫu.');
  if (clarity < 65) tips.push('Nói to hơn và rõ hơn, tránh lẩm bẩm.');
  if (fluency < 65) tips.push('Giảm ngắt quãng — cố gắng nói liền mạch.');
  if (rhythm < 65) tips.push('Nhịp điệu chưa đều — thử bắt chước tốc độ của audio mẫu.');
  if (tips.length === 0) tips.push('Phát âm rất tốt! Tiếp tục giữ phong độ.');
  return tips;
}

function summarize(overall: number): string {
  if (overall >= 90) return 'Xuất sắc';
  if (overall >= 80) return 'Rất tốt';
  if (overall >= 70) return 'Tốt';
  if (overall >= 55) return 'Tạm được';
  if (overall >= 35) return 'Cần luyện thêm';
  return 'Cần cải thiện';
}

export function buildPronunciationAssessment(input: BuildInput): PronunciationAssessment {
  const { targetText, recognizedText, confidence, audioMetrics, comparison } = input;
  const targetPinyin = textToPinyin(targetText);
  const recognizedPinyin = textToPinyin(recognizedText);
  const characterResults = alignCharacters(targetText, recognizedText);

  const accuracyScore = scoreAccuracy(characterResults, confidence);
  const completenessScore = scoreCompleteness(characterResults);
  const confidenceScore = clamp((confidence ?? 0.8) * 100);
  const fluencyScore = scoreFluency(audioMetrics);
  const toneScore = scoreTone(audioMetrics, comparison);
  const clarityScore = scoreClarity(audioMetrics, comparison);
  const rhythmScore = scoreRhythm(audioMetrics, comparison);
  const audioScore = scoreAudio(fluencyScore, toneScore, clarityScore, rhythmScore);

  // Overall: accuracy is primary (40%), audio composite 50%, confidence 10%
  const overallScore = clamp(
    accuracyScore * 0.4 + audioScore * 0.5 + confidenceScore * 0.1
  );

  const matchedCharacters = characterResults.filter(c => c.status === 'correct').map(c => c.character);
  const partialCharacters = characterResults.filter(c => c.status === 'partial').map(c => c.character);
  const missingCharacters = characterResults.filter(c => c.status === 'wrong').map(c => c.character);
  const extraCharacters: string[] = [];

  return {
    targetText,
    recognizedText,
    targetPinyin,
    recognizedPinyin,
    overallScore: Math.round(overallScore),
    accuracyScore: Math.round(accuracyScore),
    completenessScore: Math.round(completenessScore),
    confidenceScore: Math.round(confidenceScore),
    audioScore: Math.round(audioScore),
    fluencyScore: Math.round(fluencyScore),
    toneScore: Math.round(toneScore),
    clarityScore: Math.round(clarityScore),
    rhythmScore: Math.round(rhythmScore),
    matchedCharacters,
    partialCharacters,
    missingCharacters,
    extraCharacters,
    characterResults,
    audioMetrics,
    summary: summarize(overallScore),
    feedback: buildFeedback(accuracyScore, fluencyScore, toneScore, clarityScore, rhythmScore),
  };
}
