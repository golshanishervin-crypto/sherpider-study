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

  const isUni = String(user?.grade || '').includes('دانشگاه') || user?.accountType === 'uni'

// تبدیل هر نوع تاریخ (میلادی یا شمسی، با اعداد فارسی یا انگلیسی) به timestamp
const parseDateTimestamp = (raw: any): number => {
  if (!raw) return NaN;
  if (typeof raw === 'number') return raw;

  let str = String(raw).trim();

  // تبدیل اعداد فارسی/عربی به انگلیسی
  const persian = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  const arabic = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  persian.forEach((p, i) => { str = str.replace(new RegExp(p, 'g'), String(i)); });
  arabic.forEach((a, i) => { str = str.replace(new RegExp(a, 'g'), String(i)); });

  // اگر شمسی است (مثل 1405/09/26 یا 1405-09-26)
  const parts = str.split(/[\/\-\.]/);
  if (parts.length === 3 && parts[0].length === 4 && Number(parts[0]) >= 1300 && Number(parts[0]) <= 1500) {
    const jy = Number(parts[0]);
    const jm = Number(parts[1]);
    const jd = Number(parts[2]);
    const g = toGregorian(jy, jm, jd);
    return new Date(g.gy, g.gm - 1, g.gd).getTime();
  }

  const t = new Date(str).getTime();
  return t;
};

// نمایش خوانای تاریخ (اگر شمسی بود همون رو نشون بده، اگر میلادی بود تبدیل کن)
const formatJalaliDateSafe = (raw: any): string => {
  if (!raw) return '';
  let str = String(raw).trim();

  const persian = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  const arabic = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  persian.forEach((p, i) => { str = str.replace(new RegExp(p, 'g'), String(i)); });
  arabic.forEach((a, i) => { str = str.replace(new RegExp(a, 'g'), String(i)); });

  const parts = str.split(/[\/\-\.]/);
  if (parts.length === 3 && parts[0].length === 4 && Number(parts[0]) >= 1300 && Number(parts[0]) <= 1500) {
    return str;
  }

  const d = new Date(str);
  if (isNaN(d.getTime())) return str;
  const j = toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return j.jy + '/' + String(j.jm).padStart(2, '0') + '/' + String(j.jd).padStart(2, '0');
};
  useEffect(() => {
  const buildEvents = () => {
    const allEvents: any[] = [];

    if (isUni) {
      const uniExams = JSON.parse(localStorage.getItem('db_uni_exams') || '[]');
      uniExams.forEach((e: any) => {
        const d = e.date || e.examDate || e.dueDate;
        if (d) {
          allEvents.push({
            id: e.id || ('ue_' + Math.random()),
            title: e.title || 'امتحان دانشگاه',
            type: 'امتحان دانشگاه',
            date: d,
            color: 'text-orange-500',
            bg: 'bg-orange-50 dark:bg-orange-500/10'
          });
        }
      });

      const uniProjects = JSON.parse(localStorage.getItem('db_uni_projects') || '[]');
      uniProjects.forEach((p: any) => {
        if (p.deadline) {
          allEvents.push({
            id: p.id || ('up_' + Math.random()),
            title: p.title || 'پروژه دانشگاه',
            type: 'پروژه',
            date: p.deadline,
            color: 'text-blue-500',
            bg: 'bg-blue-50 dark:bg-blue-500/10'
          });
        }
      });

      const uniResearch = JSON.parse(localStorage.getItem('db_uni_research') || '[]');
      uniResearch.forEach((r: any) => {
        if (r.deadline) {
          allEvents.push({
            id: r.id || ('ur_' + Math.random()),
            title: r.title || 'تحقیق دانشگاه',
            type: 'تحقیق',
            date: r.deadline,
            color: 'text-purple-500',
            bg: 'bg-purple-50 dark:bg-purple-500/10'
          });
        }
      });
    } else {
      const homeworks = JSON.parse(localStorage.getItem('db_homework') || '[]');
const tasks = JSON.parse(localStorage.getItem('db_tasks') || '[]');
const allSchoolTasks = [...homeworks, ...tasks];

allSchoolTasks.forEach((h: any) => {
  if (h.completed === true || h.status === 'completed') return;

  const d = h.dueDate || h.due_date || h.date || h.deadline || h.due;
  if (d) {
    allEvents.push({
      id: h.id || ('hw_' + Math.random()),
      title: h.title || h.name || h.subject || 'تکلیف',
      type: 'مهلت تکلیف',
      date: d,
      color: 'text-blue-500',
      bg: 'bg-blue-50 dark:bg-blue-500/10'
    });
  }
});

      const exams = JSON.parse(localStorage.getItem('db_exams') || '[]');
exams.forEach((e: any) => {
  if (e.completed === true || e.status === 'completed') return;

  const d = e.examDate || e.exam_date || e.date || e.deadline || e.dueDate || e.jalaliDate || e.shamsiDate;
  if (d) {
    allEvents.push({
      id: e.id || ('ex_' + Math.random()),
      title: e.title || e.subject || e.name || 'امتحان',
      type: 'امتحان',
      date: d,
      color: 'text-orange-500',
      bg: 'bg-orange-50 dark:bg-orange-500/10'
    });
  }
});

      // روزشمار کنکور و امتحانات نهایی
      const konkurDate = localStorage.getItem('sherpider_konkur_date');
      if (konkurDate) {
        allEvents.push({
          id: 'konkur_event',
          title: 'کنکور سراسری',
          type: 'رویداد مهم',
          date: konkurDate,
          color: 'text-red-500',
          bg: 'bg-red-50 dark:bg-red-500/10'
        });
      }

      const nahayiDate = localStorage.getItem('sherpider_nahayi_date');
      if (nahayiDate) {
        allEvents.push({
          id: 'nahayi_event',
          title: 'امتحانات نهایی',
          type: 'رویداد مهم',
          date: nahayiDate,
          color: 'text-blue-500',
          bg: 'bg-blue-50 dark:bg-blue-500/10'
        });
      }
    }

    allEvents.sort((a, b) => {
      const ta = parseDateTimestamp(a.date);
      const tb = parseDateTimestamp(b.date);
      if (isNaN(ta)) return 1;
      if (isNaN(tb)) return -1;
      return ta - tb;
    });

    setEvents(allEvents);
  };

  buildEvents();

  const onUpdated = () => buildEvents();
  window.addEventListener('spyra-data-updated', onUpdated);
  window.addEventListener('storage', onUpdated);
  document.addEventListener('visibilitychange', onUpdated);

  return () => {
    window.removeEventListener('spyra-data-updated', onUpdated);
    window.removeEventListener('storage', onUpdated);
    document.removeEventListener('visibilitychange', onUpdated);
  };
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

  const startOfToday = new Date().setHours(0, 0, 0, 0);
const upcomingEvents = events.filter((e) => {
  const t = parseDateTimestamp(e.date);
  return !isNaN(t) && t >= startOfToday;
});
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
                const Icon = event.icon || CalendarIcon;
                return (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} key={event.id + idx} className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5">
                    <div className={'p-2.5 rounded-xl ' + event.bg + ' ' + event.color}><Icon size={20} /></div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm text-gray-800 dark:text-white truncate">{event.title}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{event.type}</p>
                      <p className={'text-xs font-bold mt-2 ' + event.color}>{formatJalaliDateSafe(event.date)}</p>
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