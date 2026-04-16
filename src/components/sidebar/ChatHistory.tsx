'use client';

import { ChatSession } from '@/types';
import { Plus, MessageSquare, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface ChatHistoryProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string) => void;
}

export function ChatHistory({
  sessions,
  currentSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
}: ChatHistoryProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-gray-700">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onNewSession}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-xl hover:from-red-600 hover:to-red-700 transition-all font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Cuộc trò chuyện mới</span>
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {sessions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Chưa có cuộc trò chuyện nào</p>
          </div>
        ) : (
          sessions
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .map((session) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={`group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                  currentSessionId === session.id
                    ? 'bg-red-500/20 border border-red-500/30'
                    : 'hover:bg-gray-800'
                }`}
                onClick={() => onSelectSession(session.id)}
              >
                <MessageSquare
                  className={`w-5 h-5 flex-shrink-0 ${
                    currentSessionId === session.id ? 'text-red-400' : 'text-gray-500'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-200 truncate">{session.title}</p>
                  <p className="text-xs text-gray-500">
                    HSK {session.hskLevel} · {session.messages.length} tin nhắn
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 text-gray-500 hover:text-red-400 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </motion.div>
            ))
        )}
      </div>
    </div>
  );
}
