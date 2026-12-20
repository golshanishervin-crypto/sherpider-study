import { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import {
  User, BookOpen, Clock, LogOut, Moon, Sun, Award, Camera,
  Edit2, Briefcase, Search, Database, Mail, School, GraduationCap, Check, Share2, Copy
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import EducationSelector from '../components/EducationSelector';
import InvitePage from './InvitePage';

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    const end = Number(value) || 0;
    const duration = 800;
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

export default function ProfilePage({
  user,
  onLogout,
  darkMode,
  toggleTheme,
  updateUser
}: {
  user: any;
  onLogout: () => void;
  darkMode: boolean;
  toggleTheme: () => void;
  updateUser: (u: any) => void;
}) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ادغام اطلاعات کاربر از props و حافظه لوکال تا چیزی گم نشود
  const readStoredUser = () => {
    try {
      const a = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const b = JSON.parse(localStorage.getItem('sherpider_user') || '{}');
      return { ...b, ...a };
    } catch {
      return {};
    }
  };

  const [localUser, setLocalUser] = useState<any>(() => ({ ...readStoredUser(), ...(user || {}) }));

  useEffect(() => {
    setLocalUser((prev: any) => ({ ...prev, ...readStoredUser(), ...(user || {}) }));
  }, [user]);

  const displayName =
    localUser?.name ||
    localUser?.username ||
    localUser?.user_metadata?.name ||
    (localUser?.email ? String(localUser.email).split('@')[0] : 'کاربر Spyra');

  const displayEmail = localUser?.email || localUser?.user_metadata?.email || '';
  const displayGrade = localUser?.grade || localUser?.user_metadata?.grade || 'ثبت نشده';
  const displayMajor = localUser?.major || '';
  const displayYear = localUser?.year || '';
  const displaySchool = localUser?.school || '';
  const displayPhone = localUser?.phone || '';

  const [stats, setStats] = useState({ completedHw: 0, totalHw: 0, exams: 0, hours: 0, mins: 0 });
  const [isEditing, setIsEditing] = useState(false);
  const [isEduSelectorOpen, setIsEduSelectorOpen] = useState(false);
  const [profileCopied, setProfileCopied] = useState(false);

  const [editName, setEditName] = useState(displayName);
  const [editGrade, setEditGrade] = useState(localUser?.grade || 'متوسطه دوم');
  const [editMajor, setEditMajor] = useState(localUser?.major || 'علوم تجربی');
  const [editYear, setEditYear] = useState(localUser?.year || 'دوازدهم');
  const [editSchool, setEditSchool] = useState(localUser?.school || '');
  const [editPhone, setEditPhone] = useState(localUser?.phone || '');

  useEffect(() => {
    setEditName(displayName);
    setEditGrade(localUser?.grade || 'متوسطه دوم');
    setEditMajor(localUser?.major || 'علوم تجربی');
    setEditYear(localUser?.year || 'دوازدهم');
    setEditSchool(localUser?.school || '');
    setEditPhone(localUser?.phone || '');
  }, [localUser]);
const refreshLocalUser = () => {
  try {
    const fresh = {
      ...JSON.parse(localStorage.getItem('sherpider_user') || '{}'),
      ...JSON.parse(localStorage.getItem('currentUser') || '{}'),
      ...(user || {})
    };
    // اولویت با مقادیر جدید localStorage برای xp و آمار
    const storedCurrent = JSON.parse(localStorage.getItem('currentUser') || '{}');
    setLocalUser({ ...fresh, xp: storedCurrent.xp ?? fresh.xp ?? 0, totalXp: storedCurrent.totalXp ?? fresh.totalXp ?? 0, level: storedCurrent.level ?? fresh.level ?? 1 });
  } catch (e) {}
};


  useEffect(() => {
    const fetchStats = async () => {
      let completedHw = 0;
      let totalHw = 0;
      let examsCount = 0;
      let totalMinutes = 0;
      // ۱. خواندن از حافظه لوکال
      try {
        const dbHw = JSON.parse(localStorage.getItem('db_homework') || '[]');
        totalHw = dbHw.length;
        completedHw = dbHw.filter((h: any) => h.status === 'completed' || h.completed === true).length;

        const dbSessions = JSON.parse(localStorage.getItem('db_study_sessions') || '[]');
        totalMinutes += dbSessions.reduce((sum: number, s: any) => sum + Number(s.duration_minutes || s.duration || 0), 0);

        const dbExams = JSON.parse(localStorage.getItem('db_exams') || '[]');
        examsCount = dbExams.length;
      } catch (e) {
        console.error(e);
      }

      // ۲. تلاش برای خواندن از Supabase در صورت آنلاین بودن
      if (user?.id && user.id !== 'offline') {
        try {
          const { data: hw } = await supabase.from('homework').select('status').eq('user_id', user.id);
          if (hw && hw.length > 0) {
            totalHw = hw.length;
            completedHw = hw.filter((h: any) => h.status === 'completed').length;
          }
          const { count: exCount } = await supabase.from('exams').select('*', { count: 'exact', head: true }).eq('user_id', user.id);
          if (typeof exCount === 'number') examsCount = exCount;

          const { data: ss } = await supabase.from('study_sessions').select('duration_minutes').eq('user_id', user.id);
          if (ss && ss.length > 0) {
            totalMinutes = ss.reduce((sum: number, s: any) => sum + Number(s.duration_minutes || 0), 0);
          }
        } catch (e) {
          // در صورت خطا، آمار لوکال کافی است
        }
      }

      const hours = Math.floor(totalMinutes / 60);
      const mins = Math.round(totalMinutes % 60);

      setStats({ completedHw, totalHw, exams: examsCount, hours, mins });
    };

   if (user?.id) fetchStats();

const onUpdate = () => {
  fetchStats();
  refreshLocalUser();
};
window.addEventListener('spyra-data-updated', onUpdate);
return () => window.removeEventListener('spyra-data-updated', onUpdate);
  }, [user?.id]);
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 300;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; }
        } else {
          if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const avatarData = canvas.toDataURL('image/jpeg', 0.8);

        const updated = { ...localUser, avatar: avatarData };
        setLocalUser(updated);
        localStorage.setItem('currentUser', JSON.stringify(updated));
        localStorage.setItem('sherpider_user', JSON.stringify(updated));
        updateUser({ avatar: avatarData });

        toast.success(t('profile.picUpdated') || 'عکس پروفایل آپدیت شد');
      };
    };
    reader.readAsDataURL(file);
  }
};

