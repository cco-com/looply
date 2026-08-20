import React, { useState } from 'react';
import { ViewState } from '../types';
import { 
  ArrowRight, Plus, Target, Star, TrendingUp, Clock, X, Heart, Download, 
  FileText, Upload, Trash2, Eye, EyeOff, ExternalLink, Paperclip, FileCheck, 
  CheckCircle2, Sparkles, FolderOpen 
} from 'lucide-react';
import { useSharedData } from '../shared/SharedData';
import { useLanguage } from '../shared/LanguageContext';
import { useNotifications } from '../shared/NotificationContext';
import { Modal } from './Modal';

interface DashboardProps {
  onNavigate: (view: ViewState) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { sessions = [], children = [], activeChildId, setActiveChildId, goals = [], parentProfile, addChild, updateChild } = (useSharedData() as any) || {};
  const { lang } = useLanguage();
  const { addNotification } = useNotifications();
  const activeChild = Array.isArray(children) && children.length > 0
    ? (children.find((c: any) => c.id === activeChildId) || children[0])
    : null;
  const [showAddChild, setShowAddChild] = useState(false);
  const [showAttachDocModal, setShowAttachDocModal] = useState(false);
  const [showChildPinPassword, setShowChildPinPassword] = useState(false);
  
  // New Child Form State
  const [newChildName, setNewChildName] = useState('');
  const [newChildAge, setNewChildAge] = useState('');
  const [newChildGrade, setNewChildGrade] = useState('');
  const [newChildSchool, setNewChildSchool] = useState('');
  const [newChildSchoolType, setNewChildSchoolType] = useState('International');
  const [newChildPin, setNewChildPin] = useState('');
  const [newChildDetermination, setNewChildDetermination] = useState(lang === 'ar' ? 'طيف التوحد (Autism)' : 'Autism Spectrum');

