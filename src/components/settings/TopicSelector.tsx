'use client';

import { Topic, TOPICS } from '@/types';
import { motion } from 'framer-motion';

interface TopicSelectorProps {
  currentTopic: Topic;
  onChange: (topic: Topic) => void;
}

export function TopicSelector({ currentTopic, onChange }: TopicSelectorProps) {
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-gray-300">Chủ đề hội thoại</label>
      <div className="grid grid-cols-2 gap-2">
        {TOPICS.map((topic) => (
          <motion.button
            key={topic.value}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onChange(topic.value)}
            className={`flex items-center gap-2 p-3 rounded-xl text-left transition-all ${
              currentTopic === topic.value
                ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700 border border-gray-700'
            }`}
          >
            <span className="text-xl">{topic.icon}</span>
            <div>
              <span className="text-sm font-medium block">{topic.label}</span>
              <span className="text-xs opacity-75">{topic.sublabel}</span>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
