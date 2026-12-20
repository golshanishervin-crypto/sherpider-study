import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen, Clock, Calendar as CalendarIcon, Check, Play, Save,
  Trash2, ChevronLeft, Sparkles, Award, ListChecks, Timer, Wand2, RefreshCw, FileText, UploadCloud, Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { getSubjects } from '../lib/subjects';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';
import Tesseract from 'tesseract.js';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { generateQuizWithAI } from '../lib/miles/engine';
import JalaliDateInput from '../components/JalaliDateInput';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const STOPWORDS = new Set([
  'از','به','در','با','که','این','آن','برای','را','می','شود','است','هست','بود','شد','تا','یا','و','هم','بر','اگر','اما','پس','چون','زیرا','یک','دو','سه','هر','همه','هیچ','کدام','چیست','چند','بین','روی','زیر','پیش','بعد','قبل','طی','طور','مثل','مانند','توسط','درباره','مورد','های','ها','ای','ترین','تر','نه','بله','باشد','باشند','کرد','کردند','کند','کنند','دهد','دهند','گرفت','گرفتند','دارد','دارند','شده','شوند','بوده','هستند','نیست','نیستند','آنها','اینها','خود','دیگر','همین','چنین','همچنین','بنابراین','مثلاً','مثال','شکل','جدول','فصل','درس','پایه','دوره','متوسطه','یازدهم','دهم','دوازدهم','هفتم','هشتم','نهم','تجربی','ریاضی','انسانی','علوم','رشته','کتاب','فیزیک','شیمی','زیست','عربی','ادبیات','زبان','دینی','سلام','خداحافظ'
]);

const NOISE_PATTERNS = [
  /isbn/i,
  /شابک/,
  /وزارت\s+آموزش/,
  /سازمان\s+پژوهش/,
  /برنامه\s*ریزی/,
  /داوران|مؤلفان|مولفان|تألیف|تالیف|ویراستار|ویراستاری/,
  /طراح\s+جلد|صفحه\s*آرایی|مدیر\s+هنری|چاپ|نشر|لیتوگرافی/,
  /شناسه\s+افزوده|کدپستی|دورنگار|تلفن|شماره\s+تلفن/,
  /www\.|https?:\/\/|\.ir|\.com|\.org/,
  /اللهم|صلی\s+الله|عجل\s+فرجهم|فرجهم|بسم\s+الله/,
  /[_\u200c]{2,}/,
  /(?:[^\s]{1,2}\s){6,}/
];

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function normalizeDigits(str: string): string {
  let out = '';
  for (const ch of str) {
    const pi = PERSIAN_DIGITS.indexOf(ch);
    const ai = ARABIC_DIGITS.indexOf(ch);
    if (pi >= 0) out += String(pi);
    else if (ai >= 0) out += String(ai);
    else out += ch;
  }
  return out;
}

