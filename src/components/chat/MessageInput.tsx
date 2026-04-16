'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Mic, MicOff, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface MessageInputProps {
  onSend: (content: string) => void;
  isLoading: boolean;
  isListening: boolean;
  transcript: string;
  isSpeechSupported: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
}

export function MessageInput({
  onSend,
  isLoading,
  isListening,
  transcript,
  isSpeechSupported,
  onStartListening,
  onStopListening,
}: MessageInputProps) {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Snapshot của input TRƯỚC khi bắt đầu nghe. Trong lúc nghe, transcript
  // (gồm cả các interim snapshot tích luỹ dần) sẽ REPLACE phần speech,
  // thay vì append — tránh "我 我觉得 我觉得红色 ...".
  const speechBaseRef = useRef<string>('');
  const wasListeningRef = useRef<boolean>(false);

  useEffect(() => {
    if (isListening && !wasListeningRef.current) {
      // Vừa bắt đầu nghe: chốt base là input hiện tại.
      speechBaseRef.current = input;
    }
    if (!isListening && wasListeningRef.current) {
      // Vừa dừng nghe: commit kết quả hiện tại làm base mới.
      speechBaseRef.current = '';
    }
    wasListeningRef.current = isListening;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening]);

  useEffect(() => {
    if (!transcript) return;
    const base = speechBaseRef.current;
    const sep = base && !base.endsWith(' ') ? ' ' : '';
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInput(base + sep + transcript);
  }, [transcript]);

  const handleSend = () => {
    if (input.trim() && !isLoading) {
      onSend(input);
      setInput('');
      speechBaseRef.current = '';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="relative">
      <div className="relative flex items-end gap-3 rounded-[2rem] bg-bg-main p-2 shadow-inner ring-1 ring-gray-100 focus-within:ring-2 focus-within:ring-brand-primary/50 transition-all">
        <div className="flex shrink-0 items-center justify-center p-2">
            <Sparkles className="h-5 w-5 text-brand-primary opacity-30" />
        </div>

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Nhập nội dung hội thoại hoặc dùng micro..."
          rows={1}
          className="max-h-32 w-full resize-none bg-transparent py-3 text-sm font-medium outline-none placeholder:text-text-muted"
        />

        <div className="flex shrink-0 items-center gap-2 p-1">
          {isSpeechSupported && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={isListening ? onStopListening : onStartListening}
              className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-all ${
                isListening
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'bg-white text-text-muted shadow-sm hover:text-brand-primary'
              }`}
              type="button"
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </motion.button>
          )}

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-lg transition-all ${
              !input.trim() || isLoading
                ? 'bg-gray-200 text-gray-400'
                : 'bg-brand-primary text-white shadow-brand-primary/20'
            }`}
            type="button"
          >
            <Send className="h-5 w-5" />
          </motion.button>
        </div>
      </div>
      
      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute -top-12 left-0 right-0 flex justify-center"
          >
            <div className="flex items-center gap-2 rounded-full bg-red-500 px-4 py-1 text-[10px] font-bold text-white shadow-xl shadow-red-500/20 uppercase tracking-widest">
              <span className="h-2 w-2 rounded-full bg-white animate-ping" />
              Đang nghe...
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
