'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Calendar, Zap, Award, Flame, Target, Star, Trophy, Medal } from 'lucide-react';
import { DaySummary, SentenceSummary } from '@/lib/pronunciationHistory';
import { PronunciationHistoryEntry } from '@/types';

interface PracticeHistoryPanelProps {
  daySummaries: DaySummary[];
  history: PronunciationHistoryEntry[];
  sentenceSummaries: SentenceSummary[];
  streak: number;
  todayAverage: number;
  todayCount: number;
}

interface Badge {
  id: string;
  name: string;
  icon: React.ElementType;
  color: string;
  condition: (stats: HistoryStats) => boolean;
}

interface HistoryStats {
  totalAttempts: number;
  streak: number;
  bestStreak: number;
  averageScore: number;
  masteredCount: number;
}

const BADGES: Badge[] = [
  { id: 'first-practice', name: 'Khởi đầu', icon: Star, color: 'bg-amber-500', condition: (s) => s.totalAttempts >= 1 },
  { id: 'streak-3', name: '3 ngày liên tiếp', icon: Flame, color: 'bg-orange-500', condition: (s) => s.streak >= 3 },
  { id: 'streak-7', name: '1 tuần', icon: Flame, color: 'bg-red-500', condition: (s) => s.streak >= 7 },
  { id: 'streak-30', name: '1 tháng', icon: Trophy, color: 'bg-purple-500', condition: (s) => s.streak >= 30 },
  { id: 'score-80', name: 'Điểm cao', icon: Medal, color: 'bg-emerald-500', condition: (s) => s.averageScore >= 80 },
  { id: 'practice-10', name: 'Luyện tập chăm chỉ', icon: Target, color: 'bg-blue-500', condition: (s) => s.totalAttempts >= 10 },
  { id: 'practice-50', name: 'Thành thạo', icon: Award, color: 'bg-brand-primary', condition: (s) => s.totalAttempts >= 50 },
];

function calculateStats(history: PronunciationHistoryEntry[], streak: number): HistoryStats {
  const totalAttempts = history.length;
  const averageScore = totalAttempts > 0 
    ? Math.round(history.reduce((sum, h) => sum + h.assessment.overallScore, 0) / totalAttempts)
    : 0;
  
  return {
    totalAttempts,
    streak,
    bestStreak: streak,
    averageScore,
    masteredCount: 0
  };
}

function HeatmapCalendar({ history }: { history: PronunciationHistoryEntry[] }) {
  const days = React.useMemo(() => {
    const now = new Date();
    const result: { date: Date; count: number; score: number }[] = [];
    
    for (let i = 89; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const dayStart = date.getTime();
      const dayEnd = dayStart + 86400000;
      
      const dayHistory = history.filter(h => h.timestamp >= dayStart && h.timestamp < dayEnd);
      const count = dayHistory.length;
      const score = count > 0 
        ? Math.round(dayHistory.reduce((sum, h) => sum + h.assessment.overallScore, 0) / count)
        : 0;
      
      result.push({ date, count, score });
    }
    return result;
  }, [history]);

  const getColor = (count: number, score: number) => {
    if (count === 0) return 'bg-gray-50';
    if (score >= 80) return 'bg-emerald-500';
    if (score >= 60) return 'bg-brand-primary';
    if (score >= 40) return 'bg-brand-secondary';
    return 'bg-amber-400';
  };

  const getTooltip = (day: { date: Date; count: number; score: number }) => {
    const dateStr = day.date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' });
    return day.count > 0 
      ? `${dateStr}: ${day.count} lần, ${day.score} điểm`
      : `${dateStr}: Chưa luyện`;
  };

  return (
    <div className="flex flex-wrap gap-1">
      {days.map((day, i) => (
        <div
          key={i}
          className={`h-3 w-3 rounded-[2px] ${getColor(day.count, day.score)} transition-all hover:scale-125`}
          title={getTooltip(day)}
        />
      ))}
    </div>
  );
}

