import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Award, Sparkles, Shield, Zap, Palette, Crown, Check,
  Gift, Clock, Flame, Star, ShoppingBag, Lock, CheckCircle2, RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { applyTheme } from '../lib/theme';

const TITLES = [
  { id: 'default', name: 'شکارچی تازه‌کار', price: 0, icon: '🕷️' },
  { id: 'konkur', name: 'شکارچی کنکور', price: 100, icon: '🎯' },
  { id: 'master_focus', name: 'استاد تمرکز', price: 200, icon: '🧠' },
  { id: 'spyra_legend', name: 'افسانه Spyra', price: 500, icon: '👑' },
  { id: 'genius', name: 'مغز متفکر', price: 300, icon: '⚡' }
];

const THEMES = [
  { id: 'classic', name: 'قرمز کلاسیک Spyra', price: 0, color: '#E23636' },
  { id: 'ocean', name: 'آبی اقیانوس آرام', price: 200, color: '#0047BB' },
  { id: 'emerald', name: 'زمردی شبانه', price: 250, color: '#059669' },
  { id: 'gold', name: 'طلایی اسپایدر', price: 400, color: '#d97706' }
];

export default function XpShop({ user }: { user?: any }) {
  const readUser = () => {
    try {
      return {
        ...JSON.parse(localStorage.getItem('sherpider_user') || '{}'),
        ...JSON.parse(localStorage.getItem('currentUser') || '{}'),
        ...(user || {})
      };
    } catch (e) { return {}; }
  };

  const [profile, setProfile] = useState<any>(readUser);
  const [activeTab, setActiveTab] = useState<'shop' | 'titles' | 'themes' | 'boosters'>('shop');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const xp = Number(profile?.xp || 0);
  const totalXp = Number(profile?.totalXp || xp || 0);
  const level = Math.floor(totalXp / 500) + 1;
  const nextLevelXp = level * 500;
  const progress = Math.min(100, Math.round((totalXp % 500) / 5));

  const saveProfile = (updated: any) => {
    setProfile(updated);
    if (updated?.equippedTheme) applyTheme(updated.equippedTheme);
    localStorage.setItem('currentUser', JSON.stringify(updated));
    localStorage.setItem('sherpider_user', JSON.stringify(updated));
    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const updatedUsers = users.map((u: any) => (u.id === updated.id ? { ...u, ...updated } : u));
      localStorage.setItem('users', JSON.stringify(updatedUsers));
      window.dispatchEvent(new CustomEvent('spyra-data-updated'));
    } catch (e) {}
  };

  const buyTitle = (t: any) => {
    if (profile?.equippedTitle === t.id) {
      toast.info('این عنوان همین الان فعاله');
      return;
    }
    const owned: string[] = Array.isArray(profile?.ownedTitles) ? profile.ownedTitles : ['default'];
    if (!owned.includes(t.id)) {
      if (xp < t.price) {
        toast.error('XP کافی نداری! با مطالعه و آزمون XP جمع کن');
        return;
      }
      const updated = {
  ...profile,
  xp: xp - t.price,
  ownedTitles: [...owned, t.id],
  equippedTitle: t.id,
  equippedTitleName: t.name,
  equippedTitleIcon: t.icon
};
      saveProfile(updated);
      toast.success('عنوان «' + t.name + '» خریداری و فعال شد!');
    } else {
     const updated = { ...profile, equippedTitle: t.id, equippedTitleName: t.name, equippedTitleIcon: t.icon };
      saveProfile(updated);
      toast.success('عنوان «' + t.name + '» فعال شد');
    }
  };

  const buyTheme = (th: any) => {
    if (profile?.equippedTheme === th.id) {
      toast.info('این تم همین الان فعاله');
      return;
    }
    const owned: string[] = Array.isArray(profile?.ownedThemes) ? profile.ownedThemes : ['classic'];
    if (!owned.includes(th.id)) {
      if (xp < th.price) {
        toast.error('XP کافی نداری');
        return;
      }
      const updated = {
        ...profile,
        xp: xp - th.price,
        ownedThemes: [...owned, th.id],
        equippedTheme: th.id
      };
      saveProfile(updated);
      toast.success('تم «' + th.name + '» خریداری و فعال شد!');
    } else {
      saveProfile({ ...profile, equippedTheme: th.id });
      toast.success('تم «' + th.name + '» فعال شد');
    }
  };
  const buyStreakShield = () => {
    if (profile?.streakShield) {
      toast.info('سپر استریک از قبل فعاله');
      return;
    }
    if (xp < 150) return toast.error('برای سپر استریک به ۱۵۰ XP نیاز داری');
    saveProfile({ ...profile, xp: xp - 150, streakShield: true });
    toast.success('سپر استریک فعال شد! از روزهای متوالی محافظت می‌کند');
  };

  const buyXpBooster = () => {
    if (xp < 200) return toast.error('برای بوستر دوبرابر به ۲۰۰ XP نیاز داری');
    const until = Date.now() + 60 * 60 * 1000; // یک ساعت
    localStorage.setItem('spyra_xp_booster_until', String(until));
    saveProfile({ ...profile, xp: xp - 200, xpBoosterUntil: until });
    toast.success('بوستر دوبرابر XP برای ۱ ساعت فعال شد!');
  };

  const claimDailyBonus = () => {
    const today = new Date().toISOString().slice(0, 10);
    if (profile?.lastDailyXpDate === today) {
      toast.info('جایزه امروز را قبلاً گرفته‌ای؛ فردا دوباره بیا');
      return;
    }
    const updated = {
      ...profile,
      xp: xp + 25,
      totalXp: totalXp + 25,
      lastDailyXpDate: today
    };
    saveProfile(updated);
    toast.success('۲۵ XP جایزه روزانه گرفتی! 🎁');
  };

  const boosterUntil = Number(localStorage.getItem('spyra_xp_booster_until') || '0');
  const boosterActive = now < boosterUntil;
  const boosterRemainMin = boosterActive ? Math.ceil((boosterUntil - now) / 60000) : 0;

  return (
    <div dir="rtl" className="max-w-2xl mx-auto p-4 space-y-5 pb-28 animate-in fade-in duration-500">
      {/* هدر XP */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[2.2rem] p-5 text-white shadow-2xl shadow-[#E23636]/25 border border-white/20 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #E23636 0%, #8f1111 55%, #1f0404 100%)' }}
      >
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-white/15 blur-3xl rounded-full pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-red-100 font-bold mb-1">مرکز امتیازات Spyra</p>
            <h1 className="text-2xl font-black flex items-center gap-2">
              <Award size={24} className="text-yellow-300" />
              <span>{xp.toLocaleString('fa-IR')} XP</span>
            </h1>
            <p className="text-xs text-red-100 mt-1">
              سطح {level} • تا سطح بعدی {Math.max(0, nextLevelXp - totalXp)} XP
            </p>
            {boosterActive && (
              <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black">
                <Zap size={12} /> بوستر دوبرابر فعال ({boosterRemainMin} دقیقه)
              </span>
            )}
          </div>
          <div className="w-20 h-20 rounded-full bg-white/15 border-4 border-white/30 flex flex-col items-center justify-center shrink-0">
            <span className="text-2xl font-black">{level}</span>
            <span className="text-[9px]">سطح</span>
          </div>
        </div>
        <div className="mt-4 h-2 w-full bg-black/30 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-l from-yellow-300 to-white rounded-full transition-all" style={{ width: progress + '%' }} />
        </div>
      </motion.div>

      {/* جایزه روزانه */}
      <button
        onClick={claimDailyBonus}
        className="w-full bg-white/80 dark:bg-[#16161c]/85 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-2xl p-4 flex items-center justify-between hover:border-[#E23636]/40 transition-all shadow-sm"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-500">
          <Gift size={20} />
          </div>
          <div className="text-right">
            <p className="font-black text-sm text-gray-900 dark:text-white">جایزه ورود روزانه</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">هر روز ۲۵ XP رایگان بگیر</p>
          </div>
        </div>
        <span className="text-xs font-black text-[#E23636] bg-[#E23636]/10 px-3 py-1.5 rounded-xl">دریافت +۲۵ XP</span>
      </button>

      {/* تب‌ها */}
      <div className="flex bg-black/10 dark:bg-black/40 p-1 rounded-2xl border border-gray-200 dark:border-white/10 overflow-x-auto">
        {[
          { id: 'shop', label: 'فروشگاه' },
          { id: 'titles', label: 'عناوین' },
          { id: 'themes', label: 'تم‌ها' },
          { id: 'boosters', label: 'قابلیت‌ها' }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={'flex-1 py-2 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all ' + (activeTab === t.id ? 'bg-[#E23636] text-white shadow-md' : 'text-gray-600 dark:text-gray-400')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* عناوین */}
      {(activeTab === 'shop' || activeTab === 'titles') && (
        <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm space-y-3">
          <p className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2">
            <Crown size={17} className="text-[#E23636]" /> عناوین افتخاری
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TITLES.map((t) => {
              const owned = (profile?.ownedTitles || ['default']).includes(t.id);
              const equipped = profile?.equippedTitle === t.id;
              return (
                <div key={t.id} className={'p-3 rounded-2xl border flex items-center justify-between ' + (equipped ? 'border-[#E23636] bg-[#E23636]/10' : 'border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5')}>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{t.icon}</span>
                    <div>
                      <p className="text-xs font-black text-gray-900 dark:text-white">{t.name}</p>
                      <p className="text-[10px] text-gray-500">{t.price === 0 ? 'رایگان' : t.price + ' XP'}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => buyTitle(t)}
                    className={'px-3 py-1.5 rounded-xl text-[11px] font-black ' + (equipped ? 'bg-emerald-500 text-white' : owned ? 'bg-[#0047BB] text-white' : 'bg-[#E23636] text-white')}
                  >
                    {equipped ? 'فعال' : owned ? 'انتخاب' : 'خرید'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* تم‌ها */}
      {(activeTab === 'shop' || activeTab === 'themes') && (
        <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm space-y-3">
          <p className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2">
            <Palette size={17} className="text-[#0047BB]" /> تم‌های ظاهری
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {THEMES.map((th) => {
              const owned = (profile?.ownedThemes || ['classic']).includes(th.id);
              const equipped = profile?.equippedTheme === th.id;
              return (
                <button
                  key={th.id}
                  onClick={() => buyTheme(th)}
                  className={'p-3 rounded-2xl border text-right transition-all ' + (equipped ? 'border-[#E23636] bg-[#E23636]/10' : 'border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5')}
                >
                  <div className="w-8 h-8 rounded-full mb-2 border-2 border-white shadow" style={{ background: th.color }} />
                  <p className="text-xs font-black text-gray-900 dark:text-white">{th.name}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">{equipped ? '✓ فعال' : owned ? 'خریداری شده' : th.price + ' XP'}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* قابلیت‌ها */}
      {(activeTab === 'shop' || activeTab === 'boosters') && (
        <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm space-y-3">
          <p className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2">
            <Zap size={17} className="text-amber-500" /> قابلیت‌های ویژه
          </p>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600"><Shield size={18} /></div>
                <div>
                  <p className="text-xs font-black text-gray-900 dark:text-white">سپر حفظ استریک</p>
                  <p className="text-[10px] text-gray-500">یک بار مانع از صفر شدن روزهای متوالی می‌شود</p>
                </div>
              </div>
              <button onClick={buyStreakShield} className="px-3 py-1.5 rounded-xl text-[11px] font-black bg-emerald-600 text-white">
                {profile?.streakShield ? 'فعال' : '۱۵۰ XP'}
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/15 text-amber-500"><Zap size={18} /></div>
                <div>
                  <p className="text-xs font-black text-gray-900 dark:text-white">بوستر دوبرابر XP (۱ ساعت)</p>
                  <p className="text-[10px] text-gray-500">امتیاز آزمون‌ها و مطالعه دو برابر می‌شود</p>
                </div>
              </div>
              <button onClick={buyXpBooster} className="px-3 py-1.5 rounded-xl text-[11px] font-black bg-amber-500 text-white">
                ۲۰۰ XP
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}