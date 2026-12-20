import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Gift, Copy, Share2, Check, Users, Sparkles, Send, Award, Plus, Clock } from 'lucide-react';
import { toast } from 'sonner';

export default function InvitePage({ user }: { user?: any }) {
  const getStored = () => {
    try {
      return {
        ...JSON.parse(localStorage.getItem('sherpider_user') || '{}'),
        ...JSON.parse(localStorage.getItem('currentUser') || '{}'),
      };
    } catch (e) {
      return {};
    }
  };

  const [profile, setProfile] = useState<any>(() => ({ ...getStored(), ...(user || {}) }));
  const [code, setCode] = useState<string>(() => {
    const u = { ...getStored(), ...(user || {}) };
    return u.referralCode || '';
  });
  const [isCopied, setIsCopied] = useState(false);
  const [referrals, setReferrals] = useState<any[]>([]);

  const userId = profile?.id || 'offline';

  const loadReferrals = () => {
    try {
      const all = JSON.parse(localStorage.getItem('db_referrals') || '[]');
      const mine = all.filter((r: any) => r.referrerId === userId || (code && r.referrerCode === code));
      setReferrals([...mine].reverse());
    } catch (e) {
      setReferrals([]);
    }
  };

  useEffect(() => {
    loadReferrals();
  }, [userId, code]);

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let rand = '';
    for (let i = 0; i < 6; i++) {
      rand += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const newCode = 'SPY-' + rand;

    let users: any[] = [];
    try {
      users = JSON.parse(localStorage.getItem('users') || '[]');
    } catch (e) {
      users = [];
    }

    if (users.some((u: any) => String(u.referralCode || '').toUpperCase() === newCode)) {
      generateCode();
      return;
    }

    const updated = { ...profile, referralCode: newCode };
    setProfile(updated);
    setCode(newCode);

    localStorage.setItem('currentUser', JSON.stringify(updated));
    localStorage.setItem('sherpider_user', JSON.stringify(updated));

    let found = false;
    const updatedUsers = users.map((u: any) => {
      if (u.id === updated.id || (u.email && updated.email && u.email === updated.email)) {
        found = true;
        return { ...u, ...updated };
      }
      return u;
    });
    if (!found) updatedUsers.push(updated);
    localStorage.setItem('users', JSON.stringify(updatedUsers));

    toast.success('کد دعوت تو ساخته شد! 🎉');
  };

  const copyCode = () => {
    if (!code) return;
    try {
      navigator.clipboard.writeText(code);
    } catch (e) {}
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 1800);
    toast.success('کد دعوت کپی شد');
  };

  const handleShare = async () => {
    if (!code) {
      toast.error('اول کد دعوتت رو بساز!');
      return;
    }
    const text =
      'با کد دعوت من توی اپ Spyra ثبت‌نام کن تا هر دو نفرمون هدیه و امتیاز بگیریم! 🕷️\nکد دعوت: ' + code;

    try {
      if ((navigator as any).share) {
        await (navigator as any).share({ title: 'دعوت به Spyra', text });
        return;
      }
    } catch (e) {}

    try {
      const url = 'https://t.me/share/url?url=' + encodeURIComponent('https://t.me/YourChannelID') + '&text=' + encodeURIComponent(text);
      window.open(url, '_blank');
    } catch (e) {
      try { navigator.clipboard.writeText(text); } catch (err) {}
      toast.success('متن دعوت کپی شد');
    }
  };

  const totalReward = referrals.reduce((sum: number, r: any) => sum + Number(r.reward || 0), 0);

  return (
    <div dir="rtl" className="space-y-5 max-w-2xl mx-auto pb-28 animate-in fade-in duration-500 relative z-10">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center justify-center gap-2">
          <Gift className="text-[#E23636]" size={26} />
          ما رو به دوستات معرفی کن
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          دوستاتو دعوت کن، با هم بخونید و هر دو جایزه بگیرید
        </p>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[2.2rem] p-6 text-white shadow-2xl shadow-[#E23636]/25 border border-white/20"
        style={{ background: 'linear-gradient(135deg, #E23636 0%, #8f1111 55%, #1f0404 100%)' }}
      >
        <div className="absolute -top-16 -left-16 w-48 h-48 bg-white/15 blur-3xl rounded-full pointer-events-none" />
        <div className="absolute -bottom-20 -right-16 w-56 h-56 bg-[#0047BB]/40 blur-3xl rounded-full pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 border border-white/20 text-[11px] font-bold mb-3">
            <Sparkles size={13} className="text-yellow-300" />
            هر دو جایزه می‌گیرید
          </div>

          <h2 className="text-xl md:text-2xl font-black leading-snug">
            دوستاتو دعوت کن، با هم بخونید
          </h2>
          <p className="text-red-100 text-xs md:text-sm mt-1.5 leading-relaxed">
            کدت رو بفرست؛ وقتی دوستت ثبتش کنه، به هر دوتون هدیه اضافه می‌شه.
          </p>

          <div className="mt-5 border-2 border-dashed border-white/40 rounded-2xl p-4 bg-black/25 backdrop-blur-md flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-[11px] text-white/80 mb-0.5">کد دعوت تو</p>
              {code ? (
                <p className="text-xl font-black font-mono tracking-[0.2em]" dir="ltr">{code}</p>
              ) : (
                <p className="text-sm font-bold text-white/90">هنوز کد نساختی</p>
              )}
            </div>

            {code ? (
              <button
                onClick={copyCode}
                className="flex items-center gap-1.5 bg-white text-[#E23636] hover:bg-gray-100 font-black px-4 py-2.5 rounded-xl text-xs shadow-md transition-all active:scale-95"
              >
                {isCopied ? <Check size={15} /> : <Copy size={15} />}
                {isCopied ? 'کپی شد!' : 'کپی کد'}
              </button>
            ) : (
              <button
                onClick={generateCode}
                className="flex items-center gap-1.5 bg-white text-[#E23636] hover:bg-gray-100 font-black px-4 py-2.5 rounded-xl text-xs shadow-md transition-all active:scale-95"
              >
                <Plus size={15} />
                ساخت کد
              </button>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs text-white/90 font-bold">
              <Users size={16} />
              {referrals.length > 0
                ? referrals.length + ' نفر با کدت اومدن'
                : 'هنوز کسی با کدت نیومده'}
            </div>

            <button
              onClick={handleShare}
              className={'flex items-center gap-1.5 font-black px-4 py-2.5 rounded-xl text-xs shadow-md transition-all active:scale-95 ' + (code ? 'bg-[#ffb703] text-[#3a2400] hover:brightness-105' : 'bg-white/20 text-white/60 cursor-not-allowed')}
            >
              <Send size={15} />
              ارسال دعوت
            </button>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-3.5">
        <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[1.8rem] p-4 shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#E23636]/10 text-[#E23636]">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">دوستان دعوت‌شده</p>
            <p className="text-xl font-black text-gray-900 dark:text-white">{referrals.length}</p>
          </div>
        </div>
        <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[1.8rem] p-4 shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500">
            <Award size={20} />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">پاداش گرفته‌شده</p>
            <p className="text-xl font-black text-gray-900 dark:text-white">{totalReward} <span className="text-xs font-normal text-gray-400">XP</span></p>
          </div>
        </div>
      </div>

      <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-5 shadow-sm">
        <h3 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2 mb-3">
          <Gift size={17} className="text-[#E23636]" />
          دوستانی که با کد تو ثبت‌نام کردن
        </h3>

        {referrals.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center text-2xl">🎁</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              هنوز کسی با کدت نیومده؛ کدت رو براشون بفرست تا هر دو جایزه بگیرید!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {referrals.map((r: any) => (
              <div key={r.id} className="flex items-center justify-between gap-3 bg-gray-50 dark:bg-white/5 border border-gray-200/60 dark:border-white/5 rounded-2xl p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#E23636]/10 text-[#E23636] flex items-center justify-center font-black text-sm shrink-0">
                    {(r.invitedName || 'د').charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{r.invitedName || 'دوست جدید'}</p>
                    <p className="text-[10px] text-gray-500 flex items-center gap-1">
                      <Clock size={11} />
                      {r.date ? new Date(r.date).toLocaleDateString('fa-IR') : ''}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg shrink-0">
                  +{r.reward || 100} XP
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-black text-gray-900 dark:text-white">چطور کار می‌کنه؟</h3>
        <div className="space-y-2.5 text-xs text-gray-600 dark:text-gray-300">
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[#E23636] text-white text-[10px] font-black flex items-center justify-center shrink-0">۱</span>
            <span>روی دکمه «ساخت کد» بزن تا کد اختصاصی دعوت خودت ساخته بشه.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[#E23636] text-white text-[10px] font-black flex items-center justify-center shrink-0">۲</span>
            <span>کدت رو با دکمه «ارسال دعوت» برای دوستات بفرست.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[#E23636] text-white text-[10px] font-black flex items-center justify-center shrink-0">۳</span>
            <span>دوستت موقع ثبت‌نام کد تو رو وارد می‌کنه؛ هم تو ۱۰۰ امتیاز و هم اون ۵۰ امتیاز هدیه می‌گیره! 🎁</span>
          </div>
        </div>
      </div>
    </div>
  );
}