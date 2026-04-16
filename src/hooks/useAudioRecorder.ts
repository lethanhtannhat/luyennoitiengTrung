'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  decodeBlob,
  extractFeatures,
  featuresToMetrics,
  computeWaveform,
  type AudioFeatures,
} from '@/lib/audioAnalysis';
import type { PronunciationAudioMetrics } from '@/types';

// Pick a MediaRecorder mime type supported on current browser (Chrome/Firefox/Safari).
function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/mpeg',
    'audio/ogg;codecs=opus',
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c)) return c;
    } catch {
      // ignore
    }
  }
  return undefined;
}

export interface UseAudioRecorderResult {
  isRecording: boolean;
  isSupported: boolean;
  error: string | null;
  waveformLive: number[]; // live amplitude bars during recording (0..1)
  lastBlob: Blob | null;
  lastFeatures: AudioFeatures | null;
  lastMetrics: PronunciationAudioMetrics | null;
  lastWaveform: number[] | null;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<{ blob: Blob; features: AudioFeatures } | null>;
  reset: () => void;
}

const LIVE_BARS = 48;

export function useAudioRecorder(): UseAudioRecorderResult {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [waveformLive, setWaveformLive] = useState<number[]>(() => new Array(LIVE_BARS).fill(0));
  const [lastBlob, setLastBlob] = useState<Blob | null>(null);
  const [lastFeatures, setLastFeatures] = useState<AudioFeatures | null>(null);
  const [lastMetrics, setLastMetrics] = useState<PronunciationAudioMetrics | null>(null);
  const [lastWaveform, setLastWaveform] = useState<number[] | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const mimeRef = useRef<string | undefined>(undefined);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const liveBufRef = useRef<number[]>(new Array(LIVE_BARS).fill(0));
  const settlePromiseRef = useRef<((v: { blob: Blob; features: AudioFeatures } | null) => void) | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined';

  const cleanup = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) t.stop();
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    recorderRef.current = null;
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  const startRecording = useCallback(async () => {
    if (!isSupported) {
      setError('Trình duyệt không hỗ trợ ghi âm.');
      return;
    }
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = pickMimeType();
      mimeRef.current = mime;
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = e => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mime || 'audio/webm' });
        setLastBlob(blob);
        try {
          const buf = await decodeBlob(blob);
          const features = extractFeatures(buf);
          const waveform = computeWaveform(buf, 128);
          setLastFeatures(features);
          setLastMetrics(featuresToMetrics(features));
          setLastWaveform(waveform);
          settlePromiseRef.current?.({ blob, features });
        } catch (err) {
          console.error('Audio decode failed', err);
          settlePromiseRef.current?.(null);
        } finally {
          settlePromiseRef.current = null;
          cleanup();
        }
      };
      recorderRef.current = recorder;

      // Live waveform via AnalyserNode
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      analyserRef.current = analyser;
      const buf = new Float32Array(analyser.fftSize);
      liveBufRef.current = new Array(LIVE_BARS).fill(0);

      const tick = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getFloatTimeDomainData(buf);
        let peak = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = Math.abs(buf[i]);
          if (v > peak) peak = v;
        }
        liveBufRef.current = [...liveBufRef.current.slice(1), Math.min(1, peak * 1.5)];
        setWaveformLive(liveBufRef.current);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      recorder.start(100);
      setIsRecording(true);
    } catch (err) {
      console.error('getUserMedia failed', err);
      setError('Không thể truy cập micro. Vui lòng cấp quyền.');
      cleanup();
    }
  }, [isSupported, cleanup]);

  const stopRecording = useCallback(() => {
    return new Promise<{ blob: Blob; features: AudioFeatures } | null>(resolve => {
      const rec = recorderRef.current;
      if (!rec || rec.state === 'inactive') {
        resolve(null);
        return;
      }
      settlePromiseRef.current = resolve;
      try {
        rec.stop();
      } catch {
        resolve(null);
      }
      setIsRecording(false);
    });
  }, []);

  const reset = useCallback(() => {
    setLastBlob(null);
    setLastFeatures(null);
    setLastMetrics(null);
    setLastWaveform(null);
    setWaveformLive(new Array(LIVE_BARS).fill(0));
    setError(null);
  }, []);

  return {
    isRecording,
    isSupported,
    error,
    waveformLive,
    lastBlob,
    lastFeatures,
    lastMetrics,
    lastWaveform,
    startRecording,
    stopRecording,
    reset,
  };
}
