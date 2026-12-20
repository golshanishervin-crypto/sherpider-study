import { useState, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, GraduationCap, ListChecks, Timer, BarChart3, LayoutGrid, Calendar, CalendarDays,
  Target, CheckSquare, Activity, Layers, Gamepad2, HelpCircle, BookOpen, User, X, Users, Settings, Award
} from 'lucide-react';

// کلید صفحه‌ی دانشگاه (UniversityHub) توی App.tsx؛ اگه با اسم دیگه‌ای باز می‌شه، اینجا عوضش کن
const UNI_PAGE = 'university';

const H = 64;   // ارتفاع نوار
const BH = 14;  // ارتفاع قوس بالای تب فعال
const R = H / 2;
const BW = 30;  // نصف عرض قوس
const r1 = (n: number) => Math.round(n * 10) / 10;

type Props = { currentPage?: string; onNavigate?: (page: string) => void; user?: any; [k: string]: any };
type Tab = { id: string; label: string; icon: typeof Home; pages: string[] };

const readGrade = (u?: any): string => {
  try {
    const s = JSON.parse(localStorage.getItem('currentUser') || '{}');
    return String(u?.grade ?? u?.user_metadata?.grade ?? s.grade ?? s.user_metadata?.grade ?? '');
  } catch (e) { return String(u?.grade ?? ''); }
};

