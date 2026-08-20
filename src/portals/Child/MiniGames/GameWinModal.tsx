import React from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../../shared/LanguageContext';
import { Trophy } from 'lucide-react';

export default function GameWinModal({ score, xp, coins, gems, onHome }: { score: number, xp: number, coins: number, gems: number, onHome: () => void }) {
  const { lang } = useLanguage();
  return createPortal(
      <div 
        onClick={onHome}
        className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-900/10 backdrop-blur-xs overflow-y-auto animate-fade-in ${lang === 'ar' ? 'rtl' : 'ltr'}`} 
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div 
          onClick={e => e.stopPropagation()}
          className="bg-white rounded-[3rem] p-8 sm:p-10 w-full max-w-lg text-center shadow-[0_20px_60px_rgba(0,0,0,0.12)] border-4 border-amber-100 modal-spring-enter relative overflow-hidden font-['Fredoka'] my-auto max-h-[90vh] overflow-y-auto"
        >
          <div className="absolute inset-0 bg-amber-50 opacity-50"></div>
          <div className="relative z-10">
            <div className="text-8xl mb-6 flex justify-center">
               <div className="w-32 h-32 bg-amber-100 rounded-full flex items-center justify-center border-4 border-white shadow-lg">
                 <Trophy className="w-16 h-16 text-amber-500" />
               </div>
            </div>
            <h1 className="text-4xl font-extrabold text-slate-800 mb-4">
              {lang === 'en' ? 'Great job!' : 'أحسنت يا بطل!'}
            </h1>
            <p className="text-lg text-slate-500 mb-8 font-medium">
              {lang === 'en' ? 'You completed the game!' : 'لقد أكملت اللعبة بنجاح!'}
            </p>
            
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 mb-8 grid grid-cols-2 gap-4">
              <div className="flex flex-col items-center justify-center p-4 bg-purple-50 rounded-2xl border border-purple-100">
                <span className="text-sm font-bold text-purple-400 uppercase tracking-wider mb-1">XP</span>
                <span className="text-2xl font-extrabold text-purple-600">+{xp}</span>
              </div>
              <div className="flex flex-col items-center justify-center p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <span className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-1">{lang === 'en' ? 'Coins' : 'عملات'}</span>
                <span className="text-2xl font-extrabold text-amber-500">+{coins} 🪙</span>
              </div>
            </div>
            
            <button 
              onClick={onHome}
              className="w-full py-5 font-extrabold text-white bg-amber-500 rounded-2xl hover:bg-amber-400 shadow-lg shadow-amber-200 transition-colors text-xl"
            >
              {lang === 'en' ? 'Back to Home' : 'العودة للرئيسية'}
            </button>
          </div>
        </div>
      </div>,
      document.body
  );
}
