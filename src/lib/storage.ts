import {
  ChatSession,
  ChatSettings,
  Message,
  HSKLevel,
  PronunciationHistoryEntry,
  Topic,
} from '@/types';

const CHAT_SESSIONS_KEY = 'chinese-chat-sessions';
const CURRENT_SESSION_KEY = 'chinese-chat-current-session';
const SETTINGS_KEY = 'chinese-chat-settings';
const PRONUNCIATION_HISTORY_KEY = 'chinese-chat-pronunciation-history';

export function getChatSessions(): ChatSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(CHAT_SESSIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveChatSessions(sessions: ChatSession[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CHAT_SESSIONS_KEY, JSON.stringify(sessions));
}

export function getCurrentSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CURRENT_SESSION_KEY);
}

export function setCurrentSessionId(id: string | null): void {
  if (typeof window === 'undefined') return;
  if (id) {
    localStorage.setItem(CURRENT_SESSION_KEY, id);
  } else {
    localStorage.removeItem(CURRENT_SESSION_KEY);
  }
}

export function getSettings(): ChatSettings {
  if (typeof window === 'undefined') {
    return { hskLevel: 1, topic: 'daily', showPinyin: true, showTranslation: true };
  }
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data
      ? JSON.parse(data)
      : { hskLevel: 1, topic: 'daily', showPinyin: true, showTranslation: true };
  } catch {
    return { hskLevel: 1, topic: 'daily', showPinyin: true, showTranslation: true };
  }
}

export function saveSettings(settings: ChatSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getPronunciationHistory(): PronunciationHistoryEntry[] {
  if (typeof window === 'undefined') return [];

  try {
    const data = localStorage.getItem(PRONUNCIATION_HISTORY_KEY);
    return data ? (JSON.parse(data) as PronunciationHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function savePronunciationHistory(history: PronunciationHistoryEntry[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PRONUNCIATION_HISTORY_KEY, JSON.stringify(history));
}

export function addPronunciationHistoryEntry(entry: PronunciationHistoryEntry): PronunciationHistoryEntry[] {
  const history = getPronunciationHistory();
  const nextHistory = [entry, ...history].slice(0, 200);
  savePronunciationHistory(nextHistory);
  return nextHistory;
}

export function createNewSession(hskLevel: HSKLevel, topic: Topic): ChatSession {
  return {
    id: `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    title: `Cuộc trò chuyện mới`,
    messages: [],
    hskLevel,
    topic,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function addMessageToSession(sessionId: string, message: Message): ChatSession | null {
  const sessions = getChatSessions();
  const sessionIndex = sessions.findIndex((s) => s.id === sessionId);
  if (sessionIndex === -1) return null;

  sessions[sessionIndex].messages.push(message);
  sessions[sessionIndex].updatedAt = Date.now();

  if (sessions[sessionIndex].messages.length === 1 && message.role === 'user') {
    sessions[sessionIndex].title = message.content.substring(0, 30) + (message.content.length > 30 ? '...' : '');
  }

  saveChatSessions(sessions);
  return sessions[sessionIndex];
}

export function deleteSession(sessionId: string): void {
  const sessions = getChatSessions().filter((s) => s.id !== sessionId);
  saveChatSessions(sessions);
  if (getCurrentSessionId() === sessionId) {
    setCurrentSessionId(null);
  }
}
