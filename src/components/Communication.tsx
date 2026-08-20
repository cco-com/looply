import React, { useState, useEffect } from 'react';
import { 
  Send, Search, Users, MessageSquare, HelpCircle, Heart, MessageCircle, 
  CornerDownRight, Plus, X, Trash2, Tag, Clock, Share2, Sparkles, Filter, 
  AlertCircle, CheckCircle2, User
} from 'lucide-react';
import { useSharedData } from '../shared/SharedData';
import { useLanguage } from '../shared/LanguageContext';
import { useNotifications } from '../shared/NotificationContext';
import { supabase } from '../lib/supabase';
import { playAudioFeedback } from '../shared/audio';
import { Modal } from './Modal';

export interface CommunityReply {
  id: string;
  post_id: string;
  parent_id?: string;
  parent_reply_id?: string | null;
  author_name: string;
  author_avatar?: string;
  author_role?: string;
  content: string;
  likes_count: number;
  liked_by?: string[];
  created_at: string;
}

export interface CommunityPost {
  id: string;
  parent_id?: string;
  author_name: string;
  author_avatar?: string;
  author_role?: string;
  title: string;
  content: string;
  category: string;
  likes_count: number;
  liked_by?: string[];
  created_at: string;
  replies?: CommunityReply[];
}

