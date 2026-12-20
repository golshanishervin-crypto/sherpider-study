import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Clock, Flame, Target, BookOpen, Zap, BrainCircuit,
  TrendingUp, Calendar as CalendarIcon, ChevronLeft,
  Briefcase, FileText, CheckCircle2, Play, Plus, Pencil, Target as TargetIcon, Users
} from 'lucide-react';
import JalaliDateInput from '../components/JalaliDateInput';

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    const end = Number(value) || 0;
    const duration = 850;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (end - start) * eased;
      setDisplay(decimals > 0 ? Number(current.toFixed(decimals)) : Math.round(current));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, decimals]);

  return <>{decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString('fa-IR')}</>;
}

function getJalaliInfo(date: Date = new Date()) {
  try {
    const day = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric' }).format(date);
    const monthYear = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'long', year: 'numeric' }).format(date);
    const weekday = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long' }).format(date);
    const jsDay = date.getDay();
    const persianWeekdayIdx = (jsDay + 1) % 7; // شنبه = 0 ... جمعه = 6
    return { day, monthYear, weekday, persianWeekdayIdx };
  } catch {
    return { day: '۲۴', monthYear: 'آذر ۱۴۰۵', weekday: 'سه‌شنبه', persianWeekdayIdx: 3 };
  }
}

export default function DashboardPage({ user, onNavigate }: { user: any, onNavigate: (page: string) => void }) {
  const [greeting, setGreeting] = useState('سلام');
  const [homeworks, setHomeworks] = useState<any[]>([]);
  const [uniProjects, setUniProjects] = useState<any[]>([]);
  const [uniCourses, setUniCourses] = useState<any[]>([]);
  const [stats, setStats] = useState({ studyHours: 0, streak: 0, completedHW: 0, totalHW: 0 });

  const [konkurDate, setKonkurDate] = useState(localStorage.getItem('sherpider_konkur_date') || '');
  const [nahayiDate, setNahayiDate] = useState(localStorage.getItem('sherpider_nahayi_date') || '');
  const [editingKonkur, setEditingKonkur] = useState(false);
  const [editingNahayi, setEditingNahayi] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
const [dailyGoalHours, setDailyGoalHours] = useState<number>(() => {
  const saved = Number(localStorage.getItem('sherpider_daily_goal'));
  return saved > 0 ? saved : 4;
});
const [goalInput, setGoalInput] = useState('4');

  const [now, setNow] = useState(new Date());
  const jalali = getJalaliInfo(now);

  const isUni = Boolean(
  String(user?.grade || '').includes('دانشگاه') ||
  String(user?.level || '').includes('دانشگاه') ||
  user?.accountType === 'uni' ||
  false
);
  const userName = user?.name || user?.email?.split('@')[0] || 'دوست من';

  const calculateDaysLeft = (targetDate: string) => {
    if (!targetDate) return 0;
    try {
      const target = new Date(targetDate).getTime();
      const current = new Date().getTime();
      const diff = target - current;
      return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
    } catch {
      return 0;
    }
  };

  const konkurDays = calculateDaysLeft(konkurDate);
  const nahayiDays = calculateDaysLeft(nahayiDate);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
  const onDataUpdated = () => {
    try {
      const dbSessions = JSON.parse(localStorage.getItem('db_study_sessions') || '[]');
      let totalMinutes = 0;
      dbSessions.forEach((s: any) => {
        totalMinutes += Number(s.duration_minutes || s.duration || 0);
      });
      setStats((prev) => ({
        ...prev,
        studyHours: Number((totalMinutes / 60).toFixed(1)),
        streak: Number((JSON.parse(localStorage.getItem('currentUser') || '{}')).streak || 0),
      }));
    } catch (e) {}
  };

  window.addEventListener('spyra-data-updated', onDataUpdated);
  return () => window.removeEventListener('spyra-data-updated', onDataUpdated);
}, []);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('صبح بخیر');
    else if (hour < 18) setGreeting('عصر بخیر');
    else setGreeting('شب بخیر');

    try {
      const dbHomework = JSON.parse(localStorage.getItem('db_homework') || '[]');
      setHomeworks(
        dbHomework
          .filter((h: any) => h.status !== 'completed' && h.completed !== true)
          .slice(0, 3)
      );
      setUniProjects(JSON.parse(localStorage.getItem('db_uni_projects') || '[]').slice(0, 3));
      setUniCourses(JSON.parse(localStorage.getItem('db_uni_courses') || '[]'));

      const dbSessions = JSON.parse(localStorage.getItem('db_study_sessions') || '[]');
      let totalMinutes = 0;
      dbSessions.forEach((s: any) => {
        totalMinutes += Number(s.duration_minutes || s.duration || 0);
      });

      const completedCount = dbHomework.filter(
        (h: any) => h.status === 'completed' || h.completed === true
      ).length;

      setStats({
        studyHours: Number((totalMinutes / 60).toFixed(1)),
        streak: dbSessions.length > 0 ? Math.min(dbSessions.length, 7) : 0,
        completedHW: completedCount,
        totalHW: dbHomework.length
      });
    } catch (error) {
      console.error('Dashboard load error:', error);
    }
  }, [isUni]);

  const targetHours = dailyGoalHours > 0 ? dailyGoalHours : 4;
