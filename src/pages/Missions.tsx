import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Plus, Check, Trash2, X, Zap, CheckCircle2 } from 'lucide-react';

export default function Missions() {
  const [missions, setMissions] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // استیت فرم
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('');
  const [tasks, setTasks] = useState<string[]>(['']);

  useEffect(() => {
    setMissions(JSON.parse(localStorage.getItem('db_missions') || '[]'));
  }, []);

  const saveMissions = (newMissions: any[]) => {
    setMissions(newMissions);
    localStorage.setItem('db_missions', JSON.stringify(newMissions));
  };

  const handleAddMission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !goal.trim()) return;

    const newMission = {
      id: Date.now().toString(),
      title,
      goal,
      tasks: tasks.filter(t => t.trim() !== '').map(t => ({ id: Date.now() + Math.random(), text: t, done: false })),
      createdAt: new Date().toISOString()
    };

    saveMissions([newMission, ...missions]);
    setIsModalOpen(false);
    setTitle('');
    setGoal('');
    setTasks(['']);
  };

  const handleToggleTask = (missionId: string, taskId: number) => {
    const updated = missions.map(m => {
      if (m.id === missionId) {
        return {
          ...m,
          tasks: m.tasks.map((t: any) => t.id === taskId ? { ...t, done: !t.done } : t)
        };
      }
      return m;
    });
    saveMissions(updated);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('این عملیات حذف شود؟')) {
      saveMissions(missions.filter(m => m.id !== id));
    }
  };

  // تابع محاسبه درصد پیشرفت
  const getProgress = (mission: any) => {
    if (mission.tasks.length === 0) return 0;
    const done = mission.tasks.filter((t: any) => t.done).length;
    return Math.round((done / mission.tasks.length) * 100);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-24 relative z-10">
      
      {/* هدر */}
      <div className="bg-gradient-to-l from-red-600 to-red-900 p-8 rounded-3xl shadow-xl shadow-red-500/20 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent bg-[length:20px_20px]"></div>
        <h1 className="text-3xl font-black mb-2 flex items-center gap-3 relative z-10">
          <Target className="text-red-300" size={32} /> عملیات‌های S p y r a
        </h1>
        <p className="text-red-100 text-sm relative z-10">اهداف بزرگت رو به مأموریت‌های کوچیک و قابل انجام تبدیل کن.</p>
      </div>

      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">لیست مأموریت‌ها</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-red-500/30 flex items-center gap-2 transition-all"
        >
          <Plus size={20} /> عملیات جدید
        </button>
      </div>

      {/* لیست عملیات‌ها */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {missions.length > 0 ? (
          missions.map((mission) => {
            const progress = getProgress(mission);
            return (
              <motion.div 
                key={mission.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/70 dark:bg-[#0a0a0a]/80 backdrop-blur-md p-6 rounded-3xl border border-gray-200 dark:border-white/10 shadow-sm relative overflow-hidden"
                >
                {/* نوار پیشرفت بالا */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gray-200 dark:bg-gray-800">
                  <div 
                    className="h-full bg-gradient-to-r from-red-500 to-orange-500 transition-all duration-500" 
                    style={{ width: progress + '%' }}
                  ></div>
                </div>

                <div className="flex justify-between items-start mb-4 mt-2">
                  <div>
                    <h3 className="text-lg font-black text-gray-800 dark:text-white mb-1">{mission.title}</h3>
                    <p className="text-sm text-gray-500 flex items-center gap-1"><Target size={14} className="text-red-500"/> {mission.goal}</p>
                  </div>
                  <button onClick={() => handleDelete(mission.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1"><Trash2 size={18} /></button>
                </div>

                {/* مأموریت‌های کوچک */}
                <div className="space-y-2 mb-4">
                  {mission.tasks.map((task: any) => (
                    <div 
                      key={task.id} 
                      onClick={() => handleToggleTask(mission.id, task.id)}
                      className={'flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ' + (task.done ? 'bg-green-50 dark:bg-green-900/20 text-gray-400 line-through' : 'bg-gray-50 dark:bg-white/5 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10')}
                    >
                      <div className={'w-5 h-5 rounded-md flex items-center justify-center border-2 transition-colors ' + (task.done ? 'bg-green-500 border-green-500' : 'border-gray-300 dark:border-gray-600')}>
                        {task.done && <Check size={14} className="text-white" />}
                      </div>
                      <span className="text-sm font-medium">{task.text}</span>
                    </div>
                  ))}
                </div>

                {/* وضعیت پیشرفت */}
                <div className="flex justify-between items-center text-xs font-bold text-gray-500 dark:text-gray-400 mt-4 border-t border-gray-100 dark:border-white/5 pt-3">
                  <span>{progress}% تکمیل شده</span>
                  {progress === 100 && <span className="text-green-500 flex items-center gap-1"><CheckCircle2 size={14} /> عملیات موفق!</span>}
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="col-span-full text-center py-16 bg-white/50 dark:bg-white/5 rounded-3xl border border-dashed border-gray-300 dark:border-white/10">
            <Target size={48} className="mx-auto text-gray-300 dark:text-gray-700 mb-4" />
            <p className="text-gray-500 font-medium">هنوز هیچ عملیاتی تعریف نکردی.</p>
            <p className="text-sm text-gray-400 mt-1">با دکمه «عملیات جدید» شروع کن!</p>
          </div>
        )}
      </div>

      {/* مودال ساخت عملیات */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-white dark:bg-[#111] p-6 rounded-3xl w-full max-w-md border border-white/10 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <button onClick={() => setIsModalOpen(false)} className="absolute top-4 left-4 text-gray-400 hover:text-red-500"><X size={24} /></button>
              <h3 className="text-xl font-bold mb-6 text-gray-800 dark:text-white flex items-center gap-2"><Zap className="text-red-500"/> عملیات جدید</h3>
              <form onSubmit={handleAddMission} className="space-y-4">
                <div>
                  <label className="block text-sm mb-1 text-gray-500">اسم عملیات (مثلاً: فتح ریاضی)</label>
                  <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-xl p-3 focus:border-red-500 outline-none text-gray-800 dark:text-white" placeholder="..." />
                </div>
                <div>
                  <label className="block text-sm mb-1 text-gray-500">هدف اصلی</label>
                  <input type="text" required value={goal} onChange={e => setGoal(e.target.value)} className="w-full bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-xl p-3 focus:border-red-500 outline-none text-gray-800 dark:text-white" placeholder="مثلاً: گرفتن نمره ۲۰ در امتحان" />
                </div>
                
                <div>
                  <label className="block text-sm mb-1 text-gray-500">مأموریت‌های کوچک (قدم به قدم)</label>
                  {tasks.map((task, idx) => (
                    <input 
                      key={idx}
                      type="text" 
                      value={task} 
                      onChange={e => {
                        const newTasks = [...tasks];
                        newTasks[idx] = e.target.value;
                        setTasks(newTasks);
                      }} 
                      className="w-full bg-gray-50 dark:bg-black/50 border border-gray-200 dark:border-white/10 rounded-xl p-3 mb-2 focus:border-red-500 outline-none text-gray-800 dark:text-white" 
                      placeholder={'قدم ' + (idx + 1)} 
                    />
                  ))}
                  <button type="button" onClick={() => setTasks([...tasks, ''])} className="text-sm text-red-500 font-bold hover:underline">+ افزودن قدم جدید</button>
                </div>

                <button type="submit" className="w-full bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 transition-colors mt-4">شروع عملیات</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}