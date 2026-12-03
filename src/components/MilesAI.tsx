import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, X, Bot, Volume2, VolumeX, 
  Plus, Mic, PenSquare, ChevronDown, Zap, BarChart2, 
  CalendarDays, CheckSquare, Target 
} from 'lucide-react';
import { miles, getQuickReplies } from '../lib/miles/engine';

export default function MilesAI({ user, onNavigate, onClose }: { user?: any, onNavigate?: (page: string) => void, onClose?: () => void }) {
  const storeKey = 'miles_chat_' + (user?.id || 'guest');
  
  const greeting = () => [
    { id: 1, text: 'سلام ' + (user?.name || 'دوست من') + '! من مایلز هستم، دستیار هوشمند تو. چطور می‌تونم امروز کمکت کنم؟', sender: 'ai' },
  ];

  const [messages, setMessages] = useState<any[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (e) {}
    return greeting();
  });
  
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [quickReplies, setQuickReplies] = useState<string[]>(getQuickReplies(user));

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isListening, setIsListening] = useState(false);
const inputRef = useRef<HTMLInputElement>(null);

// تابع فعال‌سازی میکروفون
const startListening = () => {
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert('مرورگر شما از میکروفون پشتیبانی نمی‌کند. لطفاً از Chrome استفاده کنید.');
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = 'fa-IR';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => setIsListening(true);
  
  recognition.onresult = (event: any) => {
    const transcript = event.results[0][0].transcript;
    setInput(transcript);
    setIsListening(false);
  };

  recognition.onerror = () => setIsListening(false);
  recognition.onend = () => setIsListening(false);

  recognition.start();
};

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    try { localStorage.setItem(storeKey, JSON.stringify(messages.slice(-60))); } catch (e) {}
  }, [messages]);

  const handleSend = async (text: string) => {
    if (!text.trim() || isTyping) return;

    const history = messages
      .filter(m => m.id !== 1 && !m.err)
      .map(m => ({ role: (m.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant', content: m.text }));

    setMessages(prev => [...prev, { id: Date.now(), text, sender: 'user' }]);
    setInput('');
    setIsTyping(true);
    setQuickReplies([]);

    try {
      const response = await miles.reply(text, user?.name, history, user);
      setMessages(prev => [...prev, { id: Date.now() + 1, text: response.text, sender: 'ai' }]);
      if (response.quickReplies && response.quickReplies.length > 0) setQuickReplies(response.quickReplies);
    } catch (error) {
      setMessages(prev => [...prev, { id: Date.now() + 1, text: 'ارتباط با مغز مایلز برقرار نشد. لطفاً دوباره تلاش کن.', sender: 'ai', err: true }]);
    }
    setIsTyping(false);
  };

  const clearChat = () => {
    if (window.confirm('گفتگو پاک شود؟')) {
      setMessages(greeting());
      setQuickReplies(getQuickReplies(user));
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  const handleQuickReply = (reply: string) => {
    if (reply === 'شروع تایمر' && onNavigate) onNavigate('timer');
    else if (reply === 'تکالیفم' && onNavigate) onNavigate('homework');
    else if (reply === 'امتحاناتم' && onNavigate) onNavigate('exams');
    else if (reply === 'تست بزن' && onNavigate) onNavigate('quizzes');
    else if (reply === 'آمار من' && onNavigate) onNavigate('stats');
    else handleSend(reply);
  };

  const isNewChat = messages.length <= 1;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-[#050505] text-white overflow-hidden animate-in fade-in">
      
      {/* هدر بالا */}
      <header className="flex items-center justify-between p-4 border-b border-white/5 bg-[#0a0a0a] z-20">
        <div className="flex items-center gap-3">
          <button onClick={() => onClose?.()} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} className="text-gray-400" />
          </button>
          <div>
            <h2 className="font-bold text-lg flex items-center gap-2">
  مایلز (Miles) <span className="text-red-500 text-[10px] bg-red-500/10 px-1.5 py-0.5 rounded">AI</span>
</h2>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              مدل سبک <ChevronDown size={12} />
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <button onClick={clearChat} className="p-2 hover:bg-white/10 rounded-full transition-colors" title="گفتگوی جدید">
            <PenSquare size={20} className="text-gray-400" />
          </button>
          <button onClick={() => setIsMuted(!isMuted)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            {isMuted ? <VolumeX size={20} className="text-gray-400" /> : <Volume2 size={20} className="text-gray-400" />}
          </button>
        </div>
      </header>

      {/* بدنه اصلی */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col relative custom-scrollbar">
        
        {/* حالت خوش‌آمدگویی */}
        {isNewChat && (
          <div className="flex-1 flex flex-col items-center justify-center text-center mt-4">
            <div className="relative w-32 h-32 mb-8 flex items-center justify-center">
              <div className="absolute inset-0 bg-red-500/20 rounded-full blur-2xl animate-pulse"></div>
              <div className="absolute inset-2 border border-red-500/30 rounded-full animate-[spin_4s_linear_infinite]"></div>
              <div className="w-20 h-20 bg-gradient-to-br from-red-600 to-red-900 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(226,54,54,0.5)] z-10">
                <Bot size={40} className="text-white" />
              </div>
            </div>
            
            <h1 className="text-2xl md:text-3xl font-black mb-2 text-white">سلام {user?.name || 'دوست من'}!</h1>
            <p className="text-gray-400 mb-8 text-sm md:text-base">حال نداری تایپ کنی؟ ویس بده یا یکی از دستورات زیر رو انتخاب کن.</p>
          </div>
        )}

        {/* لیست پیام‌ها */}
        <div className="space-y-6 max-w-3xl mx-auto w-full">
          <AnimatePresence>
            {!isNewChat && messages.map(msg => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3 }}
                className={'flex ' + (msg.sender === 'user' ? 'justify-end' : 'justify-start')}
              >
                <div className={'max-w-[85%] md:max-w-[75%] p-4 rounded-2xl text-sm md:text-base leading-relaxed shadow-sm whitespace-pre-wrap ' + (msg.sender === 'user' ? 'bg-gradient-to-br from-red-600 to-red-700 text-white rounded-br-sm' : 'bg-[#1a1a1a] border border-white/5 text-gray-200 rounded-bl-sm')}>
                  {msg.text}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
              <div className="bg-[#1a1a1a] border border-white/5 p-4 rounded-2xl rounded-bl-sm flex gap-1 items-center">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* بخش پایین */}
      <div className="p-4 pb-6 max-w-3xl mx-auto w-full z-20">
        
        {/* دکمه‌های پیشنهادی */}
{quickReplies.length > 0 && !isTyping && (
  <div className="flex flex-wrap gap-2 mb-4 justify-center">
    {quickReplies.map((reply, idx) => {
      let Icon = Zap;
      if (reply.includes('آمار') || reply.includes('عملکرد')) Icon = BarChart2;
      if (reply.includes('برنامه')) Icon = CalendarDays;
      if (reply.includes('تست') || reply.includes('آزمون')) Icon = CheckSquare;
      if (reply.includes('ضعف') || reply.includes('درس')) Icon = Target;

      return (
        <button
          key={idx}
          onClick={() => handleQuickReply(reply)}
          className="flex items-center gap-2 bg-[#111] hover:bg-[#1a1a1a] text-gray-300 border border-white/10 px-4 py-2 rounded-full text-xs md:text-sm transition-all"
        >
          <Icon size={16} className="text-red-400" /> {reply}
        </button>
      );
    })}
  </div>
)}

        {/* باکس تایپ */}
<form onSubmit={onSubmit} className="relative">
  <div className="bg-[#111] border border-white/10 rounded-[2rem] p-2 flex items-center gap-2 shadow-lg">
    
    {/* دکمه افزودن (فوکوس روی تایپ) */}
    <button 
      type="button" 
      onClick={() => inputRef.current?.focus()}
      className="w-10 h-10 flex items-center justify-center bg-[#1a1a1a] text-gray-400 rounded-full hover:text-white transition-colors"
    >
      <Plus size={20} />
    </button>
    
    {/* دکمه دستورات (ارسال سوال پیش‌فرض) */}
    <button 
      type="button" 
      onClick={() => handleSend('چه کارهایی می‌تونی برام انجام بدی؟')}
      className="hidden md:flex items-center gap-1 bg-transparent text-red-400 px-3 py-2 rounded-full text-sm font-medium hover:bg-white/5 transition-colors"
    >
      <Zap size={16} /> دستورات
    </button>

    {/* فیلد تایپ */}
    <input
      ref={inputRef}
      type="text"
      value={input}
      onChange={e => setInput(e.target.value)}
      placeholder={isListening ? 'در حال ضبط صدای شما...' : 'هر سوالی داری بپرس...'}
      className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none text-sm px-2"
    />

    {/* دکمه میکروفون یا ارسال */}
    {input.trim() ? (
      <button type="submit" disabled={isTyping} className="w-10 h-10 flex items-center justify-center bg-gradient-to-r from-red-600 to-red-800 text-white rounded-full shadow-lg shadow-red-500/30 transition-all hover:scale-105 disabled:opacity-50">
        <Send size={18} className="ml-1" />
      </button>
    ) : (
      <button 
        type="button" 
        onClick={startListening}
        className={"w-10 h-10 flex items-center justify-center rounded-full transition-colors " + (isListening ? "bg-red-500 text-white animate-pulse" : "bg-red-500/10 text-red-400 hover:bg-red-500/20")}
      >
        <Mic size={20} />
      </button>
    )}
  </div>
</form>
      </div>
    </div>
  );
}
          
          