  // Real Uploaded Files for New Child (Clean initial state - zero fake files)
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; type: string; size: string; url?: string }>>([]);

  // Direct Attachment State for Existing Active Child
  const [directDocType, setDirectDocType] = useState('Medical Report');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, docType: string = 'Medical Document') => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const fileUrl = event.target?.result as string;
        setUploadedFiles(prev => [...prev, {
          name: file.name,
          type: docType,
          size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
          url: fileUrl
        }]);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDirectUploadToActiveChild = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeChild) {
      addNotification({
        title: lang === 'ar' ? 'تنبيه ⚠️' : 'Attention ⚠️',
        titleAr: 'تنبيه ⚠️',
        message: lang === 'ar' ? 'يرجى اختيار أو إضافة طفل أولاً لرفع المستندات له' : 'Please select or add a child first to attach documents.',
        messageAr: 'يرجى اختيار أو إضافة طفل أولاً لرفع المستندات له',
        type: 'system',
        targetRole: 'parent',
        priority: 'high',
        icon: '⚠️',
        sound: 'error'
      });
      return;
    }

    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const fileUrl = event.target?.result as string;
        const newDoc = {
          name: file.name,
          type: directDocType,
          size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
          url: fileUrl
        };
        const currentDocs = activeChild.childAttachments || [];
        const updatedDocs = [...currentDocs, newDoc];
        
        updateChild(activeChild.id, { childAttachments: updatedDocs });
        setShowAttachDocModal(false);

        addNotification({
          title: lang === 'ar' ? 'تم رفع المستند بنجاح 📄' : 'Document Uploaded 📄',
          titleAr: 'تم رفع المستند بنجاح 📄',
          message: lang === 'ar' ? `تم إرفاق ${file.name} بملف ${activeChild.name}` : `Attached ${file.name} to ${activeChild.name}'s profile.`,
          messageAr: `تم إرفاق ${file.name} بملف ${activeChild.name}`,
          type: 'system',
          targetRole: 'parent',
          priority: 'normal',
          icon: '📄',
          sound: 'success'
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteChildDoc = (docIndex: number) => {
    if (!activeChild) return;
    const currentDocs = activeChild.childAttachments || [];
    const updatedDocs = currentDocs.filter((_: any, idx: number) => idx !== docIndex);
    updateChild(activeChild.id, { childAttachments: updatedDocs });

    addNotification({
      title: lang === 'ar' ? 'تم حذف المستند' : 'Document Removed',
      titleAr: 'تم حذف المستند',
      message: lang === 'ar' ? 'تمت إزالة المستند بنجاح من سجل الطفل.' : 'Document removed successfully from child records.',
      messageAr: 'تمت إزالة المستند بنجاح من سجل الطفل.',
      type: 'system',
      targetRole: 'parent',
      priority: 'normal',
      icon: '🗑️',
      sound: 'pop'
    });
  };

  const handleDownloadFile = (file: { name: string; url?: string }) => {
    if (file.url) {
      const link = document.createElement('a');
      link.href = file.url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      addNotification({
        title: lang === 'ar' ? 'تحميل المستند' : 'Download Document',
        titleAr: 'تحميل المستند',
        message: lang === 'ar' ? `جاري تحميل ${file.name}` : `Downloading ${file.name}`,
        messageAr: `جاري تحميل ${file.name}`,
        type: 'system',
        targetRole: 'parent',
        priority: 'normal',
        icon: '📥',
        sound: 'click'
      });
    }
  };

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChildName || !newChildAge || !newChildGrade || !newChildSchool) {
      addNotification({
        title: lang === 'ar' ? 'بيانات ناقصة ⚠️' : 'Incomplete Fields ⚠️',
        titleAr: 'بيانات ناقصة ⚠️',
        message: lang === 'ar' ? 'يرجى ملء جميع الحقول المطلوبة لإضافة الطفل' : 'Please fill all required fields to add a child.',
        messageAr: 'يرجى ملء جميع الحقول المطلوبة لإضافة الطفل',
        type: 'system',
        targetRole: 'parent',
        priority: 'high',
        icon: '⚠️',
        sound: 'error'
      });
      return;
    }

    const newId = await addChild({
      name: newChildName,
      nickname: newChildName.split(' ')[0],
      age: newChildAge,
      grade: newChildGrade,
      school: newChildSchool,
      schoolType: newChildSchoolType,
      determinationType: newChildDetermination,
      avatar: '👧',
      pin: newChildPin,
      childAttachments: uploadedFiles,
    });

    if (newId) {
      setActiveChildId(newId);
      setShowAddChild(false);
      setNewChildName('');
      setNewChildAge('');
      setNewChildGrade('');
      setNewChildSchool('');
      setNewChildSchoolType('International');
      setNewChildPin('');
      setNewChildDetermination(lang === 'ar' ? 'طيف التوحد (Autism)' : 'Autism Spectrum');
      setUploadedFiles([]);
    }
  };
  
  const activeGoalsCount = Array.isArray(goals) && activeChild ? goals.filter((g: any) => g.childId === activeChild.id && g.status !== 'mastered').length : 0;
  const masteredSkillsCount = Array.isArray(goals) && activeChild ? goals.filter((g: any) => g.childId === activeChild.id && g.progress >= g.target).length : 0;
  const childGoals = Array.isArray(goals) && activeChild ? goals.filter((g: any) => g.childId === activeChild.id) : [];
  const totalGoals = Math.max(1, childGoals.length);
  const avgProgress = childGoals.length > 0
    ? Math.round(childGoals.reduce((acc: number, g: any) => acc + (g.progress / (g.target || 1)), 0) / totalGoals * 100)
    : 0;

  const childDocs = activeChild?.childAttachments || [];

  return (
    <div className="space-y-6 animate-fade-in pb-12 font-sans" style={{ backgroundColor: '#FAFAFD' }}>
      {/* Hero Banner with Primary Purple & Gradient */}
      <div className="rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #633BE8 0%, #9C7AF2 60%, #FF6086 100%)' }}>
        <div className="relative z-10">
          <h2 className="text-2xl sm:text-3xl font-black mb-2">
            {lang === 'ar' 
              ? `صباح الخير، ${parentProfile?.fullName?.split(' ')[0] || 'ولي الأمر'}!`
              : `Good morning, ${parentProfile?.fullName?.split(' ')[0] || 'Parent'}!`}
          </h2>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[#ECE8FD] text-xs font-bold">
              {lang === 'ar' ? 'الطفل الحالي:' : 'Viewing child:'}
            </span>
            <select 
              value={activeChildId || ''} 
              onChange={(e) => setActiveChildId(e.target.value)}
              className="bg-white/20 border border-white/30 text-white text-xs font-extrabold rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-white/50 cursor-pointer"
            >
              {children.length === 0 && <option value="" disabled className="text-[#2A2B47]">{lang === 'ar' ? 'لا يوجد أطفال' : 'No children yet'}</option>}
              {children.map((c: any) => (
                <option key={c.id} value={c.id} className="text-[#2A2B47]">{c.name}</option>
              ))}
            </select>
          </div>
          <p className="text-[#ECE8FD] max-w-lg mt-3 text-xs font-medium">
            {lang === 'ar' ? 'إدارة ملفات الأطفال وتتبع تقدمهم والمهام اليومية.' : 'Manage child profiles and track overall progress.'}
          </p>
        </div>
        <div className="relative z-10 flex flex-col sm:flex-row gap-3">
          <button onClick={() => setShowAddChild(true)} className="bg-white hover:bg-[#ECE8FD] transition-colors text-[#633BE8] px-5 py-2.5 rounded-2xl font-black flex items-center gap-2 text-xs shadow-md">
            <Plus className="w-4 h-4" /> {lang === 'ar' ? 'إضافة طفل جديد' : 'Add New Child'}
          </button>
        </div>
        
        {/* Decorative Light Blob */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
      </div>

      {/* Stats Cards in Brand Colors */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Active Goals */}
        <div className="bg-white rounded-3xl p-5 border border-[#ECE8FD] shadow-xs flex items-center gap-4 hover:border-[#633BE8] transition-all">
          <div className="w-12 h-12 rounded-2xl bg-[#ECE8FD] text-[#633BE8] flex items-center justify-center shrink-0">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#73758C]">
              {lang === 'ar' ? 'الأهداف النشطة' : 'Active Goals'}
            </p>
            <p className="text-xl sm:text-2xl font-black text-[#2A2B47]">{activeGoalsCount}</p>
          </div>
        </div>

        {/* Card 2: Mastered Skills */}
        <div className="bg-white rounded-3xl p-5 border border-[#ECE8FD] shadow-xs flex items-center gap-4 hover:border-[#FFA660] transition-all">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#FFA660] flex items-center justify-center shrink-0">
            <Star className="w-6 h-6 fill-current text-[#FFA660]" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#73758C]">
              {lang === 'ar' ? 'المهارات المتقنة' : 'Mastered Skills'}
            </p>
            <p className="text-xl sm:text-2xl font-black text-[#2A2B47]">{masteredSkillsCount}</p>
          </div>
        </div>

        {/* Card 3: Avg Progress */}
        <div className="bg-white rounded-3xl p-5 border border-[#ECE8FD] shadow-xs flex items-center gap-4 hover:border-[#70E4BE] transition-all">
          <div className="w-12 h-12 rounded-2xl bg-[#70E4BE]/20 text-[#2A2B47] flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6 text-[#633BE8]" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#73758C]">
              {lang === 'ar' ? 'متوسط التقدم' : 'Avg Progress'}
            </p>
            <p className="text-xl sm:text-2xl font-black text-[#2A2B47]">+{avgProgress}%</p>
          </div>
        </div>
      </div>

      {/* Child Real Medical Documents & Assessments Table */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#ECE8FD] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ECE8FD] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-[#633BE8] flex items-center justify-center font-bold">
              <Paperclip className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-[#2A2B47]">
                {lang === 'ar' ? `المستندات والتقارير الطبية (${activeChild?.name || 'الطفل'})` : `Medical & Assessment Documents (${activeChild?.name || 'Child'})`}
              </h3>
              <p className="text-xs text-[#73758C] font-semibold">
                {lang === 'ar' 
                  ? 'سجل المستندات الحقيقية المرفوعة للطفل مع إمكانية التحميل والمعاينة الفورية.' 
                  : 'Real uploaded files, medical assessments, and doctor reports with instant download.'}
              </p>
            </div>
          </div>
          
          <button 
            onClick={() => setShowAttachDocModal(true)}
            className="self-start sm:self-auto bg-[#633BE8] hover:bg-[#9C7AF2] text-white px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-xs transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إرفاق مستند جديد' : 'Attach New Document'}</span>
          </button>
        </div>

        {childDocs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {childDocs.map((doc: any, idx: number) => (
              <div 
                key={idx}
                className="p-4 rounded-2xl border border-[#ECE8FD] bg-[#FAFAFD] hover:border-[#633BE8]/40 hover:bg-white transition-all flex items-center justify-between gap-3 shadow-xs"
              >
                <div className="flex items-center gap-3 truncate">
                  <div className="w-10 h-10 rounded-xl bg-purple-100/70 text-[#633BE8] flex items-center justify-center shrink-0 text-xl font-bold">
                    📄
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-black text-[#2A2B47] truncate" title={doc.name}>
                      {doc.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-extrabold text-[#633BE8] bg-[#ECE8FD] px-2 py-0.5 rounded-md">
                        {doc.type || 'Medical Report'}
                      </span>
                      {doc.size && (
                        <span className="text-[10px] font-semibold text-[#73758C]">
                          {doc.size}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button 
                    onClick={() => handleDownloadFile(doc)}
                    className="p-2 rounded-xl bg-white text-[#633BE8] border border-[#ECE8FD] hover:bg-[#ECE8FD] transition-colors"
                    title={lang === 'ar' ? 'تحميل المستند' : 'Download Document'}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleDeleteChildDoc(idx)}
                    className="p-2 rounded-xl bg-white text-rose-500 border border-rose-100 hover:bg-rose-50 transition-colors"
                    title={lang === 'ar' ? 'حذف المستند' : 'Delete Document'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-[#FAFAFD] border-2 border-dashed border-[#ECE8FD] text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-50 text-[#633BE8] flex items-center justify-center text-2xl">
              📂
            </div>
            <div>
              <p className="text-sm font-black text-[#2A2B47]">
                {lang === 'ar' ? 'لا توجد مستندات مرفوعة بعد' : 'No Documents Attached Yet'}
              </p>
              <p className="text-xs text-[#73758C] font-semibold max-w-md mx-auto mt-1">
                {lang === 'ar' 
                  ? 'يمكنك إرفاق التقارير الطبية، نتائج التقييم، أو روشتات الأطباء لتكون محفوظة دائماً داخل ملف طفلك.' 
                  : 'Upload doctor consultation reports, speech assessments, and medical prescriptions for safe keeping.'}
              </p>
            </div>
            <button 
              onClick={() => setShowAttachDocModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#ECE8FD] text-[#633BE8] text-xs font-bold hover:bg-[#ECE8FD] transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'إرفاق أول ملف الآن' : 'Attach First File Now'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Content Grid: Dynamic Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-3 bg-white rounded-3xl p-6 sm:p-8 border border-[#ECE8FD] shadow-xs">
          <div className="flex items-center justify-between mb-6 border-b border-[#ECE8FD] pb-4">
            <h3 className="text-lg font-black text-[#2A2B47]">
              {lang === 'ar' ? 'النشاط والتفاعل الأخير' : 'Recent Activity Log'}
            </h3>
            <button onClick={() => onNavigate('plan')} className="text-xs font-extrabold text-[#633BE8] flex items-center gap-1 hover:text-[#9C7AF2] transition-colors">
              {lang === 'ar' ? 'عرض خطة المهام' : 'View Task Plan'} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          
          {sessions.length > 0 || goals.length > 0 ? (
            <div className="space-y-6">
              {goals.slice(0, 3).map((g: any, idx: number) => (
                <div key={g.id || idx} className="flex gap-4 items-start">
                  <div className="mt-1 shrink-0 w-3.5 h-3.5 rounded-full bg-[#633BE8] ring-4 ring-[#ECE8FD]"></div>
                  <div>
                    <h4 className="font-extrabold text-[#2A2B47] text-sm">
                      {g.title}
                    </h4>
                    <p className="text-xs text-[#73758C] mt-0.5 mb-1">
                      {lang === 'ar' ? `الهدف: ${g.category || 'عام'}` : `Category: ${g.category || 'General'}`}
                    </p>
                    <p className="text-xs font-semibold text-[#2A2B47]">
                      {lang === 'ar' ? `التقدم الحالي: ${g.progress || 0} من ${g.target || 5}` : `Current Progress: ${g.progress || 0} / ${g.target || 5}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-[#FAFAFD] rounded-2xl border border-[#ECE8FD] space-y-2">
              <Sparkles className="w-8 h-8 text-[#9C7AF2] mx-auto mb-1" />
              <h4 className="font-extrabold text-[#2A2B47] text-sm">
                {lang === 'ar' ? 'لا يوجد نشاط مسجل بعد' : 'No Activity Recorded Yet'}
              </h4>
              <p className="text-xs text-[#73758C] font-semibold max-w-sm mx-auto">
                {lang === 'ar' 
                  ? 'ابدأ جلسة علاج أو أضف هدفاً لطفلك لتظهر الأنشطة والإنجازات الحقيقية هنا تلقائياً.' 
                  : 'Start a therapy session or add a goal for your child to see real-time activities logged here.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Attach Document Directly to Active Child */}
      <Modal isOpen={showAttachDocModal} onClose={() => setShowAttachDocModal(false)}>
        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="flex justify-between items-center border-b border-[#ECE8FD] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#633BE8] text-white flex items-center justify-center font-bold">
                <Upload className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-black text-[#2A2B47]">
                {lang === 'ar' ? `إرفاق مستند لـ ${activeChild?.name || 'الطفل'}` : `Attach File to ${activeChild?.name || 'Child'}`}
              </h3>
            </div>
            <button 
              onClick={() => setShowAttachDocModal(false)} 
              className="p-1.5 text-[#73758C] hover:text-[#2A2B47] rounded-full transition-colors hover:bg-white/50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-black text-[#2A2B47] mb-1">
                {lang === 'ar' ? 'نوع المستند الطبي' : 'Document Category'}
              </label>
              <select 
                value={directDocType}
                onChange={(e) => setDirectDocType(e.target.value)}
                className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] font-extrabold text-xs focus:ring-2 focus:ring-[#633BE8]"
              >
                <option value="Medical Report">{lang === 'ar' ? 'تقرير طبي (Medical Report)' : 'Medical Report'}</option>
                <option value="Doctor Consultation">{lang === 'ar' ? 'استشارة طبيب (Doctor Consultation)' : 'Doctor Consultation'}</option>
                <option value="Medical Assessment">{lang === 'ar' ? 'تقييم طبي (Medical Assessment)' : 'Medical Assessment'}</option>
                <option value="Prescription">{lang === 'ar' ? 'روشتة علاجية (Prescription)' : 'Prescription'}</option>
                <option value="Diagnosis Document">{lang === 'ar' ? 'مستند تشخيص (Diagnosis Doc)' : 'Diagnosis Document'}</option>
                <option value="Other Document">{lang === 'ar' ? 'مستند آخر (Other Document)' : 'Other Document'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-black text-[#2A2B47] mb-1">
                {lang === 'ar' ? 'اختر الملف (PDF أو صورة)' : 'Select File (PDF or Image)'}
              </label>
              <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-[#633BE8]/40 rounded-2xl bg-purple-50/40 text-[#633BE8] cursor-pointer hover:bg-purple-50 transition-colors">
                <Upload className="w-6 h-6 mb-2" />
                <span className="text-xs font-black">{lang === 'ar' ? 'اضغط لاختيار ملف من جهازك' : 'Click to choose file'}</span>
                <span className="text-[10px] text-[#73758C] mt-1 font-semibold">PDF, DOC, PNG, JPG up to 10MB</span>
                <input 
                  type="file" 
                  onChange={handleDirectUploadToActiveChild} 
                  className="hidden" 
                  accept=".pdf,.doc,.docx,.jpg,.png" 
                />
              </label>
            </div>
          </div>
        </div>
      </Modal>

      {/* Add Child Modal */}
      <Modal isOpen={showAddChild} onClose={() => setShowAddChild(false)} maxWidth="max-w-lg">
        <div className="p-5 sm:p-6 bg-[#ECE8FD] border-b border-[#9C7AF2]/20 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#633BE8] text-white flex items-center justify-center font-bold">
              <Plus className="w-4 h-4" />
            </div>
            <h3 className="text-base font-black text-[#2A2B47]">{lang === 'ar' ? 'إضافة طفل جديد وتوثيق المستندات' : 'Add New Child & Attach Documents'}</h3>
          </div>
          <button 
            onClick={() => setShowAddChild(false)} 
            className="p-1.5 text-[#73758C] hover:text-[#2A2B47] rounded-full transition-colors hover:bg-white/50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleAddChild} className="p-6 space-y-4 text-left overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-extrabold text-[#2A2B47] mb-1">{lang === 'ar' ? 'الاسم بالكامل' : 'Full Name'}</label>
            <input required type="text" value={newChildName} onChange={e => setNewChildName(e.target.value)} className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] text-xs font-semibold" placeholder="e.g. Sarah Smith" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-[#2A2B47] mb-1">{lang === 'ar' ? 'العمر' : 'Age'}</label>
              <input required type="text" value={newChildAge} onChange={e => setNewChildAge(e.target.value)} className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] text-xs font-semibold" placeholder="e.g. 7" />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[#2A2B47] mb-1">{lang === 'ar' ? 'الصف الدراسي' : 'Grade'}</label>
              <input required type="text" value={newChildGrade} onChange={e => setNewChildGrade(e.target.value)} className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] text-xs font-semibold" placeholder="e.g. 2nd" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-[#2A2B47] mb-1">{lang === 'ar' ? 'المدرسة / المركز' : 'School / Center'}</label>
              <input required type="text" value={newChildSchool} onChange={e => setNewChildSchool(e.target.value)} className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] text-xs font-semibold" placeholder="e.g. Sunshine Academy" />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[#2A2B47] mb-1">{lang === 'ar' ? 'نوع المدرسة' : 'School Type'}</label>
              <select required value={newChildSchoolType} onChange={e => setNewChildSchoolType(e.target.value)} className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] text-xs font-semibold">
                <option value="International">International</option>
                <option value="National">National</option>
                <option value="Language School">Language School</option>
                <option value="Private">Private</option>
                <option value="Government">Government</option>
                <option value="Inclusive">Inclusive</option>
              </select>
            </div>
          </div>

          {/* Child Diagnosis / Special Needs Select List */}
          <div className="bg-[#ECE8FD]/50 p-4 rounded-xl border border-[#9C7AF2]/30">
            <label className="block text-xs font-extrabold text-[#2A2B47] mb-1">
              ❤️ {lang === 'ar' ? 'تشخيص الطفل / نوع الهمم' : "Child's Diagnosis / Special Needs"}
            </label>
            <select 
              required 
              value={newChildDetermination} 
              onChange={e => setNewChildDetermination(e.target.value)}
              className="w-full p-3 border border-[#9C7AF2]/30 rounded-xl bg-white text-[#2A2B47] font-semibold text-xs focus:ring-2 focus:ring-[#633BE8]"
            >
              <option value="Autism Spectrum / طيف التوحد">Autism Spectrum / طيف التوحد</option>
              <option value="ADHD / فرط الحركة وتشتت الانتباه">ADHD / فرط الحركة وتشتت الانتباه</option>
              <option value="Speech Delay / تأخر الكلام والتواصل">Speech Delay / تأخر الكلام والتواصل</option>
              <option value="Down Syndrome / متلازمة داون">Down Syndrome / متلازمة داون</option>
              <option value="Learning Difficulties / صعوبات التعلم">Learning Difficulties / صعوبات التعلم</option>
              <option value="Cerebral Palsy / شلل دماغي">Cerebral Palsy / شلل دماغي</option>
              <option value="Sensory Processing / اضطراب المعالجة الحسية">Sensory Processing / اضطراب المعالجة الحسية</option>
              <option value="Hearing Impairment / إعاقة سمعية">Hearing Impairment / إعاقة سمعية</option>
              <option value="Visual Impairment / إعاقة بصرية">Visual Impairment / إعاقة بصرية</option>
              <option value="Other / أخرى">Other / أخرى</option>
            </select>
          </div>

          {/* Attachment / Upload Section for Medical & Assessment Documents */}
          <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-black text-[#2A2B47]">
                📎 {lang === 'ar' ? 'المستندات والتقارير الطبية (Attachments)' : 'Medical & Assessment Attachments'}
              </label>
              <span className="text-[10px] bg-purple-100 text-[#633BE8] font-bold px-2 py-0.5 rounded-full">
                {lang === 'ar' ? 'مرفق خياري' : 'Optional'}
              </span>
            </div>
            <p className="text-[11px] text-[#73758C]">
              {lang === 'ar' 
                ? 'إرفاق التقارير الطبية، استشارات الأطباء، التقييمات، والروشتات المتعلقة بحالة الطفل.' 
                : 'Upload Medical Reports, Doctor Consultations, Assessments & Prescriptions.'}
            </p>

            {/* Document Type Selector & Upload Button */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select 
                id="docTypeSelect"
                className="p-2.5 border border-[#ECE8FD] rounded-xl bg-white text-[#2A2B47] font-extrabold text-xs"
              >
                <option value="Medical Report">{lang === 'ar' ? 'تقرير طبي (Medical Report)' : 'Medical Report'}</option>
                <option value="Doctor Consultation">{lang === 'ar' ? 'استشارة طبيب (Doctor Consultation)' : 'Doctor Consultation'}</option>
                <option value="Medical Assessment">{lang === 'ar' ? 'تقييم طبي (Medical Assessment)' : 'Medical Assessment'}</option>
                <option value="Prescription">{lang === 'ar' ? 'روشتة علاجية (Prescription)' : 'Prescription'}</option>
                <option value="Diagnosis Document">{lang === 'ar' ? 'مستند تشخيص (Diagnosis Doc)' : 'Diagnosis Document'}</option>
                <option value="Other Document">{lang === 'ar' ? 'مستند آخر (Other Document)' : 'Other Document'}</option>
              </select>

              <label className="flex items-center justify-center gap-2 p-2.5 border-2 border-dashed border-[#633BE8]/40 rounded-xl bg-white text-[#633BE8] font-extrabold text-xs cursor-pointer hover:bg-[#ECE8FD]/40 transition-colors">
                <Plus className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إرفاق ملف' : 'Upload File'}</span>
                <input 
                  type="file" 
                  onChange={(e) => {
                    const selectEl = document.getElementById('docTypeSelect') as HTMLSelectElement;
                    const docType = selectEl ? selectEl.value : 'Medical Document';
                    handleFileUpload(e, docType);
                  }} 
                  className="hidden" 
                  accept=".pdf,.doc,.docx,.jpg,.png" 
                />
              </label>
            </div>

            {/* Uploaded Documents List */}
            {uploadedFiles.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <span className="text-[11px] font-black text-[#2A2B47] block">
                  {lang === 'ar' ? 'الملفات المرفقة حالياً:' : 'Attached Files:'}
                </span>
                {uploadedFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-white rounded-xl border border-[#ECE8FD] text-xs">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <FileCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      <div className="truncate">
                        <span className="font-bold text-[#2A2B47]">{file.name}</span>
                        <span className="text-[10px] text-[#73758C] block">({file.type})</span>
                      </div>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => removeFile(idx)}
                      className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Direct Download Button for Full Child Medical History */}
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#2A2B47] text-xs font-bold">
              <Download className="w-4 h-4 text-[#D97706]" />
              <span>
                {lang === 'ar' ? 'تحميل التقرير الطبي الشامل' : 'Download Complete Child Report'}
              </span>
            </div>
            <button 
              type="button" 
              onClick={() => {
                setShowAddChild(false);
                onNavigate('report');
              }}
              className="bg-[#D97706] text-white text-[11px] font-black px-3.5 py-1.5 rounded-xl hover:bg-[#B45309] transition-colors shadow-xs"
            >
              {lang === 'ar' ? 'تحميل الآن' : 'Download'}
            </button>
          </div>

          <div className="bg-[#FAFAFD] p-4 rounded-xl border border-[#ECE8FD] space-y-1.5">
            <label className="block text-xs font-black text-[#2A2B47]">
              🔒 {lang === 'ar' ? 'كلمة مرور / رمز الطفل (Password / PIN)' : "Child's Password / PIN"}
            </label>
            <div className="relative">
              <input 
                required 
                type={showChildPinPassword ? "text" : "password"} 
                value={newChildPin} 
                onChange={e => setNewChildPin(e.target.value)} 
                className="w-full p-3 pr-10 rtl:pr-3 rtl:pl-10 border border-[#ECE8FD] rounded-xl bg-white text-[#2A2B47] font-bold text-sm tracking-wider focus:outline-none focus:border-[#633BE8]" 
                placeholder={lang === 'ar' ? 'أدخل كلمة مرور الطفل (أي طول - أرقام أو حروف)' : 'Enter child password / PIN (any length)'} 
              />
              <button
                type="button"
                onClick={() => setShowChildPinPassword(!showChildPinPassword)}
                className="absolute right-3 rtl:right-auto rtl:left-3 top-3.5 text-[#73758C] hover:text-[#633BE8]"
              >
                {showChildPinPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[10px] text-[#73758C] font-semibold">
              {lang === 'ar' ? 'يمكنك كتابة أكثر من 10 أرقام أو حروف بكل حرية ليدخل بها طفلك بسهولة.' : 'Can be any length of digits or characters for your child to log in.'}
            </p>
          </div>

          <button type="submit" className="w-full py-3 bg-[#633BE8] text-white rounded-xl font-extrabold text-xs hover:bg-[#9C7AF2] transition-colors mt-2 shadow-md">
            {lang === 'ar' ? 'حفظ وإضافة الطفل' : 'Save & Add Child'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
