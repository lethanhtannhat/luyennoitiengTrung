// Web Audio API analysis primitives for pronunciation scoring.
// All functions are pure: take an AudioBuffer (or raw samples) and return features.

import type { PronunciationAudioMetrics, TonePoint, ToneContour } from '@/types';

const FRAME_MS = 25;
const HOP_MS = 10;
const MIN_PITCH_HZ = 70;
const MAX_PITCH_HZ = 450;
const VOICED_RMS_THRESHOLD = 0.02;

let sharedCtx: AudioContext | null = null;
function getCtx(): AudioContext {
  if (typeof window === 'undefined') throw new Error('AudioContext unavailable (SSR)');
  if (!sharedCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new Ctor();
  }
  return sharedCtx;
}

export async function decodeBlob(blob: Blob): Promise<AudioBuffer> {
  const arr = await blob.arrayBuffer();
  return getCtx().decodeAudioData(arr.slice(0));
}

export async function decodeUrl(url: string): Promise<AudioBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch audio failed: ${res.status}`);
  return decodeBlob(await res.blob());
}

function toMono(buf: AudioBuffer): Float32Array {
  if (buf.numberOfChannels === 1) return buf.getChannelData(0);
  const len = buf.length;
  const out = new Float32Array(len);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) out[i] += data[i];
  }
  for (let i = 0; i < len; i++) out[i] /= buf.numberOfChannels;
  return out;
}

export function computeWaveform(buf: AudioBuffer, targetSamples = 128): number[] {
  const data = toMono(buf);
  const bucket = Math.max(1, Math.floor(data.length / targetSamples));
  const out: number[] = [];
  for (let i = 0; i < targetSamples; i++) {
    let max = 0;
    const start = i * bucket;
    const end = Math.min(data.length, start + bucket);
    for (let j = start; j < end; j++) {
      const v = Math.abs(data[j]);
      if (v > max) max = v;
    }
    out.push(max);
  }
  // normalize
  const peak = Math.max(...out, 0.0001);
  return out.map(v => v / peak);
}

function rms(frame: Float32Array, start: number, end: number): number {
  let sum = 0;
  for (let i = start; i < end; i++) sum += frame[i] * frame[i];
  return Math.sqrt(sum / Math.max(1, end - start));
}

// Autocorrelation-based pitch estimation (ACF). Returns 0 when unvoiced.
function estimatePitchFrame(frame: Float32Array, sampleRate: number): number {
  const minLag = Math.floor(sampleRate / MAX_PITCH_HZ);
  const maxLag = Math.floor(sampleRate / MIN_PITCH_HZ);
  let bestLag = 0;
  let bestCorr = 0;
  // Normalized autocorrelation
  let energy = 0;
  for (let i = 0; i < frame.length; i++) energy += frame[i] * frame[i];
  if (energy < 1e-6) return 0;

  for (let lag = minLag; lag <= maxLag && lag < frame.length; lag++) {
    let corr = 0;
    for (let i = 0; i < frame.length - lag; i++) corr += frame[i] * frame[i + lag];
    corr /= (frame.length - lag);
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }
  // Threshold: correlation must be reasonably strong
  if (bestLag === 0 || bestCorr / (energy / frame.length) < 0.3) return 0;
  return sampleRate / bestLag;
}

export interface AudioFeatures {
  durationMs: number;
  pitchContour: TonePoint[]; // only voiced frames
  energyEnvelope: number[]; // RMS per hop
  voicedFrames: number;
  totalFrames: number;
  averagePitch: number;
  pitchRange: number;
  pitchStdDev: number;
  averageRms: number;
  peakRms: number;
  speechDurationMs: number;
  pauseCount: number;
  longPauseCount: number;
}

export function extractFeatures(buf: AudioBuffer): AudioFeatures {
  const data = toMono(buf);
  const sr = buf.sampleRate;
  const frameLen = Math.floor((FRAME_MS / 1000) * sr);
  const hop = Math.floor((HOP_MS / 1000) * sr);
  const pitchContour: TonePoint[] = [];
  const energyEnvelope: number[] = [];
  const pitchValues: number[] = [];
  let voicedFrames = 0;
  let totalFrames = 0;
  let peak = 0;
  let rmsSum = 0;

  for (let start = 0; start + frameLen < data.length; start += hop) {
    const frame = data.subarray(start, start + frameLen);
    const r = rms(frame as Float32Array, 0, frame.length);
    energyEnvelope.push(r);
    rmsSum += r;
    if (r > peak) peak = r;
    totalFrames++;

    if (r > VOICED_RMS_THRESHOLD) {
      const f0 = estimatePitchFrame(frame as Float32Array, sr);
      if (f0 > 0) {
        voicedFrames++;
        pitchValues.push(f0);
        pitchContour.push({
          timeMs: (start / sr) * 1000,
          frequencyHz: f0,
          normalized: 0, // filled below
        });
      }
    }
  }

  // Pause detection: consecutive low-energy hops
  let pauseCount = 0;
  let longPauseCount = 0;
  let curPause = 0;
  const longPauseHops = Math.ceil(300 / HOP_MS);
  const shortPauseHops = Math.ceil(120 / HOP_MS);
  for (const e of energyEnvelope) {
    if (e < VOICED_RMS_THRESHOLD) {
      curPause++;
    } else {
      if (curPause >= shortPauseHops) pauseCount++;
      if (curPause >= longPauseHops) longPauseCount++;
      curPause = 0;
    }
  }

  // Normalize pitch contour 0..1 across its own range
  if (pitchValues.length > 0) {
    const minP = Math.min(...pitchValues);
    const maxP = Math.max(...pitchValues);
    const range = Math.max(1, maxP - minP);
    for (const p of pitchContour) {
      p.normalized = (p.frequencyHz - minP) / range;
    }
  }

  const mean = pitchValues.length ? pitchValues.reduce((a, b) => a + b, 0) / pitchValues.length : 0;
  const variance = pitchValues.length
    ? pitchValues.reduce((a, v) => a + (v - mean) ** 2, 0) / pitchValues.length
    : 0;

  return {
    durationMs: (data.length / sr) * 1000,
    pitchContour,
    energyEnvelope,
    voicedFrames,
    totalFrames,
    averagePitch: mean,
    pitchRange: pitchValues.length ? Math.max(...pitchValues) - Math.min(...pitchValues) : 0,
    pitchStdDev: Math.sqrt(variance),
    averageRms: totalFrames ? rmsSum / totalFrames : 0,
    peakRms: peak,
    speechDurationMs: voicedFrames * HOP_MS,
    pauseCount,
    longPauseCount,
  };
}

export function featuresToMetrics(f: AudioFeatures): PronunciationAudioMetrics {
  return {
    durationMs: f.durationMs,
    speechDurationMs: f.speechDurationMs,
    speechRatio: f.durationMs ? f.speechDurationMs / f.durationMs : 0,
    pauseCount: f.pauseCount,
    longPauseCount: f.longPauseCount,
    averageRms: f.averageRms,
    peakRms: f.peakRms,
    averagePitchHz: f.averagePitch || undefined,
    pitchRangeHz: f.pitchRange || undefined,
    pitchStdDevHz: f.pitchStdDev || undefined,
    voicedFrameCount: f.voicedFrames,
  };
}

export function featuresToContour(f: AudioFeatures): ToneContour | null {
  if (f.pitchContour.length < 2) return null;
  const first = f.pitchContour[0].frequencyHz;
  const last = f.pitchContour[f.pitchContour.length - 1].frequencyHz;
  const avg = f.averagePitch;
  let direction: ToneContour['direction'] = 'flat';
  const delta = last - first;
  if (Math.abs(delta) < 10) direction = 'flat';
  else if (delta > 0) direction = 'rising';
  else direction = 'falling';
  // Dipping: if min is significantly below both endpoints
  const minHz = Math.min(...f.pitchContour.map(p => p.frequencyHz));
  if (minHz < Math.min(first, last) - 20) direction = 'dipping';
  return {
    points: f.pitchContour,
    startHz: first,
    endHz: last,
    averageHz: avg,
    direction,
  };
}

// ---- Comparison: user vs reference ----

function resample(arr: number[], targetLen: number): number[] {
  if (arr.length === 0) return new Array(targetLen).fill(0);
  if (arr.length === targetLen) return arr.slice();
  const out: number[] = [];
  for (let i = 0; i < targetLen; i++) {
    const srcIdx = (i / (targetLen - 1 || 1)) * (arr.length - 1);
    const lo = Math.floor(srcIdx);
    const hi = Math.min(arr.length - 1, lo + 1);
    const frac = srcIdx - lo;
    out.push(arr[lo] * (1 - frac) + arr[hi] * frac);
  }
  return out;
}

function zscore(arr: number[]): number[] {
  const mean = arr.reduce((a, b) => a + b, 0) / (arr.length || 1);
  const variance = arr.reduce((a, v) => a + (v - mean) ** 2, 0) / (arr.length || 1);
  const std = Math.sqrt(variance) || 1;
  return arr.map(v => (v - mean) / std);
}

// Cosine similarity after z-score + resample. Returns 0..1.
function shapeSimilarity(a: number[], b: number[]): number {
  if (a.length < 2 || b.length < 2) return 0;
  const len = Math.min(Math.max(a.length, b.length), 128);
  const za = zscore(resample(a, len));
  const zb = zscore(resample(b, len));
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < len; i++) {
    dot += za[i] * zb[i];
    na += za[i] * za[i];
    nb += zb[i] * zb[i];
  }
  const denom = Math.sqrt(na * nb) || 1;
  const cos = dot / denom; // -1..1
  return Math.max(0, (cos + 1) / 2); // map to 0..1
}

export interface ComparisonResult {
  pitchShapeSimilarity: number; // 0..1
  energyShapeSimilarity: number; // 0..1
  durationRatio: number; // user/ref
  pitchRangeRatio: number; // user/ref
}

export function compareFeatures(user: AudioFeatures, ref: AudioFeatures): ComparisonResult {
  const userPitch = user.pitchContour.map(p => p.frequencyHz);
  const refPitch = ref.pitchContour.map(p => p.frequencyHz);
  return {
    pitchShapeSimilarity: shapeSimilarity(userPitch, refPitch),
    energyShapeSimilarity: shapeSimilarity(user.energyEnvelope, ref.energyEnvelope),
    durationRatio: ref.durationMs ? user.durationMs / ref.durationMs : 1,
    pitchRangeRatio: ref.pitchRange ? user.pitchRange / ref.pitchRange : 1,
  };
}
