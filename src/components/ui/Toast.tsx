'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info, Lightbulb } from 'lucide-react';
import { useToastStore, Toast } from '@/stores/useToastStore';

const iconMap = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  tip: Lightbulb,
};

const colorMap = {
  success: 'bg-emerald-500',
  error: 'bg-red-500',
  info: 'bg-brand-primary',
  tip: 'bg-amber-500',
};

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const Icon = iconMap[toast.type];
  const bgColor = colorMap[toast.type];

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.9 }}
      className={`flex items-center gap-3 rounded-2xl ${bgColor} px-5 py-4 text-white shadow-xl`}
    >
      <Icon className="h-5 w-5 flex-shrink-0" />
      <p className="flex-1 text-sm font-bold">{toast.message}</p>
      <button
        onClick={onClose}
        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 transition-colors hover:bg-white/30"
      >
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

export const toast = {
  success: (message: string, duration?: number) => 
    useToastStore.getState().addToast({ message, type: 'success', duration }),
  error: (message: string, duration?: number) => 
    useToastStore.getState().addToast({ message, type: 'error', duration }),
  info: (message: string, duration?: number) => 
    useToastStore.getState().addToast({ message, type: 'info', duration }),
  tip: (message: string, duration?: number) => 
    useToastStore.getState().addToast({ message, type: 'tip', duration }),
};