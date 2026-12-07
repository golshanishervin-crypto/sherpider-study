import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, Flame, Target, BookOpen, Zap, BrainCircuit, 
  TrendingUp, Calendar as CalendarIcon, ChevronLeft, 
  Briefcase, FileText, CheckCircle2, Play, Plus, Pencil, Target as TargetIcon
} from 'lucide-react';
import JalaliDateInput from '../components/JalaliDateInput';

export default function DashboardPage({ user, onNavigate }: { user: any, onNavigate: (page: string) => void }) {
  const [greeting, setGreeting] = useState('سلام');
  
  const [homeworks, setHomeworks] = useState<any[]>([]);
  const [uniProjects, setUniProjects] = useState<any[]>([]);
  const [uniCourses, setUniCourses] = useState<any[]>([]);
  const [stats, setStats] = useState({ studyHours: 0, streak: 0, completedHw: 0, totalHw: 0 });

  const [konkurDate, setKonkurDate] = useState(localStorage.getItem('sherpider_konkur_date') || '');
  const [nahayiDate, setNahayiDate] = useState(localStorage.getItem('sherpider_nahayi_date') || '');
  const [editingKonkur, setEditingKonkur] = useState(false);
  const [editingNahayi, setEditingNahayi] = useState(false);

  const isUni = user?.grade?.includes('دانشگاه') || user?.level?.includes('دانشگاه') || false;
  const userName = user?.name || user?.email?.split('@')[0] || 'دوست من';

  const calculateDaysLeft = (targetDate: string) => {
    if (!targetDate) return 0;
    try {
      const target = new Date(targetDate).getTime();
      const now = new Date().getTime();
      const diff = target - now;
      return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
    } catch { return 0; }
  };

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('صبح بخیر');
    else if (hour < 18) setGreeting('عصر بخیر');
    else setGreeting('شب بخیر');

    try {
      const dbHomework = JSON.parse(localStorage.getItem('db_homework') || '[]');
      setHomeworks(dbHomework.filter((h: any) => h.status !== 'completed' && h.completed !== true).slice(0, 3));
      
      setUniProjects(JSON.parse(localStorage.getItem('db_uni_projects') || '[]').slice(0, 3));
      setUniCourses(JSON.parse(localStorage.getItem('db_uni_courses') || '[]'));

      const dbSessions = JSON.parse(localStorage.getItem('db_study_sessions') || '[]');
      let totalMinutes = 0;
      dbSessions.forEach((s: any) => totalMinutes += Number(s.duration_minutes || s.duration || 0));

      const completedCount = dbHomework.filter((h: any) => h.status === 'completed' || h.completed === true).length;

      setStats({
        studyHours: Number((totalMinutes / 60).toFixed(1)),
        streak: dbSessions.length > 0 ? 3 : 0, 
        completedHw: completedCount,
        totalHw: dbHomework.length
      });
    } catch (error) {}
  }, [isUni]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-24 relative z-10 max-w-5xl mx-auto">
      {/* 🕷️ ۱. کارت هیرو */}
<motion.div 
  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
  className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#e11d2e] to-[#7a0a16] p-6 md:p-8 text-white shadow-2xl shadow-red-900/40"
>
  <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent bg-[length:20px_20px]"></div>
  <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/20 blur-3xl rounded-full"></div>
  
  <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
    <div>
      <p className="text-red-100 text-sm mb-1 font-medium">{greeting}، خوش آمدی</p>
      <h1 className="text-3xl md:text-4xl font-black mb-4 flex items-center gap-2">
        {userName} <span className="text-2xl">🕷️</span>
      </h1>
      <div className="flex items-center gap-4 text-sm font-medium">
        <span className="flex items-center gap-1.5 bg-black/20 px-3 py-1.5 rounded-xl backdrop-blur-sm">
          <Flame className="text-orange-400" size={16} /> {stats.streak} روز متوالی
        </span>
        <span className="flex items-center gap-1.5 bg-black/20 px-3 py-1.5 rounded-xl backdrop-blur-sm">
          <Clock className="text-green-400" size={16} /> {stats.studyHours} ساعت مطالعه
        </span>
      </div>
    </div>
    
    <div className="w-full md:w-auto flex flex-col gap-3">
       <button onClick={() => onNavigate('timer')} className="w-full md:w-48 bg-white text-red-700 hover:bg-gray-100 font-bold py-3 px-6 rounded-2xl shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2">
         <Play size={20} fill="currentColor" /> شروع تایمر
       </button>
       <button onClick={() => onNavigate(isUni ? 'university' : 'homework')} className="w-full md:w-48 bg-black/30 text-white hover:bg-black/40 font-bold py-3 px-6 rounded-2xl backdrop-blur-md transition-all flex items-center justify-center gap-2 border border-white/10">
         {isUni ? <BookOpen size={20} /> : <Plus size={20} />} 
         {isUni ? 'دروس دانشگاه' : 'تکلیف جدید'}
       </button>
    </div>
  </div>
