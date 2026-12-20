import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { App } from '@capacitor/app';

const LOADING_STEPS = [
  'راه‌اندازی هسته مرکزی Spyra...',
  'اتصال به تارهای داده و دیتابیس...',
  'بارگذاری داشبورد و مأموریت‌ها...',
  'کالیبراسیون دستیار هوشمند مایلز...',
  'همه چیز آماده است! خوش آمدی 🕷️'
];

export default function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    let progressTimer: any;
    let hideTimer: any;

    const startSplash = () => {
      setVisible(true);
      setProgress(0);
      setStepIndex(0);

      progressTimer = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) return 100;
          const next = prev + Math.floor(Math.random() * 4) + 2;
          const clamped = Math.min(100, next);
          const step = Math.min(
            LOADING_STEPS.length - 1,
            Math.floor((clamped / 100) * LOADING_STEPS.length)
          );
          setStepIndex(step);
          return clamped;
        });
      }, 70);

      hideTimer = setTimeout(() => {
        setVisible(false);
      }, 3200);
    };

    startSplash();

    let listener: any;
    const setupAppListener = async () => {
      try {
        listener = await App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            startSplash();
          }
        });
      } catch (e) {}
    };
    setupAppListener();

    return () => {
      clearInterval(progressTimer);
      clearTimeout(hideTimer);
      if (listener && listener.remove) {
        listener.remove();
      }
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.08, filter: 'blur(10px)' }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[10000] flex flex-col items-center justify-center overflow-hidden bg-white select-none"
        >
          {/* پس‌زمینه سفید با هاله‌های ملایم قرمز و آبی */}
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fff6f6] to-[#f2f6ff]" />
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.18, 0.32, 0.18] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute w-[380px] h-[380px] rounded-full bg-[#E23636]/25 blur-[100px]"
          />
          <motion.div
            animate={{ scale: [1.1, 0.95, 1.1], opacity: [0.15, 0.3, 0.15] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-20 -left-20 w-[320px] h-[320px] rounded-full bg-[#0047BB]/25 blur-[100px]"
          />

          {/* تار عنکبوتی SVG ملایم */}
          <svg
            className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
            viewBox="0 0 500 500"
            fill="none"
          >
            {[75, 130, 185, 240].map((r, i) => (
              <motion.circle
                key={r}
                cx="250"
                cy="250"
                r={r}
                stroke="#E23636"
                strokeWidth={i === 0 ? 1.2 : 0.7}
                strokeDasharray="6 8"
                initial={{ pathLength: 0, rotate: 0 }}
                animate={{ pathLength: 1, rotate: i % 2 === 0 ? 360 : -360 }}
                transition={{
                  pathLength: { duration: 1.1, delay: i * 0.1 },
                  rotate: { duration: 18 + i * 4, repeat: Infinity, ease: 'linear' }
                }}
              />
            ))}

            {Array.from({ length: 12 }).map((_, idx) => {
                const angle = (idx * 30 * Math.PI) / 180;
              const x2 = 250 + 245 * Math.cos(angle);
              const y2 = 250 + 245 * Math.sin(angle);
              return (
                <motion.line
                  key={idx}
                  x1="250"
                  y1="250"
                  x2={x2}
                  y2={y2}
                  stroke="#0047BB"
                  strokeWidth="0.6"
                  strokeOpacity="0.35"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, delay: idx * 0.03 }}
                />
              );
            })}
          </svg>

          {/* موج‌های رادار قرمز */}
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              initial={{ scale: 0.4, opacity: 0.5 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{
                duration: 2.2,
                delay: i * 0.55,
                repeat: Infinity,
                ease: 'easeOut'
              }}
              className="absolute w-44 h-44 rounded-full border border-[#E23636]/40 pointer-events-none"
            />
          ))}

          {/* لوگو داخل مربع با گوشه‌های گرد (نه دایره و نه گوشه تیز) */}
          <div className="relative z-10 flex items-center justify-center">
            {/* حلقه انرژی چرخان */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              className="absolute w-48 h-48 md:w-56 md:h-56 rounded-full border-2 border-transparent border-t-[#E23636] border-r-[#0047BB] border-b-orange-400 shadow-[0_0_35px_rgba(226,54,54,0.35)]"
            />

            {/* هاله نورانی پشت لوگو */}
            <div className="absolute w-40 h-40 md:w-48 md:h-48 rounded-[2rem] bg-[#E23636]/20 blur-2xl animate-pulse" />

            {/* کادر مربعی با گوشه‌های گرد و برش تصویر */}
            <motion.div
              initial={{ scale: 0.4, opacity: 0, rotateY: -70 }}
              animate={{ scale: 1, opacity: 1, rotateY: 0 }}
              transition={{ type: 'spring', stiffness: 190, damping: 14, delay: 0.15 }}
              className="relative w-32 h-32 md:w-40 md:h-40 rounded-[2rem] overflow-hidden bg-white shadow-2xl shadow-[#E23636]/35 ring-4 ring-white/80 border border-gray-200/70 flex items-center justify-center"
            >
              <img
                src="./pwa-512x512.png"
                alt="Spyra"
                className="w-full h-full object-cover rounded-[2rem]"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              {/* براقیت شیشه‌ای روی لوگو */}
              <motion.div
                animate={{ x: ['-120%', '140%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute top-0 bottom-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg] pointer-events-none"
              />
            </motion.div>
          </div>

          {/* تایتل SPYRA با انیمیشن حرف به حرف */}
          <div className="relative z-10 mt-7 flex items-center gap-1.5" dir="ltr">
            {'SPYRA'.split('').map((letter, i) => (
              <motion.span
                key={i}
                initial={{ y: 24, opacity: 0, scale: 0.7 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{
                  delay: 0.35 + i * 0.07,
                  type: 'spring',
                  stiffness: 260,
                  damping: 15
                }}
                className="text-4xl md:text-5xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-[#E23636] via-red-500 to-[#0047BB] drop-shadow-sm"
              >
                {letter}
              </motion.span>
            ))}
          </div>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.5 }}
            className="relative z-10 mt-2 text-xs md:text-sm text-gray-600 font-bold tracking-wide"
          >
            شکارچی اهداف درسی • دستیار هوشمند مایلز
          </motion.p>

          {/* نوار پیشرفت و شمارنده درصد */}
          <div className="relative z-10 mt-8 w-64 md:w-72">
            <div className="flex justify-between items-center text-[11px] text-gray-600 font-bold mb-1.5 px-1">
              <span>{LOADING_STEPS[stepIndex]}</span>
              <span className="font-mono text-[#E23636]">{progress}%</span>
            </div>

            <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden border border-gray-300/50">
              <motion.div
                animate={{ width: progress + '%' }}
                transition={{ duration: 0.12, ease: 'linear' }}
                className="h-full rounded-full bg-gradient-to-l from-[#E23636] via-orange-400 to-[#0047BB] shadow-sm"
              />
            </div>
          </div>

          <div className="absolute bottom-6 text-[10px] text-gray-400 font-medium tracking-widest">
            SPYRA ENGINE • V1.0
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}