import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Palette, Bell, Target, Database, Lock, Info,
  Download, Upload, Trash2, RefreshCw, ShieldCheck, Send,
  FileText, Check, ChevronLeft, Sparkles, KeyRound, LogOut,
  MessageCircle, Phone, Copy, X
} from 'lucide-react';
import { toast } from 'sonner';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

// 👇👇 شماره پشتیبانی و آیدی تلگرام شخصی خودت رو اینجا بذار 👇👇
const SUPPORT_PHONE = '09056018549';
const SUPPORT_TELEGRAM_ID = '@Shervin_shg7';

const SETTINGS_KEY = 'spyra_settings';

function loadSettings(): any {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  } catch (e) {
    return {};
  }
}

function saveSettings(s: any) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch (e) {}
}

// بررسی و ارسال اعلان‌های واقعی (تکالیف، امتحانات، یادآور روزانه)
export function runSpyraReminders() {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const settings = loadSettings();
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();

  const notifyOnce = (key: string, title: string, body: string) => {
    try {
      const seen = localStorage.getItem('spyra_notif_seen_' + key);
      if (seen === today) return;
      new Notification(title, { body, icon: './pwa-192x192.png' });
      localStorage.setItem('spyra_notif_seen_' + key, today);
    } catch (e) {}
  };

  // ۱. تکالیف نزدیک
  if (settings.notifHomework !== false) {
    try {
      const hws = JSON.parse(localStorage.getItem('db_homework') || '[]');
      hws.forEach((h: any) => {
        if (h.completed === true || h.status === 'completed') return;
        const dStr = h.dueDate || h.due_date || h.date || h.deadline;
        if (!dStr) return;
        const diffDays = Math.ceil((new Date(dStr).getTime() - now) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays <= 1) {
          notifyOnce('hw_' + (h.id || h.title), 'یادآوری تکلیف', 'مهلت تکلیف «' + (h.title || '') + '» نزدیک است!');
        }
      });
    } catch (e) {}
  }

  // ۲. امتحانات نزدیک
  if (settings.notifExams !== false) {
    try {
      const exams = JSON.parse(localStorage.getItem('db_exams') || '[]');
      exams.forEach((ex: any) => {
        const dStr = ex.examDate || ex.date || ex.deadline;
        if (!dStr) return;
        const diffDays = Math.ceil((new Date(dStr).getTime() - now) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays <= 2) {
          notifyOnce('ex_' + (ex.id || ex.title), 'یادآوری امتحان', 'امتحان «' + (ex.title || '') + '» نزدیک است!');
        }
      });
    } catch (e) {}
  }

  // ۳. یادآور روزانه مطالعه
  if (settings.notifDaily !== false) {
    const hour = new Date().getHours();
    if (hour >= 8) {
      notifyOnce('daily_study', 'یادآور روزانه Spyra', 'هدف مطالعه امروزت رو با تایمر Spyra شروع کن! 🕷️');
    }
  }
}

function Section({ title, icon, children }: { title: string; icon: any; children: any }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] shadow-sm overflow-hidden"
    >
      <div className="flex items-center gap-2.5 p-4 border-b border-gray-100 dark:border-white/5 bg-gradient-to-l from-[#E23636]/8 to-transparent">
        <div className="p-2 rounded-xl bg-[#E23636]/10 text-[#E23636]">{icon}</div>
        <h2 className="font-black text-sm text-gray-900 dark:text-white">{title}</h2>
      </div>
      <div>{children}</div>
    </motion.div>
  );
}