</motion.div>

{/* 📅 ۲. کارت‌های روزشمار کنکور و نهایی */}
{!isUni && (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
   <div className={`bg-white/60 dark:bg-[#0a0a0a]/60 backdrop-blur-xl border border-gray-200/60 dark:border-orange-500/20 p-5 rounded-3xl shadow-lg relative group transition-all ${editingKonkur ? 'overflow-visible z-50' : 'overflow-hidden'}`}>
      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 blur-2xl rounded-full group-hover:bg-orange-500/20 transition-all"></div>
      <div className="flex justify-between items-center mb-4 relative z-10">
        <div className="flex items-center gap-2 text-orange-500 font-bold">
          <TargetIcon size={20} />
          <span>کنکور سراسری</span>
        </div>
        <button onClick={() => setEditingKonkur(!editingKonkur)} className="text-gray-400 hover:text-orange-500 transition-colors">
          <Pencil size={18} />
        </button>
      </div>
      
      {editingKonkur ? (
        <div className="space-y-3 relative z-10">
          <div className="text-gray-800 dark:text-white">
            <JalaliDateInput value={konkurDate} onChange={(d) => setKonkurDate(d)} />
          </div>
          <button onClick={() => { localStorage.setItem('sherpider_konkur_date', konkurDate); setEditingKonkur(false); }} className="bg-orange-500 text-white px-4 py-2 rounded-xl w-full font-bold text-sm">ذخیره تاریخ</button>
        </div>
      ) : (
        <div className="flex items-end justify-between relative z-10">
          <span className="text-5xl font-black text-orange-500 tracking-tighter">{calculateDaysLeft(konkurDate)}</span>
          <span className="text-sm text-gray-500 dark:text-gray-400 mb-1">روز مانده</span>
        </div>
      )}
    </div>
    <div className={`bg-white/60 dark:bg-[#0a0a0a]/60 backdrop-blur-xl border border-gray-200/60 dark:border-blue-500/20 p-5 rounded-3xl shadow-lg relative group transition-all ${editingNahayi ? 'overflow-visible z-50' : 'overflow-hidden'}`}>
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-2xl rounded-full group-hover:bg-blue-500/20 transition-all"></div>
      <div className="flex justify-between items-center mb-4 relative z-10">
        <div className="flex items-center gap-2 text-blue-500 font-bold">
          <BookOpen size={20} />
          <span>امتحانات نهایی</span>
        </div>
        <button onClick={() => setEditingNahayi(!editingNahayi)} className="text-gray-400 hover:text-blue-500 transition-colors">
          <Pencil size={18} />
        </button>
      </div>
      
      {editingNahayi ? (
        <div className="space-y-3 relative z-10">
          <div className="text-gray-800 dark:text-white">
            <JalaliDateInput value={nahayiDate} onChange={(d) => setNahayiDate(d)} />
          </div>
          <button onClick={() => { localStorage.setItem('sherpider_nahayi_date', nahayiDate); setEditingNahayi(false); }} className="bg-blue-500 text-white px-4 py-2 rounded-xl w-full font-bold text-sm">ذخیره تاریخ</button>
        </div>
      ) : (
        <div className="flex items-end justify-between relative z-10">
          <span className="text-5xl font-black text-blue-500 tracking-tighter">{calculateDaysLeft(nahayiDate)}</span>
          <span className="text-sm text-gray-500 dark:text-gray-400 mb-1">روز مانده</span>
        </div>
      )}
    </div>
  </div>
)}
{/* 🎯 ۳. گرید جعبه‌ای (Bento Grid) */}
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
  
  {/* کارت پروژه‌ها/عملیات */}
  <motion.div 
    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
    onClick={() => onNavigate(isUni ? 'university' : 'missions')}
    className="md:col-span-2 bg-white/60 dark:bg-[#0a0a0a]/60 backdrop-blur-xl border border-gray-200/60 dark:border-white/10 p-6 rounded-[2rem] cursor-pointer group hover:border-red-500/50 transition-all relative overflow-hidden shadow-lg"
  >
    <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 dark:bg-red-500/10 blur-2xl rounded-full group-hover:bg-red-500/20 transition-all"></div>
    
    <div className="flex justify-between items-start mb-6 relative z-10">
      <div>
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-1 flex items-center gap-2">
          {isUni ? <Briefcase className="text-teal-500" size={24} /> : <Target className="text-red-500" size={24} />}
          {isUni ? 'پروژه‌های فعال دانشگاه' : 'عملیات‌های S p y r a'}
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm">{isUni ? 'مدیریت ددلاین‌های پروژه‌های درسی' : 'اهداف بزرگت رو به ماموریت‌های کوچک تقسیم کن'}</p>
      </div>
      <ChevronLeft className="text-gray-400 group-hover:text-red-500 transition-colors" size={24} />
    </div>

    <div className="space-y-3 relative z-10">
      {isUni ? (
        uniProjects.length > 0 ? uniProjects.map((p, i) => (
          <div key={i} className="flex items-center justify-between bg-gray-50 dark:bg-white/5 p-3 rounded-xl border border-gray-100 dark:border-white/5">
            <div className="flex items-center gap-3">
               <div className="w-2 h-2 rounded-full bg-teal-500"></div>
               <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{p.title}</span>
            </div>
            <span className="text-xs text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-500/10 px-2 py-1 rounded-md">{p.status || 'در حال انجام'}</span>
          </div>
        )) : <p className="text-sm text-gray-400 text-center py-4">پروژه‌ای ثبت نکردی.</p>
      ) : (
        homeworks.length > 0 ? homeworks.map((hw, i) => (
          <div key={i} className="flex items-center justify-between bg-gray-50 dark:bg-white/5 p-3 rounded-xl border border-gray-100 dark:border-white/5">
            <div className="flex items-center gap-3">
               <div className="w-2 h-2 rounded-full bg-red-500"></div>
               <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{hw.title}</span>
            </div>
            <span className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-2 py-1 rounded-md">{hw.subject}</span>
          </div>
        )) : <p className="text-sm text-gray-400 text-center py-4">تکلیفی برای انجام نداری! 🎉</p>
      )}
    </div>
  </motion.div>

  {/* کارت آمار */}
  <motion.div 
    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
    className="bg-white/60 dark:bg-[#0a0a0a]/60 backdrop-blur-xl border border-gray-200/60 dark:border-white/10 p-6 rounded-[2rem] flex flex-col justify-between shadow-lg relative overflow-hidden"
  >
     <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-blue-500/5 dark:bg-blue-500/10 blur-2xl rounded-full"></div>
     <div>
       <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/20 text-blue-500 dark:text-blue-400 flex items-center justify-center mb-4">
          <TrendingUp size={24} />
       </div>
       <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">{isUni ? 'تعداد دروس' : 'تکالیف انجام شده'}</h3>
       <p className="text-4xl font-black text-gray-800 dark:text-white">
        {isUni ? uniCourses.length : stats.completedHw} <span className="text-lg text-gray-400 font-medium">/ {isUni ? 'درس' : stats.totalHw}</span>
       </p>
     </div>
     <button onClick={() => onNavigate('stats')} className="mt-4 text-sm text-blue-500 dark:text-blue-400 font-bold flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-300">
       مشاهده آمار <ChevronLeft size={16} />
     </button>
  </motion.div>

  {/* کارت جزوه‌ها/تست */}
  <motion.div 
     initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
     onClick={() => onNavigate(isUni ? 'university' : 'quizzes')}
     className="bg-white/60 dark:bg-[#0a0a0a]/60 backdrop-blur-xl border border-gray-200/60 dark:border-white/10 p-6 rounded-[2rem] cursor-pointer group hover:border-purple-500/50 transition-all shadow-lg relative overflow-hidden flex flex-col justify-between"
  >
     <div>
       <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-500/20 text-purple-500 dark:text-purple-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          {isUni ? <FileText size={24} /> : <CheckCircle2 size={24} />}
       </div>
       <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1">{isUni ? 'جزوه‌ها و تحقیق‌ها' : 'تست‌زنی هوشمند'}</h3>
       <p className="text-sm text-gray-500 dark:text-gray-400">{isUni ? 'دسترسی به فایل‌های درسی' : 'آزمون‌های شبیه‌ساز کنکور'}</p>
     </div>
     <div className="mt-4 flex justify-end">
       <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center group-hover:bg-purple-500 group-hover:text-white transition-all">
         <ChevronLeft size={16} className="text-gray-500 dark:text-gray-400 group-hover:text-white" />
       </div>
     </div>
  </motion.div>

  {/* کارت مایلز */}
  <motion.div 
     initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
     onClick={() => onNavigate('miles')}
     className="md:col-span-2 bg-gradient-to-r from-[#0047BB] to-[#001f54] border border-white/10 p-6 rounded-[2rem] cursor-pointer group hover:shadow-[0_0_30px_rgba(0,71,187,0.3)] transition-all relative overflow-hidden flex items-center justify-between"
  >
     <div className="relative z-10">
       <h3 className="text-xl font-black text-white mb-2 flex items-center gap-2">
         دستیار هوشمند مایلز <BrainCircuit className="text-yellow-400" size={24} />
       </h3>
       <p className="text-blue-100 text-sm max-w-xs mb-4">هر سوال درسی داری، از مایلز بپرس. برنامه‌ریزی، تحلیل و مشاوره!</p>
       <span className="bg-white text-blue-900 text-sm font-bold px-4 py-2 rounded-xl shadow-md">شروع گفتگو</span>
     </div>
     <div className="absolute -right-10 -bottom-10 opacity-30 group-hover:opacity-50 transition-opacity">
        <BrainCircuit size={180} className="text-blue-300" />
     </div>
  </motion.div>

