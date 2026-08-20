import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useNotifications } from './NotificationContext';

export interface ParentProfile {
  id: string;
  fullName: string;
  birthDate: string;
  email: string;
  phone: string;
  profilePhoto?: string;
  faceAuthEnabled?: boolean;
  idCardPhoto?: string;
  childAttachments?: { name: string; url: string; type: string; size?: string }[];
  determinationType?: string;
  customDetermination?: string;
  occupation?: string;
  city?: string;
  address?: string;
}

export interface ChildProfile {
  id: string;
  name: string;
  nickname?: string;
  age: string;
  grade: string;
  school: string;
  schoolType?: string;
  avatar: string;
  photo?: string;
  pin?: string;
  level: number;
  xp: number;
  coins: number;
  gems: number;
  streak: number;
  themeColor: string;
  determinationType?: string;
  childAttachments?: { name: string; url: string; type: string; size?: string }[];
}

export interface Goal {
  id: string;
  childId: string;
  title: string;
  titleAr: string;
  description?: string;
  category: string;
  goalType?: 'home' | 'therapeutics';
  difficulty?: string;
  status: 'not_started' | 'in_progress' | 'achieved';
  progress: number;
  target: number;
  reward: number;
  deadline?: string;
  icon: string;
}

export interface SessionRecord {
  id: string;
  childId: string;
  date: string;
  endDate?: string;
  duration: number;
  type: string;
  status: 'completed' | 'scheduled' | 'recording';
  gamesPlayed?: string[];
  goalsCompleted?: number;
  starsEarned?: number;
  videoUrl?: string;
}

export interface RewardItem {
  id: string;
  title: string;
  titleAr: string;
  category: string;
  price: number;
  icon: string;
  owned: boolean;
}

export interface TokenBoard {
  id: string;
  childId: string;
  name: string;
  targetTokens: number;
  currentTokens: number;
  tokenSymbol: string;
  rewardText: string;
  rewardSymbol: string;
  time?: string;
}

export interface CalendarEvent {
  id: string;
  date: string;
  endDate?: string;
  time: string;
  title: string;
  content: string;
  specialistName?: string;
}

export interface ChildLocationPoint {
  id: string;
  childId: string;
  childName: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  speed?: number | null;
  heading?: number | null;
  timestamp: string;
  placeName?: string;
  batteryLevel?: number;
}

interface SharedDataContextType {
  parentProfile: ParentProfile | null;
  setParentProfile: (profile: ParentProfile | null) => void;
  children: ChildProfile[];
  addChild: (child: Omit<ChildProfile, 'id' | 'level' | 'xp' | 'coins' | 'gems' | 'streak' | 'themeColor'>) => Promise<string | null>;
  updateChild: (id: string, updates: Partial<ChildProfile>) => void;
  activeChildId: string | null;
  setActiveChildId: (id: string | null) => void;
  
  goals: Goal[];
  addGoal: (goal: Omit<Goal, 'id'>) => void;
  updateGoalProgress: (goalId: string, progress: number) => void;
  
  sessions: SessionRecord[];
  addSession: (session: Omit<SessionRecord, 'id'>) => void;
  
  rewards: RewardItem[];
  buyReward: (childId: string, rewardId: string) => void;
  
  tokenBoards: TokenBoard[];
  addTokenBoard: (board: Omit<TokenBoard, 'id' | 'currentTokens'>) => void;
  updateTokenBoard: (boardId: string, tokens: number) => void;
  
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  updateCalendarEvent: (id: string, updates: Partial<CalendarEvent>) => void;
  
  childLocations: { [childId: string]: ChildLocationPoint };
  travelHistories: { [childId: string]: ChildLocationPoint[] };
  updateChildLocation: (loc: Omit<ChildLocationPoint, 'id'>) => Promise<void>;
  clearTravelHistory: (childId: string) => void;
  
  appThemeColor: string;
  setAppThemeColor: (color: string) => void;
  fetchParentAndChildren: () => Promise<void>;
}

const SharedDataContext = createContext<SharedDataContextType | undefined>(undefined);

