import { supabase } from '../supabase';
import { FN_URL, buildQuiz, buildCards, buildSummary, noteContext } from './notesAI';
import type { AiPack } from './notesAI';
import { readList, norm, normSessions, computeReadiness, formatReadiness, loadLastPlan, saveLastPlan, actualSince } from './insights';
import type { Session } from './insights';

type Msg = { role: 'user' | 'assistant'; content: string };
type Reply = { text: string; quickReplies: string[] };

const HS_QUICK = ['برنامه بده', 'آمادگی درس‌هام', 'تکالیفم', 'امتحاناتم', 'شروع تایمر'];
const UNI_QUICK = ['برنامه بده', 'آمادگی درس‌هام', 'از جزوه‌هام تست بساز', 'فلش‌کارت بساز', 'معدلم رو تحلیل کن', 'شروع تایمر'];
const AFTER_READY_HS = ['برنامه‌ی تقویتی بچین', 'امتحاناتم', 'شروع تایمر'];
const AFTER_READY_UNI = ['برنامه‌ی تقویتی بچین', 'از جزوه‌هام تست بساز', 'فلش‌کارت بساز'];

// ---------- مقطع و رشته‌ی کاربر ----------
function getProfile(userObj?: any) {
  let stored: any = {};
  try { stored = JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch (e) {}
  const m: any = { ...stored, ...(userObj || {}) };
  const pick = (k: string) => String(m[k] ?? m.user_metadata?.[k] ?? m.education?.[k] ?? m.profile?.[k] ?? '');
  return { grade: pick('grade'), major: pick('major'), year: pick('year') };
}
const isUniGrade = (g: string) => g.includes('دانشگاه');
const getUserId = (userObj?: any): string => {
  let stored: any = {};
  try { stored = JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch (e) {}
  return String(userObj?.id ?? stored.id ?? '');
};

export const getQuickReplies = (user?: any) => (isUniGrade(getProfile(user).grade) ? UNI_QUICK : HS_QUICK);

// ---------- زمان مطالعه از Supabase (همون جدولی که صفحه‌ی آمار می‌خونه) ----------
let sessCache: { t: number; id: string; rows: Session[] } | null = null;
async function loadSessions(userId: string): Promise<Session[]> {
  if (!userId || userId === 'offline') return [];
  if (sessCache && sessCache.id === userId && Date.now() - sessCache.t < 60000) return sessCache.rows;
  try {
    const { data } = await (supabase as any).from('study_sessions').select('*').eq('user_id', userId);
    const rows = normSessions(Array.isArray(data) ? data : []);
    sessCache = { t: Date.now(), id: userId, rows };
    return rows;
  } catch (e) { return []; }
}

// ---------- اطلاعات دانشجو ----------
function uniContext() {
  const courses = readList('db_uni_courses').map(c => ({
    name: c.name, term: norm(c.term), units: Number(c.units) || 3, grade: c.grade,
  }));
  const graded = courses.filter(c => c.grade !== undefined && c.grade !== '' && !isNaN(Number(c.grade)));
  const u = graded.reduce((s, c) => s + c.units, 0);
  const gpa = u ? (graded.reduce((s, c) => s + Number(c.grade) * c.units, 0) / u).toFixed(2) : null;
  const pick = (k: string) => readList('db_uni_' + k).slice(0, 8).map(x => ({ title: x.title, course: x.course, status: x.status, date: x.date }));
  return { courses: courses.slice(0, 20), gpa, exams: pick('exams'), projects: pick('projects'), practicals: pick('practicals'), research: pick('research') };
}

function buildSystem(name: string, p: { grade: string; major: string; year: string }, isUni: boolean, ctx: any) {
  let s = 'تو «مایلز» هستی، دستیار هوشمند و صمیمی درسی اپ S p y r a. اسم کاربر: ' + name + '. مقطع تحصیلی کاربر: ' + (p.grade || 'نامشخص');
  if (p.major && p.major !== 'عمومی') s += '، رشته: ' + p.major;
  if (p.year && !isUni) s += '، پایه: ' + p.year;
  s += '. ';
  if (isUni) {
    s += 'کاربر دانشجوئه، نه دانش‌آموز. از کنکور و مدرسه حرف نزن مگر خودش بپرسه. به مدیریت ترم، انتخاب واحد، امتحان‌های پایان‌ترم، پروژه، جزوه، معدل (نمره از ۲۰) و برنامه‌ریزی مطالعه کمک کن و درس‌های رشته‌اش رو در سطح دانشگاهی توضیح بده. ';
  } else if (p.grade.includes('ابتدایی') || p.grade.includes('متوسطه اول')) {
    s += 'کاربر دانش‌آموز کم‌سن‌تره؛ ساده، مهربان و کوتاه توضیح بده و از کنکور حرف نزن. ';
  } else if (p.grade.includes('هنرستان')) {
    s += 'کاربر هنرجوی هنرستانه؛ به دروس عمومی و تخصصی رشته‌اش و برنامه‌ریزی درسی کمک کن. ';
  } else {
    s += 'کاربر دانش‌آموز دبیرستانی یا کنکوریه؛ به درس، برنامه‌ریزی و آمادگی کنکور کمک کن. ';
  }
  s += 'به فارسی، دوستانه و انگیزشی جواب بده؛ جواب‌های معمولی حداکثر ۵ جمله باشه، ولی اگه برنامه خواست می‌تونی تا ۱۲ خط بنویسی. از LaTeX، علامت دلار، ستاره و مارک‌داون استفاده نکن و فرمول‌ها رو با متن ساده مثل x^2 بنویس. به هر سوالی جواب بده و به حرف‌های قبلی کاربر توی همین گفتگو توجه کن. ';
  s += 'وقتی کاربر برنامه می‌خواد یا درباره‌ی پیشرفتش می‌پرسه، از بخش readiness و adaptive در اطلاعات کاربر استفاده کن: برای درس‌هایی که آمادگی کمتر یا امتحان نزدیک‌تر دارن زمان بیشتری بذار، مباحث ضعیف (weak_topics) رو اسم ببر، و اگه برنامه‌ی قبلی هست و مطالعه‌ی واقعی (actual_minutes_since_plan) کمتر از برنامه بوده، برنامه‌ی جدید رو واقع‌بینانه‌تر و سبک‌تر کن و دلیلش رو توی یه جمله بگو. برنامه رو روزبه‌روز و با ساعت مشخص بنویس. عددها رو فقط از داده‌ها بخون و خودت نساز؛ اگه داده نیست، صادقانه بگو. ';
  s += 'اطلاعات واقعی کاربر: ' + JSON.stringify(ctx);
  return s;
}

async function askAI(text: string, system: string, history: Msg[]): Promise<string | null> {
  const msgs: Msg[] = [...history.slice(-14), { role: 'user', content: text }];
  while (msgs.length > 1 && msgs[0].role === 'assistant') msgs.shift();
  try {
    const res = await fetch(FN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ system, messages: msgs }),
    });
    const data = await res.json();
    const raw = res.ok && data?.text ? String(data.text) : null;
    return raw ? raw.replace(/\*\*/g, '').replace(/\$/g, '').replace(/\\cdot/g, '×').replace(/\\/g, '') : null;
  } catch (e) { return null; }
}

