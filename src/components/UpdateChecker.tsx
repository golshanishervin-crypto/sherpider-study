import { useEffect, useState, useCallback } from 'react';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Sparkles, X, ArrowLeft, CheckCircle2, Rocket, ShieldCheck, Clock } from 'lucide-react';

// ⚠️ برای APK نهایی باید همین آدرس jsDelivr (گیت‌هاب) باشه
// برای تست روی localhost می‌تونی موقتاً بذاری '/update-config.json'
const CONFIG_URL = 'https://cdn.jsdelivr.net/gh/golshanishervin-crypto/sherpider-study@main/update-config.json';
const FALLBACK_TELEGRAM = 'https://t.me/SPYRA_App';

function compareVersions(a: string, b: string): number {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (y > x) return 1;
    if (y < x) return -1;
  }
  return 0;
}

function getTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

export default function UpdateChecker() {
  const [info, setInfo] = useState<any>(null);
  const [currentVersion, setCurrentVersion] = useState<string>('1.0.0');
  const [showModal, setShowModal] = useState(false);

  const checkForUpdate = useCallback(async () => {
    try {
      let curVer = '1.0.0';
      try {
        const appInfo = await App.getInfo();
        if (appInfo && appInfo.version) curVer = appInfo.version;
      } catch (e) {}

      setCurrentVersion(curVer);

      const res = await fetch(CONFIG_URL + '?t=' + Date.now());
      if (!res.ok) return;
      const cfg = await res.json();
      if (!cfg || !cfg.version) return;

      // اگر نسخه فعلی مساوی یا جدیدتر از نسخه موجود باشه (یعنی آپدیت کرده) => هرگز نمایش نده
      if (compareVersions(curVer, String(cfg.version)) <= 0) {
        setShowModal(false);
        return;
      }

      // اگر امروز قبلاً دیده شده (چه بعداً زده چه رفته آپدیت کنه) => امروز دیگه نمایش نده
      const seenKey = 'spyra_update_seen_' + String(cfg.version);
      const seenDate = localStorage.getItem(seenKey);
      if (seenDate === getTodayStr()) {
        return;
      }

      setInfo(cfg);
      setShowModal(true);
    } catch (e) {
      // بی‌صدا رد می‌شه
    }
  }, []);

  useEffect(() => {
    // اولین چک بعد از ۲.۵ ثانیه از باز شدن برنامه
    const timer = setTimeout(checkForUpdate, 2500);

    // هر بار که برنامه از حالت پس‌زمینه/مینیمایز به فعال تبدیل شد دوباره چک کن
    // (برای اینکه اگر روز عوض شده باشه، در ورود مجدد همون روز جدید نمایش داده بشه)
    let listener: any;
    const setup = async () => {
      try {
        listener = await App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            setTimeout(checkForUpdate, 1200);
          }
        });
      } catch (e) {}
    };
    setup();

    // برای نسخه وب: با برگشت به تب مرورگر دوباره چک کن
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setTimeout(checkForUpdate, 800);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearTimeout(timer);
      if (listener && listener.remove) listener.remove();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [checkForUpdate]);

  const markSeenToday = (version: string) => {
    try {
      localStorage.setItem('spyra_update_seen_' + String(version), getTodayStr());
    } catch (e) {}
  };

  const handleUpdate = async () => {
    if (info && info.version) {
      // امروز دیگه نمایش نده، فردا اگر هنوز آپدیت نکرده بود دوباره بیاد
      markSeenToday(String(info.version));
    }

    const url =
      (info && info.websiteUrl && String(info.websiteUrl).trim()) ||
      (info && info.telegramUrl && String(info.telegramUrl).trim()) ||
      FALLBACK_TELEGRAM;
      try {
      await Browser.open({ url });
    } catch (e) {
      window.open(url, '_blank');
    }

    setShowModal(false);
  };

  const handleLater = () => {
    if (info && info.version) {
      markSeenToday(String(info.version));
    }
    setShowModal(false);
  };

  return (
    <AnimatePresence>
      {showModal && info && (
        <motion.div
          dir="rtl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 15 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
            className="relative w-full max-w-md bg-white/95 dark:bg-[#14141a]/95 backdrop-blur-2xl border border-white/80 dark:border-white/10 rounded-[2.2rem] p-6 shadow-2xl shadow-[#E23636]/20 overflow-hidden"
          >
            <div className="absolute -top-20 -right-20 w-48 h-48 bg-[#E23636]/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-[#0047BB]/20 rounded-full blur-3xl pointer-events-none" />

            <button
              onClick={handleLater}
              className="absolute top-4 left-4 p-2 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-500 hover:text-[#E23636] transition-colors"
              title="بستن"
            >
              <X size={18} />
            </button>

            <div className="flex flex-col items-center text-center relative z-10">
              <motion.div
                initial={{ scale: 0.5, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 14 }}
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E23636] to-[#8f1111] text-white flex items-center justify-center shadow-lg shadow-[#E23636]/35 mb-3"
              >
                <Rocket size={30} />
              </motion.div>

              <h2 className="text-xl font-black text-gray-900 dark:text-white">
                نسخه جدید Spyra آماده است!
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                به‌روزرسانی کن تا از قابلیت‌های جدید و بهبودها بهره‌ببری
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 mt-5 relative z-10">
              <div className="flex-1 max-w-[130px] text-center bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-3 px-2">
                <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold mb-0.5">نصب‌شده</p>
                <p className="text-sm font-black text-gray-600 dark:text-gray-300 font-mono">
                  {currentVersion}
                </p>
              </div>

              <div className="w-8 h-8 rounded-full bg-[#E23636]/10 text-[#E23636] flex items-center justify-center shrink-0">
                <ArrowLeft size={18} />
              </div>

              <div className="flex-1 max-w-[130px] text-center bg-gradient-to-br from-[#E23636] to-[#9e1414] text-white rounded-2xl py-3 px-2 shadow-lg shadow-[#E23636]/25">
                <p className="text-[10px] text-red-100 font-bold mb-0.5">جدید</p>
                <p className="text-sm font-black font-mono">
                  {info.version}
                </p>
              </div>
            </div>

            <div className="mt-5 bg-gray-50 dark:bg-white/5 border border-gray-200/70 dark:border-white/10 rounded-2xl p-4 relative z-10">
              <div className="flex items-center gap-1.5 text-xs font-black text-gray-700 dark:text-gray-200 mb-2.5">
                <Sparkles size={14} className="text-[#E23636]" />
                <span>قابلیت‌ها و بهبودهای این نسخه:</span>
              </div>
              <ul className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {(info.features || []).map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 space-y-2.5 relative z-10">
              <button
                onClick={handleUpdate}
                className="w-full bg-gradient-to-l from-[#E23636] to-[#b91c1c] hover:opacity-95 text-white font-black py-3.5 rounded-2xl shadow-lg shadow-[#E23636]/30 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <Download size={18} />
                <span>به‌روزرسانی همین حالا</span>
              </button>

              <button
                onClick={handleLater}
                className="w-full text-center text-xs font-bold text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 py-1 transition-colors flex items-center justify-center gap-1"
              >
                <Clock size={13} />
                بعداً
              </button>
            </div>

            <div className="mt-3 flex items-center justify-center gap-1 text-[10px] text-gray-400 relative z-10">
              <ShieldCheck size={12} />
              <span>نسخه جدید بدون حذف اطلاعات قبلی نصب می‌شود</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}