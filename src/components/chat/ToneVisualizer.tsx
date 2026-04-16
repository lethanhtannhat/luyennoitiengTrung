'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ToneContour, TonePoint } from '@/types';

interface ToneVisualizerProps {
  expectedContour: ToneContour | null;
  actualContour?: ToneContour | null;
  audioData?: number[];
  width?: number;
  height?: number;
}

const TONE_COLORS: Record<string, string> = {
  '1': '#3B82F6',
  '2': '#10B981',
  '3': '#F59E0B',
  '4': '#EF4444',
  '5': '#8B5CF6'
};

const TONE_LABELS: Record<string, string> = {
  '1': 'Bình',
  '2': 'Thượng',
  '3': 'Vãng',
  '4': 'Rù',
  '5': 'Nhẹ'
};

export function ToneVisualizer({
  expectedContour,
  actualContour,
  audioData,
  width = 280,
  height = 80
}: ToneVisualizerProps) {
  const padding = { top: 10, right: 10, bottom: 20, left: 10 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const pathData = useMemo(() => {
    if (!expectedContour?.points || expectedContour.points.length === 0) {
      return '';
    }

    const points = expectedContour.points;
    const minTime = points[0].timeMs;
    const maxTime = points[points.length - 1].timeMs;
    const timeRange = maxTime - minTime || 1;

    const minHz = 150;
    const maxHz = 350;
    const hzRange = maxHz - minHz;

    const coords = points.map(p => ({
      x: padding.left + ((p.timeMs - minTime) / timeRange) * chartWidth,
      y: padding.top + chartHeight - ((p.frequencyHz - minHz) / hzRange) * chartHeight
    }));

    return coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  }, [expectedContour, chartWidth, chartHeight]);

  const areaPath = useMemo(() => {
    if (!pathData) return '';
    return `${pathData} L ${padding.left + chartWidth} ${padding.top + chartHeight} L ${padding.left} ${padding.top + chartHeight} Z`;
  }, [pathData, chartWidth, chartHeight, padding]);

  const toneMarkers = useMemo(() => {
    if (!expectedContour?.points) return [];
    
    const step = Math.floor(expectedContour.points.length / 4);
    return expectedContour.points.filter((_, i) => i % step === 0).map((point, idx) => ({
      x: padding.left + (point.timeMs / (expectedContour.points[expectedContour.points.length - 1].timeMs || 1)) * chartWidth,
      y: padding.top + chartHeight - ((point.frequencyHz - 150) / 200) * chartHeight,
      tone: Math.round(point.normalized),
      idx
    }));
  }, [expectedContour, chartWidth, chartHeight]);

  if (!expectedContour) {
    return (
      <div className="flex items-center justify-center rounded-lg bg-gray-50 border border-gray-100" style={{ width, height }}>
        <span className="text-xs text-gray-400">Chưa có dữ liệu thanh điệu</span>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden">
      <svg width={width} height={height} className="overflow-visible">
        {/* Grid lines */}
        {[0.25, 0.5, 0.75].map((ratio, i) => (
          <line
            key={i}
            x1={padding.left}
            y1={padding.top + chartHeight * ratio}
            x2={padding.left + chartWidth}
            y2={padding.top + chartHeight * ratio}
            stroke="#E5E7EB"
            strokeWidth={1}
            strokeDasharray="2,2"
          />
        ))}

        {/* Tone area fill */}
        <path
          d={areaPath}
          fill={TONE_COLORS['1'] || '#3B82F6'}
          fillOpacity={0.15}
        />

        {/* Expected tone curve */}
        <motion.path
          d={pathData}
          fill="none"
          stroke={TONE_COLORS['1'] || '#3B82F6'}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />

        {/* Point markers */}
        {toneMarkers.map((marker, i) => (
          <g key={i}>
            <circle
              cx={marker.x}
              cy={marker.y}
              r={4}
              fill={TONE_COLORS[marker.tone.toString()] || '#3B82F6'}
              stroke="white"
              strokeWidth={1.5}
            />
          </g>
        ))}
      </svg>

      {/* Tone labels */}
      <div className="flex justify-between mt-1 px-1">
        {Object.entries(TONE_LABELS).slice(0, 4).map(([tone, label]) => (
          <div key={tone} className="flex items-center gap-1">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: TONE_COLORS[tone] }}
            />
            <span className="text-[9px] text-gray-500">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ToneComparisonProps {
  expected: number;
  actual?: number;
}

export function ToneComparison({ expected, actual }: ToneComparisonProps) {
  if (!actual) {
    return (
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-medium text-gray-400">Thanh {expected}</span>
        <div className="flex gap-0.5">
          {[1, 2, 3, 4, 5].map(tone => (
            <div
              key={tone}
              className={`w-4 h-4 rounded flex items-center justify-center text-[8px] font-bold ${
                tone === expected
                  ? 'bg-brand-primary text-white'
                  : 'bg-gray-100 text-gray-400'
              }`}
            >
              {tone}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isCorrect = expected === actual;

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-medium text-gray-500">
        {isCorrect ? '✓' : `≠`}
      </span>
      <span className={`text-[10px] font-bold ${isCorrect ? 'text-green-600' : 'text-red-500'}`}>
        {actual}
      </span>
      <span className="text-[9px] text-gray-400">/ {expected}</span>
    </div>
  );
}