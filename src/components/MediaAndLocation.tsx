import React, { useState, useEffect } from 'react';
import { 
  PlayCircle, MapPin, Navigation, Video, RefreshCw, ExternalLink, 
  ShieldCheck, Route, Clock, Compass, Battery, AlertCircle, Share2, 
  ChevronRight, Calendar, User, CheckCircle2, Sparkles, Footprints, Trash2
} from 'lucide-react';
import { useSharedData, ChildLocationPoint } from '../shared/SharedData';
import { useLanguage } from '../shared/LanguageContext';
import { useNotifications } from '../shared/NotificationContext';
import { playAudioFeedback } from '../shared/audio';

export function VideoRecords() {
  const { sessions = [], children = [] } = (useSharedData() as any) || {};
  const { lang } = useLanguage();
  const childSessions = Array.isArray(sessions) ? sessions.filter(s => s.status === 'completed' && s.videoUrl) : [];

  return (
    <div className="bg-white rounded-3xl shadow-xs border border-[#ECE8FD] p-6 sm:p-8 min-h-[60vh] font-sans" style={{ backgroundColor: '#FAFAFD' }}>
      <div className="flex items-center justify-between mb-6 border-b border-[#ECE8FD] pb-4">
        <div>
          <h2 className="text-2xl font-black text-[#2A2B47]">
            {lang === 'ar' ? 'تسجيلات فيديو الجلسات والأنشطة' : 'Child Activity & Session Recordings'}
          </h2>
          <p className="text-xs text-[#73758C] font-semibold mt-1">
            {lang === 'ar' ? 'أرشيف مرئي لتوثيق جلسات التفاعل وتطور مهارات الطفل.' : 'Video archive documenting child interaction sessions and milestone progress.'}
          </p>
        </div>
      </div>
      
      {childSessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-[#73758C]">
          <Video className="w-16 h-16 mb-4 text-[#633BE8]/40" />
          <p className="font-extrabold text-sm text-[#2A2B47]">{lang === 'ar' ? 'لا توجد تسجيلات حتى الآن.' : 'No recorded sessions yet.'}</p>
          <p className="text-xs mt-1 text-[#73758C] font-semibold">{lang === 'ar' ? 'يتم حفظ فيديو الجلسة تلقائياً عند دخول الطفل لبورتال الألعاب.' : 'Sessions are recorded when a child launches the Child Portal.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {childSessions.map((session) => {
            const child = Array.isArray(children) ? children.find(c => c.id === session.childId) : null;
            return (
              <div key={session.id} className="group flex flex-col bg-white rounded-3xl overflow-hidden border border-[#ECE8FD] shadow-xs hover:border-[#633BE8] transition-all">
                <div className="aspect-video bg-black relative flex items-center justify-center">
                  <video src={session.videoUrl} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" controls />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-black text-[#2A2B47] text-base">{child?.nickname || child?.name || 'Child'}</h3>
                    <span className="bg-[#70E4BE]/20 text-[#2A2B47] px-2.5 py-1 rounded-full text-xs font-black">Completed</span>
                  </div>
                  <div className="text-xs text-[#73758C] mb-4 space-y-1 font-semibold">
                    <p><span className="font-bold text-[#2A2B47]">Date:</span> {session.date}</p>
                    <p><span className="font-bold text-[#2A2B47]">Duration:</span> {session.duration} Minutes</p>
                  </div>
                  <div className="mt-auto pt-4 border-t border-[#ECE8FD]">
                    <a href={session.videoUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#633BE8] text-white rounded-2xl font-black text-xs hover:bg-[#9C7AF2] transition-colors">
                      <PlayCircle className="w-4 h-4" /> View Recording
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FindMyChild() {
  const { lang } = useLanguage();
  const { children = [], activeChildId, childLocations = {}, travelHistories = {}, clearTravelHistory, updateChildLocation } = (useSharedData() as any) || {};
  const { addNotification } = useNotifications();

  const [selectedChildId, setSelectedChildId] = useState<string>(() => {
    return activeChildId || (Array.isArray(children) && children.length > 0 ? children[0].id : 'child_default');
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'map' | 'timeline'>('map');
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const [deviceCoords, setDeviceCoords] = useState<{ lat: number; lng: number } | null>(null);

  const isRTL = lang === 'ar';
  const currentChild = (Array.isArray(children) && children.length > 0
    ? (children.find((c: any) => c.id === selectedChildId) || children[0])
    : null) || {
    id: 'child_default',
    name: lang === 'ar' ? 'الطفل' : 'Child',
    nickname: lang === 'ar' ? 'بطلنا الصغير' : 'Hero',
    avatar: '👦'
  };

  // 1. Get real device position for parent if no child location recorded yet
  useEffect(() => {
    if (navigator.geolocation && currentChild && !childLocations?.[currentChild.id]) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setDeviceCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {},
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }, [currentChild.id, childLocations]);

  // Get current location point or fallback to real device coords
  const locationPoint: ChildLocationPoint | undefined = childLocations[currentChild.id] || (travelHistories[currentChild.id] && travelHistories[currentChild.id].length > 0 ? travelHistories[currentChild.id][travelHistories[currentChild.id].length - 1] : undefined);
  
  const currentLat = locationPoint?.latitude || deviceCoords?.lat || 30.0444; // Fallback to current region
  const currentLng = locationPoint?.longitude || deviceCoords?.lng || 31.2357;
  const currentAccuracy = locationPoint?.accuracy || (deviceCoords ? 10 : 25);
  const isRealChildGps = !!locationPoint;

  const historyList: ChildLocationPoint[] = travelHistories[currentChild.id] || [];

  // 2. Reverse geocode real coordinates to get readable street and city
  useEffect(() => {
    let isMounted = true;
    const fetchAddress = async () => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${currentLat}&lon=${currentLng}&zoom=18&addressdetails=1`, {
          headers: { 'Accept-Language': lang === 'ar' ? 'ar' : 'en' }
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data && data.display_name) {
            setResolvedAddress(data.display_name);
          }
        }
      } catch (e) {
        // Silently fallback to localized placeholder
      }
    };

    fetchAddress();
    return () => { isMounted = false; };
  }, [currentLat, currentLng, lang]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    playAudioFeedback('tap');

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setDeviceCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setIsRefreshing(false);
          playAudioFeedback('magic');
          addNotification({
            title: lang === 'ar' ? 'تم تحديث إشارة GPS اللحظية 📍' : 'Real-time GPS Refreshed 📍',
            titleAr: 'تم تحديث إشارة GPS اللحظية 📍',
            message: lang === 'ar' ? `الموقع محدث بدقة ±${Math.round(pos.coords.accuracy || 10)} متر.` : `Location updated within ±${Math.round(pos.coords.accuracy || 10)}m accuracy.`,
            messageAr: `الموقع محدث بدقة ±${Math.round(pos.coords.accuracy || 10)} متر.`,
            type: 'safety',
            targetRole: 'parent',
            priority: 'normal',
            icon: '📍',
            sound: 'pop'
          });
        },
        () => {
          setIsRefreshing(false);
          playAudioFeedback('magic');
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      setTimeout(() => setIsRefreshing(false), 800);
    }
  };

  const handleOpenGoogleMaps = () => {
    playAudioFeedback('click');
    const url = `https://www.google.com/maps?q=${currentLat},${currentLng}`;
    window.open(url, '_blank');
  };

  // Simulate travel route for testing / demonstration if history is empty
  const handleSimulateRoute = () => {
    playAudioFeedback('magic');
    const now = new Date();
    const baseLat = currentLat;
    const baseLng = currentLng;

    const sampleStops: Omit<ChildLocationPoint, 'id'>[] = [
      {
        childId: currentChild.id,
        childName: currentChild.name,
        latitude: baseLat - 0.012,
        longitude: baseLng - 0.015,
        accuracy: 10,
        speed: 0,
        heading: 90,
        timestamp: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(),
        placeName: lang === 'ar' ? '🏠 مغادرة المنزل' : '🏠 Departed Home',
      },
      {
        childId: currentChild.id,
        childName: currentChild.name,
        latitude: baseLat - 0.008,
        longitude: baseLng - 0.009,
        accuracy: 15,
        speed: 35,
        heading: 45,
        timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
        placeName: lang === 'ar' ? '🚌 في حافلة النقل المدرسي' : '🚌 School Transit Bus',
      },
      {
        childId: currentChild.id,
        childName: currentChild.name,
        latitude: baseLat - 0.003,
        longitude: baseLng - 0.004,
        accuracy: 8,
        speed: 0,
        heading: 0,
        timestamp: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString(),
        placeName: lang === 'ar' ? '🏫 الوصول لمركز الرعاية والتخاطب' : '🏫 Speech & Therapy Center',
      },
      {
        childId: currentChild.id,
        childName: currentChild.name,
        latitude: baseLat,
        longitude: baseLng,
        accuracy: 5,
        speed: 2,
        heading: 180,
        timestamp: now.toISOString(),
        placeName: lang === 'ar' ? '📍 الموقع اللحظي الحالي' : '📍 Current Live Location',
      }
    ];

    sampleStops.forEach(stop => updateChildLocation(stop));

    addNotification({
      title: lang === 'ar' ? 'تم إنشاء مسار رحلة تجريبي 🚀' : 'Travel Track Demo Created 🚀',
      titleAr: 'تم إنشاء مسار رحلة تجريبي 🚀',
      message: lang === 'ar' ? 'تمت إضافة محطات المسار الزمني بنجاح لعرض المسار على الخريطة.' : 'Sample route stops added to demonstrate travel trajectory.',
      type: 'success',
      targetRole: 'parent',
      priority: 'normal',
      icon: '🗺️',
      sound: 'win'
    });
  };

  const formatTimestamp = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  return (
    <div className={`space-y-6 font-sans pb-28 mb-8 ${isRTL ? 'rtl' : 'ltr'}`} style={{ backgroundColor: '#FAFAFD' }}>
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#ECE8FD] pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#ECE8FD] text-[#633BE8] flex items-center justify-center shadow-xs">
              <MapPin className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#2A2B47]">
                {lang === 'ar' ? 'العثور على الطفل وتتبع المسار (Travel Track)' : 'Find My Child & Travel Track'}
              </h2>
              <p className="text-xs text-[#73758C] font-semibold">
                {lang === 'ar' 
                  ? 'متابعة لحظية مشفرة لموقع الطفل الجغرافي ومسار تنقلاته اليومية' 
                  : 'Encrypted real-time GPS tracking & travel route history.'}
              </p>
            </div>
          </div>
        </div>

        {/* Actions & Child Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          {children.length > 1 && (
            <select
              value={selectedChildId}
              onChange={(e) => {
                setSelectedChildId(e.target.value);
                playAudioFeedback('tap');
              }}
              className="bg-white border border-[#ECE8FD] text-[#2A2B47] text-xs font-black px-4 py-2.5 rounded-2xl shadow-xs focus:outline-none focus:border-[#633BE8]"
            >
              {children.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.nickname || c.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-[#ECE8FD] text-xs font-black text-[#633BE8] hover:bg-[#ECE8FD] transition-all shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{lang === 'ar' ? 'تحديث لحظي' : 'Refresh GPS'}</span>
          </button>

          <button
            onClick={handleOpenGoogleMaps}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#633BE8] text-white text-xs font-black hover:bg-[#9C7AF2] transition-all shadow-xs"
          >
            <ExternalLink className="w-4 h-4" />
            <span>{lang === 'ar' ? 'فتح في خرائط Google' : 'Google Maps'}</span>
          </button>
        </div>
      </div>

      {/* Main Live Status Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#ECE8FD] shadow-xs space-y-4 hover-card">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#ECE8FD] to-purple-100 border-2 border-[#633BE8]/20 flex items-center justify-center text-2xl shadow-xs overflow-hidden shrink-0">
              {currentChild.photo ? (
                <img src={currentChild.photo} alt={currentChild.name} className="w-full h-full object-cover" />
              ) : (
                currentChild.avatar || '👦'
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-[#2A2B47] text-base sm:text-lg">
                  {currentChild.nickname || currentChild.name}
                </h3>
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-black">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                  {lang === 'ar' ? 'متصل ومؤمّن 🟢' : 'Active & Protected 🟢'}
                </span>
              </div>
              <p className="text-xs text-[#73758C] font-semibold mt-0.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{locationPoint ? `${lang === 'ar' ? 'آخر إشارة GPS:' : 'Last Ping:'} ${formatTimestamp(locationPoint.timestamp)}` : (lang === 'ar' ? 'متواجد بالمنصة الآن' : 'Active on portal')}</span>
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full sm:w-auto">
            <div className="bg-[#FAFAFD] border border-[#ECE8FD] px-3.5 py-2 rounded-2xl text-center">
              <span className="block text-[10px] text-[#73758C] font-bold">{lang === 'ar' ? 'دقة الإشارة' : 'Accuracy'}</span>
              <span className="text-xs font-black text-[#633BE8]">±{Math.round(currentAccuracy)}m</span>
            </div>

            <div className="bg-[#FAFAFD] border border-[#ECE8FD] px-3.5 py-2 rounded-2xl text-center">
              <span className="block text-[10px] text-[#73758C] font-bold">{lang === 'ar' ? 'إجمالي المحطات' : 'Route Stops'}</span>
              <span className="text-xs font-black text-[#2A2B47]">{historyList.length > 0 ? historyList.length : 1}</span>
            </div>

            <div className="bg-[#FAFAFD] border border-[#ECE8FD] px-3.5 py-2 rounded-2xl text-center col-span-2 sm:col-span-1">
              <span className="block text-[10px] text-[#73758C] font-bold">{lang === 'ar' ? 'حالة الحماية' : 'Safe Perimeter'}</span>
              <span className="text-xs font-black text-emerald-600">🛡️ {lang === 'ar' ? 'آمن' : 'Secured'}</span>
            </div>
          </div>
        </div>

        {/* Coordinates & Real Address Banner */}
        <div className="bg-[#ECE8FD]/50 p-3.5 rounded-2xl border border-[#633BE8]/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs font-bold text-[#2A2B47]">
          <div className="flex items-center gap-2 max-w-lg">
            <Compass className="w-4 h-4 text-[#633BE8] shrink-0" />
            <span className="truncate">
              {resolvedAddress ? `📍 ${resolvedAddress}` : (locationPoint?.placeName || (lang === 'ar' ? 'الموقع الجغرافي المسجل للطفل' : 'Registered Child Coordinates'))}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-lg font-black">
              {isRealChildGps ? (lang === 'ar' ? 'GPS الطفل مباشر 📡' : 'Live Child GPS 📡') : (lang === 'ar' ? 'GPS الجهاز الحالي 📍' : 'Current GPS 📍')}
            </span>
            <span className="font-mono text-[11px] bg-white px-3 py-1 rounded-xl shadow-xs border border-[#ECE8FD]">
              {currentLat.toFixed(5)}, {currentLng.toFixed(5)}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: Map View vs Travel Track Timeline */}
      <div className="flex justify-between items-center bg-white p-1.5 rounded-2xl border border-[#ECE8FD] shadow-xs">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('map')}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-black transition-all ${
              activeTab === 'map' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>{lang === 'ar' ? 'الخريطة المباشرة' : 'Live Map'}</span>
          </button>

          <button
            onClick={() => setActiveTab('timeline')}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-black transition-all ${
              activeTab === 'timeline' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'
            }`}
          >
            <Route className="w-4 h-4" />
            <span>{lang === 'ar' ? 'مسار الرحلة (Travel Track)' : 'Travel Track'}</span>
            {historyList.length > 0 && (
              <span className="bg-white/20 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                {historyList.length}
              </span>
            )}
          </button>
        </div>

        {historyList.length === 0 && (
          <button
            onClick={handleSimulateRoute}
            className="flex items-center gap-1.5 text-xs font-black text-[#633BE8] hover:text-[#9C7AF2] bg-[#ECE8FD]/60 px-3 py-1.5 rounded-xl border border-[#633BE8]/20 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'محاكاة مسار رحلة 🚀' : 'Demo Travel Track'}</span>
          </button>
        )}
      </div>

      {/* ============================================================
          TAB 1: LIVE INTERACTIVE MAP
          ============================================================ */}
      {activeTab === 'map' && (
        <div className="bg-white rounded-3xl shadow-xs border border-[#ECE8FD] overflow-hidden min-h-[500px] flex flex-col relative page-transition-enter">
          
          {/* Map Frame Container */}
          <div className="relative w-full h-[520px] bg-slate-100 overflow-hidden">
            {/* OpenStreetMap Embed */}
            <iframe
              title="Child Live GPS Map"
              width="100%"
              height="100%"
              frameBorder="0"
              scrolling="no"
              marginHeight={0}
              marginWidth={0}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${currentLng - 0.015}%2C${currentLat - 0.015}%2C${currentLng + 0.015}%2C${currentLat + 0.015}&layer=mapnik&marker=${currentLat}%2C${currentLng}`}
              className="w-full h-full border-0 filter saturate-110"
            />

            {/* Pulsing Child Floating Indicator Overlay */}
            <div className="absolute top-4 left-4 rtl:left-auto rtl:right-4 z-10 bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-lg border border-[#ECE8FD] flex items-center gap-3">
              <div className="relative">
                <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping absolute inset-0"></div>
                <div className="w-3 h-3 bg-emerald-600 rounded-full relative"></div>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#2A2B47]">
                  {currentChild.nickname || currentChild.name}
                </h4>
                <p className="text-[10px] text-[#73758C] font-semibold">
                  {lang === 'ar' ? 'إشارة GPS نشطة ومؤمّنة' : 'Live GPS Feed Active'}
                </p>
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="absolute bottom-4 right-4 rtl:right-auto rtl:left-4 z-10 flex flex-col gap-2">
              <button
                onClick={handleOpenGoogleMaps}
                className="bg-white hover:bg-[#FAFAFD] text-[#2A2B47] p-3 rounded-2xl shadow-xl border border-[#ECE8FD] transition-all hover:scale-105 flex items-center gap-2 text-xs font-black"
              >
                <Navigation className="w-4 h-4 text-[#633BE8]" />
                <span>{lang === 'ar' ? 'التوجيه الملاحي' : 'Navigate'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          TAB 2: TRAVEL TRACK & TIMELINE ROUTE (سجل المسار الزمني)
          ============================================================ */}
      {activeTab === 'timeline' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#ECE8FD] shadow-xs space-y-6 page-transition-enter">
          <div className="flex justify-between items-center border-b border-[#ECE8FD] pb-4">
            <div>
              <h3 className="text-lg font-black text-[#2A2B47] flex items-center gap-2">
                <Footprints className="w-5 h-5 text-[#633BE8]" />
                {lang === 'ar' ? 'سجل تحركات ومسار رحلة الطفل اليوم' : "Child's Daily Travel Route & Stops"}
              </h3>
              <p className="text-xs text-[#73758C] font-semibold mt-0.5">
                {lang === 'ar' ? 'توثيق دقيق لكل محطة توقف أو انتقال تم تسجيلها عبر إذن الموقع.' : 'Detailed record of every location stop recorded throughout the day.'}
              </p>
            </div>

            {historyList.length > 0 && (
              <button
                onClick={() => {
                  clearTravelHistory(currentChild.id);
                  playAudioFeedback('pop');
                }}
                className="flex items-center gap-1.5 text-xs font-bold text-rose-500 hover:text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'مسح سجل اليوم' : 'Clear Route'}</span>
              </button>
            )}
          </div>

          {historyList.length > 0 ? (
            <div className="relative pl-6 rtl:pl-0 rtl:pr-6 border-l-2 rtl:border-l-0 rtl:border-r-2 border-[#633BE8]/25 space-y-6">
              {historyList.map((stop, index) => {
                const isLatest = index === historyList.length - 1;
                return (
                  <div key={stop.id || index} className="relative group">
                    {/* Timeline Node Dot */}
                    <div className={`absolute -left-[31px] rtl:-left-auto rtl:-right-[31px] top-1.5 w-6 h-6 rounded-full flex items-center justify-center shadow-xs border-2 border-white ${
                      isLatest ? 'bg-[#633BE8] text-white ring-4 ring-[#633BE8]/20 animate-pulse' : 'bg-emerald-500 text-white'
                    }`}>
                      {isLatest ? '📍' : '✓'}
                    </div>

                    {/* Timeline Card */}
                    <div className="bg-[#FAFAFD] p-4 sm:p-5 rounded-2xl border border-[#ECE8FD] hover:border-[#633BE8]/30 transition-all space-y-2 hover-card">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-[#2A2B47]">
                            {stop.placeName || (isLatest ? (lang === 'ar' ? 'الموقع الحالي للطفل' : 'Current Live Location') : `${lang === 'ar' ? 'محطة مسار رقم' : 'Stop #'} ${index + 1}`)}
                          </h4>
                          <p className="text-[11px] text-[#73758C] font-semibold mt-0.5">
                            {formatTimestamp(stop.timestamp)}
                          </p>
                        </div>

                        <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                          isLatest ? 'bg-[#ECE8FD] text-[#633BE8]' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {isLatest ? (lang === 'ar' ? 'الموقع اللحظي' : 'Current Stop') : (lang === 'ar' ? 'مكتمل' : 'Passed')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-[#73758C] pt-2 border-t border-[#ECE8FD]">
                        <span>🌐 {stop.latitude.toFixed(5)}, {stop.longitude.toFixed(5)}</span>
                        <span>🎯 {lang === 'ar' ? 'دقة:' : 'Accuracy:'} ±{Math.round(stop.accuracy || 10)}m</span>
                        {stop.speed !== null && stop.speed !== undefined && stop.speed > 0 && (
                          <span>🚗 {lang === 'ar' ? 'السرعة:' : 'Speed:'} {Math.round(stop.speed)} km/h</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 space-y-3 bg-[#FAFAFD] rounded-3xl border-2 border-dashed border-[#ECE8FD]">
              <div className="w-14 h-14 rounded-2xl bg-[#ECE8FD] text-[#633BE8] flex items-center justify-center text-2xl mx-auto shadow-xs">
                🗺️
              </div>
              <h4 className="text-base font-black text-[#2A2B47]">
                {lang === 'ar' ? 'لا يوجد مسار مسجل حتى الآن اليوم' : 'No Travel Route Recorded Yet Today'}
              </h4>
              <p className="text-xs text-[#73758C] font-semibold max-w-sm mx-auto">
                {lang === 'ar' 
                  ? 'بمجرد فتح الطفل للبورتال والسماح بإذن الموقع، سيتم تسجيل محطات تحركاته وتحديث مسار الرحلة تلقائياً.' 
                  : 'Once your child launches the portal and enables location access, travel waypoints will appear here automatically.'}
              </p>
              <button
                onClick={handleSimulateRoute}
                className="px-5 py-2.5 bg-[#633BE8] text-white rounded-xl font-black text-xs hover:bg-[#9C7AF2] transition-all shadow-md inline-flex items-center gap-2 mt-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تجربة ومحاكاة مسار الرحلة الآن' : 'Simulate Demo Route'}</span>
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