export function CommunityMessages() {
  const { parentProfile } = useSharedData() as any;
  const { lang } = useLanguage();
  const { addNotification } = useNotifications();

  const [activeTab, setActiveTab] = useState<'community' | 'help' | 'messages'>('community');
  const [activeChatIndex, setActiveChatIndex] = useState(0);

  // Community Posts & Replies State (Zero Fake Data)
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Post Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState(lang === 'ar' ? 'الكلام والتواصل' : 'Speech & Language');
  const [newContent, setNewContent] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);

  // Active Expanded Replies (post_id -> boolean)
  const [expandedReplies, setExpandedReplies] = useState<{ [postId: string]: boolean }>({});

  // Replying state (post_id -> draft content)
  const [replyDrafts, setReplyDrafts] = useState<{ [postId: string]: string }>({});
  
  // Nested Reply target (post_id -> { replyId: string, authorName: string } | null)
  const [nestedReplyTarget, setNestedReplyTarget] = useState<{ [postId: string]: { replyId: string; authorName: string } | null }>({});

  const isRTL = lang === 'ar';

  const categories = [
    { id: 'all', label: lang === 'ar' ? '🌟 كل النقاشات' : '🌟 All Discussions' },
    { id: 'speech', label: lang === 'ar' ? '🗣️ الكلام والتواصل' : '🗣️ Speech & Language' },
    { id: 'token', label: lang === 'ar' ? '⭐ لوحات التعزيز والسلوك' : '⭐ Token Boards & Behavior' },
    { id: 'daily', label: lang === 'ar' ? '🏠 الروتين اليومي والرعاية' : '🏠 Daily Routine & Care' },
    { id: 'sensory', label: lang === 'ar' ? '🧠 المهارات الحسية والحركية' : '🧠 Sensory & Motor Skills' },
    { id: 'stories', label: lang === 'ar' ? '🏆 قصص نجاح وتجارب' : '🏆 Success Stories' },
    { id: 'questions', label: lang === 'ar' ? '❓ استفسارات ودعم الأهل' : '❓ Questions & Support' },
  ];

  // 1. Fetch Real Posts & Replies from Supabase
  const fetchCommunityData = async () => {
    setLoadingPosts(true);
    try {
      // Fetch posts
      const { data: postsData, error: postsError } = await supabase
        .from('community_posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (postsError) {
        console.warn('Supabase community_posts fetch error or table not created yet:', postsError.message);
        // Fallback to local storage
        const saved = localStorage.getItem('looply_community_posts');
        if (saved) {
          try { setPosts(JSON.parse(saved)); } catch (e) {}
        }
        return;
      }

      // Fetch replies
      const { data: repliesData, error: repliesError } = await supabase
        .from('community_replies')
        .select('*')
        .order('created_at', { ascending: true });

      if (!repliesError && repliesData) {
        const postsWithReplies = (postsData || []).map((post: any) => ({
          ...post,
          replies: repliesData.filter((r: any) => r.post_id === post.id)
        }));
        setPosts(postsWithReplies);
        localStorage.setItem('looply_community_posts', JSON.stringify(postsWithReplies));
      } else {
        setPosts(postsData || []);
        localStorage.setItem('looply_community_posts', JSON.stringify(postsData || []));
      }
    } catch (err) {
      console.warn('Failed to load community data:', err);
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchCommunityData();
  }, []);

  // 2. Create Post Handler
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    setSubmittingPost(true);
    const authorName = parentProfile?.fullName || (lang === 'ar' ? 'ولي أمر متميز' : 'Parent Member');
    const authorAvatar = parentProfile?.profilePhoto || null;
    const authorRole = lang === 'ar' ? 'ولي أمر 🌟' : 'Parent 🌟';

    const newPostObj: CommunityPost = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      parent_id: parentProfile?.id,
      author_name: authorName,
      author_avatar: authorAvatar,
      author_role: authorRole,
      title: newTitle.trim(),
      content: newContent.trim(),
      category: newCategory,
      likes_count: 0,
      liked_by: [],
      created_at: new Date().toISOString(),
      replies: []
    };

    // Optimistic Update
    const updatedPosts = [newPostObj, ...posts];
    setPosts(updatedPosts);
    localStorage.setItem('looply_community_posts', JSON.stringify(updatedPosts));

    // Try Supabase insert
    try {
      await supabase.from('community_posts').insert([{
        id: newPostObj.id,
        parent_id: parentProfile?.id || null,
        author_name: authorName,
        author_avatar: authorAvatar,
        author_role: authorRole,
        title: newTitle.trim(),
        content: newContent.trim(),
        category: newCategory,
        likes_count: 0,
        liked_by: []
      }]);
    } catch (err) {
      console.warn('Could not sync post to remote Supabase:', err);
    }

    playAudioFeedback('magic');
    addNotification({
      title: lang === 'ar' ? 'تم نشر موضوعك بنجاح! 🚀' : 'Post Published Successfully! 🚀',
      titleAr: 'تم نشر موضوعك بنجاح! 🚀',
      message: lang === 'ar' ? 'مشاركتك متاحة الآن لجميع أسر مجتمع Looply.' : 'Your post is now visible to the Looply parent community.',
      messageAr: 'مشاركتك متاحة الآن لجميع أسر مجتمع Looply.',
      type: 'success',
      targetRole: 'parent',
      priority: 'normal',
      icon: '💬',
      sound: 'success'
    });

    setShowCreateModal(false);
    setNewTitle('');
    setNewContent('');
    setSubmittingPost(false);
  };

  // 3. Like Post Handler
  const handleLikePost = async (postId: string) => {
    playAudioFeedback('tap');
    const myId = parentProfile?.id || 'guest_user';

    const updated = posts.map(p => {
      if (p.id === postId) {
        const likedBy = p.liked_by || [];
        const isLiked = likedBy.includes(myId);
        const nextLikedBy = isLiked ? likedBy.filter(id => id !== myId) : [...likedBy, myId];
        const nextCount = isLiked ? Math.max(0, (p.likes_count || 1) - 1) : (p.likes_count || 0) + 1;
        return {
          ...p,
          likes_count: nextCount,
          liked_by: nextLikedBy
        };
      }
      return p;
    });

    setPosts(updated);
    localStorage.setItem('looply_community_posts', JSON.stringify(updated));

    const targetPost = updated.find(p => p.id === postId);
    if (targetPost) {
      try {
        await supabase
          .from('community_posts')
          .update({ likes_count: targetPost.likes_count, liked_by: targetPost.liked_by })
          .eq('id', postId);
      } catch (err) {
        console.warn('Failed to sync like:', err);
      }
    }
  };

  // 4. Send Reply / Comment (Top-level or Nested Facebook/TikTok style)
  const handleSendReply = async (postId: string) => {
    const draft = replyDrafts[postId]?.trim();
    if (!draft) return;

    const targetNested = nestedReplyTarget[postId];
    const authorName = parentProfile?.fullName || (lang === 'ar' ? 'ولي أمر' : 'Parent');
    const authorAvatar = parentProfile?.profilePhoto || null;
    const authorRole = lang === 'ar' ? 'ولي أمر 🌟' : 'Parent 🌟';

    const newReplyObj: CommunityReply = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      post_id: postId,
      parent_id: parentProfile?.id,
      parent_reply_id: targetNested ? targetNested.replyId : null,
      author_name: authorName,
      author_avatar: authorAvatar,
      author_role: authorRole,
      content: targetNested ? `@${targetNested.authorName} ${draft}` : draft,
      likes_count: 0,
      liked_by: [],
      created_at: new Date().toISOString()
    };

    // Optimistic Update
    const updated = posts.map(p => {
      if (p.id === postId) {
        const existingReplies = p.replies || [];
        return {
          ...p,
          replies: [...existingReplies, newReplyObj]
        };
      }
      return p;
    });

    setPosts(updated);
    localStorage.setItem('looply_community_posts', JSON.stringify(updated));

    // Clear draft & nested target
    setReplyDrafts(prev => ({ ...prev, [postId]: '' }));
    setNestedReplyTarget(prev => ({ ...prev, [postId]: null }));
    setExpandedReplies(prev => ({ ...prev, [postId]: true }));

    playAudioFeedback('pop');

    // Sync to Supabase
    try {
      await supabase.from('community_replies').insert([{
        id: newReplyObj.id,
        post_id: postId,
        parent_id: parentProfile?.id || null,
        parent_reply_id: newReplyObj.parent_reply_id,
        author_name: authorName,
        author_avatar: authorAvatar,
        author_role: authorRole,
        content: newReplyObj.content,
        likes_count: 0,
        liked_by: []
      }]);
    } catch (err) {
      console.warn('Could not sync reply to remote Supabase:', err);
    }
  };

  // 5. Like Reply Handler
  const handleLikeReply = async (postId: string, replyId: string) => {
    playAudioFeedback('tap');
    const myId = parentProfile?.id || 'guest_user';

    const updated = posts.map(p => {
      if (p.id === postId) {
        const replies = (p.replies || []).map(r => {
          if (r.id === replyId) {
            const likedBy = r.liked_by || [];
            const isLiked = likedBy.includes(myId);
            const nextLikedBy = isLiked ? likedBy.filter(id => id !== myId) : [...likedBy, myId];
            const nextCount = isLiked ? Math.max(0, (r.likes_count || 1) - 1) : (r.likes_count || 0) + 1;
            return {
              ...r,
              likes_count: nextCount,
              liked_by: nextLikedBy
            };
          }
          return r;
        });
        return { ...p, replies };
      }
      return p;
    });

    setPosts(updated);
    localStorage.setItem('looply_community_posts', JSON.stringify(updated));

    const targetReply = updated.find(p => p.id === postId)?.replies?.find(r => r.id === replyId);
    if (targetReply) {
      try {
        await supabase
          .from('community_replies')
          .update({ likes_count: targetReply.likes_count, liked_by: targetReply.liked_by })
          .eq('id', replyId);
      } catch (err) {
        console.warn('Failed to sync reply like:', err);
      }
    }
  };

  // Filtered Posts
  const filteredPosts = posts.filter(post => {
    const matchesCategory = selectedCategory === 'all' || post.category.toLowerCase().includes(selectedCategory.toLowerCase()) || post.category === selectedCategory;
    const matchesSearch = !searchQuery.trim() || 
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.author_name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const formatTimestamp = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 2) return lang === 'ar' ? 'الآن' : 'Just now';
      if (diffMins < 60) return lang === 'ar' ? `منذ ${diffMins} دقيقة` : `${diffMins}m ago`;
      if (diffHours < 24) return lang === 'ar' ? `منذ ${diffHours} ساعة` : `${diffHours}h ago`;
      if (diffDays === 1) return lang === 'ar' ? 'أمس' : 'Yesterday';
      return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric' });
    } catch (e) {
      return '';
    }
  };

  const faqItems = lang === 'ar' ? [
    {
      q: 'كيف يمكنني نشر تجربة أو استفسار في مجتمع الأهل؟',
      a: 'اضغط على زر "+ مشاركة موضوع جديد" بالأعلى، اختر التصنيف المناسب واكتب تفاصيل تجربتك أو استفسارك وسيظهر فوراً لجميع الأسر.'
    },
    {
      q: 'كيف أرد على تعليق محدد (Threaded Reply)؟',
      a: 'اضغط على كلمة "رد / Reply" أسفل أي تعليق وسيقوم النظام بتوجيه ردك مباشرة لصاحب التعليق مثل فيسبوك وتيك توك.'
    },
    {
      q: 'كيف يمكنني التواصل المباشر مع الأخصائي المعالج؟',
      a: 'من خلال تبويب "المراسلات والتواصل" يمكنك إرسال الرسائل المباشرة والاستفسارات الطبية إلى الأخصائيين المتابعين لطفلك.'
    },
    {
      q: 'هل يمكنني إخفاء أو تعديل بيانات ملفي في المشاركات؟',
      a: 'يتم استخدام اسمك وصورتك المسجلة في ملف الأهل، ويمكنك تعديلها في أي وقت من قسم Profile.'
    }
  ] : [
    {
      q: 'How do I share a post or milestone in the Community?',
      a: 'Click "+ New Post / Discussion" above, choose a category, and write your question or milestone story.'
    },
    {
      q: 'How do threaded replies work?',
      a: 'Click "Reply" beneath any comment to respond directly in a nested thread with an @mention tag.'
    },
    {
      q: 'How do I message specialists directly?',
      a: 'Switch to the "Communication & Messages" tab to chat directly with therapists assigned to your child.'
    }
  ];

  return (
    <div className={`space-y-6 font-sans ${isRTL ? 'rtl' : 'ltr'}`} style={{ backgroundColor: '#FAFAFD' }}>
      
      {/* Top Header & Sub-Tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#ECE8FD] pb-4">
        <div>
          <h2 className="text-2xl font-black text-[#2A2B47] flex items-center gap-2">
            <Users className="w-6 h-6 text-[#633BE8]" />
            {lang === 'ar' ? 'مجتمع وتواصل أسر Looply' : 'Looply Family Community'}
          </h2>
          <p className="text-xs text-[#73758C] font-semibold mt-1">
            {lang === 'ar' 
              ? 'مساحة تفاعلية حقيقية لتبادل الخبرات، دعم أسر الهمم، والردود المتسلسلة' 
              : 'Interactive real-time community for special-needs families, threaded discussions & support.'}
          </p>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex bg-white rounded-2xl p-1 shadow-xs border border-[#ECE8FD] inline-flex flex-wrap gap-1">
          <button 
            onClick={() => setActiveTab('community')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all ${activeTab === 'community' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'}`}
          >
            <Users className="w-4 h-4" /> {lang === 'ar' ? 'المجتمع والنقاشات' : 'Community Feed'}
          </button>

          <button 
            onClick={() => setActiveTab('messages')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all ${activeTab === 'messages' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'}`}
          >
            <MessageSquare className="w-4 h-4" /> {lang === 'ar' ? 'المراسلات المباشرة' : 'Direct Messages'}
          </button>

          <button 
            onClick={() => setActiveTab('help')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all ${activeTab === 'help' ? 'bg-[#633BE8] text-white shadow-xs' : 'text-[#73758C] hover:bg-[#ECE8FD]'}`}
          >
            <HelpCircle className="w-4 h-4" /> {lang === 'ar' ? 'مركز المساعدة' : 'Help Center'}
          </button>
        </div>
      </div>

      {/* ============================================================
          COMMUNITY FEED TAB (Real Posts, Threaded Comments, Likes)
          ============================================================ */}
      {activeTab === 'community' && (
        <div className="space-y-6 page-transition-enter">
          
          {/* Quick Post Composer Card */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#ECE8FD] shadow-xs space-y-4 hover-card">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#ECE8FD] text-[#633BE8] font-black flex items-center justify-center text-xl overflow-hidden border border-[#633BE8]/20 shrink-0">
                {parentProfile?.profilePhoto ? (
                  <img src={parentProfile.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6" />
                )}
              </div>
              <button 
                onClick={() => setShowCreateModal(true)}
                className="flex-1 text-left rtl:text-right bg-[#FAFAFD] hover:bg-[#ECE8FD]/50 border border-[#ECE8FD] hover:border-[#633BE8]/30 rounded-2xl px-5 py-3.5 text-xs sm:text-sm font-semibold text-[#73758C] transition-all flex items-center justify-between"
              >
                <span>{lang === 'ar' ? `شارك تجربتك أو اطرح سؤالك مع مجتمع الأهل يا ${parentProfile?.fullName?.split(' ')[0] || ''}...` : "What's on your mind? Share a tip or ask a question..."}</span>
                <span className="bg-[#633BE8] text-white p-1.5 rounded-xl"><Plus className="w-4 h-4" /></span>
              </button>
            </div>

            {/* Search & Category Pills */}
            <div className="pt-2 border-t border-[#ECE8FD] flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto py-1">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition-all ${selectedCategory === cat.id ? 'bg-[#633BE8] text-white shadow-xs' : 'bg-[#FAFAFD] text-[#73758C] border border-[#ECE8FD] hover:bg-[#ECE8FD]'}`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-56 shrink-0">
                <Search className="w-3.5 h-3.5 absolute left-3 rtl:left-auto rtl:right-3 top-2.5 text-[#73758C]" />
                <input 
                  type="text" 
                  value={searchQuery} 
                  onChange={e => setSearchQuery(e.target.value)} 
                  placeholder={lang === 'ar' ? 'بحث في المنشورات...' : 'Search posts...'}
                  className="w-full bg-[#FAFAFD] border border-[#ECE8FD] rounded-xl pl-8 rtl:pl-3 rtl:pr-8 pr-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-[#633BE8]"
                />
              </div>
            </div>
          </div>

          {/* Posts List */}
          <div className="space-y-4">
            {filteredPosts.length > 0 ? (
              filteredPosts.map((post) => {
                const isLikedByMe = (post.liked_by || []).includes(parentProfile?.id || 'guest_user');
                const repliesList = post.replies || [];
                const isRepliesOpen = !!expandedReplies[post.id];
                const currentDraft = replyDrafts[post.id] || '';
                const currentNestedTarget = nestedReplyTarget[post.id];

                // Group replies into top-level and nested map
                const topLevelReplies = repliesList.filter(r => !r.parent_reply_id);
                const nestedRepliesMap: { [parentReplyId: string]: CommunityReply[] } = {};
                repliesList.forEach(r => {
                  if (r.parent_reply_id) {
                    if (!nestedRepliesMap[r.parent_reply_id]) {
                      nestedRepliesMap[r.parent_reply_id] = [];
                    }
                    nestedRepliesMap[r.parent_reply_id].push(r);
                  }
                });

                return (
                  <div 
                    key={post.id} 
                    className="bg-white rounded-3xl p-6 border border-[#ECE8FD] shadow-xs hover:border-[#633BE8]/30 transition-all space-y-4 hover-card"
                  >
                    {/* Post Author Header */}
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#ECE8FD] to-purple-100 text-[#633BE8] font-black flex items-center justify-center text-base border border-[#633BE8]/20 shadow-xs overflow-hidden shrink-0">
                          {post.author_avatar ? (
                            <img src={post.author_avatar} alt={post.author_name} className="w-full h-full object-cover" />
                          ) : (
                            post.author_name.charAt(0) || '👤'
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-black text-[#2A2B47] text-sm">{post.author_name}</h4>
                            <span className="text-[10px] bg-[#ECE8FD] text-[#633BE8] px-2 py-0.5 rounded-full font-bold">
                              {post.author_role || (lang === 'ar' ? 'ولي أمر 🌟' : 'Parent 🌟')}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#73758C] font-semibold mt-0.5">
                            {formatTimestamp(post.created_at)}
                          </p>
                        </div>
                      </div>

                      <span className="text-[11px] font-black text-[#633BE8] bg-[#FAFAFD] border border-[#ECE8FD] px-3 py-1 rounded-full">
                        {post.category}
                      </span>
                    </div>

                    {/* Post Content */}
                    <div className="space-y-2">
                      <h3 className="font-black text-[#2A2B47] text-base sm:text-lg leading-snug">
                        {post.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#494454] font-medium leading-relaxed whitespace-pre-line">
                        {post.content}
                      </p>
                    </div>

                    {/* Like & Reply Action Buttons */}
                    <div className="flex items-center gap-3 pt-3 border-t border-[#ECE8FD]">
                      <button 
                        onClick={() => handleLikePost(post.id)}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-black transition-all ${
                          isLikedByMe 
                            ? 'bg-rose-50 text-rose-600 border border-rose-200 shadow-xs' 
                            : 'bg-[#FAFAFD] text-[#73758C] border border-[#ECE8FD] hover:text-rose-500 hover:bg-rose-50/50'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isLikedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
                        <span>{post.likes_count || 0}</span>
                        <span className="hidden sm:inline">{lang === 'ar' ? 'إعجاب' : 'Likes'}</span>
                      </button>

                      <button 
                        onClick={() => {
                          setExpandedReplies(prev => ({ ...prev, [post.id]: !isRepliesOpen }));
                          playAudioFeedback('tap');
                        }}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-black transition-all ${
                          isRepliesOpen 
                            ? 'bg-[#ECE8FD] text-[#633BE8] border border-[#633BE8]/30' 
                            : 'bg-[#FAFAFD] text-[#73758C] border border-[#ECE8FD] hover:text-[#633BE8] hover:bg-[#ECE8FD]/50'
                        }`}
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{repliesList.length}</span>
                        <span>{lang === 'ar' ? 'تعليقات' : 'Comments'}</span>
                      </button>
                    </div>

                    {/* ============================================================
                        THREADED REPLIES & COMMENTS SECTION (Facebook / TikTok Style)
                        ============================================================ */}
                    {isRepliesOpen && (
                      <div className="pt-4 border-t border-[#ECE8FD] space-y-4 page-transition-enter bg-[#FAFAFD]/80 p-4 sm:p-5 rounded-3xl">
                        
                        {/* Comments List */}
                        {topLevelReplies.length > 0 ? (
                          <div className="space-y-4">
                            {topLevelReplies.map((reply) => {
                              const isReplyLiked = (reply.liked_by || []).includes(parentProfile?.id || 'guest_user');
                              const childReplies = nestedRepliesMap[reply.id] || [];

                              return (
                                <div key={reply.id} className="space-y-3">
                                  {/* Top Level Comment Item */}
                                  <div className="flex items-start gap-3 group">
                                    <div className="w-8 h-8 rounded-xl bg-white border border-[#ECE8FD] text-[#633BE8] font-black flex items-center justify-center text-xs shrink-0 shadow-xs">
                                      {reply.author_avatar ? (
                                        <img src={reply.author_avatar} alt={reply.author_name} className="w-full h-full object-cover rounded-xl" />
                                      ) : (
                                        reply.author_name.charAt(0) || '👤'
                                      )}
                                    </div>

                                    <div className="flex-1 space-y-1">
                                      <div className="bg-white p-3.5 rounded-2xl rounded-tl-sm rtl:rounded-tl-2xl rtl:rounded-tr-sm border border-[#ECE8FD] shadow-xs">
                                        <div className="flex justify-between items-center mb-1">
                                          <span className="font-extrabold text-xs text-[#2A2B47]">{reply.author_name}</span>
                                          <span className="text-[10px] text-[#73758C]">{formatTimestamp(reply.created_at)}</span>
                                        </div>
                                        <p className="text-xs text-[#494454] leading-relaxed font-medium">
                                          {reply.content}
                                        </p>
                                      </div>

                                      {/* Micro Actions under Comment: Like & Reply button */}
                                      <div className="flex items-center gap-4 px-2 text-[11px] font-extrabold text-[#73758C]">
                                        <button 
                                          onClick={() => handleLikeReply(post.id, reply.id)}
                                          className={`hover:text-rose-500 transition-colors flex items-center gap-1 ${isReplyLiked ? 'text-rose-600' : ''}`}
                                        >
                                          ❤️ {reply.likes_count || 0} {lang === 'ar' ? 'إعجاب' : 'Like'}
                                        </button>

                                        <button 
                                          onClick={() => {
                                            setNestedReplyTarget(prev => ({
                                              ...prev,
                                              [post.id]: { replyId: reply.id, authorName: reply.author_name }
                                            }));
                                            playAudioFeedback('tap');
                                          }}
                                          className="hover:text-[#633BE8] transition-colors flex items-center gap-1"
                                        >
                                          <CornerDownRight className="w-3 h-3" />
                                          {lang === 'ar' ? 'رد' : 'Reply'}
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Nested / Sub-Replies (Indented with Line like Facebook/TikTok) */}
                                  {childReplies.length > 0 && (
                                    <div className="pl-8 sm:pl-10 rtl:pl-0 rtl:pr-8 rtl:sm:pr-10 border-l-2 rtl:border-l-0 rtl:border-r-2 border-[#633BE8]/20 space-y-3 pt-1">
                                      {childReplies.map(nested => {
                                        const isNestedLiked = (nested.liked_by || []).includes(parentProfile?.id || 'guest_user');
                                        return (
                                          <div key={nested.id} className="flex items-start gap-2.5">
                                            <div className="w-7 h-7 rounded-lg bg-white border border-[#ECE8FD] text-[#633BE8] font-black flex items-center justify-center text-[10px] shrink-0 shadow-xs">
                                              {nested.author_avatar ? (
                                                <img src={nested.author_avatar} alt={nested.author_name} className="w-full h-full object-cover rounded-lg" />
                                              ) : (
                                                nested.author_name.charAt(0) || '👤'
                                              )}
                                            </div>
                                            <div className="flex-1 space-y-1">
                                              <div className="bg-white p-3 rounded-2xl border border-[#ECE8FD] shadow-xs">
                                                <div className="flex justify-between items-center mb-0.5">
                                                  <span className="font-extrabold text-[11px] text-[#2A2B47]">{nested.author_name}</span>
                                                  <span className="text-[9px] text-[#73758C]">{formatTimestamp(nested.created_at)}</span>
                                                </div>
                                                <p className="text-[11px] text-[#494454] leading-relaxed font-medium">
                                                  {nested.content}
                                                </p>
                                              </div>
                                              <div className="flex items-center gap-3 px-2 text-[10px] font-extrabold text-[#73758C]">
                                                <button 
                                                  onClick={() => handleLikeReply(post.id, nested.id)}
                                                  className={`hover:text-rose-500 transition-colors flex items-center gap-1 ${isNestedLiked ? 'text-rose-600' : ''}`}
                                                >
                                                  ❤️ {nested.likes_count || 0}
                                                </button>
                                                <button 
                                                  onClick={() => {
                                                    setNestedReplyTarget(prev => ({
                                                      ...prev,
                                                      [post.id]: { replyId: reply.id, authorName: nested.author_name }
                                                    }));
                                                  }}
                                                  className="hover:text-[#633BE8] transition-colors flex items-center gap-1"
                                                >
                                                  <CornerDownRight className="w-2.5 h-2.5" />
                                                  {lang === 'ar' ? 'رد' : 'Reply'}
                                                </button>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="py-4 text-center text-xs text-[#73758C] font-semibold">
                            💬 {lang === 'ar' ? 'لا توجد تعليقات بعد. كن أول من يرد على هذا الموضوع!' : 'No replies yet. Be the first to comment!'}
                          </div>
                        )}

                        {/* Reply Input Box */}
                        <div className="pt-3 border-t border-[#ECE8FD] space-y-2">
                          {currentNestedTarget && (
                            <div className="flex justify-between items-center bg-[#ECE8FD] text-[#633BE8] px-3 py-1.5 rounded-xl text-xs font-bold">
                              <span>{lang === 'ar' ? `الرد على @${currentNestedTarget.authorName}:` : `Replying to @${currentNestedTarget.authorName}:`}</span>
                              <button 
                                onClick={() => setNestedReplyTarget(prev => ({ ...prev, [post.id]: null }))}
                                className="text-[#73758C] hover:text-rose-500"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              value={currentDraft}
                              onChange={e => setReplyDrafts(prev => ({ ...prev, [post.id]: e.target.value }))}
                              onKeyDown={e => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSendReply(post.id);
                                }
                              }}
                              placeholder={
                                currentNestedTarget 
                                  ? (lang === 'ar' ? `اكتب ردك على ${currentNestedTarget.authorName}...` : `Write your reply to ${currentNestedTarget.authorName}...`)
                                  : (lang === 'ar' ? 'اكتب تعليقك أو نصيحتك هنا...' : 'Write a comment or advice...')
                              }
                              className="flex-1 bg-white border border-[#ECE8FD] rounded-2xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#633BE8] shadow-xs"
                            />
                            <button 
                              onClick={() => handleSendReply(post.id)}
                              disabled={!currentDraft.trim()}
                              className="bg-[#633BE8] disabled:opacity-50 text-white px-5 py-2.5 rounded-2xl font-black text-xs hover:bg-[#9C7AF2] transition-colors flex items-center gap-1.5 shadow-xs shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'إرسال' : 'Send'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              /* Clean Empty State (Zero Fake Data) */
              <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-[#ECE8FD] space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-[#ECE8FD] text-[#633BE8] flex items-center justify-center text-3xl mx-auto shadow-xs">
                  💬
                </div>
                <h3 className="text-xl font-black text-[#2A2B47]">
                  {lang === 'ar' ? 'لا توجد منشورات في هذا التصنيف بعد' : 'No Community Posts Yet'}
                </h3>
                <p className="text-xs text-[#73758C] font-semibold max-w-md mx-auto">
                  {lang === 'ar' 
                    ? 'كن أول من يشارك قصة نجاح، سؤالاً، أو تجربة يومية ملهمة مع أسر مجتمع Looply!' 
                    : 'Be the first to share an inspiring milestone, question, or daily tip with the Looply community!'}
                </p>
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="px-6 py-3 bg-[#633BE8] text-white rounded-2xl font-black text-xs hover:bg-[#9C7AF2] transition-all shadow-md inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  {lang === 'ar' ? 'نشر أول موضوع الآن' : 'Publish First Post Now'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================
          DIRECT MESSAGES TAB
          ============================================================ */}
      {activeTab === 'messages' && (
        <div className="bg-white rounded-3xl shadow-xs border border-[#ECE8FD] flex overflow-hidden min-h-[65vh] page-transition-enter">
          <div className="w-80 border-r rtl:border-r-0 rtl:border-l border-[#ECE8FD] flex flex-col hidden md:flex">
            <div className="p-4 border-b border-[#ECE8FD]">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 rtl:left-auto rtl:right-3 top-3 text-[#73758C]" />
                <input 
                  type="text" 
                  placeholder={lang === 'ar' ? 'ابحث في الرسائل...' : 'Search messages...'} 
                  className="w-full bg-[#FAFAFD] rounded-xl pl-9 rtl:pl-3 rtl:pr-9 pr-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#633BE8]" 
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {[
                { name: lang === 'ar' ? 'د. سارة أحمد (أخصائية تخاطب)' : 'Dr. Sarah Smith (Speech)', role: 'Speech Therapist', status: 'online', time: '10:30 AM' },
                { name: lang === 'ar' ? 'د. أحمد كمال (علاج وظيفي)' : 'Dr. Ahmed Hassan (OT)', role: 'Occupational Therapist', status: 'offline', time: 'Yesterday' },
                { name: lang === 'ar' ? 'فريق رعاية Looply' : 'Looply Care Support', role: 'Support Team', status: 'online', time: '2 days ago' },
              ].map((chat, idx) => (
                <div 
                  key={idx} 
                  onClick={() => setActiveChatIndex(idx)} 
                  className={`p-4 border-b border-[#ECE8FD] cursor-pointer hover:bg-[#ECE8FD]/40 transition-colors ${activeChatIndex === idx ? 'bg-[#ECE8FD]' : ''}`}
                >
                  <div className="flex justify-between items-start">
                    <h4 className="font-extrabold text-[#2A2B47] text-xs">{chat.name}</h4>
                    <span className="text-[10px] text-[#73758C] font-semibold">{chat.time}</span>
                  </div>
                  <p className="text-[11px] text-[#73758C] mt-0.5">{chat.role}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-between p-6">
            <div className="border-b border-[#ECE8FD] pb-4 flex justify-between items-center">
              <div>
                <h3 className="font-black text-[#2A2B47] text-sm">
                  {lang === 'ar' ? 'د. سارة أحمد (أخصائية تخاطب وتواصل)' : 'Dr. Sarah Smith (Speech Therapist)'}
                </h3>
                <p className="text-xs text-[#70E4BE] font-bold">● Active Now</p>
              </div>
            </div>
            
            <div className="py-6 space-y-4">
              <div className="bg-[#ECE8FD] text-[#2A2B47] p-4 rounded-2xl max-w-md text-xs font-semibold leading-relaxed">
                {lang === 'ar' 
                  ? 'أهلاً بك! لقد أظهر طفلك نجاحاً ممتعاً في جلسة اليوم بالتحدث واستخدام مجسمات الكلمات. هل ترغب في إضافة أهداف منزلية جديدة له؟' 
                  : 'Hello! Your child showed great expressive communication progress in today’s session. Would you like to set new home goals?'}
              </div>
            </div>

            <div className="flex gap-2 border-t border-[#ECE8FD] pt-4">
              <input 
                type="text" 
                placeholder={lang === 'ar' ? 'اكتب رسالتك المباشرة هنا...' : 'Type your message...'} 
                className="flex-1 bg-[#FAFAFD] border border-[#ECE8FD] rounded-2xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#633BE8]" 
              />
              <button className="bg-[#633BE8] text-white px-6 py-2.5 rounded-2xl font-bold text-xs hover:bg-[#9C7AF2] transition-colors flex items-center gap-2">
                <Send className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إرسال' : 'Send'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          HELP & FAQ TAB
          ============================================================ */}
      {activeTab === 'help' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#ECE8FD] shadow-xs space-y-4 page-transition-enter">
          <h3 className="text-lg font-black text-[#2A2B47] flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#633BE8]" />
            {lang === 'ar' ? 'مركز الأسئلة الشائعة والدعم الفني' : 'Help & Frequently Asked Questions'}
          </h3>
          <div className="space-y-3">
            {faqItems.map((item, index) => (
              <div key={index} className="p-4 bg-[#FAFAFD] border border-[#ECE8FD] rounded-2xl space-y-1.5">
                <h4 className="font-extrabold text-[#2A2B47] text-xs flex items-center gap-2">
                  ❓ {item.q}
                </h4>
                <p className="text-xs text-[#73758C] font-semibold pr-6 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================
          CREATE NEW COMMUNITY POST MODAL
          ============================================================ */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} maxWidth="max-w-lg">
        <div className="p-5 sm:p-6 bg-[#ECE8FD] border-b border-[#9C7AF2]/20 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#633BE8] text-white flex items-center justify-center font-bold">
              ✍️
            </div>
            <h3 className="text-base font-black text-[#2A2B47]">
              {lang === 'ar' ? 'مشاركة موضوع جديد في مجتمع الأهل' : 'Create New Community Post'}
            </h3>
          </div>
          <button 
            onClick={() => setShowCreateModal(false)} 
            className="p-1.5 text-[#73758C] hover:text-[#2A2B47] rounded-full transition-colors hover:bg-white/50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCreatePost} className="p-5 sm:p-6 space-y-4 text-left rtl:text-right overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-black text-[#2A2B47] mb-1">
              {lang === 'ar' ? 'عنوان الموضوع (Title)' : 'Post Title'}
            </label>
            <input 
              required 
              type="text" 
              value={newTitle} 
              onChange={e => setNewTitle(e.target.value)} 
              className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] text-xs font-semibold focus:border-[#633BE8] focus:outline-none" 
              placeholder={lang === 'ar' ? 'مثال: تجربتي مع لوحات التعزيز لتقليل نوبات الغضب' : 'e.g. My milestone with token boards at home'} 
            />
          </div>

          <div>
            <label className="block text-xs font-black text-[#2A2B47] mb-1">
              {lang === 'ar' ? 'التصنيف (Category)' : 'Category'}
            </label>
            <select 
              value={newCategory} 
              onChange={e => setNewCategory(e.target.value)} 
              className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] text-xs font-extrabold focus:border-[#633BE8] focus:outline-none"
            >
              <option value={lang === 'ar' ? 'الكلام والتواصل' : 'Speech & Language'}>{lang === 'ar' ? 'الكلام والتواصل' : 'Speech & Language'}</option>
              <option value={lang === 'ar' ? 'لوحات التعزيز والسلوك' : 'Token Boards & Behavior'}>{lang === 'ar' ? 'لوحات التعزيز والسلوك' : 'Token Boards & Behavior'}</option>
              <option value={lang === 'ar' ? 'الروتين اليومي والرعاية' : 'Daily Routine & Care'}>{lang === 'ar' ? 'الروتين اليومي والرعاية' : 'Daily Routine & Care'}</option>
              <option value={lang === 'ar' ? 'المهارات الحسية والحركية' : 'Sensory & Motor Skills'}>{lang === 'ar' ? 'المهارات الحسية والحركية' : 'Sensory & Motor Skills'}</option>
              <option value={lang === 'ar' ? 'قصص نجاح وتجارب' : 'Success Stories'}>{lang === 'ar' ? 'قصص نجاح وتجارب' : 'Success Stories'}</option>
              <option value={lang === 'ar' ? 'استفسارات ودعم الأهل' : 'Questions & Support'}>{lang === 'ar' ? 'استفسارات ودعم الأهل' : 'Questions & Support'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-black text-[#2A2B47] mb-1">
              {lang === 'ar' ? 'تفاصيل المنشور وتجربتك (Content)' : 'Post Content'}
            </label>
            <textarea 
              required
              value={newContent} 
              onChange={e => setNewContent(e.target.value)} 
              className="w-full p-3 border border-[#ECE8FD] rounded-xl bg-[#FAFAFD] text-[#2A2B47] text-xs font-semibold min-h-[120px] focus:border-[#633BE8] focus:outline-none" 
              placeholder={lang === 'ar' ? 'اكتب تفاصيل تجربتك أو استفسارك هنا لمساعدة واستفادة باقي الأسر...' : 'Write your detailed milestone story or question...'}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button 
              type="button" 
              onClick={() => setShowCreateModal(false)} 
              className="flex-1 py-3 bg-[#FAFAFD] border border-[#ECE8FD] text-[#73758C] font-black rounded-xl text-xs"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button 
              type="submit" 
              disabled={submittingPost}
              className="flex-1 py-3 bg-[#633BE8] text-white font-black rounded-xl text-xs hover:bg-[#9C7AF2] transition-colors shadow-md disabled:opacity-50"
            >
              {submittingPost ? (lang === 'ar' ? 'جاري النشر...' : 'Publishing...') : (lang === 'ar' ? 'نشر الموضوع الآن 🚀' : 'Publish Post 🚀')}
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