</div>
{/* 🔗 ۴. دکمه‌های میانبر پایین */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <button onClick={() => onNavigate('calendar')} className="bg-white/60 dark:bg-white/5 border border-gray-200/60 dark:border-white/10 p-4 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-white/10 transition-all group shadow-sm">
          <CalendarIcon className="text-gray-500 dark:text-gray-400 group-hover:text-red-500 transition-colors" size={24} />
          <span className="text-sm font-bold text-gray-600 dark:text-gray-300 group-hover:text-red-500">تقویم</span>
        </button>
        <button onClick={() => onNavigate('flashcards')} className="bg-white/60 dark:bg-white/5 border border-gray-200/60 dark:border-white/10 p-4 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-white/10 transition-all group shadow-sm">
          <Zap className="text-gray-500 dark:text-gray-400 group-hover:text-yellow-500 transition-colors" size={24} />
          <span className="text-sm font-bold text-gray-600 dark:text-gray-300 group-hover:text-yellow-500">فلش‌کارت</span>
        </button>
        <button onClick={() => onNavigate('guide')} className="bg-white/60 dark:bg-white/5 border border-gray-200/60 dark:border-white/10 p-4 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-white/10 transition-all group shadow-sm">
          <BookOpen className="text-gray-500 dark:text-gray-400 group-hover:text-blue-500 transition-colors" size={24} />
          <span className="text-sm font-bold text-gray-600 dark:text-gray-300 group-hover:text-blue-500">راهنما</span>
        </button>
        <button onClick={() => onNavigate('profile')} className="bg-white/60 dark:bg-white/5 border border-gray-200/60 dark:border-white/10 p-4 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-white/10 transition-all group shadow-sm">
          <Target className="text-gray-500 dark:text-gray-400 group-hover:text-red-500 transition-colors" size={24} />
          <span className="text-sm font-bold text-gray-600 dark:text-gray-300 group-hover:text-red-500">پروفایل</span>
        </button>
      </div>

    </div>
  );
}