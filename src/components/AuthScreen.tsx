import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail, Lock, Eye, EyeOff, User, GraduationCap, BookOpen,
  ArrowLeft, Sparkles, ShieldCheck, KeyRound, RefreshCw, CheckCircle2, School
} from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { supabase } from '../lib/supabase';

type Mode = 'login' | 'signup' | 'forgot';

const FAKE_DOMAINS = [
  'test.com', 'example.com', 'asd.com', 'aaa.com', 'abc.com',
  'gamil.com', 'gmial.com', 'yahoo.con', 'hotmail.con', 'emial.com'
];

const DISPOSABLE_KEYWORDS = [
  'tempmail', '10minutemail', 'guerrillamail', 'throwaway',
  'yopmail', 'mailinator', 'sharklasers', 'dispostable', 'trashmail'
];

async function validateRealEmail(rawEmail: string): Promise<{ ok: boolean; message?: string }> {
  const email = rawEmail.trim().toLowerCase();
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!regex.test(email)) {
    return { ok: false, message: 'فرمت ایمیل نامعتبر است (مثال: name@gmail.com)' };
  }
  const parts = email.split('@');
  const local = parts[0];
  const domain = parts[1];
  if (local.length < 2) return { ok: false, message: 'نام کاربری ایمیل خیلی کوتاه است' };
  if (FAKE_DOMAINS.includes(domain)) return { ok: false, message: 'لطفاً یک ایمیل واقعی وارد کن' };
  if (DISPOSABLE_KEYWORDS.some((k) => domain.includes(k))) {
    return { ok: false, message: 'ایمیل‌های موقت پذیرفته نمی‌شوند' };
  }
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://dns.google/resolve?name=' + encodeURIComponent(domain) + '&type=MX', { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data.Status !== 0) return { ok: false, message: 'چنین دامنه ایمیلی وجود ندارد' };
    }
  } catch (e) {
    // اگر DNS در دسترس نبود با اعتبارسنجی فرمت ادامه می‌دهیم
  }
  return { ok: true };
}

const SCHOOL_GRADES = [
  'اول ابتدایی', 'دوم ابتدایی', 'سوم ابتدایی', 'چهارم ابتدایی',
  'پنجم ابتدایی', 'ششم ابتدایی', 'هفتم (متوسطه اول)', 'هشتم (متوسطه اول)',
  'نهم (متوسطه اول)', 'دهم (متوسطه دوم)', 'یازدهم (متوسطه دوم)',
  'دوازدهم (متوسطه دوم)', 'فارغ‌التحصیل / کنکور'
];

const UNI_GRADES = ['کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری'];

