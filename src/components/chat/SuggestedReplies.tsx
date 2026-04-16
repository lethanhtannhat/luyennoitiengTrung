'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SuggestedReply } from '@/types';

interface SuggestedRepliesProps {
  replies: SuggestedReply[];
  onSelect: (chinese: string) => void;
}

export function SuggestedReplies({ replies, onSelect }: SuggestedRepliesProps) {
  if (replies.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="flex flex-wrap gap-2 px-4 pb-4 sm:px-8"
      >
        {replies.map((reply, i) => (
          <motion.button
            key={i}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.06 }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelect(reply.chinese)}
            className="flex flex-col items-start rounded-2xl bg-white px-4 py-2.5 text-left shadow-sm ring-1 ring-gray-100 transition-all hover:ring-brand-primary/40 hover:shadow-md"
          >
            <span className="text-sm font-semibold text-text-main">{reply.chinese}</span>
            {reply.pinyin && (
              <span className="text-xs italic text-brand-primary/70">{reply.pinyin}</span>
            )}
            <span className="text-xs text-text-muted">{reply.vietnamese}</span>
          </motion.button>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}
