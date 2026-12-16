import { useState, useEffect, useRef } from 'react';
import { Users, Plus, LogIn, Copy, Clock, GraduationCap, BookOpen, Check, LogOut, RefreshCw, Send, ShieldAlert, X, Trash2, UserMinus, FileText, UploadCloud, Download, ImageIcon } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { toast } from 'sonner';

export default function StudyGroups({ user }: { user?: any }) {
  const [activeTab, setActiveTab] = useState('myGroup');
  const [groupName, setGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  
  const [myGroup, setMyGroup] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [pendingMembers, setPendingMembers] = useState<any[]>([]); 
  const [isLoading, setIsLoading] = useState(false);

  const [notes, setNotes] = useState<any[]>([]);
const [isUploading, setIsUploading] = useState(false);

  // استیت‌های چت
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isUni = user?.grade?.includes('دانشگاه') || user?.level?.includes('دانشگاه') || false;
  const userId = user?.id || JSON.parse(localStorage.getItem('currentUser') || '{}').id || 'test-user-123';
  
  const currentUserObj = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const userName = 
    user?.name || user?.full_name || user?.username || 
    user?.user_metadata?.name || user?.user_metadata?.username ||
    currentUserObj?.name || currentUserObj?.username || 
    currentUserObj?.user_metadata?.name || 'کاربر اسپایرا';

  const fetchMyGroup = async () => {
    setIsLoading(true);
    const { data: memberData } = await supabase
      .from('group_members')
      .select('group_id, groups(*)')
      .eq('user_id', userId)
      .eq('status', 'approved')
      .limit(1);

    if (memberData && memberData.length > 0) {
      const groupData: any = memberData[0].groups;
      const groupInfo = Array.isArray(groupData) ? groupData[0] : groupData; 

      if (groupInfo) {
        setMyGroup(groupInfo);
        
        const { data: allMembers } = await supabase.from('group_members').select('*').eq('group_id', groupInfo.id).eq('status', 'approved');
        if (allMembers) setMembers(allMembers);

        if (groupInfo.owner_id === userId) {
          const { data: pendings } = await supabase.from('group_members').select('*').eq('group_id', groupInfo.id).eq('status', 'pending');
          if (pendings) setPendingMembers(pendings);
        }
      } else { setMyGroup(null); }
    } else { setMyGroup(null); }
    setIsLoading(false);
  };

  const fetchMessages = async () => {
    if (!myGroup) return;
    const { data } = await supabase.from('messages').select('*').eq('group_id', myGroup.id).order('created_at', { ascending: true });
    if (data) setMessages(data);
  };
  // 👈 گرفتن لیست جزوه‌ها
const fetchNotes = async () => {
  if (!myGroup) return;
  const { data } = await supabase.from('shared_notes').select('*').eq('group_id', myGroup.id).order('created_at', { ascending: false });
  if (data) setNotes(data);
};



  useEffect(() => { fetchMyGroup(); }, []);

  useEffect(() => {
  if (!myGroup) return;
  fetchMessages();
  fetchNotes();

  const channel = supabase
    .channel('custom-all-channel')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `group_id=eq.${myGroup.id}` }, () => { fetchMessages(); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_notes', filter: `group_id=eq.${myGroup.id}` }, () => { fetchNotes(); })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'group_members', filter: `group_id=eq.${myGroup.id}` }, (payload) => {
       if (myGroup.owner_id === userId && payload.new.status === 'pending') {
          setPendingMembers((prev) => [...prev, payload.new]);
          toast.info('یک درخواست عضویت جدید دارید!');
       }
    })
    .subscribe();

  return () => { supabase.removeChannel(channel); };
}, [myGroup]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !myGroup) return;
    const msgToSend = newMessage;
    setNewMessage(''); 
    await supabase.from('messages').insert([{ group_id: myGroup.id, sender_id: userId, sender_name: userName, content: msgToSend }]);
  };
  // 👈 آپلود فایل
