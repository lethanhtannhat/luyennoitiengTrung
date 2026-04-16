import { textToPinyin } from '@/lib/pinyin';
import {
  PronunciationAssessment,
  PronunciationAudioMetrics,
  PronunciationCharacterResult,
} from '@/types';

interface BuildPronunciationAssessmentInput {
  targetText: string;
  recognizedText: string;
  confidence?: number;
  audioMetrics?: PronunciationAudioMetrics;
}

type AlignmentStep =
  | { type: 'match'; expected: string; actual: string }
  | { type: 'replace'; expected: string; actual: string }
  | { type: 'insert'; actual: string }
  | { type: 'delete'; expected: string };

const CHINESE_CHARACTER_REGEX = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/u;

export function normalizeChineseText(text: string): string {
  return Array.from(text)
    .filter((character) => CHINESE_CHARACTER_REGEX.test(character))
    .join('');
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function normalizePinyin(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/gi, '')
    .toLowerCase();
}

function levenshteinDistance(source: string, target: string): number {
  if (source === target) {
    return 0;
  }

  if (!source.length) {
    return target.length;
  }

  if (!target.length) {
    return source.length;
  }

  const rows = source.length + 1;
  const cols = target.length + 1;
  const dp = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));

  for (let row = 0; row < rows; row += 1) {
    dp[row][0] = row;
  }

  for (let col = 0; col < cols; col += 1) {
    dp[0][col] = col;
  }

  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      const substitutionCost = source[row - 1] === target[col - 1] ? 0 : 1;
      dp[row][col] = Math.min(
        dp[row - 1][col] + 1,
        dp[row][col - 1] + 1,
        dp[row - 1][col - 1] + substitutionCost
      );
    }
  }

  return dp[source.length][target.length];
}

function isClosePronunciation(expectedCharacter: string, actualCharacter: string): boolean {
  const expectedPinyin = normalizePinyin(textToPinyin(expectedCharacter));
  const actualPinyin = normalizePinyin(textToPinyin(actualCharacter));

  if (!expectedPinyin || !actualPinyin) {
    return false;
  }

  if (expectedPinyin === actualPinyin) {
    return true;
  }

  if (levenshteinDistance(expectedPinyin, actualPinyin) <= 1) {
    return true;
  }

  return (
    expectedPinyin.length > 2 &&
    actualPinyin.length > 2 &&
    expectedPinyin.slice(0, 2) === actualPinyin.slice(0, 2)
  );
}

function buildAlignment(expected: string[], actual: string[]): AlignmentStep[] {
  const rows = expected.length + 1;
  const cols = actual.length + 1;
  const dp = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));

  for (let row = 0; row < rows; row += 1) {
    dp[row][0] = row;
  }

  for (let col = 0; col < cols; col += 1) {
    dp[0][col] = col;
  }

  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      if (expected[row - 1] === actual[col - 1]) {
        dp[row][col] = dp[row - 1][col - 1];
        continue;
      }

      dp[row][col] = Math.min(
        dp[row - 1][col] + 1,
        dp[row][col - 1] + 1,
        dp[row - 1][col - 1] + 1
      );
    }
  }

  const alignment: AlignmentStep[] = [];
  let row = expected.length;
  let col = actual.length;

  while (row > 0 || col > 0) {
    if (
      row > 0 &&
      col > 0 &&
      expected[row - 1] === actual[col - 1] &&
      dp[row][col] === dp[row - 1][col - 1]
    ) {
      alignment.unshift({
        type: 'match',
        expected: expected[row - 1],
        actual: actual[col - 1],
      });
      row -= 1;
      col -= 1;
      continue;
    }

    if (row > 0 && col > 0 && dp[row][col] === dp[row - 1][col - 1] + 1) {
      alignment.unshift({
        type: 'replace',
        expected: expected[row - 1],
        actual: actual[col - 1],
      });
      row -= 1;
      col -= 1;
      continue;
    }

    if (row > 0 && dp[row][col] === dp[row - 1][col] + 1) {
      alignment.unshift({
        type: 'delete',
        expected: expected[row - 1],
      });
      row -= 1;
      continue;
    }

    alignment.unshift({
      type: 'insert',
      actual: actual[col - 1],
    });
    col -= 1;
  }

  return alignment;
}

function uniqueCharacters(characters: string[]): string[] {
  return [...new Set(characters.filter(Boolean))];
}

