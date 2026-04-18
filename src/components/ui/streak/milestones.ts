export interface Milestone {
  days: number;
  label: string;
  emoji: string;
}

export const MILESTONES: Milestone[] = [
  { days: 7, label: '1 tuần', emoji: '🔥' },
  { days: 14, label: '2 tuần', emoji: '⚡' },
  { days: 30, label: '1 tháng', emoji: '🌟' },
  { days: 50, label: '50 ngày', emoji: '💎' },
  { days: 100, label: '100 ngày', emoji: '🏆' },
  { days: 365, label: '1 năm', emoji: '👑' },
];

export interface NextMilestone {
  target: Milestone;
  remaining: number;
  progress: number;
  previous: number;
}

export function getNextMilestone(streak: number): NextMilestone | null {
  const next = MILESTONES.find((m) => m.days > streak);
  if (!next) return null;
  const prevMilestone = [...MILESTONES].reverse().find((m) => m.days <= streak);
  const previous = prevMilestone?.days ?? 0;
  const span = next.days - previous;
  const done = streak - previous;
  return {
    target: next,
    remaining: next.days - streak,
    progress: Math.min(1, done / span),
    previous,
  };
}

export function isMilestoneDay(streak: number): boolean {
  return MILESTONES.some((m) => m.days === streak);
}