const progressPercent = Math.min(100, Math.round((stats.studyHours / targetHours) * 100));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;
  const activeMissionsCount = isUni ? uniProjects.length : homeworks.length;
  const missionsWidth = Math.min(100, activeMissionsCount * 25 || 18) + '%';

  return (
    <div dir="rtl" className="space-y-5 animate-in fade-in duration-500 pb-28 relative z-10 max-w-5xl mx-auto overflow-visible">
  
  {/* پس‌زمینه ساده و گرم Spyra */}
<div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden bg-gradient-to-br from-[#f4dfd9] via-[#efe4ea] to-[#dfe7f5] dark:from-[#120c10] dark:via-[#141018] dark:to-[#0a0f1a]">
  {/* هاله‌های نوری نرم بدون هیچ نقطه یا خط */}
  <div className="absolute -top-24 -right-24 w-[26rem] h-[26rem] bg-[#E23636]/25 rounded-full blur-[110px]" />
  <div className="absolute top-1/4 -left-24 w-[24rem] h-[24rem] bg-[#0047BB]/20 rounded-full blur-[110px]" />
  <div className="absolute bottom-0 right-1/4 w-[22rem] h-[22rem] bg-orange-400/20 rounded-full blur-[100px]" />
</div>
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-visible">

    {/* ===== کارت اصلی قرمز چندلایه (Hero) ===== */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="lg:col-span-8 relative overflow-visible rounded-[2.4rem] p-5 md:p-7 text-white shadow-2xl shadow-[#E23636]/30 border border-white/20 z-20"
      style={{ background: 'linear-gradient(135deg, #E23636 0%, #9e1414 52%, #1f0404 100%)' }}
    >
      {/* لایه پس‌زمینه دون‌دونی و بافت نقطه‌ای */}
      <div className="absolute inset-0 rounded-[2.4rem] overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)',
            backgroundSize: '18px 18px'
          }}
        />
        <div className="absolute -top-20 -right-16 w-64 h-64 bg-white/15 blur-3xl rounded-full" />
        <div className="absolute -bottom-24 -left-16 w-64 h-64 bg-[#0047BB]/40 blur-3xl rounded-full" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_55%)]" />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-5">

        {/* پنل شیشه‌ای سمت راست: اطلاعات و دکمه‌ها */}
        <div className="flex-1 space-y-4 bg-black/20 backdrop-blur-md border border-white/15 rounded-[1.8rem] p-4 md:p-5 shadow-inner">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold text-white">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              {isUni ? 'فضای دانشگاهی Spyra' : 'فضای کنکور و مدرسه Spyra'}
            </div>
            <span className="text-[11px] text-red-100/90 font-medium">{jalali.weekday}</span>
          </div>

          <div>
            <p className="text-red-100/90 text-xs font-medium mb-1">{greeting}، خوش آمدی 👋</p>
            <h1 className="text-2xl md:text-3xl font-black flex items-center gap-2 drop-shadow-sm">
              <span>{userName}</span>
              <span className="text-xl">🕷️</span>
            </h1>
            {(() => {
  try {
    const u = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (!u.equippedTitleName) return null;
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-white/20 border border-white/25 font-bold w-fit">
        {u.equippedTitleIcon || '🏅'} {u.equippedTitleName}
      </span>
    );
  } catch (e) { return null; }
})()}
          </div>

          {/* پیل‌های آمار داخل کارت */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 bg-black/35 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold">
              <Flame className="text-orange-400" size={15} />
              <AnimatedNumber value={stats.streak} /> روز متوالی
            </span>
            <span className="flex items-center gap-1.5 bg-black/35 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold">
              <Clock className="text-green-400" size={15} />
              <AnimatedNumber value={stats.studyHours} decimals={1} /> ساعت مطالعه
            </span>
          </div>

          {/* ۳ دکمه اصلی */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => onNavigate('timer')}
              className="flex-1 min-w-[120px] bg-white text-red-700 hover:bg-gray-100 font-black py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-black/20 transition-all active:scale-95 text-sm"
              >
              <Play size={17} fill="currentColor" />
              شروع تایمر
            </button>

            <button
              onClick={() => onNavigate(isUni ? 'university' : 'homework')}
              className="flex-1 min-w-[120px] bg-white/15 hover:bg-white/25 text-white font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 border border-white/20 backdrop-blur-md transition-all active:scale-95 text-sm"
            >
              {isUni ? <BookOpen size={17} /> : <Plus size={17} />}
              {isUni ? 'دروس دانشگاه' : 'تکلیف جدید'}
            </button>

            <button
              onClick={() => onNavigate('study-groups')}
              className="flex-1 min-w-[120px] bg-[#0047BB] hover:bg-[#003a9c] text-white font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 border border-blue-300/30 shadow-lg shadow-blue-900/30 transition-all active:scale-95 text-sm"
            >
              <Users size={17} />
              گروه‌های مطالعه
            </button>
          </div>
        </div>

        {/* پنل بزرگ و خفن دایره هدف مطالعه */}
        <div className="flex flex-col items-center justify-center shrink-0 self-center">
          <div className="relative w-40 h-40 md:w-48 md:h-48 flex items-center justify-center">
            {/* هاله نورانی پشت دایره */}
            <div className="absolute inset-3 rounded-full bg-white/20 blur-xl animate-pulse pointer-events-none" />
            <div className="absolute inset-5 rounded-full bg-orange-400/25 blur-2xl pointer-events-none" />

            <svg className="w-full h-full -rotate-90 relative z-10" viewBox="0 0 100 100">
              <defs>
                <linearGradient id="goalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="55%" stopColor="#ffd6a5" />
                  <stop offset="100%" stopColor="#ffb703" />
                </linearGradient>
              </defs>
              {/* حلقه زمینه */}
              <circle
                cx="50" cy="50" r={radius}
                className="text-black/30"
                strokeWidth="7" stroke="currentColor" fill="transparent"
              />
              {/* حلقه نقطه‌چین تزئینی */}
              <circle
                cx="50" cy="50" r={radius - 6}
                className="text-white/25"
                strokeWidth="1.2" stroke="currentColor" fill="transparent"
                strokeDasharray="3 4"
              />
              {/* حلقه پیشرفت اصلی */}
              <circle
                cx="50" cy="50" r={radius}
                stroke="url(#goalGrad)"
                strokeWidth="7.5"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-700 drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]"
              />
            </svg>

            {/* هسته شیشه‌ای وسط دایره */}
