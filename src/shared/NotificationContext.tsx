import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ViewState } from '../types';
import { playAudioFeedback } from './audio';

export type NotificationType = 
  | 'chore' 
  | 'reward' 
  | 'badge' 
  | 'milestone' 
  | 'streak' 
  | 'reminder' 
  | 'safety' 
  | 'system' 
  | 'message'
  | 'success'
  | 'auth';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface InAppNotification {
  id: string;
  title: string;
  titleAr: string;
  message: string;
  messageAr: string;
  timestamp: string; // ISO string
  type: NotificationType;
  targetRole: 'parent' | 'child' | 'all';
  childId?: string;
  childName?: string;
  isRead: boolean;
  priority?: NotificationPriority;
  actionView?: ViewState;
  actionLabel?: string;
  actionLabelAr?: string;
  icon?: string;
  sound?: 'magic' | 'win' | 'pop' | 'error' | 'success' | 'none';
}

interface NotificationContextType {
  notifications: InAppNotification[];
  unreadCountParent: number;
  unreadCountChild: number;
  activeToast: InAppNotification | null;
  addNotification: (notification: Omit<InAppNotification, 'id' | 'timestamp' | 'isRead'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: (role?: 'parent' | 'child' | 'all') => void;
  deleteNotification: (id: string) => void;
  clearAll: (role?: 'parent' | 'child' | 'all') => void;
  dismissToast: () => void;
  simulateNotification: (type?: NotificationType) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const INITIAL_NOTIFICATIONS: InAppNotification[] = [
  {
    id: 'seed-1',
    title: 'Streak Milestone Achieved!',
    titleAr: 'إنجاز جديد في الأيام المتتالية! 🔥',
    message: 'Your child reached a 5-day continuous learning streak!',
    messageAr: 'حقق طفلك 5 أيام متتالية من النشاط والتعلم المميز!',
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 mins ago
    type: 'streak',
    targetRole: 'all',
    isRead: false,
    priority: 'high',
    actionView: 'token-boards',
    actionLabel: 'View Streak',
    actionLabelAr: 'عرض التقدم',
    icon: '🔥',
    sound: 'win',
  },
  {
    id: 'seed-2',
    title: 'Chore Completed: Brush Teeth',
    titleAr: 'تم إنجاز المهمة: تفريش الأسنان ⭐',
    message: 'Completed the evening brushing routine and earned 10 XP & 1 Star.',
    messageAr: 'تم إكمال روتين تفريش الأسنان وكسب 10 نقاط خبرة ونجمة جديدة.',
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(), // 45 mins ago
    type: 'chore',
    targetRole: 'parent',
    isRead: false,
    priority: 'normal',
    actionView: 'plan',
    actionLabel: 'View Tasks',
    actionLabelAr: 'عرض المهام',
    icon: '🦷',
    sound: 'success',
  },
  {
    id: 'seed-3',
    title: 'Reward Claimed: Astronaut Avatar',
    titleAr: 'تم طلب مكافأة: صورة رائد الفضاء 👨‍🚀',
    message: 'Redeemed 150 coins from the rewards vault.',
    messageAr: 'تم استبدال 150 عملة من بنك المكافآت للحصول على المظهر الجديد.',
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
    type: 'reward',
    targetRole: 'all',
    isRead: true,
    priority: 'normal',
    actionView: 'marketplace',
    actionLabel: 'Open Market',
    actionLabelAr: 'المتجر',
    icon: '🎁',
    sound: 'magic',
  },
  {
    id: 'seed-4',
    title: 'Safety Check: School Zone Check-in',
    titleAr: 'تنبيه أمان: تم تسجيل الوصول إلى المدرسة 🏫',
    message: 'Location confirmed within the safe school perimeter.',
    messageAr: 'تم تأكيد الموقع الجغرافي داخل النطاق الآمن للمدرسة.',
    timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(), // 4 hours ago
    type: 'safety',
    targetRole: 'parent',
    isRead: true,
    priority: 'high',
    actionView: 'find-my-child',
    actionLabel: 'Track Map',
    actionLabelAr: 'خريطة التتبع',
    icon: '🛡️',
    sound: 'pop',
  }
];

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<InAppNotification[]>(() => {
    try {
      const saved = localStorage.getItem('looply_in_app_notifications');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Could not parse stored notifications, using initial:', e);
    }
    return INITIAL_NOTIFICATIONS;
  });

  const [activeToast, setActiveToast] = useState<InAppNotification | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem('looply_in_app_notifications', JSON.stringify(notifications));
    } catch (e) {
      console.error('Failed to save notifications to localStorage:', e);
    }
  }, [notifications]);

  // Toast Auto-Dismiss after 5.5 seconds
  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 5500);
    return () => clearTimeout(timer);
  }, [activeToast]);

  const unreadCountParent = notifications.filter(
    n => !n.isRead && (n.targetRole === 'parent' || n.targetRole === 'all')
  ).length;

  const unreadCountChild = notifications.filter(
    n => !n.isRead && (n.targetRole === 'child' || n.targetRole === 'all')
  ).length;

  const addNotification = (
    newNotifData: Omit<InAppNotification, 'id' | 'timestamp' | 'isRead'>
  ) => {
    const fullNotification: InAppNotification = {
      ...newNotifData,
      id: 'notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
      timestamp: new Date().toISOString(),
      isRead: false,
    };

    setNotifications(prev => [fullNotification, ...prev]);
    setActiveToast(fullNotification);

    // Play in-app audio feedback if enabled
    if (soundEnabled && fullNotification.sound && fullNotification.sound !== 'none') {
      try {
        playAudioFeedback(fullNotification.sound as any);
      } catch (err) {
        console.warn('Audio feedback failed:', err);
      }
    }
  };

  const markAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAllAsRead = (role?: 'parent' | 'child' | 'all') => {
    setNotifications(prev =>
      prev.map(n => {
        if (!role || role === 'all' || n.targetRole === role || n.targetRole === 'all') {
          return { ...n, isRead: true };
        }
        return n;
      })
    );
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    if (activeToast?.id === id) {
      setActiveToast(null);
    }
  };

  const clearAll = (role?: 'parent' | 'child' | 'all') => {
    if (!role || role === 'all') {
      setNotifications([]);
    } else {
      setNotifications(prev =>
        prev.filter(n => n.targetRole !== role && n.targetRole !== 'all')
      );
    }
    setActiveToast(null);
  };

  const dismissToast = () => {
    setActiveToast(null);
  };

  // Helper to trigger realistic simulated in-app alerts for instant testing
  const simulateNotification = (type: NotificationType = 'chore') => {
    const presets: Record<NotificationType, Omit<InAppNotification, 'id' | 'timestamp' | 'isRead'>> = {
      chore: {
        title: 'Task Completed: Cleaned Room 🧹',
        titleAr: 'مهمة مكتملة: ترتيب الغرفة بنجاح 🧹',
        message: 'Your child earned 3 Stars & 20 XP for tidying up!',
        messageAr: 'حصل طفلك على 3 نجوم و20 نقطة خبرة لترتيب غرفته!',
        type: 'chore',
        targetRole: 'all',
        priority: 'normal',
        actionView: 'token-boards',
        actionLabel: 'View Board',
        actionLabelAr: 'لوحة التعزيز',
        icon: '⭐',
        sound: 'win',
      },
      reward: {
        title: 'New Reward Unlocked! 🎮',
        titleAr: 'تم فتح مكافأة جديدة! 🎮',
        message: '30 Minutes of Video Game time has been approved.',
        messageAr: 'تمت الموافقة على 30 دقيقة من وقت ألعاب الفيديو.',
        type: 'reward',
        targetRole: 'all',
        priority: 'high',
        actionView: 'marketplace',
        actionLabel: 'Claim Reward',
        actionLabelAr: 'استلام المكافأة',
        icon: '🎉',
        sound: 'magic',
      },
      streak: {
        title: 'Unstoppable Streak! 🔥 7 Days',
        titleAr: 'حماس لا يتوقف! 🔥 7 أيام متتالية',
        message: 'A whole week of achievements! Super streak booster activated.',
        messageAr: 'أسبوع كامل من الإنجازات المتتالية! تم تفعيل مضاعف النقاط الخارق.',
        type: 'streak',
        targetRole: 'all',
        priority: 'high',
        actionView: 'report',
        actionLabel: 'See Analytics',
        actionLabelAr: 'عرض التقرير',
        icon: '🔥',
        sound: 'win',
      },
      badge: {
        title: 'New Badge: Master Explorer 🏅',
        titleAr: 'وسام جديد: المستكشف البطل 🏅',
        message: 'Awarded for completing 10 sensory and focus exercises.',
        messageAr: 'تم الحصول على الوسام لإكمال 10 تمارين حسية وتركيز.',
        type: 'badge',
        targetRole: 'all',
        priority: 'normal',
        actionView: 'token-boards',
        actionLabel: 'View Badges',
        actionLabelAr: 'عرض الأوسمة',
        icon: '🏅',
        sound: 'win',
      },
      milestone: {
        title: 'Goal Progress Milestone 🎯',
        titleAr: 'إنجاز مرحلي في الهدف التعليمي 🎯',
        message: '80% completed of "Identify 20 Common Objects" goal!',
        messageAr: 'تم الوصول إلى 80% من هدف "التعرف على 20 مجسم يومي"!',
        type: 'milestone',
        targetRole: 'parent',
        priority: 'high',
        actionView: 'plan',
        actionLabel: 'Open Plan',
        actionLabelAr: 'عرض الخطة',
        icon: '🎯',
        sound: 'success',
      },
      safety: {
        title: 'Safe Arrival Confirmed 🛡️',
        titleAr: 'تأكيد الوصول بأمان 🛡️',
        message: 'Smart tag detected safe arrival at Therapy Center.',
        messageAr: 'سوار التتبع الذكي أكد الوصول لمركز التأهيل بأمان.',
        type: 'safety',
        targetRole: 'parent',
        priority: 'urgent',
        actionView: 'find-my-child',
        actionLabel: 'Live GPS',
        actionLabelAr: 'الموقع المباشر',
        icon: '🛡️',
        sound: 'pop',
      },
      reminder: {
        title: 'Daily Evening Routine ⏰',
        titleAr: 'تذكير: روتين المساء المهدئ ⏰',
        message: 'Time for the 15-minute soothing bedtime sensory story.',
        messageAr: 'حان موعد القصة الحسية والروتين المهدئ قبل النوم (15 دقيقة).',
        type: 'reminder',
        targetRole: 'all',
        priority: 'normal',
        actionView: 'calendar',
        actionLabel: 'View Schedule',
        actionLabelAr: 'الجدول اليومي',
        icon: '⏰',
        sound: 'pop',
      },
      message: {
        title: 'Message from Dr. Sarah 💬',
        titleAr: 'رسالة جديدة من الدكتورة سارة 💬',
        message: 'Added fresh recommendations for this week’s motor tasks.',
        messageAr: 'تمت إضافة توصيات علاجية جديدة لتمارين المهارات الحركية هذا الأسبوع.',
        type: 'message',
        targetRole: 'parent',
        priority: 'normal',
        actionView: 'community-messages',
        actionLabel: 'Read Message',
        actionLabelAr: 'قراءة الرسالة',
        icon: '💬',
        sound: 'pop',
      },
      system: {
        title: 'System Synced & Secured ⚡',
        titleAr: 'تمت المزامنة وحفظ البيانات بنجاح ⚡',
        message: 'All daily progress logs have been safely synchronized.',
        messageAr: 'تمت مزامنة كافة سجلات اليوم وحفظ التقدم بأمان.',
        type: 'system',
        targetRole: 'all',
        priority: 'low',
        actionView: 'dashboard',
        actionLabel: 'Dashboard',
        actionLabelAr: 'الرئيسية',
        icon: '⚡',
        sound: 'none',
      },
      success: {
        title: 'Operation Successful! 🎉',
        titleAr: 'تمت العملية بنجاح! 🎉',
        message: 'Your action has been completed and saved.',
        messageAr: 'تم تنفيذ الإجراء وحفظ التعديلات بنجاح.',
        type: 'success',
        targetRole: 'all',
        priority: 'normal',
        icon: '🎉',
        sound: 'magic',
      },
      auth: {
        title: 'Authentication Verified 🛡️',
        titleAr: 'تم التحقق من الهوية بنجاح 🛡️',
        message: 'Your login session is secure and authenticated.',
        messageAr: 'جلسة تسجيل دخولك مؤمنة ومحققة بنجاح.',
        type: 'auth',
        targetRole: 'all',
        priority: 'high',
        icon: '🔐',
        sound: 'magic',
      },
    };

    const preset = presets[type] || presets.chore;
    addNotification(preset);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCountParent,
        unreadCountChild,
        activeToast,
        addNotification,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAll,
        dismissToast,
        simulateNotification,
        soundEnabled,
        setSoundEnabled,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
