import React, { useEffect, useState } from 'react';
import { useNotifications, InAppNotification } from '../shared/NotificationContext';
import { useLanguage } from '../shared/LanguageContext';
import { ViewState } from '../types';
import { 
  X, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  Sparkles, 
  Flame, 
  Award, 
  ShieldAlert, 
  Clock, 
  MessageSquare, 
  Info, 
  Bell
} from 'lucide-react';

interface NotificationToastProps {
  onNavigate?: (view: ViewState) => void;
}

export function NotificationToast({ onNavigate }: NotificationToastProps) {
  const { activeToast, dismissToast, markAsRead } = useNotifications();
  const { lang } = useLanguage();
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!activeToast) {
      setProgress(100);
      return;
    }

    setProgress(100);
    const duration = 5500; // ms
    const interval = 50;
    const step = (interval / duration) * 100;

    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev <= 0) {
          clearInterval(timer);
          return 0;
        }
        return prev - step;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [activeToast]);

  if (!activeToast) return null;

  const handleAction = () => {
    markAsRead(activeToast.id);
    if (activeToast.actionView && onNavigate) {
      onNavigate(activeToast.actionView);
    }
    dismissToast();
  };

  const getStyleProps = (type: string) => {
    switch (type) {
      case 'success':
      case 'auth':
      case 'chore':
        return {
          bgGradient: 'from-emerald-500/15 via-emerald-50/40 to-white',
          border: 'border-emerald-300',
          badgeBg: 'bg-emerald-100 text-emerald-800 font-extrabold',
          accentColor: 'text-emerald-700',
          defaultIcon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
          glow: 'shadow-[0_12px_28px_-5px_rgba(16,185,129,0.35)]',
          barColor: 'bg-emerald-500',
        };
      case 'reward':
      case 'badge':
        return {
          bgGradient: 'from-amber-500/10 via-white to-white',
          border: 'border-amber-200',
          badgeBg: 'bg-amber-100 text-amber-800',
          accentColor: 'text-amber-600',
          defaultIcon: <Sparkles className="w-5 h-5 text-amber-500" />,
          glow: 'shadow-[0_10px_25px_-5px_rgba(245,158,11,0.25)]',
          barColor: 'bg-amber-500',
        };
      case 'streak':
        return {
          bgGradient: 'from-orange-500/10 via-white to-white',
          border: 'border-orange-200',
          badgeBg: 'bg-orange-100 text-orange-700',
          accentColor: 'text-orange-600',
          defaultIcon: <Flame className="w-5 h-5 text-orange-500 animate-pulse" />,
          glow: 'shadow-[0_10px_25px_-5px_rgba(249,115,22,0.25)]',
          barColor: 'bg-orange-500',
        };
      case 'safety':
        return {
          bgGradient: 'from-rose-500/10 via-white to-white',
          border: 'border-rose-200',
          badgeBg: 'bg-rose-100 text-rose-700',
          accentColor: 'text-rose-600',
          defaultIcon: <ShieldAlert className="w-5 h-5 text-rose-500" />,
          glow: 'shadow-[0_10px_25px_-5px_rgba(244,63,94,0.3)]',
          barColor: 'bg-rose-500',
        };
      case 'milestone':
        return {
          bgGradient: 'from-[#633BE8]/10 via-white to-white',
          border: 'border-[#633BE8]/30',
          badgeBg: 'bg-[#ECE8FD] text-[#633BE8]',
          accentColor: 'text-[#633BE8]',
          defaultIcon: <Award className="w-5 h-5 text-[#633BE8]" />,
          glow: 'shadow-[0_10px_25px_-5px_rgba(99,59,232,0.25)]',
          barColor: 'bg-[#633BE8]',
        };
      case 'reminder':
        return {
          bgGradient: 'from-blue-500/10 via-white to-white',
          border: 'border-blue-200',
          badgeBg: 'bg-blue-100 text-blue-700',
          accentColor: 'text-blue-600',
          defaultIcon: <Clock className="w-5 h-5 text-blue-500" />,
          glow: 'shadow-[0_10px_25px_-5px_rgba(59,130,246,0.25)]',
          barColor: 'bg-blue-500',
        };
      case 'message':
        return {
          bgGradient: 'from-violet-500/10 via-white to-white',
          border: 'border-violet-200',
          badgeBg: 'bg-violet-100 text-violet-700',
          accentColor: 'text-violet-600',
          defaultIcon: <MessageSquare className="w-5 h-5 text-violet-500" />,
          glow: 'shadow-[0_10px_25px_-5px_rgba(139,92,246,0.25)]',
          barColor: 'bg-violet-500',
        };
      default:
        return {
          bgGradient: 'from-indigo-500/10 via-white to-white',
          border: 'border-indigo-200',
          badgeBg: 'bg-indigo-100 text-indigo-700',
          accentColor: 'text-[#633BE8]',
          defaultIcon: <Bell className="w-5 h-5 text-[#633BE8]" />,
          glow: 'shadow-[0_10px_25px_-5px_rgba(99,59,232,0.2)]',
          barColor: 'bg-[#633BE8]',
        };
    }
  };

  const style = getStyleProps(activeToast.type);
  const title = lang === 'ar' ? activeToast.titleAr : activeToast.title;
  const message = lang === 'ar' ? activeToast.messageAr : activeToast.message;
  const actionLabel = lang === 'ar' 
    ? (activeToast.actionLabelAr || 'عرض التفاصيل') 
    : (activeToast.actionLabel || 'View Details');

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[9999] w-[92vw] max-w-md animate-toast-enter">
      <div 
        className={`relative bg-gradient-to-br ${style.bgGradient} bg-white/95 backdrop-blur-md rounded-2xl p-4 border ${style.border} ${style.glow} transition-all duration-300 transform hover:scale-[1.01]`}
      >
        {/* Top Dismiss Button */}
        <button
          onClick={dismissToast}
          className="absolute top-3.5 right-3.5 sm:right-3.5 rtl:right-auto rtl:left-3.5 p-1 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100/80 transition-colors"
          title={lang === 'ar' ? 'إغلاق' : 'Dismiss'}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5">
          {/* Visual Icon Avatar */}
          <div className="w-11 h-11 rounded-2xl bg-white shadow-xs border border-gray-100 flex items-center justify-center shrink-0 text-2xl">
            {activeToast.icon || style.defaultIcon}
          </div>

          <div className="flex-1 pr-5 rtl:pr-0 rtl:pl-5">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${style.badgeBg}`}>
                {activeToast.type}
              </span>
              <span className="text-[11px] text-gray-400 font-medium">
                {lang === 'ar' ? 'الآن' : 'Just now'}
              </span>
            </div>

            <h4 className="font-extrabold text-sm text-[#2A2B47] leading-snug">
              {title}
            </h4>

            <p className="text-xs text-gray-600 mt-1 leading-relaxed line-clamp-2">
              {message}
            </p>

            {/* Quick Action Button */}
            {activeToast.actionView && (
              <button
                onClick={handleAction}
                className={`mt-2.5 inline-flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-xl bg-white/90 border border-gray-200 hover:border-[#633BE8] hover:bg-[#633BE8] hover:text-white transition-all shadow-xs group`}
              >
                <span>{actionLabel}</span>
                {lang === 'ar' ? (
                  <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Auto-Dismiss Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100/70 rounded-b-2xl overflow-hidden">
          <div 
            className={`h-full ${style.barColor} transition-all duration-75`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
