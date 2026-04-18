import React from 'react';
import { motion } from 'framer-motion';
import { Home, MessageSquare, Mic, LucideIcon, LogIn, LogOut, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';

interface NavItemProps {
  icon: LucideIcon;
  label: string;
  isActive?: boolean;
  onClick?: () => void;
  color?: string;
}

const NavItem = ({ icon: Icon, label, isActive, onClick, color }: NavItemProps) => {
  return (
    <motion.button
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`relative flex w-full items-center gap-4 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
        isActive
          ? 'bg-brand-primary/10 text-brand-primary'
          : `text-text-muted hover:bg-gray-100 hover:text-text-main ${color || ''}`
      }`}
    >
      <Icon className={`h-5 w-5 ${isActive ? 'text-brand-primary' : ''}`} />
      <span>{label}</span>
      {isActive && (
        <motion.div
          layoutId="active-indicator"
          className="absolute left-0 h-6 w-1 rounded-r-full bg-brand-primary"
        />
      )}
    </motion.button>
  );
};

interface SideNavProps {
  activeSection: 'dashboard' | 'chat' | 'practice';
  onNavigate: (section: 'dashboard' | 'chat' | 'practice') => void;
}

export function MainSidebar({ activeSection, onNavigate }: SideNavProps) {
  const { user, signOut } = useAuth()

  return (
    <div className="flex h-full w-64 flex-col border-r border-border-main bg-white px-4 py-8">
      <div className="mb-12 flex items-center gap-3 px-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-primary text-white shadow-lg shadow-brand-primary/20">
          <span className="text-xl font-bold">C</span>
        </div>
        <span className="text-xl font-bold tracking-tight text-text-main">COURSU <span className="text-brand-primary">AI</span></span>
      </div>

      <div className="flex-1 space-y-2">
        <p className="mb-4 px-4 text-xs font-bold tracking-widest text-text-muted uppercase">Overview</p>
        <NavItem 
          icon={Home} 
          label="Dashboard" 
          isActive={activeSection === 'dashboard'} 
          onClick={() => onNavigate('dashboard')}
        />
        {/* <NavItem 
          icon={MessageSquare} 
          label="Inbox/Chat" 
          isActive={activeSection === 'chat'} 
          onClick={() => onNavigate('chat')}
        /> */}
        <NavItem 
          icon={Mic} 
          label="Practice" 
          isActive={activeSection === 'practice'} 
          onClick={() => onNavigate('practice')}
        />
      </div>

      <div className="mt-auto border-t border-border-main pt-4">
        {user ? (
          <div className="space-y-2">
            <div className="flex items-center gap-3 px-4 py-2">
              {user.user_metadata?.avatar_url ? (
                <img 
                  src={user.user_metadata.avatar_url as string} 
                  alt="Avatar" 
                  className="h-8 w-8 rounded-full"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary/10">
                  <User className="h-4 w-4 text-brand-primary" />
                </div>
              )}
              <div className="flex-1 overflow-hidden">
                <p className="truncate text-sm font-medium text-text-main">
                  {user.user_metadata?.full_name as string || user.email}
                </p>
              </div>
            </div>
            <button
              onClick={() => signOut()}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-2 text-sm font-medium text-text-muted hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex w-full items-center gap-3 rounded-xl bg-brand-primary px-4 py-2 text-sm font-medium text-white hover:bg-brand-primary/90"
          >
            <LogIn className="h-4 w-4" />
            <span>Đăng nhập</span>
          </Link>
        )}
      </div>
    </div>
  );
}
