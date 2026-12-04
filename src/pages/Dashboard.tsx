import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
  Flame, Clock, Target, BookOpen, Zap, BrainCircuit, 
  Plus, TrendingUp, Calendar as CalendarIcon, ChevronLeft, Pencil, Target as TargetIcon, Briefcase
} from 'lucide-react';
import StatCard from '../components/StatCard';
import JalaliDateInput from '../components/JalaliDateInput';
import { addUserXP } from '../lib/supabase';

export default function DashboardPage({ user, onNavigate }: { user: any, onNavigate: (page: string) => void }) {
  const { t } = useTranslation();
  const [greeting, setGreeting] = useState('سلام');
  
  const [homeworks, setHomeworks] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [stats, setStats] = useState({ studyHours: 0, streak: 0, completedHw: 0, totalHw: 0 });

  // استیت‌های کنکور و نهایی
  const [konkurDate, setKonkurDate] = useState(localStorage.getItem('sherpider_konkur_date') || '');
  const [nahayiDate, setNahayiDate] = useState(localStorage.getItem('sherpider_nahayi_date') || '');
  const [editingKonkur, setEditingKonkur] = useState(false);
  const [editingNahayi, setEditingNahayi] = useState(false);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('صبح بخیر');
    else if (hour < 18) setGreeting('عصر بخیر');
    else setGreeting('شب بخیر');

    try {
      const dbHomework = JSON.parse(localStorage.getItem('db_homework') || '[]');
      const pendingHw = dbHomework.filter((h: any) => h.status !== 'completed' && h.completed !== true);
      setHomeworks(pendingHw.slice(0, 2));

      const dbExams = JSON.parse(localStorage.getItem('db_exams') || '[]');
      setExams(dbExams.slice(0, 2));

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
    } catch (error) {
      console.error("DB Error", error);
    }
  }, []);

  // محاسبه روزهای مانده
  const calculateDaysLeft = (targetDate: string) => {
    if (!targetDate) return 0;
    try {
      const target = new Date(targetDate).getTime();
      const now = new Date().getTime();
      const diff = target - now;
      return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
    } catch { return 0; }
  };

  // تابع هوشمند تاریخ و هشدار (Spider-Sense)
  const getFormattedDate = (item: any) => {
    if (!item) return { text: 'بدون تاریخ', isUrgent: false };
    
    let rawDate = null;
    const dateKeys = ['dueDate', 'date', 'deadline', 'homeworkDate', 'examDate', 'selectedDate'];
    
    for (const key of dateKeys) {
      if (item[key]) {
        rawDate = item[key];
        break;
      }
    }

    if (!rawDate) {
  for (const key in item) {
    if (typeof item[key] === 'string') {
      // چک میکنه که آیا این رشته واقعا یک تاریخ معتبره یا فقط یک آیدی (id) هست
      const parsedDate = new Date(item[key]);
      if (!isNaN(parsedDate.getTime())) {
        rawDate = item[key];
        break;
      }
    }
  }
}

    if (!rawDate) return { text: 'بدون تاریخ', isUrgent: false };

    try {
      const d = new Date(rawDate);
      if (isNaN(d.getTime())) return { text: String(rawDate), isUrgent: false };
      
      const formatted = d.toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });
      const diffHours = (d.getTime() - new Date().getTime()) / (1000 * 60 * 60);
      const isUrgent = diffHours > 0 && diffHours <= 24; 

      return { text: formatted, isUrgent };
    } catch (e) {
      return { text: String(rawDate), isUrgent: false };
    }
  };

  const userName = user?.name || user?.email?.split('@')[0] || t('dashboard.student');
  const isUni = user?.grade?.includes('دانشگاه') || user?.level?.includes('دانشگاه') || false;
