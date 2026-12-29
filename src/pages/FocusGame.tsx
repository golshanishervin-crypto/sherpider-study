import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Play, Pause, RotateCcw, Heart, Trophy, Sparkles, Zap, Home
} from 'lucide-react';
import { toast } from 'sonner';

interface GameItem {
  id: number;
  x: number;
  y: number;
  type: 'good' | 'bad';
  emoji: string;
  speed: number;
}

interface FloatingScore {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

const GOOD_ITEMS = ['📚', '✏️', '🧠', '⭐', '🎯', '💎', '📖', '🏆'];
const BAD_ITEMS = ['📱', '🎮', '💤', '🍔', '📺', '🎧', '🕹️', '🍿'];
const BEST_KEY = 'spyra_focus_best_score';

function playTone(freq: number, duration: number, type: 'sine' | 'triangle' = 'sine') {
  try {
    const raw = localStorage.getItem('spyra_settings');
    const settings = raw ? JSON.parse(raw) : {};
    if (settings.soundTimer === false) return;
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
}

function vibrate(ms: number) {
  try {
    const raw = localStorage.getItem('spyra_settings');
    const settings = raw ? JSON.parse(raw) : {};
    if (settings.vibration === false) return;
    navigator.vibrate?.(ms);
  } catch (e) {}
}

export default function FocusGame({
  onBack,
  onGameEnd
}: {
  onBack: () => void;
  onGameEnd: (score: number) => void;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [health, setHealth] = useState(3);
  const [playerX, setPlayerX] = useState(50);
  const [items, setItems] = useState<GameItem[]>([]);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [bestScore, setBestScore] = useState<number>(() => {
    try { return Number(localStorage.getItem(BEST_KEY) || 0); } catch (e) { return 0; }
  });

  const playerXRef = useRef(50);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const healthRef = useRef(3);
  const gameLoopRef = useRef<any>(null);
  const spawnerRef = useRef<any>(null);
  const holdDirRef = useRef<'left' | 'right' | null>(null);
  const holdTimerRef = useRef<any>(null);

  useEffect(() => { playerXRef.current = playerX; }, [playerX]);
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { comboRef.current = combo; }, [combo]);
  useEffect(() => { healthRef.current = health; }, [health]);
  const addFloating = (x: number, y: number, text: string, color: string) => {
  const id = Date.now() + Math.random();
  setFloatingScores((prev) => [...prev, { id, x, y, text, color }]);
  setTimeout(() => {
    setFloatingScores((prev) => prev.filter((f) => f.id !== id));
  }, 850);
};

const movePlayer = (dx: number) => {
  setPlayerX((prev) => {
    const next = Math.max(10, Math.min(90, prev + dx));
    playerXRef.current = next;
    return next;
  });
};

const startGame = () => {
  setScore(0); scoreRef.current = 0;
  setCombo(0); comboRef.current = 0;
  setBestCombo(0);
  setHealth(3); healthRef.current = 3;
  setPlayerX(50); playerXRef.current = 50;
  setItems([]);
  setFloatingScores([]);
  setHurtFlash(false);
  setIsGameOver(false);
  setIsPaused(false);
  setIsPlaying(true);
  playTone(520, 0.1);
};

const endGame = () => {
  setIsPlaying(false);
  setIsGameOver(true);
  const finalScore = scoreRef.current;
  if (finalScore > bestScore) {
    setBestScore(finalScore);
    try { localStorage.setItem(BEST_KEY, String(finalScore)); } catch (e) {}
  }
  playTone(180, 0.35, 'triangle');
};

useEffect(() => {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'd') movePlayer(7);
    else if (e.key === 'ArrowLeft' || e.key === 'a') movePlayer(-7);
    else if (e.key === ' ' || e.key === 'p') {
      if (isPlaying && !isGameOver) {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    }
  };
  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}, [isPlaying, isGameOver]);

useEffect(() => {
  if (!isPlaying || isPaused || isGameOver) return;

  gameLoopRef.current = setInterval(() => {
    setItems((prevItems) => {
      const nextItems: GameItem[] = [];
      for (const item of prevItems) {
        const newY = item.y + item.speed;

        if (newY >= 78 && newY <= 93 && Math.abs(item.x - playerXRef.current) <= 13) {
          if (item.type === 'good') {
            const bonus = comboRef.current >= 3 ? 5 : 0;
            const gained = 10 + bonus;
            setScore((s) => s + gained);
            setCombo((c) => {
              const nc = c + 1;
              setBestCombo((bc) => Math.max(bc, nc));
              return nc;
            });
            addFloating(item.x, newY, '+' + gained, '#34d399');
            playTone(660 + Math.min(comboRef.current, 5) * 40, 0.08);
            vibrate(15);
          } else {
            const nextHealth = healthRef.current - 1;
            setHealth(nextHealth);
            setCombo(0);
            addFloating(item.x, newY, '-1', '#f87171');
            setHurtFlash(true);
            setTimeout(() => setHurtFlash(false), 260);
            playTone(160, 0.18, 'triangle');
            vibrate(80);
            if (nextHealth <= 0) {
              endGame();
              return [];
            }
          }
          continue;
        }

        if (newY < 112) {
          nextItems.push({ ...item, y: newY });
        }
      }
      return nextItems;
    });
  }, 30);

  return () => {
    if (gameLoopRef.current) clearInterval(gameLoopRef.current);
  };
}, [isPlaying, isPaused, isGameOver]);

useEffect(() => {
  if (!isPlaying || isPaused || isGameOver) return;

  const spawnInterval = Math.max(430, 760 - Math.floor(scoreRef.current / 5));
  spawnerRef.current = setInterval(() => {
    const isGood = Math.random() > 0.34;
    const pool = isGood ? GOOD_ITEMS : BAD_ITEMS;
    const newItem: GameItem = {
      id: Date.now() + Math.random(),
      x: Math.floor(Math.random() * 80) + 10,
      y: -8,
      type: isGood ? 'good' : 'bad',
      emoji: pool[Math.floor(Math.random() * pool.length)],
      speed: 1.1 + Math.random() * 0.5 + Math.min(1.8, scoreRef.current / 180)
    };
    setItems((prev) => [...prev, newItem]);
  }, spawnInterval);

  return () => {
    if (spawnerRef.current) clearInterval(spawnerRef.current);
  };
}, [isPlaying, isPaused, isGameOver, score]);
const startHoldMove = (dir: 'left' | 'right') => {
  holdDirRef.current = dir;
  movePlayer(dir === 'left' ? -6 : 6);
  if (holdTimerRef.current) clearInterval(holdTimerRef.current);
  holdTimerRef.current = setInterval(() => {
    if (holdDirRef.current === 'left') movePlayer(-4);
    else if (holdDirRef.current === 'right') movePlayer(4);
  }, 55);
};

const stopHoldMove = () => {
  holdDirRef.current = null;
  if (holdTimerRef.current) {
    clearInterval(holdTimerRef.current);
    holdTimerRef.current = null;
  }
};

const handleSaveAndExit = () => {
  onGameEnd(score);
  toast.success('امتیاز ثبت شد و به حساب شما اضافه شد!');
  onBack();
};

const getRating = () => {
  if (score >= 300) return { title: 'افسانه تمرکز! 👑', color: 'text-yellow-400' };
  if (score >= 180) return { title: 'شکارچی حواس‌پرتی! 🕷️', color: 'text-[#E23636]' };
  if (score >= 90) return { title: 'ذهن فولادی! ⚡', color: 'text-emerald-400' };
  if (score >= 30) return { title: 'تمرکز خوب! 🌱', color: 'text-blue-400' };
  return { title: 'شروع خوبی بود! 💪', color: 'text-gray-300' };
};

const rating = getRating();
return (
  <div dir="rtl" className="max-w-2xl mx-auto p-3 space-y-4 pb-28 animate-in fade-in duration-300 relative z-10">
    <div className="flex items-center justify-between bg-white/75 dark:bg-[#16161c]/85 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-2xl p-3 shadow-sm">
      <button
        onClick={onBack}
        className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-200 hover:text-[#E23636] transition-colors"
      >
        <ArrowLeft size={20} />
      </button>
      <div className="text-center">
        <h1 className="text-base font-black text-gray-900 dark:text-white">فرار از حواس‌پرتی 🕷️</h1>
        <p className="text-[11px] text-gray-500 dark:text-gray-400">وسوسه‌ها را رد کن و دانش جمع کن</p>
      </div>
      <div className="flex items-center gap-2">
        {isPlaying && !isGameOver && (
          <button
            onClick={() => setIsPaused((p) => !p)}
            className="p-2.5 rounded-xl bg-[#E23636]/10 text-[#E23636] hover:bg-[#E23636] hover:text-white transition-colors"
          >
            {isPaused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        )}
        <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-500 font-black text-xs flex items-center gap-1">
          <Trophy size={14} />
          {bestScore}
        </div>
      </div>
    </div>

    <div
      className={
        'relative overflow-hidden rounded-[2rem] border-2 shadow-2xl h-[470px] flex flex-col ' +
        (hurtFlash
          ? 'border-red-500/80 shadow-red-500/30'
          : 'border-[#E23636]/25 shadow-[#E23636]/15')
      }
      style={{
        background: 'radial-gradient(circle at 50% 0%, #2a0808 0%, #0d0d14 55%, #05070d 100%)'
      }}
    >
      <div className="absolute -top-20 -right-20 w-64 h-64 bg-[#E23636]/25 blur-3xl rounded-full pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-[#0047BB]/25 blur-3xl rounded-full pointer-events-none" />
      <svg className="absolute top-0 right-0 w-40 h-40 opacity-20 pointer-events-none" viewBox="0 0 200 200" fill="none">
        <path d="M200 0 L200 200 M200 0 L0 200" stroke="#E23636" strokeWidth="1" />
        <path d="M160 0 Q160 40 120 40 Q120 80 80 80 Q80 120 40 120 Q40 160 0 160" stroke="#E23636" strokeWidth="1" />
        <path d="M200 40 Q160 40 160 80 Q120 80 120 120 Q80 120 80 160" stroke="#ffffff" strokeWidth="0.6" />
      </svg>
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      <div className="relative z-20 flex items-center justify-between p-4">
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl text-white font-black text-sm">
          <Sparkles size={15} className="text-yellow-400" />
          <span>{score}</span>
        </div>

        <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl">
          {[1, 2, 3].map((i) => (
            <Heart
              key={i}
              size={18}
              className={i <= health ? 'fill-[#E23636] text-[#E23636]' : 'text-white/25'}
            />
          ))}
        </div>

        {combo >= 2 && (
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-1 bg-gradient-to-l from-amber-500 to-orange-600 text-white px-2.5 py-1 rounded-xl text-xs font-black shadow-lg"
          >
            <Zap size={13} />
            x{combo}
          </motion.div>
        )}
      </div>
      <div className="relative flex-1 overflow-hidden">
        {items.map((item) => (
          <div
            key={item.id}
            className="absolute w-11 h-11 rounded-full flex items-center justify-center text-xl backdrop-blur-md border shadow-lg"
            style={{
              left: item.x + '%',
              top: item.y + '%',
              transform: 'translate(-50%, -50%)',
              background: item.type === 'good' ? 'rgba(16,185,129,0.22)' : 'rgba(226,54,54,0.22)',
              borderColor: item.type === 'good' ? 'rgba(52,211,153,0.65)' : 'rgba(248,113,113,0.65)',
              boxShadow: item.type === 'good'
                ? '0 0 18px rgba(16,185,129,0.45)'
                : '0 0 18px rgba(226,54,54,0.5)'
            }}
          >
            {item.emoji}
          </div>
        ))}

        {floatingScores.map((fs) => (
          <motion.div
            key={fs.id}
            initial={{ opacity: 1, y: 0, scale: 0.7 }}
            animate={{ opacity: 0, y: -38, scale: 1.15 }}
            className="absolute z-30 font-black text-sm pointer-events-none"
            style={{
              left: fs.x + '%',
              top: fs.y + '%',
              color: fs.color,
              transform: 'translate(-50%, -50%)'
            }}
          >
            {fs.text}
          </motion.div>
        ))}

        <div
          className="absolute bottom-5 w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all duration-75 z-20 border-2 border-white/40"
          style={{
            left: playerX + '%',
            transform: 'translateX(-50%)',
            background: 'linear-gradient(135deg, #E23636 0%, #8f1111 100%)',
            boxShadow: '0 0 26px rgba(226,54,54,0.75)'
          }}
        >
          <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 2, repeat: Infinity }}>
            🕷️
          </motion.span>
        </div>
      </div>
      {isPlaying && !isPaused && !isGameOver && (
          <div className="relative z-20 flex items-center justify-between px-4 pb-4 gap-3">
            <button
              onMouseDown={() => startHoldMove('right')}
              onMouseUp={stopHoldMove}
              onMouseLeave={stopHoldMove}
              onTouchStart={(e) => { e.preventDefault(); startHoldMove('right'); }}
              onTouchEnd={stopHoldMove}
              className="flex-1 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white font-black text-lg active:scale-95 transition-transform"
            >
              راست ←
            </button>
            <button
              onMouseDown={() => startHoldMove('left')}
              onMouseUp={stopHoldMove}
              onMouseLeave={stopHoldMove}
              onTouchStart={(e) => { e.preventDefault(); startHoldMove('left'); }}
              onTouchEnd={stopHoldMove}
              className="flex-1 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white font-black text-lg active:scale-95 transition-transform"
            >
              → چپ
            </button>
          </div>
        )}

        {isPaused && isPlaying && !isGameOver && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md z-40 flex flex-col items-center justify-center p-6 text-center">
            <Pause size={46} className="text-[#E23636] mb-3" />
            <h3 className="text-2xl font-black text-white mb-2">بازی متوقف شد</h3>
            <p className="text-xs text-gray-300 mb-5">هر وقت آماده بودی ادامه بده</p>
            <button
              onClick={() => setIsPaused(false)}
              className="bg-[#E23636] hover:bg-red-700 text-white font-black px-8 py-3 rounded-2xl shadow-lg flex items-center gap-2"
            >
              <Play size={20} />
              ادامه بازی
            </button>
          </div>
        )}

        {!isPlaying && !isGameOver && (
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm z-40 flex flex-col items-center justify-center p-6 text-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-xs bg-white/10 backdrop-blur-xl border border-white/20 rounded-[2rem] p-5 shadow-2xl"
            >
              <div className="text-4xl mb-2">🕷️</div>
              <h3 className="text-xl font-black text-white mb-2">آماده‌ای؟</h3>
              <p className="text-xs text-gray-200 leading-relaxed mb-4">
                با حرکت دادن شکارچی، کتاب‌ها و ستاره‌ها را بگیر (+۱۰) و از وسوسه‌ها مثل گوشی و بازی دوری کن (-۱ قلب). با ۳ ضربه تمام می‌شود!
              </p>
              <button
                onClick={startGame}
                className="w-full bg-gradient-to-l from-[#E23636] to-[#b91c1c] text-white font-black px-6 py-3 rounded-2xl shadow-lg flex items-center justify-center gap-2"
              >
                <Play size={20} />
                شروع بازی
              </button>
            </motion.div>
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-40 flex flex-col items-center justify-center p-6 text-center">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-xs w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-[2rem] p-5 shadow-2xl text-white"
            >
              <div className="text-4xl mb-2">🏁</div>
              <h3 className="text-xl font-black mb-1">بازی تمام شد</h3>
              <p className={('text-sm font-black mb-3 ' + rating.color)}>{rating.title}</p>

              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <div className="bg-black/35 rounded-2xl p-3">
                  <p className="text-[10px] text-gray-400">امتیاز</p>
                  <p className="text-xl font-black text-yellow-400">{score}</p>
                </div>
                <div className="bg-black/35 rounded-2xl p-3">
                  <p className="text-[10px] text-gray-400">بهترین کمبو</p>
                  <p className="text-xl font-black text-[#E23636]">x{bestCombo}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={startGame}
                  className="flex-1 bg-white text-gray-900 font-black py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                >
                  <RotateCcw size={16} />
                  دوباره
                </button>
                <button
                  onClick={handleSaveAndExit}
                  className="flex-1 bg-[#E23636] text-white font-black py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                >
                  <Home size={16} />
                  ذخیره و خروج
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>

      <p className="text-center text-[11px] text-gray-500 dark:text-gray-400">
        روی موبایل از دکمه‌های چپ و راست و روی کامپیوتر از کلیدهای جهت‌دار یا A/D استفاده کن.
      </p>
    </div>
  );
}