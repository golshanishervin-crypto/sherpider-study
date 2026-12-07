import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, BookOpen, Target, Briefcase, Search } from 'lucide-react';
import { toJalaali, toGregorian, jalaaliMonthLength } from 'jalaali-js';

// تابع تبدیل تاریخ میلادی به شمسی (بدون استفاده از بک‌تیک)
const toJalaliString = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const j = toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return j.jy + '/' + j.jm + '/' + j.jd;
  } catch (e) { 
    return dateStr; 
  }
};

const MONTH_NAMES = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

export default function CalendarPage({ user }: { user?: any }) {
  const [events, setEvents] = useState<any[]>([]);
  
  const today = new Date();
  const jToday = toJalaali(today.getFullYear(), today.getMonth() + 1, today.getDate());
  
  const [currentYear, setCurrentYear] = useState(jToday.jy);
  const [currentMonth, setCurrentMonth] = useState(jToday.jm);

  const isUni = user?.grade?.includes('دانشگاه') || user?.level?.includes('دانشگاه') || false;

  useEffect(() => {
    const allEvents: any[] = [];

    if (isUni) {
      const uniExams = JSON.parse(localStorage.getItem('db_uni_exams') || '[]');
      uniExams.forEach((e: any) => { 
        if (e.date) allEvents.push({ id: e.id, title: e.title, type: 'امتحان دانشگاه', date: e.date, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/20', icon: Target }); 
      });

      const uniProjects = JSON.parse(localStorage.getItem('db_uni_projects') || '[]');
      uniProjects.forEach((p: any) => { 
        if (p.deadline) allEvents.push({ id: p.id, title: p.title, type: 'ددلاین پروژه', date: p.deadline, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/20', icon: Briefcase }); 
      });

      const uniResearch = JSON.parse(localStorage.getItem('db_uni_research') || '[]');
      uniResearch.forEach((r: any) => { 
        if (r.deadline) allEvents.push({ id: r.id, title: r.title, type: 'ددلاین تحقیق', date: r.deadline, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/20', icon: Search }); 
      });
    } else {
      const homeworks = JSON.parse(localStorage.getItem('db_homework') || '[]');
      homeworks.forEach((h: any) => { 
        const d = h.dueDate || h.date; 
        if (d) allEvents.push({ id: h.id, title: h.title, type: 'مهلت تکلیف', date: d, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/20', icon: BookOpen }); 
      });

      const exams = JSON.parse(localStorage.getItem('db_exams') || '[]');
      exams.forEach((e: any) => { 
        const d = e.examDate || e.date; 
        if (d) allEvents.push({ id: e.id, title: e.title, type: 'امتحان', date: d, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/20', icon: Target }); 
      });
    }

    allEvents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    setEvents(allEvents);
  }, [isUni]);

  // منطق ساخت تقویم شمسی
  const daysInMonth = jalaaliMonthLength(currentYear, currentMonth);
  const firstDayOfMonth = toGregorian(currentYear, currentMonth, 1);
  const firstDayDate = new Date(firstDayOfMonth.gy, firstDayOfMonth.gm - 1, firstDayOfMonth.gd);
  const startDayOfWeek = (firstDayDate.getDay() + 1) % 7; 

  const daysArray = Array(startDayOfWeek).fill(null).concat(Array.from({ length: daysInMonth }, (_, i) => i + 1));

  const nextMonth = () => {
    if (currentMonth === 12) { 
      setCurrentMonth(1); 
      setCurrentYear(y => y + 1); 
    } else { 
      setCurrentMonth(m => m + 1); 
    }
  };
  
  const prevMonth = () => {
    if (currentMonth === 1) { 
      setCurrentMonth(12); 
      setCurrentYear(y => y - 1); 
    } else { 
      setCurrentMonth(m => m - 1); 
    }
  };

  const upcomingEvents = events.filter(e => new Date(e.date).getTime() >= new Date().setHours(0,0,0,0));
  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-24 relative z-10 max-w-4xl mx-auto">
      
      <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <CalendarIcon className="text-red-500" /> تقویم {isUni ? 'دانشگاهی' : 'تحصیلی'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">{isUni ? 'مدیریت امتحانات، پروژه‌ها و ددلاین‌ها' : 'مدیریت تکالیف و امتحانات'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* بخش تقویم ماهانه شمسی */}
        <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">{MONTH_NAMES[currentMonth - 1]} {currentYear}</h2>
            <div className="flex gap-2">
              <button onClick={prevMonth} className="p-2 bg-gray-100 dark:bg-white/5 rounded-xl hover:text-red-500 transition-colors"><ChevronRight size={18} /></button>
              <button onClick={nextMonth} className="p-2 bg-gray-100 dark:bg-white/5 rounded-xl hover:text-red-500 transition-colors"><ChevronLeft size={18} /></button>
            </div>
          </div>
          
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {WEEKDAYS.map(d => <div key={d} className="text-xs font-bold text-gray-400 py-2">{d}</div>)}
          </div>
          
          <div className="grid grid-cols-7 gap-1 text-center">
            {daysArray.map((day, i) => {
              if (!day) return <div key={'empty-' + i} className="aspect-square"></div>;
              
              const isToday = day === jToday.jd && currentMonth === jToday.jm && currentYear === jToday.jy;
              const hasEvent = events.some(e => toJalaliString(e.date) === (currentYear + '/' + currentMonth + '/' + day));

              return (
                <div key={day} className={'relative aspect-square flex flex-col items-center justify-center rounded-xl text-sm font-medium transition-colors cursor-pointer ' + (isToday ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300')}>
                  {day}
                  {hasEvent && <span className={'absolute bottom-1 w-1.5 h-1.5 rounded-full ' + (isToday ? 'bg-white' : 'bg-red-500')}></span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* بخش لیست رویدادها */}
        <div className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-6 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">رویدادهای پیش‌رو</h2>
          
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {upcomingEvents.length > 0 ? (
              upcomingEvents.map((event, idx) => {
                const Icon = event.icon;
                return (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} key={event.id + idx} className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5">
                    <div className={'p-2.5 rounded-xl ' + event.bg + ' ' + event.color}><Icon size={20} /></div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm text-gray-800 dark:text-white truncate">{event.title}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{event.type}</p>
                      <p className={'text-xs font-bold mt-2 ' + event.color}>{toJalaliString(event.date)}</p>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-10">
                <p className="text-gray-500 text-sm">هیچ رویدادی برای آینده ثبت نشده است.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}