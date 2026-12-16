import { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Sparkles, X, Send } from 'lucide-react';

const CONFIG_URL = 'https://cdn.jsdelivr.net/gh/golshanishervin-crypto/sherpider-study@main/update-config.json';
const FALLBACK_TELEGRAM = 'https://t.me/SPYRA_App';

export default function UpdateChecker() {
  const [info, setInfo] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showTelegramFab, setShowTelegramFab] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(CONFIG_URL + '?t=' + Date.now());
        if (!res.ok) throw new Error('config fetch failed');
        const cfg = await res.json();

        const appInfo = await App.getInfo();
        const currentVersion = appInfo.version || '1.0.0';

        if (cfg?.version && cfg.version !== currentVersion) {
          const cur = currentVersion.split('.').map(Number);
          const nw = String(cfg.version).split('.').map(Number);
          let newer = false;
          for (let i = 0; i < Math.max(cur.length, nw.length); i++) {
            const c = cur[i] || 0;
            const n = nw[i] || 0;
            if (n > c) { newer = true; break; }
            if (n < c) break;
          }
          if (newer) {
            setInfo(cfg);
            setShowModal(true);
          }
        }
      } catch (e) {
        setShowTelegramFab(true);
      }
    };
    const t = setTimeout(check, 2500);
    return () => clearTimeout(t);
  }, []);

  const openDownload = async () => {
    const url = info?.websiteUrl || info?.telegramUrl || FALLBACK_TELEGRAM;
    await Browser.open({ url });
  };

  return (
    <>
      {showTelegramFab && (
        <button
          onClick={() => Browser.open({ url: FALLBACK_TELEGRAM })}
          className="fixed bottom-28 right-4 z-[9000] w-12 h-12 rounded-full bg-[#229ED9] text-white flex items-center justify-center shadow-lg"
          title="کانال تلگرام Spyra"
        >
          <Send size={20} />
        </button>
      )}

      <AnimatePresence>
        {showModal && info && (
          <div dir="rtl" className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-[#16161c] border border-gray-200 dark:border-white/10 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-gray-900 dark:text-white"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 font-black text-base text-[#E23636]">
                  <Sparkles size={18} />
                  نسخه جدید {info.version} موجود است!
                </div>
                <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg bg-gray-100 dark:bg-white/10 text-gray-500">
                  <X size={16} />
                </button>
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">قابلیت‌های جدید:</p>

              <ul className="space-y-1.5 mb-5 max-h-40 overflow-y-auto pr-2">
                {(info.features || []).map((f: string, i: number) => (
                  <li key={i} className="text-xs flex items-start gap-2">
                    <span className="text-[#E23636] mt-0.5">•</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={openDownload}
                className="w-full bg-gradient-to-l from-[#E23636] to-[#b91c1c] text-white font-black py-3 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#E23636]/25"
                >
                <Download size={18} />
                دریافت نسخه جدید
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}