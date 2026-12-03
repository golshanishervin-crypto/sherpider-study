type Msg = { role: 'user' | 'assistant'; content: string };

const FN_URL = 'https://ipagkuramdxouavavexr.supabase.co/functions/v1/miles-chat';
const HS_QUICK = ['برنامه بده', 'تکالیفم', 'امتحاناتم', 'شروع تایمر'];
const UNI_QUICK = ['برنامه بده', 'امتحان‌های پیش‌رو', 'پروژه‌هام', 'معدلم رو تحلیل کن', 'شروع تایمر'];

const readJSON = (k: string): any[] => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || '[]');
    return Array.isArray(v) ? v : [];
  } catch (e) { return []; }
};
const toEn = (s: string) => s.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

// مقطع، رشته و پایه‌ی کاربر (از props یا از ذخیره‌ی مرورگر)
function getProfile(userObj?: any) {
  let stored: any = {};
  try { stored = JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch (e) {}
  const m: any = { ...stored, ...(userObj || {}) };
  const pick = (k: string) => String(m[k] ?? m.user_metadata?.[k] ?? m.education?.[k] ?? m.profile?.[k] ?? '');
  return { grade: pick('grade'), major: pick('major'), year: pick('year') };
}
const isUniGrade = (g: string) => g.includes('دانشگاه');

export const getQuickReplies = (user?: any) => (isUniGrade(getProfile(user).grade) ? UNI_QUICK : HS_QUICK);

// اطلاعات واقعی دانشجو از بخش دانشگاه
function uniContext() {
  const courses = readJSON('db_uni_courses').map(c => ({
    name: c.name, term: toEn(String(c.term || '')), units: Number(c.units) || 3, grade: c.grade,
  }));
  const graded = courses.filter(c => c.grade !== undefined && c.grade !== '' && !isNaN(Number(c.grade)));
  const u = graded.reduce((s, c) => s + c.units, 0);
  const gpa = u ? (graded.reduce((s, c) => s + Number(c.grade) * c.units, 0) / u).toFixed(2) : null;
  const pick = (k: string) => readJSON('db_uni_' + k).slice(0, 8).map(x => ({ title: x.title, course: x.course, status: x.status, date: x.date }));
  return { courses: courses.slice(0, 20), gpa, exams: pick('exams'), projects: pick('projects'), practicals: pick('practicals'), research: pick('research') };
}

function buildSystem(name: string, p: { grade: string; major: string; year: string }, isUni: boolean, ctx: any) {
  let s = 'تو «مایلز» هستی، دستیار هوشمند و صمیمی درسی اپ Spyra. اسم کاربر: ' + name + '. مقطع تحصیلی کاربر: ' + (p.grade || 'نامشخص');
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
  s += 'به فارسی، کوتاه (حداکثر ۵ جمله)، دوستانه و انگیزشی جواب بده. از LaTeX، علامت دلار، ستاره و مارک‌داون استفاده نکن و فرمول‌ها رو با متن ساده مثل x^2 بنویس. به هر سوالی جواب بده و به حرف‌های قبلی کاربر توی همین گفتگو توجه کن. اطلاعات واقعی کاربر: ' + JSON.stringify(ctx);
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
// جواب‌های آماده برای وقتی که هوش مصنوعی در دسترس نیست
function uniFallback(msg: string, name: string, c: ReturnType<typeof uniContext>) {
  const list = (a: any[]) => a.map(x => x.title + (x.date ? ' (' + x.date + ')' : '')).join('، ');
  let t = 'من مایلز هستم، دستیار دانشگاهی تو ' + name + '. می‌تونم درباره امتحان، پروژه، معدل و برنامه‌ریزی ترم کمکت کنم.';
  if (msg.includes('معدل')) t = c.gpa ? 'معدل کل فعلیت ' + c.gpa + ' از ۲۰ هست.' : 'هنوز نمره‌ای وارد نکردی. از بخش دانشگاه، تب محاسبه معدل، نمره‌ها رو وارد کن.';
  else if (msg.includes('امتحان')) t = c.exams.length ? 'امتحان‌های ثبت‌شده‌ت: ' + list(c.exams) : 'هنوز امتحانی ثبت نکردی.';
  else if (msg.includes('پروژه')) t = c.projects.length ? 'پروژه‌هات: ' + list(c.projects) : 'هنوز پروژه‌ای ثبت نکردی.';
  else if (msg.includes('برنامه')) t = c.exams.length ? 'نزدیک‌ترین امتحان‌هات: ' + list(c.exams.slice(0, 3)) + '. پیشنهاد می‌کنم برای هرکدوم روزی ۱ تا ۲ ساعت مرور بذاری.' : 'فعلاً امتحانی ثبت نشده؛ می‌تونی جزوه‌هات رو مرور کنی.';
  return { text: t, quickReplies: UNI_QUICK };
}

function hsFallback(msg: string, name: string, homeworks: any[], exams: any[]) {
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

export const miles = {
  reply: async (text: string, userNameInput?: string, history: Msg[] = [], userObj?: any) => {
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
    const uni = isUni ? uniContext() : null;
    const homeworks = readJSON('db_homework').filter((h: any) => h.status !== 'completed' && h.completed !== true);
    const exams = readJSON('db_exams');
    const ctx = isUni ? uni : { homeworks: homeworks.slice(0, 8), exams: exams.slice(0, 8) };

    const aiText = await askAI(text, buildSystem(userName, profile, isUni, ctx), history);
    if (aiText) return { text: aiText, quickReplies: isUni ? UNI_QUICK : HS_QUICK };

    const msg = text.trim().toLowerCase();
    return isUni ? uniFallback(msg, userName, uni!) : hsFallback(msg, userName, homeworks, exams);
  },
};