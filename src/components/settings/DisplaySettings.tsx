'use client';

import { motion } from 'framer-motion';
import { DisplaySettings } from '@/types';

interface DisplaySettingsProps {
  settings: DisplaySettings;
  onChange: (settings: DisplaySettings) => void;
}

interface ToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function Toggle({ label, description, checked, onToggle }: ToggleProps) {
  return (
    <button
      onClick={onToggle}
      className="flex w-full items-center justify-between rounded-xl border border-gray-700 bg-gray-800 p-3 text-left transition-all hover:border-gray-600"
      type="button"
    >
      <div>
        <p className="text-sm font-medium text-gray-200">{label}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <motion.div
        className={`relative h-6 w-12 rounded-full transition-colors ${
          checked ? 'bg-red-500' : 'bg-gray-600'
        }`}
        animate={{ backgroundColor: checked ? '#ef4444' : '#4b5563' }}
      >
        <motion.div
          className="absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm"
          animate={{ left: checked ? 26 : 2 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        />
      </motion.div>
    </button>
  );
}

export function DisplaySettingsPanel({ settings, onChange }: DisplaySettingsProps) {
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-gray-300">Hien thi</label>
      <div className="space-y-2">
        <Toggle
          label="Pinyin (Pin yin)"
          description="Hien thi phien am tren chu Han"
          checked={settings.showPinyin}
          onToggle={() => onChange({ ...settings, showPinyin: !settings.showPinyin })}
        />
        <Toggle
          label="Dich tieng Viet"
          description="Hien thi ban dich duoi moi tin nhan"
          checked={settings.showTranslation}
          onToggle={() => onChange({ ...settings, showTranslation: !settings.showTranslation })}
        />
      </div>
    </div>
  );
}
