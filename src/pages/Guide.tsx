import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Target, Calendar, BookOpen, Clock, Layers,
  CheckSquare, Bot, GraduationCap, Briefcase, FileText, Users,
  MessageSquare, UploadCloud, User, Moon, ShieldCheck, Award,
  HelpCircle, Sparkles, ChevronDown, ChevronUp
} from 'lucide-react';

export default function GuidePage({
  user,
  onBack,
  onNavigate
}: {
  user?: any;
  onBack?: () => void;
  onNavigate?: (page: string) => void;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser') || '{}');
    } catch {
      return {};
    }
  })();

  const currentUser = { ...storedUser, ...(user || {}) };
  const isUni = Boolean(
    currentUser?.grade?.includes('دانشگاه') ||
    currentUser?.level?.includes('دانشگاه') ||
    currentUser?.accountType === 'uni'
  );

  const go = (page: string) => {
    if (onNavigate) onNavigate(page);
    else if (onBack) onBack();
  };

  // قابلیت‌های مشترک بین دانش‌آموز و دانشجو
  const coreFeatures = [
    {
      icon: <LayoutDashboard size={22} />,
      title: 'داشبورد هوشمند و هدف مطالعه',
      desc: 'در داشبورد جدید، حلقه هدف مطالعه روزانه، ساعت مطالعه، روزهای متوالی، تقویم شمسی و کارت‌های آماری با اعداد متحرک را می‌بینی. با زدن دکمه «تغییر هدف» روی دایره می‌توانی هدف روزانه‌ات را از ۱ تا ۲۴ ساعت تنظیم کنی.',
      color: 'text-[#E23636]',
      bg: 'bg-[#E23636]/10'
    },
    {
      icon: <Clock size={22} />,
      title: 'تایمر مطالعه + ثبت خودکار در گروه',
      desc: 'با تایمر پومودورو تمرکزت را بالا ببر. با پایان تایمر یا ذخیره دستی، زمان مطالعه هم در کل برنامه (برای آمار و مایلز) ذخیره می‌شود و هم به صورت خودکار به جدول گروه مطالعه‌ات اضافه می‌شود.',
      color: 'text-cyan-500',
      bg: 'bg-cyan-500/10'
    },
    {
      icon: <Users size={22} />,
      title: 'گروه‌های مطالعه (مدرسه یا دانشگاه)',
      desc: 'گروه بساز و کد دعوت (مثل SPY-1234) را برای دوستات بفرست. عضویت جدید باید توسط مدیر گروه تایید شود. مدیر می‌تواند اعضا را اخراج کند و جدول رده‌بندی ساعت مطالعه همه اعضا زنده آپدیت می‌شود.',
      color: 'text-blue-500',
      bg: 'bg-blue-500/10'
    },
    {
      icon: <MessageSquare size={22} />,
      title: 'چت گروهی زنده (Real-time)',
      desc: 'داخل هر گروه یک تب چت زنده وجود دارد. پیام‌ها بدون رفرش برای همه ارسال می‌شوند. هر کاربر می‌تواند پیام خودش را پاک کند و مدیر گروه اجازه حذف هر پیامی را دارد.',
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10'
    },
    {
      icon: <UploadCloud size={22} />,
      title: 'اشتراک‌گذاری جزوه و فایل',
      desc: 'در تب جزوه‌ها می‌توانی فایل PDF یا عکس (تا ۱۰ مگابایت) آپلود کنی. بقیه اعضای گروه بلافاصله بدون رفرش جزوه را می‌بینند و می‌توانند دانلود کنند. حذف جزوه هم برای فرستنده و مدیر زنده اعمال می‌شود.',
      color: 'text-purple-500',
      bg: 'bg-purple-500/10'
    },
    {
      icon: <Bot size={22} />,
      title: 'دستیار هوشمند مایلز',
      desc: 'مایلز هوش مصنوعی برنامه است که برای برنامه‌ریزی، تحلیل وضعیت مطالعه، رفع اشکال درسی و ایجاد انگیزه کنارت است. از داشبورد یا منوی بیشتر وارد گفتگو با مایلز شو.',
      color: 'text-indigo-500',
      bg: 'bg-indigo-500/10'
    }
  ];

  // قابلیت‌های اختصاصی دانش‌آموز
  const schoolFeatures = [
    {
      icon: <Target size={22} />,
      title: 'روزشمار کنکور و امتحانات نهایی',
      desc: 'در داشبورد و ویجت کناری، روزهای مانده تا کنکور و امتحانات نهایی را می‌بینی و می‌توانی تاریخ‌ها را با دکمه مداد ویرایش و ذخیره کنی.',
      color: 'text-orange-500',
      bg: 'bg-orange-500/10'
    },
    {
      icon: <BookOpen size={22} />,
      title: 'تکالیف، کارها و امتحانات',
      desc: 'تکالیف روزانه و دروس مختلف را ثبت کن، ددلاین‌ها را مدیریت کن و وضعیت انجام شدن آن‌ها را پیگیری کن. کارت‌های انجام‌نشده مستقیماً در داشبورد نمایش داده می‌شوند.',
      color: 'text-[#E23636]',
      bg: 'bg-[#E23636]/10'
    },
    {
      icon: <CheckSquare size={22} />,
      title: 'تست‌زنی هوشمند و شبیه‌ساز کنکور',
      desc: 'با بخش تست‌زنی، سوالات چهارگزینه‌ای و آزمون‌های کنکورهای گذشته را تمرین کن و سطح آمادگی‌ات را بسنج.',
      color: 'text-green-500',
      bg: 'bg-green-500/10'
    },
    {
      icon: <Layers size={22} />,
      title: 'فلش‌کارت‌های سه‌بعدی و مرور سریع',
      desc: 'برای حفظ سریع لغات، فرمول‌ها و نکات درسی از فلش‌کارت استفاده کن و دروس را قبل از امتحان مرور کن.',
      color: 'text-pink-500',
      bg: 'bg-pink-500/10'
    }
  ];

  // قابلیت‌های اختصاصی دانشجو
  const uniFeatures = [
    {
      icon: <GraduationCap size={22} />,
      title: 'مرکز مدیریت دانشگاه (University Hub)',
      desc: 'دروس هر ترم، واحدها، نمرات و محاسبه خودکار معدل را در بخش دانشگاه مدیریت کن. تمام اطلاعات درسی دانشگاه در یک فضای اختصاصی جمع شده است.',
      color: 'text-[#0047BB]',
      bg: 'bg-[#0047BB]/10'
    },
    {
      icon: <Briefcase size={22} />,
      title: 'پروژه‌ها و تحقیق‌های درسی',
      desc: 'پروژه‌های فعال، ددلاین‌ها و تحقیق‌های دانشگاهی‌ات را ثبت کن و پیشرفت هرکدام را در داشبورد ببین.',
      color: 'text-teal-500',
      bg: 'bg-teal-500/10'
    },
    {
      icon: <Calendar size={22} />,
      title: 'برنامه هفتگی و کلاس‌ها',
      desc: 'برنامه کلاسی هفتگی و ساعات حضور در دانشگاه را ثبت کن تا مدیریت زمان بین کلاس‌ها و مطالعه راحت‌تر شود.',
      color: 'text-purple-500',
      bg: 'bg-purple-500/10'
    },
    {
      icon: <FileText size={22} />,
      title: 'جزوه‌ها، فایل‌ها و گروه‌های پروژه',
      desc: 'در گروه‌های مطالعه دانشگاهی می‌توانی PDF و جزوه دروس را با هم‌کلاسی‌ها به اشتراک بذاری، در چت گروهی هماهنگ کنی و ساعت مطالعه تیمی را ببینی.',
      color: 'text-rose-500',
      bg: 'bg-rose-500/10'
    }
  ];

  // بخش‌های مدیریت حساب و شخصی‌سازی
  const accountFeatures = [
    {
      icon: <User size={20} />,
      title: 'پروفایل کامل و ویرایش اطلاعات',
      desc: 'در پروفایل، نام نمایشی، ایمیل، پایه اول تا دوازدهم یا مقطع دانشگاه و رشته/مدرسه را می‌بینی و می‌توانی با دکمه ویرایش تغییرشان بدهی. عکس پروفایل هم قابل آپلود است.'
    },
    {
      icon: <Moon size={20} />,
      title: 'حالت تاریک و روشن',
      desc: 'از بخش تنظیمات پروفایل یا آیکون ماه/خورشید بالای برنامه می‌توانی بین حالت روشن و تاریک جابه‌جا شوی.'
    },
    {
      icon: <ShieldCheck size={20} />,
      title: 'امنیت، بازیابی رمز و خروجی بکاپ',
      desc: 'ایمیل واقعی هنگام ثبت‌نام بررسی می‌شود. در صفحه ورود امکان فراموشی رمز وجود دارد. در پروفایل هم می‌توانی از اطلاعات برنامه فایل پشتیبان JSON بگیری.'
    },
    {
      icon: <Award size={20} />,
      title: 'آمار عملکرد و سطح (XP)',
      desc: 'ساعت و دقیقه مطالعه، تکالیف انجام‌شده، امتحانات یا پروژه‌ها و امتیاز تجربه در پروفایل و داشبورد به صورت انیمیشنی نمایش داده می‌شوند.'
    }
  ];

  const faqs = [
    {
      q: 'چطور هدف مطالعه روزانه‌ام را تغییر بدهم؟',
      a: 'در داشبورد، روی دایره «هدف مطالعه» دکمه «تغییر هدف» را بزن، بین ۱ تا ۲۴ ساعت انتخاب کن یا عدد دلخواه وارد کن و ذخیره کن. درصد دایره بلافاصله بر اساس هدف جدید حساب می‌شود.'
    },
    {
      q: 'زمان تایمر چطور در گروه ثبت می‌شود؟',
      a: 'کافی است قبل از شروع تایمر عضو یک گروه مطالعه باشی. با پایان تایمر یا زدن دکمه ذخیره، دقیقه‌های مطالعه به صورت خودکار در گروه ثبت می‌شود و بقیه اعضا با رفرش یا زنده می‌بینند.'
    },
    {
      q: 'چطور دوستانم را به گروه مطالعه دعوت کنم؟',
      a: 'در تب «ساخت» یک گروه بساز تا کد دعوت (مثل SPY-1234) بگیری. دوستت از تب «پیوستن» کد را وارد می‌کند و پس از تایید تو به عنوان مدیر، وارد گروه می‌شود.'
    },
    {
      q: 'آیا می‌توانم فایل جزوه آپلود کنم؟',
      a: 'بله، در تب «جزوه‌ها» فایل PDF یا عکس تا حجم ۱۰ مگابایت را آپلود کن؛ بلافاصله برای همه اعضای گروه نمایش داده می‌شود و قابل دانلود است.'
    },
    {
      q: 'اطلاعاتم با خروج از حساب پاک می‌شود؟',
      a: 'خیر، اطلاعات حساب و تنظیمات در حافظه و دیتابیس ذخیره می‌شود. با همان ایمیل و رمز عبور دوباره وارد شوی، تمام اطلاعات پروفایل، گروه‌ها و آمار برمی‌گردد.'
    }
  ];

  const specificFeatures = isUni ? uniFeatures : schoolFeatures;
  return (
    <div dir="rtl" className="max-w-4xl mx-auto p-4 md:p-6 space-y-6 pb-28 animate-in fade-in duration-500 relative z-10">

      {/* هدر راهنما */}
      <div className="bg-gradient-to-l from-[#E23636] via-[#a81818] to-[#2b0707] p-6 md:p-8 rounded-[2.2rem] shadow-xl text-white relative overflow-hidden">
        <div className="absolute -top-12 -left-12 w-40 h-40 bg-white/15 blur-2xl rounded-full pointer-events-none" />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/25 text-xs font-bold mb-3">
            <Sparkles size={14} />
            {isUni ? 'راهنمای اختصاصی دانشجویان' : 'راهنمای اختصاصی دانش‌آموزان'}
          </div>

          <h1 className="text-2xl md:text-3xl font-black mb-2 flex items-center gap-2">
            <BookOpen className="text-yellow-300" size={28} />
            راهنمای کامل Spyra
          </h1>
          <p className="text-red-100 text-sm leading-relaxed max-w-xl">
            {isUni
              ? 'با تمام ابزارهای مدیریت دانشگاه، پروژه‌ها، گروه‌های مطالعه دانشگاهی، چت زنده و دستیار مایلز آشنا شو.'
              : 'با تمام ابزارهای کنکور، تکالیف، تست‌زنی، گروه‌های مطالعه مدرسه، چت زنده و دستیار مایلز آشنا شو.'}
          </p>

          <div className="flex flex-wrap gap-2.5 mt-5">
            <button
              onClick={() => go('dashboard')}
              className="bg-white text-[#E23636] font-black px-4 py-2 rounded-xl text-xs shadow-md hover:bg-gray-100 transition-colors"
            >
              رفتن به داشبورد
            </button>
            <button
              onClick={() => go('study-groups')}
              className="bg-black/30 hover:bg-black/45 text-white font-bold px-4 py-2 rounded-xl text-xs border border-white/20 transition-colors"
            >
              گروه‌های مطالعه
            </button>
            <button
              onClick={() => go('miles')}
              className="bg-[#0047BB] hover:bg-[#003a9c] text-white font-bold px-4 py-2 rounded-xl text-xs transition-colors"
            >
              پرسش از مایلز
            </button>
          </div>
        </div>
      </div>

      {/* بخش ۱: قابلیت‌های اصلی */}
      <div className="space-y-3">
        <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
          <Sparkles className="text-[#E23636]" size={20} />
          قابلیت‌های اصلی برنامه
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {coreFeatures.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/80 dark:border-white/10 shadow-sm flex items-start gap-3.5"
            >
              <div className={'p-2.5 rounded-xl shrink-0 ' + item.bg + ' ' + item.color}>
                {item.icon}
              </div>
              <div>
                <h3 className="font-black text-sm text-gray-900 dark:text-white mb-1">{item.title}</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* بخش ۲: قابلیت‌های اختصاصی دانش‌آموز یا دانشجو */}
      <div className="space-y-3">
        <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
          {isUni ? (
            <GraduationCap className="text-[#0047BB]" size={22} />
          ) : (
            <BookOpen className="text-[#E23636]" size={22} />
          )}
          {isUni ? 'بخش‌های اختصاصی دانشجویان' : 'بخش‌های اختصاصی دانش‌آموزان'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {specificFeatures.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/80 dark:border-white/10 shadow-sm flex items-start gap-3.5"
            >
              <div className={'p-2.5 rounded-xl shrink-0 ' + item.bg + ' ' + item.color}>
                {item.icon}
              </div>
              <div>
                <h3 className="font-black text-sm text-gray-900 dark:text-white mb-1">{item.title}</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* بخش ۳: حساب کاربری و تنظیمات */}
      <div className="space-y-3">
        <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
          <User className="text-purple-500" size={20} />
          حساب کاربری، پروفایل و شخصی‌سازی
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {accountFeatures.map((item, idx) => (
            <div
              key={idx}
              className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/80 dark:border-white/10 shadow-sm flex items-start gap-3"
            >
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500 shrink-0">
                {item.icon}
              </div>
              <div>
                <h3 className="font-black text-sm text-gray-900 dark:text-white mb-1">{item.title}</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* بخش ۴: سوالات متداول */}
      <div className="space-y-3">
        <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
          <HelpCircle className="text-[#0047BB]" size={20} />
          سوالات متداول
        </h2>

        <div className="space-y-2.5">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl rounded-2xl border border-white/80 dark:border-white/10 overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full text-right p-4 flex items-center justify-between gap-3 hover:bg-gray-50/60 dark:hover:bg-white/5 transition-colors"
                >
                  <span className="font-bold text-sm text-gray-900 dark:text-white">{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp size={18} className="text-[#E23636] shrink-0" />
                  ) : (
                    <ChevronDown size={18} className="text-gray-400 shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-gray-600 dark:text-gray-300 leading-relaxed border-t border-gray-100 dark:border-white/5 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}