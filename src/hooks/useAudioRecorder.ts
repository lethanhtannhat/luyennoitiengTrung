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

export interface UseAudioRecorderOptions {
  /** Fires once per recording session when silence is detected after user has clearly spoken. */
  onSilence?: () => void;
  /** Peak amplitude (0..1) under which a frame is considered silent. Default 0.04. */
  silenceThreshold?: number;
  /** How long continuous silence must persist before firing onSilence (ms). Default 1500. */
  silenceMs?: number;
  /** Peak amplitude (0..1) the user must exceed at least once before silence counts. Default 0.12. */
  speechActivationThreshold?: number;
  /** Maximum recording duration (ms) — safety cap even if onSilence never fires. Default 15000. */
  maxDurationMs?: number;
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

export function useAudioRecorder(options: UseAudioRecorderOptions = {}): UseAudioRecorderResult {
  const {
    onSilence,
    silenceThreshold = 0.04,
    silenceMs = 1500,
    speechActivationThreshold = 0.12,
    maxDurationMs = 15000,
  } = options;

  const onSilenceRef = useRef<(() => void) | undefined>(onSilence);
  useEffect(() => {
    onSilenceRef.current = onSilence;
  }, [onSilence]);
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
  const pendingResultRef = useRef<{ blob: Blob; features: AudioFeatures } | null>(null);
  const onstopCompletedRef = useRef<boolean>(false);
  const silenceStartRef = useRef<number | null>(null);
  const hasSpokenRef = useRef<boolean>(false);
  const silenceFiredRef = useRef<boolean>(false);
  const recordStartRef = useRef<number>(0);
  const isStoppingRef = useRef<boolean>(false);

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

  useEffect(() => () => {
    cleanup();
  }, [cleanup]);

  const startRecording = useCallback(async () => {
    if (!isSupported) {
      setError('Trình duyệt không hỗ trợ ghi âm.');
      return;
    }
    setError(null);
    isStoppingRef.current = false;
    silenceFiredRef.current = false;
    pendingResultRef.current = null;
    onstopCompletedRef.current = false;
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
        let result: { blob: Blob; features: AudioFeatures } | null = null;
        try {
          const buf = await decodeBlob(blob);
          const features = extractFeatures(buf);
          const waveform = computeWaveform(buf, 128);
          setLastFeatures(features);
          setLastMetrics(featuresToMetrics(features));
          setLastWaveform(waveform);
          result = { blob, features };
        } catch (err) {
          console.error('Audio decode failed', err);
          result = null;
        } finally {
          pendingResultRef.current = result;
          onstopCompletedRef.current = true;
          if (settlePromiseRef.current) {
            settlePromiseRef.current(result);
            settlePromiseRef.current = null;
          }
          cleanup();
        }
      };
      recorderRef.current = recorder;

      // Live waveform via AnalyserNode
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      audioCtxRef.current = ctx;
      // Some browsers create the context in 'suspended' state; force-resume so
      // the analyser actually pulls samples and the waveform renders.
      if (ctx.state === 'suspended') {
        try { await ctx.resume(); } catch { /* ignore */ }
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      analyserRef.current = analyser;
      const buf = new Float32Array(analyser.fftSize);
      liveBufRef.current = new Array(LIVE_BARS).fill(0);
      silenceStartRef.current = null;
      hasSpokenRef.current = false;
      silenceFiredRef.current = false;
      recordStartRef.current = performance.now();

      const tick = () => {
        if (!analyserRef.current || isStoppingRef.current) {
          return;
        }
        analyserRef.current.getFloatTimeDomainData(buf);
        let peak = 0;
        let sumSq = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = Math.abs(buf[i]);
          if (v > peak) peak = v;
          sumSq += buf[i] * buf[i];
        }
        const rms = Math.sqrt(sumSq / buf.length);
        liveBufRef.current = [...liveBufRef.current.slice(1), Math.min(1, peak * 1.5)];
        setWaveformLive([...liveBufRef.current]);

        // Silence / auto-stop detection
        const now = performance.now();
        if (!silenceFiredRef.current) {
          if (peak >= speechActivationThreshold) {
            hasSpokenRef.current = true;
            silenceStartRef.current = null;
          } else if (hasSpokenRef.current && rms < silenceThreshold) {
            if (silenceStartRef.current === null) {
              silenceStartRef.current = now;
            } else if (now - silenceStartRef.current >= silenceMs) {
              silenceFiredRef.current = true;
              isStoppingRef.current = true;
              setWaveformLive(new Array(LIVE_BARS).fill(0));
              setIsRecording(false);
              const rec = recorderRef.current;
              if (rec && rec.state === 'recording') {
                try { rec.stop(); } catch { /* ignore */ }
              }
              onSilenceRef.current?.();
            }
          } else {
            silenceStartRef.current = null;
          }

if (!silenceFiredRef.current && now - recordStartRef.current >= maxDurationMs) {
              silenceFiredRef.current = true;
              isStoppingRef.current = true;
              setWaveformLive(new Array(LIVE_BARS).fill(0));
              setIsRecording(false);
              const rec = recorderRef.current;
              if (rec && rec.state === 'recording') {
                try { rec.stop(); } catch { /* ignore */ }
              }
              onSilenceRef.current?.();
            }
        }

        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      try {
        recorder.start(100);
      } catch (err) {
        console.error('recorder.start failed', err);
        setError('Không thể bắt đầu ghi âm.');
        cleanup();
        return;
      }
      setIsRecording(true);
    } catch (err) {
      console.error('getUserMedia failed', err);
      setError('Không thể truy cập micro. Vui lòng cấp quyền.');
      cleanup();
    }
  }, [isSupported, cleanup]);

  const stopRecording = useCallback(() => {
    return new Promise<{ blob: Blob; features: AudioFeatures } | null>(resolve => {
      // Stop the tick loop immediately to prevent further updates
      isStoppingRef.current = true;
      silenceFiredRef.current = true;
      setWaveformLive(new Array(LIVE_BARS).fill(0));
      setIsRecording(false);

      // If onstop already ran (e.g. silence detector stopped the recorder
      // before the caller reached this point), deliver the cached result.
      if (onstopCompletedRef.current) {
        const cached = pendingResultRef.current;
        pendingResultRef.current = null;
        onstopCompletedRef.current = false;
        resolve(cached);
        return;
      }

      const rec = recorderRef.current;
      if (!rec) {
        resolve(null);
        return;
      }

      // Register for onstop's settlement before calling stop (onstop may fire
      // synchronously in some browsers).
      settlePromiseRef.current = resolve;

      if (rec.state === 'recording') {
        try {
          rec.stop();
        } catch {
          settlePromiseRef.current = null;
          resolve(null);
        }
      }
      // If rec.state === 'inactive' (silence detector already called stop),
      // onstop is queued and will resolve settlePromiseRef when it runs.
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