const handleSaveProfile = () => {
  if (!editName.trim()) {
    toast.error('نام نمایشی نمی‌تواند خالی باشد');
    return;
  }

  const isNowUni = editGrade.includes('دانشگاه') || editMajor.includes('دانشگاه');
  const finalGrade = isNowUni && !editGrade.includes('دانشگاه')
    ? 'دانشگاه - ' + editGrade
    : editGrade;

  const updatedUser = {
    ...localUser,
    name: editName.trim(),
    username: editName.trim(),
    grade: finalGrade,
    level: isNowUni ? 'دانشگاه' : 'مدرسه',
    major: editMajor.trim(),
    year: editYear.trim(),
    school: editSchool.trim(),
    phone: editPhone.trim(),
    user_metadata: {
      ...(localUser?.user_metadata || {}),
      name: editName.trim(),
      username: editName.trim(),
      grade: finalGrade,
      level: isNowUni ? 'دانشگاه' : 'مدرسه'
    }
  };

  setLocalUser(updatedUser);
  localStorage.setItem('currentUser', JSON.stringify(updatedUser));
  localStorage.setItem('sherpider_user', JSON.stringify(updatedUser));

  try {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const updatedUsers = users.map((u: any) =>
      u.id === updatedUser.id || (u.email && updatedUser.email && u.email === updatedUser.email)
        ? { ...u, ...updatedUser }
        : u
    );
    if (!updatedUsers.some((u: any) => u.id === updatedUser.id)) {
      updatedUsers.push(updatedUser);
    }
    localStorage.setItem('users', JSON.stringify(updatedUsers));
  } catch (e) {
    console.error(e);
  }

  updateUser({
    name: updatedUser.name,
    grade: updatedUser.grade,
    level: updatedUser.level,
    major: updatedUser.major,
    year: updatedUser.year,
    school: updatedUser.school,
    phone: updatedUser.phone
  });

  setIsEditing(false);
  toast.success(t('profile.saveSuccess') || 'اطلاعات با موفقیت ذخیره شد');
};