function buildFeedback(
  overallScore: number,
  accuracyScore: number,
  completenessScore: number,
  confidenceScore: number,
  fluencyScore: number,
  toneScore: number,
  clarityScore: number,
  rhythmScore: number,
  missingCharacters: string[],
  extraCharacters: string[]
): { summary: string; feedback: string[] } {
  const feedback: string[] = [];

  if (accuracyScore >= 90) {
    feedback.push('Do chinh xac rat tot. Ban co the doc nhanh hon mot chut de luyen su tu nhien.');
  } else if (accuracyScore >= 75) {
    feedback.push('Ban doc kha dung roi. Thu tach tung cum ngan va nhan ro am dau, am cuoi.');
  } else {
    feedback.push('He thong nghe ra kha nhieu khac biet. Thu doc cham hon va bam sat pinyin cua cau mau.');
  }

  if (completenessScore < 85) {
    feedback.push('Ban co ve da bo sot mot vai am tiet. Thu doc tron cau va giu nhip deu hon.');
  }

  if (confidenceScore < 70) {
    feedback.push('Do tin cay nhan dien chua cao. Thu noi ro hon, gan microphone hon va giam tap am xung quanh.');
  }

  if (fluencyScore < 70) {
    feedback.push('Nhip doc chua deu. Thu doc thanh tung cum ngan, giu toc do on dinh va tranh ngat qua som.');
  }

  if (toneScore < 70) {
    feedback.push('Cao do giong van con kha phang. Thu len xuong ro hon o nhung am tiet co thanh dieu khac nhau.');
  }

  if (clarityScore < 70) {
    feedback.push('Am luong hoac do ro chua tot. Thu noi sat mic hon va day hoi ro o dau moi am tiet.');
  }

  if (rhythmScore < 70) {
    feedback.push('Truong do cau hoi nhanh/cham chua deu. Thu shadowing theo ban mau de can lai nhip.');
  }

  if (missingCharacters.length > 0) {
    feedback.push(`Cac am tiet can luyen them: ${missingCharacters.join(', ')}.`);
  }

  if (extraCharacters.length > 0) {
    feedback.push(`He thong nghe ra them hoac nham thanh: ${extraCharacters.join(', ')}.`);
  }

  const summary =
    overallScore >= 90
      ? 'Rat tot'
      : overallScore >= 75
        ? 'Kha on'
        : overallScore >= 55
          ? 'Can luyen them'
          : 'Nen doc cham va ro hon';

  return {
    summary,
    feedback: feedback.slice(0, 4),
  };
}

function scoreAroundRange(value: number | undefined, min: number, idealMin: number, idealMax: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 45;
  }

  if (value < min || value > max) {
    return 20;
  }

  if (value >= idealMin && value <= idealMax) {
    return 100;
  }

  if (value < idealMin) {
    const ratio = (value - min) / Math.max(idealMin - min, 1);
    return clampScore(ratio * 100);
  }

  const ratio = (max - value) / Math.max(max - idealMax, 1);
  return clampScore(ratio * 100);
}

function buildAudioScores(
  audioMetrics: PronunciationAudioMetrics | undefined,
  targetLength: number,
  recognizedLength: number
) {
  if (!audioMetrics) {
    return {
      audioScore: 68,
      clarityScore: 68,
      fluencyScore: 68,
      rhythmScore: 68,
      toneScore: 68,
    };
  }

  const speakingDurationSec = Math.max(audioMetrics.speechDurationMs / 1000, 0.6);
  const totalDurationSec = Math.max(audioMetrics.durationMs / 1000, 0.8);
  const recognizedCharsPerSec = recognizedLength / speakingDurationSec;
  const targetCharsPerSec = targetLength / totalDurationSec;

  // More granular volume scoring with wider range
  const volumeScore = scoreAroundRange(audioMetrics.averageRms, 0.005, 0.02, 0.15, 0.3);
  const speechRatioScore = scoreAroundRange(audioMetrics.speechRatio, 0.15, 0.35, 0.9, 0.98);
  const clarityScore = clampScore(volumeScore * 0.55 + speechRatioScore * 0.45);

  // Granular cadence scoring
  const cadenceScore = scoreAroundRange(recognizedCharsPerSec, 0.5, 1.8, 4.5, 6.0);
  const pausePenalty = audioMetrics.pauseCount * 8 + audioMetrics.longPauseCount * 20;
  const fluencyScore = clampScore(Math.max(0, cadenceScore - pausePenalty));

  // Granular pitch scoring for tone detection
  const pitchRangeScore = scoreAroundRange(audioMetrics.pitchRangeHz, 10, 35, 180, 280);
  const pitchStdScore = scoreAroundRange(audioMetrics.pitchStdDevHz, 5, 15, 80, 130);
  const toneScore = clampScore(pitchRangeScore * 0.5 + pitchStdScore * 0.5);

  // Granular rhythm scoring
  const expectedDurationSec = Math.max(targetLength * 0.4, 1.0);
  const durationRatio = clamp01(
    1 - Math.abs(totalDurationSec - expectedDurationSec) / Math.max(expectedDurationSec * 0.8, 0.5)
  );
  const durationScore = clampScore(durationRatio * 100);
  const targetRateScore = scoreAroundRange(targetCharsPerSec, 0.5, 1.5, 4.5, 5.5);
  const rhythmScore = clampScore(durationScore * 0.5 + targetRateScore * 0.5);

  // Audio score with more sensitivity
  const audioScore = clampScore(
    clarityScore * 0.25 +
      fluencyScore * 0.3 +
      toneScore * 0.3 +
      rhythmScore * 0.15
  );

  return {
    audioScore,
    clarityScore,
    fluencyScore,
    rhythmScore,
    toneScore,
  };
}

