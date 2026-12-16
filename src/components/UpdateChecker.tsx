import { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { motion } from 'framer-motion';
import { Download, Sparkles, X } from 'lucide-react';

// آدرس فایل latest.json روی سایت خودت را اینجا بذار
const UPDATE_URL = 'https://your-website.com/latest.json';

export default function UpdateChecker() {
  const [updateInfo, setUpdateInfo] = useState<any>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const info = await App.getInfo();
        const currentVersion = info.version;

        const res = await fetch(UPDATE_URL + '?t=' + Date.now());
        if (!res.ok) return;
        const latest = await res.json();

        if (latest?.version && latest.version !== currentVersion) {
          const cur = currentVersion.split('.').map(Number);
          const nw = String(latest.version).split('.').map(Number);
          let isNewer = false;
          for (let i = 0; i < Math.max(cur.length, nw.length); i++) {
            const c = cur[i] || 0;
            const n = nw[i] || 0;
            if (n > c) { isNewer = true; break; }
            if (n < c) break;
          }
          if (isNewer) setUpdateInfo(latest);
        }
      } catch (e) {
        console.log('Update check skipped');
      }
    };

    const timer = setTimeout(check, 2500);
    return () => clearTimeout(timer);
  }, []);

  if (!updateInfo || dismissed) return null;

  const openDownload = async () => {
    await Browser.open({ url: updateInfo.downloadUrl || 'https://your-website.com' });
  };

  return (
    <div dir="rtl" className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white dark:bg-[#16161c] border border-gray-200 dark:border-white/10 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-gray-900 dark:text-white"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 font-black text-base text-[#E23636]">
            <Sparkles size={18} />
            نسخه جدید {updateInfo.version} موجود است!
          </div>
          <button onClick={() => setDismissed(true)} className="p-1.5 rounded-lg bg-gray-100 dark:bg-white/10 text-gray-500">
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">قابلیت‌های جدید:</p>

        <ul className="space-y-1.5 mb-5 max-h-40 overflow-y-auto pr-2">
          {(updateInfo.features || []).map((f: string, i: number) => (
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
          دریافت نسخه جدید از سایت
        </button>
      </motion.div>
    </div>
  );
}