import { PronunciationAudioMetrics } from '@/types';

const MIN_PITCH_HZ = 80;
const MAX_PITCH_HZ = 420;
const FRAME_SIZE = 2048;
const HOP_SIZE = 512;

function computeRms(frame: Float32Array): number {
  if (frame.length === 0) {
    return 0;
  }

  let sum = 0;
  for (let index = 0; index < frame.length; index += 1) {
    sum += frame[index] * frame[index];
  }

  return Math.sqrt(sum / frame.length);
}

function mean(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

function standardDeviation(values: number[]): number {
  if (values.length <= 1) {
    return 0;
  }

  const average = mean(values);
  const variance =
    values.reduce((total, value) => total + (value - average) ** 2, 0) / values.length;

  return Math.sqrt(variance);
}

function estimatePitch(frame: Float32Array, sampleRate: number): number | undefined {
  const minLag = Math.floor(sampleRate / MAX_PITCH_HZ);
  const maxLag = Math.floor(sampleRate / MIN_PITCH_HZ);

  if (frame.length <= maxLag) {
    return undefined;
  }

  let bestLag = -1;
  let bestCorrelation = 0;

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlation = 0;
    let energyA = 0;
    let energyB = 0;

    for (let index = 0; index < frame.length - lag; index += 1) {
      const sampleA = frame[index];
      const sampleB = frame[index + lag];
      correlation += sampleA * sampleB;
      energyA += sampleA * sampleA;
      energyB += sampleB * sampleB;
    }

    if (energyA === 0 || energyB === 0) {
      continue;
    }

    const normalized = correlation / Math.sqrt(energyA * energyB);
    if (normalized > bestCorrelation) {
      bestCorrelation = normalized;
      bestLag = lag;
    }
  }

  if (bestLag === -1 || bestCorrelation < 0.6) {
    return undefined;
  }

  return sampleRate / bestLag;
}

function analyzeAudioBuffer(buffer: AudioBuffer): PronunciationAudioMetrics {
  const channelData = buffer.getChannelData(0);
  const sampleRate = buffer.sampleRate;
  const durationMs = Math.round((buffer.length / sampleRate) * 1000);

  const rmsValues: number[] = [];
  const pitchValues: number[] = [];

  for (let start = 0; start + FRAME_SIZE < channelData.length; start += HOP_SIZE) {
    const frame = channelData.slice(start, start + FRAME_SIZE);
    rmsValues.push(computeRms(frame));
  }

  const peakRms = Math.max(...rmsValues, 0);
  const averageRms = mean(rmsValues);
  const speechThreshold = Math.max(0.01, Math.min(peakRms * 0.22, 0.08));

  let voicedFrameCount = 0;
  let currentSilenceFrames = 0;
  let pauseCount = 0;
  let longPauseCount = 0;

  for (let start = 0, frameIndex = 0; start + FRAME_SIZE < channelData.length; start += HOP_SIZE, frameIndex += 1) {
    const frame = channelData.slice(start, start + FRAME_SIZE);
    const rms = rmsValues[frameIndex] || 0;
    const isVoiced = rms >= speechThreshold;

    if (isVoiced) {
      voicedFrameCount += 1;
      const pitch = estimatePitch(frame, sampleRate);
      if (typeof pitch === 'number' && Number.isFinite(pitch)) {
        pitchValues.push(pitch);
      }

      if (currentSilenceFrames > 0) {
        const silenceMs = (currentSilenceFrames * HOP_SIZE * 1000) / sampleRate;
        if (silenceMs >= 220) {
          pauseCount += 1;
        }
        if (silenceMs >= 500) {
          longPauseCount += 1;
        }
        currentSilenceFrames = 0;
      }
    } else {
      currentSilenceFrames += 1;
    }
  }

  const speechDurationMs = Math.round((voicedFrameCount * HOP_SIZE * 1000) / sampleRate);
  const speechRatio =
    durationMs > 0 ? Number((speechDurationMs / durationMs).toFixed(3)) : 0;
  const averagePitchHz = pitchValues.length > 0 ? mean(pitchValues) : undefined;
  const pitchStdDevHz = pitchValues.length > 1 ? standardDeviation(pitchValues) : undefined;
  const pitchRangeHz =
    pitchValues.length > 1 ? Math.max(...pitchValues) - Math.min(...pitchValues) : undefined;

  return {
    durationMs,
    speechDurationMs,
    speechRatio,
    pauseCount,
    longPauseCount,
    averageRms: Number(averageRms.toFixed(4)),
    peakRms: Number(peakRms.toFixed(4)),
    averagePitchHz:
      typeof averagePitchHz === 'number' ? Number(averagePitchHz.toFixed(1)) : undefined,
    pitchRangeHz:
      typeof pitchRangeHz === 'number' ? Number(pitchRangeHz.toFixed(1)) : undefined,
    pitchStdDevHz:
      typeof pitchStdDevHz === 'number' ? Number(pitchStdDevHz.toFixed(1)) : undefined,
    voicedFrameCount,
  };
}

export function getWaveformData(buffer: AudioBuffer, samples: number = 100): number[] {
  const channelData = buffer.getChannelData(0);
  const blockSize = Math.floor(channelData.length / samples);
  const waveform: number[] = [];

  for (let i = 0; i < samples; i++) {
    const start = i * blockSize;
    const end = start + blockSize;
    let sum = 0;
    for (let j = start; j < end && j < channelData.length; j++) {
      sum += Math.abs(channelData[j]);
    }
    waveform.push(sum / blockSize);
  }

  const maxVal = Math.max(...waveform, 0.001);
  return waveform.map(v => v / maxVal);
}

export async function analyzeAudioBlob(blob: Blob): Promise<PronunciationAudioMetrics> {
  const arrayBuffer = await blob.arrayBuffer();
  const audioContext =
    new AudioContext({
      sampleRate: 44100,
    });

  try {
    const decoded = await audioContext.decodeAudioData(arrayBuffer.slice(0));
    return analyzeAudioBuffer(decoded);
  } finally {
    await audioContext.close();
  }
}