const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file || !myGroup) return;

  if (file.size > 10 * 1024 * 1024) {
    toast.error('حجم فایل نباید بیشتر از ۱۰ مگابایت باشد!');
    return;
  }

  setIsUploading(true);
  const fileExt = file.name.split('.').pop();
  const fileName = `${Math.random()}.${fileExt}`;
  const filePath = `${myGroup.id}/${fileName}`;

  const { error: uploadError } = await supabase.storage.from('notes').upload(filePath, file);

  if (uploadError) {
    toast.error('خطا در آپلود: ' + uploadError.message);
    setIsUploading(false);
    return;
  }

  const { data: { publicUrl } } = supabase.storage.from('notes').getPublicUrl(filePath);

  await supabase.from('shared_notes').insert([{
    group_id: myGroup.id,
    sender_id: userId,
    sender_name: userName,
    file_url: publicUrl,
    file_name: file.name
  }]);

  toast.success('جزوه آپلود شد!');
  setIsUploading(false);
};

// 👈 حذف جزوه
const handleDeleteNote = async (note: any) => {
  if (!window.confirm('جزوه حذف شود؟')) return;
  const filePath = note.file_url.split('/').slice(-2).join('/'); 
  await supabase.storage.from('notes').remove([filePath]);
  await supabase.from('shared_notes').delete().eq('id', note.id);
  toast.success('جزوه حذف شد.');
};
  // 👈 تابع حذف پیام
  const handleDeleteMessage = async (msgId: string) => {
    if (!window.confirm('پیام پاک شود؟')) return;
    await supabase.from('messages').delete().eq('id', msgId);
  };

  // 👈 تابع اخراج کاربر توسط مدیر
  const handleKickMember = async (memberId: string) => {
    if (!window.confirm('آیا مطمئنید می‌خواهید این کاربر را از گروه اخراج کنید؟')) return;
    await supabase.from('group_members').delete().eq('id', memberId);
    fetchMyGroup(); 
    toast.success('کاربر اخراج شد.');
  };

  const handleCreateGroup = async () => {
    if (!groupName) return toast.error('اسم گروه رو بنویس!');
    if (myGroup) return toast.error('ابتدا از گروه فعلی خارج شوید!');
    setIsLoading(true);
    const newCode = 'SPY-' + Math.floor(1000 + Math.random() * 9000);
    const { data: newGroup, error } = await supabase.from('groups').insert([{ name: groupName, owner_id: userId, invite_code: newCode }]).select().single();
    if (error) { toast.error('خطا: ' + error.message); } 
    else {
      await supabase.from('group_members').insert([{ group_id: newGroup.id, user_id: userId, user_name: userName, status: 'approved' }]);
      setGroupName(''); setActiveTab('myGroup'); fetchMyGroup();
      toast.success('گروه ساخته شد!');
    }
    setIsLoading(false);
  };

  const handleJoinGroup = async () => {
    if (!joinCode) return toast.error('کد رو وارد کن!');
    if (myGroup) return toast.error('ابتدا از گروه فعلی خارج شوید!');
    setIsLoading(true);
    const { data: group } = await supabase.from('groups').select('id').eq('invite_code', joinCode.toUpperCase()).single();
    
    if (!group) { toast.error('گروهی با این کد پیدا نشد!'); } 
    else {
      const { error: joinError } = await supabase.from('group_members').insert([{ group_id: group.id, user_id: userId, user_name: userName, status: 'pending' }]);
      if (joinError) { toast.error('شما قبلا درخواست داده‌اید یا عضو هستید!'); } 
      else {
        toast.success('درخواست شما ارسال شد. منتظر تایید مدیر باشید.');
        setJoinCode(''); setActiveTab('myGroup');
      }
    }
    setIsLoading(false);
  };

  const handleApprove = async (memberId: string) => {
    await supabase.from('group_members').update({ status: 'approved' }).eq('id', memberId);
    setPendingMembers(prev => prev.filter(m => m.id !== memberId));
    fetchMyGroup();
    toast.success('کاربر تایید شد!');
  };

  const handleReject = async (memberId: string) => {
    await supabase.from('group_members').delete().eq('id', memberId);
    setPendingMembers(prev => prev.filter(m => m.id !== memberId));
    toast.success('درخواست رد شد.');
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm('آیا مطمئنی می‌خوای از گروه خارج بشی؟')) return;
    setIsLoading(true);
    await supabase.from('group_members').delete().eq('group_id', myGroup.id).eq('user_id', userId);
    setMyGroup(null); setMembers([]); setIsLoading(false);
    toast.success('از گروه خارج شدید.');
  };

  const handleCopyCode = () => {
    if (!myGroup) return;
    navigator.clipboard.writeText(myGroup.invite_code);
    setIsCopied(true); setTimeout(() => setIsCopied(false), 2000);
  };

  const getTabClass = (tabName: string) => {
    if (activeTab === tabName) return "flex-1 py-2 rounded-xl text-xs md:text-sm font-bold transition-all bg-red-600 text-white shadow-lg shadow-red-600/30";
    return "flex-1 py-2 rounded-xl text-xs md:text-sm font-bold transition-all text-gray-500 dark:text-gray-400 hover:text-red-500";
  };

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6 pb-20">
      
      <div className="flex items-center justify-between mb-6">
        <div>
          {/* 👈 اینجا رنگ متن رو اصلاح کردم که توی تم روشن مشکی بشه */}
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Users className="text-red-500" /> 
            {isUni ? 'گروه‌های دانشگاه' : 'گروه‌های مدرسه'}
          </h1>
        </div>
        <div className="bg-red-500/10 p-3 rounded-2xl border border-red-500/20">
          {isUni ? <GraduationCap className="text-red-500" /> : <BookOpen className="text-red-500" />}
        </div>
      </div>

      <div className="flex bg-black/10 dark:bg-black/40 p-1 rounded-2xl border border-gray-200 dark:border-white/10">
        <button onClick={() => setActiveTab('myGroup')} className={getTabClass('myGroup')}>
          گروه من {pendingMembers.length > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full ml-1">{pendingMembers.length}</span>}
        </button>
        {myGroup && <button onClick={() => setActiveTab('chat')} className={getTabClass('chat')}>چت</button>}
        {myGroup && <button onClick={() => setActiveTab('notes')} className={getTabClass('notes')}>جزوه‌ها</button>}
        <button onClick={() => setActiveTab('create')} className={getTabClass('create')}>ساخت</button>
        <button onClick={() => setActiveTab('join')} className={getTabClass('join')}>پیوستن</button>
      </div>

      <div className="bg-white/60 dark:bg-[#0a0a0a]/80 backdrop-blur-xl border border-gray-200 dark:border-red-500/20 rounded-3xl p-4 md:p-6 min-h-[400px] shadow-xl">
        
        {isLoading && <p className="text-center text-red-500 animate-pulse">در حال دریافت اطلاعات...</p>}

        {!isLoading && activeTab === 'myGroup' && (
          <div className="space-y-6">
            {!myGroup ? (
              <div className="text-center py-10 space-y-4">
                <p className="text-gray-500 dark:text-gray-400">شما در هیچ گروهی نیستید یا درخواست شما در انتظار تایید است.</p>
                <button onClick={() => setActiveTab('create')} className="bg-red-600 text-white font-bold px-6 py-3 rounded-xl hover:bg-red-700">یک گروه بساز</button>
              </div>
            ) : (
              <>
                {myGroup.owner_id === userId && pendingMembers.length > 0 && (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 p-4 rounded-2xl space-y-3">
                    <h4 className="text-yellow-600 dark:text-yellow-400 font-bold flex items-center gap-2"><ShieldAlert size={18}/> درخواست‌های عضویت</h4>
                    {pendingMembers.map(pm => (
                      <div key={pm.id} className="flex justify-between items-center bg-white/50 dark:bg-black/40 p-2 rounded-xl">
                        <span className="text-gray-700 dark:text-gray-300 text-sm">{pm.user_name || 'کاربر ناشناس'}</span>
                        <div className="flex gap-2">
                          <button onClick={() => handleApprove(pm.id)} className="bg-green-500/20 text-green-600 dark:text-green-400 p-1.5 rounded-lg hover:bg-green-500 hover:text-white"><Check size={16}/></button>
                          <button onClick={() => handleReject(pm.id)} className="bg-red-500/20 text-red-600 dark:text-red-400 p-1.5 rounded-lg hover:bg-red-500 hover:text-white"><X size={16}/></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-between items-center bg-gray-100 dark:bg-white/5 p-4 rounded-2xl border border-gray-200 dark:border-white/10">
                  <div>
                    <h3 className="text-gray-900 dark:text-white font-bold text-lg">{myGroup.name}</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">کد: <span className="font-mono text-red-500 font-bold">{myGroup.invite_code}</span></p>
                  </div>
                  <div className="flex gap-1 md:gap-2">
                    <button onClick={fetchMyGroup} className="p-2 md:p-3 bg-blue-500/10 text-blue-500 rounded-xl hover:bg-blue-500 hover:text-white"><RefreshCw size={18} /></button>
                    <button onClick={handleCopyCode} className="p-2 md:p-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-600 hover:text-white">{isCopied ? <Check size={18} /> : <Copy size={18} />}</button>
                    <button onClick={handleLeaveGroup} className="p-2 md:p-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-600 hover:text-white"><LogOut size={18} /></button>
                  </div>
                </div>
                
                <h4 className="text-gray-900 dark:text-white font-bold mt-6 mb-3">اعضای گروه ({members.length} نفر)</h4>
                <div className="space-y-2">
                  {members.map((m, index) => {
                    const isAdmin = m.user_id === myGroup.owner_id;
                    const isMe = m.user_id === userId;
                    return (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/5">
                        <span className="text-gray-800 dark:text-gray-300 flex items-center gap-2">
                          {m.user_id === userId ? userName : (m.user_name || 'کاربر اسپایرا')} 
                          {isMe && ' (شما)'} 
                          {isAdmin && <span className="text-red-500 text-xs border border-red-500/30 px-2 py-0.5 rounded-md">مدیر</span>}
                        </span>
                        
                        <div className="flex items-center gap-3">
                          <span className="text-green-600 dark:text-green-400 font-bold flex items-center gap-1"><Clock size={16}/> {m.study_minutes} دقیقه</span>
                          
                          {/* 👈 دکمه اخراج کاربر (فقط برای مدیر نمایش داده میشه و برای خود مدیر مخفی است) */}
                          {myGroup.owner_id === userId && !isMe && (
                            <button 
                              onClick={() => handleKickMember(m.id)}
                              className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-600 hover:text-white transition-colors"
                              title="اخراج از گروه"
                            >
                              <UserMinus size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {!isLoading && activeTab === 'chat' && myGroup && (
          <div className="flex flex-col h-[400px]">
            <div className="flex-1 overflow-y-auto space-y-4 p-2 custom-scrollbar">
              {messages.map((msg, idx) => {
                const isMe = msg.sender_id === userId;
                const canDelete = isMe || myGroup.owner_id === userId; // 👈 شرط حذف پیام

                return (
                  <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1 px-1">
                      <span className="text-[10px] text-gray-500">{isMe ? 'شما' : msg.sender_name}</span>
                      
                      {/* 👈 دکمه حذف پیام */}
                      {canDelete && (
                        <button onClick={() => handleDeleteMessage(msg.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                    <div className={`max-w-[80%] p-3 rounded-2xl ${isMe ? 'bg-red-600 text-white rounded-tr-sm' : 'bg-gray-200 dark:bg-white/10 text-gray-800 dark:text-gray-200 rounded-tl-sm'}`}>
                      {msg.content}
                      </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
              <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="پیامی بنویس..." className="flex-1 bg-gray-100 dark:bg-black/50 border border-gray-300 dark:border-white/10 text-gray-900 dark:text-white rounded-xl p-3 focus:outline-none focus:border-red-500" />
              <button type="submit" className="bg-red-600 hover:bg-red-700 text-white p-3 rounded-xl transition-colors"><Send size={20} /></button>
            </form>
          </div>
        )}

        {!isLoading && activeTab === 'create' && (
          <div className="flex flex-col items-center justify-center space-y-4 py-10">
            <Plus size={48} className="text-gray-400" />
            <p className="text-gray-600 dark:text-gray-400">یک اسم برای گروهت انتخاب کن</p>
            <input type="text" placeholder="مثلا: گروه ریاضی" value={groupName} onChange={(e) => setGroupName(e.target.value)} className="w-full max-w-xs bg-gray-100 dark:bg-black/50 border border-gray-300 dark:border-white/10 text-gray-900 dark:text-white rounded-xl p-3 text-center focus:outline-none focus:border-red-500" />
            <button onClick={handleCreateGroup} className="bg-red-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-red-700 shadow-lg shadow-red-600/30">ساخت گروه</button>
          </div>
        )}

        {!isLoading && activeTab === 'join' && (
          <div className="flex flex-col items-center justify-center space-y-4 py-10">
            <LogIn size={48} className="text-gray-400" />
            <p className="text-gray-600 dark:text-gray-400">کد دعوت رو وارد کن</p>
            <input type="text" placeholder="SPY-XXXX" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} className="w-full max-w-xs bg-gray-100 dark:bg-black/50 border border-gray-300 dark:border-white/10 text-gray-900 dark:text-white rounded-xl p-3 text-center uppercase focus:outline-none focus:border-red-500" />
            <button onClick={handleJoinGroup} className="bg-blue-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-600/30">درخواست پیوستن</button>
          </div>
        )}

        {/* 👈 تب جزوه‌ها */}
{!isLoading && activeTab === 'notes' && myGroup && (
  <div className="space-y-6">
    
    {/* بخش آپلود */}
    <div className="bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 p-6 rounded-2xl text-center relative overflow-hidden group hover:border-red-500/50 transition-colors">
      <input 
        type="file" 
        accept=".pdf, image/*" 
        onChange={handleFileUpload}
        disabled={isUploading}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
      />
      <div className="flex flex-col items-center gap-3 text-gray-500 dark:text-gray-400">
        {isUploading ? <RefreshCw size={40} className="text-red-500 animate-spin" /> : <UploadCloud size={40} className="text-red-500 group-hover:scale-110 transition-transform" />}
        <p className="font-bold text-gray-900 dark:text-white">{isUploading ? 'در حال آپلود...' : 'برای آپلود کلیک کنید یا فایل را اینجا رها کنید'}</p>
        <p className="text-xs">فرمت‌های مجاز: PDF و عکس (حداکثر ۱۰ مگابایت)</p>
      </div>
    </div>

    {/* لیست جزوه‌ها */}
    <div>
      <h4 className="text-gray-900 dark:text-white font-bold mb-3">جزوه‌های گروه ({notes.length})</h4>
      {notes.length === 0 ? (
        <p className="text-gray-500 text-center py-6">هنوز جزوه‌ای آپلود نشده است.</p>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => {
            const isPdf = note.file_name.toLowerCase().endsWith('.pdf');
            const canDelete = note.sender_id === userId || myGroup.owner_id === userId;

            return (
              <div key={note.id} className="flex justify-between items-center bg-white/50 dark:bg-black/40 p-3 rounded-xl border border-gray-200 dark:border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isPdf ? 'bg-red-500/20 text-red-500' : 'bg-blue-500/20 text-blue-500'}`}>
                    {isPdf ? <FileText size={20} /> : <ImageIcon size={20} />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-800 dark:text-gray-200 truncate max-w-[150px] md:max-w-[250px]">{note.file_name}</p>
                    <p className="text-[10px] text-gray-500">آپلود توسط: {note.sender_name || 'ناشناس'}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <a href={note.file_url} target="_blank" rel="noopener noreferrer" className="p-2 bg-green-500/10 text-green-500 rounded-lg hover:bg-green-500 hover:text-white transition-colors" title="دانلود / مشاهده"><Download size={18} /></a>
                  {canDelete && (<button onClick={() => handleDeleteNote(note)} className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-600 hover:text-white transition-colors" title="حذف"><Trash2 size={18} /></button>)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
)}

      </div>
    </div>
  );
}