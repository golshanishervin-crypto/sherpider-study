export function formatDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

export function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

export function getEffectiveStreak(profile: any): number {
  const streak = Number(profile?.streak || 0);
  if (streak <= 0) return 0;
  const last = profile?.lastStudyDate;
  if (!last) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastDate = new Date(last);
  lastDate.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - lastDate.getTime()) / 86400000);
  if (diffDays <= 1) return streak;
  if (profile?.streakShield) return streak;
  return 0;
}

export function maintainStreak(profile: any): {
  profile: any;
  changed: boolean;
  shieldUsed: boolean;
} {
  const out = { ...profile };
  const streak = Number(out.streak || 0);

  // اگر هیچ‌وقت استریکی ثبت نشده بود، از تاریخچه سشن‌ها seed کن
  if (streak <= 0) {
    try {
      const sessions = JSON.parse(localStorage.getItem('db_study_sessions') || '[]');
      if (sessions.length > 0) {
        out.streak = Math.min(sessions.length, 7);
        out.lastStudyDate = formatDateStr(new Date());
        return { profile: out, changed: true, shieldUsed: false };
      }
    } catch (e) {}
    return { profile: out, changed: false, shieldUsed: false };
  }

  const last = out.lastStudyDate;
  if (!last) return { profile: out, changed: false, shieldUsed: false };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastDate = new Date(last);
  lastDate.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - lastDate.getTime()) / 86400000);

  if (diffDays <= 1) return { profile: out, changed: false, shieldUsed: false };

  // شکست استریک (یک روز یا بیشتر فاصله)
  if (diffDays === 2 && out.streakShield) {
    out.streakShield = false;
    out.lastStudyDate = formatDateStr(addDays(today, -1));
    return { profile: out, changed: true, shieldUsed: true };
  }

  out.streak = 0;
  return { profile: out, changed: true, shieldUsed: false };
}