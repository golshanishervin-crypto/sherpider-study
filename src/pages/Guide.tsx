import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, Target, Calendar, BookOpen, Clock, 
  Layers, CheckSquare, Bot, GraduationCap, Briefcase, 
  FileText, Calculator, Hash
} from 'lucide-react';

export default function Guide({ user, onBack }: { user?: any, onBack?: () => void }) {
  const { t } = useTranslation();

  // تشخیص دانشجو بودن
  const isUni = user?.grade?.includes('دانشگاه') || user?.level?.includes('دانشگاه') || false;

  // لیست قابلیت‌ها برای دانش‌آموزان (مدرسه)
  const schoolFeatures = [
    { icon: <LayoutDashboard size={24} />, title: 'داشبورد', desc: 'نمای کلی از وضعیت مطالعه، تایمر و کارهای امروز.', color: 'text-red-500', bg: 'bg-red-500/10' },
    { icon: <Target size={24} />, title: 'عملیات‌ها (Missions)', desc: 'اهداف بزرگت رو به ماموریت‌های کوچک و قابل انجام تقسیم کن.', color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: <Calendar size={24} />, title: 'کنکور و نهایی', desc: 'تاریخ کنکور و امتحانات نهایی رو ثبت کن و روزشمار داشته باش.', color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { icon: <BookOpen size={24} />, title: 'تکالیف و امتحانات', desc: 'مدیریت تکالیف، ثبت نمرات و یادآوری ددلاین‌ها.', color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { icon: <Layers size={24} />, title: 'فلش‌کارت‌ها', desc: 'با کارت‌های سه‌بعدی، دروس رو سریع مرور و حفظ کن.', color: 'text-pink-500', bg: 'bg-pink-500/10' },
    { icon: <CheckSquare size={24} />, title: 'تست‌زنی هوشمند', desc: 'آزمون‌های چهارگزینه‌ای و سوالات کنکورهای گذشته.', color: 'text-green-500', bg: 'bg-green-500/10' },
    { icon: <Clock size={24} />, title: 'تایمر مطالعه', desc: 'با تکنیک پومودورو و تمرکز کامل درس بخون.', color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
    { icon: <Bot size={24} />, title: 'دستیار مایلز', desc: 'هوش مصنوعی برای برنامه‌ریزی، مشاوره و تحلیل درسی.', color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
  ];

  // لیست قابلیت‌ها برای دانشجویان (دانشگاه)
  const uniFeatures = [
    { icon: <LayoutDashboard size={24} />, title: 'داشبورد', desc: 'نمای کلی از وضعیت مطالعه، دروس و پروژه‌های فعال.', color: 'text-red-500', bg: 'bg-red-500/10' },
    { icon: <GraduationCap size={24} />, title: 'مرکز مدیریت دانشگاه', desc: 'مدیریت کامل دروس، واحدها، معدل و ماموریت‌های دانشگاهی.', color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: <Hash size={24} />, title: 'دروس و واحدهای ترم', desc: 'ثبت دروس هر ترم و مشاهده مجموع واحدهای گذرانده شده.', color: 'text-teal-500', bg: 'bg-teal-500/10' },
    { icon: <Calculator size={24} />, title: 'محاسبه‌گر معدل', desc: 'با وارد کردن نمرات، معدل ترم خود را به صورت خودکار محاسبه کن.', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { icon: <Briefcase size={24} />, title: 'پروژه‌ها و تحقیق‌ها', desc: 'ددلاین پروژه‌های درسی و تحقیق‌ها رو مدیریت کن.', color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { icon: <FileText size={24} />, title: 'جزوه‌ها', desc: 'فایل‌ها و جزوه‌های درسی خودت رو دسته‌بندی کن.', color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { icon: <Target size={24} />, title: 'ماموریت‌های دانشگاه', desc: 'اهداف بزرگ تحصیلی (مثل پایان‌نامه) رو به قدم‌های کوچک تقسیم کن.', color: 'text-rose-500', bg: 'bg-rose-500/10' },
    { icon: <Bot size={24} />, title: 'دستیار مایلز', desc: 'هوش مصنوعی برای برنامه‌ریزی و مشاوره تحصیلی.', color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
  ];

  const features = isUni ? uniFeatures : schoolFeatures;

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-8 animate-in fade-in duration-500 pb-24">
      
      {/* هدر صفحه */}
      <div className="bg-gradient-to-r from-gray-900 to-[#0a0a0a] p-8 rounded-3xl shadow-xl text-white relative overflow-hidden text-center">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent bg-[length:20px_20px]"></div>
        <h1 className="text-3xl font-black mb-2 flex items-center justify-center gap-2 relative z-10">
          <BookOpen className="text-red-500" size={32} /> راهنمای برنامه S p y r a
        </h1>
        <p className="text-gray-400 text-sm relative z-10">
          {isUni ? 'با تمام بخش‌های اختصاصی دانشجویان آشنا شو' : 'با تمام بخش‌های اختصاصی دانش‌آموزان آشنا شو'}
        </p>
      </div>

      {/* گرید قابلیت‌ها */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {features.map((item, idx) => (
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
            key={idx} 
            className="bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md p-5 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm flex items-start gap-4 hover:border-red-500/30 transition-colors"
          >
            <div className={`p-3 rounded-xl ${item.bg} ${item.color}`}>
              {item.icon}
            </div>
            <div>
              <h3 className="font-bold text-gray-800 dark:text-white mb-1">{item.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed text-justify">{item.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* بخش مایلز */}
      <div className="bg-gradient-to-r from-[#0047BB] to-[#001f54] p-6 rounded-3xl shadow-lg text-white flex flex-col md:flex-row items-center justify-between gap-4 mt-8">
        <div>
          <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
            <Bot className="text-yellow-400" size={24} /> دستیار هوشمند مایلز
          </h3>
          <p className="text-blue-100 text-sm">هر سوالی درباره درس، برنامه‌ریزی یا انگیزه داری، از مایلز بپرس!</p>
        </div>
        <button 
          onClick={() => window.history.pushState({ page: 'miles' }, '')} // اگر از روتر استفاده میکنی، اینجا لینک به مایلز بده
          className="bg-white text-blue-900 font-bold px-6 py-2 rounded-xl shadow-md hover:bg-gray-100 transition-colors whitespace-nowrap"
        >
          شروع گفتگو
        </button>
      </div>

    </div>
  );
}