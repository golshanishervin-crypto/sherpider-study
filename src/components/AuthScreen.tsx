import { useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';

import { motion, AnimatePresence } from 'framer-motion';

import {
  Mail,
  Lock,
  User,
  ArrowLeft,
  GraduationCap,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';

import { supabase } from '../lib/supabase';
import EducationSelector from './EducationSelector';

interface AuthScreenProps {
  onLogin: (user: any) => void;
}

const DEFAULTS = { grade: 'متوسطه دوم', major: 'علوم تجربی', year: 'دوازدهم' };

const safeParse = (k: string): any => {
  try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; }
};

// پروفایل کاربر موقع ورود: اول اطلاعات فعلی همین ایمیل، بعد سرور، بعد ذخیره‌ی همین دستگاه، آخرش پیش‌فرض
const resolveProfile = (em: string, meta: any) => {
  const local = safeParse('sherpider_profile_' + em);
  const cur = safeParse('currentUser');
  const curSame = cur && String(cur.email || cur.phone || '').toLowerCase() === em ? cur : null;
  const pick = (k: 'name' | 'grade' | 'major' | 'year', def: string): string =>
    String(curSame?.[k] ?? meta?.[k] ?? local?.[k] ?? def);
  return {
    name: pick('name', em.split('@')[0]),
    grade: pick('grade', DEFAULTS.grade),
    major: pick('major', DEFAULTS.major),
    year: pick('year', DEFAULTS.year),
  };
};

const friendlyError = (m: string): string => {
  const s = m.toLowerCase();
  if (s.includes('invalid login') || s.includes('invalid credentials')) return 'ایمیل یا رمز عبور اشتباهه.';
  if (s.includes('already') && s.includes('regist')) return 'این ایمیل قبلاً ثبت شده؛ وارد شو.';
  if (s.includes('not confirmed')) return 'ایمیلت هنوز تأیید نشده؛ لینک تأیید رو توی ایمیلت بزن.';
  if (s.includes('rate') || s.includes('too many')) return 'تعداد تلاش‌ها زیاد بود؛ چند دقیقه بعد دوباره امتحان کن.';
  if (s.includes('fetch') || s.includes('network') || s.includes('failed')) return 'اتصال به سرور برقرار نشد؛ اینترنت یا VPN رو چک کن.';
  if (s.includes('password') && s.includes('least')) return 'رمز عبور خیلی کوتاهه (حداقل ۶ کاراکتر).';
  return m ? 'خطا: ' + m : 'مشکلی پیش اومد؛ دوباره امتحان کن.';
};

export default function AuthScreen({ onLogin }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [grade, setGrade] = useState(DEFAULTS.grade);
  const [major, setMajor] = useState(DEFAULTS.major);
  const [year, setYear] = useState(DEFAULTS.year);

  const [isEduOpen, setIsEduOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const eduLabel = [grade, major && major !== 'عمومی' ? major : '', year].filter(Boolean).join(' | ');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    const em = email.trim().toLowerCase();
    if (!isLogin && name.trim().length < 2) return setError('نام و نام خانوادگی رو وارد کن.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return setError('ایمیل معتبر نیست.');
    if (!password) return setError('رمز عبور رو وارد کن.');
    if (!isLogin && password.length < 6) return setError('رمز عبور باید حداقل ۶ کاراکتر باشه.');

    setLoading(true);
    try {
      const auth = (supabase as any).auth;
      const res = isLogin
        ? await auth.signInWithPassword({ email: em, password })
        : await auth.signUp({ email: em, password, options: { data: { name: name.trim(), grade, major, year } } });

      if (res?.error) throw res.error;
      const u = res?.data?.user;
      if (!u || !u.id) throw new Error('ورود انجام نشد؛ دوباره امتحان کن.');

      const profile = isLogin
        ? resolveProfile(em, u.user_metadata)
        : { name: name.trim(), grade, major, year };

      const user = {
        id: u.id,
        email: em,
        phone: em,
        name: profile.name || em.split('@')[0],
        grade: profile.grade,
        major: profile.major,
        year: profile.year,
      };

      localStorage.setItem('sherpider_profile_' + em, JSON.stringify(profile));
      localStorage.setItem('currentUser', JSON.stringify(user));
      localStorage.setItem('sherpider_user', JSON.stringify(user));

      onLogin(user);
    } catch (err: any) {
      setError(friendlyError(String(err?.message || err || '')));
    }
    setLoading(false);
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setError('');
  };

  return (
    <div className="min-h-[100dvh] bg-[#050505] flex items-center justify-center p-4 relative overflow-hidden font-sans">

      {/* Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-900/20 via-[#050505] to-[#050505]" />

        <svg className="w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="crystal" width="100" height="100" patternUnits="userSpaceOnUse">
              <path d="M0 50 L50 0 L100 50 L50 100 Z" stroke="#fff" strokeWidth="0.5" fill="none" />
              <path d="M50 0 L50 100" stroke="#fff" strokeWidth="0.5" />
              <path d="M0 50 L100 50" stroke="#fff" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#crystal)" />
        </svg>
      </div>

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative z-10"
      >
        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-8" />

        <AnimatePresence mode="wait">
          <motion.div
            key={isLogin ? 'login' : 'register'}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <div className="text-center mb-8">
              <h1 className="text-2xl font-black text-white mb-2">
                {isLogin ? 'ورود به S p y r a' : 'ساخت حساب جدید'}
              </h1>

              <p className="text-sm text-gray-400">
                {isLogin
                  ? 'برای ادامه، اطلاعات خود را وارد کنید.'
                  : 'به دنیای عنکبوتی مطالعه خوش آمدید.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>

              {!isLogin && (
                <div className="relative">
                  <User className="absolute right-4 top-3.5 text-gray-500" size={20} />

                  <input
                    type="text"
                    placeholder="نام و نام خانوادگی"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => { setName(e.target.value); setError(''); }}
                    className="w-full bg-black/40 border border-white/10 text-white placeholder-gray-500 rounded-xl py-3 pr-12 pl-4 focus:outline-none focus:border-red-500/50 transition-colors"
                  />
                </div>
              )}

              {!isLogin && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsEduOpen(true)}
                    className="w-full bg-black/40 border border-white/10 text-white rounded-xl py-3 px-4 flex items-center justify-between hover:border-red-500/50 transition-colors"
                  >
                    <span className="text-sm text-gray-300">{eduLabel}</span>

                    <GraduationCap size={20} className="text-red-400" />
                  </button>
                </div>
              )}

              <div className="relative">
                <Mail className="absolute right-4 top-3.5 text-gray-500" size={20} />

                <input
                  type="email"
                  dir="ltr"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="ایمیل شما"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  className="w-full bg-black/40 border border-white/10 text-white placeholder-gray-500 rounded-xl py-3 pr-12 pl-4 focus:outline-none focus:border-red-500/50 transition-colors text-right"
                />
              </div>

              <div className="relative">
                <Lock className="absolute right-4 top-3.5 text-gray-500" size={20} />

                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder="رمز عبور"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  className="w-full bg-black/40 border border-white/10 text-white placeholder-gray-500 rounded-xl py-3 pr-12 pl-12 focus:outline-none focus:border-red-500/50 transition-colors"
                />

                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  aria-label={showPass ? 'پنهان کردن رمز' : 'نمایش رمز'}
                  className="absolute left-4 top-3.5 text-gray-500 hover:text-white transition-colors"
                >
                  {showPass ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {error && (
                <div role="alert" className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-3 text-center">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-red-600 to-red-800 text-white font-bold py-3.5 rounded-xl mt-6 shadow-lg shadow-red-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:hover:scale-100"
              >
                {loading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    {isLogin ? 'در حال ورود...' : 'در حال ساخت حساب...'}
                  </>
                ) : (
                  <>
                    {isLogin ? 'ورود به حساب' : 'ثبت‌نام'}
                    <ArrowLeft size={20} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={switchMode}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                {isLogin
                  ? 'حساب ندارید؟ همین الان ثبت‌نام کنید'
                  : 'قبلاً ثبت‌نام کرده‌اید؟ وارد شوید'}
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Education Selector: روی کل صفحه و اسکرول‌پذیر، تا صفحه به دو قسمت تقسیم نشه */}
      {isEduOpen && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm overflow-y-auto overscroll-contain">
          <div className="min-h-full flex items-center justify-center p-3 pt-[max(env(safe-area-inset-top),12px)] pb-[max(env(safe-area-inset-bottom),12px)]">
            <div className="w-full max-w-md">
              <EducationSelector
                initialGrade={grade}
                initialMajor={major}
                initialYear={year}
                onSave={(g: string, m: string, y: string) => {
                  setGrade(g);
                  setMajor(m);
                  setYear(y);
                  setIsEduOpen(false);
                }}
                onCancel={() => setIsEduOpen(false)}
              />
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
