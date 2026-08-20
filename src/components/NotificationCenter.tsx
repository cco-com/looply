import React, { useState, useRef, useEffect } from 'react';
import { useNotifications, InAppNotification, NotificationType } from '../shared/NotificationContext';
import { useLanguage } from '../shared/LanguageContext';
import { ViewState } from '../types';
import { 
  Bell, 
  CheckCheck, 
  Trash2, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  X, 
  ExternalLink, 
  Check, 
  ShieldAlert, 
  Award, 
  Flame, 
  Clock, 
  MessageSquare, 
  Sliders, 
  PlayCircle,
  Calendar
} from 'lucide-react';

interface NotificationCenterProps {
  onNavigate?: (view: ViewState) => void;
  role?: 'parent' | 'child' | 'all';
}

export function NotificationCenter({ onNavigate, role = 'parent' }: NotificationCenterProps) {
  const { 
    notifications, 
    unreadCountParent, 
    unreadCountChild, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification, 
    clearAll,
    simulateNotification,
    soundEnabled,
    setSoundEnabled
  } = useNotifications();

  const { lang } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'tasks' | 'safety'>('all');
  const [showSimulateMenu, setShowSimulateMenu] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = role === 'child' ? unreadCountChild : unreadCountParent;

  // Filter notifications based on role & active tab
  const roleFiltered = notifications.filter(n => {
    if (role === 'all') return true;
    return n.targetRole === role || n.targetRole === 'all';
  });

  const filteredNotifications = roleFiltered.filter(n => {
    if (activeFilter === 'unread') return !n.isRead;
    if (activeFilter === 'tasks') return ['chore', 'reward', 'badge', 'streak', 'milestone'].includes(n.type);
    if (activeFilter === 'safety') return ['safety', 'reminder', 'system', 'message'].includes(n.type);
    return true;
  });

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowSimulateMenu(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleNotificationClick = (notif: InAppNotification) => {
    markAsRead(notif.id);
    if (notif.actionView && onNavigate) {
      onNavigate(notif.actionView);
      setIsOpen(false);
    }
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (lang === 'ar') {
        if (diffMins < 1) return 'الآن';
        if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
        if (diffHours < 24) return `منذ ${diffHours} ساعة`;
        return `منذ ${diffDays} يوم`;
      } else {
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        return `${diffDays}d ago`;
      }
    } catch {
      return '';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 rounded-2xl border border-[#ECE8FD] bg-white hover:bg-[#ECE8FD] text-[#633BE8] transition-all duration-200 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#633BE8]/30 group"
        title={lang === 'ar' ? 'مركز الإشعارات' : 'Notification Center'}
        aria-label="Notifications"
      >
        <Bell className={`w-5 h-5 transition-transform duration-300 ${unreadCount > 0 ? 'group-hover:rotate-12' : ''}`} />
        
        {/* Unread Count Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 rtl:-right-auto rtl:-left-1.5 min-w-[20px] h-5 px-1 bg-gradient-to-r from-[#FF6086] to-[#633BE8] text-white text-[11px] font-black rounded-full flex items-center justify-center shadow-md animate-bounce">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Center Dropdown Drawer */}
      {isOpen && (
        <div 
          className="absolute top-14 right-0 rtl:right-auto rtl:left-0 w-[92vw] sm:w-[420px] max-h-[85vh] bg-white/95 backdrop-blur-xl border border-[#ECE8FD] rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden animate-fade-in text-[#2A2B47]"
          style={{ boxShadow: '0 20px 40px -15px rgba(99, 59, 232, 0.2)' }}
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#ECE8FD] bg-gradient-to-r from-[#FAFAFD] to-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#ECE8FD] flex items-center justify-center text-[#633BE8]">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black">
                  {lang === 'ar' ? 'مركز الإشعارات' : 'In-App Notifications'}
                </h3>
                <p className="text-[11px] text-[#73758C] font-semibold">
                  {unreadCount > 0 
                    ? (lang === 'ar' ? `${unreadCount} إشعار جديد` : `${unreadCount} unread updates`)
                    : (lang === 'ar' ? 'جميع الإشعارات مقروءة' : 'You are all caught up')}
                </p>
              </div>
            </div>

            {/* Quick Action Icons in Header */}
            <div className="flex items-center gap-1.5">
              {/* Sound Mute Toggle */}
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-1.5 rounded-xl border transition-colors ${soundEnabled ? 'border-emerald-200 bg-emerald-50 text-emerald-600' : 'border-gray-200 bg-gray-50 text-gray-400'}`}
                title={soundEnabled ? (lang === 'ar' ? 'كتم أصوات التنبيهات' : 'Mute Sounds') : (lang === 'ar' ? 'تشغيل أصوات التنبيهات' : 'Unmute Sounds')}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {/* Close Drawer */}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                title={lang === 'ar' ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Tabs & Bulk Actions */}
          <div className="px-4 py-2.5 bg-[#FAFAFD] border-b border-[#ECE8FD] flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${activeFilter === 'all' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'}`}
              >
                {lang === 'ar' ? 'الكل' : 'All'}
              </button>
              <button
                onClick={() => setActiveFilter('unread')}
                className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${activeFilter === 'unread' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'}`}
              >
                {lang === 'ar' ? 'غير مقروء' : 'Unread'}
                {unreadCount > 0 && <span className="ml-1 rtl:mr-1 rtl:ml-0 text-[10px]">({unreadCount})</span>}
              </button>
              <button
                onClick={() => setActiveFilter('tasks')}
                className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${activeFilter === 'tasks' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'}`}
              >
                {lang === 'ar' ? 'المهام' : 'Tasks'}
              </button>
              <button
                onClick={() => setActiveFilter('safety')}
                className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${activeFilter === 'safety' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'}`}
              >
                {lang === 'ar' ? 'الأمان' : 'Safety'}
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllAsRead(role)}
                  className="text-[11px] font-bold text-[#633BE8] hover:underline flex items-center gap-1 px-1.5 py-0.5 rounded-md hover:bg-[#ECE8FD]"
                  title={lang === 'ar' ? 'تحديد الكل كمقروء' : 'Mark all as read'}
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{lang === 'ar' ? 'قراءة الكل' : 'Mark all'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Notifications Scroll List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#ECE8FD] max-h-[380px] p-2 space-y-1">
            {filteredNotifications.length === 0 ? (
              <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
                <div className="w-14 h-14 rounded-3xl bg-[#ECE8FD] text-[#633BE8] flex items-center justify-center mb-3 text-2xl shadow-inner">
                  🎉
                </div>
                <h4 className="font-extrabold text-sm text-[#2A2B47]">
                  {lang === 'ar' ? 'لا توجد إشعارات في هذا القسم' : 'No notifications here'}
                </h4>
                <p className="text-xs text-[#73758C] mt-1 max-w-[240px]">
                  {lang === 'ar' 
                    ? 'ستظهر هنا تحديثات المهام والمكافآت وتنبيهات الأمان فور حدوثها.' 
                    : 'Task updates, token rewards, and safety alerts will appear right here.'}
                </p>
              </div>
            ) : (
              filteredNotifications.map(notif => {
                const title = lang === 'ar' ? notif.titleAr : notif.title;
                const message = lang === 'ar' ? notif.messageAr : notif.message;
                const actionLabel = lang === 'ar' 
                  ? (notif.actionLabelAr || 'عرض التفاصيل') 
                  : (notif.actionLabel || 'View Details');

                return (
                  <div
                    key={notif.id}
                    className={`group relative p-3 rounded-2xl transition-all flex items-start gap-3 cursor-pointer ${
                      notif.isRead 
                        ? 'bg-transparent hover:bg-[#FAFAFD]' 
                        : 'bg-[#ECE8FD]/40 hover:bg-[#ECE8FD]/70 border border-[#633BE8]/10'
                    }`}
                    onClick={() => handleNotificationClick(notif)}
                  >
                    {/* Emoji / Icon Avatar */}
                    <div className="w-10 h-10 rounded-2xl bg-white border border-gray-100 shadow-2xs flex items-center justify-center text-xl shrink-0">
                      {notif.icon || '🔔'}
                    </div>

                    <div className="flex-1 min-w-0 pr-6 rtl:pr-0 rtl:pl-6">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-white border border-gray-100 text-[#633BE8]">
                            {notif.type}
                          </span>
                          {!notif.isRead && (
                            <span className="w-2 h-2 rounded-full bg-[#633BE8] animate-pulse" />
                          )}
                        </div>
                        <span className="text-[10px] font-medium text-gray-400">
                          {formatRelativeTime(notif.timestamp)}
                        </span>
                      </div>

                      <h4 className={`text-xs font-black leading-tight ${notif.isRead ? 'text-[#2A2B47]' : 'text-[#633BE8]'}`}>
                        {title}
                      </h4>
                      <p className="text-[11px] text-gray-600 mt-1 line-clamp-2 leading-relaxed">
                        {message}
                      </p>

                      {/* Action Button */}
                      {notif.actionView && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#633BE8] group-hover:underline">
                            <span>{actionLabel}</span>
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Single Item Action Buttons on Hover */}
                    <div 
                      className="absolute top-2.5 right-2 rtl:right-auto rtl:left-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 rounded-xl p-0.5 shadow-xs border border-gray-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!notif.isRead && (
                        <button
                          onClick={() => markAsRead(notif.id)}
                          className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-50"
                          title={lang === 'ar' ? 'تحديد كمقروء' : 'Mark as read'}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => deleteNotification(notif.id)}
                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-50"
                        title={lang === 'ar' ? 'حذف الإشعار' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Controls & Test Simulator */}
          <div className="p-3 bg-[#FAFAFD] border-t border-[#ECE8FD] flex flex-col gap-2">
            <div className="flex items-center justify-between">
              {/* Quick Notification Simulator Toggle for Testing */}
              <button
                onClick={() => setShowSimulateMenu(!showSimulateMenu)}
                className="inline-flex items-center gap-1.5 text-xs font-black text-[#633BE8] bg-[#ECE8FD] hover:bg-[#633BE8] hover:text-white px-3 py-1.5 rounded-xl transition-colors shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'تجربة إرسال إشعار' : 'Simulate Alert'}</span>
              </button>

              {filteredNotifications.length > 0 && (
                <button
                  onClick={() => clearAll(role)}
                  className="text-xs font-bold text-gray-500 hover:text-rose-600 flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'مسح الكل' : 'Clear All'}</span>
                </button>
              )}
            </div>

            {/* Test Simulation Palette */}
            {showSimulateMenu && (
              <div className="p-2.5 bg-white rounded-2xl border border-[#ECE8FD] shadow-inner grid grid-cols-2 sm:grid-cols-4 gap-1.5 animate-fade-in">
                <button
                  onClick={() => simulateNotification('chore')}
                  className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold text-[10px] text-center transition-colors"
                >
                  🧹 {lang === 'ar' ? 'إنجاز مهمة' : 'Chore Done'}
                </button>
                <button
                  onClick={() => simulateNotification('reward')}
                  className="p-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-extrabold text-[10px] text-center transition-colors"
                >
                  🎁 {lang === 'ar' ? 'مكافأة جديدة' : 'Reward'}
                </button>
                <button
                  onClick={() => simulateNotification('streak')}
                  className="p-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 font-extrabold text-[10px] text-center transition-colors"
                >
                  🔥 {lang === 'ar' ? 'حماس وستريك' : 'Streak'}
                </button>
                <button
                  onClick={() => simulateNotification('safety')}
                  className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-[10px] text-center transition-colors"
                >
                  🛡️ {lang === 'ar' ? 'تنبيه أمان' : 'Safety Alert'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
