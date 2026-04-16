'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

interface WaveformDisplayProps {
  waveformData: number[] | null | undefined;
  isRecording?: boolean;
  width?: number;
  height?: number;
}

export function WaveformDisplay({
  waveformData,
  isRecording = false,
  width = 280,
  height = 60
}: WaveformDisplayProps) {
  const bars = useMemo(() => {
    if (!waveformData || waveformData.length === 0) {
      return [];
    }
    
    // Downsample to a reasonable number of bars (max 50)
    const targetBars = Math.min(50, waveformData.length);
    const step = Math.floor(waveformData.length / targetBars);
    
    const result: number[] = [];
    for (let i = 0; i < targetBars; i++) {
      const start = i * step;
      const end = start + step;
      let sum = 0;
      for (let j = start; j < end && j < waveformData.length; j++) {
        sum += waveformData[j];
      }
      result.push(sum / (end - start));
    }
    
    return result;
  }, [waveformData]);

  if (!bars.length) {
    return (
      <div 
        className="flex items-center justify-center rounded-lg bg-gray-50 border border-gray-100"
        style={{ width, height }}
      >
        <span className="text-[10px] text-gray-400">
          {isRecording ? 'Đang ghi âm...' : 'Chưa có dữ liệu'}
        </span>
      </div>
    );
  }

  const barWidth = (width - 8) / bars.length;
  const maxBarHeight = height - 16;
  const midY = height / 2;

  return (
    <div className="relative" style={{ width, height }}>
      {/* Background grid lines */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-full h-px bg-gray-100" />
        <div className="w-full h-px bg-gray-100" style={{ transform: `translateY(-${maxBarHeight/2}px)` }} />
        <div className="w-full h-px bg-gray-100" style={{ transform: `translateY(${maxBarHeight/2}px)` }} />
      </div>
      
      {/* Waveform bars */}
      <svg width={width} height={height} className="overflow-visible">
        {bars.map((value, index) => {
          const barHeight = Math.max(4, value * maxBarHeight);
          const x = 4 + index * barWidth;
          
          return (
            <motion.rect
              key={index}
              x={x}
              y={midY - barHeight / 2}
              width={Math.max(2, barWidth - 2)}
              height={barHeight}
              rx={1}
              fill={isRecording ? '#10B981' : '#3B82F6'}
              fillOpacity={0.8}
              initial={{ height: 0, y: midY }}
              animate={{ 
                height: barHeight, 
                y: midY - barHeight / 2 
              }}
              transition={{ 
                duration: 0.3, 
                delay: index * 0.01 
              }}
            />
          );
        })}
      </svg>
      
      {/* Recording indicator */}
      {isRecording && (
        <div className="absolute top-0 right-0 flex items-center gap-1 px-1.5 py-0.5 bg-green-500 rounded text-[8px] text-white font-bold">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
          REC
        </div>
      )}
    </div>
  );
}