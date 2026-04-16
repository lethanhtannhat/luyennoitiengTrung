'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeAudioBlob, getWaveformData } from '@/lib/audioAnalysis';
import { PronunciationAudioMetrics } from '@/types';

export function useAudioRecorder() {
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioMetrics, setAudioMetrics] = useState<PronunciationAudioMetrics | undefined>(undefined);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [waveformData, setWaveformData] = useState<number[] | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const cleanupStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const resetRecording = useCallback(() => {
    setAudioBlob(null);
    setAudioMetrics(undefined);
    setError(null);
    setAudioUrl((currentUrl) => {
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
      return null;
    });
  }, []);

  const startRecording = useCallback(async () => {
    resetRecording();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          autoGainControl: true,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      chunksRef.current = [];
      streamRef.current = stream;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      cleanupStream();
      setError('Khong mo duoc microphone de ghi am.');
      setIsRecording(false);
    }
  }, [cleanupStream, resetRecording]);

  const stopRecording = useCallback(async (): Promise<void> => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) {
      return;
    }

    if (recorder.state === 'inactive') {
      cleanupStream();
      mediaRecorderRef.current = null;
      setIsRecording(false);
      return;
    }

    await new Promise<void>((resolve) => {
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const nextAudioUrl = URL.createObjectURL(blob);

        setAudioBlob(blob);
        setAudioUrl((currentUrl) => {
          if (currentUrl) {
            URL.revokeObjectURL(currentUrl);
          }
          return nextAudioUrl;
        });
        setIsRecording(false);

        cleanupStream();
        mediaRecorderRef.current = null;

        setIsAnalyzing(true);
        
        // Analyze audio metrics and waveform in parallel
        const [metrics, waveform] = await Promise.all([
          analyzeAudioBlob(blob).catch(() => undefined),
          (async () => {
            try {
              const arrayBuffer = await blob.arrayBuffer();
              const audioContext = new AudioContext({ sampleRate: 44100 });
              try {
                const decoded = await audioContext.decodeAudioData(arrayBuffer.slice(0));
                return getWaveformData(decoded);
              } finally {
                await audioContext.close();
              }
            } catch {
              return null;
            }
          })()
        ]);

        if (metrics) {
          setAudioMetrics(metrics);
          setError(null);
        } else {
          setAudioMetrics(undefined);
          setError('Da ghi am, nhung chua phan tich duoc audio.');
        }
        
        setWaveformData(waveform);
        setIsAnalyzing(false);
        resolve();
      };

      recorder.stop();
    });
  }, [cleanupStream]);

  useEffect(() => {
    return () => {
      cleanupStream();
      mediaRecorderRef.current = null;
      setAudioUrl((currentUrl) => {
        if (currentUrl) {
          URL.revokeObjectURL(currentUrl);
        }
        return null;
      });
    };
  }, [cleanupStream]);

  return {
    audioBlob,
    audioMetrics,
    audioUrl,
    error,
    isAnalyzing,
    isRecording,
    resetRecording,
    startRecording,
    stopRecording,
    waveformData,
  };
}