export default function AuthScreen({ onLogin }: { onLogin: (userData: any) => void }) {
  const [mode, setMode] = useState<Mode>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [schoolName, setSchoolName] = useState('');

  const [accountType, setAccountType] = useState<'school' | 'uni'>('school');
  const [grade, setGrade] = useState('هفتم (متوسطه اول)');
  const [uniGrade, setUniGrade] = useState('کارشناسی');
  const [major, setMajor] = useState('');

  const [forgotEmail, setForgotEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [recoveredUser, setRecoveredUser] = useState<any>(null);

  const syncUserStorage = (userObj: any) => {
    try {
      localStorage.setItem('currentUser', JSON.stringify(userObj));
      localStorage.setItem('sherpider_user', JSON.stringify(userObj));
    } catch (e) {
      console.error(e);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password.trim()) {
      toast.error('لطفاً ایمیل و رمز عبور را وارد کنید');
      return;
    }
    const emailCheck = await validateRealEmail(cleanEmail);
    if (!emailCheck.ok) {
      toast.error(emailCheck.message || 'ایمیل نامعتبر است');
      return;
    }
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) {
        toast.error(error.message || 'ایمیل یا رمز عبور اشتباه است');
        setIsLoading(false);
        return;
      }
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const storedUser = users.find((u: any) => u.email === cleanEmail || u.id === data.user?.id);
      const finalUser = { ...storedUser, ...data.user };
      syncUserStorage(finalUser);
      toast.success('خوش آمدی! ورود با موفقیت انجام شد');
      onLogin(finalUser);
    } catch (err: any) {
      toast.error('خطا در ورود: ' + (err?.message || 'مشکل ناشناخته'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim()) return toast.error('نام نمایشی خود را وارد کنید');
    if (!cleanEmail) return toast.error('ایمیل را وارد کنید');
    if (password.length < 6) return toast.error('رمز عبور باید حداقل ۶ کاراکتر باشد');
    if (password !== confirmPassword) return toast.error('تکرار رمز عبور مطابقت ندارد');

    toast.loading('در حال بررسی ایمیل...', { id: 'email-check' });
    const emailCheck = await validateRealEmail(cleanEmail);
    toast.dismiss('email-check');
    if (!emailCheck.ok) {
      toast.error(emailCheck.message || 'ایمیل نامعتبر است');
      return;
    }

    const existingUsers = JSON.parse(localStorage.getItem('users') || '[]');
    if (existingUsers.some((u: any) => String(u.email || '').toLowerCase() === cleanEmail)) {
      toast.error('این ایمیل قبلاً ثبت‌نام کرده است؛ وارد شوید');
      setMode('login');
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password });
      if (error) {
        toast.error(error.message || 'خطا در ثبت‌نام');
        setIsLoading(false);
        return;
      }

      const finalGrade = accountType === 'uni' ? ('دانشگاه - ' + uniGrade) : grade;
      const finalLevel = accountType === 'uni' ? 'دانشگاه' : 'مدرسه';

      const enrichedUser = {
        ...(data?.user || {}),
        id: data?.user?.id || Date.now().toString(),
        email: cleanEmail,
        password: password,
        name: name.trim(),
        username: name.trim(),
        grade: finalGrade,
        level: finalLevel,
        accountType: accountType,
        major: accountType === 'uni' ? major.trim() : '',
        school: accountType === 'school' ? schoolName.trim() : '',
        user_metadata: {
          ...(data?.user?.user_metadata || {}),
          name: name.trim(),
          username: name.trim(),
          grade: finalGrade,
          level: finalLevel
        }
      };

      const usersAfterSignUp = JSON.parse(localStorage.getItem('users') || '[]');
      const filtered = usersAfterSignUp.filter((u: any) => String(u.email || '').toLowerCase() !== cleanEmail);
      filtered.push(enrichedUser);
      localStorage.setItem('users', JSON.stringify(filtered));

      syncUserStorage(enrichedUser);
      toast.success('حساب شما با موفقیت ساخته شد!');
      onLogin(enrichedUser);
    } catch (err: any) {
      toast.error('خطا در ثبت‌نام: ' + (err?.message || 'مشکل ناشناخته'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSearch = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail) return toast.error('ایمیل خود را وارد کنید');
    const emailCheck = await validateRealEmail(cleanEmail);
    if (!emailCheck.ok) {
      toast.error(emailCheck.message || 'ایمیل نامعتبر است');
      return;
    }
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const found = users.find((u: any) => String(u.email || '').toLowerCase() === cleanEmail);
    if (!found) {
      toast.error('حسابی با این ایمیل پیدا نشد');
      return;
    }
    setRecoveredUser(found);
    setForgotStep(2);
    toast.success('حساب پیدا شد. رمز جدید را وارد کنید');
  };

  const handleForgotReset = (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error('رمز جدید باید حداقل ۶ کاراکتر باشد');
    if (newPassword !== confirmNewPassword) return toast.error('تکرار رمز جدید مطابقت ندارد');
    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const updated = users.map((u: any) =>
        u.id === recoveredUser.id || u.email === recoveredUser.email ? { ...u, password: newPassword } : u
      );
      localStorage.setItem('users', JSON.stringify(updated));
      toast.success('رمز عبور با موفقیت تغییر کرد! حالا وارد شوید');
      setEmail(forgotEmail);
      setPassword('');
      setForgotEmail('');
      setNewPassword('');
      setConfirmNewPassword('');
      setForgotStep(1);
      setRecoveredUser(null);
      setMode('login');
    } catch (err) {
      toast.error('خطا در ذخیره رمز جدید');
    }
  };
  return (
  <div dir="rtl" className="min-h-screen w-full relative flex items-center justify-center p-4 overflow-hidden">
    <Toaster position="top-center" richColors />

    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden bg-gradient-to-br from-[#f4dfd9] via-[#efe4ea] to-[#dfe7f5] dark:from-[#120c10] dark:via-[#141018] dark:to-[#0a0f1a]">
      <div className="absolute -top-24 -right-24 w-[26rem] h-[26rem] bg-[#E23636]/25 rounded-full blur-[110px]" />
      <div className="absolute top-1/4 -left-24 w-[24rem] h-[24rem] bg-[#0047BB]/20 rounded-full blur-[110px]" />
      <div className="absolute bottom-0 right-1/4 w-[22rem] h-[22rem] bg-orange-400/20 rounded-full blur-[100px]" />
    </div>

    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35 }}
      className="w-full max-w-md bg-white/80 dark:bg-[#16161c]/88 backdrop-blur-2xl border border-white/80 dark:border-white/10 rounded-[2.4rem] p-6 md:p-8 shadow-2xl shadow-[#E23636]/15 relative z-10"
    >
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E23636]/10 text-[#E23636] text-xs font-black mb-3 border border-[#E23636]/20">
          <Sparkles size={14} />
          Spyra • دستیار هوشمند تحصیلی
        </div>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center justify-center gap-2">
          <span>🕷️</span>
          <span>
            {mode === 'login' && 'ورود به Spyra'}
            {mode === 'signup' && 'ساخت حساب جدید'}
            {mode === 'forgot' && 'بازیابی رمز عبور'}
          </span>
        </h1>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'login' && (
          <motion.form
            key="login"
            noValidate
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            onSubmit={handleLoginSubmit}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">ایمیل</label>
              <div className="relative">
                <Mail size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  dir="ltr"
                  className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-3 pr-11 pl-4 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] text-left"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">رمز عبور</label>
              <div className="relative">
                <Lock size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-3 pr-11 pl-11 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#E23636]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setMode('forgot')} className="text-xs font-bold text-[#E23636] hover:underline">
                رمز عبور را فراموش کردی؟
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-l from-[#E23636] to-[#b91c1c] text-white font-black py-3.5 rounded-2xl shadow-lg shadow-[#E23636]/30 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60"
            >
              {isLoading ? <RefreshCw size={18} className="animate-spin" /> : <ArrowLeft size={18} />}
              <span>{isLoading ? 'در حال ورود...' : 'ورود به حساب'}</span>
            </button>

            <p className="text-center text-xs text-gray-500 dark:text-gray-400 pt-2">
              حساب نداری؟{' '}
              <button type="button" onClick={() => setMode('signup')} className="font-black text-[#0047BB] hover:underline">
                همین الان ثبت‌نام کن
              </button>
            </p>
          </motion.form>
        )}

        {mode === 'signup' && (
          <motion.form
            key="signup"
            noValidate
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            onSubmit={handleSignUpSubmit}
            className="space-y-3.5"
          >
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">نام نمایشی (نام کاربری)</label>
              <div className="relative">
                <User size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً: شروین"
                  className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-2.5 pr-11 pl-4 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">ایمیل واقعی</label>
              <div className="relative">
                <Mail size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  dir="ltr"
                  className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-2.5 pr-11 pl-4 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] text-left"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">مقطع تحصیلی</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAccountType('school')}
                  className={
                    'flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border text-xs font-black transition-all ' +
                    (accountType === 'school'
                      ? 'bg-[#E23636] text-white border-[#E23636] shadow-md shadow-[#E23636]/25'
                      : 'bg-white/70 dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-white/10')
                  }
                >
                <BookOpen size={16} />
                  دانش‌آموز
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('uni')}
                  className={
                    'flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border text-xs font-black transition-all ' +
                    (accountType === 'uni'
                      ? 'bg-[#0047BB] text-white border-[#0047BB] shadow-md shadow-[#0047BB]/25'
                      : 'bg-white/70 dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-white/10')
                  }
                >
                  <GraduationCap size={16} />
                  دانشجو
                </button>
              </div>
            </div>
            {accountType === 'school' ? (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">پایه تحصیلی (اول تا دوازدهم)</label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636]"
                    >
                      {SCHOOL_GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">نام مدرسه (اختیاری)</label>
                    <div className="relative">
                      <School size={17} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder="مثلاً: دبیرستان علامه حلی"
                        className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-2.5 pr-10 pl-4 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636]"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">مقطع دانشگاه</label>
                    <select
                      value={uniGrade}
                      onChange={(e) => setUniGrade(e.target.value)}
                      className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#0047BB]"
                    >
                      {UNI_GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">رشته تحصیلی</label>
                    <input
                      type="text"
                      value={major}
                      onChange={(e) => setMajor(e.target.value)}
                      placeholder="مهندسی کامپیوتر"
                      className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#0047BB]"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">رمز عبور</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="حداقل ۶ کاراکتر"
                    dir="ltr"
                    className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] text-left"
                    />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">تکرار رمز</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="تکرار رمز عبور"
                    dir="ltr"
                    className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] text-left"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-l from-[#E23636] to-[#b91c1c] text-white font-black py-3.5 rounded-2xl shadow-lg shadow-[#E23636]/30 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 mt-2"
              >
                {isLoading ? <RefreshCw size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                <span>{isLoading ? 'در حال ساخت حساب...' : 'ثبت‌نام و ورود'}</span>
              </button>

              <p className="text-center text-xs text-gray-500 dark:text-gray-400 pt-2">
                قبلاً حساب داشتی؟{' '}
                <button type="button" onClick={() => setMode('login')} className="font-black text-[#E23636] hover:underline">
                  وارد شو
                </button>
              </p>
            </motion.form>
          )}

          {mode === 'forgot' && (
            <motion.div
              key="forgot"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="space-y-4"
            >
              {forgotStep === 1 ? (
                <form noValidate onSubmit={handleForgotSearch} className="space-y-4">
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2">
                    <KeyRound size={18} className="shrink-0 mt-0.5" />
                    <span>ایمیل حسابت را وارد کن تا بتوانی رمز جدید تنظیم کنی.</span>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">ایمیل حساب</label>
                    <div className="relative">
                      <Mail size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="example@gmail.com"
                        dir="ltr"
                        className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-3 pr-11 pl-4 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] text-left"
                      />
                    </div>
                  </div>
                  <button type="submit" className="w-full bg-[#E23636] hover:bg-red-700 text-white font-black py-3 rounded-2xl shadow-lg shadow-[#E23636]/25 transition-all">
                    بررسی ایمیل
                  </button>
                </form>
              ) : (
                <form noValidate onSubmit={handleForgotReset} className="space-y-3.5">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <ShieldCheck size={18} />
                    <span>حساب پیدا شد. رمز عبور جدید خود را وارد کن.</span>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">رمز عبور جدید</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="حداقل ۶ کاراکتر"
                      dir="ltr"
                      className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-3 px-4 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] text-left"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">تکرار رمز جدید</label>
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="تکرار رمز جدید"
                      dir="ltr"
                      className="w-full bg-white/85 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl py-3 px-4 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] text-left"
                    />
                  </div>
                  <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3 rounded-2xl shadow-lg shadow-emerald-600/25 transition-all">
                    ذخیره رمز جدید
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => { setMode('login'); setForgotStep(1); setRecoveredUser(null); }}
                className="w-full text-center text-xs font-bold text-gray-500 hover:text-[#E23636] pt-1"
              >
                بازگشت به صفحه ورود
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}