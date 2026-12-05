import { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Sun, Moon, User as UserIcon, Camera, X } from 'lucide-react';
import { readList, daysLeft } from '../lib/miles/insights';

type Props = {
  user?: any;
  currentPage?: string;
  onNavigate?: (page: string) => void;
  darkMode?: boolean;
  onToggleTheme?: () => void;
  [k: string]: any;
};

const SpiderLogo = () => (
  <svg viewBox="0 0 40 40" width="32" height="32" fill="none" stroke="#e11d2e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 2v8" />
    <circle cx="20" cy="15" r="4" fill="#e11d2e" />
    <ellipse cx="20" cy="26" rx="6.5" ry="7.5" fill="#e11d2e" />
    <path d="M16 14 L8 8 L3 10 M16 17 L7 17 L2 21 M16 20 L8 26 L5 33 M17 23 L11 32 L10 37" />
    <path d="M24 14 L32 8 L37 10 M24 17 L33 17 L38 21 M24 20 L32 26 L35 33 M23 23 L29 32 L30 37" />
  </svg>
);

// عکس انتخابی رو به یه مربع ۲۵۶ پیکسلی کم‌حجم تبدیل می‌کنه
const toAvatar = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const S = 256;
      const c = document.createElement('canvas');
      c.width = S; c.height = S;
      const ctx = c.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); return reject(new Error('ctx')); }
      const m = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
    img.src = url;
  });

const greeting = (): string => {
  const h = new Date().getHours();
  return h < 5 ? 'شب بخیر' : h < 12 ? 'صبح بخیر' : h < 17 ? 'ظهر بخیر' : h < 20 ? 'عصر بخیر' : 'شب بخیر';
};
const todayFa = (): string => {
  try { return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()); } catch (e) { return ''; }
};

const chipCls = (d: number) =>
  d <= 1 ? 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400' : d <= 7 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400' : 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400';

