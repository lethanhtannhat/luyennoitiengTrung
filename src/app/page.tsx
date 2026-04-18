'use client'

import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { MessageSquare, Mic, TrendingUp, Sparkles, ArrowRight, CheckCircle } from 'lucide-react'

const features = [
  {
    icon: MessageSquare,
    title: 'AI Conversation Partner',
    description: 'Practice Mandarin with an intelligent AI that adapts to your level'
  },
  {
    icon: Mic,
    title: 'Pronunciation Practice',
    description: 'Real-time speech recognition to perfect your tones'
  },
  {
    icon: TrendingUp,
    title: 'Progress Tracking',
    description: 'Track your learning journey with detailed analytics'
  },
  {
    icon: Sparkles,
    title: 'Personalized Learning',
    description: 'AI-powered lessons tailored to your goals'
  }
]

const testimonials = [
  { name: 'Minh', text: 'This helped me pass HSK3!' },
  { name: 'Linh', text: 'Best way to practice speaking at home' },
  { name: 'Tuấn', text: 'Love the pronunciation feedback' }
]

export default function LandingPage() {
  const { user, loading, signInWithGoogle } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (user && !loading) {
      router.push('/app')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-white to-blue-50">
        <div className="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-blue-50">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-primary text-white shadow-lg shadow-brand-primary/20">
            <span className="text-xl font-bold">C</span>
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">COURSU <span className="text-brand-primary">AI</span></span>
        </div>
        <button
          onClick={signInWithGoogle}
          className="flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary/90 transition-colors shadow-lg shadow-brand-primary/20"
        >
          Bắt đầu ngay
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      {/* Hero */}
      <main className="max-w-7xl mx-auto px-8 pt-16 pb-24">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-primary/10 text-brand-primary text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            <span>AI-Powered Mandarin Learning</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            Học tiếng Trung<br />
            <span className="text-brand-primary">cùng AI</span>
          </h1>
          
          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
            Luyện giao tiếp như đang nói chuyện với người Trung Quốc thật. 
            AI sửa phát âm, giải thích ngữ pháp, và theo dõi tiến trình của bạn.
          </p>

          <div className="flex items-center justify-center gap-4">
            <button
              onClick={signInWithGoogle}
              className="flex items-center gap-3 rounded-xl bg-brand-primary px-8 py-4 text-lg font-bold text-white hover:bg-brand-primary/90 transition-colors shadow-xl shadow-brand-primary/20"
            >
              <svg className="h-6 w-6" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Đăng nhập với Google
            </button>
          </div>
        </div>

        {/* Features */}
        <div className="mt-32 grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <div
              key={i}
              className="bg-white rounded-3xl p-8 shadow-xl shadow-black/[0.02] ring-1 ring-gray-100"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary mb-5">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>

        {/* Social Proof */}
        <div className="mt-24 text-center">
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-8">Trusted by learners</p>
          <div className="flex items-center justify-center gap-8">
            {testimonials.map((t, i) => (
              <div key={i} className="flex items-center gap-2 text-gray-600">
                <CheckCircle className="h-5 w-5 text-emerald-500" />
                <span className="font-medium">{t.name}</span>
                <span className="text-gray-400">—</span>
                <span>{t.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* How it works */}
        <div className="mt-32 max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Cách nó hoạt động</h2>
          <div className="space-y-6">
            {[
              { n: '01', title: 'Đăng nhập bằng Google', desc: 'Tạo tài khoản miễn phí trong 10 giây' },
              { n: '02', title: 'Chọn chủ đề', desc: 'Từ giao tiếp hàng ngày đến HSK' },
              { n: '03', title: 'Luyện tập với AI', desc: 'Nhận phản hồi tức thì về phát âm' }
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-6 bg-white rounded-2xl p-6 shadow-lg">
                <span className="text-2xl font-bold text-brand-primary">{step.n}</span>
                <div>
                  <h3 className="font-bold text-gray-900">{step.title}</h3>
                  <p className="text-gray-600">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-24 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Sẵn sàng bắt đầu?</h2>
          <button
            onClick={signInWithGoogle}
            className="flex items-center gap-3 rounded-xl bg-brand-primary px-8 py-4 text-lg font-bold text-white hover:bg-brand-primary/90 transition-colors shadow-xl mx-auto"
          >
            Đăng nhập ngay —
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8 text-center text-gray-400 text-sm">
        <p>© 2026 COURSU AI — Học tiếng Trung thông minh</p>
      </footer>
    </div>
  )
}