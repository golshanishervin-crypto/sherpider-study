import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, BookOpen, Target, Briefcase, Search, FlaskConical } from 'lucide-react';

// تابع تبدیل تاریخ به شمسی
const toJalali = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }).format(d);
  } catch (e) { return dateStr; }
};

export default function CalendarPage({ user }: { user?: any }) {
  const [events, setEvents] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());

  // تشخیص دانشجو بودن
  const isUni = user?.grade?.includes('دانشگاه') || user?.level?.includes('دانشگاه') || false;

  useEffect(() => {
    const allEvents: any[] = [];

    if (isUni) {
      // 🎓 لود کردن رویدادهای دانشگاه
      
      // ۱. امتحانات دانشگاه
      const uniExams = JSON.parse(localStorage.getItem('db_uni_exams') || '[]');
      uniExams.forEach((e: any) => {
        if (e.date) allEvents.push({ id: e.id, title: e.title, type: 'امتحان دانشگاه', date: e.date, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/20', icon: Target });
      });

      // ۲. پروژه‌های دانشگاه
      const uniProjects = JSON.parse(localStorage.getItem('db_uni_projects') || '[]');
      uniProjects.forEach((p: any) => {
        if (p.deadline) allEvents.push({ id: p.id, title: p.title, type: 'ددلاین پروژه', date: p.deadline, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/20', icon: Briefcase });
      });

      // ۳. تحقیق‌ها
      const uniResearch = JSON.parse(localStorage.getItem('db_uni_research') || '[]');
      uniResearch.forEach((r: any) => {
        if (r.deadline) allEvents.push({ id: r.id, title: r.title, type: 'ددلاین تحقیق', date: r.deadline, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/20', icon: Search });
      });

    } else {
      // 🏫 لود کردن رویدادهای مدرسه
      
      // ۱. تکالیف
      const homeworks = JSON.parse(localStorage.getItem('db_homework') || '[]');
      homeworks.forEach((h: any) => {
        const d = h.dueDate || h.date;
        if (d) allEvents.push({ id: h.id, title: h.title, type: 'مهلت تکلیف', date: d, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/20', icon: BookOpen });
      });

      // ۲. امتحانات مدرسه
      const exams = JSON.parse(localStorage.getItem('db_exams') || '[]');
      exams.forEach((e: any) => {
        const d = e.examDate || e.date;
        if (d) allEvents.push({ id: e.id, title: e.title, type: 'امتحان', date: d, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/20', icon: Target });
      });
    }

    // مرتب‌سازی بر اساس تاریخ
    allEvents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    setEvents(allEvents);
  }, [isUni]);

  // فیلتر کردن رویدادهای امروز یا آینده
  const upcomingEvents = events.filter(e => new Date(e.date).getTime() >= new Date().setHours(0,0,0,0));

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-24 relative z-10 max-w-4xl mx-auto">
      
      {/* هدر تقویم */}
      <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <CalendarIcon className="text-red-500" /> تقویم {isUni ? 'دانشگاهی' : 'تحصیلی'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isUni ? 'مدیریت امتحانات، پروژه‌ها و ددلاین‌های دانشگاه' : 'مدیریت تکالیف و امتحانات مدرسه'}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* بخش تقویم ماهانه (سمت راست) */}
        <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">تقویم ماهانه</h2>
            <div className="flex gap-2">
              <button onClick={() => setCurrentMonth(m => m - 1)} className="p-2 bg-gray-100 dark:bg-white/5 rounded-xl hover:text-red-500 transition-colors"><ChevronRight size={18} /></button>
              <button onClick={() => setCurrentMonth(m => m + 1)} className="p-2 bg-gray-100 dark:bg-white/5 rounded-xl hover:text-red-500 transition-colors"><ChevronLeft size={18} /></button>
            </div>
          </div>
          
          {/* گرید روزهای هفته */}
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map(d => (
              <div key={d} className="text-xs font-bold text-gray-400 py-2">{d}</div>
            ))}
          </div>
          
          {/* گرید روزهای ماه (ساده شده برای نمایش) */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: 31 }).map((_, i) => {
              const day = i + 1;
              const isToday = day === new Date().getDate();
              return (
                <div key={day} className={"aspect-square flex items-center justify-center rounded-xl text-sm font-medium cursor-pointer transition-colors " + (isToday ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300')}>
                  {day}
                </div>
              );
            })}
          </div>
        </div>

        {/* بخش لیست رویدادها (سمت چپ) */}
        <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">رویدادهای پیش‌رو</h2>
          
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {upcomingEvents.length > 0 ? (
              upcomingEvents.map((event, idx) => {
                const Icon = event.icon;
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
                    key={event.id + idx} 
                    className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5"
                  >
                    <div className={"p-2.5 rounded-xl " + event.bg + " " + event.color}>
                      <Icon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm text-gray-800 dark:text-white truncate">{event.title}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{event.type}</p>
                      <p className={"text-xs font-bold mt-2 " + event.color}>{toJalali(event.date)}</p>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-10">
                <p className="text-gray-500 text-sm">هیچ رویدادی برای آینده ثبت نشده است.</p>
                <p className="text-xs text-gray-400 mt-1">از بخش {isUni ? 'دروس دانشگاه' : 'تکالیف/امتحانات'} می‌توانید رویداد اضافه کنید.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}