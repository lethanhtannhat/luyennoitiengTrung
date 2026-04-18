'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useChatStore } from '@/stores/useChatStore'
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition'
import { useTextToSpeech } from '@/hooks/useTextToSpeech'
import { usePronunciationStreak } from '@/hooks/usePronunciationStreak'
import { useLessons } from '@/hooks/useLessons'
import { MainSidebar } from '@/components/layout/MainSidebar'
import { StatCard } from '@/components/ui/DashboardComponents'
import { ProgressChart, UserProfileHeader } from '@/components/ui/RightSidebarComponents'
import { StreakCalendar } from '@/components/ui/StreakCalendar'
import { useProgressStore } from '@/stores/useProgressStore'
import { usePracticeData } from '@/hooks/usePracticeData'
import { ChatWindow } from '@/components/chat/ChatWindow'
import { MessageInput } from '@/components/chat/MessageInput'
import { PronunciationPractice } from '@/components/chat/PronunciationPractice'
import { PracticeHub } from '@/components/chat/PracticeHub'
import { SessionComplete } from '@/components/chat/SessionComplete'
import { textToPinyin } from '@/lib/pinyin'
import { Topic } from '@/types'
import { Search, Bell, Sparkles, BookOpen, Zap, MessageSquare, Plus } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function Dashboard() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [user, loading, router])

  const [activeNav, setActiveNav] = useState<'dashboard' | 'chat' | 'practice'>('dashboard')
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)
  const [practiceView, setPracticeView] = useState<'hub' | 'session' | 'complete'>('hub')
  const [focusMode, setFocusMode] = useState(false)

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
  } = useChatStore()

  const { streak } = usePronunciationStreak()
  const { practiceTimeMinutes, sentencesCount, accuracy, currentPracticeSession, clearPracticeSession, addPracticeTime } = useProgressStore()
  const { suggestedNextLesson } = useLessons()
  const { updateMastery, getLessonStatus, getSentenceStatus, getVocabStatus, getProgressStats } = usePracticeData()

  const currentSession = getCurrentSession()
  const messages = currentSession?.messages || []

  const { speak, isSpeaking } = useTextToSpeech()
  const [practiceTargets, setPracticeTargets] = useState<{id: string; text: string; pinyin?: string; translation?: string}[] | null>(null)
  const [lastActiveTab, setLastActiveTab] = useState<'lessons' | 'sentences' | 'vocabulary'>('lessons')
  const {
    isListening,
    transcript,
    isSupported: isSpeechSupported,
    startListening,
    stopListening,
  } = useSpeechRecognition()

  const handleNavigate = (section: 'dashboard' | 'chat' | 'practice') => {
    setActiveNav(section)
    if (section === 'chat') setViewMode('chat')
    if (section === 'practice') setViewMode('practice')
    if (section !== 'practice') setSelectedLessonId(null)
  }

  const handleTopicSelect = (topic: Topic) => {
    setSettings({ topic })
    createNewSession()
    handleNavigate('chat')
  }

  const handleSelectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId)
    setPracticeView('session')
  }

  const handleBackToHub = () => {
    setSelectedLessonId(null)
    setPracticeTargets(null)
    setPracticeView('hub')
    setFocusMode(false)
    clearPracticeSession()
  }

  const handleSessionComplete = () => {
    if (currentPracticeSession) {
      const elapsed = Math.round((Date.now() - currentPracticeSession.startedAt) / 60000)
      addPracticeTime(Math.max(1, elapsed))
      if (selectedLessonId && selectedLessonId !== 'sentence' && selectedLessonId !== 'vocab') {
        const scores = currentPracticeSession.scores
        if (scores.length > 0) {
          const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
          updateMastery('lessons', selectedLessonId, avg, scores.length, currentPracticeSession.totalSentences)
        }
      }
    }
    handleBackToHub()
  }

  const handleItemComplete = (targetId: string, score: number) => {
    if (!selectedLessonId) return
    if (selectedLessonId === 'sentence') {
      updateMastery('sentences', targetId, score, 1, 1)
    } else if (selectedLessonId === 'vocab') {
      updateMastery('vocabulary', targetId, score, 1, 1)
    } else if (selectedLessonId && selectedLessonId !== 'sentence' && selectedLessonId !== 'vocab') {
      updateMastery('lessons', targetId, score, 1, 1)
    }
  }

  const handleRestartLesson = () => {
    if (selectedLessonId) {
      clearPracticeSession()
      setPracticeView('session')
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-bg-main">
      {!focusMode && <MainSidebar activeSection={activeNav} onNavigate={handleNavigate} />}

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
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
                <div className="flex flex-wrap gap-6">
                  <StatCard
                    icon={Zap}
                    label="Thời gian luyện tập"
                    value={`${practiceTimeMinutes}m`}
                    sublabel="of 30m goal"
                    color="bg-violet-500"
                    delay={0.05}
                  />
                  <StatCard
                    icon={MessageSquare}
                    label="Câu đã luyện"
                    value={sentencesCount}
                    sublabel="sentences"
                    color="bg-emerald-500"
                    delay={0.1}
                  />
                  <StatCard
                    icon={BookOpen}
                    label="Độ chính xác"
                    value={`${accuracy}%`}
                    sublabel="accuracy"
                    color="bg-amber-500"
                    delay={0.15}
                  />
                </div>

                <StreakCalendar />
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
                {practiceView === 'complete' && currentPracticeSession ? (
                  <SessionComplete
                    lessonTitle={suggestedNextLesson?.title || 'Bài học'}
                    totalSentences={currentPracticeSession.totalSentences}
                    completedSentences={currentPracticeSession.scores.length}
                    averageScore={currentPracticeSession.scores.length > 0
                      ? Math.round(currentPracticeSession.scores.reduce((a, b) => a + b, 0) / currentPracticeSession.scores.length)
                      : 0}
                    practiceTimeMinutes={Math.round((Date.now() - currentPracticeSession.startedAt) / 60000)}
                    onRestart={handleRestartLesson}
                    onNext={() => {
                      clearPracticeSession()
                      setSelectedLessonId(null)
                      setPracticeTargets(null)
                      setPracticeView('hub')
                    }}
                    onBackToHub={handleBackToHub}
                  />
                ) : practiceView === 'session' && selectedLessonId ? (
                  <div className="h-full flex flex-col">
                    <div className="flex items-center justify-between mb-2 px-2">
                      <button
                        onClick={handleBackToHub}
                        className="flex items-center gap-2 text-sm font-bold text-brand-primary hover:underline"
                      >
                        ← Quay lại
                      </button>
                      <button
                        onClick={() => setFocusMode(!focusMode)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                          focusMode
                            ? 'bg-brand-primary text-white'
                            : 'bg-gray-100 text-text-muted hover:bg-gray-200'
                        }`}
                      >
                        {focusMode ? 'Thoát Focus' : 'Focus Mode'}
                      </button>
                    </div>
                    <PronunciationPractice
                      lessonId={practiceTargets ? undefined : selectedLessonId}
                      targets={practiceTargets || undefined}
                      onSpeak={speak}
                      onSessionComplete={handleSessionComplete}
                      onItemComplete={handleItemComplete}
                    />
                  </div>
                ) : (
                  <PracticeHub
                    onSelectLesson={handleSelectLesson}
                    onPracticeSentence={(id, text, pinyin, translation) => {
                      setLastActiveTab('sentences')
                      setSelectedLessonId('sentence')
                      setPracticeTargets([{ id, text, pinyin, translation }])
                      setPracticeView('session')
                    }}
                    onPracticeVocab={(id, hanzi, pinyin, translation) => {
                      setLastActiveTab('vocabulary')
                      setSelectedLessonId('vocab')
                      setPracticeTargets([{ id, text: hanzi, pinyin, translation }])
                      setPracticeView('session')
                    }}
                    getLessonStatus={getLessonStatus}
                    getSentenceStatus={getSentenceStatus}
                    getVocabStatus={getVocabStatus}
                    progressStats={getProgressStats()}
                    initialTab={lastActiveTab}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <aside className={`${focusMode ? 'hidden' : 'hidden xl:block'} w-80 overflow-y-auto border-l border-border-main bg-white px-8 py-10`}>
        <UserProfileHeader />
        <div className="my-10 h-px bg-gray-700" />
        <ProgressChart />
        
        <div className="mt-10 rounded-3xl bg-brand-primary/5 p-6 ring-1 ring-brand-primary/10">
          <h4 className="mb-2 text-sm font-bold text-brand-primary">Study Tip</h4>
          <p className="text-xs leading-relaxed text-gray-300 opacity-80">
            Luyện tập 15 phút mỗi ngày giúp tăng khả năng ghi nhớ từ vựng lên đến 40%. Hãy thử luyện tập ngay nhé!
          </p>
        </div>
      </aside>
    </div>
  )
}