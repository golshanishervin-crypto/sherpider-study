import { useState, useRef } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';

import { motion, AnimatePresence } from 'framer-motion';

import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react';

import EducationSelector from './EducationSelector';

interface AuthScreenProps {
  onLogin: (user: any) => void;
}

export default function AuthScreen({ onLogin }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState<'form' | 'otp'>('form');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [grade, setGrade] = useState('متوسطه دوم');
  const [major, setMajor] = useState('علوم تجربی');
  const [year, setYear] = useState('دوازدهم');

  const [isEduOpen, setIsEduOpen] = useState(false);

  const [otp, setOtp] = useState(['', '', '', '']);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) return;
    if (!isLogin && !name.trim()) return;

    setOtp(['', '', '', '']);
    setStep('otp');

    setTimeout(() => {
      otpRefs.current[0]?.focus();
    }, 100);
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const value = rawValue.replace(/\D/g, '').slice(-1);

    const newOtp = [...otp];
    newOtp[index] = value;

    setOtp(newOtp);

    if (value && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }

    if (newOtp.every((digit) => digit !== '')) {
      const newUser = {
        id: Date.now().toString(),
        email,
        name: isLogin ? email.split('@')[0] : name,
        grade: isLogin ? 'متوسطه دوم' : grade,
        major: isLogin ? 'علوم تجربی' : major,
        year: isLogin ? 'دوازدهم' : year,
      };

      localStorage.setItem('currentUser', JSON.stringify(newUser));
      localStorage.setItem('sherpider_user', JSON.stringify(newUser));

      onLogin(newUser);
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: KeyboardEvent<HTMLInputElement>
  ) => {
    if (
      e.key === 'Backspace' &&
      otp[index] === '' &&
      index > 0
    ) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 relative overflow-hidden font-sans">

      {/* Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-900/20 via-[#050505] to-[#050505]" />

        <svg
          className="w-full h-full opacity-20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="crystal"
              width="100"
              height="100"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 50 L50 0 L100 50 L50 100 Z"
                stroke="#fff"
                strokeWidth="0.5"
                fill="none"
              />
              <path
                d="M50 0 L50 100"
                stroke="#fff"
                strokeWidth="0.5"
              />
              <path
                d="M0 50 L100 50"
                stroke="#fff"
                strokeWidth="0.5"
              />
            </pattern>
          </defs>

          <rect
            width="100%"
            height="100%"
            fill="url(#crystal)"
          />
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
        {step === 'form' ? (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: -20 }}
            >

              <div className="text-center mb-8">
                <h1 className="text-2xl font-black text-white mb-2">
                  {isLogin ? 'ورود به Spyra' : 'ساخت حساب جدید'}
                </h1>

                <p className="text-sm text-gray-400">
                  {isLogin
                    ? 'برای ادامه، اطلاعات خود را وارد کنید.'
                    : 'به دنیای عنکبوتی مطالعه خوش آمدید.'}
                </p>
              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-4"
              >

                {!isLogin && (
                  <div className="relative">
                    <User
                      className="absolute right-4 top-3.5 text-gray-500"
                      size={20}
                    />

                    <input
                      type="text"
                      placeholder="نام و نام خانوادگی"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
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
                      <span className="text-sm text-gray-300">
                        {grade} | {major} | {year}
                      </span>

                      <GraduationCap
                        size={20}
                        className="text-red-400"
                      />
                    </button>
                  </div>
                )}

                <div className="relative">
                  <Mail
                    className="absolute right-4 top-3.5 text-gray-500"
                    size={20}
                  />

                  <input
                    type="email"
                    placeholder="ایمیل شما"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 text-white placeholder-gray-500 rounded-xl py-3 pr-12 pl-4 focus:outline-none focus:border-red-500/50 transition-colors dir-ltr text-right"
                  />
                </div>

                <div className="relative">
                  <Lock
                    className="absolute right-4 top-3.5 text-gray-500"
                    size={20}
                  />

                  <input
                    type="password"
                    placeholder="رمز عبور"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 text-white placeholder-gray-500 rounded-xl py-3 pr-12 pl-4 focus:outline-none focus:border-red-500/50 transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-red-600 to-red-800 text-white font-bold py-3.5 rounded-xl mt-6 shadow-lg shadow-red-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  {isLogin ? 'ورود به حساب' : 'ثبت‌نام'}

                  <ArrowRight size={20} />
                </button>

              </form>
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-sm text-gray-400 hover:text-white transition-colors"
                >
                  {isLogin
                    ? 'حساب ندارید؟ همین الان ثبت‌نام کنید'
                    : 'قبلاً ثبت‌نام کرده‌اید؟ وارد شوید'}
                </button>
              </div>

            </motion.div>
          ) : (

            <motion.div
              key="otp"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >

              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/30">
                  <ShieldCheck
                    className="text-red-500"
                    size={32}
                  />
                </div>

                <h1 className="text-2xl font-black text-white mb-2">
                  کد را وارد کنید
                </h1>

                <p className="text-sm text-gray-400">
                  ما یک کد ۴ رقمی به ایمیل{' '}
                  <span className="text-white font-bold">
                    {email}
                  </span>{' '}
                  ارسال کردیم.
                </p>
              </div>

              <div
                className="flex justify-center gap-3 dir-ltr mb-8"
                dir="ltr"
              >
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(element) => {
                      otpRefs.current[idx] = element;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) =>
                      handleOtpChange(idx, e.target.value)
                    }
                    onKeyDown={(e) =>
                      handleOtpKeyDown(idx, e)
                    }
                    className={
                      'w-14 h-16 text-center text-2xl font-black bg-black/40 border rounded-2xl text-white outline-none transition-all ' +
                      (digit !== ''
                        ? 'border-red-500 shadow-[0_0_15px_rgba(226,54,54,0.3)]'
                        : 'border-white/10 focus:border-red-500/50')
                    }
                  />
                ))}
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setOtp(['', '', '', '']);
                    setStep('form');
                  }}
                  className="text-sm text-gray-400 hover:text-white transition-colors"
                >
                  بازگشت و اصلاح اطلاعات
                </button>
              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </motion.div>

      {/* Education Selector */}
      {isEduOpen && (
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
      )}

    </div>
  );
}