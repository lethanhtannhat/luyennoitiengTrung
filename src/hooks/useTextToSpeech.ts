import { useState, useCallback, useEffect, useRef } from 'react';
import { toSpeakableChinese } from '@/lib/ai/responseParser';

const CHINESE_VOICE_HINTS = [
  'xiaoxiao',
  'xiaoyi',
  'yunxi',
  'yunjian',
  'tingting',
  'huihui',
  'sin-ji',
  'mei-jia',
  'mandarin',
  'zh-cn',
  'zh-tw',
  'zh-hk',
];

function isChineseVoice(voice: SpeechSynthesisVoice): boolean {
  const lang = voice.lang.toLowerCase();
  return lang.includes('zh') || lang.includes('cmn');
}

function scoreChineseVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();
  let score = 0;

  if (lang === 'zh-cn' || lang.startsWith('cmn-hans-cn')) {
    score += 120;
  } else if (lang.startsWith('zh-cn') || lang.startsWith('cmn')) {
    score += 100;
  } else if (lang.startsWith('zh')) {
    score += 80;
  }

  if (voice.localService) {
    score += 20;
  }

  for (const hint of CHINESE_VOICE_HINTS) {
    if (name.includes(hint)) {
      score += 10;
    }
  }

  return score;
}

function pickBestChineseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const chineseVoices = voices.filter(isChineseVoice);
  if (chineseVoices.length === 0) {
    return undefined;
  }

  return [...chineseVoices].sort((a, b) => scoreChineseVoice(b) - scoreChineseVoice(a))[0];
}

export function useTextToSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasChineseVoice, setHasChineseVoice] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return;
    }

    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      setVoices(availableVoices);
      setHasChineseVoice(availableVoices.some(isChineseVoice));
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    const activeAudio = audioRef.current;
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.src = '';
      audioRef.current = null;
    }

    setIsSpeaking(false);
  }, []);

  const speakWithBrowser = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !window.speechSynthesis) {
        setIsSpeaking(false);
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;

      const chineseVoice = pickBestChineseVoice(voices);
      if (chineseVoice) {
        utterance.voice = chineseVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [voices]
  );

  const speakWithCloudTts = useCallback(async (text: string) => {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      throw new Error('Cloud TTS unavailable');
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);
    audioRef.current = audio;

    await new Promise<void>((resolve, reject) => {
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
        setIsSpeaking(false);
        resolve();
      };

      audio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
        setIsSpeaking(false);
        reject(new Error('Audio playback failed'));
      };

      audio
        .play()
        .then(() => setIsSpeaking(true))
        .catch((error) => {
          URL.revokeObjectURL(audioUrl);
          audioRef.current = null;
          setIsSpeaking(false);
          reject(error);
        });
    });
  }, []);

  const speak = useCallback(
    (rawText: string) => {
      const speakableText = toSpeakableChinese(rawText);
      if (!speakableText) {
        return;
      }

      stop();
      setIsSpeaking(true);

      void (async () => {
        try {
          await speakWithCloudTts(speakableText);
        } catch {
          speakWithBrowser(speakableText);
        }
      })();
    },
    [speakWithBrowser, speakWithCloudTts, stop]
  );

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    isSpeaking,
    speak,
    stop,
    hasChineseVoice,
    availableVoices: voices,
  };
}