function Row({ label, desc, children }: { label: string; desc?: string; children: any }) {
  return (
    <div className="flex items-center justify-between gap-3 p-4 border-b border-gray-100 dark:border-white/5 last:border-b-0">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-gray-900 dark:text-white">{label}</p>
        {desc && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{desc}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={'w-12 h-6 rounded-full transition-colors relative ' + (checked ? 'bg-[#E23636]' : 'bg-gray-300 dark:bg-white/15')}
      aria-pressed={checked}
    >
      <div className={'absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ' + (checked ? 'left-1' : 'left-7')} />
    </button>
  );
}

export default function SettingsPage({
  user,
  onLogout,
  darkMode,
  toggleTheme
}: {
  user?: any;
  onLogout?: () => void;
  darkMode?: boolean;
  toggleTheme?: () => void;
}) {
  const [settings, setSettings] = useState<any>(() => loadSettings());
  const [fontScale, setFontScale] = useState<number>(() => Number(loadSettings().fontScale || 1));
  const [dailyGoal, setDailyGoal] = useState<number>(() => Number(localStorage.getItem('sherpider_daily_goal')) || 4);
  const [pomoWork, setPomoWork] = useState<number>(() => Number(localStorage.getItem('spyra_pomodoro_work')) || 25);
  const [pomoBreak, setPomoBreak] = useState<number>(() => Number(localStorage.getItem('spyra_pomodoro_break')) || 5);

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // مودال قوانین و حریم خصوصی
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  useEffect(() => {
    document.documentElement.style.fontSize = (16 * fontScale) + 'px';
  }, [fontScale]);

  useEffect(() => {
    runSpyraReminders();
    const timer = setInterval(runSpyraReminders, 15 * 60 * 1000); // هر ۱۵ دقیقه
    return () => clearInterval(timer);
  }, []);

  const ensureNotificationPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      toast.error('مرورگر یا دستگاه شما از اعلان پشتیبانی نمی‌کند');
      return false;
    }
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') {
      toast.error('اجازه اعلان قبلاً رد شده؛ از تنظیمات مرورگر/گوشی فعالش کن');
      return false;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      toast.success('اعلان‌ها فعال شد');
      runSpyraReminders();
      return true;
    }
    toast.error('اجازه اعلان داده نشد');
    return false;
  };

  const updateSetting = async (key: string, value: any) => {
    if ((key === 'notifHomework' || key === 'notifExams' || key === 'notifDaily') && value === true) {
      const ok = await ensureNotificationPermission();
      if (!ok) {
        return;
      }
    }

    const next = { ...settings, [key]: value };
    setSettings(next);
    saveSettings(next);

    if (key === 'vibration' && value === true) {
      try { navigator.vibrate?.(80); } catch (e) {}
    }
    if (key === 'soundTimer' && value === true) {
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 660;
        gain.gain.value = 0.05;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } catch (e) {}
    }
  };

  const handleFontScale = (scale: number) => {
    setFontScale(scale);
    const next = { ...settings, fontScale: scale };
    setSettings(next);
    saveSettings(next);
    toast.success('اندازه فونت تغییر کرد');
  };
  const handleSaveGoal = () => {
    const val = Math.min(24, Math.max(0.5, Number(dailyGoal) || 4));
    setDailyGoal(val);
    localStorage.setItem('sherpider_daily_goal', String(val));
    try {
      window.dispatchEvent(new CustomEvent('spyra-data-updated'));
    } catch (e) {}
    toast.success('هدف مطالعه روزانه ذخیره شد');
  };

  const handleSavePomodoro = () => {
    const w = Math.min(120, Math.max(5, Number(pomoWork) || 25));
    const b = Math.min(60, Math.max(1, Number(pomoBreak) || 5));
    setPomoWork(w);
    setPomoBreak(b);
    localStorage.setItem('spyra_pomodoro_work', String(w));
    localStorage.setItem('spyra_pomodoro_break', String(b));
    toast.success('تنظیمات پومودورو ذخیره شد');
  };

  const handleChangePassword = () => {
    if (!currentPass || !newPass || !confirmPass) {
      return toast.error('همه فیلدها را پر کنید');
    }
    if (newPass.length < 6) return toast.error('رمز جدید باید حداقل ۶ کاراکتر باشد');
    if (newPass !== confirmPass) return toast.error('تکرار رمز جدید مطابقت ندارد');

    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const storedUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const currentEmail = user?.email || storedUser?.email;
      const uid = user?.id || storedUser?.id;
      const idx = users.findIndex((u: any) => u.email === currentEmail || u.id === uid);
      if (idx < 0) return toast.error('حساب کاربری پیدا نشد');
      if (users[idx].password && users[idx].password !== currentPass) {
        return toast.error('رمز فعلی اشتباه است');
      }
      users[idx].password = newPass;
      localStorage.setItem('users', JSON.stringify(users));
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      toast.success('رمز عبور با موفقیت تغییر کرد');
    } catch (e) {
      toast.error('خطا در تغییر رمز');
    }
  };

  const handleExportData = async () => {
  const data: any = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (
      key &&
      (key.startsWith('db_') ||
        key === 'currentUser' ||
        key === 'users' ||
        key === 'sherpider_user' ||
        key.startsWith('sherpider_') ||
        key === SETTINGS_KEY)
    ) {
      try {
        data[key] = JSON.parse(localStorage.getItem(key) || 'null');
      } catch (e) {
        data[key] = localStorage.getItem(key);
      }
    }
  }

  const jsonStr = JSON.stringify(data, null, 2);
  const fileName = 'spyra_backup_' + new Date().toISOString().slice(0, 10) + '.json';

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await Filesystem.writeFile({
        path: fileName,
        data: jsonStr,
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      });
      toast.success('فایل بکاپ ذخیره شد');
      try {
        await Share.share({
          title: 'بکاپ Spyra',
          text: 'فایل پشتیبان برنامه Spyra',
          files: [res.uri],
          dialogTitle: 'ذخیره یا اشتراک‌گذاری بکاپ'
        } as any);
      } catch (e) {}
      return;
    } catch (err1) {
      try {
        const cacheRes = await Filesystem.writeFile({
          path: fileName,
          data: jsonStr,
          directory: Directory.Cache,
          encoding: Encoding.UTF8
        });
        await Share.share({
          title: 'بکاپ Spyra',
          text: 'فایل پشتیبان برنامه Spyra',
          files: [cacheRes.uri],
          dialogTitle: 'ذخیره یا اشتراک‌گذاری بکاپ'
        } as any);
        return;
      } catch (err2) {
        console.error(err2);
      }
    }
  }

  try {
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast.success('فایل بکاپ دانلود شد');
  } catch (e) {
    try {
      navigator.clipboard.writeText(jsonStr);
      toast.success('محتوای بکاپ کپی شد؛ در یک فایل متنی ذخیره کن');
    } catch (err) {
      toast.error('دانلود بکاپ ممکن نشد');
    }
  }
};

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(String(ev.target?.result || '{}'));
        let count = 0;
        Object.keys(data).forEach((k) => {
          if (k.startsWith('db_') || k === 'currentUser' || k === 'users' || k === 'sherpider_user' || k.startsWith('sherpider_') || k === SETTINGS_KEY) {
            const val = data[k];
            localStorage.setItem(k, typeof val === 'string' ? val : JSON.stringify(val));
            count++;
          }
        });
        if (count === 0) {
          toast.error('هیچ داده معتبری در فایل پیدا نشد');
          return;
        }
        toast.success(count + ' مورد بازیابی شد. صفحه رفرش می‌شود...');
        setTimeout(() => window.location.reload(), 1500);
      } catch (err) {
        toast.error('فایل بکاپ نامعتبر است');
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };
  const handleClearCache = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k === 'spyra_dismissed_update_version' || k.startsWith('spyra_update_seen_') || k.startsWith('spyra_notif_seen_')) {
          localStorage.removeItem(k);
        }
      });
      toast.success('حافظه موقت پاک شد');
    } catch (e) {
      toast.error('خطا در پاکسازی');
    }
  };

  const handleResetData = () => {
    if (!window.confirm('مطمئنی؟ تمام اطلاعات محلی (گروه‌ها، تکالیف، آمار و...) پاک می‌شود!')) return;
    if (!window.confirm('این کار قابل بازگشت نیست. مطمئنی ادامه بدهم؟')) return;
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('db_') || k === 'currentUser' || k === 'users' || k === 'sherpider_user' || k.startsWith('sherpider_')) {
          localStorage.removeItem(k);
        }
      });
      toast.success('اطلاعات پاک شد. در حال خروج...');
      setTimeout(() => { onLogout?.(); }, 1500);
    } catch (e) {
      toast.error('خطا در پاکسازی');
    }
  };

  const copyText = (txt: string, msg: string) => {
    try { navigator.clipboard.writeText(txt); } catch (e) {}
    toast.success(msg);
  };

  return (
    <div dir="rtl" className="max-w-2xl mx-auto p-4 space-y-5 pb-28 animate-in fade-in duration-500">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center justify-center gap-2">
          <Palette className="text-[#E23636]" size={24} />
          تنظیمات Spyra
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          ظاهر، مطالعه، اعلان و همه چیز را شخصی‌سازی کن
        </p>
      </div>

      <Section title="ظاهر و نمایش" icon={<Palette size={18} />}>
        <Row label="حالت تاریک" desc="تم تیره برای چشم‌ها در شب">
          <Toggle checked={!!darkMode} onChange={() => toggleTheme?.()} />
        </Row>

        <div className="p-4">
          <p className="font-medium text-sm text-gray-900 dark:text-white mb-1">اندازه فونت</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">متن‌های برنامه چقدر بزرگ باشد</p>
          <div className="grid grid-cols-4 gap-2">
            {[
              { v: 0.875, l: 'کوچک' },
              { v: 1, l: 'معمولی' },
              { v: 1.125, l: 'بزرگ' },
              { v: 1.25, l: 'خیلی بزرگ' }
            ].map((opt) => (
              <button
                key={opt.v}
                onClick={() => handleFontScale(opt.v)}
                className={'py-2 rounded-xl text-xs font-bold border transition-all ' + (fontScale === opt.v
                  ? 'bg-[#E23636] text-white border-[#E23636] shadow-md shadow-[#E23636]/25'
                  : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-white/10')}
              >
                {opt.l}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="مطالعه و هدف‌گذاری" icon={<Target size={18} />}>
        <div className="p-4 border-b border-gray-100 dark:border-white/5">
          <p className="font-medium text-sm text-gray-900 dark:text-white mb-1">هدف مطالعه روزانه (ساعت)</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">دایره هدف داشبورد بر اساس این عدد محاسبه می‌شود</p>
          <div className="flex gap-2 items-center">
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              className="flex-1 bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-2.5 text-center font-bold text-gray-900 dark:text-white"
            />
            <button
            onClick={handleSaveGoal}
              className="bg-[#E23636] hover:bg-red-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-1.5 transition-colors"
            >
              <Check size={16} /> ذخیره
            </button>
          </div>
          <div className="flex gap-2 mt-3 flex-wrap">
            {[1, 2, 3, 4, 6, 8].map((h) => (
              <button
                key={h}
                onClick={() => setDailyGoal(h)}
                className={'text-xs px-3 py-1.5 rounded-xl font-bold transition-colors ' + (Number(dailyGoal) === h
                  ? 'bg-[#E23636] text-white'
                  : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/10')}
              >
                {h} ساعت
              </button>
            ))}
          </div>
        </div>

        <div className="p-4">
          <p className="font-medium text-sm text-gray-900 dark:text-white mb-1">تنظیمات پومودورو</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">مدت زمان تمرکز و استراحت در تایمر</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">تمرکز (دقیقه)</label>
              <input
                type="number"
                min="5"
                max="120"
                value={pomoWork}
                onChange={(e) => setPomoWork(Number(e.target.value))}
                className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-2.5 text-center font-bold text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">استراحت (دقیقه)</label>
              <input
                type="number"
                min="1"
                max="60"
                value={pomoBreak}
                onChange={(e) => setPomoBreak(Number(e.target.value))}
                className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-2.5 text-center font-bold text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <button
            onClick={handleSavePomodoro}
            className="mt-3 w-full bg-[#E23636] hover:bg-red-700 text-white py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-colors"
          >
            <Check size={16} /> ذخیره تنظیمات پومودورو
          </button>
        </div>
      </Section>

      <Section title="اعلان‌ها و صدا" icon={<Bell size={18} />}>
        <Row label="یادآوری تکالیف" desc="یک روز مانده به ددلاین اعلان بده">
          <Toggle checked={settings.notifHomework !== false} onChange={(v) => updateSetting('notifHomework', v)} />
        </Row>
        <Row label="یادآوری امتحانات" desc="دو روز مانده به امتحان اعلان بده">
          <Toggle checked={settings.notifExams !== false} onChange={(v) => updateSetting('notifExams', v)} />
        </Row>
        <Row label="یادآور روزانه مطالعه" desc="هر روز صبح یادآوری مطالعه">
          <Toggle checked={settings.notifDaily !== false} onChange={(v) => updateSetting('notifDaily', v)} />
        </Row>
        <Row label="صدای تایمر" desc="پخش صدای تست هنگام فعال‌سازی">
          <Toggle checked={settings.soundTimer !== false} onChange={(v) => updateSetting('soundTimer', v)} />
        </Row>
        <Row label="لرزش (ویبره)" desc="ویبره هنگام رویدادها">
          <Toggle checked={settings.vibration !== false} onChange={(v) => updateSetting('vibration', v)} />
        </Row>
      </Section>

      <Section title="مدیریت داده‌ها" icon={<Database size={18} />}>
        <button
          onClick={handleExportData}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-white/5 border-b border-gray-100 dark:border-white/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
              <Download size={18} />
            </div>
            <div className="text-right">
              <p className="font-medium text-sm text-gray-900 dark:text-white">خروجی گرفتن از اطلاعات (بکاپ)</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">ذخیره فایل JSON روی گوشی</p>
            </div>
          </div>
          <ChevronLeft size={18} className="text-gray-400" />
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-white/5 border-b border-gray-100 dark:border-white/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600">
              <Upload size={18} />
            </div>
            <div className="text-right">
              <p className="font-medium text-sm text-gray-900 dark:text-white">بازیابی از فایل بکاپ</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">بارگذاری فایل JSON قبلی</p>
            </div>
          </div>
          <ChevronLeft size={18} className="text-gray-400" />
        </button>
        <input
          type="file"
          accept="application/json,.json"
          ref={fileInputRef}
          onChange={handleImportBackup}
          className="hidden"
        />

        <button
          onClick={handleClearCache}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-white/5 border-b border-gray-100 dark:border-white/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <RefreshCw size={18} />
            </div>
            <div className="text-right">
              <p className="font-medium text-sm text-gray-900 dark:text-white">پاک‌کردن حافظه موقت</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">حذف کش اعلان‌ها و آپدیت</p>
            </div>
          </div>
          <ChevronLeft size={18} className="text-gray-400" />
        </button>

        <button
          onClick={handleResetData}
          className="w-full p-4 flex items-center justify-between hover:bg-red-50 dark:hover:bg-red-500/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-500/10 text-red-500">
              <Trash2 size={18} />
            </div>
            <div className="text-right">
              <p className="font-medium text-sm text-red-600">پاک‌کردن کل اطلاعات</p>
              <p className="text-xs text-red-500/70">همه گروه‌ها، تکالیف و آمار حذف می‌شود</p>
            </div>
          </div>
          <ChevronLeft size={18} className="text-red-400" />
        </button>
      </Section>

      <Section title="حساب کاربری" icon={<Lock size={18} />}>
        <div className="p-4 border-b border-gray-100 dark:border-white/5">
          <p className="font-medium text-sm mb-3 flex items-center gap-2 text-gray-900 dark:text-white">
            <KeyRound size={16} className="text-[#E23636]" />
            تغییر رمز عبور
          </p>
          <div className="space-y-2.5">
            <input
              type="password"
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
              placeholder="رمز فعلی"
              dir="ltr"
              className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-2.5 text-sm text-gray-900 dark:text-white text-left"
            />
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="رمز جدید (حداقل ۶ کاراکتر)"
              dir="ltr"
              className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-2.5 text-sm text-gray-900 dark:text-white text-left"
            />
            <input
              type="password"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="تکرار رمز جدید"
              dir="ltr"
              className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-2.5 text-sm text-gray-900 dark:text-white text-left"
            />
            <button
              onClick={handleChangePassword}
              className="w-full bg-[#E23636] hover:bg-red-700 text-white py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-colors"
            >
              <Check size={16} /> تغییر رمز
            </button>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-full p-4 flex items-center justify-between hover:bg-red-50 dark:hover:bg-red-500/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-500/10 text-red-500">
              <LogOut size={18} />
            </div>
            <p className="font-bold text-sm text-red-600">خروج از حساب کاربری</p>
          </div>
          <ChevronLeft size={18} className="text-red-400" />
        </button>
      </Section>

      <Section title="درباره Spyra و پشتیبانی" icon={<Info size={18} />}>
        <div className="p-4 border-b border-gray-100 dark:border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#E23636]/10 text-[#E23636]">
              <Sparkles size={18} />
            </div>
            <div>
              <p className="font-medium text-sm text-gray-900 dark:text-white">نسخه برنامه</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Spyra Engine</p>
            </div>
          </div>
          <span className="font-mono text-sm font-bold text-[#E23636]">1.0.0</span>
        </div>

        {/* پشتیبانی: شماره موبایل */}
        <div className="p-4 border-b border-gray-100 dark:border-white/5">
          <p className="font-medium text-sm text-gray-900 dark:text-white mb-2 flex items-center gap-2">
            <Phone size={16} className="text-[#E23636]" />
            پشتیبانی تلفنی / پیامکی
          </p>
          <div className="flex items-center justify-between gap-2 bg-gray-100 dark:bg-white/5 rounded-xl p-3">
            <span dir="ltr" className="font-mono font-bold text-sm text-gray-900 dark:text-white">{SUPPORT_PHONE}</span>
            <div className="flex gap-2">
              <button
                onClick={() => copyText(SUPPORT_PHONE, 'شماره پشتیبانی کپی شد')}
                className="p-2 rounded-lg bg-white dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:text-[#E23636] transition-colors"
                title="کپی شماره"
              >
                <Copy size={15} />
              </button>
              <a
                href={'tel:' + SUPPORT_PHONE}
                className="p-2 rounded-lg bg-[#E23636] text-white hover:bg-red-700 transition-colors"
                title="تماس"
              >
                <Phone size={15} />
              </a>
            </div>
          </div>
        </div>
        {/* پشتیبانی: آیدی تلگرام */}
        <div className="p-4 border-b border-gray-100 dark:border-white/5">
          <p className="font-medium text-sm text-gray-900 dark:text-white mb-2 flex items-center gap-2">
            <MessageCircle size={16} className="text-[#0047BB]" />
            آیدی تلگرام پشتیبانی
          </p>
          <div className="flex items-center justify-between gap-2 bg-gray-100 dark:bg-white/5 rounded-xl p-3">
            <span dir="ltr" className="font-mono font-bold text-sm text-gray-900 dark:text-white">{SUPPORT_TELEGRAM_ID}</span>
            <div className="flex gap-2">
              <button
                onClick={() => copyText(SUPPORT_TELEGRAM_ID, 'آیدی تلگرام کپی شد')}
                className="p-2 rounded-lg bg-white dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:text-[#0047BB] transition-colors"
                title="کپی آیدی"
              >
                <Copy size={15} />
              </button>
              <a
                href={'https://t.me/' + SUPPORT_TELEGRAM_ID.replace('@', '')}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-[#0047BB] text-white hover:bg-[#003a9c] transition-colors"
                title="گفتگو در تلگرام"
              >
                <Send size={15} />
              </a>
            </div>
          </div>
        </div>

        <button
          onClick={() => setLegalModal('terms')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-white/5 border-b border-gray-100 dark:border-white/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
              <FileText size={18} />
            </div>
            <p className="font-medium text-sm text-gray-900 dark:text-white">قوانین و شرایط استفاده</p>
          </div>
          <ChevronLeft size={18} className="text-gray-400" />
        </button>

        <button
          onClick={() => setLegalModal('privacy')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600">
              <ShieldCheck size={18} />
            </div>
            <p className="font-medium text-sm text-gray-900 dark:text-white">حریم خصوصی</p>
          </div>
          <ChevronLeft size={18} className="text-gray-400" />
        </button>
      </Section>

      <p className="text-center text-[11px] text-gray-400 pt-2 pb-4">
        ساخته شده با ❤️ برای دانش‌آموزان و دانشجویان ایرانی
      </p>

      {/* مودال قوانین و حریم خصوصی (داخل خود برنامه) */}
      {legalModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full max-w-lg max-h-[82vh] bg-white dark:bg-[#16161c] border border-gray-200 dark:border-white/10 rounded-[2rem] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-white/10">
              <h3 className="font-black text-base text-gray-900 dark:text-white flex items-center gap-2">
                {legalModal === 'terms' ? <FileText size={18} className="text-[#E23636]" /> : <ShieldCheck size={18} className="text-purple-500" />}
                {legalModal === 'terms' ? 'قوانین و شرایط استفاده از Spyra' : 'سیاست حریم خصوصی Spyra'}
              </h3>
              <button
                onClick={() => setLegalModal(null)}
                className="p-2 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-500 hover:text-[#E23636]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs md:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
              {legalModal === 'terms' ? (
                <>
                  <p>۱. استفاده از برنامه Spyra به معنای پذیرش قوانین مطالعه هوشمند، احترام به سایر اعضای گروه‌های مطالعه و عدم انتشار محتوای نامناسب در چت گروهی است.</p>
                  <p>۲. مسئولیت صحت فایل‌های جزوه، عکس‌ها و اطلاعات درسی آپلودشده در گروه‌ها بر عهده فرستنده آن‌هاست.</p>
                  <p>۳. کاربران موظف‌اند از انتشار اطلاعات شخصی دیگران بدون اجازه خودشان در بخش چت یا جزوه‌ها خودداری کنند.</p>
                  <p>۴. برنامه Spyra برای کمک به برنامه‌ریزی، تمرکز و مدیریت تحصیلی دانش‌آموزان و دانشجویان طراحی شده و استفاده از آن به عنوان مکمل مطالعه توصیه می‌شود.</p>
                  <p>۵. هرگونه استفاده مخرب از سیستم گروه‌ها، اخراج بی‌دلیل یا ارسال اسپم ممکن است منجر به محدودیت دسترسی کاربر شود.</p>
                </>
              ) : (
                <>
                  <p>۱. اطلاعات پروفایل (نام نمایشی، ایمیل، مقطع و پایه تحصیلی) و آمار مطالعه شما برای شخصی‌سازی داشبورد و نمایش در پروفایل استفاده می‌شود.</p>
                  <p>۲. بخش زیادی از اطلاعات (تکالیف، تایمرها، تنظیمات و آمار محلی) روی حافظه دستگاه خود شما (localStorage) ذخیره می‌شود و در اختیار شخص سومی قرار نمی‌گیرد.</p>
                  <p>۳. برای قابلیت‌های گروه مطالعه، چت زنده و اشتراک‌گذاری جزوه از سرویس ابری Supabase استفاده می‌شود تا اعضای گروه بتوانند پیام‌ها و فایل‌های اشتراکی را ببینند.</p>
                  <p>۴. Spyra اطلاعات شما را نمی‌فروشد و برای تبلیغات در اختیار دیگران قرار نمی‌دهد.</p>
                  <p>۵. در هر زمان می‌توانید از بخش تنظیمات، فایل پشتیبان (بکاپ) بگیرید یا اطلاعات محلی خود را پاک کنید.</p>
                  <p>۶. برای هرگونه سوال درباره حریم خصوصی می‌توانید از طریق شماره پشتیبانی یا آیدی تلگرام با ما در تماس باشید.</p>
                </>
              )}
            </div>

            <div className="p-4 border-t border-gray-100 dark:border-white/10">
              <button
                onClick={() => setLegalModal(null)}
                className="w-full bg-[#E23636] hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-sm transition-colors"
              >
                متوجه شدم و بستن
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}