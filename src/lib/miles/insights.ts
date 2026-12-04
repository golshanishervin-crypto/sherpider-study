// داده‌های مطالعه و محاسبه‌ی «آمادگی» هر درس برای مایلز
export type PracticeEvent = { t: number; course: string; noteId?: string; kind: 'quiz' | 'card'; ok: boolean; topic: string };
export type Session = { date: string; subject: string; minutes: number };
export type CourseReadiness = {
  course: string; score: number | null; minutes14: number; acc: number | null; n: number;
  hw: { done: number; total: number } | null; examTitle?: string; examDays: number | null; weak: string[];
};

// قابل تنظیم: چند دقیقه مطالعه در ۱۴ روز اخیر یعنی «نمره‌ی کامل» برای بخش مطالعه
export const STUDY_TARGET_MIN = 300;
// وزن هر نشانه در نمره‌ی آمادگی (اگه یه نشانه داده نداشته باشه، کنار گذاشته می‌شه)
const W = { practice: 0.5, study: 0.3, homework: 0.2 };
const PRACTICE_KEY = 'db_practice';
const PLAN_KEY = 'miles_last_plan';

// ---------- ابزارها ----------
export const readList = (k: string): any[] => {
  try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
};
export const toEn = (s: string): string =>
  s.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
export const norm = (s: unknown): string =>
  toEn(String(s ?? '')).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').toLowerCase();
export const same = (a: string, b: string): boolean => {
  const x = norm(a).trim(), y = norm(b).trim();
  return !!x && !!y && (x === y || x.includes(y) || y.includes(x));
};

const jalaliToGregorian = (jy: number, jm: number, jd: number): Date => {
  jy += 1595;
  let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) { gy += 100 * Math.floor(--days / 36524); days %= 36524; if (days >= 365) days++; }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  let gd = days + 1;
  const sal = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (; gm < 13; gm++) { if (gd <= sal[gm]) break; gd -= sal[gm]; }
  return new Date(gy, gm - 1, gd);
};
// روز مانده تا تاریخ شمسی مثل 1405/10/15 (اگه تاریخ نامعتبر بود null)
export const daysLeft = (s?: string): number | null => {
  if (!s) return null;
  const m = toEn(String(s)).match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (!m || +m[1] < 1300 || +m[1] > 1500) return null;
  const t = jalaliToGregorian(+m[1], +m[2], +m[3]);
  const n = new Date();
  return Math.round((t.getTime() - new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()) / 86400000);
};
const dayDiff = (iso: string): number => {
  const m = iso.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return 9999;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  const n = new Date();
  return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - d.getTime()) / 86400000);
};

// ---------- ثبت نتیجه‌ی تمرین‌ها (تست و فلش‌کارت جزوه‌ها) ----------
export const logPractice = (e: Omit<PracticeEvent, 't'>): void => {
  try {
    const list = readList(PRACTICE_KEY);
    list.push({ ...e, t: Date.now() });
    localStorage.setItem(PRACTICE_KEY, JSON.stringify(list.slice(-500)));
  } catch (err) {}
};
export const loadPractice = (): PracticeEvent[] =>
  readList(PRACTICE_KEY).filter((p: any) => p && typeof p.t === 'number' && typeof p.topic === 'string');

// ردیف‌های جدول study_sessions (همونی که صفحه‌ی آمار می‌خونه)
export const normSessions = (rows: any[]): Session[] =>
  rows.map(r => ({ date: String(r.date || '').slice(0, 10), subject: String(r.subject || ''), minutes: Number(r.duration_minutes) || 0 }));

