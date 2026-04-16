import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { Topic, TOPICS } from '@/types';

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  sublabel: string;
  color?: string;
  delay?: number;
}

export function StatCard({ 
  icon: Icon, 
  label, 
  value, 
  sublabel, 
  color = 'bg-brand-primary', 
  delay = 0 
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="flex flex-1 items-center gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100"
    >
      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color} bg-opacity-10`}>
        <Icon className={`h-6 w-6 ${color.replace('bg-', 'text-')}`} />
      </div>
      <div>
        <p className="text-sm font-medium text-text-muted">{label}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold text-text-main">{value}</span>
          <span className="text-xs text-text-muted">{sublabel}</span>
        </div>
      </div>
    </motion.div>
  );
}

interface TopicGridProps {
  onSelect: (topic: Topic) => void;
}

export function TopicGrid({ onSelect }: TopicGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {TOPICS.map((t, i) => (
        <motion.button
          key={t.value}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelect(t.value)}
          className="flex flex-col items-center gap-2 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-100 transition-all hover:ring-brand-primary/30 hover:shadow-md"
        >
          <span className="text-3xl">{t.icon}</span>
          <span className="text-sm font-bold text-text-main">{t.sublabel}</span>
          <span className="text-xs font-medium text-text-muted">{t.label}</span>
        </motion.button>
      ))}
    </div>
  );
}

interface FeaturedBannerProps {
  title: string;
  subtitle: string;
  buttonText: string;
  onClick?: () => void;
}

export function FeaturedBanner({ title, subtitle, buttonText, onClick }: FeaturedBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-[2.5rem] bg-brand-primary p-12 text-white">
      {/* Background Ornaments */}
      <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="absolute right-20 top-20 h-32 w-32 rounded-full bg-brand-secondary/20 blur-2xl" />
      
      <div className="relative z-10 max-w-lg">
        <p className="mb-4 text-xs font-bold tracking-widest uppercase opacity-80">Online Courses</p>
        <h2 className="text-4xl font-bold leading-tight">{title}</h2>
        <p className="mb-6 mt-2 text-sm opacity-80">{subtitle}</p>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onClick}
          className="flex items-center gap-3 rounded-2xl bg-white px-8 py-4 text-sm font-bold text-brand-primary shadow-xl shadow-brand-primary/20 transition-all hover:bg-gray-50"
        >
          {buttonText}
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary text-white">
            <span className="text-[10px]">▶</span>
          </div>
        </motion.button>
      </div>
    </div>
  );
}
