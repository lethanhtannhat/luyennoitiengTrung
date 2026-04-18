import { create } from 'zustand'
import { User } from '@supabase/supabase-js'

interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
}

interface UserSettings {
  id: number
  user_id: string
  theme: string
  hsk_level: number
  daily_goal: number
  notifications_enabled: boolean
}

interface UserStore {
  profile: Profile | null
  settings: UserSettings | null
  loading: boolean
  setProfile: (profile: Profile | null) => void
  setSettings: (settings: UserSettings | null) => void
  fetchProfile: () => Promise<void>
  fetchSettings: () => Promise<void>
  updateProfile: (data: Partial<Profile>) => Promise<void>
  updateSettings: (data: Partial<UserSettings>) => Promise<void>
}

export const useUserStore = create<UserStore>((set) => ({
  profile: null,
  settings: null,
  loading: false,

  setProfile: (profile) => set({ profile }),
  setSettings: (settings) => set({ settings }),

  fetchProfile: async () => {
    set({ loading: true })
    try {
      const res = await fetch('/api/user/profile')
      if (res.ok) {
        const data = await res.json()
        set({ profile: data })
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      set({ loading: false })
    }
  },

  fetchSettings: async () => {
    try {
      const res = await fetch('/api/user/settings')
      if (res.ok) {
        const data = await res.json()
        set({ settings: data })
      }
    } catch (error) {
      console.error('Error fetching settings:', error)
    }
  },

  updateProfile: async (data) => {
    const res = await fetch('/api/user/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      const updated = await res.json()
      set({ profile: updated })
    }
  },

  updateSettings: async (data) => {
    const res = await fetch('/api/user/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      const updated = await res.json()
      set({ settings: updated })
    }
  },
}))