export function SharedDataProvider({ children: reactChildren }: { children: ReactNode }) {
  const [parentProfile, setParentProfile] = useState<ParentProfile | null>(null);
  const [appThemeColor, setAppThemeColor] = useState<string>('bg-slate-50');
  const { addNotification } = useNotifications();
  
  // Real children data - empty by default (no fake data)
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  
  const [goals, setGoals] = useState<Goal[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [tokenBoards, setTokenBoards] = useState<TokenBoard[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  
  const [rewards, setRewards] = useState<RewardItem[]>([
    { id: '1', title: 'Astronaut Avatar', titleAr: 'صورة رائد فضاء', category: 'avatars', price: 150, icon: '👨‍🚀', owned: false },
    { id: '2', title: 'Super Hero Avatar', titleAr: 'صورة بطل خارق', category: 'avatars', price: 120, icon: '🦸‍♂️', owned: false },
    { id: '3', title: 'Smart Cat Avatar', titleAr: 'صورة قطة ذكية', category: 'avatars', price: 80, icon: '🐱', owned: false },
    { id: '4', title: 'Magic Unicorn Avatar', titleAr: 'وحيد القرن السحري', category: 'avatars', price: 100, icon: '🦄', owned: false },
    { id: '5', title: 'Friendly Robot Avatar', titleAr: 'صورة روبوت صديق', category: 'avatars', price: 130, icon: '🤖', owned: false },
    { id: '6', title: 'Dragon Champion Avatar', titleAr: 'صورة التنين البطل', category: 'avatars', price: 200, icon: '🐲', owned: false },
    { id: '7', title: 'Golden Superhero Cape', titleAr: 'عباءة البطل الذهبية', category: 'outfits', price: 180, icon: '🦸‍♀️', owned: false },
    { id: '8', title: 'Royal Crown & Suit', titleAr: 'تاج وبدلة ملكية', category: 'outfits', price: 250, icon: '👑', owned: false },
    { id: '9', title: 'Ninja Training Costume', titleAr: 'زي النينجا الخارق', category: 'outfits', price: 160, icon: '🥷', owned: false },
    { id: '10', title: 'Cosmic Galaxy Theme', titleAr: 'سمة المجرة الكونية', category: 'themes', price: 220, icon: '🌌', owned: false },
    { id: '11', title: 'Rainbow Paradise Theme', titleAr: 'سمة قوس قزح السحرية', category: 'themes', price: 190, icon: '🌈', owned: false },
    { id: '12', title: 'Underwater Ocean Theme', titleAr: 'سمة المحيط الهادئ', category: 'themes', price: 170, icon: '🌊', owned: false },
    { id: '13', title: 'Cool Cyber Sunglasses', titleAr: 'نظارات السايبر الذكية', category: 'accessories', price: 90, icon: '🕶️', owned: false },
    { id: '14', title: 'Sparkle Wizard Wand', titleAr: 'عصا السحر البراقة', category: 'accessories', price: 110, icon: '🪄', owned: false },
    { id: '15', title: 'Golden Victory Medal', titleAr: 'ميدالية الفوز الذهبية', category: 'accessories', price: 140, icon: '🏅', owned: false },
    { id: '16', title: 'Double XP Booster (2X)', titleAr: 'مضاعف النقاط 2X', category: 'powerups', price: 200, icon: '⚡', owned: false },
    { id: '17', title: 'Super Streak Saver', titleAr: 'حامي الأيام المتتالية', category: 'powerups', price: 150, icon: '🔥', owned: false },
  ]);

  // Fetch parent and children from Supabase
  const fetchParentAndChildren = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Fetch parent profile
      const { data: pData } = await supabase
        .from('parents')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (pData) {
        setParentProfile({
          id: pData.id,
          fullName: pData.full_name || '',
          birthDate: pData.birth_date || '',
          email: pData.email || user.email || '',
          phone: pData.phone || '',
          profilePhoto: pData.profile_photo || '',
          faceAuthEnabled: pData.face_auth_enabled || false,
          idCardPhoto: pData.id_card_photo || '',
          determinationType: pData.determination_type || '',
          customDetermination: pData.custom_determination || '',
        });
      }

      // 2. Fetch children belonging to this parent
      const { data: cData, error: cErr } = await supabase
        .from('children')
        .select('*')
        .eq('parent_id', user.id);

      if (cData && !cErr) {
        const loadedChildren: ChildProfile[] = cData.map(c => ({
          id: c.id,
          name: c.name,
          nickname: c.name?.split(' ')[0] || c.name,
          age: c.age || '7',
          grade: c.grade || 'Primary',
          school: c.school || '',
          schoolType: c.school_type || 'General',
          avatar: c.avatar || '👦',
          pin: c.password || '',
          level: c.level || 1,
          xp: c.xp || 0,
          coins: c.coins || 0,
          gems: c.gems || 0,
          streak: c.streak || 0,
          themeColor: c.theme_color || 'purple',
          determinationType: c.determination_type || pData?.determination_type || '',
          childAttachments: c.attachments || c.documents || [],
        }));

        setChildren(loadedChildren);
        if (loadedChildren.length > 0) {
          setActiveChildId(loadedChildren[0].id);
        } else {
          setActiveChildId(null);
        }
      }
    } catch (e) {
      console.error('Error fetching Supabase data:', e);
    }
  };

  useEffect(() => {
    fetchParentAndChildren();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        fetchParentAndChildren();
      } else {
        setParentProfile(null);
        setChildren([]);
        setActiveChildId(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const addChild = async (childData: Omit<ChildProfile, 'id' | 'level' | 'xp' | 'coins' | 'gems' | 'streak' | 'themeColor'>): Promise<string | null> => {
    try {
      let parentId = parentProfile?.id;
      if (!parentId) {
        const { data: { user } } = await supabase.auth.getUser();
        parentId = user?.id;
      }

      if (!parentId) {
        addNotification({
          title: 'Parent Login Required',
          titleAr: 'تنبيه تسجيل الدخول',
          message: 'Please log in as a parent before adding a child.',
          messageAr: 'يرجى تسجيل الدخول كولي أمر أولاً لتتمكن من إضافة طفل.',
          type: 'safety',
          targetRole: 'parent',
          priority: 'high',
          icon: '🔒',
          sound: 'error',
          actionView: 'login',
          actionLabel: 'Log In',
          actionLabelAr: 'تسجيل الدخول'
        });
        return null;
      }

      const newChildDb: any = {
        parent_id: parentId,
        name: childData.name,
        avatar: childData.avatar || '👦',
        password: childData.pin || '1234567890',
        age: childData.age || '7',
        grade: childData.grade || 'Primary',
        school: childData.school || '',
        school_type: childData.schoolType || 'General',
        determination_type: childData.determinationType || '',
        attachments: childData.childAttachments || [],
      };

      let { data, error } = await supabase
        .from('children')
        .insert([newChildDb])
        .select()
        .single();

      // Fallback if extra columns are not yet added to SQL schema
      if (error && (error.message?.includes('column') || error.message?.includes('does not exist'))) {
        console.warn('Retrying with minimal columns due to missing schema columns:', error.message);
        const minimalDb = {
          parent_id: parentId,
          name: childData.name,
          avatar: childData.avatar || '👦',
          password: childData.pin || '1234567890',
        };
        const retry = await supabase.from('children').insert([minimalDb]).select().single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        console.error('Error inserting child to Supabase:', error);
        addNotification({
          title: 'Database Error',
          titleAr: 'خطأ في قاعدة البيانات',
          message: 'Error saving child to database: ' + error.message,
          messageAr: 'حدث خطأ أثناء إضافة الطفل لقاعدة البيانات: ' + error.message,
          type: 'system',
          targetRole: 'parent',
          priority: 'high',
          icon: '⚠️',
          sound: 'error'
        });
        return null;
      }

      const newChild: ChildProfile = {
        ...childData,
        id: data.id,
        name: data.name,
        avatar: data.avatar || '👦',
        pin: data.password || childData.pin,
        level: 1,
        xp: 0,
        coins: 0,
        gems: 0,
        streak: 0,
        themeColor: 'purple',
        childAttachments: childData.childAttachments || []
      };

      setChildren(prev => [...prev, newChild]);
      setActiveChildId(newChild.id);

      addNotification({
        title: `Welcome ${newChild.name}! 🌟`,
        titleAr: `أهلاً بك يا ${newChild.name}! 🌟`,
        message: 'New child profile created successfully with customized settings.',
        messageAr: 'تم إنشاء ملف الطفل وتفعيل خطة التعلم والتعزيز بنجاح.',
        type: 'system',
        targetRole: 'parent',
        priority: 'normal',
        icon: newChild.avatar || '👦',
        sound: 'magic',
        actionView: 'dashboard',
        actionLabel: 'View Child',
        actionLabelAr: 'عرض الطفل'
      });

      return newChild.id;
    } catch (err: any) {
      console.error(err);
      addNotification({
        title: 'Error',
        titleAr: 'حدث خطأ',
        message: err.message || 'An error occurred',
        messageAr: err.message || 'حدث خطأ أثناء تنفيذ العملية',
        type: 'system',
        targetRole: 'parent',
        priority: 'high',
        icon: '⚠️',
        sound: 'error'
      });
      return null;
    }
  };

  const updateChild = async (id: string, updates: Partial<ChildProfile>) => {
    setChildren(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    try {
      const dbUpdates: any = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.avatar !== undefined) dbUpdates.avatar = updates.avatar;
      if (updates.pin !== undefined) dbUpdates.password = updates.pin;
      if (updates.age !== undefined) dbUpdates.age = updates.age;
      if (updates.grade !== undefined) dbUpdates.grade = updates.grade;
      if (updates.school !== undefined) dbUpdates.school = updates.school;
      if (updates.schoolType !== undefined) dbUpdates.school_type = updates.schoolType;
      if (updates.determinationType !== undefined) dbUpdates.determination_type = updates.determinationType;
      if (updates.childAttachments !== undefined) dbUpdates.attachments = updates.childAttachments;
      if (updates.xp !== undefined) dbUpdates.xp = updates.xp;
      if (updates.coins !== undefined) dbUpdates.coins = updates.coins;
      if (updates.gems !== undefined) dbUpdates.gems = updates.gems;
      if (updates.level !== undefined) dbUpdates.level = updates.level;
      if (updates.streak !== undefined) dbUpdates.streak = updates.streak;
      
      if (Object.keys(dbUpdates).length > 0) {
        await supabase.from('children').update(dbUpdates).eq('id', id);
      }
    } catch (e) {
      console.error('Error updating child in DB:', e);
    }
  };

  const addGoal = (goalData: Omit<Goal, 'id'>) => {
    const newGoal: Goal = {
      ...goalData,
      id: Math.random().toString(36).substr(2, 9)
    };
    setGoals(prev => [...prev, newGoal]);

    addNotification({
      title: `New Goal Added: ${newGoal.title} 🎯`,
      titleAr: `تمت إضافة هدف جديد: ${newGoal.titleAr || newGoal.title} 🎯`,
      message: `Goal added under ${newGoal.category}. Target: ${newGoal.target}.`,
      messageAr: `تمت إضافة الهدف بنجاح في قسم ${newGoal.category}. الهدف: ${newGoal.target}.`,
      type: 'chore',
      targetRole: 'all',
      priority: 'normal',
      icon: '🎯',
      sound: 'pop',
      actionView: 'plan',
      actionLabel: 'View Goal',
      actionLabelAr: 'عرض الهدف'
    });
  };

  const updateGoalProgress = (goalId: string, progress: number) => {
    setGoals(prev => prev.map(g => {
      if (g.id === goalId) {
        const newProgress = Math.min(progress, g.target);
        const isNowAchieved = newProgress >= g.target;

        if (isNowAchieved && g.status !== 'achieved') {
          addNotification({
            title: `Goal Mastered: ${g.title}! 🏆`,
            titleAr: `تم إتقان الهدف بالكامل: ${g.titleAr || g.title}! 🏆`,
            message: `Congratulations! Target reached (${newProgress}/${g.target}).`,
            messageAr: `مبارك! تم تحقيق المستهدف كاملاً (${newProgress}/${g.target}) بنجاح باهر!`,
            type: 'milestone',
            targetRole: 'all',
            priority: 'high',
            icon: '🏆',
            sound: 'win',
            actionView: 'report',
            actionLabel: 'View Report',
            actionLabelAr: 'عرض التقرير'
          });
        }

        return {
          ...g,
          progress: newProgress,
          status: isNowAchieved ? 'achieved' : 'in_progress'
        };
      }
      return g;
    }));
  };

  const addSession = (sessionData: Omit<SessionRecord, 'id'>) => {
    const newSession: SessionRecord = {
      ...sessionData,
      id: Math.random().toString(36).substr(2, 9)
    };
    setSessions(prev => [...prev, newSession]);
  };

  const buyReward = (childId: string, rewardId: string) => {
    const reward = rewards.find(r => r.id === rewardId);
    if (!reward || reward.owned) return;

    setChildren(prev => prev.map(c => {
      if (c.id === childId && c.coins >= reward.price) {
        setRewards(rPrev => rPrev.map(r => r.id === rewardId ? { ...r, owned: true } : r));

        addNotification({
          title: `Reward Redeemed: ${reward.title}! 🎁`,
          titleAr: `تم استرداد المكافأة: ${reward.titleAr || reward.title}! 🎁`,
          message: `Redeemed for ${reward.price} Coins. Added to inventory.`,
          messageAr: `تم الشراء بنجاح بـ ${reward.price} عملة وإضافتها للخزينة!`,
          type: 'reward',
          targetRole: 'all',
          priority: 'normal',
          icon: reward.icon || '🎁',
          sound: 'magic',
          actionView: 'marketplace',
          actionLabel: 'Inventory',
          actionLabelAr: 'الخزينة'
        });

        return { ...c, coins: c.coins - reward.price };
      }
      return c;
    }));
  };

  const addTokenBoard = (boardData: Omit<TokenBoard, 'id' | 'currentTokens'>) => {
    const newBoard: TokenBoard = {
      ...boardData,
      id: Math.random().toString(36).substr(2, 9),
      currentTokens: 0
    };
    setTokenBoards(prev => [...prev, newBoard]);

    addNotification({
      title: `Token Board Ready: ${newBoard.name} ⭐`,
      titleAr: `لوحة تعزيز جديدة: ${newBoard.name} ⭐`,
      message: `Target: ${newBoard.targetTokens} ${newBoard.tokenSymbol}. Reward: ${newBoard.rewardText}.`,
      messageAr: `المستهدف: ${newBoard.targetTokens} ${newBoard.tokenSymbol}. المكافأة: ${newBoard.rewardText}.`,
      type: 'chore',
      targetRole: 'all',
      priority: 'normal',
      icon: '⭐',
      sound: 'pop',
      actionView: 'token-boards',
      actionLabel: 'Open Board',
      actionLabelAr: 'فتح اللوحة'
    });
  };

  const updateTokenBoard = (boardId: string, tokens: number) => {
    setTokenBoards(prev => prev.map(b => {
      if (b.id === boardId) {
        const nextTokens = Math.min(tokens, b.targetTokens);
        if (nextTokens > b.currentTokens) {
          if (nextTokens >= b.targetTokens) {
            addNotification({
              title: `Board Complete: ${b.name}! 🎉`,
              titleAr: `اكتملت لوحة التعزيز: ${b.name}! 🎉`,
              message: `Earned reward: ${b.rewardSymbol} ${b.rewardText}!`,
              messageAr: `أحسنت! تم استحقاق المكافأة: ${b.rewardSymbol} ${b.rewardText}!`,
              type: 'reward',
              targetRole: 'all',
              priority: 'high',
              icon: b.rewardSymbol || '🎉',
              sound: 'win',
              actionView: 'token-boards',
              actionLabel: 'Claim Reward',
              actionLabelAr: 'استلام المكافأة'
            });
          } else {
            addNotification({
              title: `Star Added! (${nextTokens}/${b.targetTokens}) ⭐`,
              titleAr: `تمت إضافة نجمة تعزيز! (${nextTokens}/${b.targetTokens}) ⭐`,
              message: `Keep it up on "${b.name}"!`,
              messageAr: `استمر بالتقدم في لوحة "${b.name}"!`,
              type: 'chore',
              targetRole: 'all',
              priority: 'normal',
              icon: b.tokenSymbol || '⭐',
              sound: 'success',
              actionView: 'token-boards',
              actionLabel: 'View Board',
              actionLabelAr: 'عرض اللوحة'
            });
          }
        }
        return { ...b, currentTokens: nextTokens };
      }
      return b;
    }));
  };

  const addCalendarEvent = (event: Omit<CalendarEvent, 'id'>) => {
    setCalendarEvents(prev => [...prev, { ...event, id: Math.random().toString(36).substr(2, 9) }]);
  };

  const updateCalendarEvent = (id: string, updates: Partial<CalendarEvent>) => {
    setCalendarEvents(prev => prev.map(event => 
      event.id === id ? { ...event, ...updates } : event
    ));
  };

  const [childLocations, setChildLocations] = useState<{ [childId: string]: ChildLocationPoint }>(() => {
    try {
      const saved = localStorage.getItem('looply_child_locations');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const [travelHistories, setTravelHistories] = useState<{ [childId: string]: ChildLocationPoint[] }>(() => {
    try {
      const saved = localStorage.getItem('looply_travel_histories');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const updateChildLocation = async (locData: Omit<ChildLocationPoint, 'id'>) => {
    const pointId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString();
    const newPoint: ChildLocationPoint = {
      ...locData,
      id: pointId,
    };

    setChildLocations(prev => {
      const updated = { ...prev, [locData.childId]: newPoint };
      try { localStorage.setItem('looply_child_locations', JSON.stringify(updated)); } catch (e) {}
      return updated;
    });

    setTravelHistories(prev => {
      const currentList = prev[locData.childId] || [];
      // Keep up to last 50 points
      const updatedList = [...currentList, newPoint].slice(-50);
      const updatedMap = { ...prev, [locData.childId]: updatedList };
      try { localStorage.setItem('looply_travel_histories', JSON.stringify(updatedMap)); } catch (e) {}
      return updatedMap;
    });

    // Sync to Supabase
    try {
      await supabase.from('child_locations').insert([{
        id: newPoint.id,
        child_id: newPoint.childId,
        child_name: newPoint.childName,
        latitude: newPoint.latitude,
        longitude: newPoint.longitude,
        accuracy: newPoint.accuracy,
        speed: newPoint.speed || null,
        heading: newPoint.heading || null,
        place_name: newPoint.placeName || null,
        battery_level: newPoint.batteryLevel || null,
        created_at: newPoint.timestamp,
      }]);
    } catch (err) {
      console.warn('Could not sync location to Supabase:', err);
    }
  };

  const clearTravelHistory = (childId: string) => {
    setTravelHistories(prev => {
      const updated = { ...prev, [childId]: [] };
      try { localStorage.setItem('looply_travel_histories', JSON.stringify(updated)); } catch (e) {}
      return updated;
    });
  };

  return (
    <SharedDataContext.Provider value={{
      parentProfile, setParentProfile,
      children, addChild, updateChild, activeChildId, setActiveChildId,
      goals, addGoal, updateGoalProgress,
      sessions, addSession,
      rewards, buyReward,
      tokenBoards, addTokenBoard, updateTokenBoard,
      calendarEvents, addCalendarEvent, updateCalendarEvent,
      childLocations, travelHistories, updateChildLocation, clearTravelHistory,
      appThemeColor, setAppThemeColor,
      fetchParentAndChildren
    }}>
      {reactChildren}
    </SharedDataContext.Provider>
  );
}

export function useSharedData() {
  const context = useContext(SharedDataContext);
  if (!context) {
    throw new Error('useSharedData must be used within a SharedDataProvider');
  }
  return context;
}
