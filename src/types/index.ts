export type HSKLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type Topic =
  | 'travel'
  | 'work'
  | 'shopping'
  | 'food'
  | 'friends'
  | 'culture'
  | 'daily'
  | 'custom';

export interface MessageAnalysis {
  grammarScore: number;
  vocabularyScore: number;
  naturalnessScore: number;
  grammarErrors: string[];
  suggestions: string[];
  betterWords: string[];
  summary: string;
}

export interface SuggestedReply {
  chinese: string;
  pinyin?: string;
  vietnamese: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  pinyin?: string;
  translation?: string;
  analysis?: MessageAnalysis;
  suggestedReplies?: SuggestedReply[];
}

export type PronunciationCharacterStatus = 'correct' | 'partial' | 'wrong';

export interface PronunciationCharacterResult {
  character: string;
  status: PronunciationCharacterStatus;
  expectedPinyin: string;
  actualCharacter?: string;
  actualPinyin?: string;
}

export interface PronunciationAudioMetrics {
  durationMs: number;
  speechDurationMs: number;
  speechRatio: number;
  pauseCount: number;
  longPauseCount: number;
  averageRms: number;
  peakRms: number;
  averagePitchHz?: number;
  pitchRangeHz?: number;
  pitchStdDevHz?: number;
  voicedFrameCount: number;
}

export interface PronunciationAssessment {
  targetText: string;
  recognizedText: string;
  targetPinyin: string;
  recognizedPinyin: string;
  overallScore: number;
  accuracyScore: number;
  completenessScore: number;
  confidenceScore: number;
  audioScore: number;
  fluencyScore: number;
  toneScore: number;
  clarityScore: number;
  rhythmScore: number;
  matchedCharacters: string[];
  partialCharacters: string[];
  missingCharacters: string[];
  extraCharacters: string[];
  characterResults: PronunciationCharacterResult[];
  audioMetrics?: PronunciationAudioMetrics;
  summary: string;
  feedback: string[];
}

export interface TonePoint {
  timeMs: number;
  frequencyHz: number;
  normalized: number;
}

export interface ToneContour {
  points: TonePoint[];
  startHz: number;
  endHz: number;
  averageHz: number;
  direction: 'rising' | 'falling' | 'flat' | 'dipping';
}

export interface SyllableBreakdown {
  character: string;
  pinyin: string;
  initial: string;
  final: string;
  tone: number;
  toneName: 'yinping' | 'yangping' | 'shang' | 'yangru' | 'yinru';
  initialScore?: number;
  finalScore?: number;
  toneScore?: number;
}

export interface SyllableAnalysis {
  syllables: SyllableBreakdown[];
  correctSyllables: string[];
  partialSyllables: string[];
  wrongSyllables: string[];
  initialAccuracy: number;
  finalAccuracy: number;
  toneAccuracy: number;
}

export interface DetailedPronunciationAssessment extends PronunciationAssessment {
  syllableAnalysis?: SyllableAnalysis;
  expectedToneContour?: ToneContour;
  actualToneContour?: ToneContour;
  waveformData?: number[];
  phonemeFeedback: string[];
  improvementTips: string[];
}

export interface PronunciationHistoryEntry {
  id: string;
  sourceTargetId?: string | null;
  sourceTranslation?: string;
  timestamp: number;
  assessment: PronunciationAssessment;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  hskLevel: HSKLevel;
  topic: Topic;
  createdAt: number;
  updatedAt: number;
}

export interface ChatSettings {
  hskLevel: HSKLevel;
  topic: Topic;
  showPinyin: boolean;
  showTranslation: boolean;
}

export interface DisplaySettings {
  showPinyin: boolean;
  showTranslation: boolean;
}

export interface TopicOption {
  value: Topic;
  label: string;
  sublabel: string;
  icon: string;
  emoji?: string;
}

export const TOPICS: TopicOption[] = [
  { value: 'travel', label: 'Du lịch', sublabel: '旅游', icon: '✈️' },
  { value: 'work', label: 'Công việc', sublabel: '工作', icon: '💼' },
  { value: 'shopping', label: 'Mua sắm', sublabel: '购物', icon: '🛍️' },
  { value: 'food', label: 'Ăn uống', sublabel: '饮食', icon: '🍜' },
  { value: 'friends', label: 'Kết bạn', sublabel: '交友', icon: '👋' },
  { value: 'culture', label: 'Văn hóa', sublabel: '文化', icon: '🏮' },
  { value: 'daily', label: 'Hàng ngày', sublabel: '日常', icon: '☀️' },
  { value: 'custom', label: 'Tự do', sublabel: '自由', icon: '🌟' },
];