const handleExportData = () => {
  const data: any = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('db_')) {
      try {
        data[key] = JSON.parse(localStorage.getItem(key) || '[]');
      } catch {
        data[key] = localStorage.getItem(key);
      }
    }
  }
  data['currentUser'] = JSON.parse(localStorage.getItem('currentUser') || '{}');

  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
  const downloadAnchorNode = document.createElement('a');
  downloadAnchorNode.setAttribute('href', dataStr);
  downloadAnchorNode.setAttribute('download', 'sherpider_backup.json');
  document.body.appendChild(downloadAnchorNode);
  downloadAnchorNode.click();
  downloadAnchorNode.remove();
};

const getProfileShareText = () => {
  const name = localUser?.name || localUser?.username || 'کاربر Spyra';
  const grade = localUser?.grade || 'ثبت نشده';
  const hours = stats?.hours || 0;
  const mins = stats?.mins || 0;
  const xp = Number(localUser?.xp || 0);
  const level = Math.floor(xp / 500) + 1;
  const goal = Number(localStorage.getItem('sherpider_daily_goal')) || 4;
  const refCode = localUser?.referralCode ? ('\n🎁 کد دعوت من: ' + localUser.referralCode) : '';

  return '🕷️ پروفایل من در Spyra\n' +
    '👤 ' + name + '\n' +
    '📚 مقطع/پایه: ' + grade + '\n' +
    '⏱ مطالعه کل: ' + hours + ' ساعت و ' + mins + ' دقیقه\n' +
    '🏆 سطح ' + level + ' (' + xp + ' XP)\n' +
    '🎯 هدف روزانه: ' + goal + ' ساعت' +
    refCode +
    '\n\nبا Spyra هوشمند مطالعه کن!';
};

const handleShareProfile = async () => {
  const text = getProfileShareText();
  try {
    if ((navigator as any).share) {
      await (navigator as any).share({ title: 'پروفایل Spyra', text });
      return;
    }
  } catch (e) {}
  try {
    await navigator.clipboard.writeText(text);
    setProfileCopied(true);
    toast.success('متن پروفایل کپی شد؛ برای دوستت بفرست!');
    setTimeout(() => setProfileCopied(false), 2000);
  } catch (e) {
    toast.error('کپی متن ممکن نشد');
  }
};

