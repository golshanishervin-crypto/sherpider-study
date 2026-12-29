import { motion } from 'framer-motion';
import { Flame, RefreshCw, ShieldAlert } from 'lucide-react';

export default function StreakBrokenModal({
  previousStreak,
  onClose
}: {
  previousStreak: number;
  onClose: () => void;
}) {
  return (
    <div dir="rtl" className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 25 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.85, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        className="relative w-full max-w-sm rounded-[2.2rem] p-6 text-center text-white overflow-hidden border border-white/20 shadow-2xl shadow-[#E23636]/30"
        style={{ background: 'linear-gradient(145deg, #2a0808 0%, #120608 60%, #06070c 100%)' }}
      >
        <div className="absolute -top-16 -right-16 w-44 h-44 bg-[#E23636]/30 blur-3xl rounded-full pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-44 h-44 bg-[#0047BB]/25 blur-3xl rounded-full pointer-events-none" />

        <div className="relative z-10">
          <motion.div
            animate={{ rotate: [0, -8, 8, -4, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: 1.2 }}
            className="w-20 h-20 mx-auto rounded-3xl bg-[#E23636]/20 border border-[#E23636]/40 flex items-center justify-center mb-4 shadow-lg shadow-[#E23636]/30"
          >
            <Flame size={42} className="text-orange-400" />
          </motion.div>

          <h2 className="text-xl font-black mb-2">استریک {previousStreak} روزه‌ات شکست! 💔</h2>
          <p className="text-xs text-red-100/90 leading-relaxed mb-5">
            یه روز استراحت کردی و آتش استریکت خاموش شد، ولی نگران نباش! قهرمان‌ها از امروز دوباره شروع می‌کنند. 🕷️
          </p>

          <div className="bg-black/30 border border-white/10 rounded-2xl p-3 mb-5 flex items-center justify-center gap-2 text-[11px] text-gray-300">
            <ShieldAlert size={16} className="text-yellow-400 shrink-0" />
            <span>در فروشگاه XP می‌تونی «سپر استریک» بخری تا دفعه بعد نشکنه!</span>
          </div>

          <button
            onClick={onClose}
            className="w-full bg-gradient-to-l from-[#E23636] to-[#b91c1c] hover:opacity-95 text-white font-black py-3 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#E23636]/30 transition-all active:scale-95"
          >
            <RefreshCw size={18} />
            از امروز دوباره شروع می‌کنم 🚀
          </button>
        </div>
      </motion.div>
    </div>
  );
}