export default function AppHeader(props: Props) {
  const user = props.user || {};
  const go = (p: string) => { if (typeof props.onNavigate === 'function') props.onNavigate(p); };
  const toggle = props.onToggleTheme ?? props.toggleTheme;
  const name: string = String(user.name || (user.email ? String(user.email).split('@')[0] : '') || 'دوست من');
  const isUni = String(user.grade || '').includes('دانشگاه');

  const avatarKey = 'sherpider_avatar_' + (user.id || 'guest');
  const [avatar, setAvatar] = useState<string>(() => { try { return localStorage.getItem(avatarKey) || ''; } catch (e) { return ''; } });
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);

  const level = [
    isUni ? 'دانشجو' : user.grade,
    user.major && user.major !== 'عمومی' ? user.major : '',
    isUni ? '' : user.year,
  ].filter(Boolean).join(' · ');

  const onPhoto = async (f?: File) => {
    if (!f) return;
    try {
      const url = await toAvatar(f);
      localStorage.setItem(avatarKey, url);
      setAvatar(url);
    } catch (e) { window.alert('نتونستم این عکس رو بخونم؛ یه عکس دیگه امتحان کن.'); }
  };

  // یادآوری‌ها
  const rem = useMemo(() => {
    const ex = [
      ...readList('db_uni_exams').map(e => ({ title: String(e.title || ''), sub: String(e.course || ''), date: e.date as string | undefined, hs: false })),
      ...readList('db_exams').map(e => ({ title: String(e.title || ''), sub: String(e.subject || ''), date: e.date as string | undefined, hs: true })),
    ]
      .map(e => ({ ...e, d: daysLeft(e.date) }))
      .filter((e): e is typeof e & { d: number } => e.d !== null && e.d >= 0 && e.d <= 14)
      .sort((a, b) => a.d - b.d);
    const hw = readList('db_homework').filter(h => h.status !== 'completed' && h.completed !== true);
    return { ex, hw };
  }, [open, user.id]);
  
  const badge = rem.ex.filter(e => e.d <= 7).length + (rem.hw.length ? 1 : 0);

  const iconBtn = 'relative w-10 h-10 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors';

  return (
    <>
     <header className="sticky top-4 z-30 mx-auto max-w-4xl w-[calc(100%-2rem)] bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-xl border border-gray-200/50 dark:border-white/10 rounded-3xl shadow-lg transition-all">
  <div className="px-4 sm:px-6">
    
    {/* ردیف اول: لوگو و دکمه‌های اکشن */}
    <div className="flex items-center justify-between h-14">
      <div className="flex items-center gap-2 cursor-pointer" onClick={() => go('dashboard')}>
        <SpiderLogo />
        <span className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">Sp<span className="text-red-600">y</span>ra</span>
      </div>
      
      <div className="flex items-center gap-1">
        <button onClick={() => setOpen(true)} aria-label="یادآوری‌ها" className={iconBtn}>
          <Bell size={22} />
          {badge > 0 && (
            <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white dark:border-[#0a0a0a]">
              {badge > 9 ? '9+' : badge}
            </span>
          )}
        </button>
        {typeof toggle === 'function' && (
          <button onClick={() => toggle()} aria-label="تغییر تم" className={iconBtn}>
            {props.darkMode ? <Sun size={22} /> : <Moon size={22} />}
          </button>
        )}
        <button onClick={() => go('profile')} aria-label="پروفایل" className={iconBtn + (props.currentPage === 'profile' ? ' !text-red-600 bg-red-500/10' : '')}>
          <UserIcon size={22} />
        </button>
      </div>
    </div>

    {/* ردیف دوم: پروفایل کاربر */}
    <div className="flex items-center gap-3 pb-3 pt-1 border-t border-gray-100/50 dark:border-white/5">
      <button onClick={() => fileRef.current?.click()} aria-label="تغییر عکس" className="relative shrink-0 group">
        {avatar ? (
          <img src={avatar} alt="" className="w-10 h-10 rounded-full object-cover ring-2 ring-red-500/50 group-hover:ring-red-500 transition-all" />
        ) : (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-red-800 text-white font-black text-lg flex items-center justify-center ring-2 ring-red-500/30 group-hover:ring-red-500 transition-all">
            {name.trim().charAt(0).toUpperCase()}
          </div>
        )}
      </button>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { onPhoto(e.target.files?.[0]); e.target.value = ''; }} />

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400 truncate">
          {greeting()} {todayFa() ? ' · ' + todayFa() : ''}
        </p>
        <p className="font-bold text-sm text-gray-900 dark:text-white truncate leading-tight mt-0.5">{name}</p>
      </div>
    </div>
  </div>
</header>

      {/* پنل یادآوری‌ها (Dropdown) */}
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div key="rbd" className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          )}
          {open && (
            <motion.div
              key="rpanel"
              // فاصله از بالا (top) اصلاح شد تا روی ردیف دوم نیفته
              className="fixed z-[81] left-3 right-3 sm:right-auto sm:w-80 top-[calc(env(safe-area-inset-top,0px)+70px)] sm:top-[calc(env(safe-area-inset-top,0px)+80px)] bg-white dark:bg-[#111] border border-gray-200 dark:border-white/10 rounded-2xl shadow-2xl p-4 max-h-[75vh] overflow-y-auto"
              initial={{ opacity: 0, y: -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-black text-gray-900 dark:text-white">یادآوری‌ها</h3>
                <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-red-500 transition-colors bg-gray-100 dark:bg-white/5 p-1 rounded-full"><X size={18} /></button>
              </div>

              {rem.ex.length === 0 && rem.hw.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-500">فعلاً چیزی نداری.</p>
                  <p className="text-xs text-gray-400 mt-1">خوش بگذره 🎉</p>
                </div>
              )}

              {rem.ex.length > 0 && (
                <div className="space-y-2 mb-4">
                  <p className="text-xs font-bold text-gray-500 mb-2">امتحان‌های پیش‌رو</p>
                  {rem.ex.map((e, i) => (
                    <button
                      key={i}
                      onClick={() => { if (e.hs) { setOpen(false); go('exams'); } else { setOpen(false); go('university'); } }}
                      className="w-full flex items-center justify-between gap-2 bg-gray-50 hover:bg-gray-100 dark:bg-white/5 dark:hover:bg-white/10 rounded-xl p-3 text-right transition-colors"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-gray-900 dark:text-white truncate">{e.title}</span>
                        {e.sub && <span className="block text-xs text-gray-500 truncate mt-0.5">{e.sub}</span>}
                      </span>
                      <span className={'text-[11px] px-2 py-1 rounded-md font-bold whitespace-nowrap ' + chipCls(e.d)}>{e.d === 0 ? 'امروز' : e.d + ' روز'}</span>
                    </button>
                  ))}
                </div>
              )}

              {rem.hw.length > 0 && (
                <button onClick={() => { setOpen(false); go('homework'); }} className="w-full flex items-center justify-between bg-orange-50 hover:bg-orange-100 dark:bg-orange-900/20 dark:hover:bg-orange-900/40 text-orange-700 dark:text-orange-300 rounded-xl p-3 transition-colors">
                  <span className="text-sm font-bold">{rem.hw.length} تکلیف انجام‌نشده</span>
                  <span className="text-xs font-bold">مشاهده ←</span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}