const isUni = Boolean(
  String(localUser?.grade || '').includes('دانشگاه') ||
  localUser?.accountType === 'uni'
);
const projectsCount = (() => {
  try { return JSON.parse(localStorage.getItem('db_uni_projects') || '[]').length; } catch { return 0; }
})();
const researchCount = (() => {
  try { return JSON.parse(localStorage.getItem('db_uni_research') || '[]').length; } catch { return 0; }
})();
return (
    <div dir="rtl" className="space-y-6 animate-in fade-in duration-300 max-w-2xl mx-auto pb-10">

      {/* کارت اطلاعات کاربر */}
      <div className="card flex flex-col items-center justify-center p-8 bg-gradient-to-b from-white to-gray-50 dark:from-neutral-900 dark:to-neutral-950 rounded-3xl border border-gray-100 dark:border-neutral-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-24 bg-[#E23636]/10 -z-0" />

        {/* آواتار */}
        <div
          className="relative group cursor-pointer mb-4 z-10"
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="w-24 h-24 rounded-full bg-white dark:bg-neutral-800 shadow-xl flex items-center justify-center border-4 border-white dark:border-neutral-700 overflow-hidden">
            {localUser?.avatar ? (
              <img src={localUser.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <User size={48} className="text-gray-400" />
            )}
          </div>
          <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="text-white" size={24} />
          </div>
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleImageUpload}
            className="hidden"
          />
        </div>

        {/* حالت ویرایش */}
        {isEditing ? (
          <div className="w-full max-w-sm space-y-3 mt-2 z-10 animate-in fade-in">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                {t('profile.fullName') || 'نام نمایشی'}
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:border-[#E23636]"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">شماره تلفن (اختیاری)</label>
              <input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="09xxxxxxxxx"
                dir="ltr"
                className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:border-[#E23636] text-left"
              />
            </div>

            <div
              onClick={() => setIsEduSelectorOpen(true)}
              className="cursor-pointer p-3 rounded-xl border border-[#E23636]/30 bg-[#E23636]/5 hover:bg-[#E23636]/10 transition-colors"
            >
              <p className="text-xs text-gray-500 mb-1">
                {t('profile.editEdu') || 'برای تغییر رشته و پایه کلیک کنید'}
              </p>
              <p className="font-bold text-[#E23636] text-sm">
                {editGrade} - {editMajor} - {editYear}
              </p>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">نام مدرسه / دانشگاه (اختیاری)</label>
              <input
                type="text"
                value={editSchool}
                onChange={(e) => setEditSchool(e.target.value)}
                placeholder="نام مدرسه یا دانشگاه"
                className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:border-[#E23636]"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setIsEditing(false)}
                className="flex-1 py-2 rounded-xl bg-gray-200 dark:bg-neutral-800 text-gray-700 dark:text-gray-200 text-sm font-bold"
              >
                {t('profile.cancel') || 'انصراف'}
              </button>
              <button
                onClick={handleSaveProfile}
                className="flex-1 py-2 rounded-xl bg-green-600 text-white text-sm font-bold shadow-md hover:bg-green-700 transition-colors"
              >
                {t('profile.save') || 'ذخیره'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-2xl font-black text-gray-900 dark:text-white z-10">
              {displayName}
            </h2>
            {localUser?.equippedTitleName && (
  <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-[#E23636]/10 text-[#E23636] border border-[#E23636]/30 font-bold mt-1 z-10">
    {localUser.equippedTitleIcon || '🏅'} {localUser.equippedTitleName}
  </span>
)}

            {displayEmail && (
              <p className="text-gray-500 text-sm z-10 mt-1 flex items-center gap-1.5" dir="ltr">
                <Mail size={14} />
                {displayEmail}
              </p>
            )}

            {displayPhone && (
              <p className="text-gray-500 text-xs z-10 mt-1" dir="ltr">
                {displayPhone}
              </p>
            )}

            <div className="flex flex-wrap justify-center gap-2 mt-4 z-10">
              <span className="bg-[#E23636]/10 text-[#E23636] px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                {isUni ? <GraduationCap size={14} /> : <BookOpen size={14} />}
                {displayGrade}
              </span>

              {displayMajor && (
                <span className="bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-full text-xs font-bold">
                  {displayMajor}
                </span>
              )}

              {displayYear && (
                <span className="bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-full text-xs font-bold">
                  {displayYear}
                </span>
              )}

              {displaySchool && (
                <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                  <School size={13} />
                  {displaySchool}
                </span>
              )}
            </div>

            <button
              onClick={() => setIsEditing(true)}
              className="mt-6 flex items-center gap-2 px-6 py-2.5 bg-[#E23636] hover:bg-red-700 text-white rounded-xl text-sm font-bold shadow-md transition-colors z-10"
            >
              <Edit2 size={16} />
              {t('profile.editInfo') || 'ویرایش اطلاعات'}
            </button>
          </>
        )}
      </div>

      {/* آمار عملکرد */}
      <div>
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
          <Award className="text-[#E23636]" />
          {t('profile.statsTitle') || 'آمار عملکرد تو'}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* کارت زمان مطالعه */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-neutral-800 flex items-center gap-4">
            <div className="p-3 bg-green-500/10 text-green-600 rounded-full">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">{t('profile.totalStudyTime') || 'کل زمان مطالعه'}</p>
              <p className="font-black text-lg text-gray-900 dark:text-white">
                <AnimatedNumber value={stats.hours} /> {t('profile.hours') || 'ساعت و'}{' '}
                <AnimatedNumber value={stats.mins} /> {t('profile.minutes') || 'دقیقه'}
              </p>
            </div>
          </div>
          {isUni ? (
            <>
              <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-neutral-800 flex items-center gap-4">
                <div className="p-3 bg-blue-500/10 text-blue-600 rounded-full">
                  <Briefcase size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">پروژه‌های دانشگاه</p>
                  <p className="font-black text-lg text-gray-900 dark:text-white">
                    <AnimatedNumber value={projectsCount} />
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-neutral-800 flex items-center gap-4">
                <div className="p-3 bg-purple-500/10 text-purple-600 rounded-full">
                  <Search size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">تحقیق‌ها و جزوه‌ها</p>
                  <p className="font-black text-lg text-gray-900 dark:text-white">
                    <AnimatedNumber value={researchCount} />
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-neutral-800 flex items-center gap-4">
                <div className="p-3 bg-orange-500/10 text-orange-600 rounded-full">
                  <BookOpen size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('profile.registeredExams') || 'امتحانات ثبت‌شده'}</p>
                  <p className="font-black text-lg text-gray-900 dark:text-white">
                    <AnimatedNumber value={stats.exams} />
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-neutral-800 flex items-center gap-4">
                <div className="p-3 bg-blue-500/10 text-blue-600 rounded-full">
                  <Award size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t('profile.completedTasks') || 'تکالیف انجام‌شده'}</p>
                  <p className="font-black text-lg text-gray-900 dark:text-white">
                    <AnimatedNumber value={stats.completedHw} /> / <AnimatedNumber value={stats.totalHw} />
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

{/* بخش اشتراک‌گذاری پروفایل */}
<div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-5 shadow-sm flex items-center justify-between gap-3 mt-6">
  <div className="flex items-center gap-3">
    <div className="p-2.5 rounded-xl bg-[#0047BB]/10 text-[#0047BB]">
      <Share2 size={20} />
    </div>
    <div>
      <p className="font-black text-sm text-gray-900 dark:text-white">اشتراک‌گذاری پروفایل</p>
      <p className="text-[11px] text-gray-500 dark:text-gray-400">آمار و افتخارات مطالعه‌ات را با دوستات به اشتراک بذار</p>
    </div>
  </div>
  <button
    onClick={handleShareProfile}
    className="flex items-center gap-1.5 bg-[#0047BB] hover:bg-[#003a9c] text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-colors shrink-0"
  >
    {profileCopied ? <Check size={15} /> : <Share2 size={15} />}
    {profileCopied ? 'کپی شد' : 'اشتراک‌گذاری'}
  </button>
</div>

{/* بخش دعوت دوستان در پایین پروفایل */}
<div className="pt-2">
  <InvitePage user={localUser} />
</div>
      {/* مودال انتخاب رشته/پایه */}
      {isEduSelectorOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <EducationSelector
            initialGrade={editGrade}
            initialMajor={editMajor}
            initialYear={editYear}
            onSave={(g: string, m: string, y: string) => {
              setEditGrade(g);
              setEditMajor(m);
              setEditYear(y);
              setIsEduSelectorOpen(false);
            }}
            onCancel={() => setIsEduSelectorOpen(false)}
          />
        </div>
      )}
    </div>
  );
}