function cleanText(s: string): string {
  return normalizeDigits(String(s || ''))
    .replace(/\u200c/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function isNoiseLine(line: string): boolean {
  if (!line || line.length < 10) return true;
  if (NOISE_PATTERNS.some((rx) => rx.test(line))) return true;
  const digitsRatio = (line.replace(/[^0-9۰-۹]/g, '').length) / line.length;
  if (digitsRatio > 0.35) return true;
  return false;
}

function getTokens(text: string): string[] {
  const matches = text.match(/[\u0600-\u06FFA-Za-z0-9]+/g) || [];
  return matches.filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

function isNumericWord(w: string): boolean {
  return /^\d+(\.\d+)?$/.test(normalizeDigits(w));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function shuffleOptions(correct: string, distractors: string[]) {
  const uniq: string[] = [];
  distractors.forEach((d) => {
    if (d && d !== correct && !uniq.includes(d)) uniq.push(d);
  });
  let fi = 1;
  const fillers = ['گزینه نامربوط', 'مقدار نامشخص', 'هیچ‌کدام'];
  while (uniq.length < 3) {
    const f = fillers[fi % fillers.length] + (fi > fillers.length ? ' ' + fi : '');
    fi++;
    if (f !== correct && !uniq.includes(f)) uniq.push(f);
  }
  const options = [correct, uniq[0], uniq[1], uniq[2]];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = options[i];
    options[i] = options[j];
    options[j] = tmp;
  }
  return { options, correct: options.indexOf(correct) };
}

function pickDistractors(correct: string, pool: string[], sameSentenceTokens: string[]): string[] {
  const result: string[] = [];

  if (isNumericWord(correct)) {
    const num = Number(normalizeDigits(correct));
    if (!isNaN(num)) {
      const deltas = [1, -1, 2, -2, 5, 10, 0.5, -0.5];
      for (const d of deltas) {
        const v = num + d;
        if (v >= 0 && Math.abs(v - num) > 0.001) {
          const s = String(v);
          if (s !== correct && !result.includes(s)) result.push(s);
          if (result.length === 3) break;
        }
      }
    }
  }

  const candidates = pool
    .filter((t) => t !== correct && !isNumericWord(t) && t.length >= 3)
    .filter((t) => !sameSentenceTokens.includes(t));

  candidates.sort((a, b) => Math.abs(a.length - correct.length) - Math.abs(b.length - correct.length));
  for (const w of candidates) {
    if (result.length >= 3) break;
    if (!result.includes(w)) result.push(w);
  }
  return result.slice(0, 3);
}

interface GenQ {
  id: string;
  text: string;
  options: string[];
  correct: number;
  difficulty: string;
  explanation?: string;
}

function generateQuestionsFromInfo(rawInfo: string, desiredCount: number, difficultyChoice: string): GenQ[] {
  const cleaned = cleanText(rawInfo);
  if (!cleaned) return [];

  const rawLines = cleaned.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const validLines = rawLines.filter((l) => !isNoiseLine(l));
  if (validLines.length === 0) return [];

  const cleanBody = validLines.join('\n');
  const allTokens = getTokens(cleanBody);
  const globalPool = Array.from(new Set(allTokens)).sort((a, b) => b.length - a.length);

  interface Candidate {
    stem: string;
    correct: string;
    difficulty: string;
    explanation?: string;
    sentenceTokens: string[];
  }
  const candidates: Candidate[] = [];
  const usedStems = new Set<string>();

  const assignDiff = (sentence: string) => {
    if (difficultyChoice !== 'all') return difficultyChoice;
    if (sentence.length < 70) return 'آسان';
    if (sentence.length < 140) return 'متوسط';
    return 'دشوار';
  };

  const addCandidate = (stem: string, correct: string, sentence: string, explanation?: string) => {
    const cleanStem = cleanText(stem);
    const cleanCorrect = cleanText(correct);
    if (!cleanStem || !cleanCorrect) return;
    if (cleanCorrect.length < 2 || cleanCorrect.length > 45) return;
    if (isNoiseLine(cleanStem) || isNoiseLine(cleanCorrect)) return;
    if (usedStems.has(cleanStem)) return;
    usedStems.add(cleanStem);
    candidates.push({
      stem: cleanStem,
      correct: cleanCorrect,
      difficulty: assignDiff(sentence),
      explanation: explanation || sentence,
      sentenceTokens: getTokens(sentence)
    });
  };

  const consumed = new Set<number>();
  validLines.forEach((line, idx) => {
    const qa = line.match(/^(.+?[?؟])\s*(?:پاسخ\s*[:：\-]?|[:：\-=]|=>)\s*(.+)$/);
    if (qa) {
      addCandidate(qa[1], qa[2], line);
      consumed.add(idx);
      return;
    }
    const sepIdx = line.indexOf(':') > 0 ? line.indexOf(':') : (line.indexOf('=') > 0 ? line.indexOf('=') : -1);
    if (sepIdx > 0) {
      const left = line.slice(0, sepIdx).trim();
      const right = line.slice(sepIdx + 1).replace(/^[\s\-=:：]+/, '').trim();
      if (left.length >= 2 && left.length <= 70 && right.length >= 2 && right.length <= 90) {
        if (!isNoiseLine(left) && !isNoiseLine(right)) {
          addCandidate(left + ' کدام است؟', right, line);
          consumed.add(idx);
        }
      }
    }
  });

  const sentences: string[] = [];
  validLines.forEach((line, idx) => {
    if (consumed.has(idx)) return;
    const parts = line.split(/[.!?؟؛]+/).map((p) => p.trim()).filter((p) => p.length >= 25 && p.length <= 220);
    parts.forEach((p) => sentences.push(p));
  });

  const buildBlankFromSentence = (sentence: string, attempt: number) => {
    if (isNoiseLine(sentence)) return false;
    const tokens = getTokens(sentence).filter((t) => t.length >= 3);
    if (tokens.length < 4) return false;

    const sorted = [...new Set(tokens)].sort((a, b) => {
      if (isNumericWord(a) && !isNumericWord(b)) return -1;
      if (!isNumericWord(a) && isNumericWord(b)) return 1;
      return b.length - a.length;
    });

    const target = sorted[attempt % sorted.length];
    if (!target || target.length < 3) return false;

    const reg = new RegExp('(^|[^\\u0600-\\u06FFA-Za-z0-9])' + escapeRegExp(target) + '($|[^\\u0600-\\u06FFA-Za-z0-9])');
    if (!reg.test(sentence)) return false;

    const stem = sentence.replace(reg, (m, p1, p2) => p1 + ' ( __ ) ' + p2);
    const prefix = attempt === 0 ? 'جای خالی را کامل کن: ' : 'با توجه به جمله، جای خالی چیست؟ ';
    addCandidate(prefix + stem, target, sentence);
    return true;
  };
  for (const s of sentences) {
    if (candidates.length >= desiredCount) break;
    buildBlankFromSentence(s, 0);
    if (candidates.length < desiredCount) buildBlankFromSentence(s, 1);
  }

  const finalQuestions: GenQ[] = [];
  for (const cand of candidates) {
    if (finalQuestions.length >= desiredCount) break;
    const distractors = pickDistractors(cand.correct, globalPool, cand.sentenceTokens);
    if (distractors.length < 3 && !isNumericWord(cand.correct)) continue;
    const shuffled = shuffleOptions(cand.correct, distractors);
    finalQuestions.push({
      id: 'gen_' + finalQuestions.length + '_' + Date.now(),
      text: cand.stem,
      options: shuffled.options,
      correct: shuffled.correct,
      difficulty: cand.difficulty,
      explanation: cand.explanation
    });
  }

  return finalQuestions;
}

export default function QuizzesPage({ user }: { user?: any }) {
 const isUni = Boolean(
  String(user?.grade || '').includes('دانشگاه') ||
  user?.accountType === 'uni' ||
  false
);
  let availableSubjects: string[] = ['ریاضی', 'فیزیک', 'شیمی', 'زیست', 'ادبیات', 'زبان', 'دینی'];
  try {
    const subs: any = getSubjects(user?.grade || '', user?.major || '', user?.year || '');
    if (Array.isArray(subs) && subs.length > 0) {
      availableSubjects = subs.map((x: any) => typeof x === 'string' ? x : (x.title || x.name || String(x)));
    }
  } catch (e) {}

  const [subject, setSubject] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [quizType, setQuizType] = useState<'educational' | 'timed'>('educational');
  const [scheduleType, setScheduleType] = useState<'now' | 'later'>('now');
  const [scheduleDate, setScheduleDate] = useState<string>('');
  const [scheduleTime, setScheduleTime] = useState<string>('10:00');
  const [difficulty, setDifficulty] = useState<'all' | 'آسان' | 'متوسط' | 'دشوار'>('all');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [duration, setDuration] = useState<number>(15);

  const [infoText, setInfoText] = useState<string>('');
  const [sourceMode, setSourceMode] = useState<'pdf' | 'curriculum'>('pdf');
const [lessonTopic, setLessonTopic] = useState<string>('درس ۱');
const [gradeMajorInput, setGradeMajorInput] = useState<string>(() => {
  try {
    const u = JSON.parse(localStorage.getItem('currentUser') || '{}');
    return [u.year, u.major, u.grade].filter(Boolean).join(' ');
  } catch (e) { return ''; }
});
  const [generatedQuestions, setGeneratedQuestions] = useState<GenQ[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
const [pdfName, setPdfName] = useState('');

  const [activeExam, setActiveExam] = useState<any>(null);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (!activeExam || !activeExam.timed) return;
    if (timeLeft <= 0) {
      finishExam();
      return;
    }
    const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [activeExam, timeLeft]);

  // انتخاب گزینه در آزمون
const selectAnswer = (optIdx: number) => {
  const next = [...answers];
  next[currentIdx] = optIdx;
  setAnswers(next);
};

// پایان آزمون و محاسبه نمره
const finishExam = () => {
  if (!activeExam) return;
  const qs = activeExam.questions || [];
  let correctCount = 0;
  qs.forEach((q: any, i: number) => {
    if (answers[i] === q.correct) correctCount++;
  });
  const percent = qs.length > 0 ? Math.round((correctCount / qs.length) * 100) : 0;

  const res: any = {
    id: 'res_' + Date.now(),
    title: activeExam.title,
    subject: activeExam.subject,
    type: activeExam.type,
    total: qs.length,
    correct: correctCount,
    percent: percent,
    date: new Date().toISOString()
  };

  try {
    const prevResults = JSON.parse(localStorage.getItem('db_exam_results') || '[]');
    prevResults.push(res);
    localStorage.setItem('db_exam_results', JSON.stringify(prevResults));

    const prevQuizzes = JSON.parse(localStorage.getItem('db_quizzes') || '[]');
    prevQuizzes.push({ ...activeExam, result: res });
    localStorage.setItem('db_quizzes', JSON.stringify(prevQuizzes));

    window.dispatchEvent(new CustomEvent('spyra-data-updated'));
  } catch (e) {}

// محاسبه XP واقعی از آزمون (هر پاسخ درست ۱۰ XP + جایزه ۱۰۰٪)
let earnedXp = correctCount * 10 + (percent === 100 ? 20 : 0);
try {
  const boosterUntil = Number(localStorage.getItem('spyra_xp_booster_until') || '0');
  if (Date.now() < boosterUntil) {
    earnedXp = earnedXp * 2;
  }
  const curUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const newXp = Number(curUser.xp || 0) + earnedXp;
  const newTotalXp = Number(curUser.totalXp || curUser.xp || 0) + earnedXp;
  const updatedUser = {
    ...curUser,
    xp: newXp,
    totalXp: newTotalXp,
    level: Math.floor(newTotalXp / 500) + 1
  };
  localStorage.setItem('currentUser', JSON.stringify(updatedUser));
  localStorage.setItem('sherpider_user', JSON.stringify(updatedUser));

  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const updatedUsers = users.map((u: any) =>
    u.id === updatedUser.id ? { ...u, ...updatedUser } : u
  );
  localStorage.setItem('users', JSON.stringify(updatedUsers));
  res.earnedXp = earnedXp;
} catch (e) {}

  setResult(res);
  setActiveExam(null);
  setGeneratedQuestions([]);
  toast.success('آزمون تمام شد! نمره: ' + percent + '٪');
};

// فرمت زمان تایمر (دقیقه:ثانیه)
const formatTimer = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
};
const removeGenerated = (id: string) => {
  setGeneratedQuestions((prev) => prev.filter((q) => q.id !== id));
};
const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const name = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || name.endsWith('.pdf');
  const isTxt = file.type.startsWith('text/') || name.endsWith('.txt') || name.endsWith('.md');
  const isDocx = name.endsWith('.docx') || file.type.includes('word');
  const isImage = file.type.startsWith('image/');

  if (!isPdf && !isTxt && !isDocx && !isImage) {
    toast.error('فرمت فایل پشتیبانی نمی‌شود (PDF، TXT، DOCX یا عکس)');
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    toast.error('حجم فایل نباید بیشتر از ۲۵ مگابایت باشد');
    return;
  }

  setIsExtracting(true);
  setPdfName(file.name);

  try {
    let extracted = '';

    if (isPdf) {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const maxPages = Math.min(pdf.numPages, 80);
      const pagesText: string[] = [];
      const localNoise = [/isbn/i, /شابک/, /وزارت\s+آموزش/, /سازمان\s+پژوهش/, /www\.|https?:\/\//, /اللهم|صلی\s+الله|فرجهم/];

      for (let i = 1; i <= maxPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const lines = content.items.map((item: any) => String(item.str || '').trim()).filter((s: string) => s.length > 0);

        const filtered = lines.filter((s: string) => {
          if (/(درس|فصل|بخش|واحد)\s*(شماره\s*)?([0-9۰-۹]+|[آ-ی]+)/.test(s)) return true;
          if (s.length < 2) return false;
          if (localNoise.some((rx) => rx.test(s))) return false;
          return true;
        });

        pagesText.push(filtered.join('\n'));
      }
      extracted = pagesText.join('\n\n');
    } else if (isTxt) {
      extracted = await file.text();
    } else if (isDocx) {
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      const docFile = zip.file('word/document.xml');
      if (docFile) {
        const xml = await docFile.async('string');
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xml, 'application/xml');
        const texts = Array.from(xmlDoc.getElementsByTagName('w:t'))
          .map((t) => t.textContent || '')
          .join(' ');
        extracted = texts;
      }
    } else if (isImage) {
      const result = await Tesseract.recognize(file, 'fas+eng');
      extracted = result.data.text || '';
    }

    const cleaned = cleanText(extracted);
    if (!cleaned || cleaned.length < 30) {
      toast.error('متنی از این فایل استخراج نشد (شاید اسکن‌شده یا خالی است)');
      setIsExtracting(false);
      return;
    }

    setInfoText((prev) => (prev ? prev + '\n' + cleaned : cleaned));
    toast.success('متن فایل استخراج شد! حالا درس یا فصل را وارد کن و سوال بساز');
  } catch (err: any) {
    console.error(err);
    toast.error('خطا در خواندن فایل: ' + (err?.message || 'مشکل ناشناخته'));
  } finally {
    setIsExtracting(false);
    if (e.target) e.target.value = '';
  }
};
 const handleGenerate = async () => {
  if (!subject) {
    toast.error('اول درس را انتخاب کن');
    return;
  }

  if (sourceMode === 'pdf' && !infoText.trim()) {
    toast.error('اول متن جزوه یا نکات درسی را وارد کن');
    return;
  }

  if (sourceMode === 'curriculum' && !lessonTopic.trim()) {
    toast.error('مبحث یا عنوان درس را وارد کن (مثلاً: درس یک فیزیک یازدهم)');
    return;
  }

  setIsGenerating(true);
  try {
    const qs = await generateQuizWithAI({
      rawText: sourceMode === 'pdf' ? infoText : '',
      lessonTopic: lessonTopic.trim(),
      subject,
      count: questionCount,
      difficulty,
      sourceMode,
      gradeMajor: gradeMajorInput.trim()
    });

    if (qs && qs.length > 0) {
      setGeneratedQuestions(qs);
      toast.success(qs.length + ' سوال با هوش مصنوعی ساخته شد');
    } else {
      toast.error('ساخت سوال ممکن نشد؛ دوباره امتحان کن');
    }
  } catch (e) {
    toast.error('خطا در ساخت سوال با هوش مصنوعی');
  } finally {
    setIsGenerating(false);
  }
};

  const handleStart = async () => {
  if (!subject) return toast.error('اول درس را انتخاب کن');
  if (!title.trim()) return toast.error('عنوان آزمون را وارد کن');

  let qs = generatedQuestions;
  if (qs.length === 0) {
    if (sourceMode === 'pdf' && !infoText.trim()) {
      return toast.error('اول PDF را آپلود کن یا متن جزوه را وارد کن');
    }
    setIsGenerating(true);
    toast.loading('در حال ساخت سوالات با هوش مصنوعی...', { id: 'ai-quiz' });
    try {
      const aiQs = await generateQuizWithAI({
        rawText: sourceMode === 'pdf' ? infoText : '',
        lessonTopic: lessonTopic.trim(),
        subject,
        count: questionCount,
        difficulty,
        sourceMode,
        gradeMajor: gradeMajorInput.trim()
      });
      toast.dismiss('ai-quiz');
      if (!aiQs || aiQs.length === 0) {
        toast.error('ساخت سوال ممکن نشد؛ دوباره امتحان کن');
        setIsGenerating(false);
        return;
      }
      qs = aiQs;
      setGeneratedQuestions(aiQs);
    } catch (e) {
      toast.dismiss('ai-quiz');
      toast.error('خطا در ساخت سوال');
      setIsGenerating(false);
      return;
    }
    setIsGenerating(false);
  }

  const chosen = qs.slice(0, Math.max(1, questionCount));

  if (scheduleType === 'later') {
    if (!scheduleDate) return toast.error('تاریخ برگزاری را انتخاب کن');
   const safeDate = scheduleDate.replace(/\//g, '-');
const examDateIso = safeDate + 'T' + (scheduleTime || '10:00') + ':00';
    const examObj = {
      id: 'exam_' + Date.now(),
      title: title.trim(),
      subject: subject,
      examDate: examDateIso,
      date: examDateIso,
      type: quizType === 'timed' ? 'آزمون زمان‌دار' : 'آزمون آموزشی',
      difficulty: difficulty === 'all' ? 'همه سطوح' : difficulty,
      questionCount: chosen.length,
      duration: quizType === 'timed' ? duration : 0,
      scheduled: true,
      questions: chosen,
      createdAt: new Date().toISOString()
    };
    try {
      const prev = JSON.parse(localStorage.getItem('db_exams') || '[]');
      prev.push(examObj);
      localStorage.setItem('db_exams', JSON.stringify(prev));
      window.dispatchEvent(new CustomEvent('spyra-data-updated'));
    } catch (e) {}
    toast.success('آزمون در تقویم ثبت شد');
    setTitle('');
    setScheduleType('now');
    setScheduleDate('');
    return;
  }

  const examObj = {
    id: 'quiz_' + Date.now(),
    title: title.trim(),
    subject: subject,
    type: quizType === 'timed' ? 'آزمون زمان‌دار' : 'آموزشی',
    timed: quizType === 'timed',
    duration: quizType === 'timed' ? duration : 0,
    difficulty: difficulty === 'all' ? 'همه سطوح' : difficulty,
    questions: chosen,
    createdAt: new Date().toISOString()
  };
  setActiveExam(examObj);
  setAnswers(new Array(chosen.length).fill(-1));
  setCurrentIdx(0);
  setTimeLeft(quizType === 'timed' ? duration * 60 : 0);
  setResult(null);
};
  if (result) {
    return (
      <div dir="rtl" className="max-w-2xl mx-auto p-4 pb-28 animate-in fade-in">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white/85 dark:bg-[#16161c]/90 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2.2rem] p-6 shadow-2xl">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#E23636]/10 text-[#E23636] flex items-center justify-center mb-3">
              <Award size={32} />
            </div>
            <h2 className="text-xl font-black text-gray-900 dark:text-white">نتیجه آزمون</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{result.title} - {result.subject}</p>
            <div className="my-5 relative w-32 h-32 mx-auto flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" stroke="#e5e7eb" strokeWidth="8" fill="none" />
                <circle cx="50" cy="50" r="42" stroke="#E23636" strokeWidth="8" fill="none" strokeDasharray={2 * Math.PI * 42} strokeDashoffset={2 * Math.PI * 42 * (1 - result.percent / 100)} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black text-[#E23636]">{result.percent}٪</span>
                <span className="text-[11px] text-gray-500">نمره</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-emerald-500/10 rounded-2xl p-3">
                <p className="text-xs text-gray-500">پاسخ صحیح</p>
                <p className="text-xl font-black text-emerald-600">{result.correct}</p>
              </div>
              <div className="bg-red-500/10 rounded-2xl p-3">
                <p className="text-xs text-gray-500">پاسخ غلط</p>
                <p className="text-xl font-black text-red-500">{result.total - result.correct}</p>
              </div>
            </div>
          </div>
          {result.earnedXp ? (
  <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3 mb-5 text-center">
    <p className="text-xs text-gray-500">امتیاز کسب‌شده از این آزمون</p>
    <p className="text-xl font-black text-amber-500">+{result.earnedXp} XP 🏆</p>
  </div>
) : null}

          <div className="space-y-3 mt-4">
            <p className="text-sm font-black text-gray-900 dark:text-white">مرور پاسخ‌ها:</p>
            {(result.review || []).map((r: any, i: number) => (
              <div key={i} className="bg-gray-50 dark:bg-white/5 rounded-2xl p-3 border border-gray-200/70 dark:border-white/10">
                <p className="text-xs font-bold text-gray-900 dark:text-white mb-2">{i + 1}. {r.text}</p>
                <div className="space-y-1">
                  {r.options.map((opt: string, oi: number) => {
                    const isCorrect = oi === r.correct;
                    const isUser = oi === r.user;
                    return (
                      <div key={oi} className={'text-[11px] px-2 py-1 rounded-lg ' + (isCorrect ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-bold' : isUser ? 'bg-red-500/15 text-red-600 font-bold' : 'text-gray-500')}>
                        {opt} {isCorrect ? '✓' : isUser ? '✗ (پاسخ تو)' : ''}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <button onClick={() => { setResult(null); setTitle(''); setInfoText(''); setGeneratedQuestions([]); }} className="mt-5 w-full bg-[#E23636] hover:bg-red-700 text-white font-black py-3 rounded-2xl transition-colors">
            ساخت آزمون جدید
          </button>
        </motion.div>
      </div>
    );
  }

  if (activeExam) {
    const q = activeExam.questions[currentIdx];
    return (
      <div dir="rtl" className="max-w-2xl mx-auto p-4 pb-28 animate-in fade-in">
        <div className="flex items-center justify-between mb-4 bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl rounded-2xl p-3 border border-white/80 dark:border-white/10">
          <div>
            <p className="text-xs text-gray-500">{activeExam.subject}</p>
            <p className="text-sm font-black text-gray-900 dark:text-white">{activeExam.title}</p>
          </div>
          <div className="text-left">
            <p className="text-xs text-gray-500">سوال {currentIdx + 1} از {activeExam.questions.length}</p>
            {activeExam.timed && (
              <p className="text-sm font-black font-mono text-[#E23636] flex items-center gap-1 justify-end">
                <Timer size={14} /> {formatTimer(timeLeft)}
              </p>
            )}
          </div>
        </div>
        <div className="bg-white/85 dark:bg-[#16161c]/90 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-5 shadow-lg">
          <p className="text-sm md:text-base font-bold text-gray-900 dark:text-white leading-relaxed mb-4">{q.text}</p>
          <div className="space-y-2.5">
            {q.options.map((opt: string, idx: number) => {
              const selected = answers[currentIdx] === idx;
              return (
                <button key={idx} onClick={() => selectAnswer(idx)} className={'w-full text-right p-3.5 rounded-2xl border transition-all flex items-center gap-3 ' + (selected ? 'bg-[#E23636] text-white border-[#E23636] shadow-md shadow-[#E23636]/25' : 'bg-gray-50 dark:bg-white/5 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-white/10 hover:border-[#E23636]/40')}>
                  <span className={'w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ' + (selected ? 'bg-white text-[#E23636]' : 'bg-gray-200 dark:bg-white/10')}>{['۱', '۲', '۳', '۴'][idx]}</span>
                  <span className="text-sm font-medium">{opt}</span>
                </button>
              );
            })}
          </div>
          <div className="flex justify-between items-center mt-6 gap-2">
            <button onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))} disabled={currentIdx === 0} className="px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 font-bold text-xs disabled:opacity-40">سوال قبلی</button>
            {currentIdx < activeExam.questions.length - 1 ? (
              <button onClick={() => setCurrentIdx((i) => i + 1)} className="px-6 py-2.5 rounded-xl bg-[#0047BB] text-white font-bold text-xs flex items-center gap-1.5">سوال بعدی <ChevronLeft size={16} /></button>
            ) : (
              <button onClick={finishExam} className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center gap-1.5"><Check size={16} /> پایان و محاسبه نمره</button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="max-w-2xl mx-auto p-4 space-y-5 pb-28 animate-in fade-in duration-500">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center justify-center gap-2">
          <ListChecks className="text-[#E23636]" size={24} />
          آزمون هوشمند Spyra
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {isUni ? 'اطلاعات درسی‌ات را بده، خودمان آزمون می‌سازیم' : 'متن جزوه یا نکاتت را وارد کن تا آزمون بسازیم'}
        </p>
      </div>

      <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-1.5"><BookOpen size={16} className="text-[#E23636]" /> انتخاب درس</p>
          {subject && <span className="text-xs font-bold text-[#E23636] bg-[#E23636]/10 px-2.5 py-1 rounded-lg">{subject}</span>}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {availableSubjects.map((s: string) => (
            <button key={s} onClick={() => setSubject(s)} className={'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ' + (subject === s ? 'bg-[#E23636] text-white border-[#E23636] shadow-sm' : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-white/10')}>{s}</button>
          ))}
        </div>
      </div>

      <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm">
  <p className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-1.5 mb-2">
    <Wand2 size={16} className="text-[#E23636]" /> منبع سوالات
  </p>

  <div className="grid grid-cols-2 gap-2.5 mb-4">
    <button
      type="button"
      onClick={() => setSourceMode('pdf')}
      className={'p-3 rounded-2xl border text-right transition-all ' + (sourceMode === 'pdf'
        ? 'bg-[#E23636]/10 border-[#E23636] ring-1 ring-[#E23636]'
        : 'bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/10')}
    >
      <p className="font-black text-xs text-gray-900 dark:text-white flex items-center gap-1.5">
        <FileText size={15} className="text-[#E23636]" />
        از روی PDF یا جزوه
      </p>
      <p className="text-[10px] text-gray-500 mt-1">فقط از بخش درس انتخابی سوال می‌سازد</p>
    </button>

    <button
      type="button"
      onClick={() => setSourceMode('curriculum')}
      className={'p-3 rounded-2xl border text-right transition-all ' + (sourceMode === 'curriculum'
        ? 'bg-[#0047BB]/10 border-[#0047BB] ring-1 ring-[#0047BB]'
        : 'bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/10')}
    >
      <p className="font-black text-xs text-gray-900 dark:text-white flex items-center gap-1.5">
        <Sparkles size={15} className="text-[#0047BB]" />
        از کتاب درسی (بدون PDF)
      </p>
      <p className="text-[10px] text-gray-500 mt-1">AI از دانش کتاب‌های درسی سوال می‌سازد</p>
    </button>
  </div>

  <label className="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1">
    درس یا مبحث مورد نظر
  </label>
  <input
    type="text"
    value={lessonTopic}
    onChange={(e) => setLessonTopic(e.target.value)}
    placeholder={sourceMode === 'pdf' ? 'مثلاً: درس ۱ یا فصل ۲' : 'مثلاً: درس یک فیزیک یازدهم رشته ریاضی'}
    className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl p-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] mb-3"
  />

  {sourceMode === 'pdf' ? (
    <>
      <div className="mb-3">
        <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-[#E23636]/35 bg-[#E23636]/5 hover:bg-[#E23636]/10 transition-colors p-3.5 text-center">
          <input
            type="file"
            accept=".pdf,.txt,.md,.docx,image/*"
            onChange={handleFileUpload}
            disabled={isExtracting}
            className="hidden"
          />
          <div className="flex flex-col items-center gap-1.5 text-[#E23636]">
            {isExtracting ? <Loader2 size={24} className="animate-spin" /> : <UploadCloud size={24} />}
            <p className="text-xs font-black">
              {isExtracting ? 'در حال استخراج متن از PDF...' : 'آپلود فایل PDF,TXT,DOCX,عکس جزوه یا کتاب'}
            </p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400">
              {pdfName ? ('فایل: ' + pdfName) : 'کلیک کن تا PDF انتخاب شود (حداکثر ۲۰ مگابایت)'}
            </p>
          </div>
        </label>
      </div>

      <textarea
        value={infoText}
        onChange={(e) => setInfoText(e.target.value)}
        rows={5}
        placeholder="متن PDF اینجا قرار می‌گیرد؛ می‌توانی متن را دستی هم ویرایش یا اضافه کنی..."
        className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl p-3 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] leading-relaxed"
      />
    </>
  ) : (
    <div>
      <label className="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1">
        پایه و رشته (اختیاری - پیش‌فرض از پروفایل)
      </label>
      <input
      type="text"
        value={gradeMajorInput}
        onChange={(e) => setGradeMajorInput(e.target.value)}
        placeholder="مثلاً: یازدهم تجربی یا سوم ریاضی"
        className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl p-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636] mb-2"
      />
      <p className="text-[10px] text-gray-400 leading-relaxed">
        هوش مصنوعی بر اساس کتاب درسی رسمی ایران و این پایه/رشته سوال می‌سازد؛ بدون نیاز به PDF.
      </p>
    </div>
  )}

  <div className="flex gap-2 mt-3">
    <button
      onClick={handleGenerate}
      disabled={isGenerating || isExtracting}
      className="flex-1 bg-[#E23636] hover:bg-red-700 disabled:opacity-60 text-white font-black py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
    >
      {isGenerating ? <RefreshCw size={16} className="animate-spin" /> : <Sparkles size={16} />}
      {isGenerating ? 'در حال ساخت سوالات...' : 'تولید هوشمند سوالات'}
    </button>
    {generatedQuestions.length > 0 && (
      <button
        onClick={() => setGeneratedQuestions([])}
        className="px-4 bg-gray-200 dark:bg-white/10 text-gray-600 dark:text-gray-300 font-bold rounded-xl text-xs"
      >
        پاک کردن
      </button>
    )}
  </div>

  {generatedQuestions.length > 0 && (
    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10 space-y-2.5">
      <p className="text-xs font-black text-gray-900 dark:text-white flex items-center justify-between">
        <span>سوالات تولیدشده ({generatedQuestions.length} سوال)</span>
        <button onClick={handleGenerate} className="text-[#E23636] flex items-center gap-1 text-[11px]">
          <RefreshCw size={12} /> تولید مجدد
        </button>
      </p>
      {generatedQuestions.map((q, idx) => (
        <div key={q.id} className="bg-gray-50 dark:bg-white/5 rounded-2xl p-3 border border-gray-200/70 dark:border-white/10">
          <div className="flex items-start justify-between gap-2 mb-2">
            <p className="text-xs font-bold text-gray-900 dark:text-white leading-relaxed">{idx + 1}. {q.text}</p>
            <button onClick={() => removeGenerated(q.id)} className="text-red-500 p-1 shrink-0"><Trash2 size={14} /></button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {q.options.map((opt: string, oi: number) => (
              <span key={oi} className={'text-[11px] px-2 py-1 rounded-lg ' + (oi === q.correct ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-bold' : 'bg-white dark:bg-black/30 text-gray-600 dark:text-gray-300')}>{opt}</span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )}
</div>

      <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm">
        <p className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-1.5 mb-3"><Clock size={16} className="text-[#E23636]" /> نوع آزمون</p>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => setQuizType('educational')} className={'p-3 rounded-2xl border text-right transition-all ' + (quizType === 'educational' ? 'bg-[#E23636]/10 border-[#E23636] ring-1 ring-[#E23636]' : 'bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/10')}>
            <p className="font-black text-sm text-gray-900 dark:text-white">آموزشی</p>
            <p className="text-[11px] text-gray-500 mt-1">بدون زمان</p>
          </button>
          <button onClick={() => setQuizType('timed')} className={'p-3 rounded-2xl border text-right transition-all ' + (quizType === 'timed' ? 'bg-[#E23636]/10 border-[#E23636] ring-1 ring-[#E23636]' : 'bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/10')}>
            <p className="font-black text-sm text-gray-900 dark:text-white">زمان‌دار</p>
            <p className="text-[11px] text-gray-500 mt-1">مثل آزمون واقعی</p>
          </button>
        </div>
        {quizType === 'timed' && (
          <div className="mt-3 flex gap-2 flex-wrap">
            {[10, 15, 20, 30, 45, 60].map((d) => (
              <button key={d} onClick={() => setDuration(d)} className={'px-3 py-1.5 rounded-xl text-xs font-bold border ' + (duration === d ? 'bg-[#0047BB] text-white border-[#0047BB]' : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-white/10')}>{d} دقیقه</button>
            ))}
          </div>
        )}
      </div>
      <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm">
        <p className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-1.5 mb-1"><CalendarIcon size={16} className="text-[#E23636]" /> زمان برگزاری</p>
        <div className="grid grid-cols-2 gap-3 mt-2">
          <button onClick={() => setScheduleType('now')} className={'p-3 rounded-2xl border text-right transition-all ' + (scheduleType === 'now' ? 'bg-[#E23636]/10 border-[#E23636] ring-1 ring-[#E23636]' : 'bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/10')}>
            <p className="font-black text-sm text-gray-900 dark:text-white">همین حالا</p>
            <p className="text-[11px] text-gray-500 mt-1">شروع فوری</p>
          </button>
          <button onClick={() => setScheduleType('later')} className={'p-3 rounded-2xl border text-right transition-all ' + (scheduleType === 'later' ? 'bg-[#E23636]/10 border-[#E23636] ring-1 ring-[#E23636]' : 'bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/10')}>
            <p className="font-black text-sm text-gray-900 dark:text-white">برای بعد</p>
            <p className="text-[11px] text-gray-500 mt-1">ثبت در تقویم</p>
          </button>
        </div>
        {scheduleType === 'later' && (
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div>
  <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">تاریخ (شمسی)</label>
  <div className="bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-1 text-gray-900 dark:text-white">
    <JalaliDateInput
      value={scheduleDate}
      onChange={(d: string) => setScheduleDate(d)}
    />
  </div>

            </div>
          </div>
        )}
      </div>

      <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm">
        <p className="text-sm font-black text-gray-900 dark:text-white mb-2">سطح سختی و تعداد سوال</p>
        <div className="flex gap-2 flex-wrap">
          {[
            { v: 'all', l: 'همه سطوح' },
            { v: 'آسان', l: 'آسان' },
            { v: 'متوسط', l: 'متوسط' },
            { v: 'دشوار', l: 'دشوار' }
          ].map((d) => (
            <button key={d.v} onClick={() => setDifficulty(d.v as any)} className={'px-3 py-1.5 rounded-xl text-xs font-bold border ' + (difficulty === d.v ? 'bg-[#E23636] text-white border-[#E23636]' : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-white/10')}>{d.l}</button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap mt-3">
          {[5, 10, 15, 20, 30].map((n) => (
            <button key={n} onClick={() => setQuestionCount(n)} className={'px-3 py-1.5 rounded-xl text-xs font-bold border ' + (questionCount === n ? 'bg-[#0047BB] text-white border-[#0047BB]' : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-white/10')}>{n} سوال</button>
          ))}
        </div>
      </div>

      <div className="bg-white/75 dark:bg-[#16161c]/80 backdrop-blur-xl border border-white/80 dark:border-white/10 rounded-[2rem] p-4 shadow-sm">
        <p className="text-sm font-black text-gray-900 dark:text-white mb-2">عنوان آزمون</p>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً: آزمون فصل اول ریاضی" className="w-full bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#E23636]" />
      </div>
      <button onClick={handleStart} className="w-full bg-gradient-to-l from-[#E23636] to-[#b91c1c] hover:opacity-95 text-white font-black py-4 rounded-2xl shadow-lg shadow-[#E23636]/30 flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
        {scheduleType === 'later' ? <Save size={20} /> : <Play size={20} />}
        {scheduleType === 'later' ? 'ثبت آزمون در تقویم' : 'شروع آزمون'}
      </button>
    </div>
  );
}