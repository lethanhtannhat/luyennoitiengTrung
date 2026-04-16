import React from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';

interface ChartBarProps {
  height: string;
  delay?: number;
}

const ChartBar = ({ height, delay = 0 }: ChartBarProps) => (
  <div className="flex h-full flex-col justify-end gap-2">
    <motion.div
      initial={{ height: '0%' }}
      animate={{ height }}
      transition={{ duration: 0.8, delay, ease: 'easeOut' }}
      className="w-4 rounded-full bg-gradient-to-t from-brand-primary to-brand-secondary opacity-20 sm:w-6"
    />
    <motion.div
      initial={{ height: '0%' }}
      animate={{ height }}
      transition={{ duration: 0.8, delay, ease: 'easeOut' }}
      className="absolute bottom-0 w-4 rounded-full bg-gradient-to-t from-brand-primary to-brand-secondary sm:w-6"
      style={{ height }}
    />
  </div>
);

export function ProgressChart() {
  const data = [40, 60, 45, 90, 75, 55, 85];
  
  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="text-lg font-bold text-text-main">Practice Progress</h3>
        <div className="flex gap-1">
          <div className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
          <div className="h-1.5 w-1.5 rounded-full bg-gray-200" />
        </div>
      </div>
      
      <div className="relative flex h-32 items-end justify-between px-2">
        {data.map((val, i) => (
          <div key={i} className="relative h-full flex-1 flex justify-center">
            <ChartBar height={`${val}%`} delay={i * 0.1} />
          </div>
        ))}
      </div>
      
      <div className="mt-4 flex justify-between px-2 text-[10px] font-bold text-text-muted uppercase tracking-widest">
        <span>Mon</span>
        <span>Tue</span>
        <span>Wed</span>
        <span>Thu</span>
        <span>Fri</span>
        <span>Sat</span>
        <span>Sun</span>
      </div>
    </div>
  );
}

export function UserProfileHeader() {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="group relative mb-6 cursor-pointer">
        <div className="absolute inset-0 animate-pulse rounded-full bg-brand-primary/20 blur-xl transition-all group-hover:bg-brand-primary/40" />
        <div className="relative h-24 w-24 overflow-hidden rounded-full border-4 border-white shadow-xl ring-2 ring-brand-primary/10">
          <Image 
            src="https://api.dicebear.com/7.x/avataaars/svg?seed=Prashant" 
            alt="Avatar" 
            width={96}
            height={96}
            className="h-full w-full object-cover"
            unoptimized
          />
        </div>
        <div className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-green-500 border-4 border-white">
          <div className="h-2 w-2 rounded-full bg-white animate-ping" />
        </div>
      </div>
      
      <h2 className="mb-1 text-xl font-bold text-text-main">Xiao Ming Bot</h2>
      <p className="mb-6 text-sm font-medium text-text-muted">Mastering Chinese Together</p>
      
      <div className="flex gap-3">
        {[1, 2, 3].map((i) => (
          <motion.div
            key={i}
            whileHover={{ y: -4 }}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gray-100 text-text-main shadow-sm transition-colors hover:bg-brand-primary hover:text-white"
          >
            <span className="text-sm">🔔</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
