'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bell, Sparkles, BookOpen, Zap, MessageSquare, Plus } from 'lucide-react';
import { useChatStore } from '@/stores/useChatStore';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { usePronunciationStreak } from '@/hooks/usePronunciationStreak';
import { useLessons } from '@/hooks/useLessons';
import { MainSidebar } from '@/components/layout/MainSidebar';
import { FeaturedBanner, StatCard, TopicGrid } from '@/components/ui/DashboardComponents';
import { ProgressChart, UserProfileHeader } from '@/components/ui/RightSidebarComponents';
import { SessionGrid } from '@/components/sidebar/ChatSessions';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { MessageInput } from '@/components/chat/MessageInput';
import { PronunciationPractice } from '@/components/chat/PronunciationPractice';
import { LessonSelector } from '@/components/chat/LessonSelector';
import { textToPinyin } from '@/lib/pinyin';
import { Topic } from '@/types';

export default function Dashboard() {
  const [activeNav, setActiveNav] = useState<'dashboard' | 'chat' | 'practice'>('dashboard');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  // Store state
  const {
    sessions,
    currentSessionId,
    settings,
    isTyping,
    setCurrentSessionId,
    deleteSession,
    sendMessage,
    setSettings,
    setViewMode,
    createNewSession,
    getCurrentSession
  } = useChatStore();

  const { streak } = usePronunciationStreak();
  const { suggestedNextLesson } = useLessons();

  const currentSession = getCurrentSession();
  const messages = currentSession?.messages || [];

  // Audio/Speech hooks
  const { speak, isSpeaking } = useTextToSpeech();
  const {
    isListening,
    transcript,
    isSupported: isSpeechSupported,
    startListening,
    stopListening,
  } = useSpeechRecognition();

  // Practice targets derived from current session (for chat mode)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _practiceTargets = (() => {
    if (!currentSession) return [];
    const seen = new Set<string>();
    const targets: Array<{ id: string; text: string; translation?: string; pinyin?: string }> = [];
    for (let i = currentSession.messages.length - 1; i >= 0; i--) {
      const m = currentSession.messages[i];
      if (m.role === 'assistant' && !seen.has(m.content)) {
        seen.add(m.content);
        targets.push({ id: m.id, text: m.content, translation: m.translation, pinyin: textToPinyin(m.content) });
      }
    }
    return targets;
  })();

  const handleNavigate = (section: 'dashboard' | 'chat' | 'practice') => {
    setActiveNav(section);
    if (section === 'chat') setViewMode('chat');
    if (section === 'practice') setViewMode('practice');
    if (section !== 'practice') setSelectedLessonId(null);
  };

  const handleTopicSelect = (topic: Topic) => {
    setSettings({ topic });
    createNewSession();
    handleNavigate('chat');
  };

  const handleSelectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
  };

  const handleBackToLessons = () => {
    setSelectedLessonId(null);
  };

  return (
    <div className="flex h-screen bg-bg-main">
      {/* 1. Left Sidebar Navigation */}
      <MainSidebar activeSection={activeNav} onNavigate={handleNavigate} />

      {/* 2. Main Content Area */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-20 items-center justify-between bg-white px-10 shadow-sm shadow-black/[0.02]">
          <div className="flex w-full max-w-xl items-center gap-4 rounded-2xl bg-bg-main px-4 py-3 ring-1 ring-gray-100 focus-within:ring-brand-primary">
            <Search className="h-5 w-5 text-text-muted" />
            <input 
              type="text" 
              placeholder="Tìm kiếm nội dung học tập hoặc hội thoại..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-text-muted"
            />
          </div>

          <div className="flex items-center gap-4">
            <button className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white text-text-muted shadow-sm ring-1 ring-gray-100 transition-all hover:text-brand-primary">
              <Bell className="h-5 w-5" />
              <div className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-red-500" />
            </button>
            <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-text-muted shadow-sm ring-1 ring-gray-100 transition-all hover:text-brand-primary">
              <Sparkles className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Content Body */}
        <div className={`flex-1 ${activeNav === 'dashboard' ? 'px-10 py-8 overflow-y-auto scroll-smooth' : 'px-4 py-3 overflow-hidden'}`}>
          <AnimatePresence mode="wait">
            {activeNav === 'dashboard' ? (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-10"
              >
                {/* Banner */}
                <FeaturedBanner 
                  title="Sharpen Your Skills With Professional AI Chinese Coach"
                  subtitle="Xiao Ming brings you the best cultural and linguistic experience."
                  buttonText="Start Chatting"
                  onClick={() => handleNavigate('chat')}
                />

                {/* Stats Row */}
                <div className="flex flex-wrap gap-6">
                  <StatCard
                    icon={BookOpen}
                    label="HSK Level"
                    value={settings.hskLevel}
                    sublabel={`/${6} Completed`}
                    delay={0.1}
                  />
                  <StatCard
                    icon={MessageSquare}
                    label="Active Sessions"
                    value={sessions.length}
                    sublabel="Total Chats"
                    color="bg-emerald-500"
                    delay={0.2}
                  />
                  <StatCard
                    icon={Zap}
                    label="Streak"
                    value={streak}
                    sublabel="Days in a row"
                    color="bg-amber-500"
                    delay={0.3}
                  />
                </div>

                {/* Topic Grid */}
                <div>
                  <div className="mb-6 flex items-center justify-between">
                    <h3 className="text-xl font-bold text-text-main">Chọn chủ đề</h3>
                  </div>
                  <TopicGrid onSelect={handleTopicSelect} />
                </div>

                {/* Sessions Grid */}
                <div>
                  <div className="mb-6 flex items-center justify-between">
                    <h3 className="text-xl font-bold text-text-main">Continue Learning</h3>
                    <button className="text-sm font-bold text-brand-primary hover:underline">See All</button>
                  </div>
                  <SessionGrid 
                    sessions={sessions}
                    currentSessionId={currentSessionId}
                    onSelect={(id) => { setCurrentSessionId(id); handleNavigate('chat'); }}
                    onDelete={deleteSession}
                  />
                </div>
              </motion.div>
            ) : activeNav === 'chat' ? (
              <motion.div
                key="chat"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex h-full flex-col overflow-hidden rounded-[2.5rem] bg-white shadow-xl shadow-black/[0.02] ring-1 ring-gray-100"
              >
                <div className="flex h-16 items-center justify-between border-b border-gray-50 px-8">
                   <h3 className="text-sm font-bold text-text-main uppercase tracking-widest">
                    {currentSession?.title || 'Phòng trò chuyện'}
                   </h3>
                   <div className="flex items-center gap-4">
                     <div className="flex items-center gap-2">
                       <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                       <span className="text-xs font-bold text-emerald-500">Xiao Ming is Online</span>
                     </div>
                     <button
                       onClick={createNewSession}
                       className="flex items-center gap-1.5 rounded-xl bg-brand-primary/10 px-3 py-1.5 text-xs font-bold text-brand-primary transition-all hover:bg-brand-primary hover:text-white"
                     >
                       <Plus className="h-3.5 w-3.5" />
                       New Chat
                     </button>
                   </div>
                </div>
                <div className="flex-1 overflow-hidden relative">
                   <ChatWindow
                      messages={messages}
                      isTyping={isTyping}
                      showPinyin={settings.showPinyin}
                      showTranslation={settings.showTranslation}
                      onSpeak={speak}
                      isSpeaking={isSpeaking}
                      onSuggestedReply={(text) => sendMessage(text, speak)}
                   />
                </div>
                <div className="p-6">
                  <MessageInput 
                    onSend={(content) => sendMessage(content, speak)}
                    isLoading={isTyping}
                    isListening={isListening}
                    transcript={transcript}
                    isSpeechSupported={isSpeechSupported}
                    onStartListening={startListening}
                    onStopListening={stopListening}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="practice"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full rounded-[2.5rem] bg-white p-3 shadow-xl shadow-black/[0.02] ring-1 ring-gray-100"
              >
                {selectedLessonId ? (
                  <div className="h-full flex flex-col">
                    <button
                      onClick={handleBackToLessons}
                      className="mb-2 flex items-center gap-2 text-sm font-bold text-brand-primary hover:underline"
                    >
                      ← Quay lại
                    </button>
                    <PronunciationPractice 
                      lessonId={selectedLessonId}
                      onSpeak={speak}
                    />
                  </div>
                ) : (
                  <LessonSelector 
                    onSelectLesson={handleSelectLesson}
                    suggestedLessonId={suggestedNextLesson?.id}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* 3. Right Sidebar - Profile & Progress */}
      <aside className="hidden w-80 overflow-y-auto border-l border-border-main bg-white px-8 py-10 xl:block">
        <UserProfileHeader />
        <div className="my-10 h-px bg-gray-100" />
        <ProgressChart />
        
        <div className="mt-10 rounded-3xl bg-brand-primary/5 p-6 ring-1 ring-brand-primary/10">
          <h4 className="mb-2 text-sm font-bold text-brand-primary">Study Tip</h4>
          <p className="text-xs leading-relaxed text-text-main opacity-80">
            Luyện tập 15 phút mỗi ngày giúp tăng khả năng ghi nhớ từ vựng lên đến 40%. Hãy thử luyện tập ngay nhé!
          </p>
        </div>
      </aside>

    </div>
  );
}
