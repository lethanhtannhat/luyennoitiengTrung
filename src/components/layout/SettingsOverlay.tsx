import { AnimatePresence, motion } from 'framer-motion';
import { HSKLevel, Topic, DisplaySettings } from '@/types';
import { HSKLevelSelector } from '@/components/settings/HSKLevelSelector';
import { TopicSelector } from '@/components/settings/TopicSelector';
import { DisplaySettingsPanel } from '@/components/settings/DisplaySettings';

interface SettingsOverlayProps {
  showSettings: boolean;
  setShowSettings: (show: boolean) => void;
  hskLevel: HSKLevel;
  updateHSKLevel: (level: HSKLevel) => void;
  topic: Topic;
  updateTopic: (topic: Topic) => void;
  displaySettings: DisplaySettings;
  updateDisplaySettings: (settings: DisplaySettings) => void;
}

export function SettingsOverlay({
  showSettings,
  setShowSettings,
  hskLevel,
  updateHSKLevel,
  topic,
  updateTopic,
  displaySettings,
  updateDisplaySettings,
}: SettingsOverlayProps) {
  return (
    <AnimatePresence>
      {showSettings && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={() => setShowSettings(false)}
          />

          <motion.div
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 320, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed bottom-0 right-0 top-0 z-50 h-[70vh] w-full overflow-y-auto rounded-t-2xl border-l border-gray-800 bg-gray-900/95 p-6 backdrop-blur-sm md:relative md:h-auto md:w-80 md:rounded-none md:bg-gray-900/80"
          >
            <div className="space-y-8">
              <div className="flex items-center justify-between md:hidden">
                <h2 className="text-lg font-semibold text-white">Cài đặt</h2>
                <button
                  onClick={() => setShowSettings(false)}
                  className="text-gray-400 hover:text-white"
                  type="button"
                >
                  ✕
                </button>
              </div>

              <HSKLevelSelector currentLevel={hskLevel} onChange={updateHSKLevel} />
              <TopicSelector currentTopic={topic} onChange={updateTopic} />
              <DisplaySettingsPanel settings={displaySettings} onChange={updateDisplaySettings} />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
