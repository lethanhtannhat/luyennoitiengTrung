'use client';

import React from 'react';

interface WaveformDisplayProps {
  data: number[]; // 0..1 amplitudes
  isActive?: boolean; // green (active) vs blue (recorded)
  height?: number;
  label?: string;
  empty?: string;
}

export function WaveformDisplay({
  data,
  isActive = false,
  height = 80,
  label,
  empty = 'Nhấn để bắt đầu',
}: WaveformDisplayProps) {
  const hasData = data.some(v => v > 0.001);
  const color = isActive ? '#10B981' : '#3B82F6';
  const bars = data.length || 48;

  return (
    <div
      role="progressbar"
      aria-label={label ?? 'Dạng sóng âm thanh'}
      aria-valuemin={0}
      aria-valuemax={100}
      className="flex w-full flex-col gap-2"
    >
      <div
        className="relative flex w-full items-center justify-center gap-[2px] overflow-hidden rounded-2xl bg-gray-50 px-3"
        style={{ height }}
      >
        {!hasData && (
          <span className="text-xs text-gray-400">{empty}</span>
        )}
        {hasData && (
          <div className="flex h-full w-full items-center gap-[2px]">
            {data.map((v, i) => {
              const h = Math.max(3, v * (height - 12));
              return (
                <div
                  key={i}
                  className="flex-1 rounded-full transition-all"
                  style={{
                    height: h,
                    backgroundColor: color,
                    opacity: isActive ? 0.3 + v * 0.7 : 0.85,
                  }}
                />
              );
            })}
            {/* Visually match bar count even when data shorter */}
            {Array.from({ length: Math.max(0, bars - data.length) }).map((_, i) => (
              <div key={`pad-${i}`} className="flex-1" style={{ height: 3 }} />
            ))}
          </div>
        )}
      </div>
      {label && <span className="text-[11px] font-medium text-gray-500">{label}</span>}
    </div>
  );
}