<div className="absolute inset-3 rounded-full bg-white/10 backdrop-blur-md border border-white/25 shadow-inner flex flex-col items-center justify-center z-20 text-center">
  <span className="text-2xl md:text-3xl font-black text-white drop-shadow">
    <AnimatedNumber value={progressPercent} />٪
  </span>
  <span className="text-[10px] md:text-[11px] text-white/85 font-bold mt-0.5">هدف مطالعه</span>
  <span className="text-[9px] text-orange-200 mt-0.5">از {targetHours} ساعت</span>

  {/* دکمه ویرایش هدف */}
  <button
    onClick={() => {
      setGoalInput(String(targetHours));
      setEditingGoal(true);
    }}
    className="mt-1.5 px-2 py-0.5 rounded-lg bg-black/30 hover:bg-black/50 border border-white/20 text-[9px] text-white font-bold flex items-center gap-1 transition-colors"
    title="تغییر هدف مطالعه"
  >
    <Pencil size={10} />
    تغییر هدف
  </button>
</div>
          </div>
        </div>

      </div>
    </motion.div>

    {/* ===== ویجت تقویم و روزشمار ===== */}
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="lg:col-span-4 bg-gradient-to-br from-white/95 via-rose-50/80 to-gray-100/90 dark:from-[#17171c]/90 dark:via-[#121216]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2.4rem] p-5 shadow-[0_10px_35px_rgba(226,54,54,0.08)] flex flex-col justify-between relative overflow-visible z-40"
    >
      {/* هدر تقویم با ترازبندی درست عدد و ماه */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#E23636] to-[#9e1414] text-white flex flex-col items-center justify-center shadow-lg shadow-[#E23636]/25">
            <span className="text-xl font-black leading-none">{jalali.day}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-black text-gray-800 dark:text-white leading-tight">{jalali.monthYear}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{jalali.weekday}</span>
          </div>
        </div>

        <button
          onClick={() => onNavigate('calendar')}
          className="p-2.5 rounded-xl bg-[#E23636]/10 text-[#E23636] hover:bg-[#E23636] hover:text-white transition-colors shadow-sm"
          title="باز کردن تقویم"
        >
          <CalendarIcon size={18} />
        </button>
      </div>

      {/* نوار روزهای هفته با هایلایت روز واقعی */}
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] mb-4">
        {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map((d, idx) => (
          <div
            key={idx}
            className={"py-1.5 rounded-xl font-bold transition-all " + (
              idx === jalali.persianWeekdayIdx
                ? 'bg-[#E23636] text-white shadow-md shadow-[#E23636]/30 scale-105'
                : 'bg-white/70 dark:bg-white/5 text-gray-500 dark:text-gray-400 border border-gray-200/60 dark:border-white/5'
            )}
          >
            {d}
          </div>
        ))}
      </div>

      {/* روزشمارها */}
      <div className="space-y-2.5 relative">
        {!isUni ? (
          <>
            <div className="rounded-2xl bg-gradient-to-l from-orange-500/15 to-orange-500/5 border border-orange-500/25 p-3 relative overflow-visible shadow-sm">
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-1.5 text-orange-600 dark:text-orange-400 font-bold text-xs">
                  <TargetIcon size={16} />
                  <span>کنکور سراسری</span>
                </div>
                <button
                  onClick={() => { setEditingNahayi(false); setEditingKonkur(!editingKonkur); }}
                  className="text-gray-500 hover:text-orange-500 transition-colors p-1"
                >
                  <Pencil size={15} />
                </button>
              </div>

              {editingKonkur ? (
                <div className="space-y-2 mt-2">
                  <div className="text-gray-900 dark:text-white">
                    <JalaliDateInput value={konkurDate} onChange={(d) => setKonkurDate(d)} />
                  </div>
                  <button
                    onClick={() => { localStorage.setItem('sherpider_konkur_date', konkurDate); setEditingKonkur(false); }}
                    className="w-full bg-orange-500 text-white text-xs font-bold py-2 rounded-xl"
                  >
                    ذخیره تاریخ
                  </button>
                </div>
              ) : (
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-black text-orange-500"><AnimatedNumber value={konkurDays} /></span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">روز مانده</span>
                </div>
              )}
            </div>
            <div className="rounded-2xl bg-gradient-to-l from-blue-500/15 to-blue-500/5 border border-blue-500/25 p-3 relative overflow-visible shadow-sm">
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-bold text-xs">
                  <BookOpen size={16} />
                  <span>امتحانات نهایی</span>
                </div>
                <button
                  onClick={() => { setEditingKonkur(false); setEditingNahayi(!editingNahayi); }}
                  className="text-gray-500 hover:text-blue-500 transition-colors p-1"
                >
                  <Pencil size={15} />
                </button>
              </div>

              {editingNahayi ? (
                <div className="space-y-2 mt-2">
                  <div className="text-gray-900 dark:text-white">
                    <JalaliDateInput value={nahayiDate} onChange={(d) => setNahayiDate(d)} />
                  </div>
                  <button
                    onClick={() => { localStorage.setItem('sherpider_nahayi_date', nahayiDate); setEditingNahayi(false); }}
                    className="w-full bg-blue-500 text-white text-xs font-bold py-2 rounded-xl"
                  >
                    ذخیره تاریخ
                  </button>
                </div>
              ) : (
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-black text-blue-500"><AnimatedNumber value={nahayiDays} /></span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">روز مانده</span>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <button
              onClick={() => onNavigate('university')}
              className="w-full flex items-center justify-between p-3 rounded-2xl bg-gradient-to-l from-[#0047BB]/15 to-[#0047BB]/5 border border-[#0047BB]/25 hover:border-[#0047BB]/50 transition-colors"
            >
              <div className="text-right">
                <p className="text-xs font-bold text-[#0047BB]">مرکز مدیریت دانشگاه</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">دروس و واحدهای ترم</p>
              </div>
              <ChevronLeft size={18} className="text-[#0047BB]" />
            </button>

            <button
              onClick={() => onNavigate('timetable')}
              className="w-full flex items-center justify-between p-3 rounded-2xl bg-gradient-to-l from-purple-500/15 to-purple-500/5 border border-purple-500/25 hover:border-purple-500/50 transition-colors"
            >
              <div className="text-right">
                <p className="text-xs font-bold text-purple-600 dark:text-purple-400">برنامه هفتگی دانشگاه</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">کلاس‌ها و ددلاین‌ها</p>
              </div>
              <ChevronLeft size={18} className="text-purple-500" />
            </button>
          </>
        )}
      </div>
    </motion.div>
  </div>
  {/* ===== ۴ کارت آماری ===== */}
<div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">

  {/* کارت ۱ */}
  <motion.button
    whileHover={{ y: -4 }}
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.1 }}
    onClick={() => onNavigate(isUni ? 'university' : 'missions')}
    className="relative overflow-hidden text-right bg-gradient-to-br from-white/95 via-rose-50/70 to-gray-100/90 dark:from-[#17171c]/90 dark:via-[#121216]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[1.8rem] p-4 shadow-[0_8px_25px_rgba(0,0,0,0.04)] hover:shadow-md transition-all"
  >
    <div className="absolute -top-6 -left-6 w-20 h-20 bg-[#E23636]/10 rounded-full blur-xl pointer-events-none" />
    <div className="flex items-center justify-between mb-2 relative z-10">
      <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
        {isUni ? 'پروژه‌های فعال' : 'عملیات‌های Spyra'}
      </span>
      <div className="p-2 rounded-xl bg-[#E23636]/15 text-[#E23636]">
        {isUni ? <Briefcase size={16} /> : <Target size={16} />}
      </div>
    </div>
    <div className="text-2xl font-black text-gray-900 dark:text-white relative z-10">
      <AnimatedNumber value={activeMissionsCount} />
      <span className="text-xs font-medium text-gray-400 mr-1">مورد</span>
    </div>
    <div className="mt-3 h-1.5 w-full bg-gray-200/80 dark:bg-white/10 rounded-full overflow-hidden relative z-10">
      <div
        className="h-full bg-gradient-to-l from-[#E23636] to-orange-400 rounded-full transition-all duration-700"
        style={{ width: missionsWidth }}
      />
    </div>
  </motion.button>

  {/* کارت ۲ */}
  <motion.button
    whileHover={{ y: -4 }}
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.15 }}
    onClick={() => onNavigate('stats')}
    className="relative overflow-hidden text-right bg-gradient-to-br from-white/95 via-emerald-50/70 to-gray-100/90 dark:from-[#17171c]/90 dark:via-[#121216]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[1.8rem] p-4 shadow-[0_8px_25px_rgba(0,0,0,0.04)] hover:shadow-md transition-all"
  >
    <div className="absolute -top-6 -left-6 w-20 h-20 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
    <div className="flex items-center justify-between mb-2 relative z-10">
      <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
        {isUni ? 'تعداد دروس' : 'تکالیف انجام‌شده'}
      </span>
      <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600">
        <CheckCircle2 size={16} />
      </div>
    </div>
    <div className="text-2xl font-black text-gray-900 dark:text-white relative z-10">
      {isUni ? (
        <AnimatedNumber value={uniCourses.length} />
      ) : (
        <>
          <AnimatedNumber value={stats.completedHW} />
          <span className="text-sm font-normal text-gray-400"> / {stats.totalHW}</span>
        </>
      )}
    </div>
    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-2 font-bold relative z-10">مشاهده آمار ←</p>
  </motion.button>

  {/* کارت ۳ */}
  <motion.button
    whileHover={{ y: -4 }}
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.2 }}
    onClick={() => onNavigate('stats')}
    className="relative overflow-hidden text-right bg-gradient-to-br from-white/95 via-blue-50/70 to-gray-100/90 dark:from-[#17171c]/90 dark:via-[#121216]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[1.8rem] p-4 shadow-[0_8px_25px_rgba(0,0,0,0.04)] hover:shadow-md transition-all"
  >
    <div className="absolute -top-6 -left-6 w-20 h-20 bg-[#0047BB]/10 rounded-full blur-xl pointer-events-none" />
    <div className="flex items-center justify-between mb-2 relative z-10">
      <span className="text-xs font-bold text-gray-500 dark:text-gray-400">ساعت مطالعه کل</span>
      <div className="p-2 rounded-xl bg-[#0047BB]/15 text-[#0047BB]">
        <TrendingUp size={16} />
      </div>
    </div>
    <div className="text-2xl font-black text-gray-900 dark:text-white relative z-10">
      <AnimatedNumber value={stats.studyHours} decimals={1} />
      <span className="text-xs font-medium text-gray-400 mr-1">ساعت</span>
    </div>
    <p className="text-[11px] text-[#0047BB] mt-2 font-bold relative z-10">تحلیل مطالعه ←</p>
  </motion.button>

  {/* کارت ۴ */}
  <motion.button
    whileHover={{ y: -4 }}
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.25 }}
    onClick={() => onNavigate('activities')}
    className="relative overflow-hidden text-right bg-gradient-to-br from-white/95 via-orange-50/70 to-gray-100/90 dark:from-[#17171c]/90 dark:via-[#121216]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[1.8rem] p-4 shadow-[0_8px_25px_rgba(0,0,0,0.04)] hover:shadow-md transition-all"
  >
    <div className="absolute -top-6 -left-6 w-20 h-20 bg-orange-500/10 rounded-full blur-xl pointer-events-none" />
    <div className="flex items-center justify-between mb-2 relative z-10">
      <span className="text-xs font-bold text-gray-500 dark:text-gray-400">روزهای متوالی</span>
      <div className="p-2 rounded-xl bg-orange-500/15 text-orange-500">
        <Flame size={16} />
      </div>
    </div>
    <div className="text-2xl font-black text-gray-900 dark:text-white relative z-10">
      <AnimatedNumber value={stats.streak} />
      <span className="text-xs font-medium text-gray-400 mr-1">روز</span>
    </div>
    <div className="flex gap-1 mt-3 relative z-10">
      {[1, 2, 3, 4, 5, 6, 7].map((d) => (
        <span
          key={d}
          className={"h-1.5 flex-1 rounded-full transition-all " + (
            d <= Math.max(1, stats.streak) ? 'bg-orange-500' : 'bg-gray-200 dark:bg-white/10'
          )}
        />
      ))}
    </div>
  </motion.button>