// ---------- آمادگی هر درس ----------
export function computeReadiness(sessions: Session[]): CourseReadiness[] {
  const exams = [
    ...readList('db_uni_exams').map(e => ({ title: String(e.title || ''), course: String(e.course || ''), date: e.date as string | undefined })),
    ...readList('db_exams').map(e => ({ title: String(e.title || ''), course: String(e.subject || ''), date: e.date as string | undefined })),
  ];
  const practiceAll = loadPractice();
  const hwAll = readList('db_homework');
  const hasSessions = sessions.length > 0;

  const names: string[] = [];
  const add = (n: unknown) => {
    const t = String(n ?? '').trim();
    if (t && !names.some(x => same(x, t))) names.push(t);
  };
  exams.forEach(e => add(e.course));
  readList('db_uni_notes').forEach(n => add(n.course));
  practiceAll.forEach(p => add(p.course));
  hwAll.forEach(h => add(h.subject));
  sessions.forEach(s => add(s.subject));

  const practice = practiceAll.filter(p => Date.now() - p.t < 30 * 86400000);

  const list = names.map((course): CourseReadiness => {
    const minutes14 = sessions.filter(s => same(s.subject, course) && dayDiff(s.date) <= 14).reduce((a, s) => a + s.minutes, 0);
    const pr = practice.filter(p => same(p.course, course));
    const n = pr.length;
    const acc = n ? pr.filter(p => p.ok).length / n : null;
    const hws = hwAll.filter(h => same(String(h.subject ?? ''), course));
    const done = hws.filter(h => h.status === 'completed' || h.completed === true).length;
    const hw = hws.length ? { done, total: hws.length } : null;

    const upcoming = exams
      .filter(e => same(e.course, course))
      .map(e => ({ title: e.title, days: daysLeft(e.date) }))
      .filter((e): e is { title: string; days: number } => e.days !== null && e.days >= 0)
      .sort((a, b) => a.days - b.days)[0];

    const tally = new Map<string, { w: number; r: number }>();
    pr.forEach(p => {
      const k = p.topic.slice(0, 80);
      const v = tally.get(k) || { w: 0, r: 0 };
      if (p.ok) v.r++; else v.w++;
      tally.set(k, v);
    });
    const weak = Array.from(tally.entries())
      .filter(([, v]) => v.w > v.r)
      .sort((a, b) => (b[1].w - b[1].r) - (a[1].w - a[1].r))
      .slice(0, 3)
      .map(([k]) => k);

    let sum = 0, wsum = 0;
    if (n >= 3 && acc !== null) { sum += W.practice * acc * 100; wsum += W.practice; }
    if (hasSessions) { sum += W.study * Math.min(1, minutes14 / STUDY_TARGET_MIN) * 100; wsum += W.study; }
    if (hw) { sum += W.homework * (hw.done / hw.total) * 100; wsum += W.homework; }
    const score = wsum > 0 ? Math.round(sum / wsum) : null;

    return { course, score, minutes14, acc, n, hw, examTitle: upcoming ? upcoming.title : undefined, examDays: upcoming ? upcoming.days : null, weak };
  });

  return list
    .filter(c => c.score !== null || c.examTitle)
    .sort((a, b) => {
      const ad = a.examDays === null ? 9999 : a.examDays, bd = b.examDays === null ? 9999 : b.examDays;
      if (ad !== bd) return ad - bd;
      return (a.score === null ? 101 : a.score) - (b.score === null ? 101 : b.score);
    });
}

const fmtMin = (m: number): string => (m < 60 ? m + ' دقیقه' : (m / 60).toFixed(1) + ' ساعت');
const icon = (s: number | null): string => (s === null ? '⚪' : s >= 75 ? '🟢' : s >= 50 ? '🟡' : '🔴');

export function formatReadiness(list: CourseReadiness[]): string {
  const shown = list.slice(0, 6);
  if (!shown.length) {
    return 'هنوز داده‌ی کافی ندارم. یه امتحان ثبت کن، از جزوه‌هات تست بساز و حل کن، و تایمر مطالعه رو روشن کن تا آمادگیت رو بسنجم.';
  }
  const lines = shown.map(c => {
    const parts: string[] = [];
    if (c.examTitle) parts.push('امتحان «' + c.examTitle + '» ' + (c.examDays === 0 ? 'امروز' : c.examDays + ' روز دیگه'));
    parts.push('مطالعه‌ی ۱۴ روز اخیر: ' + fmtMin(c.minutes14));
    parts.push(c.acc !== null ? 'دقت تمرین‌ها ' + Math.round(c.acc * 100) + '٪ (' + c.n + ' سوال)' : 'هنوز تمرینی ثبت نشده');
    if (c.hw) parts.push('تکالیف ' + c.hw.done + '/' + c.hw.total);
    const head = icon(c.score) + ' ' + c.course + ': ' + (c.score === null ? 'داده‌ی کافی نیست' : c.score + '٪');
    const weak = c.weak.length ? '\n   مباحث ضعیف: ' + c.weak.map(w => '«' + w + '»').join('، ') : '';
    return head + '\n   ' + parts.join(' · ') + weak;
  });
  return '📊 آمادگی درس‌هات (طبق مطالعه، تمرین و تکالیفی که ثبت کردی):\n\n' + lines.join('\n\n') +
    '\n\nاین عدد تخمینیه و با داده‌های بیشتر دقیق‌تر می‌شه.';
}

// ---------- حافظه‌ی برنامه‌ی قبلی (برای تطبیق دادن برنامه‌ی جدید) ----------
export const saveLastPlan = (text: string): void => {
  try { localStorage.setItem(PLAN_KEY, JSON.stringify({ date: new Date().toISOString().slice(0, 10), text: text.slice(0, 1500) })); } catch (e) {}
};
export const loadLastPlan = (): { date: string; text: string } | null => {
  try {
    const v = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null');
    return v && typeof v.date === 'string' && typeof v.text === 'string' ? v : null;
  } catch (e) { return null; }
};
// چند دقیقه برای هر درس از تاریخ برنامه‌ی قبلی تا الان مطالعه شده
export const actualSince = (sessions: Session[], isoDate: string): Record<string, number> => {
  const out: Record<string, number> = {};
  sessions.filter(s => s.date >= isoDate).forEach(s => { out[s.subject] = (out[s.subject] || 0) + s.minutes; });
  return out;
};
