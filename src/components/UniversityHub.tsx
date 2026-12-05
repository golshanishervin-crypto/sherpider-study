import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import NotesHub from './NotesHub';
import {
  BookOpen, Plus, Trash2, User, Hash, X, FileText, FlaskConical, Briefcase,
  Search, Calculator, Target, BookMarked, AlertTriangle, Award, CheckCircle2
} from 'lucide-react';
import { scheduleDeadlineNotifications } from '../lib/notifications';

type Coll = 'courses' | 'exams' | 'notes' | 'practicals' | 'projects' | 'research' | 'missions' ;
type TabType = Coll | 'units' | 'gpa';

// مقادیر معمول دانشگاه‌ها؛ اگر دانشگاه تو فرق داره، اینجا عوضشون کن
const PASS_GRADE = 10;
const PROBATION_GPA = 12;
const TERMS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => 'ترم ' + n);
const STATUSES = ['شروع نشده', 'در حال انجام', 'تحویل شد'];
const STATUS_CLS: Record<string, string> = {
  'شروع نشده': 'bg-gray-100 text-gray-600',
  'در حال انجام': 'bg-yellow-100 text-yellow-700',
  'تحویل شد': 'bg-green-100 text-green-700',
};
const INP = 'w-full bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none text-gray-800 dark:text-white';
const BOX = 'bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm';

const CARDS = {
  notes: { icon: <FileText size={20} />, box: 'bg-purple-100 text-purple-600', hover: 'hover:border-purple-500/50', empty: 'هنوز جزوه‌ای اضافه نکردی.' },
  practicals: { icon: <FlaskConical size={20} />, box: 'bg-orange-100 text-orange-600', hover: 'hover:border-orange-500/50', empty: 'هنوز کار عملی اضافه نکردی.' },
  projects: { icon: <Briefcase size={20} />, box: 'bg-teal-100 text-teal-600', hover: 'hover:border-teal-500/50', empty: 'هنوز پروژه‌ای اضافه نکردی.' },
  research: { icon: <BookMarked size={20} />, box: 'bg-pink-100 text-pink-600', hover: 'hover:border-pink-500/50', empty: 'هنوز تحقیقی اضافه نکردی.' },
} as const;

// ---------- ابزارها ----------
const toEn = (s: string) =>
  s.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

const jalaliToGregorian = (jy: number, jm: number, jd: number): Date => {
  jy += 1595;
  let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const sal = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (; gm < 13; gm++) {
    if (gd <= sal[gm]) break;
    gd -= sal[gm];
  }
  return new Date(gy, gm - 1, gd);
};

