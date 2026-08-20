import React, { useState } from 'react';
import { 
  Mail, Lock, User as UserIcon, ArrowRight, ArrowLeft, Shield, Phone, 
  Calendar as CalendarIcon, Upload, Paperclip, CreditCard, Heart, X, Check, 
  Globe, Eye, EyeOff, ChevronLeft, ChevronRight, AlertCircle, Sparkles, CheckCircle2 
} from 'lucide-react';
import { ViewState } from '../types';
import { useSharedData } from '../shared/SharedData';
import { useLanguage } from '../shared/LanguageContext';
import { useNotifications } from '../shared/NotificationContext';
import { LooplyLogo } from './LooplyLogo';
import { supabase } from '../lib/supabase';
import { playAudioFeedback } from '../shared/audio';

interface AuthProps {
  onLogin: () => void;
  onNavigate: (view: ViewState) => void;
}

export function Login({ onLogin, onNavigate }: AuthProps) {
  const { lang, setLang } = useLanguage();
  const { addNotification } = useNotifications();
  const [loginMode, setLoginMode] = useState<'email' | 'forgot'>('email');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [resetSent, setResetSent] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      setLoading(false);
      const msg = error.message === 'Invalid login credentials'
        ? (lang === 'ar' ? 'بيانات الدخول غير صحيحة، يرجى التأكد من البريد وكلمة المرور' : 'Invalid login credentials. Please check your email and password.')
        : (lang === 'ar' ? `فشل تسجيل الدخول: ${error.message}` : `Login failed: ${error.message}`);
      
      setErrorMessage(msg);

      addNotification({
        title: lang === 'ar' ? 'فشل تسجيل الدخول ⚠️' : 'Login Failed ⚠️',
        titleAr: 'فشل تسجيل الدخول ⚠️',
        message: msg,
        messageAr: msg,
        type: 'safety',
        targetRole: 'parent',
        priority: 'high',
        icon: '🔒',
        sound: 'error',
      });
      return;
    }

    if (data.user) {
      // Check if parent record exists in public.parents
      const { data: parentRecord } = await supabase
        .from('parents')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      if (!parentRecord) {
        // Self-heal: insert parent record if it was missed during initial RLS error
        await supabase.from('parents').insert([{
          id: data.user.id,
          email: email,
          full_name: email.split('@')[0],
        }]);
      }
    }
    
    addNotification({
      title: lang === 'ar' ? 'تم تسجيل الدخول بنجاح! 🚀' : 'Logged In Successfully! 🚀',
      titleAr: 'تم تسجيل الدخول بنجاح! 🚀',
      message: lang === 'ar' 
        ? 'أهلاً بك مجدداً في Looply! نتمنى لك ولطفلك يوماً مليئاً بالإنجازات.' 
        : 'Welcome back to Looply! Have a wonderful day of growth and learning.',
      messageAr: 'أهلاً بك مجدداً في Looply! نتمنى لك ولطفلك يوماً مليئاً بالإنجازات.',
      type: 'success',
      targetRole: 'parent',
      priority: 'normal',
      icon: '✨',
      sound: 'success',
      actionView: 'dashboard',
      actionLabel: 'Dashboard',
      actionLabelAr: 'لوحة التحكم'
    });

    setLoading(false);
    onLogin();
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setResetSent(true);
    setTimeout(() => {
      setResetSent(false);
      setLoginMode('email');
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-[#F8F1FE] text-[#1D1A23] flex flex-col items-center justify-center p-4 relative overflow-x-hidden font-sans">
      {/* Ambient Decorative Background Glows */}
      <div className="absolute top-[-50px] left-[-50px] w-64 h-64 bg-[#E9DDFF] rounded-full blur-2xl opacity-60 pointer-events-none"></div>
      <div className="absolute bottom-[10%] right-[5%] w-80 h-80 bg-[#C9E6FF] rounded-full blur-3xl opacity-60 pointer-events-none"></div>

      {/* Top Bar with Back Arrow and Logo Header */}
      <div className="w-full max-w-md flex justify-between items-center mb-6 relative z-10">
        <button 
          onClick={() => onNavigate('portal-selection')}
          className="p-2.5 rounded-full bg-white/80 border border-[#6B38D4]/15 text-[#6B38D4] hover:bg-white transition-all shadow-xs"
          title={lang === 'ar' ? 'الرجوع' : 'Back'}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Brand Logo Centered */}
        <div className="flex justify-center transform hover:scale-105 transition-transform cursor-pointer" onClick={() => onNavigate('portal-selection')}>
          <LooplyLogo size="sm" />
        </div>

        {/* Language Toggle */}
        <button 
          type="button"
          onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white border border-[#6B38D4]/20 text-[#6B38D4] font-extrabold text-xs shadow-xs hover:bg-[#F3EBF8] transition-all"
        >
          <Globe className="w-4 h-4 text-[#6B38D4]" />
          <span>{lang === 'en' ? 'العربية' : 'English'}</span>
        </button>
      </div>

      {/* Main Form Container */}
      <div className="w-full max-w-md relative z-10 animate-fade-in space-y-6">
        
        {/* ================= EMAIL & PASSWORD LOGIN (Parent Portal) ================= */}
        {loginMode === 'email' && (
          <div className="flex flex-col items-center text-center space-y-6">
            
            {/* Waving Purple Mascot Header */}
            <div className="w-24 h-24 rounded-full p-2 bg-white shadow-[0_8px_20px_rgba(107,56,212,0.15)] border-2 border-white flex items-center justify-center overflow-hidden">
              <img 
                src="/mascot_waving.png" 
                alt="Waving Purple Mascot" 
                className="w-full h-full object-contain"
                onError={(e) => { (e.target as HTMLElement).setAttribute('src', '/mascot.png'); }}
              />
            </div>

            {/* Title Header */}
            <div className="space-y-1">
              <h1 className="text-3xl font-black text-[#1D1A23]">
                {lang === 'ar' ? 'أهلاً بعودتك' : 'Welcome Back'}
              </h1>
              <p className="text-sm font-semibold text-[#494454]">
                {lang === 'ar' ? 'سجل الدخول لمتابعة رحلتك' : 'Log in to continue your journey.'}
              </p>
            </div>

            {/* Form Card */}
            <div className="w-full bg-white rounded-[28px] p-6 sm:p-8 shadow-[0_12px_32px_rgba(107,56,212,0.12)] border border-[#E9DDFF] text-left space-y-4">
              {errorMessage && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2.5 animate-shake">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span className="leading-snug">{errorMessage}</span>
                </div>
              )}
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#1D1A23] mb-1.5">
                    {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <div className="relative">
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={lang === 'ar' ? 'أدخل البريد الإلكتروني' : 'Enter your email'}
                      className="w-full h-14 pl-10 pr-4 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                    />
                    <Mail className="w-5 h-5 text-[#CBC3D7] absolute left-3.5 top-4" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1D1A23] mb-1.5">
                    {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={lang === 'ar' ? 'أدخل كلمة المرور' : 'Enter your password'}
                      className="w-full h-14 pl-10 pr-10 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                    />
                    <Lock className="w-5 h-5 text-[#CBC3D7] absolute left-3.5 top-4" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-4 text-[#CBC3D7] hover:text-[#6B38D4]"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end items-center text-xs font-bold pt-1">
                  <button
                    type="button"
                    onClick={() => setLoginMode('forgot')}
                    className="text-[#00C4CC] hover:underline"
                  >
                    {lang === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot Password?'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 bg-gradient-to-r from-[#6B38D4] to-[#8B5CF6] text-white rounded-2xl text-base font-bold shadow-[0_8px_20px_rgba(107,56,212,0.24)] hover:shadow-lg hover:scale-101 active:scale-98 transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  <span>{loading ? (lang === 'ar' ? 'جاري التحميل...' : 'Loading...') : (lang === 'ar' ? 'تسجيل الدخول' : 'Log In')}</span>
                </button>
              </form>
            </div>

            {/* Register Link */}
            <div className="pt-1">
              <p className="text-sm font-medium text-[#494454]">
                {lang === 'ar' ? 'ليس لديك حساب؟ ' : "Don't have an account? "}
                <button
                  onClick={() => onNavigate('register')}
                  className="font-bold text-[#6B38D4] hover:underline"
                >
                  {lang === 'ar' ? 'إنشاء حساب جديد' : 'Sign up'}
                </button>
              </p>
            </div>

          </div>
        )}

        {/* ================= FORGOT PASSWORD ================= */}
        {loginMode === 'forgot' && (
          <div className="flex flex-col items-center text-center space-y-6">
            
            {/* Angry / Determined Purple Mascot Header */}
            <div className="w-24 h-24 rounded-full p-2 bg-white shadow-[0_8px_20px_rgba(107,56,212,0.15)] border-2 border-white flex items-center justify-center overflow-hidden">
              <img 
                src="/mascot_angry.jpg" 
                alt="Angry Purple Mascot" 
                className="w-full h-full object-contain"
                onError={(e) => { (e.target as HTMLElement).setAttribute('src', '/mascot.png'); }}
              />
            </div>

            <div className="space-y-1">
              <h1 className="text-3xl font-black text-[#1D1A23]">
                {lang === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot Password?'}
              </h1>
              <p className="text-sm font-semibold text-[#494454] max-w-xs mx-auto leading-relaxed">
                {lang === 'ar' 
                  ? 'لا تقلق! أدخل بريدك الإلكتروني أدناه وسنرسل لك رابط إعادة تعيين كلمة المرور.' 
                  : "Don't worry! Enter your email address below and we'll send you a little magic link to reset it."}
              </p>
            </div>

            {/* Form Card */}
            <div className="w-full bg-white rounded-[28px] p-6 shadow-[0_12px_32px_rgba(107,56,212,0.08)] border border-[#E9DDFF] text-left space-y-5">
              {resetSent ? (
                <div className="bg-[#E9DDFF]/60 border border-[#6B38D4]/30 p-4 rounded-2xl text-center space-y-2">
                  <div className="w-10 h-10 bg-[#6B38D4] text-white rounded-full flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-[#1D1A23] text-sm">
                    {lang === 'ar' ? 'تم إرسال رابط إعادة التعيين!' : 'Reset Link Sent!'}
                  </h4>
                  <p className="text-xs text-[#494454] font-semibold">
                    {lang === 'ar' ? 'يرجى التحقق من بريدك الإلكتروني وتتبع التعليمات.' : 'Check your inbox for further instructions.'}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleResetSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1D1A23] mb-1.5">
                      {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                    </label>
                    <div className="relative">
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="hello@example.com"
                        className="w-full h-14 pl-10 pr-4 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                      />
                      <Mail className="w-5 h-5 text-[#CBC3D7] absolute left-3.5 top-4" />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-14 bg-gradient-to-r from-[#6B38D4] to-[#8B5CF6] text-white rounded-2xl text-base font-bold shadow-md hover:shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2"
                  >
                    <span>{lang === 'ar' ? 'إرسال رابط التعيين' : 'Send Reset Link'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </form>
              )}
            </div>

            <button
              onClick={() => setLoginMode('email')}
              className="text-xs font-bold text-[#6B38D4] hover:underline"
            >
              {lang === 'ar' ? '← العودة لتسجيل الدخول' : '← Back to Login'}
            </button>

          </div>
        )}

      </div>
    </div>
  );
}

export function CreateAccount({ onNavigate }: { onNavigate: (view: ViewState) => void }) {
  const { setParentProfile } = useSharedData() as any;
  const { lang, setLang } = useLanguage();
  const { addNotification } = useNotifications();

  // Multi-step state (1: Name/Phone, 2: Email, 3: Password, 4: Diagnosis, 5: Verification)
  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 5;
  const [regError, setRegError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: '',
    birthDate: '',
    email: '',
    confirmEmail: '',
    phone: '',
    password: '',
    confirmPassword: '',
    profilePhoto: '',
    faceAuthEnabled: false,
    idCardPhoto: '',
    determinationType: 'طيف التوحد / Autism Spectrum',
    customDetermination: '',
    childAttachments: [] as { name: string; url: string; type: string; size: string }[]
  });

  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const isRTL = lang === 'ar';

  const determinationOptions = [
    { id: 'autism', icon: '🧩', label: lang === 'ar' ? 'طيف التوحد' : 'Autism Spectrum', desc: lang === 'ar' ? 'دعم التواصل والتفاعل' : 'Communication & routine support' },
    { id: 'adhd', icon: '⚡', label: lang === 'ar' ? 'فرط الحركة وتشتت الانتباه (ADHD)' : 'ADHD (Attention Deficit)', desc: lang === 'ar' ? 'تعزيز التركيز والهدوء' : 'Focus, self-regulation & pacing' },
    { id: 'speech', icon: '🗣️', label: lang === 'ar' ? 'تأخر النطق واضطراب الكلام' : 'Speech & Language Delay', desc: lang === 'ar' ? 'تطوير النطق والمفردات' : 'Vocabulary & expressive speech' },
    { id: 'down', icon: '🌟', label: lang === 'ar' ? 'متلازمة داون' : 'Down Syndrome', desc: lang === 'ar' ? 'المهارات المعرفية والاجتماعية' : 'Cognitive & social development' },
    { id: 'cp', icon: '💪', label: lang === 'ar' ? 'الشلل الدماغي' : 'Cerebral Palsy', desc: lang === 'ar' ? 'التأهيل الحركي والوظيفي' : 'Motor & occupational therapy' },
    { id: 'learning', icon: '📚', label: lang === 'ar' ? 'صعوبات التعلم' : 'Learning Difficulties', desc: lang === 'ar' ? 'القراءة، الكتابة، والحساب' : 'Academic & reading readiness' },
    { id: 'sensory', icon: '🌈', label: lang === 'ar' ? 'اضطراب المعالجة الحسية' : 'Sensory Processing', desc: lang === 'ar' ? 'التنظيم الحسي والتوازن' : 'Sensory integration & balance' },
    { id: 'other', icon: '✨', label: lang === 'ar' ? 'أخرى (تخصيص يدوي)' : 'Other (Custom)', desc: lang === 'ar' ? 'تخصيص رعاية خاصة' : 'Custom individualized care' },
  ];

  const handleIdCardUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIdCardFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData(prev => ({ ...prev, idCardPhoto: event.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDocumentAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            setFormData(prev => ({
              ...prev,
              childAttachments: [
                ...prev.childAttachments,
                {
                  name: file.name,
                  url: event.target!.result as string,
                  type: file.type || 'document',
                  size: `${(file.size / 1024).toFixed(1)} KB`
                }
              ]
            }));
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  // Step Validation Logic
  const validateStep = (step: number): boolean => {
    setRegError(null);
    if (step === 1) {
      if (!formData.fullName.trim()) {
        const msg = lang === 'ar' ? 'يرجى كتابة اسمك الكريم للمتابعة' : 'Please enter your full name';
        setRegError(msg);
        return false;
      }
      if (!formData.phone.trim()) {
        const msg = lang === 'ar' ? 'يرجى كتابة رقم الهاتف للتواصل' : 'Please enter your phone number';
        setRegError(msg);
        return false;
      }
    } else if (step === 2) {
      if (!formData.email.trim() || !formData.email.includes('@')) {
        const msg = lang === 'ar' ? 'يرجى كتابة بريد إلكتروني صالح' : 'Please enter a valid email address';
        setRegError(msg);
        return false;
      }
      if (!formData.confirmEmail.trim()) {
        const msg = lang === 'ar' ? 'يرجى تأكيد البريد الإلكتروني' : 'Please confirm your email address';
        setRegError(msg);
        return false;
      }
      if (formData.email.trim().toLowerCase() !== formData.confirmEmail.trim().toLowerCase()) {
        const msg = lang === 'ar' ? 'البريد الإلكتروني وتأكيد البريد غير متطابقين' : 'Email addresses do not match';
        setRegError(msg);
        return false;
      }
    } else if (step === 3) {
      if (!formData.password || formData.password.length < 6) {
        const msg = lang === 'ar' ? 'يجب ألا تقل كلمة المرور عن 6 خانات أو أحرف' : 'Password must be at least 6 characters';
        setRegError(msg);
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        const msg = lang === 'ar' ? 'كلمة المرور وتأكيد كلمة المرور غير متطابقتين' : 'Passwords do not match';
        setRegError(msg);
        return false;
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      playAudioFeedback('click');
      setCurrentStep(prev => Math.min(totalSteps, prev + 1));
    } else {
      playAudioFeedback('error');
    }
  };

  const handlePrevStep = () => {
    playAudioFeedback('tap');
    setRegError(null);
    setCurrentStep(prev => Math.max(1, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      return;
    }
    
    setLoading(true);
    setRegError(null);

    const finalDetermination = formData.determinationType === 'Other' || formData.determinationType.includes('أخرى')
      ? (formData.customDetermination || 'Custom Special Need') 
      : formData.determinationType;

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });

      if (authError) {
        setLoading(false);
        if (authError.message?.toLowerCase().includes('already registered')) {
          const msg = lang === 'ar' ? 'هذا الحساب مسجل بالفعل! يمكنك تسجيل الدخول مباشرة.' : 'User already registered! Please log in.';
          setRegError(msg);
          addNotification({
            title: lang === 'ar' ? 'حساب مسجل مسبقاً ℹ️' : 'Already Registered ℹ️',
            titleAr: 'حساب مسجل مسبقاً ℹ️',
            message: msg,
            messageAr: msg,
            type: 'system',
            targetRole: 'parent',
            priority: 'normal',
            icon: '👤',
            sound: 'pop',
            actionView: 'login',
            actionLabel: 'Log In',
            actionLabelAr: 'تسجيل الدخول'
          });
          onNavigate('login');
          return;
        }
        const msg = lang === 'ar' ? `حدث خطأ أثناء التسجيل: ${authError.message}` : `Registration error: ${authError.message}`;
        setRegError(msg);
        addNotification({
          title: lang === 'ar' ? 'فشل التسجيل ⚠️' : 'Registration Failed ⚠️',
          titleAr: 'فشل التسجيل ⚠️',
          message: msg,
          messageAr: msg,
          type: 'safety',
          targetRole: 'parent',
          priority: 'high',
          icon: '⚠️',
          sound: 'error',
        });
        return;
      }

      if (authData.user) {
        const { error: dbError } = await supabase.from('parents').insert([{
          id: authData.user.id,
          email: formData.email.trim().toLowerCase(),
          full_name: formData.fullName.trim(),
          birth_date: formData.birthDate || null,
          phone: formData.phone.trim(),
          profile_photo: formData.profilePhoto || null,
          face_auth_enabled: formData.faceAuthEnabled,
          id_card_photo: formData.idCardPhoto || null,
          determination_type: finalDetermination,
        }]);

        if (dbError) {
          console.warn("DB Error while saving parent profile:", dbError);
        }

        setParentProfile({
          id: authData.user.id,
          fullName: formData.fullName.trim(),
          email: formData.email.trim().toLowerCase(),
          profilePhoto: formData.profilePhoto,
        });

        addNotification({
          title: lang === 'ar' ? 'تم إنشاء الحساب بنجاح! 🎉' : 'Account Created Successfully! 🎉',
          titleAr: 'تم إنشاء الحساب بنجاح! 🎉',
          message: lang === 'ar' ? 'أهلاً بك في عائلة Looply! يمكنك الآن تسجيل الدخول وإضافة طفلك.' : 'Welcome to Looply! You can now log in and add your child.',
          messageAr: 'أهلاً بك في عائلة Looply! يمكنك الآن تسجيل الدخول وإضافة طفلك.',
          type: 'success',
          targetRole: 'parent',
          priority: 'high',
          icon: '🎉',
          sound: 'magic',
          actionView: 'login',
          actionLabel: 'Log In',
          actionLabelAr: 'تسجيل الدخول'
        });

        onNavigate('login');
      }
    } catch (err: any) {
      setRegError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const stepsInfo = [
    { num: 1, icon: '👤', title: lang === 'ar' ? 'الاسم' : 'Name', desc: lang === 'ar' ? 'البيانات الشخصية' : 'Personal Info' },
    { num: 2, icon: '✉️', title: lang === 'ar' ? 'البريد' : 'Email', desc: lang === 'ar' ? 'البريد والتأكيد' : 'Email & Verify' },
    { num: 3, icon: '🔒', title: lang === 'ar' ? 'الأمان' : 'Security', desc: lang === 'ar' ? 'كلمة المرور' : 'Password' },
    { num: 4, icon: '❤️', title: lang === 'ar' ? 'نوع الهمم' : 'Needs', desc: lang === 'ar' ? 'تشخيص الطفل' : 'Child Care' },
    { num: 5, icon: '📎', title: lang === 'ar' ? 'التوثيق' : 'Verify', desc: lang === 'ar' ? 'مرفقات اختيارية' : 'Attachments' },
  ];

  return (
    <div className={`min-h-screen bg-[#F8F1FE] text-[#1D1A23] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-x-hidden font-sans ${isRTL ? 'rtl' : 'ltr'}`}>
      {/* Ambient Decorative Glows */}
      <div className="absolute top-[-50px] left-[-50px] w-72 h-72 bg-[#E9DDFF] rounded-full blur-3xl opacity-60 pointer-events-none"></div>
      <div className="absolute bottom-[5%] right-[5%] w-80 h-80 bg-[#C9E6FF] rounded-full blur-3xl opacity-60 pointer-events-none"></div>

      {/* Top Navigation Bar */}
      <div className="w-full max-w-xl flex justify-between items-center mb-4 relative z-10">
        <button 
          onClick={() => onNavigate('login')}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/90 border border-[#6B38D4]/15 text-xs font-bold text-[#6B38D4] hover:bg-white transition-all shadow-xs"
        >
          <ChevronLeft className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
          <span>{lang === 'ar' ? 'العودة لتسجيل الدخول' : 'Back to Log in'}</span>
        </button>

        <button 
          type="button"
          onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-[#6B38D4]/20 text-[#6B38D4] font-extrabold text-xs shadow-xs hover:bg-[#F3EBF8] transition-all"
        >
          <Globe className="w-4 h-4 text-[#6B38D4]" />
          <span>{lang === 'en' ? 'العربية' : 'English'}</span>
        </button>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-xl relative z-10 space-y-5">
        
        {/* Mascot & Header */}
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full p-2 bg-white shadow-[0_8px_20px_rgba(107,56,212,0.15)] border-2 border-white flex items-center justify-center overflow-hidden mb-2 animate-subtle-float">
            <img 
              src="/mascot_waving.png" 
              alt="Purple Mascot" 
              className="w-full h-full object-contain"
              onError={(e) => { (e.target as HTMLElement).setAttribute('src', '/mascot.png'); }}
            />
          </div>
          
          <h1 className="text-2xl sm:text-3xl font-black text-[#1D1A23]">
            {lang === 'ar' ? 'إنشاء حساب ولي أمر جديد' : 'Create Parent Account'}
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#73758C] mt-1">
            {lang === 'ar' ? 'انضم إلى عائلة Looply بخطوات بسيطة وسريعة.' : 'Join the Looply family in quick easy steps.'}
          </p>
        </div>

        {/* Stepper Progress Bar */}
        <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-[#E9DDFF] shadow-xs space-y-3">
          <div className="flex justify-between items-center text-xs font-black text-[#2A2B47]">
            <span className="text-[#6B38D4] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              {lang === 'ar' ? `الخطوة ${currentStep} من ${totalSteps}: ${stepsInfo[currentStep - 1].desc}` : `Step ${currentStep} of ${totalSteps}: ${stepsInfo[currentStep - 1].desc}`}
            </span>
            <span className="text-[#73758C] font-extrabold">{Math.round((currentStep / totalSteps) * 100)}%</span>
          </div>

          {/* Progress Bar Line */}
          <div className="w-full bg-[#F3EBF8] h-2.5 rounded-full overflow-hidden">
            <div 
              className="bg-gradient-to-r from-[#6B38D4] via-[#9C7AF2] to-[#FF6086] h-full rounded-full transition-all duration-500" 
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>

          {/* Step Dots & Icons */}
          <div className="grid grid-cols-5 gap-1 pt-1">
            {stepsInfo.map((s) => {
              const isCompleted = currentStep > s.num;
              const isCurrent = currentStep === s.num;
              return (
                <div 
                  key={s.num}
                  onClick={() => {
                    if (s.num < currentStep) {
                      setCurrentStep(s.num);
                    }
                  }}
                  className={`flex flex-col items-center gap-1 py-1 rounded-xl transition-all cursor-pointer ${
                    isCurrent 
                      ? 'text-[#6B38D4] font-black' 
                      : isCompleted 
                      ? 'text-emerald-600 font-bold opacity-90' 
                      : 'text-[#CBC3D7] font-semibold'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black transition-all ${
                    isCurrent 
                      ? 'bg-[#6B38D4] text-white shadow-xs scale-110' 
                      : isCompleted 
                      ? 'bg-emerald-100 text-emerald-700' 
                      : 'bg-[#F3EBF8] text-[#73758C]'
                  }`}>
                    {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.icon}
                  </div>
                  <span className="text-[10px] hidden sm:inline">{s.title}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Step Form Card */}
        <div className="bg-white rounded-[28px] p-6 sm:p-8 shadow-[0_12px_32px_rgba(107,56,212,0.12)] border border-[#E9DDFF] space-y-6">
          
          {regError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2.5 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span className="leading-snug">{regError}</span>
            </div>
          )}

          {/* ============================================================
              STEP 1: PERSONAL INFORMATION (Full Name, Phone, Birth Date)
              ============================================================ */}
          {currentStep === 1 && (
            <div key="step-1" className="space-y-5 page-transition-enter">
              <div className="space-y-1 border-b border-[#ECE8FD] pb-3">
                <h3 className="text-lg font-black text-[#2A2B47] flex items-center gap-2">
                  👤 {lang === 'ar' ? 'ما هو اسمك الكريم؟' : "What's your name?"}
                </h3>
                <p className="text-xs text-[#73758C] font-semibold">
                  {lang === 'ar' ? 'سنستخدم اسمك لمناداتك وتخصيص حسابك في التطبيق.' : 'We will use your name to personalize your parent dashboard.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2A2B47] mb-1.5">
                  {lang === 'ar' ? 'الاسم بالكامل (Full Name)' : 'Full Name'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    required
                    type="text"
                    value={formData.fullName}
                    onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder={lang === 'ar' ? 'مثال: أحمد محمد علي' : 'e.g. Adam Smith'}
                    className="w-full h-14 pl-4 pr-10 rtl:pr-4 rtl:pl-10 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                  />
                  <UserIcon className="w-5 h-5 text-[#CBC3D7] absolute right-3.5 rtl:right-auto rtl:left-3.5 top-4" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2A2B47] mb-1.5">
                  {lang === 'ar' ? 'رقم الهاتف (Phone Number)' : 'Phone Number'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    required
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder={lang === 'ar' ? 'مثال: +966 50 000 0000 أو +20 10 0000 0000' : '+1 (555) 000-0000'}
                    className="w-full h-14 pl-4 pr-10 rtl:pr-4 rtl:pl-10 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                  />
                  <Phone className="w-5 h-5 text-[#CBC3D7] absolute right-3.5 rtl:right-auto rtl:left-3.5 top-4" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2A2B47] mb-1.5">
                  {lang === 'ar' ? 'تاريخ الميلاد (Birth Date)' : 'Birth Date'} <span className="text-[10px] text-[#73758C] font-normal">({lang === 'ar' ? 'اختياري' : 'Optional'})</span>
                </label>
                <input
                  type="date"
                  value={formData.birthDate}
                  onChange={e => setFormData({ ...formData, birthDate: e.target.value })}
                  className="w-full h-14 px-4 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="w-full h-14 bg-[#6B38D4] hover:bg-[#582cb5] text-white rounded-2xl text-base font-black shadow-[0_8px_20px_rgba(107,56,212,0.25)] hover:shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2"
                >
                  <span>{lang === 'ar' ? 'التالي: البريد الإلكتروني' : 'Next: Email Address'}</span>
                  {isRTL ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                </button>
              </div>
            </div>
          )}

          {/* ============================================================
              STEP 2: EMAIL & VERIFICATION (Email Address & Confirm Email)
              ============================================================ */}
          {currentStep === 2 && (
            <div key="step-2" className="space-y-5 page-transition-enter">
              <div className="space-y-1 border-b border-[#ECE8FD] pb-3">
                <h3 className="text-lg font-black text-[#2A2B47] flex items-center gap-2">
                  ✉️ {lang === 'ar' ? 'ما هو بريدك الإلكتروني؟' : "What's your email address?"}
                </h3>
                <p className="text-xs text-[#73758C] font-semibold">
                  {lang === 'ar' ? 'يُستخدم هذا البريد لتسجيل دخولك ودخول أطفالك واستلام التحديثات.' : 'Used for parent & child login, as well as account notifications.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2A2B47] mb-1.5">
                  {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    required
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full h-14 pl-4 pr-10 rtl:pr-4 rtl:pl-10 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                  />
                  <Mail className="w-5 h-5 text-[#CBC3D7] absolute right-3.5 rtl:right-auto rtl:left-3.5 top-4" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2A2B47] mb-1.5">
                  {lang === 'ar' ? 'تأكيد البريد الإلكتروني' : 'Confirm Email Address'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    required
                    type="email"
                    value={formData.confirmEmail}
                    onChange={e => setFormData({ ...formData, confirmEmail: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full h-14 pl-4 pr-10 rtl:pr-4 rtl:pl-10 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                  />
                  <Mail className="w-5 h-5 text-[#CBC3D7] absolute right-3.5 rtl:right-auto rtl:left-3.5 top-4" />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-6 h-14 bg-[#FAFAFD] hover:bg-[#ECE8FD] text-[#73758C] border border-[#ECE8FD] rounded-2xl font-bold text-sm transition-all"
                >
                  {lang === 'ar' ? 'السابق' : 'Back'}
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="flex-1 h-14 bg-[#6B38D4] hover:bg-[#582cb5] text-white rounded-2xl text-base font-black shadow-[0_8px_20px_rgba(107,56,212,0.25)] hover:shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2"
                >
                  <span>{lang === 'ar' ? 'التالي: كلمة المرور' : 'Next: Password'}</span>
                  {isRTL ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                </button>
              </div>
            </div>
          )}

          {/* ============================================================
              STEP 3: PASSWORD & SECURITY (Password & Confirm Password)
              ============================================================ */}
          {currentStep === 3 && (
            <div key="step-3" className="space-y-5 page-transition-enter">
              <div className="space-y-1 border-b border-[#ECE8FD] pb-3">
                <h3 className="text-lg font-black text-[#2A2B47] flex items-center gap-2">
                  🔒 {lang === 'ar' ? 'اختر كلمة مرور قوية لحسابك' : 'Choose a secure password'}
                </h3>
                <p className="text-xs text-[#73758C] font-semibold">
                  {lang === 'ar' ? 'يجب أن تتكون من 6 خانات أو أكثر لحماية بيانات طفلك.' : 'Must be at least 6 characters to keep your child’s data safe.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2A2B47] mb-1.5">
                  {lang === 'ar' ? 'كلمة المرور' : 'Password'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full h-14 pl-4 pr-12 rtl:pr-4 rtl:pl-12 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 rtl:right-auto rtl:left-3.5 top-4 text-[#CBC3D7] hover:text-[#6B38D4]"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2A2B47] mb-1.5">
                  {lang === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm Password'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    required
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    className="w-full h-14 pl-4 pr-12 rtl:pr-4 rtl:pl-12 rounded-2xl bg-[#F3EBF8] text-[#1D1A23] text-sm font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white transition-all outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 rtl:right-auto rtl:left-3.5 top-4 text-[#CBC3D7] hover:text-[#6B38D4]"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-6 h-14 bg-[#FAFAFD] hover:bg-[#ECE8FD] text-[#73758C] border border-[#ECE8FD] rounded-2xl font-bold text-sm transition-all"
                >
                  {lang === 'ar' ? 'السابق' : 'Back'}
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="flex-1 h-14 bg-[#6B38D4] hover:bg-[#582cb5] text-white rounded-2xl text-base font-black shadow-[0_8px_20px_rgba(107,56,212,0.25)] hover:shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2"
                >
                  <span>{lang === 'ar' ? 'التالي: تشخيص الطفل' : 'Next: Child Care'}</span>
                  {isRTL ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                </button>
              </div>
            </div>
          )}

          {/* ============================================================
              STEP 4: CHILD DETERMINATION / DIAGNOSIS SELECTION
              ============================================================ */}
          {currentStep === 4 && (
            <div key="step-4" className="space-y-5 page-transition-enter">
              <div className="space-y-1 border-b border-[#ECE8FD] pb-3">
                <h3 className="text-lg font-black text-[#2A2B47] flex items-center gap-2">
                  ❤️ {lang === 'ar' ? 'ما هو نوع الهمم أو التشخيص للطفل؟' : "Child's Special Needs / Diagnosis"}
                </h3>
                <p className="text-xs text-[#73758C] font-semibold">
                  {lang === 'ar' ? 'يساعدنا ذلك على ضبط الألعاب والمهام والمساعد الذكي بما يلائم حالة طفلك.' : 'Helps customize sensory games, token boards & smart AI assistance for your child.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                {determinationOptions.map((opt) => {
                  const isSelected = formData.determinationType === opt.label;
                  return (
                    <div
                      key={opt.id}
                      onClick={() => {
                        setFormData({ ...formData, determinationType: opt.label });
                        playAudioFeedback('tap');
                      }}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 hover-card ${
                        isSelected 
                          ? 'border-[#6B38D4] bg-[#ECE8FD]/60 shadow-xs' 
                          : 'border-[#ECE8FD] bg-[#FAFAFD] hover:border-[#9C7AF2]'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-lg shadow-xs shrink-0 border border-[#ECE8FD]">
                        {opt.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-black text-[#2A2B47] truncate">{opt.label}</h4>
                        <p className="text-[10px] text-[#73758C] font-medium leading-tight mt-0.5">{opt.desc}</p>
                      </div>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-[#6B38D4] shrink-0 mt-0.5" />}
                    </div>
                  );
                })}
              </div>

              {formData.determinationType.includes('أخرى') || formData.determinationType.includes('Other') ? (
                <div>
                  <label className="block text-xs font-bold text-[#2A2B47] mb-1">
                    {lang === 'ar' ? 'يرجى كتابة التشخيص بالتفصيل:' : 'Please specify diagnosis:'}
                  </label>
                  <input
                    type="text"
                    value={formData.customDetermination}
                    onChange={e => setFormData({ ...formData, customDetermination: e.target.value })}
                    placeholder={lang === 'ar' ? 'اكتب نوع الهمم أو متطلبات الرعاية...' : 'Enter custom special need category...'}
                    className="w-full h-12 px-4 rounded-xl bg-[#F3EBF8] text-xs font-semibold border border-transparent focus:border-[#6B38D4] focus:bg-white outline-none"
                  />
                </div>
              ) : null}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-6 h-14 bg-[#FAFAFD] hover:bg-[#ECE8FD] text-[#73758C] border border-[#ECE8FD] rounded-2xl font-bold text-sm transition-all"
                >
                  {lang === 'ar' ? 'السابق' : 'Back'}
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="flex-1 h-14 bg-[#6B38D4] hover:bg-[#582cb5] text-white rounded-2xl text-base font-black shadow-[0_8px_20px_rgba(107,56,212,0.25)] hover:shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2"
                >
                  <span>{lang === 'ar' ? 'التالي: التوثيق والمرفقات' : 'Next: Verification'}</span>
                  {isRTL ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                </button>
              </div>
            </div>
          )}

          {/* ============================================================
              STEP 5: IDENTITY & ATTACHMENTS (Optional Verification)
              ============================================================ */}
          {currentStep === 5 && (
            <div key="step-5" className="space-y-5 page-transition-enter">
              <div className="space-y-1 border-b border-[#ECE8FD] pb-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-black text-[#2A2B47] flex items-center gap-2">
                    📎 {lang === 'ar' ? 'توثيق الحساب والمرفقات' : 'Verification & Reports'}
                  </h3>
                  <span className="text-[10px] bg-purple-100 text-[#6B38D4] font-black px-2.5 py-0.5 rounded-full">
                    {lang === 'ar' ? 'اختياري' : 'Optional'}
                  </span>
                </div>
                <p className="text-xs text-[#73758C] font-semibold">
                  {lang === 'ar' ? 'يمكنك إرفاق المستندات الآن أو تخطيها وإضافتها لاحقاً من لوحة التحكم.' : 'You can attach documents now or skip and upload later in your dashboard.'}
                </p>
              </div>

              {/* National ID Upload */}
              <div className="p-4 rounded-2xl border space-y-3 bg-[#FAFAFD] border-[#ECE8FD]">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#6B38D4]" />
                  <label className="block text-xs font-black text-[#2A2B47]">
                    {lang === 'ar' ? 'صورة البطاقة الشخصية لولي الأمر' : 'National ID Card Photo'}
                  </label>
                </div>
                
                <div className="flex items-center gap-3">
                  <label className="flex-1 border-2 border-dashed border-[#6B38D4]/30 rounded-2xl p-3.5 bg-white text-center cursor-pointer hover:bg-[#F3EBF8] transition-colors flex flex-col items-center justify-center gap-1">
                    <Upload className="w-5 h-5 text-[#6B38D4]" />
                    <span className="text-xs font-bold text-[#6B38D4]">
                      {formData.idCardPhoto ? (lang === 'ar' ? 'تغيير صورة البطاقة' : 'Change ID Photo') : (lang === 'ar' ? 'رفع صورة البطاقة' : 'Upload ID Photo')}
                    </span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleIdCardUpload} />
                  </label>

                  {formData.idCardPhoto && (
                    <div className="relative w-14 h-14 rounded-2xl border-2 border-[#6B38D4] overflow-hidden shrink-0 shadow-xs">
                      <img src={formData.idCardPhoto} alt="ID Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

              {/* Face Recognition Security */}
              <div className="p-4 rounded-2xl border bg-[#FAFAFD] border-[#ECE8FD] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-[#6B38D4]" />
                  <div>
                    <label className="block text-xs font-black text-[#2A2B47]">
                      {lang === 'ar' ? 'تفعيل بصمة الوجه (Face Recognition)' : 'Face Recognition Security'}
                    </label>
                    <p className="text-[10px] text-[#73758C] font-semibold">{lang === 'ar' ? 'تسجيل دخول سريع وآمن عبر الكاميرا' : 'Quick secure face authentication'}</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={formData.faceAuthEnabled} 
                    onChange={(e) => setFormData(prev => ({ ...prev, faceAuthEnabled: e.target.checked }))} 
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-[#CBC3D7] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] rtl:after:left-auto rtl:after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#6B38D4]"></div>
                </label>
              </div>

              {/* Child Attachments & Medical Reports */}
              <div className="p-4 rounded-2xl border space-y-2.5 bg-[#FAFAFD] border-[#ECE8FD]">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-[#6B38D4]" />
                  <label className="block text-xs font-black text-[#2A2B47]">
                    {lang === 'ar' ? 'المستندات والتقارير الطبية للطفل' : 'Child Medical Reports & Prescriptions'}
                  </label>
                </div>
                <label className="flex border-2 border-dashed border-[#6B38D4]/30 rounded-2xl p-3 bg-white text-center cursor-pointer hover:bg-[#F3EBF8] transition-colors items-center justify-center gap-2">
                  <Upload className="w-4 h-4 text-[#6B38D4]" />
                  <span className="text-xs font-bold text-[#6B38D4]">
                    {lang === 'ar' ? 'إرفاق تقارير أو روشتات' : 'Attach PDF / Image Reports'}
                  </span>
                  <input type="file" multiple className="hidden" onChange={handleDocumentAttach} />
                </label>

                {formData.childAttachments.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {formData.childAttachments.map((f, i) => (
                      <div key={i} className="flex justify-between items-center bg-white p-2 rounded-xl border border-[#ECE8FD] text-xs font-bold">
                        <span className="truncate max-w-[200px] text-[#2A2B47]">📄 {f.name}</span>
                        <span className="text-[10px] text-[#73758C]">{f.size}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-6 h-14 bg-[#FAFAFD] hover:bg-[#ECE8FD] text-[#73758C] border border-[#ECE8FD] rounded-2xl font-bold text-sm transition-all"
                >
                  {lang === 'ar' ? 'السابق' : 'Back'}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 h-14 bg-gradient-to-r from-[#6B38D4] to-[#9C7AF2] hover:opacity-95 text-white rounded-2xl text-base font-black shadow-[0_8px_20px_rgba(107,56,212,0.3)] hover:shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  <span>{loading ? (lang === 'ar' ? 'جاري إنشاء الحساب...' : 'Creating Account...') : (lang === 'ar' ? 'إتمام إنشاء الحساب 🎉' : 'Complete Registration 🎉')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Bottom Switch Footer */}
          <div className="text-center pt-2 border-t border-[#ECE8FD]">
            <p className="text-xs sm:text-sm font-semibold text-[#73758C]">
              {lang === 'ar' ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
              <button 
                onClick={() => onNavigate('login')} 
                className="font-black text-[#6B38D4] hover:underline"
              >
                {lang === 'ar' ? 'تسجيل الدخول' : 'Log in'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
