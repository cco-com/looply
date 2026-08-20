import React, { useState } from 'react';
import { ArrowLeft, User, Star, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../shared/LanguageContext';
import { useSharedData } from '../../shared/SharedData';
import { useNotifications } from '../../shared/NotificationContext';
import { speakVoice } from '../../shared/audio';
import { supabase } from '../../lib/supabase';

export default function FamilySelection({ onNavigate }: { onNavigate: (view: string) => void }) {
  const { t, lang, setLang } = useLanguage();
  const { children, setActiveChildId } = useSharedData();
  const { addNotification } = useNotifications();
  const isRTL = lang === 'ar';
  
  const [showChildSelection, setShowChildSelection] = useState(false);
  const [showChildLogin, setShowChildLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleChildLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoading(true);
    
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    try {
      // 1. Get the parent ID from email (case-insensitive)
      const { data: parentData, error: parentError } = await supabase
        .from('parents')
        .select('id')
        .ilike('email', cleanEmail)
        .single();
        
      if (parentError || !parentData) {
        throw new Error(isRTL ? 'لم يتم العثور على حساب ولي أمر بهذا البريد الإلكتروني' : 'No parent account found with this email');
      }

      // 2. Find a child with that parent ID and matching password/PIN
      const { data: childData, error: childError } = await supabase
        .from('children')
        .select('*')
        .eq('parent_id', parentData.id)
        .eq('password', cleanPassword)
        .single();
        
      if (childError || !childData) {
        throw new Error(isRTL ? 'رمز المرور أو كلمة المرور الخاصة بالطفل غير صحيحة' : 'Incorrect child PIN or password');
      }

      setActiveChildId(childData.id);
      sessionStorage.setItem('childName', childData.name);
      speakVoice(lang === 'en' ? `Welcome ${childData.name}! Let's play!` : `أهلاً بك يا ${childData.name}! يلا نلعب!`, lang);
      
      addNotification({
        title: isRTL ? 'أهلاً بك يا بطل! 🌟' : 'Welcome Back Hero! 🌟',
        titleAr: 'أهلاً بك يا بطل! 🌟',
        message: isRTL 
          ? `تم تسجيل دخول ${childData.name} بنجاح. هيا بنا للمغامرة!`
          : `Logged in successfully as ${childData.name}. Let's start the adventure!`,
        messageAr: `تم تسجيل دخول ${childData.name} بنجاح. هيا بنا للمغامرة!`,
        type: 'success',
        targetRole: 'all',
        priority: 'normal',
        icon: childData.avatar || '👦',
        sound: 'magic',
        actionView: 'child-portal',
        actionLabel: 'Enter Portal',
        actionLabelAr: 'دخول البوابة'
      });

      onNavigate('child-portal');
      
    } catch (err: any) {
      setLoginError(err.message);
      addNotification({
        title: isRTL ? 'فشل تسجيل دخول الطفل ⚠️' : 'Child Login Failed ⚠️',
        titleAr: 'فشل تسجيل دخول الطفل ⚠️',
        message: err.message,
        messageAr: err.message,
        type: 'safety',
        targetRole: 'all',
        priority: 'high',
        icon: '👦',
        sound: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen bg-[#F8F1FE] text-[#1D1A23] flex flex-col p-6 relative overflow-x-hidden font-sans ${isRTL ? 'rtl' : 'ltr'}`}>
      {/* Decorative Ambient Background Soft Glows */}
      <div className="absolute top-[-50px] left-[-50px] w-64 h-64 bg-[#E9DDFF] rounded-full blur-2xl opacity-60 pointer-events-none"></div>
      <div className="absolute bottom-[10%] right-[5%] w-80 h-80 bg-[#C9E6FF] rounded-full blur-3xl opacity-60 pointer-events-none"></div>

      {/* Top Header Navigation */}
      <div className="w-full max-w-4xl mx-auto flex justify-between items-center mb-6 relative z-10">
        <button 
          onClick={() => {
            if (showChildLogin) {
              setShowChildLogin(false);
            } else if (showChildSelection) {
              setShowChildSelection(false);
            } else {
              onNavigate('portal-selection');
            }
          }}
          className="p-3 bg-white rounded-full shadow-sm border border-[#E9DDFF] text-[#6B38D4] hover:bg-white transition-all"
        >
          {isRTL ? <ArrowLeft className="w-5 h-5 rotate-180" /> : <ArrowLeft className="w-5 h-5" />}
        </button>
        
        <button 
          onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} 
          className="px-4 py-2 bg-white rounded-2xl shadow-sm border border-[#E9DDFF] font-extrabold text-xs text-[#6B38D4] hover:bg-[#F3EBF8] transition-all"
        >
          {lang === 'en' ? 'العربية' : 'English'}
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto w-full relative z-10 animate-fade-in">
        
        {/* 3D Purple Mascot Header Logo */}
        <div className="mb-4 flex flex-col items-center">
          <div className="w-28 h-28 rounded-full p-2 bg-white shadow-[0_8px_20px_rgba(107,56,212,0.15)] border-2 border-white flex items-center justify-center overflow-hidden mb-2 transform hover:scale-105 transition-transform cursor-pointer">
            <img 
              src="/mascot_waving.png" 
              alt="Waving Purple Mascot Logo" 
              className="w-full h-full object-contain"
              onError={(e) => { (e.target as HTMLElement).setAttribute('src', '/mascot.png'); }}
            />
          </div>
        </div>

        {!showChildSelection && !showChildLogin ? (
          <div key="portal-choices" className="w-full flex flex-col items-center page-transition-enter">
            {/* Title Header */}
            <div className="text-center mb-10 space-y-1">
              <h1 className="text-4xl font-black text-[#1D1A23]">Looply Family</h1>
              <p className="text-base font-semibold text-[#494454]">
                {lang === 'en' ? 'Who is logging in?' : 'من سيسجل الدخول؟'}
              </p>
            </div>

            {/* Portal Selection Cards (Parent Portal vs Child Portal) */}
            <div className="flex flex-wrap justify-center gap-8 w-full max-w-2xl">
              
              {/* Parent Portal Card */}
              <div 
                onClick={() => onNavigate('login')}
                className="group cursor-pointer bg-white rounded-[2rem] p-8 w-64 text-center shadow-[0_8px_24px_rgba(107,56,212,0.08)] border-2 border-transparent hover:border-[#6B38D4] hover:shadow-xl transition-all"
              >
                <div className="w-28 h-28 mx-auto bg-[#EEF2FF] text-[#6366F1] rounded-full flex items-center justify-center mb-6 group-hover:scale-105 transition-transform border-4 border-white shadow-xs">
                  <User className="w-14 h-14" />
                </div>
                <h2 className="text-2xl font-bold text-[#1D1A23] mb-2">
                  {lang === 'en' ? 'Parent Portal' : 'بوابة الآباء'}
                </h2>
                <p className="text-xs font-semibold text-[#494454]">
                  {lang === 'en' ? 'Manage, track, and support' : 'إدارة ومتابعة ودعم'}
                </p>
              </div>

              {/* Child Portal Card */}
              <div 
                onClick={() => {
                  setShowChildLogin(true);
                }}
                className="group cursor-pointer bg-white rounded-[2rem] p-8 w-64 text-center shadow-[0_8px_24px_rgba(168,85,247,0.08)] border-2 border-transparent hover:border-[#A855F7] hover:shadow-xl transition-all"
              >
                <div className="w-28 h-28 mx-auto bg-[#F3E8FF] text-[#A855F7] rounded-full flex items-center justify-center mb-6 group-hover:scale-105 transition-transform shadow-xs border-4 border-white">
                  <Star className="w-14 h-14 fill-current" />
                </div>
                <h2 className="text-2xl font-bold text-[#1D1A23] mb-2">
                  {lang === 'en' ? 'Child Portal' : 'بوابة الأطفال'}
                </h2>
                <p className="text-xs font-semibold text-[#494454]">
                  {lang === 'en' ? 'Play, learn, and earn rewards' : 'العب، تعلم، واربح المكافآت'}
                </p>
              </div>

            </div>
          </div>
        ) : showChildLogin ? (
          <div key="child-login" className="w-full max-w-md bg-white rounded-[28px] p-6 sm:p-8 shadow-[0_12px_32px_rgba(168,85,247,0.12)] border border-[#E9DDFF] text-left space-y-4 page-transition-enter">
            <div className="text-center mb-6 space-y-1">
              <h1 className="text-3xl font-black text-[#1D1A23]">
                {lang === 'en' ? 'Child Login' : 'تسجيل دخول الطفل'}
              </h1>
              <p className="text-sm font-semibold text-[#494454]">
                {lang === 'en' ? 'Enter parent email and child password' : 'أدخل إيميل الأب وكلمة مرور الطفل'}
              </p>
            </div>

            {loginError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2.5 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span className="leading-snug">{loginError}</span>
              </div>
            )}
            
            <form onSubmit={handleChildLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1D1A23] mb-1.5">
                  {lang === 'ar' ? 'البريد الإلكتروني للأب' : "Parent's Email"}
                </label>
                <div className="relative">
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={lang === 'ar' ? 'أدخل البريد الإلكتروني' : 'Enter parent email'}
                    className="w-full h-14 pl-10 pr-4 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#A855F7] focus:bg-white transition-all outline-none"
                  />
                  <Mail className="w-5 h-5 text-[#CBC3D7] absolute left-3.5 top-4" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1D1A23] mb-1.5">
                  {lang === 'ar' ? 'كلمة مرور الطفل' : "Child's Password"}
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={lang === 'ar' ? 'أدخل كلمة المرور' : 'Enter child password'}
                    className="w-full h-14 pl-10 pr-10 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#A855F7] focus:bg-white transition-all outline-none"
                  />
                  <Lock className="w-5 h-5 text-[#CBC3D7] absolute left-3.5 top-4" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-4 text-[#CBC3D7] hover:text-[#A855F7]"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 bg-gradient-to-r from-[#A855F7] to-[#D946EF] text-white rounded-2xl text-base font-bold shadow-[0_8px_20px_rgba(168,85,247,0.24)] hover:shadow-lg hover:scale-101 active:scale-98 transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                <span>{loading ? (lang === 'ar' ? 'جاري التحميل...' : 'Loading...') : (lang === 'ar' ? 'تسجيل الدخول' : 'Log In')}</span>
              </button>
            </form>
          </div>
        ) : (
          <div key="child-profiles" className="w-full flex flex-col items-center page-transition-enter">
            <div className="text-center mb-10 space-y-1">
              <h1 className="text-4xl font-black text-[#1D1A23]">
                {lang === 'en' ? 'Choose Your Profile' : 'اختر ملفك الشخصي'}
              </h1>
              <p className="text-base font-semibold text-[#494454]">
                {lang === 'en' ? 'Who is playing today?' : 'من سيلعب اليوم؟'}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-8 w-full max-w-3xl">
              {children.map(child => (
                <div 
                  key={child.id}
                  onClick={() => {
                    setActiveChildId(child.id);
                    sessionStorage.setItem('childName', child.name);
                    speakVoice(lang === 'en' ? `Welcome back ${child.name}!` : `أهلاً بك يا بطل يا ${child.name}!`, lang);
                    addNotification({
                      title: isRTL ? 'أهلاً بك يا بطل! 🌟' : 'Welcome Back Hero! 🌟',
                      titleAr: 'أهلاً بك يا بطل! 🌟',
                      message: isRTL ? `مرحباً بك يا ${child.name}! هيا نبدأ اللعب والمرح.` : `Welcome ${child.name}! Let's learn and play.`,
                      messageAr: `مرحباً بك يا ${child.name}! هيا نبدأ اللعب والمرح.`,
                      type: 'success',
                      targetRole: 'all',
                      priority: 'normal',
                      icon: child.avatar || '👦',
                      sound: 'magic'
                    });
                    onNavigate('child-portal');
                  }}
                  className="group cursor-pointer bg-white rounded-[2rem] p-6 w-48 text-center shadow-sm border-2 border-transparent hover:border-purple-400 hover:shadow-xl transition-all"
                >
                  <div className="w-24 h-24 mx-auto bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-5xl mb-4 group-hover:scale-105 transition-transform shadow-inner border-4 border-white">
                    {child.avatar || '🧑'}
                  </div>
                  <h2 className="text-xl font-bold text-[#1D1A23]">{child.name}</h2>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="mt-14 text-center">
          <button className="text-[#494454] hover:text-[#1D1A23] underline underline-offset-4 text-xs font-semibold transition-colors">
            {t('privacyPolicy')}
          </button>
        </div>
      </div>
    </div>
  );
}