// تعداد روز مانده تا تاریخ شمسی (مثلاً 1405/10/15)؛ اگر تاریخ نامعتبر بود null
const daysLeft = (s?: string): number | null => {
  if (!s) return null;
  const m = toEn(s).match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (!m) return null;
  const target = jalaliToGregorian(+m[1], +m[2], +m[3]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
};

const DaysBadge = ({ date }: { date?: string }) => {
  const d = daysLeft(date);
  if (d === null) return null;
  const [txt, cls] =
    d < 0 ? ['گذشته', 'bg-gray-100 text-gray-500']
    : d === 0 ? ['امروز!', 'bg-red-100 text-red-600']
    : d <= 3 ? [d + ' روز مانده', 'bg-red-100 text-red-600']
    : d <= 7 ? [d + ' روز مانده', 'bg-yellow-100 text-yellow-700']
    : [d + ' روز مانده', 'bg-green-100 text-green-700'];
  return <span className={'text-xs px-2 py-1 rounded-md font-bold ' + cls}>{txt}</span>;
};

const read = (k: string): any[] => {
  try {
    const v = JSON.parse(localStorage.getItem('db_uni_' + k) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};
// درس‌های قدیمی که واحد یا ترم نداشتن (یا ترم با رقم فارسی) اصلاح می‌شن
const normCourse = (c: any) => ({ ...c, units: Number(c.units) || 3, term: c.term ? toEn(String(c.term)) : 'ترم 1' });

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex-1"><label className="block text-sm mb-1 text-gray-500">{label}</label>{children}</div>
);
const EmptyState = ({ text }: { text: string }) => (
  <div className="col-span-full text-center py-10 bg-white/50 dark:bg-white/5 rounded-3xl border border-dashed border-gray-300 dark:border-white/10">
    <p className="text-gray-500">{text}</p>
  </div>
);

// ---------- کامپوننت اصلی ----------
export default function UniversityHub() {
  const [activeTab, setActiveTab] = useState<TabType>('courses');
  const [db, setDb] = useState<Record<Coll, any[]>>({ courses: [], exams: [], notes: [], practicals: [], projects: [], research: [], missions:[] });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [termFilter, setTermFilter] = useState('همه');
  const [target, setTarget] = useState('17');
  const [nextUnits, setNextUnits] = useState('15');
  const [missions, setMissions] = useState<any[]>([]);

  useEffect(() => {
    setDb({
      courses: read('courses').map(normCourse),
      exams: read('exams'), notes: read('notes'),
      practicals: read('practicals'), projects: read('projects'), research: read('research'),
      missions: read('missions')
    });
  }, []);

  const save = (c: Coll, list: any[]) => {
    localStorage.setItem('db_uni_' + c, JSON.stringify(list));
    setDb(p => ({ ...p, [c]: list }));
  };
  const set = (k: string, v: any) => setFormData((p: any) => ({ ...p, [k]: v }));

  const openModal = () => {
    setFormData(activeTab === 'courses' ? { units: 3, term: 'ترم 1' } : activeTab === 'notes' || activeTab === 'exams' ? {} : { status: STATUSES[1] });
    setIsModalOpen(true);
  };

  const handleAdd = (e: React.FormEvent) => {
  e.preventDefault();
  const c = activeTab as Coll;
  const item = { ...formData, id: Date.now().toString() };
  
  if (c === 'courses') item.units = Number(item.units) || 3;
  
  // ۱. ذخیره در دیتابیس (کد قبلی خودت)
  save(c, [...db[c], item]);
  setIsModalOpen(false);

  // ۲. تنظیم اعلان‌ها (کد جدید)
  if (c === 'exams') {
    // دقت کن که اسم فیلد تاریخ توی فرم امتحاناتت دقیقاً date باشه
    const examDate = item.date || item.examDate; 
    if (examDate) {
      scheduleDeadlineNotifications(item.id, item.title, 'امتحان', examDate);
    }
  } 
  else if (c === 'projects') {
    // دقت کن که اسم فیلد تاریخ توی فرم پروژه‌هات دقیقاً deadline باشه
    const projectDeadline = item.deadline || item.date;
    if (projectDeadline) {
      scheduleDeadlineNotifications(item.id, item.title, 'پروژه', projectDeadline);
    }
  }
  else if (c === 'missions') {
  const missionTasks = item.tasks ? item.tasks.split(',').map((t: string) => ({ id: Date.now() + Math.random(), text: t.trim(), done: false })) : [];
  save(c, [...db[c], { ...item, tasks: missionTasks }]);
}
};

  const handleDelete = (id: string) => {
    const c = activeTab as Coll;
    if (window.confirm('این مورد حذف شود؟')) save(c, db[c].filter(x => x.id !== id));
  };

  const setGrade = (id: string, v: string) => {
    let val = v;
    if (v !== '') {
      const n = Number(v);
      if (isNaN(n)) return;
      if (n > 20) val = '20';
      if (n < 0) val = '0';
    }
    save('courses', db.courses.map(c => (c.id === id ? { ...c, grade: val } : c)));
  };

  // ---------- محاسبات معدل ----------
  const graded = db.courses.filter(c => c.grade !== undefined && c.grade !== '' && !isNaN(Number(c.grade)));
  const sumUnits = (l: any[]) => l.reduce((s, c) => s + c.units, 0);
  const points = (l: any[]) => l.reduce((s, c) => s + Number(c.grade) * c.units, 0);
  const avg = (l: any[]) => (sumUnits(l) ? points(l) / sumUnits(l) : null);
  const totalGpa = avg(graded);
  const termGpa = (t: string) => avg(graded.filter(c => c.term === t));
  const failed = graded.filter(c => Number(c.grade) < PASS_GRADE);
  const passedUnits = sumUnits(graded.filter(c => Number(c.grade) >= PASS_GRADE));
  const standing = (g: number | null) =>
    g === null ? null
    : g >= 17 ? { t: 'عالی', cls: 'bg-green-500' }
    : g >= 14 ? { t: 'خوب', cls: 'bg-blue-500' }
    : g >= PROBATION_GPA ? { t: 'قابل قبول', cls: 'bg-yellow-500' }
    : { t: 'مشروط', cls: 'bg-red-500' };
  const st = standing(totalGpa);

  const nU = Number(nextUnits), tG = Number(target);
  const need = nU > 0 ? (tG * (sumUnits(graded) + nU) - points(graded)) / nU : null;

  const tabs = [
    { id: 'courses', label: 'دروس', icon: <BookOpen size={18} /> },
    { id: 'units', label: 'واحدهای ترم', icon: <Hash size={18} /> },
    { id: 'exams', label: 'امتحانات', icon: <Target size={18} /> },
    { id: 'gpa', label: 'محاسبه معدل', icon: <Calculator size={18} /> },
    { id: 'notes', label: 'جزوه‌ها', icon: <FileText size={18} /> },
    { id: 'practicals', label: 'کارهای عملی', icon: <FlaskConical size={18} /> },
    { id: 'projects', label: 'پروژه‌ها', icon: <Briefcase size={18} /> },
    { id: 'research', label: 'تحقیق‌ها', icon: <Search size={18} /> },
    { id: 'missions', label: 'مأموریت‌ها', icon: <CheckCircle2 size={18} /> },
  ];

  const isGeneric = activeTab in CARDS && activeTab !== 'notes';
  const cfg = isGeneric ? CARDS[activeTab as keyof typeof CARDS] : null;
  const sortKey = (d: number | null) => (d === null ? 1e6 : d < 0 ? 1e5 - d : d);
  const sortedExams = [...db.exams].sort((a, b) => sortKey(daysLeft(a.date)) - sortKey(daysLeft(b.date)));
  const shownCourses = db.courses.filter(c => termFilter === 'همه' || c.term === termFilter);
  const titleKey = activeTab === 'courses' ? 'name' : 'title';
const toggleMissionTask = (missionId: string, taskId: number) => {
  const updatedMissions = db.missions.map((m: any) => {
    if (m.id === missionId) {
      return { ...m, tasks: m.tasks.map((t: any) => t.id === taskId ? { ...t, done: !t.done } : t) };
    }
    return m;
  });
  save('missions' as Coll, updatedMissions);
};

const getMissionProgress = (mission: any) => {
  if (!mission.tasks || mission.tasks.length === 0) return 0;
  const done = mission.tasks.filter((t: any) => t.done).length;
  return Math.round((done / mission.tasks.length) * 100);
};

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-32 relative z-10">
      {/* هدر */}
      <div className="bg-gradient-to-l from-blue-900 to-indigo-900 p-8 rounded-3xl shadow-xl text-white relative overflow-hidden">
        <h1 className="text-3xl font-black mb-2 flex items-center gap-3 relative z-10">
          <BookOpen className="text-blue-400" size={32} /> مرکز مدیریت دانشگاه
        </h1>
        <p className="text-blue-200 text-sm relative z-10">مدیریت کامل دروس، پروژه‌ها و فعالیت‌های دانشگاهی</p>
      </div>

      {/* تب‌ها */}
      <div className="flex overflow-x-auto bg-white/50 dark:bg-[#0a0a0a]/50 backdrop-blur-md p-1.5 rounded-2xl border border-gray-200 dark:border-white/10 w-full hide-scrollbar">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => { setActiveTab(tab.id as TabType); setIsModalOpen(false); }}
            className={'flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold whitespace-nowrap transition-all ' + (activeTab === tab.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white')}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab !== 'units' && activeTab !== 'gpa' && activeTab !== 'notes' && (
        <div className="flex justify-between items-center mt-6">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">{tabs.find(t => t.id === activeTab)?.label}</h2>
          <button onClick={openModal} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-500/30 flex items-center gap-2 transition-all">
            <Plus size={20} /> افزودن جدید
          </button>
        </div>
      )}

      {activeTab === 'courses' && db.courses.length > 0 && (
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {['همه', ...TERMS].map(t => (
            <button key={t} onClick={() => setTermFilter(t)}
              className={'px-4 py-1.5 rounded-full text-sm whitespace-nowrap border transition-all ' + (termFilter === t ? 'bg-blue-600 text-white border-blue-600' : 'text-gray-500 border-gray-200 dark:border-white/10')}>{t}</button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
        {/* دروس */}
        {activeTab === 'courses' && (shownCourses.length > 0 ? shownCourses.map(c => {
          const hasG = c.grade !== undefined && c.grade !== '';
          return (
            <div key={c.id} className={BOX + ' p-5 hover:border-blue-500/50 transition-all'}>
              <div className="flex justify-between items-start mb-3">
                <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs px-2.5 py-1 rounded-md font-bold">{c.term}</span>
                <button onClick={() => handleDelete(c.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button>
              </div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1">{c.name}</h3>
              <p className="text-sm text-gray-500 flex items-center gap-1 mb-3"><User size={14} /> {c.professor || 'استاد نامشخص'}</p>
              <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-white/5 p-2 rounded-lg">
                <span className="flex items-center gap-2"><Hash size={16} className="text-blue-500" /> {c.units} واحد</span>
                {hasG && <span className={'font-black ' + (Number(c.grade) < PASS_GRADE ? 'text-red-500' : 'text-green-600')}>نمره: {c.grade}</span>}
              </div>
            </div>
          );
        }) : <EmptyState text="درسی برای نمایش نیست." />)}

        {/* واحدها */}
        {activeTab === 'units' && (
          <div className="col-span-full grid grid-cols-2 md:grid-cols-4 gap-4">
            {TERMS.map(t => {
              const u = sumUnits(db.courses.filter(c => c.term === t));
              return (
                <div key={t} className={BOX + ' p-5 text-center'}>
                  <p className="text-sm font-bold text-gray-500 mb-2">{t}</p>
                  <p className={'text-4xl font-black ' + (u > 0 ? 'text-blue-500' : 'text-gray-300 dark:text-gray-700')}>{u}</p>
                  <p className="text-xs text-gray-400 mt-2">واحد</p>
                </div>
              );
            })}
            <div className="col-span-full bg-gradient-to-l from-blue-600 to-indigo-600 text-white rounded-2xl p-5 text-center font-bold">
              مجموع واحدهای ثبت‌شده: {sumUnits(db.courses)} · واحدهای گذرانده: {passedUnits}
            </div>
          </div>
        )}

        {/* امتحانات */}
        {activeTab === 'exams' && (sortedExams.length > 0 ? sortedExams.map(ex => (
          <div key={ex.id} className={BOX + ' p-5 hover:border-orange-500/50 transition-all'}>
            <div className="flex justify-between items-start mb-3">
              <div className="bg-orange-100 text-orange-600 p-2 rounded-lg"><Target size={20} /></div>
              <div className="flex items-center gap-2"><DaysBadge date={ex.date} />
                <button onClick={() => handleDelete(ex.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button></div>
            </div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1">{ex.title}</h3>
            <p className="text-sm text-gray-500 mb-2">درس: {ex.course}</p>
            <div className="flex justify-between text-xs bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 p-2 rounded-md">
              <span>📅 {ex.date || 'بدون تاریخ'}</span><span>⏰ {ex.time || 'بدون ساعت'}</span>
            </div>
          </div>
        )) : <EmptyState text="هنوز امتحانی ثبت نکردی." />)}

        {/* معدل */}
        {activeTab === 'gpa' && (
          <div className="col-span-full space-y-6">
            <div className={BOX + ' p-6 text-center'}>
              <p className="text-sm text-gray-500 mb-1">معدل کل</p>
              <p className="text-5xl font-black text-gray-800 dark:text-white flex items-center justify-center gap-2">
                <Award className="text-green-500" size={34} /> {totalGpa === null ? '—' : totalGpa.toFixed(2)}
              </p>
              {st && <span className={'inline-block mt-3 px-4 py-1 rounded-full text-white text-sm font-bold ' + st.cls}>{st.t}</span>}
              <div className="grid grid-cols-3 gap-3 mt-5 text-sm">
                <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-3"><p className="text-gray-500 text-xs">واحد گذرانده</p><p className="font-black text-lg text-green-600">{passedUnits}</p></div>
                <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-3"><p className="text-gray-500 text-xs">درس نمره‌دار</p><p className="font-black text-lg text-blue-600">{graded.length}</p></div>
                <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-3"><p className="text-gray-500 text-xs">مردودی</p><p className="font-black text-lg text-red-500">{failed.length}</p></div>
              </div>
              {failed.length > 0 && (
                <p className="mt-4 text-sm text-red-500 flex items-center justify-center gap-2"><AlertTriangle size={16} /> نمره زیر {PASS_GRADE}: {failed.map(c => c.name).join('، ')}</p>
              )}
              {totalGpa !== null && totalGpa < PROBATION_GPA && (
                <p className="mt-2 text-xs text-gray-500">معدل زیر {PROBATION_GPA} معمولاً یعنی مشروطی؛ قوانین دانشگاه خودت رو چک کن.</p>
              )}
            </div>

            <div className={BOX + ' p-6'}>
              <h3 className="font-bold text-gray-800 dark:text-white mb-4">معدل هر ترم</h3>
              <div className="flex justify-between gap-2">
                {TERMS.map(t => {
                  const g = termGpa(t);
                  return (
                    <div key={t} className="flex-1 flex flex-col items-center">
                      <span className="text-xs text-gray-500 mb-1 h-4">{g === null ? '' : g.toFixed(1)}</span>
                      <div className="h-24 w-full flex items-end">
                        <div className={'w-full rounded-t-lg transition-all ' + (g !== null && g < PROBATION_GPA ? 'bg-red-500' : 'bg-blue-500')} style={{ height: g === null ? '4px' : (g / 20) * 100 + '%' }} />
                      </div>
                      <span className="text-[11px] text-gray-400 mt-1">{t.replace('ترم ', '')}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={BOX + ' p-6 space-y-5'}>
              <h3 className="font-bold text-gray-800 dark:text-white">نمرات دروس</h3>
              {db.courses.length === 0 && <p className="text-center text-gray-500 text-sm">ابتدا در تب «دروس» چند درس اضافه کن.</p>}
              {TERMS.map(t => {
                const list = db.courses.filter(c => c.term === t);
                if (!list.length) return null;
                return (
                  <div key={t} className="space-y-2">
                    <p className="text-sm font-bold text-blue-500">{t}</p>
                    {list.map(c => (
                      <div key={c.id} className="flex justify-between items-center bg-gray-50 dark:bg-white/5 p-3 rounded-xl">
                        <div><span className="text-sm font-bold text-gray-800 dark:text-white block">{c.name}</span><span className="text-xs text-gray-500">{c.units} واحد</span></div>
                        <input type="number" min="0" max="20" step="0.25" placeholder="نمره" value={c.grade ?? ''} onChange={e => setGrade(c.id, e.target.value)}
                          className={'w-24 text-center p-2 rounded-lg border bg-white dark:bg-[#111] outline-none text-gray-800 dark:text-white ' + (c.grade === undefined || c.grade === '' ? 'border-gray-200 dark:border-gray-700' : Number(c.grade) < PASS_GRADE ? 'border-red-500' : Number(c.grade) >= 17 ? 'border-green-500' : 'border-blue-400')} />
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

            <div className={BOX + ' p-6'}>
              <h3 className="font-bold text-gray-800 dark:text-white mb-1">برای معدل هدف چند باید بگیرم؟</h3>
              <p className="text-xs text-gray-500 mb-4">معدل هدف و تعداد واحدهای ترم بعد رو بنویس.</p>
              <div className="flex gap-4">
                <Field label="معدل کل هدف"><input type="number" step="0.1" value={target} onChange={e => setTarget(e.target.value)} className={INP} /></Field>
                <Field label="واحدهای ترم بعد"><input type="number" value={nextUnits} onChange={e => setNextUnits(e.target.value)} className={INP} /></Field>
              </div>
              <div className="mt-4 text-center font-bold">
                {graded.length === 0 || need === null ? <span className="text-gray-500">اول چند نمره وارد کن.</span>
                  : need > 20 ? <span className="text-red-500">با این تعداد واحد، رسیدن به این معدل ممکن نیست.</span>
                  : need <= 0 ? <span className="text-green-600">همین الان به هدفت رسیدی 🎉</span>
                  : <span className="text-blue-600 text-xl">معدل ترم بعد باید حداقل {need.toFixed(2)} باشه</span>}
              </div>
            </div>
          </div>
        )}

        {/* جزوه، عملی، پروژه، تحقیق */}
        {cfg && (db[activeTab as Coll].length > 0 ? db[activeTab as Coll].map(it => (
          <div key={it.id} className={BOX + ' p-5 transition-all ' + cfg.hover}>
            <div className="flex justify-between items-start mb-3">
              <div className={'p-2 rounded-lg ' + cfg.box}>{cfg.icon}</div>
              <div className="flex items-center gap-2"><DaysBadge date={it.date} />
                <button onClick={() => handleDelete(it.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button></div>
            </div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1">{it.title}</h3>
            {it.course && <p className="text-sm text-gray-500 mb-2">درس: {it.course}</p>}
            {it.desc && <p className="text-sm text-gray-500 mb-2 line-clamp-2">{it.desc}</p>}
            <div className="flex items-center justify-between">
              {it.status && <span className={'text-xs px-2 py-1 rounded-md ' + (STATUS_CLS[it.status] || 'bg-gray-100 text-gray-600')}>{it.status}</span>}
              {it.date && <span className="text-xs text-gray-400">📅 {it.date}</span>}
            </div>
          </div>
        )) : <EmptyState text={cfg.empty} />)}
      </div>

      {activeTab === 'notes' && <NotesHub />}

{activeTab === 'missions' && (db.missions?.length > 0 ? db.missions.map((mission: any) => {
  const progress = getMissionProgress(mission);
  return (
  <div key={mission.id} className="bg-white/70 dark:bg-[#0a0a0a]/80 backdrop-blur-md p-6 rounded-3xl border border-gray-200 dark:border-white/10 shadow-sm relative overflow-hidden">
    <div className="absolute top-0 left-0 w-full h-1 bg-gray-200 dark:bg-gray-800">
      <div className="h-full bg-gradient-to-r from-blue-500 to-teal-500 transition-all duration-500" style={{ width: progress + '%' }}></div>
    </div>
    <div className="flex justify-between items-start mb-4 mt-2">
      <div>
        <h3 className="text-lg font-black text-gray-800 dark:text-white mb-1">{mission.title}</h3>
        <p className="text-sm text-gray-500 flex items-center gap-1"><Target size={14} className="text-blue-500"/> {mission.goal}</p>
      </div>
      <button onClick={() => handleDelete(mission.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1"><Trash2 size={18} /></button>
    </div>
    <div className="space-y-2 mb-4">
      {mission.tasks && mission.tasks.map((task: any) => (
        <div key={task.id} onClick={() => toggleMissionTask(mission.id, task.id)} className={'flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ' + (task.done ? 'bg-green-50 dark:bg-green-900/20 text-gray-400 line-through' : 'bg-gray-50 dark:bg-white/5 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10')}>
          <div className={'w-5 h-5 rounded-md flex items-center justify-center border-2 transition-colors ' + (task.done ? 'bg-green-500 border-green-500' : 'border-gray-300 dark:border-gray-600')}>
            {task.done && <CheckCircle2 size={14} className="text-white" />}
          </div>
          <span className="text-sm font-medium">{task.text}</span>
        </div>
      ))}
    </div>
    <div className="flex justify-between items-center text-xs font-bold text-gray-500 dark:text-gray-400 mt-4 border-t border-gray-100 dark:border-white/5 pt-3">
      <span>{progress}% تکمیل شده</span>
      {progress === 100 && <span className="text-green-500 flex items-center gap-1"><CheckCircle2 size={14} /> مأموریت موفق!</span>}
    </div>
  </div>
)}) : <EmptyState text="هنوز مأموریتی تعریف نکردی." />)}

      {/* مودال افزودن */}
      {createPortal(
      <AnimatePresence>
        {isModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-white dark:bg-[#111] p-6 rounded-3xl w-full max-w-md border border-white/10 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <button onClick={() => setIsModalOpen(false)} className="absolute top-4 left-4 text-gray-400 hover:text-red-500"><X size={24} /></button>
              <h3 className="text-xl font-bold mb-6 text-gray-800 dark:text-white">افزودن {tabs.find(t => t.id === activeTab)?.label}</h3>
              <form onSubmit={handleAdd} className="space-y-4">
                <Field label="عنوان"><input type="text" required value={formData[titleKey] || ''} onChange={e => set(titleKey, e.target.value)} className={INP} placeholder="عنوان..." /></Field>

                {activeTab === 'courses' && (<>
                  <Field label="نام استاد"><input type="text" value={formData.professor || ''} onChange={e => set('professor', e.target.value)} className={INP} /></Field>
                  <div className="flex gap-4">
                    <Field label="واحد"><input type="number" min="1" max="6" required value={formData.units ?? 3} onChange={e => set('units', e.target.value)} className={INP} /></Field>
                    <Field label="ترم"><select value={formData.term || 'ترم 1'} onChange={e => set('term', e.target.value)} className={INP}>{TERMS.map(t => <option key={t}>{t}</option>)}</select></Field>
                  </div>
                </>)}

                {activeTab === 'exams' && (<>
                  <Field label="نام درس"><input type="text" required value={formData.course || ''} onChange={e => set('course', e.target.value)} className={INP} /></Field>
                  <div className="flex gap-4">
                    <Field label="تاریخ (شمسی)"><input type="text" placeholder="1405/10/15" value={formData.date || ''} onChange={e => set('date', e.target.value)} className={INP} /></Field>
                    <Field label="ساعت"><input type="text" placeholder="10:00" value={formData.time || ''} onChange={e => set('time', e.target.value)} className={INP} /></Field>
                  </div>
                </>)}
                {activeTab === 'missions' && (
  <>
    <div><label className="block text-sm mb-1 text-gray-500">هدف اصلی</label><input type="text" required value={formData.goal || ''} onChange={e => set('goal',e.target.value)} className="w-full bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none text-gray-800 dark:text-white" placeholder="مثلاً: تموم کردن پایان‌نامه" /></div>
    <div><label className="block text-sm mb-1 text-gray-500">مأموریت‌های کوچک (با کاما جدا کنید)</label><input type="text" required value={formData.tasks || ''} onChange={e => set('tasks', e.target.value)} className="w-full bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none text-gray-800 dark:text-white" placeholder="خواندن ۳ مقاله، نوشتن فصل ۱، ..." /></div>
  </>
)}

                {isGeneric && (<>
                  <Field label="نام درس مرتبط"><input type="text" value={formData.course || ''} onChange={e => set('course', e.target.value)} className={INP} /></Field>
                  <Field label="توضیحات"><textarea rows={2} value={formData.desc || ''} onChange={e => set('desc', e.target.value)} className={INP} /></Field>
                    <div className="flex gap-4">
                      <Field label="وضعیت"><select value={formData.status || STATUSES[1]} onChange={e => set('status', e.target.value)} className={INP}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></Field>
                      <Field label="مهلت تحویل"><input type="text" placeholder="1405/10/15" value={formData.date || ''} onChange={e => set('date', e.target.value)} className={INP} /></Field>
                    </div>
                </>)}

                <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-colors mt-4">ذخیره</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