// ---------- ساخت تست / فلش‌کارت / خلاصه از جزوه‌ها ----------
async function handleNoteGen(text: string, isUni: boolean): Promise<Reply | null> {
  const t = norm(text);
  const act = /بساز|درست کن|تولید|طراحی/.test(t);
  const kind: 'quiz' | 'cards' | 'summary' | null =
    t.includes('فلش') ? 'cards' : t.includes('خلاصه') ? 'summary' : /سوال|تست/.test(t) ? 'quiz' : null;
  if (!act || !kind) return null;

  const all = readList('db_uni_notes');
  if (!all.length && !isUni) return null;
  const quick = UNI_QUICK;
  if (!all.length) {
    return { text: 'هنوز جزوه‌ای نداری. از بخش دانشگاه ← جزوه‌ها یه جزوه بساز و چند خط یادداشت توش بنویس تا ازش بسازم.', quickReplies: quick };
  }
  const withBody = all.filter(n => String(n.body ?? n.desc ?? '').trim().length >= 40);
  if (!withBody.length) {
    return { text: 'جزوه‌هات متن کافی ندارن. توی هر جزوه چند خط یادداشت بنویس (حداقل ۴۰ حرف) تا ازش بسازم.', quickReplies: quick };
  }
  const byName = withBody.find(n => {
    const nt = norm(n.title).trim(), nc = norm(n.course).trim();
    return (nt && t.includes(nt)) || (nc && t.includes(nc));
  });
  const note = byName || [...withBody].sort((a, b) => (Number(b.updated) || 0) - (Number(a.updated) || 0))[0];
  const ctx = noteContext({ title: note.title, course: note.course, body: note.body ?? note.desc });

  try {
    const pack: AiPack = { ...(note.ai || {}) };
    let reply = '';
    if (kind === 'quiz') {
      const quiz = await buildQuiz(ctx);
      pack.quiz = quiz;
      reply = '✅ ' + quiz.length + ' سوال چهارگزینه‌ای از جزوه‌ی «' + note.title + '» ساختم.\nنمونه: ' + quiz[0].q +
        '\nبرای حل کردنشون برو بخش دانشگاه ← جزوه‌ها ← «' + note.title + '» ← مرور تست‌ها. نتیجه‌ی حل‌ها آمادگیت رو می‌سازه.';
    } else if (kind === 'cards') {
      const cards = await buildCards(ctx);
      pack.cards = cards;
      reply = '✅ ' + cards.length + ' فلش‌کارت از جزوه‌ی «' + note.title + '» ساختم.\nنمونه: ' + cards[0].front +
        '\nبرای مرورشون برو بخش دانشگاه ← جزوه‌ها ← «' + note.title + '» ← مرور فلش‌کارت‌ها.';
    } else {
      const summary = await buildSummary(ctx);
      pack.summary = summary;
      reply = 'خلاصه‌ی «' + note.title + '»:\n' + summary;
    }
    localStorage.setItem('db_uni_notes', JSON.stringify(all.map(n => (n.id === note.id ? { ...n, ai: pack } : n))));
    return { text: reply, quickReplies: quick };
  } catch (e) {
    return { text: 'نشد بسازم؛ ممکنه اینترنت قطع یا هوش مصنوعی شلوغ باشه. چند لحظه بعد دوباره امتحان کن.', quickReplies: quick };
  }
}

