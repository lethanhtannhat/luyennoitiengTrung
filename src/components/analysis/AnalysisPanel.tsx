'use client';

import { MessageAnalysis } from '@/types';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { useState } from 'react';

interface AnalysisPanelProps {
  analysis: MessageAnalysis;
}

export function AnalysisPanel({ analysis }: AnalysisPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-400';
    if (score >= 6) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getBarColor = (score: number) => {
    if (score >= 8) return 'bg-green-500';
    if (score >= 6) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-2 bg-gray-900/50 rounded-lg border border-gray-700 overflow-hidden"
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-gray-800/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-400">📊 Phân tích</span>
          <div className="flex gap-2">
            <span className={`text-sm font-bold ${getScoreColor(analysis.grammarScore)}`}>
              NG: {analysis.grammarScore}
            </span>
            <span className={`text-sm font-bold ${getScoreColor(analysis.vocabularyScore)}`}>
              TV: {analysis.vocabularyScore}
            </span>
            <span className={`text-sm font-bold ${getScoreColor(analysis.naturalnessScore)}`}>
              TN: {analysis.naturalnessScore}
            </span>
          </div>
        </div>
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-gray-500" />
        ) : (
          <ChevronUp className="w-4 h-4 text-gray-500" />
        )}
      </button>

      {isExpanded && (
        <div className="px-3 pb-3 space-y-3">
          {/* Scores */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Ngữ pháp', score: analysis.grammarScore },
              { label: 'Từ vựng', score: analysis.vocabularyScore },
              { label: 'Tự nhiên', score: analysis.naturalnessScore },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">{item.label}</span>
                  <span className={getScoreColor(item.score)}>{item.score}/10</span>
                </div>
                <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${getBarColor(item.score)} transition-all`}
                    style={{ width: `${item.score * 10}%` }}
                  />
                </div>
              </div>
            ))}

          </div>

          {/* Grammar Errors */}
          {analysis.grammarErrors.length > 0 && (
            <div>
              <span className="text-xs text-red-400 font-medium">❌ Lỗi ngữ pháp:</span>
              <ul className="text-xs text-gray-300 mt-1 space-y-1">
                {analysis.grammarErrors.map((error, i) => (
                  <li key={i}>• {error}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Suggestions */}
          {analysis.suggestions.length > 0 && (
            <div>
              <span className="text-xs text-yellow-400 font-medium">💡 Gợi ý:</span>
              <ul className="text-xs text-gray-300 mt-1 space-y-1">
                {analysis.suggestions.map((suggestion, i) => (
                  <li key={i}>• {suggestion}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Better Words */}
          {analysis.betterWords.length > 0 && (
            <div>
              <span className="text-xs text-green-400 font-medium">✨ Từ hay:</span>
              <ul className="text-xs text-gray-300 mt-1 space-y-1">
                {analysis.betterWords.map((word, i) => (
                  <li key={i}>• {word}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Summary */}
          {analysis.summary && (
            <div className="text-xs text-gray-400 italic border-t border-gray-700 pt-2">
              {analysis.summary}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}