import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Star, Trash2, X, FileText, Image as ImageIcon,
  Camera, Paperclip, Link2, ChevronLeft, ChevronRight
} from 'lucide-react';

// ---------- انواع ----------
type NFile = { id: string; name: string; type: string; size: number; starred?: boolean; pages?: number[]; blob?: Blob };
type ExamRef = { key: string; title: string; date?: string };
type Note = {
  id: string; title: string; course?: string; body?: string; starred?: boolean;
  files: NFile[]; exam?: ExamRef | null; updated: number; desc?: string;
};
type ExamOpt = { key: string; title: string; sub?: string; date?: string };

const NOTES_KEY = 'db_uni_notes';
const MAX_MB = 25;
const INP = 'w-full bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none text-gray-800 dark:text-white';
const BOX = 'bg-white/70 dark:bg-[#0a0a0a]/70 backdrop-blur-md rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm';

// ---------- ذخیره‌ی فایل‌ها در IndexedDB (جا برای PDF و عکس‌های بزرگ) ----------
const openDB = (): Promise<IDBDatabase> =>
  new Promise((res, rej) => {
    const r = indexedDB.open('sherpider_notes', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
const idb = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction('files', mode);
    const rq = fn(tx.objectStore('files'));
    tx.oncomplete = () => res(rq.result);
    tx.onerror = () => rej(tx.error);
  });
};
const putFile = (id: string, b: Blob) => idb('readwrite', s => s.put(b, id));
const getFile = (id: string) => idb<Blob | undefined>('readonly', s => s.get(id) as IDBRequest<Blob | undefined>);
const delFile = (id: string) => idb('readwrite', s => s.delete(id));

// ---------- ابزارها ----------
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const toEn = (s: string) => s.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const norm = (s: unknown) => toEn(String(s ?? '')).replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLowerCase();
const readList = (k: string): any[] => {
  try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
};
const stripFile = (f: NFile): NFile => ({ id: f.id, name: f.name, type: f.type, size: f.size, starred: f.starred, pages: f.pages });
const isImg = (f: NFile) => f.type.startsWith('image/');
const sizeTxt = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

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
const daysLeft = (s?: string): number | null => {
  if (!s) return null;
  const m = toEn(s).match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (!m || +m[1] < 1300 || +m[1] > 1500) return null;
  const t = jalaliToGregorian(+m[1], +m[2], +m[3]);
  const n = new Date();
  return Math.round((t.getTime() - new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()) / 86400000);
};

// کم‌حجم کردن عکس قبل از ذخیره
const compressImage = (file: File): Promise<Blob> =>
  new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      const ctx = c.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); return resolve(file); }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => { URL.revokeObjectURL(url); resolve(b && b.size < file.size ? b : file); }, 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });

const loadExams = (): ExamOpt[] => [
  ...readList('db_uni_exams').map(e => ({ key: 'uni:' + e.id, title: String(e.title || ''), sub: e.course, date: e.date })),
  ...readList('db_exams').map(e => ({ key: 'hs:' + (e.id ?? e.title), title: String(e.title || ''), sub: e.subject, date: e.date })),
];

const DaysChip = ({ date }: { date?: string }) => {
  const d = daysLeft(date);
  if (d === null) return null;
  const cls = d < 0 ? 'bg-gray-100 text-gray-500' : d <= 3 ? 'bg-red-100 text-red-600' : d <= 7 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700';
  return <span className={'text-[11px] px-2 py-0.5 rounded-md font-bold ' + cls}>{d < 0 ? 'گذشته' : d === 0 ? 'امروز' : d + ' روز مانده'}</span>;
};