// ---------- جواب‌های آماده وقتی هوش مصنوعی در دسترس نیست ----------
function uniFallback(msg: string, name: string, c: ReturnType<typeof uniContext>): Reply {
  const list = (a: any[]) => a.map(x => x.title + (x.date ? ' (' + x.date + ')' : '')).join('، ');
  let t = 'من مایلز هستم، دستیار دانشگاهی تو ' + name + '. می‌تونم درباره امتحان، پروژه، معدل و برنامه‌ریزی ترم کمکت کنم.';
  if (msg.includes('معدل')) t = c.gpa ? 'معدل کل فعلیت ' + c.gpa + ' از ۲۰ هست.' : 'هنوز نمره‌ای وارد نکردی. از بخش دانشگاه، تب محاسبه معدل، نمره‌ها رو وارد کن.';
  else if (msg.includes('امتحان')) t = c.exams.length ? 'امتحان‌های ثبت‌شده‌ت: ' + list(c.exams) : 'هنوز امتحانی ثبت نکردی.';
  else if (msg.includes('پروژه')) t = c.projects.length ? 'پروژه‌هات: ' + list(c.projects) : 'هنوز پروژه‌ای ثبت نکردی.';
  else if (msg.includes('برنامه')) t = c.exams.length ? 'نزدیک‌ترین امتحان‌هات: ' + list(c.exams.slice(0, 3)) + '. پیشنهاد می‌کنم برای هرکدوم روزی ۱ تا ۲ ساعت مرور بذاری.' : 'فعلاً امتحانی ثبت نشده؛ می‌تونی جزوه‌هات رو مرور کنی.';
  return { text: t, quickReplies: UNI_QUICK };
}

