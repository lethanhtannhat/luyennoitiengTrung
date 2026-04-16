'use client';

import React, { useEffect, useRef } from 'react';
import { Message } from '@/types';
import { MessageBubble } from './MessageBubble';
import { SuggestedReplies } from './SuggestedReplies';
import { TypingIndicator } from './TypingIndicator';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee } from 'lucide-react';

interface ChatWindowProps {
  messages: Message[];
  isTyping: boolean;
  showPinyin: boolean;
  showTranslation: boolean;
  onSpeak: (text: string) => void;
  isSpeaking: boolean;
  onSuggestedReply: (text: string) => void;
}

export function ChatWindow({
  messages,
  isTyping,
  showPinyin,
  showTranslation,
  onSpeak,
  isSpeaking,
  onSuggestedReply,
}: ChatWindowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  return (
    <div className="flex h-full flex-col bg-transparent">
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-8 scroll-smooth sm:px-8"
      >
        <div className="mx-auto max-w-4xl space-y-2">
          <AnimatePresence initial={false}>
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex h-64 flex-col items-center justify-center text-center"
              >
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-[2.5rem] bg-brand-primary/10 text-brand-primary">
                  <Coffee className="h-10 w-10" />
                </div>
                <h3 className="text-xl font-bold text-text-main">Ready to Start?</h3>
                <p className="max-w-xs text-sm font-medium text-text-muted">
                  Xiao Ming is waiting for you. Say hello or pick a topic to begin!
                </p>
              </motion.div>
            ) : (
              messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  showPinyin={showPinyin}
                  showTranslation={showTranslation}
                  onSpeak={onSpeak}
                  isSpeaking={isSpeaking}
                />
              ))
            )}
            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-8 flex justify-start"
              >
                <div className="rounded-[2rem] rounded-bl-lg bg-white px-6 py-4 shadow-sm ring-1 ring-gray-100">
                  <TypingIndicator />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {!isTyping && messages.length > 0 && (() => {
          const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant');
          return lastAssistant?.suggestedReplies?.length ? (
            <SuggestedReplies
              replies={lastAssistant.suggestedReplies}
              onSelect={onSuggestedReply}
            />
          ) : null;
        })()}
      </div>
    </div>
  );
}