export default function GlassNav(props: Props) {
  // اسم پراپ‌ها انعطاف‌پذیره تا با BottomNav قدیمی هم جور باشه
  const cur: string = props.currentPage ?? props.current ?? props.activePage ?? props.page ?? props.active ?? 'dashboard';
  const go = (p: string) => {
    const f = props.onNavigate ?? props.onChange ?? props.setCurrentPage ?? props.onTabChange ?? props.setPage;
    if (typeof f === 'function') f(p);
  };
  const isUni = readGrade(props.user).includes('دانشگاه');

  const tabs: Tab[] = [
    { id: 'home', label: 'خانه', icon: Home, pages: ['dashboard'] },
    isUni
      ? { id: 'study', label: 'دانشگاه', icon: GraduationCap, pages: [UNI_PAGE] }
      : { id: 'study', label: 'تکالیف', icon: ListChecks, pages: ['homework', 'tasks'] },
    { id: 'timer', label: 'تایمر', icon: Timer, pages: ['timer'] },
    { id: 'stats', label: 'آمار', icon: BarChart3, pages: ['stats'] },
    { id: 'more', label: 'بیشتر', icon: LayoutGrid, pages: [] },
  ];

  // بخش‌هایی که توی «بیشتر» میان (برای دانشگاه، تست‌زنی کنکور نشون داده نمی‌شه)
  const more = [
    { page: 'timetable', label: 'برنامه‌ی هفتگی', icon: Calendar },
    { page: 'exams', label: 'امتحانات', icon: Target },
    { page: 'tasks', label: 'کارها', icon: CheckSquare },
    ...(isUni ? [{ page: 'homework', label: 'تکالیف', icon: ListChecks }] : []),
    { page: 'calendar', label: 'تقویم', icon: CalendarDays },
    { page: 'activities', label: 'فعالیت‌ها', icon: Activity },
    { page: 'flashcards', label: 'فلش‌کارت', icon: Layers },
    { page: 'study-groups', label: 'گروه های مطالعه', icon: Users},
    ...(isUni ? [] : [{ page: 'quizzes', label: 'تست‌زنی', icon: HelpCircle }]),
    { page: 'game', label: 'بازی تمرکز', icon: Gamepad2 },
    { page: 'missions', label: 'عملیات‌ها', icon: Target },
    { page: 'xp-shop', label: 'فروشگاه XP', icon: Award },
    { page: 'guide', label: 'راهنما', icon: BookOpen },
    { page: 'profile', label: 'پروفایل', icon: User },
    { page: 'settings', label: 'تنظیمات', icon: Settings },
  ].filter(m => {
    // 👇 فیلتر هوشمند: اگر دانشجو بود، تکالیف، امتحانات و عملیات‌ها رو نشون نده
    if (isUni && (m.page === 'exams' || m.page === 'homework' || m.page === 'missions')) {
      return false; // حذف شود
    }
    return true; // بقیه بمونن
  });
  


  const idx = tabs.findIndex(t => t.pages.includes(cur));
  const active = idx === -1 ? tabs.length - 1 : idx;

  const [open, setOpen] = useState(false);
  const [geo, setGeo] = useState({ W: 360, cx: 180 });
  const wrap = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);

  // موقعیت تب فعال رو اندازه می‌گیریم (برای راست‌چین هم درست کار می‌کنه)
  useLayoutEffect(() => {
    const measure = () => {
      const w = wrap.current, b = btns.current[active];
      if (!w || !b) return;
      const W = w.clientWidth, cx = b.offsetLeft + b.offsetWidth / 2;
      setGeo(g => (g.W === W && Math.abs(g.cx - cx) < 0.5 ? g : { W, cx }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [active, isUni]);

  const { W } = geo;
  const c = Math.max(R + BW, Math.min(W - R - BW, geo.cx));
  const y0 = BH, y1 = BH + H;
  const d =
    'M ' + r1(R) + ' ' + y0 +
    ' L ' + r1(c - BW) + ' ' + y0 +
    ' C ' + r1(c - BW + 14) + ' ' + y0 + ' ' + r1(c - BW + 10) + ' 0.8 ' + r1(c) + ' 0.8' +
    ' C ' + r1(c + BW - 10) + ' 0.8 ' + r1(c + BW - 14) + ' ' + y0 + ' ' + r1(c + BW) + ' ' + y0 +
    ' L ' + r1(W - R) + ' ' + y0 +
    ' A ' + R + ' ' + R + ' 0 0 1 ' + r1(W - R) + ' ' + y1 +
    ' L ' + r1(R) + ' ' + y1 +
    ' A ' + R + ' ' + R + ' 0 0 1 ' + r1(R) + ' ' + y0 + ' Z';

  const onTab = (t: Tab) => {
    if (t.id === 'more') setOpen(true);
    else go(t.pages[0]);
  };

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),8px)] pointer-events-none">
        <div ref={wrap} className="relative w-full max-w-md pointer-events-auto" style={{ height: H + BH }}>
          <svg width={W} height={H + BH} className="absolute inset-0 overflow-visible drop-shadow-[0_0_5px_rgba(255,45,61,0.4)] dark:drop-shadow-[0_0_8px_rgba(255,45,61,0.7)]">
            <motion.path
              initial={false}
              animate={{ d }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
              className="fill-white/95 dark:fill-[#0c0c0e]/90"
              stroke="#ff2d3d"
              strokeWidth={1.6}
            />
          </svg>

          <div className="absolute inset-x-0 bottom-0 flex px-[34px]" style={{ height: H }}>
            {tabs.map((t, i) => {
              const on = i === active;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  ref={el => { btns.current[i] = el; }}
                  onClick={() => onTab(t)}
                  aria-label={t.label}
                  className="flex-1 flex flex-col items-center justify-center gap-0.5 outline-none"
                >
                  <span className={'transition-all duration-300 ' + (on ? '-translate-y-2.5 text-red-600 dark:text-white drop-shadow-[0_0_8px_rgba(255,45,61,0.6)]' : 'text-zinc-500 dark:text-zinc-400')}>
                    <Icon size={on ? 24 : 22} strokeWidth={on ? 2.4 : 2} />
                  </span>
                  <span className={'text-[10px] font-bold transition-all duration-300 ' + (on ? 'text-red-600 dark:text-white -translate-y-1' : 'text-zinc-500')}>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {createPortal(
      <AnimatePresence>
        {open && (
          <motion.div key="bd" className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
        )}
        {open && (
          <motion.div
            key="sheet"
            className="fixed inset-x-0 bottom-0 z-[95] rounded-t-3xl bg-white dark:bg-[#0b0b0d] border-t border-red-500/60 p-5 pb-[max(env(safe-area-inset-bottom),20px)] shadow-[0_-10px_40px_rgba(255,45,61,0.25)]"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-gray-900 dark:text-white font-black text-lg">همه‌ی بخش‌ها</h3>
              <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-gray-900 dark:hover:text-white p-1"><X size={24} /></button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {more.map(m => {
                const Icon = m.icon;
                const on = cur === m.page;
                return (
                  <button
                    key={m.page}
                    onClick={() => { setOpen(false); go(m.page); }}
                    className={'flex flex-col items-center gap-2 rounded-2xl p-3 border transition-colors ' + (on ? 'border-red-500 bg-red-500/10 text-gray-900 dark:text-white' : 'border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 text-gray-800 dark:text-zinc-200 hover:border-red-500/60')}
                  >
                    <Icon size={24} className={on ? 'text-red-500' : 'text-gray-700 dark:text-white'} />
                    <span className="text-xs font-bold text-center">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>,
        document.body
      )}
    </>
  );
}