function hsFallback(msg: string, name: string, homeworks: any[], exams: any[]): Reply {
  let t = 'من مایلز هستم، دستیار مدیریت تحصیلی تو ' + name + '. چطور می‌تونم در درس و برنامه‌ریزی بهت کمک کنم؟';
  if (msg.includes('برنامه') || msg.includes('چی بخونم')) {
    if (exams.length) t = 'نزدیک‌ترین امتحانت "' + exams[0].title + '" برای درس "' + exams[0].subject + '" است. امروز روی همین تمرکز کن!';
    else if (homeworks.length) t = 'امتحانی پیش رو نداری، ولی تکلیف "' + homeworks[0].title + '" رو داری. با تایمر پومودورو تمومش کن!';
    else t = 'فعلاً امتحان یا تکلیف فوری ثبت نشده. می‌تونی مرور کلی کنی یا استراحت کنی.';
  } else if (msg.includes('امتحان')) {
    t = exams.length ? 'تو ' + exams.length + ' امتحان ثبت کردی. نزدیک‌ترینش "' + exams[0].title + '" است.' : 'هنوز امتحانی ثبت نکردی.';
  } else if (msg.includes('تکلیف') || msg.includes('مشق')) {
    t = homeworks.length ? homeworks.length + ' تکلیف انجام‌نشده داری. اولینش "' + homeworks[0].title + '" است.' : 'همه تکالیفت انجام شده! 🎉';
  } else if (msg.includes('خسته')) {
    t = 'یه استراحت کوتاه کن و بعدش با تایمر ۲۵ دقیقه‌ای برگرد سر درس!';
  }
  return { text: t, quickReplies: HS_QUICK };
}

// ---------- مغز مایلز ----------
export const miles = {
  reply: async (text: string, userNameInput?: string, history: Msg[] = [], userObj?: any): Promise<Reply> => {
    let userName = 'دوست من';
    if (userNameInput && userNameInput !== 'undefined') userName = userNameInput;
    else {
      try {
        const u = JSON.parse(localStorage.getItem('currentUser') || '{}');
        userName = u.user_metadata?.name || u.name || (u.email ? u.email.split('@')[0] : userName);
      } catch (e) {}
    }

    const profile = getProfile(userObj);
    console.log('[Miles] profile:', profile); // برای عیب‌یابی؛ بعد از تست می‌تونی پاکش کنی
    const isUni = isUniGrade(profile.grade);
    const t = norm(text);

    // ۱) ساخت تست و فلش‌کارت از جزوه‌ها
    const gen = await handleNoteGen(text, isUni);
    if (gen) return gen;

    const sessions = await loadSessions(getUserId(userObj));

    // ۲) آمادگی درس‌ها و مباحث ضعیف (محاسبه‌ی دقیق، بدون حدس هوش مصنوعی)
    if (/آمادگی|چقدر آماده|مباحث ضعیف|نقاط ضعف|نقطه ضعف/.test(t)) {
      return { text: formatReadiness(computeReadiness(sessions)), quickReplies: isUni ? AFTER_READY_UNI : AFTER_READY_HS };
    }

    // ۳) هوش مصنوعی با داده‌ی واقعی عملکرد (برنامه‌ی تطبیقی)
    const uni = isUni ? uniContext() : null;
    const homeworks = readList('db_homework').filter((h: any) => h.status !== 'completed' && h.completed !== true);
    const exams = readList('db_exams');

    const readiness = computeReadiness(sessions).slice(0, 8).map(c => ({
      course: c.course,
      readiness_percent: c.score,
      study_minutes_last_14_days: c.minutes14,
      practice_accuracy_percent: c.acc === null ? null : Math.round(c.acc * 100),
      practice_count: c.n,
      homework: c.hw,
      exam: c.examTitle ? { title: c.examTitle, days_left: c.examDays } : null,
      weak_topics: c.weak,
    }));
    const last = loadLastPlan();
    const adaptive = last ? { last_plan_date: last.date, last_plan: last.text, actual_minutes_since_plan: actualSince(sessions, last.date) } : null;
    const base: any = uni || { homeworks: homeworks.slice(0, 8), exams: exams.slice(0, 8) };
    const ctx = { ...base, readiness, adaptive };

    const aiText = await askAI(text, buildSystem(userName, profile, isUni, ctx), history);
    if (aiText) {
      if (/برنامه/.test(t)) saveLastPlan(aiText);
      return { text: aiText, quickReplies: isUni ? UNI_QUICK : HS_QUICK };
    }

    const msg = text.trim().toLowerCase();
    return isUni ? uniFallback(msg, userName, uni || uniContext()) : hsFallback(msg, userName, homeworks, exams);
  },
};
const ORDINAL_MAP: Record<string, string> = {
  'اول': '1', 'یکم': '1', 'یک': '1',
  'دوم': '2', 'دومین': '2', 'دو': '2',
  'سوم': '3', 'سومین': '3', 'سه': '3',
  'چهارم': '4', 'چهار': '4',
  'پنجم': '5', 'پنج': '5',
  'ششم': '6', 'شش': '6',
  'هفتم': '7', 'هفت': '7',
  'هشتم': '8', 'هشت': '8',
  'نهم': '9', 'نه': '9',
  'دهم': '10', 'ده': '10',
  'یازدهم': '11',
  'دوازدهم': '12'
};

