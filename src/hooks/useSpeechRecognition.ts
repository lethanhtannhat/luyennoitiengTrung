'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Minimal typing for Web Speech API (not in lib.dom for all TS versions).
interface SpeechRecognitionResultLike {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<SpeechRecognitionResultLike> & { isFinal: boolean }>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export interface UseSpeechRecognitionOptions {
  lang?: string;
  continuous?: boolean;
}

export interface SpeechResult {
  transcript: string;
  confidence: number;
}

export interface UseSpeechRecognitionResult {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  confidence: number;
  error: string | null;
  startListening: () => void;
  /** Stops recognition and returns a Promise that resolves with the final transcript + confidence. */
  stopListening: () => Promise<SpeechResult>;
  resetTranscript: () => void;
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionResult {
  const { lang = 'zh-CN', continuous = false } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const settleRef = useRef<((r: SpeechResult) => void) | null>(null);
  const latestRef = useRef<SpeechResult>({ transcript: '', confidence: 0 });
  const isSupported = getCtor() !== null;

  useEffect(() => {
    return () => {
      try { recRef.current?.abort(); } catch { /* noop */ }
      recRef.current = null;
    };
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) {
      setError('Trình duyệt không hỗ trợ Speech Recognition');
      return;
    }
    setError(null);
    setTranscript('');
    setConfidence(0);
    latestRef.current = { transcript: '', confidence: 0 };

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = continuous;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interim = '';
      let finalText = '';
      let bestConf = 0;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const alt = res[0];
        if (res.isFinal) {
          finalText += alt.transcript;
          if (alt.confidence && alt.confidence > bestConf) bestConf = alt.confidence;
        } else {
          interim += alt.transcript;
        }
      }
      const text = (finalText || interim).trim();
      setTranscript(text);
      latestRef.current.transcript = text;
      if (bestConf > 0) {
        setConfidence(bestConf);
        latestRef.current.confidence = bestConf;
      }
    };
    rec.onerror = (e) => {
      const map: Record<string, string> = {
        'no-speech': 'Không nghe thấy gì, thử nói to hơn.',
        'audio-capture': 'Không truy cập được micro.',
        'not-allowed': 'Micro bị chặn. Vui lòng cấp quyền.',
        'network': 'Lỗi mạng khi nhận diện giọng nói.',
      };
      setError(map[e.error] ?? `Lỗi: ${e.error}`);
      setIsListening(false);
    };
    rec.onend = () => {
      setIsListening(false);
      // Resolve pending stopListening promise with the final values
      settleRef.current?.(latestRef.current);
      settleRef.current = null;
    };

    try {
      rec.start();
      recRef.current = rec;
      setIsListening(true);
    } catch (err) {
      console.error('SpeechRecognition.start failed', err);
      setError('Không thể bắt đầu nhận diện giọng nói.');
    }
  }, [lang, continuous]);

  const stopListening = useCallback((): Promise<SpeechResult> => {
    return new Promise<SpeechResult>(resolve => {
      const rec = recRef.current;
      if (!rec) {
        resolve(latestRef.current);
        return;
      }
      settleRef.current = resolve;
      try { rec.stop(); } catch { /* noop */ }
      // Safety timeout: if onend never fires, resolve with whatever we have
      setTimeout(() => {
        if (settleRef.current) {
          settleRef.current(latestRef.current);
          settleRef.current = null;
        }
      }, 1500);
    });
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setConfidence(0);
    setError(null);
  }, []);

  return {
    isListening,
    isSupported,
    transcript,
    confidence,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}