export function buildPronunciationAssessment({
  targetText,
  recognizedText,
  confidence,
  audioMetrics,
}: BuildPronunciationAssessmentInput): PronunciationAssessment {
  const normalizedTarget = normalizeChineseText(targetText);
  const normalizedRecognized = normalizeChineseText(recognizedText);
  const targetCharacters = Array.from(normalizedTarget);
  const recognizedCharacters = Array.from(normalizedRecognized);
  const alignment = buildAlignment(targetCharacters, recognizedCharacters);

  const characterResults: PronunciationCharacterResult[] = alignment.reduce<PronunciationCharacterResult[]>(
    (results, step) => {
      if (step.type === 'insert') {
        return results;
      }

      if (step.type === 'match') {
        results.push({
          character: step.expected,
          status: 'correct',
          expectedPinyin: textToPinyin(step.expected),
          actualCharacter: step.actual,
          actualPinyin: textToPinyin(step.actual),
        });
        return results;
      }

      if (step.type === 'replace') {
        results.push({
          character: step.expected,
          status: isClosePronunciation(step.expected, step.actual) ? 'partial' : 'wrong',
          expectedPinyin: textToPinyin(step.expected),
          actualCharacter: step.actual,
          actualPinyin: textToPinyin(step.actual),
        });
        return results;
      }

      results.push({
        character: step.expected,
        status: 'wrong',
        expectedPinyin: textToPinyin(step.expected),
      });
      return results;
    },
    []
  );

  const matchedCharacters = alignment
    .filter((step): step is Extract<AlignmentStep, { type: 'match' }> => step.type === 'match')
    .map((step) => step.expected);
  const partialCharacters = uniqueCharacters(
    characterResults
      .filter((result) => result.status === 'partial')
      .map((result) => result.character)
  );
  const missingCharacters = uniqueCharacters(
    characterResults
      .filter((result) => result.status === 'wrong')
      .map((result) => result.character)
  );
  const extraCharacters = uniqueCharacters(
    alignment
      .filter((step) => step.type === 'insert' || step.type === 'replace')
      .map((step) => ('actual' in step ? step.actual : ''))
  );

  const correctCount = matchedCharacters.length;
  const partialCount = partialCharacters.length;
  const weightedMatchCount = correctCount + partialCount * 0.6;
  const referenceLength = Math.max(targetCharacters.length, 1);
  const extraPenalty = extraCharacters.length * 0.15;
  const accuracyScore = clampScore(((weightedMatchCount - extraPenalty) / referenceLength) * 100);
  const completenessScore = clampScore((weightedMatchCount / referenceLength) * 100);
  const confidenceScore =
    typeof confidence === 'number' && Number.isFinite(confidence)
      ? clampScore(confidence * 100)
      : clampScore(accuracyScore * 0.7 + completenessScore * 0.3);
  const {
    audioScore,
    clarityScore,
    fluencyScore,
    rhythmScore,
    toneScore,
  } = buildAudioScores(audioMetrics, targetCharacters.length, recognizedCharacters.length);
  const overallScore = clampScore(
    accuracyScore * 0.45 +
      completenessScore * 0.15 +
      confidenceScore * 0.08 +
      fluencyScore * 0.08 +
      toneScore * 0.1 +
      clarityScore * 0.07 +
      rhythmScore * 0.07
  );

  const { summary, feedback } = buildFeedback(
    overallScore,
    accuracyScore,
    completenessScore,
    confidenceScore,
    fluencyScore,
    toneScore,
    clarityScore,
    rhythmScore,
    missingCharacters,
    extraCharacters
  );

  return {
    targetText,
    recognizedText,
    targetPinyin: textToPinyin(targetText),
    recognizedPinyin: textToPinyin(recognizedText),
    overallScore,
    accuracyScore,
    completenessScore,
    confidenceScore,
    audioScore,
    fluencyScore,
    toneScore,
    clarityScore,
    rhythmScore,
    matchedCharacters,
    partialCharacters,
    missingCharacters,
    extraCharacters,
    characterResults,
    audioMetrics,
    summary,
    feedback,
  };
}