const uniCourses = JSON.parse(localStorage.getItem('db_uni_courses') || '[]');
const uniProjects = JSON.parse(localStorage.getItem('db_uni_projects') || '[]');
  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-24 relative z-10">
      
      {/* ۱. هدر (مشترک برای مدرسه و دانشگاه) */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-l from-red-600 to-red-800 p-8 rounded-3xl shadow-xl shadow-red-500/20 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent bg-[length:20px_20px]"></div>
        <div className="relative z-10">
          <h1 className="text-3xl md:text-4xl font-black mb-2 flex items-center gap-2">
            {greeting}، {userName} <span className="text-3xl">🕷️</span>
          </h1>
          <p className="text-red-100 text-sm md:text-base max-w-md leading-relaxed">
            {t('dashboard.motivation') || 'امروز بهترین روز برای نابود کردن اون لیست بلندبالای درس‌هاست!'}
          </p>
        </div>
        <div className="relative z-10 bg-white/20 backdrop-blur-md px-6 py-3 rounded-2xl border border-white/30 text-center cursor-pointer hover:bg-white/30 transition-colors" onClick={() => onNavigate('timetable')}>
          <p className="text-xs text-red-100 mb-1">{t('nav.timetable')}</p>
          <p className="font-bold text-lg text-white">S p y r a</p>
        </div>
      </div>

      {/* 👇 از اینجا به بعد بر اساس نوع کاربر (دانشجو یا مدرسه) تغییر می‌کنه 👇 */}
      {isUni ? (
        
        // ==========================================
        // 🎓 بخش اول: داشبورد دانشجوها (University)
        // ==========================================
        <div className="space-y-6">
          {/* کارت‌های آماری دانشگاه */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard title="کل دروس ترم" value={uniCourses.length + " درس"} icon={BookOpen} color="text-blue-500" bg="bg-blue-500" delay={0.1} />
            <StatCard title="پروژه‌های فعال" value={uniProjects.length + " پروژه"} icon={Briefcase} color="text-teal-500" bg="bg-teal-500" delay={0.2} />
            <StatCard title="ساعت مطالعه امروز" value={stats.studyHours + " ساعت"} icon={Clock} color="text-green-500" bg="bg-green-500" delay={0.3} />
          </div>

          {/* دسترسی سریع دانشگاه */}
          <div>
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white flex items-center gap-2"><Zap className="text-yellow-500" /> دسترسی سریع دانشگاه</h2>
            <div className="grid grid-cols-2 gap-4">
              <button onClick={() => onNavigate('university')} className="flex flex-col items-center justify-center p-6 bg-white/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl hover:border-blue-500/50 transition-all">
                <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-3"><BookOpen size={24} /></div>
                <span className="font-bold text-sm">مدیریت دروس دانشگاه</span>
              </button>
              <button onClick={() => onNavigate('timer')} className="flex flex-col items-center justify-center p-6 bg-white/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl hover:border-green-500/50 transition-all">
                <div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-3"><Clock size={24} /></div>
                <span className="font-bold text-sm">شروع تایمر مطالعه</span>
              </button>
            </div>
          </div>

          {/* لیست پروژه‌های اخیر */}
          <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-teal-100 dark:border-teal-900/30 shadow-sm">
             <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg flex items-center gap-2"><Briefcase size={20} className="text-teal-500"/> پروژه‌های اخیر دانشگاه</h3>
              <button onClick={() => onNavigate('university')} className="text-sm text-teal-500 flex items-center hover:underline">مشاهده همه <ChevronLeft size={16} /></button>
            </div>
            {uniProjects.length > 0 ? (
              uniProjects.slice(0, 2).map((p: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-transparent mb-2">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-gray-800 dark:text-white">{p.title}</span>
                    <span className="text-xs text-gray-500 mt-1">درس: {p.course}</span>
                  </div>
                  <span className="text-xs text-teal-600 bg-teal-50 dark:bg-teal-900/20 px-2 py-1 rounded-md">{p.status}</span>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-gray-500 text-sm">هنوز پروژه‌ای ثبت نکردی.</div>
            )}
          </div>
        </div>

      ) : (

        // ==========================================
        // 🏫 بخش دوم: داشبورد دانش‌آموزها (School)
        // ==========================================
        <div className="space-y-6">
          
          {/* کارت‌های کنکور و نهایی */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* کارت کنکور */}
            <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-orange-100 dark:border-orange-900/30 shadow-sm relative">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <TargetIcon className="text-orange-500" size={20} />
                  <h3 className="font-bold text-lg text-gray-800 dark:text-white">{t('dashboard.konkur')}</h3>
                </div>
                <button onClick={() => setEditingKonkur(!editingKonkur)} className="text-gray-400 hover:text-orange-500"><Pencil size={18} /></button>
              </div>
              {editingKonkur ? (
                <div className="space-y-3">
                  <JalaliDateInput value={konkurDate} onChange={(d) => setKonkurDate(d)} />
                  <button onClick={() => { localStorage.setItem('sherpider_konkur_date', konkurDate); setEditingKonkur(false); }} className="bg-orange-500 text-white px-4 py-2 rounded-lg w-full font-bold">ذخیره</button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black text-orange-500">{calculateDaysLeft(konkurDate)}</span>
                  <span className="text-sm text-gray-500">{t('dashboard.daysLeft')}</span>
                </div>
              )}
            </div>

            {/* کارت نهایی */}
            <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-blue-100 dark:border-blue-900/30 shadow-sm relative">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="text-blue-500" size={20} />
                  <h3 className="font-bold text-lg text-gray-800 dark:text-white">{t('dashboard.finalExams')}</h3>
                </div>
                <button onClick={() => setEditingNahayi(!editingNahayi)} className="text-gray-400 hover:text-blue-500"><Pencil size={18} /></button>
              </div>
              {editingNahayi ? (
                <div className="space-y-3">
                  <JalaliDateInput value={nahayiDate} onChange={(d) => setNahayiDate(d)} />
                    <button onClick={() => { localStorage.setItem('sherpider_nahayi_date', nahayiDate); setEditingNahayi(false); }} className="bg-blue-500 text-white px-4 py-2 rounded-lg w-full font-bold">ذخیره</button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black text-blue-500">{calculateDaysLeft(nahayiDate)}</span>
                  <span className="text-sm text-gray-500">{t('dashboard.daysLeft')}</span>
                </div>
              )}
            </div>
          </div>

          {/* کارت‌های آماری مدرسه */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard title={t('dashboard.studyHours') || 'ساعت مطالعه امروز'} value={stats.studyHours + " " + t('dashboard.hoursAnd')} icon={Clock} color="text-blue-500" bg="bg-blue-500" delay={0.1} />
            <StatCard title={t('dashboard.streak')} value={stats.streak + " " + t('dashboard.days')} icon={Flame} color="text-orange-500" bg="bg-orange-500" delay={0.2} />
            <StatCard title={t('dashboard.completedTasks')} value={stats.completedHw + " / " + stats.totalHw} icon={Target} color="text-green-500" bg="bg-green-500" delay={0.3} />
          </div>

          {/* دکمه‌های میانبر مدرسه */}
          <div>
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white flex items-center gap-2"><Zap className="text-yellow-500" /> {t('dashboard.quickActions') || 'دسترسی سریع'}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button onClick={() => onNavigate('timer')} className="flex flex-col items-center justify-center p-6 bg-white/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl hover:border-blue-500/50 transition-all"><div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-3"><Clock size={24} /></div><span className="font-bold text-sm">{t('dashboard.startStudy')}</span></button>
              <button onClick={() => onNavigate('homework')} className="flex flex-col items-center justify-center p-6 bg-white/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl hover:border-purple-500/50 transition-all"><div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mb-3"><Plus size={24} /></div><span className="font-bold text-sm">{t('dashboard.homeworkBtn')}</span></button>
              <button onClick={() => onNavigate('miles')} className="flex flex-col items-center justify-center p-6 bg-white/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl hover:border-red-500/50 transition-all"><div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3"><BrainCircuit size={24} /></div><span className="font-bold text-sm">{t('nav.miles')}</span></button>
              <button onClick={() => onNavigate('quizzes')} className="flex flex-col items-center justify-center p-6 bg-white/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl hover:border-green-500/50 transition-all"><div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-3"><TrendingUp size={24} /></div><span className="font-bold text-sm">{t('nav.quizzes')}</span></button>
            </div>
          </div>

          {/* تکالیف و امتحانات مدرسه */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* کارت تکالیف */}
            <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-blue-100 dark:border-blue-900/30 shadow-sm">
              <div className="flex justify-between items-center mb-4"></div>
              <h3 className="font-bold text-lg flex items-center gap-2"><BookOpen size={20} className="text-blue-500"/> {t('dashboard.pendingHw')}</h3>
                <button onClick={() => onNavigate('homework')} className="text-sm text-blue-500 flex items-center hover:underline">{t('dashboard.viewAll')} <ChevronLeft size={16} /></button>
              </div>
              <div className="space-y-3">
                {homeworks.length > 0 ? (
                  homeworks.map((hw, idx) => {
                    const dateInfo = getFormattedDate(hw);
                    return (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-100 dark:border-blue-500/20">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-gray-800 dark:text-white">{hw.title || 'بدون عنوان'}</span>
                        <span className="text-xs text-gray-500 mt-1">{hw.subject || 'درس'}</span>
                      </div>
                      <span className={"text-xs px-2 py-1 rounded-md font-bold " + (dateInfo.isUrgent ? "bg-red-500 text-white animate-pulse shadow-[0_0_10px_red]" : "text-blue-600 bg-white dark:bg-black")}>
                        {dateInfo.isUrgent ? '⚠️ ' + dateInfo.text : dateInfo.text}
                      </span>
                    </div>
                  )})
                ) : (
                  <div className="text-center py-6 text-gray-500 text-sm">{t('dashboard.noHw')}</div>
                )}
              </div>
            </div>

            {/* کارت امتحانات */}
            <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-orange-100 dark:border-orange-900/30 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg flex items-center gap-2"><CalendarIcon size={20} className="text-orange-500"/> {t('dashboard.upcomingExams')}</h3>
                <button onClick={() => onNavigate('exams')} className="text-sm text-orange-500 flex items-center hover:underline">{t('dashboard.viewAll')} <ChevronLeft size={16} /></button>
              </div>
              <div className="space-y-3">
                {exams.length > 0 ? (
                  exams.map((ex, idx) => {
                    const dateInfo = getFormattedDate(ex);
                    return (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-xl border border-orange-100 dark:border-orange-500/20">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-gray-800 dark:text-white">{ex.title || 'امتحان'}</span>
                        <span className="text-xs text-gray-500 mt-1">{ex.subject || 'درس'}</span>
                      </div>
                      <span className={"text-xs px-2 py-1 rounded-md font-bold " + (dateInfo.isUrgent ? "bg-red-500 text-white animate-pulse shadow-[0_0_10px_red]" : "text-orange-600 bg-white dark:bg-black")}>
                        {dateInfo.isUrgent ? '⚠️ ' + dateInfo.text : dateInfo.text}
                      </span>
                    </div>
                  )})
                ) : (
                  <div className="text-center py-6 text-gray-500 text-sm">{t('dashboard.noExams')}</div>
                )}
              </div>
            </div>
          </div>
          
      )}
    </div>
  );
}