</div>

{/* ===== Bento Grid: عملیات‌ها، تست‌زنی/جزوه، مایلز ===== */}
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">

  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.25 }}
    onClick={() => onNavigate(isUni ? 'university' : 'missions')}
    className="md:col-span-2 bg-gradient-to-br from-white/95 via-gray-50/85 to-rose-50/70 dark:from-[#17171c]/90 dark:via-[#121216]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 p-5 md:p-6 rounded-[2rem] cursor-pointer group hover:border-[#E23636]/40 shadow-[0_8px_25px_rgba(0,0,0,0.04)] transition-all relative overflow-visible"
  >
    <div className="flex justify-between items-start mb-5 relative z-10">
      <div>
        <h2 className="text-lg font-black text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="p-2 rounded-xl bg-[#E23636]/10 text-[#E23636]">
            {isUni ? <Briefcase size={20} /> : <Target size={20} />}
          </span>
          {isUni ? 'پروژه‌های فعال دانشگاه' : 'عملیات‌های Spyra'}
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-xs">
          {isUni ? 'مدیریت ددلاین‌های پروژه‌های درسی' : 'اهداف بزرگت رو به مأموریت‌های کوچک تقسیم کن'}
        </p>
      </div>
      <ChevronLeft className="text-gray-400 group-hover:text-[#E23636] transition-colors" size={22} />
    </div>

    <div className="space-y-2.5 relative z-10">
      {isUni ? (
        uniProjects.length > 0 ? (
          uniProjects.map((p, i) => (
            <div key={i} className="flex items-center justify-between bg-white/80 dark:bg-white/5 p-3 rounded-xl border border-gray-200/70 dark:border-white/5 shadow-sm">
            <div className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-teal-500" />
                <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{p.title}</span>
              </div>
              <span className="text-xs text-teal-600 dark:text-teal-400 bg-teal-500/10 px-2.5 py-1 rounded-lg font-bold">
                {p.status || 'در حال انجام'}
              </span>
            </div>
          ))
        ) : (
          <p className="text-sm text-gray-400 text-center py-6">پروژه‌ای ثبت نکردی!</p>
        )
      ) : homeworks.length > 0 ? (
        homeworks.map((hw, i) => (
          <div key={i} className="flex items-center justify-between bg-white/80 dark:bg-white/5 p-3 rounded-xl border border-gray-200/70 dark:border-white/5 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-2 rounded-full bg-[#E23636]" />
              <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{hw.title}</span>
            </div>
            <span className="text-xs text-[#E23636] bg-[#E23636]/10 px-2.5 py-1 rounded-lg font-bold">
              {hw.subject || 'درس'}
            </span>
          </div>
        ))
      ) : (
        <p className="text-sm text-gray-400 text-center py-6">🎉 تکلیفی برای انجام نداری!</p>
      )}
    </div>
  </motion.div>

  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.3 }}
    onClick={() => onNavigate(isUni ? 'university' : 'quizzes')}
    className="bg-gradient-to-br from-white/95 via-purple-50/60 to-gray-100/90 dark:from-[#17171c]/90 dark:via-[#121216]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 p-6 rounded-[2rem] cursor-pointer group hover:border-purple-500/40 shadow-[0_8px_25px_rgba(0,0,0,0.04)] transition-all flex flex-col justify-between"
  >
    <div>
      <div className="w-11 h-11 rounded-2xl bg-purple-500/15 text-purple-500 flex items-center justify-center mb-4">
        {isUni ? <FileText size={22} /> : <CheckCircle2 size={22} />}
      </div>
      <h3 className="text-base font-black text-gray-900 dark:text-white mb-1">
        {isUni ? 'جزوه‌ها و تحقیق‌ها' : 'تست‌زنی هوشمند'}
      </h3>
      <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
        {isUni ? 'دسترسی به فایل‌ها و جزوات درسی' : 'آزمون‌های شبیه‌ساز کنکور'}
      </p>
    </div>
    <div className="mt-5 flex justify-end">
      <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center group-hover:bg-purple-500 group-hover:text-white transition-colors">
        <ChevronLeft size={16} />
      </div>
    </div>
  </motion.div>

  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.35 }}
    onClick={() => onNavigate('miles')}
    className="md:col-span-2 bg-gradient-to-r from-[#0047BB] via-[#00368f] to-[#001f54] border border-white/15 p-6 rounded-[2rem] cursor-pointer group shadow-lg shadow-blue-900/20 hover:shadow-xl transition-all relative overflow-hidden"
  >
    <div className="relative z-10">
      <h3 className="text-lg font-black text-white mb-2 flex items-center gap-2">
        دستیار هوشمند مایلز
        <BrainCircuit className="text-yellow-400" size={22} />
      </h3>
      <p className="text-blue-100 text-xs sm:text-sm max-w-md mb-4">
        هر سوال درسی داری، از مایلز بپرس. برنامه‌ریزی، تحلیل و مشاوره هوشمند!
      </p>
      <span className="inline-block bg-white text-[#0047BB] text-xs font-black px-4 py-2 rounded-xl shadow-md">
        شروع گفتگو
      </span>
    </div>
    <div className="absolute -right-6 -bottom-6 opacity-20 group-hover:opacity-35 transition-opacity pointer-events-none">
      <BrainCircuit size={150} className="text-blue-300" />
    </div>
  </motion.div>
