'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Trash2, Calendar, ChevronRight } from 'lucide-react';
import { ChatSession } from '@/types';

interface SessionCardProps {
  session: ChatSession;
  isActive: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  index: number;
}

export function SessionCard({ session, isActive, onSelect, onDelete, index }: SessionCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      className={`group relative flex flex-col overflow-hidden rounded-[2rem] bg-white p-6 shadow-sm ring-1 ring-gray-100 transition-all hover:shadow-md ${
        isActive ? 'ring-2 ring-brand-primary' : ''
      }`}
    >
      <div className="mb-4 flex items-center justify-between">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary`}>
          <MessageSquare className="h-6 w-6" />
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(session.id);
          }}
          className="opacity-0 transition-opacity group-hover:opacity-100 text-gray-400 hover:text-red-500"
          title="Xóa hội thoại"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-6 flex-1 cursor-pointer" onClick={() => onSelect(session.id)}>
        <h4 className="mb-1 text-base font-bold text-text-main line-clamp-1">{session.title}</h4>
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-text-muted uppercase">
          <Calendar className="h-3 w-3" />
          <span>{new Date(session.updatedAt).toLocaleDateString()}</span>
        </div>
      </div>

      <button
        onClick={() => onSelect(session.id)}
        className={`flex w-full items-center justify-between rounded-xl px-4 py-2 text-xs font-bold transition-all ${
          isActive 
            ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
            : 'bg-gray-50 text-brand-primary hover:bg-brand-primary/10'
        }`}
      >
        <span>{isActive ? 'Continue Session' : 'View Session'}</span>
        <ChevronRight className="h-4 w-4" />
      </button>

      {isActive && (
        <div className="absolute right-4 top-4 h-2 w-2 rounded-full bg-brand-primary animate-pulse" />
      )}
    </motion.div>
  );
}

interface SessionGridProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export function SessionGrid({ sessions, currentSessionId, onSelect, onDelete }: SessionGridProps) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {sessions.map((session, index) => (
        <SessionCard
          key={session.id}
          index={index}
          session={session}
          isActive={session.id === currentSessionId}
          onSelect={onSelect}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
