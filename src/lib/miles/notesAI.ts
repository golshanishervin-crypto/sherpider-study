// ابزارهای هوش مصنوعی برای جزوه‌ها (هم NotesHub و هم مایلز ازشون استفاده می‌کنن)
export type QItem = { q: string; options: string[]; answer: number; explain?: string };
export type Card = { front: string; back: string };
export type AiPack = { quiz?: QItem[]; cards?: Card[]; summary?: string };

export const FN_URL = 'https://ipagkuramdxouavavexr.supabase.co/functions/v1/miles-chat';

export const callAI = async (system: string, prompt: string): Promise<string> => {
  const res = await fetch(FN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system, messages: [{ role: 'user', content: prompt }] }),
  });
  const data = await res.json();
  if (!res.ok || !data?.text) throw new Error('ai');
  return String(data.text);
};

const askJSON = async (system: string, prompt: string): Promise<any> => {
  const txt = await callAI(system, prompt);
  const m = txt.match(/[\[{][\s\S]*[\]}]/);
  if (!m) throw new Error('json');
  return JSON.parse(m[0]);
};

const shuffle = <T,>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

const JSON_SYS = 'تو یه دستیار آموزشی هستی. فقط و فقط JSON معتبر برگردون، بدون هیچ متن اضافه و بدون مارک‌داون.';

// متن ورودی هوش مصنوعی از روی یه جزوه
export const noteContext = (n: { title?: string; course?: string; body?: string }): string =>
  'درس: ' + (n.course || 'نامشخص') + '\nعنوان: ' + (n.title || '') + '\nمتن:\n' + String(n.body || '').slice(0, 6000);

export const buildQuiz = async (ctx: string): Promise<QItem[]> => {
  const raw = await askJSON(
    JSON_SYS,
    'از متن زیر ۶ سوال چهارگزینه‌ای فارسی بساز و فقط از همین متن استفاده کن. فرمت دقیق: [{"q":"سوال","options":["الف","ب","ج","د"],"answer":0,"explain":"توضیح کوتاه"}] که answer شماره‌ی گزینه‌ی درست از ۰ تا ۳ است.\n\n' + ctx
  );
  const arr: any[] = Array.isArray(raw) ? raw : Array.isArray(raw?.questions) ? raw.questions : [];
  const list: QItem[] = arr
    .filter((x: any) => x && typeof x.q === 'string' && Array.isArray(x.options) && x.options.length === 4 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer <= 3)
    .map((x: any) => {
      const opts: string[] = x.options.map((o: any) => String(o));
      const correct = opts[x.answer];
      const sh = shuffle(opts);
      return { q: x.q, options: sh, answer: sh.indexOf(correct), explain: typeof x.explain === 'string' ? x.explain : '' };
    });
  if (!list.length) throw new Error('empty');
  return list;
};

export const buildCards = async (ctx: string): Promise<Card[]> => {
  const raw = await askJSON(
    JSON_SYS,
    'از متن زیر ۸ فلش‌کارت فارسی برای مرور بساز (روی هر کارت یک مفهوم یا سوال کوتاه و پشتش جواب کوتاه). فقط از همین متن استفاده کن. فرمت دقیق: [{"front":"سوال یا مفهوم","back":"جواب"}]\n\n' + ctx
  );
  const arr: any[] = Array.isArray(raw) ? raw : Array.isArray(raw?.cards) ? raw.cards : [];
  const list: Card[] = arr
    .filter((x: any) => x && typeof x.front === 'string' && typeof x.back === 'string')
    .map((x: any) => ({ front: x.front, back: x.back }));
  if (!list.length) throw new Error('empty');
  return list;
};

export const buildSummary = async (ctx: string): Promise<string> => {
  const t = await callAI(
    'تو دستیار خلاصه‌نویسی درسی هستی. فارسی و ساده بنویس. از مارک‌داون، ستاره و علامت دلار استفاده نکن.',
    'از متن زیر ۵ تا ۷ نکته‌ی کلیدی بنویس. هر نکته در یک خط و با خط تیره شروع بشه.\n\n' + ctx
  );
  return t.replace(/\*\*/g, '').replace(/\$/g, '').trim();
};