function normalizeFaDigits(s: string): string {
  const fa = '۰۱۲۳۴۵۶۷۸۹';
  const ar = '٠١٢٣٤٥٦٧٨٩';
  let out = '';
  for (const ch of s) {
    const fi = fa.indexOf(ch);
    const ai = ar.indexOf(ch);
    if (fi >= 0) out += String(fi);
    else if (ai >= 0) out += String(ai);
    else out += ch;
  }
  return out;
}

function toEnglishNumberToken(token: string): string {
  const clean = normalizeFaDigits(token).trim();
  if (/^\d+$/.test(clean)) return clean;
  return ORDINAL_MAP[clean] || clean;
}

// برش دادن متن PDF به بخش «درس/فصل/بخش» موردنظر کاربر
function extractLessonSection(text: string, lessonTopic?: string): string | null {
  if (!text || !lessonTopic) return null;
  const norm = normalizeFaDigits(text);

  const m = lessonTopic.match(/(درس|فصل|بخش|واحد|مبحث)\s*([0-9]+|[آ-ی]+)/);
  if (!m) return null;

  const kind = m[1];
  const num = toEnglishNumberToken(m[2]);
  if (!/^\d+$/.test(num)) return null;

  const markerRegex = /(درس|فصل|بخش|واحد)\s*(?:شماره\s*)?([0-9]+|[آ-ی]+)/g;
  const positions: { index: number; kind: string; num: string }[] = [];

  let match: RegExpExecArray | null;
  while ((match = markerRegex.exec(norm)) !== null) {
    const k = match[1];
    const n = toEnglishNumberToken(match[2]);
    if (/^\d+$/.test(n)) positions.push({ index: match.index, kind: k, num: n });
  }
  if (positions.length === 0) return null;

  let startPos = -1;
  for (let i = 0; i < positions.length; i++) {
    if (positions[i].num === num && positions[i].kind === kind) { startPos = i; break; }
  }
  if (startPos === -1) {
    for (let i = 0; i < positions.length; i++) {
      if (positions[i].num === num) { startPos = i; break; }
    }
  }
  if (startPos === -1) return null;

  const startIdx = positions[startPos].index;
  let endIdx = norm.length;
  for (let j = startPos + 1; j < positions.length; j++) {
    if (positions[j].num !== num) { endIdx = positions[j].index; break; }
  }

  const slice = text.slice(startIdx, endIdx).trim();
  if (slice.length < 60) return null;
  return slice;
}

