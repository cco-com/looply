import React, { useState, useEffect } from "react";
import { 
  Calendar as CalIcon, ShoppingBag, CreditCard, Shield, LifeBuoy, Search, 
  MessageSquare, Phone, BookOpen, AlertTriangle, Download, Lock, ChevronLeft, 
  ChevronRight, X, MapPin, User, Clock, Edit2, Check, Plus, Tag, Star, 
  ExternalLink, Sparkles, Store, Building2, Package, Award
} from 'lucide-react';
import { useSharedData } from "../shared/SharedData";
import { useLanguage } from "../shared/LanguageContext";
import { useNotifications } from "../shared/NotificationContext";
import { supabase } from "../lib/supabase";
import { playAudioFeedback } from "../shared/audio";
import { Modal } from "./Modal";


export function Calendar() {
  const sharedData = (useSharedData() as any) || {};
  const addCalendarEvent = sharedData.addCalendarEvent || (() => {});
  const updateCalendarEvent = sharedData.updateCalendarEvent || (() => {});
  const calendarEvents = Array.isArray(sharedData.calendarEvents) ? sharedData.calendarEvents : [];
  const languageData = (useLanguage() as any) || {};
  const lang = languageData.lang || 'en';
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  // Form State
  const [eventDate, setEventDate] = useState('');
  const [eventEndDate, setEventEndDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventContent, setEventContent] = useState('');
  const [specialistName, setSpecialistName] = useState('');

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const handleDateClick = (day: number) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDate(dateStr);
  };

  const handleOpenModal = (event?: any) => {
    if (event) {
      setEditingEventId(event.id);
      setEventDate(event.date);
      setEventEndDate(event.endDate || event.date);
      setEventTime(event.time);
      setEventTitle(event.title);
      setEventContent(event.content);
      setSpecialistName(event.specialistName || '');
    } else {
      setEditingEventId(null);
      setEventDate(selectedDate || new Date().toISOString().split('T')[0]);
      setEventEndDate(selectedDate || new Date().toISOString().split('T')[0]);
      setEventTime('10:00');
      setEventTitle('');
      setEventContent('');
      setSpecialistName('');
    }
    setShowEventModal(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEventId) {
      updateCalendarEvent(editingEventId, { date: eventDate, endDate: eventEndDate, time: eventTime, title: eventTitle, content: eventContent, specialistName });
    } else {
      addCalendarEvent({ date: eventDate, endDate: eventEndDate, time: eventTime, title: eventTitle, content: eventContent, specialistName });
    }
    setShowEventModal(false);
  };

  return (
    <div className="relative h-full flex flex-col md:flex-row gap-6">
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Schedule</h2>
            <p className="text-slate-500">{new Date(currentYear, currentMonth).toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
          </div>
          
          <button onClick={() => handleOpenModal()} className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-medium transition-colors">
            Add Event
          </button>
        </div>

        <div className="grid grid-cols-7 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="bg-slate-50 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
              {day}
            </div>
          ))}
          
          {Array.from({ length: new Date(currentYear, currentMonth, 1).getDay() }).map((_, i) => (
            <div key={`empty-${i}`} className="bg-slate-50/50 min-h-[100px] p-2"></div>
          ))}
          
          {days.map(day => {
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayEvents = calendarEvents.filter(e => e.date === dateStr);
            const isSelected = selectedDate === dateStr;
            const isToday = new Date().toISOString().split('T')[0] === dateStr;

            return (
              <div 
                key={day} 
                onClick={() => handleDateClick(day)}
                className={`bg-white min-h-[100px] p-2 transition-colors cursor-pointer hover:bg-sky-50 group ${isSelected ? 'ring-2 ring-sky-500 ring-inset relative z-10' : ''}`}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold mb-1 ${isToday ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-700 group-hover:text-sky-600'}`}>
                  {day}
                </div>
                <div className="space-y-1">
                  {dayEvents.map((evt, i) => (
                    <div key={i} className="text-[10px] leading-tight font-medium p-1 rounded bg-indigo-50 text-indigo-700 truncate">
                      {evt.time} - {evt.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="w-full md:w-80 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 hidden md:block">
        <h3 className="font-bold text-slate-800 mb-4">
          Events for {selectedDate ? new Date(selectedDate).toLocaleDateString() : 'Selected Date'}
        </h3>
        <div className="space-y-4">
          {calendarEvents.filter(e => e.date === selectedDate).length > 0 ? (
            calendarEvents.filter(e => e.date === selectedDate).map((evt) => (
              <div key={evt.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50 relative group">
                <button onClick={() => handleOpenModal(evt)} className="absolute top-2 right-2 text-slate-400 hover:text-sky-600 opacity-0 group-hover:opacity-100 transition-opacity">Edit</button>
                <h4 className="font-bold text-slate-800 text-sm">{evt.title}</h4>
                <p className="text-xs text-sky-600 font-medium mb-2">{evt.time}</p>
                <p className="text-xs text-slate-600">{evt.content}</p>
                {evt.specialistName && <p className="text-xs text-indigo-600 mt-2 font-medium">Specialist: {evt.specialistName}</p>}
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-500 text-center py-4">No events for this date.</p>
          )}
        </div>
      </div>

      <Modal isOpen={showEventModal} onClose={() => setShowEventModal(false)}>
        <div className="p-5 sm:p-6 bg-[#ECE8FD] border-b border-[#9C7AF2]/20 flex justify-between items-center shrink-0">
          <h3 className="text-lg font-black text-[#2A2B47]">{editingEventId ? (lang === 'ar' ? 'تعديل الموعد' : 'Edit Event') : (lang === 'ar' ? 'إضافة موعد جديد' : 'Add Event')}</h3>
          <button 
            onClick={() => setShowEventModal(false)} 
            className="p-1.5 text-[#73758C] hover:text-[#2A2B47] rounded-full transition-colors hover:bg-white/50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSaveEvent} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-black text-[#2A2B47] mb-1">{lang === 'ar' ? 'من تاريخ' : 'From Date'}</label>
              <input type="date" required value={eventDate} onChange={e => setEventDate(e.target.value)} className="w-full p-2.5 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-xs font-bold text-[#2A2B47] focus:border-[#633BE8]" />
            </div>
            <div>
              <label className="block text-xs font-black text-[#2A2B47] mb-1">{lang === 'ar' ? 'إلى تاريخ' : 'To Date'}</label>
              <input type="date" required value={eventEndDate} onChange={e => setEventEndDate(e.target.value)} className="w-full p-2.5 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-xs font-bold text-[#2A2B47] focus:border-[#633BE8]" />
            </div>
            <div>
              <label className="block text-xs font-black text-[#2A2B47] mb-1">{lang === 'ar' ? 'الوقت' : 'Time'}</label>
              <input type="time" required value={eventTime} onChange={e => setEventTime(e.target.value)} className="w-full p-2.5 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-xs font-bold text-[#2A2B47] focus:border-[#633BE8]" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-black text-[#2A2B47] mb-1">{lang === 'ar' ? 'عنوان الموعد / الجلسة' : 'Title'}</label>
            <input type="text" required value={eventTitle} onChange={e => setEventTitle(e.target.value)} className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-xs font-bold text-[#2A2B47] focus:border-[#633BE8]" placeholder="e.g. Speech Therapy" />
          </div>
          <div>
            <label className="block text-xs font-black text-[#2A2B47] mb-1">{lang === 'ar' ? 'اسم الأخصائي / المركز' : 'Specialist / Training Name'}</label>
            <input type="text" value={specialistName} onChange={e => setSpecialistName(e.target.value)} className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-xs font-bold text-[#2A2B47] focus:border-[#633BE8]" placeholder="e.g. Dr. Ahmed" />
          </div>
          <div>
            <label className="block text-xs font-black text-[#2A2B47] mb-1">{lang === 'ar' ? 'الملاحظات والتفاصيل' : 'Details'}</label>
            <textarea rows={3} required value={eventContent} onChange={e => setEventContent(e.target.value)} className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-xs font-semibold text-[#2A2B47] focus:border-[#633BE8]" placeholder="Add some notes..." />
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => setShowEventModal(false)} className="flex-1 py-3 bg-[#FAFAFD] border border-[#ECE8FD] text-[#73758C] font-black rounded-xl text-xs">
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" className="flex-1 py-3 bg-[#633BE8] hover:bg-[#9C7AF2] text-white rounded-xl font-black text-xs transition-colors shadow-xs">
              {lang === 'ar' ? 'حفظ الموعد' : 'Save Event'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export interface MarketplaceItem {
  id: string;
  title: string;
  category: string;
  badge?: string;
  location: string;
  price?: string;
  contact?: string;
  description: string;
  imageUrl?: string;
  createdAt: string;
}

export function Marketplace() {
  const { lang } = useLanguage();
  const { addNotification } = useNotifications();
  const isRTL = lang === 'ar';

  const [items, setItems] = useState<MarketplaceItem[]>(() => {
    try {
      const saved = localStorage.getItem('looply_marketplace_items');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState(lang === 'ar' ? 'مراكز تأهيل وتخاطب' : 'Therapy & Rehabilitation');
  const [newBadge, setNewBadge] = useState(lang === 'ar' ? 'خصم 15% لأسر Looply' : '15% Off for Looply');
  const [newLocation, setNewLocation] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');

  const categories = [
    { id: 'all', label: lang === 'ar' ? '🌟 الكل' : '🌟 All' },
    { id: 'clinics', label: lang === 'ar' ? '🏥 مراكز التأهيل والتخاطب' : '🏥 Clinics & Centers' },
    { id: 'sensory', label: lang === 'ar' ? '🧩 أدوات حسية وتعليمية' : '🧩 Sensory & Learning Tools' },
    { id: 'places', label: lang === 'ar' ? '☕ أماكن ومطاعم مهيأة' : '☕ Sensory Friendly Places' },
    { id: 'discounts', label: lang === 'ar' ? '🏷️ عروض وتخفيضات حصرية' : '🏷️ Exclusive Offers' },
  ];

  // Fetch real items from Supabase
  const fetchMarketplaceItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('marketplace_items')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        const mapped: MarketplaceItem[] = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          category: item.category,
          badge: item.badge,
          location: item.location,
          price: item.price,
          contact: item.contact,
          description: item.description,
          imageUrl: item.image_url,
          createdAt: item.created_at
        }));
        setItems(mapped);
        localStorage.setItem('looply_marketplace_items', JSON.stringify(mapped));
      }
    } catch (e) {
      console.warn('Marketplace fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketplaceItems();
  }, []);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newItem: MarketplaceItem = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      title: newTitle.trim(),
      category: newCategory,
      badge: newBadge.trim(),
      location: newLocation.trim() || (lang === 'ar' ? 'أونلاين / متاح لجميع المناطق' : 'Online / All Regions'),
      price: newPrice.trim(),
      contact: newContact.trim(),
      description: newDescription.trim(),
      imageUrl: newImageUrl.trim(),
      createdAt: new Date().toISOString()
    };

    const updated = [newItem, ...items];
    setItems(updated);
    localStorage.setItem('looply_marketplace_items', JSON.stringify(updated));

    // Try Supabase insert
    try {
      await supabase.from('marketplace_items').insert([{
        id: newItem.id,
        title: newItem.title,
        category: newItem.category,
        badge: newItem.badge,
        location: newItem.location,
        price: newItem.price,
        contact: newItem.contact,
        description: newItem.description,
        image_url: newItem.imageUrl,
        created_at: newItem.createdAt
      }]);
    } catch (err) {
      console.warn('Could not sync item to Supabase:', err);
    }

    playAudioFeedback('magic');
    addNotification({
      title: lang === 'ar' ? 'تمت إضافة المنتج/الخدمة للمتجر! 🎉' : 'Marketplace Item Added! 🎉',
      titleAr: 'تمت إضافة المنتج/الخدمة للمتجر! 🎉',
      message: lang === 'ar' ? `تم نشر "${newItem.title}" بنجاح في متجر Looply.` : `"${newItem.title}" is now live in the Looply Marketplace.`,
      messageAr: `تم نشر "${newItem.title}" بنجاح في متجر Looply.`,
      type: 'success',
      targetRole: 'parent',
      priority: 'normal',
      icon: '🏪',
      sound: 'win'
    });

    setShowAddModal(false);
    setNewTitle('');
    setNewDescription('');
    setNewLocation('');
    setNewPrice('');
    setNewContact('');
    setNewImageUrl('');
  };

  const filteredItems = items.filter(item => {
    const matchesCategory = selectedCategory === 'all' || 
      item.category.toLowerCase().includes(selectedCategory.toLowerCase()) || 
      (selectedCategory === 'clinics' && (item.category.includes('تأهيل') || item.category.includes('Therapy') || item.category.includes('Clinics'))) ||
      (selectedCategory === 'sensory' && (item.category.includes('حسية') || item.category.includes('Sensory') || item.category.includes('أدوات'))) ||
      (selectedCategory === 'places' && (item.category.includes('أماكن') || item.category.includes('Places') || item.category.includes('مطاعم'))) ||
      (selectedCategory === 'discounts' && (item.category.includes('عروض') || item.category.includes('خصم') || item.category.includes('Offer')));

    const matchesSearch = !searchQuery.trim() || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  return (
    <div className={`space-y-6 font-sans ${isRTL ? 'rtl' : 'ltr'}`} style={{ backgroundColor: '#FAFAFD' }}>
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#ECE8FD] pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#ECE8FD] text-[#633BE8] flex items-center justify-center shadow-xs">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#2A2B47]">
                {lang === 'ar' ? 'متجر ودليل خدمات Looply' : 'Looply Directory & Marketplace'}
              </h2>
              <p className="text-xs text-[#73758C] font-semibold mt-0.5">
                {lang === 'ar' ? 'مراكز تأهيل معتمدة، وسائل حسية، وأماكن صديقة لأبطالنا' : 'Verified clinics, sensory learning tools, and special partner discounts.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Category Pills */}
      <div className="bg-white rounded-3xl p-5 border border-[#ECE8FD] shadow-xs space-y-4 hover-card">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3.5 text-[#73758C]" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث عن مركز، عيادة، أداة حسية، أو مكان مناسب...' : 'Search centers, clinics, sensory items or places...'}
            className="w-full bg-[#FAFAFD] pl-10 rtl:pl-4 rtl:pr-10 pr-4 py-3 border border-[#ECE8FD] rounded-2xl text-xs font-semibold focus:outline-none focus:border-[#633BE8] transition-colors"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setSelectedCategory(cat.id);
                playAudioFeedback('tap');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                selectedCategory === cat.id 
                  ? 'bg-[#633BE8] text-white shadow-xs' 
                  : 'bg-[#FAFAFD] text-[#73758C] border border-[#ECE8FD] hover:bg-[#ECE8FD]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Items Grid or Empty State */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <div 
              key={item.id} 
              className="bg-white rounded-3xl overflow-hidden border border-[#ECE8FD] shadow-xs hover:border-[#633BE8]/40 transition-all flex flex-col justify-between hover-card group"
            >
              <div className="p-5 space-y-3">
                {/* Image or Category Placeholder */}
                <div className="h-40 bg-gradient-to-tr from-[#ECE8FD] to-purple-100 rounded-2xl flex items-center justify-center text-4xl overflow-hidden border border-[#633BE8]/10 relative shadow-inner">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <span>🛍️</span>
                  )}
                  {item.badge && (
                    <span className="absolute top-2.5 right-2.5 rtl:right-auto rtl:left-2.5 bg-[#633BE8] text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-xs">
                      {item.badge}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-extrabold text-[#633BE8] bg-[#FAFAFD] px-2.5 py-0.5 rounded-full border border-[#ECE8FD] inline-block">
                    {item.category}
                  </span>
                  <h3 className="font-black text-[#2A2B47] text-base leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#73758C] font-semibold line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="p-5 pt-0 border-t border-[#ECE8FD] mt-auto space-y-3">
                <div className="flex justify-between items-center text-xs font-bold pt-3 text-[#73758C]">
                  <span className="flex items-center gap-1">📍 {item.location}</span>
                  {item.price && <span className="font-black text-[#2A2B47]">{item.price}</span>}
                </div>

                <button
                  onClick={() => {
                    setSelectedItem(item);
                    playAudioFeedback('tap');
                  }}
                  className="w-full py-2.5 bg-[#FAFAFD] hover:bg-[#633BE8] text-[#2A2B47] hover:text-white border border-[#ECE8FD] hover:border-[#633BE8] rounded-xl font-black text-xs transition-all shadow-xs"
                >
                  {lang === 'ar' ? 'عرض التفاصيل والتواصل' : 'View Details & Contact'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Zero Fake Data Clean Empty State */
        <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-[#ECE8FD] space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-[#ECE8FD] text-[#633BE8] flex items-center justify-center text-3xl mx-auto shadow-xs">
            🏪
          </div>
          <h3 className="text-xl font-black text-[#2A2B47]">
            {lang === 'ar' ? 'لا توجد خدمات أو منتجات معروضة حالياً' : 'No Marketplace Items Listed Yet'}
          </h3>
          <p className="text-xs text-[#73758C] font-semibold max-w-md mx-auto leading-relaxed">
            {lang === 'ar' 
              ? 'سيتم إضافة مراكز التأهيل المعتمدة، الأدوات الحسية، والعروض الحصرية لأسر أبطالنا فور نشرها وتوثيقها من قبل إدارة المنصة.' 
              : 'Verified therapy centers, sensory tools, and partner discounts will be published here by platform administration.'}
          </p>
        </div>
      )}

      {/* ============================================================
          ITEM DETAILS MODAL
          ============================================================ */}
      <Modal isOpen={!!selectedItem} onClose={() => setSelectedItem(null)}>
        {selectedItem && (
          <>
            <div className="p-5 sm:p-6 bg-[#ECE8FD] border-b border-[#9C7AF2]/20 flex justify-between items-start shrink-0">
              <div className="space-y-1">
                <span className="text-[10px] font-black text-[#633BE8] bg-white px-2.5 py-0.5 rounded-full shadow-xs">
                  {selectedItem.category}
                </span>
                <h3 className="text-lg font-black text-[#2A2B47]">{selectedItem.title}</h3>
              </div>
              <button 
                onClick={() => setSelectedItem(null)} 
                className="p-1.5 text-[#73758C] hover:text-[#2A2B47] rounded-full transition-colors hover:bg-white/50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div className="bg-[#FAFAFD] p-4 rounded-2xl border border-[#ECE8FD] space-y-2.5 text-xs font-semibold text-[#73758C]">
                <p className="text-[#2A2B47] leading-relaxed font-medium">{selectedItem.description}</p>
                <div className="pt-2 border-t border-[#ECE8FD] flex flex-col gap-1.5 text-[11px]">
                  <span>📍 <strong>{lang === 'ar' ? 'الموقع:' : 'Location:'}</strong> {selectedItem.location}</span>
                  {selectedItem.badge && <span>🏷️ <strong>{lang === 'ar' ? 'العرض:' : 'Offer:'}</strong> {selectedItem.badge}</span>}
                  {selectedItem.contact && <span>📞 <strong>{lang === 'ar' ? 'التواصل:' : 'Contact:'}</strong> {selectedItem.contact}</span>}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="flex-1 py-3 bg-[#FAFAFD] border border-[#ECE8FD] text-[#73758C] font-black rounded-xl text-xs"
                >
                  {lang === 'ar' ? 'إغلاق' : 'Close'}
                </button>
                {selectedItem.contact && (
                  <a
                    href={`tel:${selectedItem.contact}`}
                    className="flex-1 py-3 bg-[#633BE8] hover:bg-[#9C7AF2] text-white text-center font-black rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>{lang === 'ar' ? 'اتصال / حجز 📞' : 'Call / Book 📞'}</span>
                  </a>
                )}
              </div>
            </div>
          </>
        )}
      </Modal>

    </div>
  );
}

export function Billing() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
        Billing & Payments
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0f172a] rounded-2xl p-6 sm:p-8 text-white flex flex-col justify-center">
          <p className="text-sm font-medium text-slate-400 mb-2">Current Month Paid</p>
          <h3 className="text-3xl sm:text-4xl font-bold text-white mb-2">2,450 EGP</h3>
          <p className="text-sm text-emerald-400 font-medium">8 Sessions completed</p>
        </div>

        <div className="bg-[#f8fafc] rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-center relative overflow-hidden">
          <p className="text-sm font-medium text-slate-500 mb-2">Next Scheduled Payment</p>
          <h3 className="text-3xl sm:text-4xl font-bold text-slate-800 mb-2">850 EGP</h3>
          <p className="text-sm text-slate-500 mb-4">Due on Oct 25, 2023</p>
          <button className="self-start px-6 py-2 bg-sky-500 text-white rounded-xl font-semibold hover:bg-sky-600 transition-colors shadow-sm">
            Pay Now
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mt-8">
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-800">Invoice History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500 text-sm">
                <th className="p-4 sm:p-6 font-medium">Invoice #</th>
                <th className="p-4 sm:p-6 font-medium">Date</th>
                <th className="p-4 sm:p-6 font-medium">Amount</th>
                <th className="p-4 sm:p-6 font-medium">Status</th>
                <th className="p-4 sm:p-6 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm text-slate-700">
              {[
                { id: 'INV-2023-010', date: 'Oct 01, 2023', amount: '2,450 EGP', status: 'Paid' },
                { id: 'INV-2023-009', date: 'Sep 01, 2023', amount: '3,200 EGP', status: 'Paid' },
                { id: 'INV-2023-008', date: 'Aug 01, 2023', amount: '3,200 EGP', status: 'Paid' },
              ].map((inv) => (
                <tr key={inv.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                  <td className="p-4 sm:p-6 font-medium">{inv.id}</td>
                  <td className="p-4 sm:p-6 text-slate-500">{inv.date}</td>
                  <td className="p-4 sm:p-6 font-semibold">{inv.amount}</td>
                  <td className="p-4 sm:p-6">
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 font-medium rounded-full text-xs">
                      {inv.status}
                    </span>
                  </td>
                  <td className="p-4 sm:p-6">
                    <button className="text-sky-600 hover:text-sky-700 font-medium flex items-center gap-1">
                      <Download className="w-4 h-4" /> PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function Support() {
  const supportChannels = [
    { title: 'Live Chat', desc: 'Chat with our support team', icon: MessageSquare, color: 'text-blue-500', bg: 'bg-blue-50' },
    { title: 'Call Center', desc: 'Available 24/7 for urgent issues', icon: Phone, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { title: 'Help Center', desc: 'Guides and FAQs', icon: BookOpen, color: 'text-amber-500', bg: 'bg-amber-50' },
    { title: 'Report Issue', desc: 'Submit a ticket', icon: AlertTriangle, color: 'text-rose-500', bg: 'bg-rose-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 rounded-2xl p-8 text-white shadow-lg">
        <h2 className="text-3xl font-bold mb-2">How can we help?</h2>
        <p className="text-slate-300 max-w-lg">Choose a support channel below or search our help center for quick answers.</p>
        
        <div className="mt-6 relative max-w-xl">
          <Search className="w-5 h-5 absolute left-3 top-3.5 text-slate-400" />
          <input type="text" placeholder="Search for help..." className="w-full bg-white/10 border border-white/20 rounded-xl pl-10 pr-4 py-3 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {supportChannels.map((channel, i) => {
          const Icon = channel.icon;
          return (
            <div key={i} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 hover:shadow-md transition-shadow cursor-pointer">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${channel.bg}`}>
                <Icon className={`w-6 h-6 ${channel.color}`} />
              </div>
              <h3 className="font-bold text-slate-800 mb-1">{channel.title}</h3>
              <p className="text-sm text-slate-500">{channel.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Settings() {
  const sharedData = (useSharedData() as any) || {};
  const parentProfile = sharedData.parentProfile || {};
  const setParentProfile = sharedData.setParentProfile || (() => {});
  const children = Array.isArray(sharedData.children) ? sharedData.children : [];
  const updateChild = sharedData.updateChild || (() => {});
  const activeChildId = sharedData.activeChildId || null;
  const { lang } = useLanguage() || { lang: 'en' };
  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [profileData, setProfileData] = useState({
    id: parentProfile?.id || 'parent1',
    fullName: parentProfile?.fullName || (lang === 'ar' ? 'أحمد محمد علي' : 'Ahmed Mohamed Ali'),
    email: parentProfile?.email || 'parent@example.com',
    phone: parentProfile?.phone || '+20 100 123 4567',
    occupation: parentProfile?.occupation || (lang === 'ar' ? 'مهندس كمبيوتر' : 'Software Engineer'),
    city: parentProfile?.city || (lang === 'ar' ? 'القاهرة، مصر' : 'Cairo, Egypt'),
    address: parentProfile?.address || (lang === 'ar' ? 'التجمع الخامس، شارع التسعين' : '90th Street, New Cairo'),
    profilePhoto: parentProfile?.profilePhoto || ''
  });

  const handleSave = () => {
    setParentProfile({ ...parentProfile, ...profileData });
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setProfileData({ ...profileData, profilePhoto: event.target.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in font-sans">
      {/* Profile Header Banner */}
      <div className="bg-gradient-to-r from-[#633BE8] via-[#9C7AF2] to-[#FF6086] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/20 backdrop-blur-md border-2 border-white/40 overflow-hidden flex items-center justify-center text-3xl shrink-0 shadow-lg relative group">
              {profileData.profilePhoto ? (
                <img src={profileData.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="w-12 h-12 text-white" />
              )}
              <label className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-xs font-bold text-white">
                {lang === 'ar' ? 'تغيير' : 'Upload'}
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black">{profileData.fullName}</h1>
              <p className="text-white/90 text-xs sm:text-sm font-medium mt-1">
                💼 {profileData.occupation}
              </p>
              <p className="text-white/80 text-xs font-medium mt-0.5">
                🏠 {profileData.city}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="bg-white text-[#633BE8] hover:bg-[#ECE8FD] px-6 py-3 rounded-2xl font-black text-sm shadow-md transition-all shrink-0"
          >
            {isEditing ? (lang === 'ar' ? 'إلغاء التعديل' : 'Cancel Editing') : (lang === 'ar' ? 'تعديل البروفايل' : 'Edit Profile')}
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="bg-[#70E4BE]/20 border-2 border-[#70E4BE] text-[#2A2B47] px-6 py-4 rounded-2xl font-bold flex items-center gap-3 animate-fade-in shadow-sm">
          <Check className="w-6 h-6 text-emerald-600" />
          <span>{lang === 'ar' ? 'تم حفظ التعديلات بنجاح!' : 'Profile changes saved successfully!'}</span>
        </div>
      )}

      {/* Main Profile Fields */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#ECE8FD] shadow-xs space-y-6">
        <h2 className="text-xl font-extrabold text-[#2A2B47] flex items-center gap-2 border-b border-[#ECE8FD] pb-4">
          <User className="w-6 h-6 text-[#633BE8]" />
          {lang === 'ar' ? 'بيانات ولي الأمر الوظيفية ومكان السكن' : 'Parent Profile & Contact Information'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-extrabold text-[#2A2B47] mb-2">
              {lang === 'ar' ? 'الاسم بالكامل' : 'Full Name'}
            </label>
            <input
              type="text"
              disabled={!isEditing}
              value={profileData.fullName}
              onChange={e => setProfileData({ ...profileData, fullName: e.target.value })}
              className="w-full p-3.5 border border-slate-200 rounded-2xl bg-[#FAFAFD] text-sm font-semibold focus:border-[#633BE8] focus:bg-white transition-all disabled:opacity-85"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#2A2B47] mb-2">
              {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
            </label>
            <input
              type="email"
              disabled={!isEditing}
              value={profileData.email}
              onChange={e => setProfileData({ ...profileData, email: e.target.value })}
              className="w-full p-3.5 border border-slate-200 rounded-2xl bg-[#FAFAFD] text-sm font-semibold focus:border-[#633BE8] focus:bg-white transition-all disabled:opacity-85"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#2A2B47] mb-2">
              {lang === 'ar' ? 'رقم الهاتف المحمول' : 'Phone Number'}
            </label>
            <input
              type="text"
              disabled={!isEditing}
              value={profileData.phone}
              onChange={e => setProfileData({ ...profileData, phone: e.target.value })}
              className="w-full p-3.5 border border-slate-200 rounded-2xl bg-[#FAFAFD] text-sm font-semibold focus:border-[#633BE8] focus:bg-white transition-all disabled:opacity-85"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#2A2B47] mb-2">
              {lang === 'ar' ? 'الوظيفة / المسمى الوظيفي' : 'Occupation / Job Title'}
            </label>
            <input
              type="text"
              disabled={!isEditing}
              value={profileData.occupation}
              onChange={e => setProfileData({ ...profileData, occupation: e.target.value })}
              className="w-full p-3.5 border border-slate-200 rounded-2xl bg-[#FAFAFD] text-sm font-semibold focus:border-[#633BE8] focus:bg-white transition-all disabled:opacity-85"
              placeholder={lang === 'ar' ? 'مثال: مهندس كمبيوتر / معلم' : 'e.g. Software Engineer / Teacher'}
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#2A2B47] mb-2">
              {lang === 'ar' ? 'السكن / المدينة' : 'Residence / City'}
            </label>
            <input
              type="text"
              disabled={!isEditing}
              value={profileData.city}
              onChange={e => setProfileData({ ...profileData, city: e.target.value })}
              className="w-full p-3.5 border border-slate-200 rounded-2xl bg-[#FAFAFD] text-sm font-semibold focus:border-[#633BE8] focus:bg-white transition-all disabled:opacity-85"
              placeholder={lang === 'ar' ? 'مثال: القاهرة، مصر' : 'e.g. Cairo, Egypt'}
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#2A2B47] mb-2">
              {lang === 'ar' ? 'العنوان التفصيلي' : 'Detailed Address'}
            </label>
            <input
              type="text"
              disabled={!isEditing}
              value={profileData.address}
              onChange={e => setProfileData({ ...profileData, address: e.target.value })}
              className="w-full p-3.5 border border-slate-200 rounded-2xl bg-[#FAFAFD] text-sm font-semibold focus:border-[#633BE8] focus:bg-white transition-all disabled:opacity-85"
              placeholder={lang === 'ar' ? 'مثال: التجمع الخامس، شارع التسعين' : 'e.g. 90th Street, New Cairo'}
            />
          </div>
        </div>

        {isEditing && (
          <div className="pt-4 border-t border-[#ECE8FD] flex justify-end gap-3">
            <button
              onClick={() => setIsEditing(false)}
              className="px-6 py-3 rounded-2xl bg-slate-100 text-[#73758C] font-bold text-sm hover:bg-slate-200"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              onClick={handleSave}
              className="px-8 py-3 rounded-2xl bg-[#633BE8] text-white font-black text-sm shadow-md hover:bg-[#9C7AF2] transition-colors"
            >
              {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
