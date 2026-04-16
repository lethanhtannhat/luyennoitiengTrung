'use client';

import { HSKLevel } from '@/types';
import { motion } from 'framer-motion';

interface HSKLevelSelectorProps {
  currentLevel: HSKLevel;
  onChange: (level: HSKLevel) => void;
}

const LEVEL_DESCRIPTIONS: Record<HSKLevel, string> = {
  1: 'Cơ bản nhất',
  2: 'Sơ cấp',
  3: 'Trung cấp thấp',
  4: 'Trung cấp cao',
  5: 'Cao cấp',
  6: 'Thành thạo',
};

export function HSKLevelSelector({ currentLevel, onChange }: HSKLevelSelectorProps) {
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-gray-300">Cấp độ HSK</label>
      <div className="grid grid-cols-3 gap-2">
        {([1, 2, 3, 4, 5, 6] as HSKLevel[]).map((level) => (
          <motion.button
            key={level}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onChange(level)}
            className={`relative p-3 rounded-xl text-center transition-all ${
              currentLevel === level
                ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/25'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700 border border-gray-700'
            }`}
          >
            <span className="text-lg font-bold">HSK {level}</span>
            <span className="block text-xs mt-0.5 opacity-75">
              {LEVEL_DESCRIPTIONS[level]}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
