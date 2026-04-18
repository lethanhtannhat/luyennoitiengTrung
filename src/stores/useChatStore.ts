import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ChatSession, HSKLevel, Message, Topic, ChatSettings } from '@/types';
import { aiService } from '@/services/ai.service';
import { parseAssistantResponse, parseSuggestedReplies } from '@/lib/ai/responseParser';

interface ChatState {
  // Data
  sessions: ChatSession[];
  currentSessionId: string | null;
  settings: ChatSettings;
  
  // UI State
  isTyping: boolean;
  isSending: boolean;
  viewMode: 'chat' | 'practice';

  // Actions
  setSessions: (sessions: ChatSession[]) => void;
  setCurrentSessionId: (id: string | null) => void;
  setSettings: (settings: Partial<ChatSettings>) => void;
  setViewMode: (mode: 'chat' | 'practice') => void;
  
  // Complex Actions
  createNewSession: () => void;
  deleteSession: (id: string) => void;
  sendMessage: (content: string, speak: (text: string) => void) => Promise<void>;
  
  // Getters
  getCurrentSession: () => ChatSession | null;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      sessions: [],
      currentSessionId: null,
      settings: {
        hskLevel: 1,
        topic: 'daily',
        showPinyin: true,
        showTranslation: true,
      },
      isTyping: false,
      isSending: false,
      viewMode: 'chat',

      setSessions: (sessions) => set({ sessions }),
      setCurrentSessionId: (currentSessionId) => set({ currentSessionId }),
      setSettings: (newSettings) =>
        set((state) => ({ settings: { ...state.settings, ...newSettings } })),
      setViewMode: (viewMode) => set({ viewMode }),

      getCurrentSession: () => {
        const { sessions, currentSessionId } = get();
        return sessions.find((s) => s.id === currentSessionId) || null;
      },

      createNewSession: () => {
        const { settings, sessions } = get();
        const id = `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        
        const initialRaw = aiService.getInitialMessage(settings.topic);
        const parsed = parseAssistantResponse(initialRaw);
        
        const newSession: ChatSession = {
          id,
          title: 'Cuộc trò chuyện mới',
          messages: [{
            id: `msg-${Date.now()}-init`,
            role: 'assistant',
            content: parsed.chineseText || initialRaw,
            translation: parsed.vietnameseTranslation,
            timestamp: Date.now(),
          }],
          hskLevel: settings.hskLevel,
          topic: settings.topic,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        set({ sessions: [...sessions, newSession], currentSessionId: id });
      },

      deleteSession: (id) => {
        set((state) => {
          const nextSessions = state.sessions.filter((s) => s.id !== id);
          let nextId = state.currentSessionId;
          if (state.currentSessionId === id) {
            nextId = nextSessions.length > 0 ? nextSessions[0].id : null;
          }
          return { sessions: nextSessions, currentSessionId: nextId };
        });
      },

      sendMessage: async (content, speak) => {
        const text = content.trim();
        if (!text) return;

        // Prevent race condition - block if already sending
        const { isSending, isTyping } = get();
        if (isSending || isTyping) {
          console.warn('Message already being sent, ignoring duplicate request');
          return;
        }

        set({ isSending: true });

        let session = get().getCurrentSession();
        if (!session) {
          get().createNewSession();
          session = get().getCurrentSession();
        }
        if (!session) {
          set({ isSending: false });
          return;
        }

        const { settings } = get();
        const userMessageId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const userMessage: Message = {
          id: userMessageId,
          role: 'user',
          content: text,
          timestamp: Date.now(),
        };

        // UI Update (Optimistic)
        set((state) => ({
          isTyping: true,
          sessions: state.sessions.map((s) =>
            s.id === session!.id
              ? { ...s, messages: [...s.messages, userMessage], updatedAt: Date.now() }
              : s
          ),
        }));

        try {
          const [aiReply, userTranslation] = await Promise.all([
            aiService.sendMessage(session.messages.concat(userMessage), settings.hskLevel, settings.topic),
            aiService.translateToVietnamese(text)
          ]);

          const parsedReply = parseAssistantResponse(aiReply);
          const chineseReply = parsedReply.chineseText || aiReply;
          
          const assistantMessage: Message = {
            id: `msg-${Date.now()}-reply`,
            role: 'assistant',
            content: chineseReply,
            translation: parsedReply.vietnameseTranslation || (await aiService.translateToVietnamese(chineseReply)),
            timestamp: Date.now(),
            suggestedReplies: parseSuggestedReplies(aiReply),
          };

          // Analysis (Background)
          aiService.analyzeMessage(text, session.messages, settings.hskLevel)
            .then((analysis) => {
              if (analysis) {
                set((state) => ({
                  sessions: state.sessions.map((s) =>
                    s.id === session!.id
                      ? {
                          ...s,
                          messages: s.messages.map((m) =>
                            m.id === userMessageId ? { ...m, analysis } : m
                          ),
                        }
                      : s
                  ),
                }));
              }
            })
            .catch((err) => console.error('Analysis error:', err));

          // Final update with Assistant reply
          set((state) => ({
            isTyping: false,
            sessions: state.sessions.map((s) =>
              s.id === session!.id
                ? {
                    ...s,
                    title: s.messages.length <= 2 ? text.substring(0, 25) : s.title,
                    messages: s.messages.map((m) =>
                      m.id === userMessageId ? { ...m, translation: userTranslation } : m
                    ).concat(assistantMessage),
                    updatedAt: Date.now(),
                  }
                : s
            ),
          }));

          speak(chineseReply);
        } catch (error) {
          console.error('Send message error:', error);
          set({ isTyping: false, isSending: false });
        }
      },
    }),
    {
      name: 'chinese-chat-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Keep only the 10 most recent sessions, and trim heavy fields
        sessions: [...state.sessions]
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .slice(0, 10)
          .map((s) => ({
            ...s,
            // Keep only last 30 messages per session, strip analysis payloads
            messages: s.messages.slice(-30).map((m) => {
              const { analysis, ...rest } = m;
              void analysis;
              return rest;
            }),
          })),
        currentSessionId: state.currentSessionId,
        settings: state.settings,
      }),
    }
  )
);