// ---------- کامپوننت اصلی ----------
export default function NotesHub() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [allExams, setAllExams] = useState<ExamOpt[]>([]);
  const [q, setQ] = useState('');
  const [courseF, setCourseF] = useState('');
  const [examF, setExamF] = useState('');
  const [onlyStar, setOnlyStar] = useState(false);

  const [draft, setDraft] = useState<Note | null>(null);
  const [original, setOriginal] = useState<Note | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [pageIn, setPageIn] = useState<Record<string, string>>({});
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNotes(readList(NOTES_KEY).map((n: any) => ({
      ...n,
      files: Array.isArray(n.files) ? n.files : [],
      body: n.body ?? n.desc ?? '',
      updated: Number(n.updated) || Number(n.id) || 0,
    })));
    setAllExams(loadExams());
    try { (navigator as any).storage?.persist?.(); } catch (e) {}
  }, []);

  const persist = (list: Note[]) => {
    localStorage.setItem(NOTES_KEY, JSON.stringify(list.map(n => ({ ...n, files: n.files.map(stripFile) }))));
    setNotes(list);
  };

  // ----- باز و بسته کردن ویرایشگر -----
  const closeEditor = () => {
    Object.values(urls).forEach(u => URL.revokeObjectURL(u));
    setUrls({}); setDraft(null); setOriginal(null); setLightbox(null); setPageIn({});
  };
  const openNew = () => {
    setAllExams(loadExams());
    setOriginal(null);
    setDraft({ id: Date.now().toString(), title: '', course: courseF || '', body: '', starred: false, files: [], exam: null, updated: Date.now() });
  };
  const openEdit = (n: Note) => {
    setAllExams(loadExams());
    setOriginal(n);
    setDraft({ ...n, files: n.files.map(f => ({ ...f })) });
    n.files.forEach(f => {
      getFile(f.id).then(b => { if (b) setUrls(p => ({ ...p, [f.id]: URL.createObjectURL(b) })); }).catch(() => {});
    });
  };
  const upd = (patch: Partial<Note>) => setDraft(d => (d ? { ...d, ...patch } : d));
  const updFile = (id: string, patch: Partial<NFile>) => setDraft(d => (d ? { ...d, files: d.files.map(f => (f.id === id ? { ...f, ...patch } : f)) } : d));

  // ----- فایل‌ها -----
  const addFiles = async (list: FileList | null) => {
    if (!list || !draft) return;
    setBusy(true);
    const added: NFile[] = [];
    for (const file of Array.from(list)) {
      const pdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!pdf && !file.type.startsWith('image/')) { window.alert('فقط PDF و عکس پشتیبانی می‌شه: ' + file.name); continue; }
      if (file.size > MAX_MB * 1048576) { window.alert(file.name + ' بزرگ‌تر از ' + MAX_MB + ' مگابایته.'); continue; }
      const blob = pdf ? file : await compressImage(file);
      const f: NFile = { id: uid(), name: file.name, type: pdf ? 'application/pdf' : blob.type || 'image/jpeg', size: blob.size, blob };
      setUrls(p => ({ ...p, [f.id]: URL.createObjectURL(blob) }));
      added.push(f);
    }
    setDraft(d => (d ? { ...d, files: [...d.files, ...added] } : d));
    setBusy(false);
  };
  const removeFile = (id: string) => setDraft(d => (d ? { ...d, files: d.files.filter(f => f.id !== id) } : d));
  const openPdf = (f: NFile, page?: number) => {
    const u = urls[f.id];
    if (u) window.open(page ? u + '#page=' + page : u, '_blank');
  };
  const addPage = (f: NFile) => {
    const n = parseInt(toEn(pageIn[f.id] || ''), 10);
    if (!n || n < 1) return;
    updFile(f.id, { pages: Array.from(new Set([...(f.pages || []), n])).sort((a, b) => a - b) });
    setPageIn(p => ({ ...p, [f.id]: '' }));
  };

  // ----- ذخیره و حذف -----
  const saveDraft = async () => {
    if (!draft) return;
    const title = draft.title.trim() || (draft.files[0] ? draft.files[0].name : '');
    if (!title) { window.alert('یه عنوان برای جزوه بنویس.'); return; }
    setBusy(true);
    try {
      for (const f of draft.files) if (f.blob) await putFile(f.id, f.blob);
      const keep = new Set(draft.files.map(f => f.id));
      for (const f of original?.files || []) if (!keep.has(f.id)) await delFile(f.id);
    } catch (e) {
      window.alert('ذخیره‌ی فایل‌ها ناموفق بود. شاید حافظه‌ی دستگاه پر باشه.');
      setBusy(false);
      return;
    }
    const saved: Note = { ...draft, title, course: (draft.course || '').trim(), updated: Date.now(), files: draft.files.map(stripFile) };
    persist(original ? notes.map(n => (n.id === saved.id ? saved : n)) : [saved, ...notes]);
    setBusy(false);
    closeEditor();
  };
  const deleteNote = async (n: Note) => {
    if (!window.confirm('این جزوه و فایل‌هاش حذف بشه؟')) return;
    for (const f of n.files) { try { await delFile(f.id); } catch (e) {} }
    persist(notes.filter(x => x.id !== n.id));
    if (draft?.id === n.id) closeEditor();
  };
  const toggleStar = (n: Note) => persist(notes.map(x => (x.id === n.id ? { ...x, starred: !x.starred } : x)));

  // ----- فیلتر و جست‌وجو -----
  const courses = useMemo(() => Array.from(new Set(notes.map(n => (n.course || '').trim()).filter(Boolean))), [notes]);
  const linkedExams = useMemo(() => {
    const m = new Map<string, string>();
    notes.forEach(n => { if (n.exam) m.set(n.exam.key, n.exam.title); });
    return Array.from(m.entries());
  }, [notes]);
  const courseSuggest = useMemo(() => Array.from(new Set([...courses, ...readList('db_uni_courses').map(c => String(c.name || ''))].filter(Boolean))), [courses, draft]);

  const filtered = useMemo(() => {
    const nq = norm(q).trim();
    return notes
      .filter(n => {
        if (courseF && (n.course || '') !== courseF) return false;
        if (examF && n.exam?.key !== examF) return false;
        if (onlyStar && !(n.starred || n.files.some(f => f.starred || (f.pages && f.pages.length > 0)))) return false;
        if (!nq) return true;
        return norm([n.title, n.course, n.body, n.exam?.title, ...n.files.map(f => f.name)].join(' ')).includes(nq);
      })
      .sort((a, b) => Number(!!b.starred) - Number(!!a.starred) || b.updated - a.updated);
  }, [notes, q, courseF, examF, onlyStar]);

  const images = draft ? draft.files.filter(isImg) : [];
  const current = lightbox !== null ? images[lightbox] : undefined;

  return (
    <div className="space-y-4 mt-2">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">جزوه‌ها <span className="text-sm text-gray-400">({notes.length})</span></h2>
        <button onClick={openNew} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-500/30 flex items-center gap-2">
          <Plus size={20} /> جزوه‌ی جدید
        </button>
      </div>

      {/* جست‌وجو و فیلترها */}
      <div className="relative">
        <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="جست‌وجو در عنوان، درس و یادداشت‌ها..." className={INP + ' pr-10'} />
      </div>
      <p className="text-[11px] text-gray-400 -mt-2">جست‌وجو داخل متنِ PDF و عکس‌ها انجام نمی‌شه؛ فقط عنوان، درس، یادداشت و اسم فایل.</p>

      <div className="flex gap-2 overflow-x-auto hide-scrollbar items-center">
        <button onClick={() => setOnlyStar(!onlyStar)} className={'px-3 py-1.5 rounded-full text-sm whitespace-nowrap border flex items-center gap-1 ' + (onlyStar ? 'bg-yellow-400 text-black border-yellow-400' : 'text-gray-500 border-gray-200 dark:border-white/10')}>
          <Star size={14} /> مهم‌ها
        </button>
        {['', ...courses].map(c => (
          <button key={c || 'all'} onClick={() => setCourseF(c)} className={'px-4 py-1.5 rounded-full text-sm whitespace-nowrap border ' + (courseF === c ? 'bg-blue-600 text-white border-blue-600' : 'text-gray-500 border-gray-200 dark:border-white/10')}>
            {c || 'همه‌ی درس‌ها'}
          </button>
        ))}
      </div>
      {linkedExams.length > 0 && (
        <select value={examF} onChange={e => setExamF(e.target.value)} className={INP}>
          <option value="">جزوه‌های همه‌ی امتحان‌ها</option>
          {linkedExams.map(([k, t]) => <option key={k} value={k}>برای امتحان: {t}</option>)}
        </select>
      )}

      {/* لیست */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-10 bg-white/50 dark:bg-white/5 rounded-3xl border border-dashed border-gray-300 dark:border-white/10">
            <p className="text-gray-500">{notes.length === 0 ? 'هنوز جزوه‌ای نداری. با «جزوه‌ی جدید» شروع کن.' : 'چیزی پیدا نشد.'}</p>
          </div>
        )}
        {filtered.map(n => {
          const ex = n.exam ? allExams.find(e => e.key === n.exam!.key) : null;
          const imgs = n.files.filter(isImg).length;
          const pdfs = n.files.length - imgs;
          const marks = n.files.reduce((s, f) => s + (f.starred ? 1 : 0) + (f.pages ? f.pages.length : 0), 0);
          return (
            <div key={n.id} onClick={() => openEdit(n)} className={BOX + ' p-5 hover:border-purple-500/50 transition-all cursor-pointer'}>
              <div className="flex justify-between items-start mb-2">
                {n.course ? <span className="bg-purple-100 text-purple-600 text-xs px-2.5 py-1 rounded-md font-bold">{n.course}</span> : <span />}
                <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                  <button onClick={() => toggleStar(n)} className={'p-1 ' + (n.starred ? 'text-yellow-400' : 'text-gray-400')}><Star size={18} fill={n.starred ? 'currentColor' : 'none'} /></button>
                  <button onClick={() => deleteNote(n)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={18} /></button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1">{n.title}</h3>
              {n.body && <p className="text-sm text-gray-500 line-clamp-2 mb-2">{n.body}</p>}
              <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                {imgs > 0 && <span className="flex items-center gap-1"><ImageIcon size={14} /> {imgs}</span>}
                {pdfs > 0 && <span className="flex items-center gap-1"><FileText size={14} /> {pdfs}</span>}
                {marks > 0 && <span className="flex items-center gap-1 text-yellow-500"><Star size={14} /> {marks} علامت</span>}
              </div>
              {n.exam && (
                <div className="mt-3 flex items-center justify-between bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 text-xs p-2 rounded-lg">
                  <span className="flex items-center gap-1"><Link2 size={13} /> {n.exam.title}</span>
                  <DaysChip date={ex ? ex.date : n.exam.date} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ویرایشگر */}
      <AnimatePresence>
        {draft && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ y: 40 }} animate={{ y: 0 }} className="bg-white dark:bg-[#111] p-5 rounded-t-3xl sm:rounded-3xl w-full max-w-lg border border-white/10 shadow-2xl relative max-h-[92vh] overflow-y-auto space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white">{original ? 'ویرایش جزوه' : 'جزوه‌ی جدید'}</h3>
                <div className="flex items-center gap-2">
                  <button onClick={() => upd({ starred: !draft.starred })} className={draft.starred ? 'text-yellow-400' : 'text-gray-400'}><Star size={22} fill={draft.starred ? 'currentColor' : 'none'} /></button>
                  <button onClick={closeEditor} className="text-gray-400 hover:text-red-500"><X size={24} /></button>
                </div>
              </div>

              <div><label className="block text-sm mb-1 text-gray-500">عنوان</label>
                <input value={draft.title} onChange={e => upd({ title: e.target.value })} className={INP} placeholder="مثلاً: فصل ۲ ریاضی" /></div>

              <div><label className="block text-sm mb-1 text-gray-500">درس</label>
                <input list="notes-courses" value={draft.course || ''} onChange={e => upd({ course: e.target.value })} className={INP} placeholder="نام درس..." />
                <datalist id="notes-courses">{courseSuggest.map(c => <option key={c} value={c} />)}</datalist></div>

              <div><label className="block text-sm mb-1 text-gray-500">مربوط به امتحان</label>
                <select value={draft.exam?.key || ''} onChange={e => { const o = allExams.find(x => x.key === e.target.value); upd({ exam: o ? { key: o.key, title: o.title, date: o.date } : null }); }} className={INP}>
                  <option value="">بدون امتحان</option>
                  {allExams.map(o => <option key={o.key} value={o.key}>{o.title}{o.sub ? ' - ' + o.sub : ''}{o.date ? ' (' + o.date + ')' : ''}</option>)}
                </select>
                {allExams.length === 0 && <p className="text-[11px] text-gray-400 mt-1">اول از بخش امتحانات یه امتحان ثبت کن تا اینجا بیاد.</p>}</div>

              <div><label className="block text-sm mb-1 text-gray-500">یادداشت</label>
                <textarea rows={6} value={draft.body || ''} onChange={e => upd({ body: e.target.value })} className={INP} placeholder="نکته‌ها و خلاصه‌ی درس رو اینجا بنویس..." /></div>

              <div>
                <label className="block text-sm mb-2 text-gray-500">فایل‌ها (PDF و عکس)</label>
                <div className="flex gap-2">
                  <label className="flex-1 flex items-center justify-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl py-3 font-bold cursor-pointer">
                    <Camera size={18} /> عکس بگیر
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
                  </label>
                  <label className="flex-1 flex items-center justify-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl py-3 font-bold cursor-pointer">
                    <Paperclip size={18} /> انتخاب فایل
                    <input type="file" accept="application/pdf,image/*" multiple className="hidden" onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
                  </label>
                </div>

                <div className="space-y-2 mt-3">
                  {draft.files.map(f => (
                    <div key={f.id} className="bg-gray-50 dark:bg-white/5 rounded-xl p-3">
                      <div className="flex items-center gap-3">
                        {isImg(f) && urls[f.id] ? (
                          <img src={urls[f.id]} alt="" onClick={() => setLightbox(images.findIndex(i => i.id === f.id))} className="w-14 h-14 rounded-lg object-cover cursor-pointer" />
                        ) : (
                          <div onClick={() => !isImg(f) && openPdf(f)} className="w-14 h-14 rounded-lg bg-red-100 text-red-500 flex items-center justify-center cursor-pointer"><FileText size={26} /></div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-gray-800 dark:text-white truncate">{f.name}</p>
                          <p className="text-xs text-gray-500">{isImg(f) ? 'عکس' : 'PDF'} · {sizeTxt(f.size)}</p>
                        </div>
                        <button onClick={() => updFile(f.id, { starred: !f.starred })} className={f.starred ? 'text-yellow-400' : 'text-gray-400'}><Star size={20} fill={f.starred ? 'currentColor' : 'none'} /></button>
                        <button onClick={() => removeFile(f.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={18} /></button>
                      </div>
                      {!isImg(f) && (
                        <div className="mt-3">
                          <div className="flex flex-wrap gap-2 mb-2">
                            {(f.pages || []).map(p => (
                              <span key={p} className="bg-yellow-100 text-yellow-700 text-xs px-2 py-1 rounded-md flex items-center gap-1">
                                <button onClick={() => openPdf(f, p)}>صفحه {p}</button>
                                <button onClick={() => updFile(f.id, { pages: (f.pages || []).filter(x => x !== p) })}><X size={12} /></button>
                              </span>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <input type="number" min="1" placeholder="شماره‌ی صفحه‌ی مهم" value={pageIn[f.id] || ''} onChange={e => setPageIn(p => ({ ...p, [f.id]: e.target.value }))} className={INP + ' !p-2 text-sm'} />
                            <button onClick={() => addPage(f)} className="bg-yellow-400 text-black font-bold px-4 rounded-xl text-sm whitespace-nowrap">علامت بزن</button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                {original && <button onClick={() => deleteNote(original)} className="px-4 py-3 rounded-xl bg-red-50 text-red-500 font-bold">حذف</button>}
                <button onClick={saveDraft} disabled={busy} className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 disabled:opacity-50">{busy ? 'صبر کن...' : 'ذخیره'}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* نمایش بزرگ عکس */}
      {lightbox !== null && current && urls[current.id] && (
        <div className="fixed inset-0 z-[110] bg-black/95 flex items-center justify-center">
          <button onClick={() => setLightbox(null)} className="absolute top-4 left-4 text-white p-2"><X size={28} /></button>
          <button onClick={() => updFile(current.id, { starred: !current.starred })} className={'absolute top-4 right-4 p-2 ' + (current.starred ? 'text-yellow-400' : 'text-white')}>
            <Star size={28} fill={current.starred ? 'currentColor' : 'none'} />
          </button>
          <img src={urls[current.id]} alt="" className="max-w-full max-h-full object-contain" />
          {lightbox > 0 && <button onClick={() => setLightbox(lightbox - 1)} className="absolute right-2 text-white p-3 bg-white/10 rounded-full"><ChevronRight size={28} /></button>}
          {lightbox < images.length - 1 && <button onClick={() => setLightbox(lightbox + 1)} className="absolute left-2 text-white p-3 bg-white/10 rounded-full"><ChevronLeft size={28} /></button>}
          <p className="absolute bottom-6 text-white/70 text-sm">{lightbox + 1} از {images.length}</p>
        </div>
      )}
    </div>
  );
}