function BadgeDisplay({ badges, earned }: { badges: Badge[]; earned: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {badges.map((badge) => {
        const isEarned = earned.includes(badge.id);
        return (
          <div
            key={badge.id}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 transition-all ${
              isEarned 
                ? `${badge.color} text-white` 
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            <badge.icon className="h-3.5 w-3.5" />
            <span className="text-[10px] font-bold">{badge.name}</span>
          </div>
        );
      })}
    </div>
  );
}

function HistoryStatCard({ icon: Icon, label, value, color = 'bg-brand-primary' }: { 
  icon: React.ElementType; 
  label: string; 
  value: string | number; 
  color?: string; 
}) {
  return (
    <div className="flex-1 rounded-[2.5rem] bg-white p-6 shadow-sm ring-1 ring-gray-100">
       <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-2xl ${color} bg-opacity-10 ${color.replace('bg-', 'text-')}`}>
          <Icon className="h-5 w-5" />
       </div>
       <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{label}</p>
       <p className="mt-1 text-2xl font-bold text-text-main">{value}</p>
    </div>
  );
}

export function PracticeHistoryPanel({
  daySummaries,
  history,
  sentenceSummaries,
  streak,
  todayAverage,
  todayCount,
}: PracticeHistoryPanelProps) {
  const stats = React.useMemo(() => calculateStats(history, streak), [history, streak]);
  const earnedBadges = React.useMemo(() => 
    BADGES.filter(b => b.condition(stats)).map(b => b.id),
    [stats]
  );

  return (
    <div className="space-y-8 pb-10">
      {/* 1. Statistics Cards */}
      <div className="flex flex-wrap gap-6">
         <HistoryStatCard icon={Zap} label="Streak" value={`${streak} Days`} />
         <HistoryStatCard icon={Award} label="Hôm nay" value={todayAverage || '--'} color="bg-emerald-500" />
         <HistoryStatCard icon={BarChart3} label="Tổng cộng" value={`${history.length} (${todayCount} hôm nay)`} color="bg-amber-500" />
      </div>

      {/* 2. Heatmap Calendar */}
      <div className="rounded-[2.5rem] bg-white p-8 shadow-sm ring-1 ring-gray-100">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-xl font-bold text-text-main">Lịch luyện tập</h3>
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span>Ít</span>
            <div className="flex gap-1">
              <div className="h-3 w-3 rounded-[2px] bg-gray-50" />
              <div className="h-3 w-3 rounded-[2px] bg-amber-400" />
              <div className="h-3 w-3 rounded-[2px] bg-brand-secondary" />
              <div className="h-3 w-3 rounded-[2px] bg-brand-primary" />
              <div className="h-3 w-3 rounded-[2px] bg-emerald-500" />
            </div>
            <span>Nhiều</span>
          </div>
        </div>
        <HeatmapCalendar history={history} />
      </div>

      {/* 3. Badges */}
      <div className="rounded-[2.5rem] bg-white p-8 shadow-sm ring-1 ring-gray-100">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-xl font-bold text-text-main">Huy hiệu</h3>
          <span className="text-sm font-medium text-text-muted">{earnedBadges.length}/{BADGES.length}</span>
        </div>
        <BadgeDisplay badges={BADGES} earned={earnedBadges} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-8">
        <div className="space-y-8">
           {/* 2. Weekly Trend */}
           <div className="rounded-[2.5rem] bg-white p-8 shadow-sm ring-1 ring-gray-100">
              <div className="mb-8 flex items-center justify-between">
                 <h3 className="text-xl font-bold text-text-main">Tiến trình 7 ngày</h3>
                 <TrendingUp className="h-5 w-5 text-brand-primary" />
              </div>
              
              <div className="space-y-6">
                {daySummaries.length === 0 ? (
                  <p className="py-10 text-center text-sm font-medium text-text-muted">Chưa có dữ liệu thống kê cho tuần này.</p>
                ) : (
                  daySummaries.map((day) => (
                    <div key={day.key} className="group flex flex-col gap-2">
                       <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest">
                          <span className="text-text-main">{day.label}</span>
                          <span className="text-brand-primary opacity-60 group-hover:opacity-100 transition-opacity">
                            {day.averageScore} điểm • {day.attempts} lần tập
                          </span>
                       </div>
                       <div className="h-3 overflow-hidden rounded-full bg-bg-main ring-1 ring-gray-100">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${day.averageScore}%` }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                            className="h-full bg-gradient-to-r from-brand-secondary to-brand-primary"
                          />
                       </div>
                    </div>
                  ))
                )}
              </div>
           </div>

           {/* 3. Per-sentence Analysis */}
           <div className="rounded-[2.5rem] bg-white p-8 shadow-sm ring-1 ring-gray-100">
              <h3 className="mb-6 text-xl font-bold text-text-main">Phân tích theo câu</h3>
              <div className="space-y-4">
                {sentenceSummaries.length === 0 ? (
                  <p className="text-sm font-medium text-text-muted">Lịch sử theo từng câu sẽ xuất hiện tại đây.</p>
                ) : (
                  sentenceSummaries.map((sentence, i) => (
                    <div key={i} className="flex h-full items-center justify-between rounded-3xl bg-bg-main p-5 transition-transform hover:scale-[1.01]">
                       <div className="flex-1">
                          <p className="text-base font-bold text-text-main line-clamp-1">{sentence.targetText}</p>
                          <p className="mt-1 text-[10px] font-bold text-text-muted uppercase tracking-widest">
                            Lần cuối: {new Date(sentence.lastAttemptAt).toLocaleDateString()}
                          </p>
                       </div>
                       <div className="flex flex-col items-end gap-1">
                          <span className="text-lg font-bold text-brand-primary">{sentence.averageScore}</span>
                          <span className="text-[9px] font-bold text-text-muted uppercase tracking-tighter">{sentence.attempts} LAN TAP</span>
                       </div>
                    </div>
                  ))
                )}
              </div>
           </div>
        </div>

        {/* 4. Recent Activity Sidebar */}
        <div className="rounded-[2.5rem] bg-white p-8 shadow-sm ring-1 ring-gray-100">
           <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold text-text-main">Hoạt động</h3>
              <Calendar className="h-5 w-5 text-text-muted" />
           </div>
           
           <div className="space-y-6">
              {history.length === 0 ? (
                <p className="text-sm font-medium text-text-muted text-center py-20">Chưa có hoạt động nào được ghi lại.</p>
              ) : (
                history.slice(0, 10).map((entry) => (
                  <div key={entry.id} className="group relative flex gap-4 pl-6">
                     <div className="absolute left-0 top-2 h-2 w-2 rounded-full border-2 border-white bg-brand-primary shadow-[0_0_0_4px_rgba(124,58,237,0.1)] ring-2 ring-brand-primary transition-all group-hover:scale-125" />
                     {/* Timeline bar line hack */}
                     <div className="absolute left-[3px] top-4 h-[calc(100%+1.5rem)] w-[2px] bg-bg-main last:hidden" />
                     
                     <div>
                        <p className="text-xs font-bold text-text-muted uppercase">
                          {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="mt-1 text-sm font-bold text-text-main leading-snug line-clamp-2">{entry.assessment.targetText}</p>
                        <div className="mt-2 flex items-center gap-2">
                           <div className="h-1 flex-1 rounded-full bg-bg-main">
                             <div 
                                className="h-full rounded-full bg-emerald-500" 
                                style={{ width: `${entry.assessment.overallScore}%` }} 
                             />
                           </div>
                           <span className="text-[10px] font-bold text-emerald-600">{entry.assessment.overallScore}</span>
                        </div>
                     </div>
                  </div>
                ))
              )}
           </div>
        </div>
      </div>
    </div>
  );
}