</div>
{/* ===== دکمه‌های میان‌بر پایین ===== */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <button
          onClick={() => onNavigate('calendar')}
          className="bg-gradient-to-br from-white/95 to-gray-100/90 dark:from-[#17171c]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 p-4 rounded-2xl flex items-center justify-between group hover:border-[#E23636]/40 shadow-sm transition-all"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#E23636]/10 text-[#E23636]">
              <CalendarIcon size={18} />
            </div>
            <span className="text-sm font-bold text-gray-700 dark:text-gray-200">تقویم</span>
          </div>
          <ChevronLeft size={16} className="text-gray-400 group-hover:text-[#E23636] transition-colors" />
        </button>

        <button
          onClick={() => onNavigate('flashcards')}
          className="bg-gradient-to-br from-white/95 to-gray-100/90 dark:from-[#17171c]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 p-4 rounded-2xl flex items-center justify-between group hover:border-yellow-500/40 shadow-sm transition-all"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-yellow-500/15 text-yellow-600">
              <Zap size={18} />
            </div>
            <span className="text-sm font-bold text-gray-700 dark:text-gray-200">فلش‌کارت</span>
          </div>
          <ChevronLeft size={16} className="text-gray-400 group-hover:text-yellow-500 transition-colors" />
        </button>

        <button
          onClick={() => onNavigate('guide')}
          className="bg-gradient-to-br from-white/95 to-gray-100/90 dark:from-[#17171c]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 p-4 rounded-2xl flex items-center justify-between group hover:border-blue-500/40 shadow-sm transition-all"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/15 text-blue-600">
              <BookOpen size={18} />
            </div>
            <span className="text-sm font-bold text-gray-700 dark:text-gray-200">راهنما</span>
          </div>
          <ChevronLeft size={16} className="text-gray-400 group-hover:text-blue-500 transition-colors" />
        </button>

        <button
          onClick={() => onNavigate('profile')}
          className="bg-gradient-to-br from-white/95 to-gray-100/90 dark:from-[#17171c]/90 dark:to-[#0d0d11]/95 backdrop-blur-xl border border-white/80 dark:border-white/10 p-4 rounded-2xl flex items-center justify-between group hover:border-[#E23636]/40 shadow-sm transition-all"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#E23636]/10 text-[#E23636]">
              <Target size={18} />
            </div>
            <span className="text-sm font-bold text-gray-700 dark:text-gray-200">پروفایل</span>
          </div>
          <ChevronLeft size={16} className="text-gray-400 group-hover:text-[#E23636] transition-colors" />
        </button>
      </div>
      {/* 👇 پاپ‌آپ تغییر هدف مطالعه روزانه 👇 */}
{editingGoal && (
  <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="bg-[#16161c] border border-white/15 rounded-3xl p-5 w-full max-w-xs shadow-2xl text-white"
    >
      <h3 className="font-black text-base mb-1 flex items-center gap-2">
        🎯 هدف مطالعه روزانه
      </h3>
      <p className="text-xs text-gray-400 mb-4">
        چند ساعت در روز می‌خواهی مطالعه کنی؟
      </p>

      {/* انتخاب سریع */}
      <div className="grid grid-cols-4 gap-2 mb-3">
        {[1, 2, 3, 4, 6, 8].map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setGoalInput(String(h))}
            className={"py-1.5 rounded-xl text-xs font-bold border transition-all " + (
              Number(goalInput) === h
                ? 'bg-[#E23636] text-white border-[#E23636]'
                : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
            )}
          >
            {h} ساعت
          </button>
        ))}
      </div>

      {/* ورودی دستی */}
      <input
        type="number"
        min="1"
        max="24"
        step="0.5"
        value={goalInput}
        onChange={(e) => setGoalInput(e.target.value)}
        placeholder="مثلا 2.5"
        className="w-full p-3 rounded-2xl bg-black/50 border border-white/15 text-white font-bold text-center focus:outline-none focus:border-[#E23636] mb-4"
      />

      <div className="flex gap-2">
        <button
          onClick={() => {
            const val = Number(goalInput);
            if (!val || val <= 0) return;
            setDailyGoalHours(val);
            localStorage.setItem('sherpider_daily_goal', String(val));
            setEditingGoal(false);
          }}
          className="flex-1 bg-[#E23636] hover:bg-red-700 text-white font-bold py-2.5 rounded-xl transition-colors"
        >
          ذخیره هدف
        </button>
        <button
          onClick={() => setEditingGoal(false)}
          className="px-4 bg-white/10 hover:bg-white/20 text-gray-300 font-bold py-2.5 rounded-xl transition-colors"
        >
          انصراف
        </button>
      </div>
    </motion.div>
  </div>
)}
    </div>
  );
}