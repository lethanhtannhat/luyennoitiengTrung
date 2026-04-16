'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { Message } from '@/types';
import { textToPinyin } from '@/lib/pinyin';
import { AnalysisPanel } from '../analysis/AnalysisPanel';

interface MessageBubbleProps {
  message: Message;
  showPinyin: boolean;
  showTranslation: boolean;
  onSpeak: (text: string) => void;
  isSpeaking: boolean;
}

export function MessageBubble({
  message,
  showPinyin,
  showTranslation,
  onSpeak,
  isSpeaking,
}: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const pinyin = showPinyin ? textToPinyin(message.content) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={`mb-6 flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`relative max-w-[85%] sm:max-w-[70%] ${
          isUser
            ? 'rounded-[2rem] rounded-br-lg bg-brand-primary p-5 text-white shadow-xl shadow-brand-primary/20'
            : 'rounded-[2rem] rounded-bl-lg bg-white p-5 text-text-main shadow-sm ring-1 ring-gray-100'
        }`}
      >
        {!isUser && (
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary/10">
                <Sparkles className="h-3 w-3 text-brand-primary" />
              </div>
              <span className="text-xs font-bold tracking-tight text-brand-primary uppercase">Xiao Ming</span>
            </div>
            <button
              onClick={() => onSpeak(message.content)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-50 text-text-muted transition-all hover:bg-brand-primary/10 hover:text-brand-primary"
              title="Phát âm"
              type="button"
            >
              {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        )}

        <div className="space-y-1">
          <p className={`text-base font-medium leading-relaxed ${isUser ? 'text-white' : 'text-text-main'}`}>
            {message.content}
          </p>
          {pinyin && (
            <p className={`text-sm italic opacity-70 ${isUser ? 'text-white' : 'text-text-muted'}`}>
              {pinyin}
            </p>
          )}
        </div>

        {showTranslation && message.translation && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            className={`mt-4 border-t pt-3 text-sm font-medium ${
              isUser
                ? 'border-white/20 text-white/90'
                : 'border-gray-50 text-emerald-600'
            }`}
          >
            {message.translation}
          </motion.div>
        )}

        {message.analysis && isUser && (
          <div className="mt-4">
            <AnalysisPanel analysis={message.analysis} />
          </div>
        )}

        <div
          className={`mt-3 flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${
            isUser ? 'text-white/60' : 'text-text-muted'
          }`}
        >
          <span>
            {new Date(message.timestamp).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          {isUser && <span>• SENT</span>}
        </div>
      </div>
    </motion.div>
  );
}
