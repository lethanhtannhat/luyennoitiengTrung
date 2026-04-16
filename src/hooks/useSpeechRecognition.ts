import { startTransition, useEffect, useRef, useState } from 'react';

interface UseSpeechRecognitionOptions {
  continuous?: boolean;
  interimResults?: boolean;
  lang?: string;
}

interface SpeechRecognitionAlternativeLike {
  confidence: number;
  transcript: string;
  isFinal?: boolean;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<SpeechRecognitionAlternativeLike>>;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
}

interface BrowserSpeechRecognitionConstructor {
  new (): BrowserSpeechRecognition;
}

type SpeechRecognitionWindow = Window &
  typeof globalThis & {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };

export function useSpeechRecognition(options: UseSpeechRecognitionOptions = {}) {
  const {
    continuous = false,
    interimResults = true,
    lang = 'zh-CN',
  } = options;
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [confidence, setConfidence] = useState<number | undefined>(undefined);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as SpeechRecognitionWindow).SpeechRecognition ||
        (window as SpeechRecognitionWindow).webkitSpeechRecognition
    );

  useEffect(() => {
    if (!isSupported) {
      return;
    }

    const recognitionConstructor =
      (window as SpeechRecognitionWindow).SpeechRecognition ||
      (window as SpeechRecognitionWindow).webkitSpeechRecognition;
    if (!recognitionConstructor) {
      return;
    }

    const recognition = new recognitionConstructor();
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.lang = lang;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      // Find the final result (not interim)
      let finalResult: SpeechRecognitionAlternativeLike | undefined;
      for (let i = event.results.length - 1; i >= 0; i--) {
        if (event.results[i]?.[0]?.isFinal) {
          finalResult = event.results[i]?.[0];
          break;
        }
      }
      
      // If no final result, use the last interim
      if (!finalResult) {
        const last = event.results[event.results.length - 1]?.[0];
        if (last) {
          finalResult = last;
        }
      }
      
      if (!finalResult) {
        return;
      }

      let text = finalResult.transcript.trim();
      
      // Normalize punctuation then check duplicates
      const normalized = text.replace(/[。！？，、]/g, ' ').replace(/\s+/g, ' ').trim();
      const parts = normalized.split(/\s+/);
      
      if (parts.length >= 2) {
        // Find last unique position (where duplicates start)
        let lastUniqueIdx = 0;
        for (let i = parts.length - 1; i >= 1; i--) {
          const current = parts[i].replace(/[。！？？！,，、.]/g, '');
          const prev = parts[i - 1].replace(/[。！？？！,，、.]/g, '');
          if (current !== prev) {
            lastUniqueIdx = i;
            break;
          }
        }
        text = parts.slice(lastUniqueIdx).join(' ');
      }
      
      // Remove any remaining repeats
      const cleaned: string[] = [];
      for (const p of text.split(/\s+/)) {
        const clean = p.replace(/[。！？？！,，、.]/g, '');
        if (cleaned[cleaned.length - 1]?.replace(/[。！？？！,，、.]/g, '') !== clean && 
            cleaned[cleaned.length - 2]?.replace(/[。！？？！,，、.]/g, '') !== clean) {
          cleaned.push(p);
        }
      }
      text = cleaned.join(' ');

      startTransition(() => {
        setTranscript(text);
        setConfidence(finalResult!.confidence);
      });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [continuous, interimResults, isSupported, lang]);

  const resetTranscript = () => {
    setTranscript('');
    setConfidence(undefined);
  };

  const startListening = () => {
    if (!recognitionRef.current) {
      return;
    }

    try {
      resetTranscript();
      recognitionRef.current.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (!recognitionRef.current) {
      return;
    }

    recognitionRef.current.stop();
    setIsListening(false);
  };

  return {
    confidence,
    isListening,
    isSupported,
    resetTranscript,
    startListening,
    stopListening,
    transcript,
  };
}