export async function generateQuizWithAI(params: {
  rawText?: string;
  lessonTopic?: string;
  subject: string;
  count: number;
  difficulty: string;
  sourceMode?: 'pdf' | 'curriculum';
  gradeMajor?: string;
}) {
  const {
    rawText = '',
    lessonTopic = '',
    subject,
    count,
    difficulty,
    sourceMode = rawText.trim().length > 40 ? 'pdf' : 'curriculum',
    gradeMajor = ''
  } = params;

  const targetCount = Math.min(30, Math.max(1, Number(count) || 5));
  const diffLabel = difficulty === 'all' ? 'ترکیبی از آسان، متوسط و دشوار' : difficulty;

  const prof = getProfile();
  const grade = prof?.grade || '';
  const major = prof?.major || '';
  const year = prof?.year || '';

  const system =
    'تو طراح آزمون حرفه‌ای برنامه Spyra هستی و به کتاب‌های درسی ایران تسلط کامل داری. فقط و فقط یک آرایه JSON معتبر برگردان؛ هیچ توضیح، Markdown یا متن اضافه‌ای ننویس.';

  let sourceBlock = '';
  let modeNote = '';

  if (sourceMode === 'pdf' && rawText.trim().length > 40) {
    const full = rawText.trim();
    if (lessonTopic.trim()) {
      const section = extractLessonSection(full, lessonTopic);
      if (section) {
        sourceBlock = section.slice(0, 12000);
        modeNote = 'سوالات را فقط و فقط از بخش «' + lessonTopic + '» که در ادامه آمده بساز؛ به بخش‌های دیگر متن کاری نداشته باش.';
      } else {
        sourceBlock = full.slice(0, 14000);
        modeNote = 'در متن زیر فقط محتوای مربوط به «' + lessonTopic + '» را در نظر بگیر و از بقیه بخش‌ها سوال نساز. اگر نشانه صریحی برای این درس نبود، از نزدیک‌ترین بخش مرتبط استفاده کن.';
      }
    } else {
      sourceBlock = full.slice(0, 14000);
      modeNote = 'سوالات را از محتوای علمی همین متن بساز و صفحات جلد، شناسنامه، ISBN، ناشران، اطلاعات چاپ و کلمات نامفهوم را نادیده بگیر.';
    }
  } else {
    const gradeInfo = gradeMajor.trim() || [year, major, grade].filter(Boolean).join(' ');
    sourceBlock = 'متنی در کار نیست. بر اساس دانش کتاب‌های درسی رسمی ایران سوال استاندارد طراحی کن.';
    modeNote =
      'سوالات را دقیقاً مطابق کتاب درسی رسمی ایران طراحی کن' +
      (gradeInfo ? (' برای مقطع/رشته «' + gradeInfo + '»') : '') +
      ' در درس «' + subject + '»' +
      (lessonTopic.trim() ? (' و مبحث «' + lessonTopic.trim() + '»') : '') +
      '. سوالات باید مفهومی، استاندارد و شبیه سوالات امتحان نهایی و کنکور باشند و پاسخ درست قطعاً در گزینه‌ها موجود باشد.';
  }

  const results: any[] = [];
  let remaining = targetCount;
  let attempts = 0;

  while (remaining > 0 && attempts < 4) {
    attempts++;
    const batchCount = Math.min(10, remaining);

    const prompt =
      'دقیقاً ' + batchCount + ' سوال چهارگزینه‌ای فارسی برای درس «' + subject + '»' +
      (lessonTopic.trim() ? (' با موضوع «' + lessonTopic.trim() + '»') : '') +
      ' در سطح سختی «' + diffLabel + '» بساز.\n' +
      'قوانین:\n' +
      '۱) ' + modeNote + '\n' +
      '۲) هر سوال دقیقاً ۴ گزینه کوتاه و باورپذیر داشته باشد و فقط یکی درست باشد.\n' +
      '۳) گزینه‌های غلط باید منطقی و هم‌خانواده با پاسخ درست باشند.\n' +
      '۴) خروجی فقط آرایه JSON خالص با این ساختار باشد:\n' +
      '[{"text":"متن سوال","options":["گزینه۱","گزینه۲","گزینه۳","گزینه۴"],"correct":0,"difficulty":"متوسط","explanation":"توضیح کوتاه"}]\n' +
      'عدد correct ایندکس گزینه درست از ۰ تا ۳ است.\n\n' +
      'منبع:\n' + sourceBlock;

    try {
      const res = await fetch(FN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ system, messages: [{ role: 'user', content: prompt }] })
      });
      if (!res.ok) break;
      const data = await res.json();
      const raw = String(data?.text || '');
      if (!raw) break;

      const cleaned = raw.replace(
/```json/gi, '').replace(
/```/g, '').trim();
      const start = cleaned.indexOf('[');
      const end = cleaned.lastIndexOf(']');
      if (start === -1 || end === -1 || end <= start) break;

      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      if (!Array.isArray(parsed) || parsed.length === 0) break;

      let added = 0;
      for (const q of parsed) {
        if (results.length >= targetCount) break;
        if (!q || !q.text || !Array.isArray(q.options) || q.options.length < 4) continue;

        let correctIdx = Number(q.correct);
        if (isNaN(correctIdx) || correctIdx < 0 || correctIdx > 3) correctIdx = 0;

        const textStr = String(q.text).trim();
        if (!textStr || results.some((r) => r.text === textStr)) continue;

        results.push({
          id: 'aiq_' + Date.now() + '_' + results.length,
          text: textStr,
          options: q.options.slice(0, 4).map((o: any) => String(o).trim()),
          correct: correctIdx,
          difficulty: String(q.difficulty || (difficulty === 'all' ? 'متوسط' : difficulty)),
          explanation: q.explanation ? String(q.explanation) : ''
        });
        added++;
      }
      remaining = targetCount - results.length;
      if (added === 0) break;
    } catch (e) {
      console.error('AI quiz generation error:', e);
      break;
    }
  }

  return results;
}