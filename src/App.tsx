import { useState, useEffect, lazy, Suspense } from 'react'
import { User, GraduationCap, BookOpen,  HelpCircle, LogOut, Home, Clock, Calendar, ListTodo, Loader2, Layers, BarChart, Activity, Gamepad, CheckSquare, Target } from 'lucide-react'
import i18n from './lib/i18n'
import { supabase } from './lib/supabase'
import { Toaster } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import ConfirmDialog from './components/ConfirmDialog'
import EducationSelector from './components/EducationSelector'
import MilesAI from './components/MilesAI'
import { useTranslation } from 'react-i18next'
import FloatingMiles from './components/FloatingMiles';
import UniversityHub from './components/UniversityHub';
import GlassNav from './components/GlassNav';
import Missions from './pages/Missions';
import AuthScreen from './components/AuthScreen';
import StudyGroups from './pages/StudyGroups';
import AppHeader from './components/AppHeader'
import UpdateChecker from './components/UpdateChecker';
import SplashScreen from './components/SplashScreen';
import InvitePage from './pages/InvitePage';
import SettingsPage from './pages/SettingsPage';
import XpShop from './pages/XpShop';
import { applyTheme } from './lib/theme';
import { maintainStreak } from './lib/streak';
import { awardXp } from './lib/xp';
import StreakBrokenModal from './components/StreakBrokenModal.tsx';

const HomeworkPage = lazy(() => import('./pages/Homework'))
const ExamsPage = lazy(() => import('./pages/Exams'))
const TimerPage = lazy(() => import('./pages/Timer'))
const ProfilePage = lazy(() => import('./pages/Profile'))
const DashboardPage = lazy(() => import('./pages/Dashboard'))
const StatsPage = lazy(() => import('./pages/Stats'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const ActivitiesPage = lazy(() => import('./pages/Activities'))
const TasksPage = lazy(() => import('./pages/Tasks'))
const TimetablePage = lazy(() => import('./pages/Timetable'))
const GuidePage = lazy(() => import('./pages/Guide'))
const FlashcardsPage = lazy(() => import('./pages/Flashcards'))
const FocusGame = lazy(() => import('./pages/FocusGame'))
const QuizzesPage = lazy(() => import('./pages/Quizzes'))

  
function MainApp({ user, setUser, onLogout }: { user: any, setUser: any, onLogout: () => void }) {
  const { t } = useTranslation(); // 👈 این خط برای رفع خطای t اضافه شد

  // استیت‌های ناوبری
  const [currentPage, setCurrentPageRaw] = useState('dashboard');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [milesVisible, setMilesVisible] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  // استیت دارک‌مود (فقط یک بار!)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('sherpider_theme') === 'dark');
  const toggleTheme = () => setDarkMode(!darkMode);

  // تابع تغییر صفحه (فقط یک بار!)
  const setCurrentPage = (page: string) => {
    if (page === currentPage) return;
    window.history.pushState({ page }, '');
    setCurrentPageRaw(page);
  };

  // هندل کردن دکمه Back مرورگر
  useEffect(() => {
    window.history.replaceState({ page: 'dashboard' }, '');
    const onPop = (e: PopStateEvent) => setCurrentPageRaw(e.state?.page ?? 'dashboard');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (darkMode) { document.documentElement.classList.add('dark'); localStorage.setItem('sherpider_theme', 'dark'); }
    else { document.documentElement.classList.remove('dark'); localStorage.setItem('sherpider_theme', 'light'); }
  }, [darkMode])

  useEffect(() => {
    if (i18n.language === 'fa') { document.documentElement.dir = 'rtl'; document.documentElement.lang = 'fa'; document.documentElement.classList.remove('font-en'); }
    else { document.documentElement.dir = 'ltr'; document.documentElement.lang = 'en'; document.documentElement.classList.add('font-en'); }
  }, [i18n.language])

  useEffect(() => {
    if (isMenuOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = 'unset'
    return () => { document.body.style.overflow = 'unset' }
  }, [isMenuOpen])

  useEffect(() => {
  const syncUser = () => {
    try {
      const stored = {
        ...JSON.parse(localStorage.getItem('sherpider_user') || '{}'),
        ...JSON.parse(localStorage.getItem('currentUser') || '{}')
      };
      if (stored && stored.id) setUser(stored);
    } catch (e) {}
  };
  window.addEventListener('spyra-data-updated', syncUser);
  return () => window.removeEventListener('spyra-data-updated', syncUser);
}, []);

  const handleNav = (page: string) => {
  if (page === 'miles') {
    setMilesVisible(true);
  } else {
    setMilesVisible(false);
    setCurrentPage(page);
  }
  setIsMenuOpen(false);
};
  const updateUser = (newData: any) => {
    const updatedUser = { ...user, ...newData }
    localStorage.setItem('sherpider_user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }

 // ۱. تشخیص دانشجو بودن کاربر
const isUniversityStudent = Boolean(
  String(user?.grade || '').includes('دانشگاه') ||
  user?.accountType === 'uni'
);

// ۲. تعریف منوهای پایه (برای همه)
const baseMenuItems = [
  { id: 'dashboard', label: 'nav.dashboard', icon: <Home /> },
  { id: 'timetable', label: 'nav.timetable', icon: <Calendar /> },
  { id: 'missions', label: 'عملیات‌ها', icon: <Target /> },
  { id: 'timer', label: 'nav.timer', icon: <Clock /> },
  { id: 'stats', label: 'nav.stats', icon: <BarChart /> },
  { id: 'calendar', label: 'nav.calendar', icon: <Calendar /> },
  { id: 'activities', label: 'nav.activities', icon: <Activity /> },
  { id: 'flashcards', label: 'nav.flashcards', icon: <Layers /> },
  { id: 'game', label: 'nav.game', icon: <Gamepad /> },
  { id: 'quizzes', label: 'nav.quizzes', icon: <CheckSquare /> },
];

// ۳. منوهای مخصوص مدرسه (تکالیف، امتحانات، کارهای روزمره)
const schoolMenuItems = [
  { id: 'homework', label: 'nav.homework', icon: <BookOpen /> },
  { id: 'tasks', label: 'nav.tasks', icon: <ListTodo /> },
  { id: 'exams', label: 'nav.exams', icon: <BookOpen /> },
];

// ۴. منوهای مخصوص دانشگاه
const uniMenuItems = [
  { id: 'university', label: 'دروس دانشگاه', icon: <GraduationCap /> } // این آیکون رو باید ایمپورت کنی
];

// ۵. چیدن نهایی منو (اگر دانشجو بود، منوی دانشگاه، وگرنه منوی مدرسه)
const menuItems = [
  baseMenuItems[0],
  ...(isUniversityStudent ? uniMenuItems : schoolMenuItems), 
  ...baseMenuItems.slice(1)
].filter(item => {
  // اگر کاربر دانشجو بود و آیتمی به اسم missions بود، حذفش کن
  if (isUniversityStudent && item.id === 'missions') return false;
  return true;
});
return (
  <div className="min-h-[100dvh] w-full relative overflow-hidden pb-24 md:pb-28">
    <Toaster position="top-center" richColors />
   {/* هدر برنامه - تمام عرض و بدون منوی سه خط در موبایل */}
<AppHeader
  user={user}
  currentPage={currentPage}
  onNavigate={handleNav}
  darkMode={darkMode}
  toggleTheme={toggleTheme}
/>

    <div className={"fixed inset-0 bg-black/60 z-[9999] transition-opacity duration-300 " + (isMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none")} onClick={() => setIsMenuOpen(false)}>
      <div className={"absolute top-0 end-0 w-72 h-full bg-white/30 dark:bg-neutral-900/30 backdrop-blur-3xl border-s border-white/60 dark:border-neutral-700/50 shadow-[-20px_0_50px_rgba(0,0,0,0.1)] transition-transform duration-300 transform overflow-y-auto " + (isMenuOpen ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full")} onClick={e => e.stopPropagation()}>
        <div className="bg-primary/5 backdrop-blur-md p-6 border-b border-white/40 dark:border-neutral-800/50">
          <div onClick={() => handleNav('profile')} className="w-16 h-16 rounded-full bg-white dark:bg-neutral-800 flex items-center justify-center overflow-hidden border-2 border-primary/20 cursor-pointer mb-3 shadow-sm">
             {user.avatar ? <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" /> : <User size={28} className="text-primary" />}
          </div>
          <h2 className="font-bold text-lg text-ink dark:text-white">{user.name}</h2>
          <p className="text-sm text-gray-500 dir-ltr">{user.phone}</p>
        </div>
        <nav className="p-3 flex flex-col gap-1 pb-10">
          {menuItems.map(item => (
            <button key={item.id} onClick={() => handleNav(item.id)} className={"text-start flex items-center gap-3 p-3 rounded-xl transition-colors " + (currentPage === item.id ? "bg-primary-50 text-primary font-bold dark:bg-red-950/30" : "hover:bg-gray-100 dark:hover:bg-neutral-800 text-ink dark:text-gray-300")}>
              {item.icon} {t(item.label)}
            </button>
          ))}
          <div className="h-px bg-gray-100 dark:bg-neutral-800 my-2"></div>
          <button onClick={() => handleNav('profile')} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-100 dark:hover:bg-neutral-800 text-ink dark:text-gray-300 transition-colors">
  <User size={20} /> {t('nav.profile')}
</button>
  <button onClick={() => handleNav('guide')} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-100 dark:hover:bg-neutral-800 text-ink dark:text-gray-300 transition-colors">
  <HelpCircle size={20} /> {t('nav.guide')}
</button>
          <div className="h-px bg-gray-100 dark:bg-neutral-800 my-2"></div>
          <button onClick={() => setIsLogoutConfirmOpen(true)} className="text-start flex items-center gap-3 p-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors font-medium"><LogOut size={20} />{t('profile.logout')}</button>
        </nav>
      </div>
    </div>
<main className="max-w-5xl mx-auto p-4 md:p-6 pb-32 z-10 relative">
  {currentPage !== 'miles' && <FloatingMiles onClick={() => handleNav('miles')} />}
    <UpdateChecker />
        <Suspense fallback={
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="animate-spin text-primary mb-4" size={40} />
            <p className="text-gray-500 font-medium animate-pulse">در حال بارگذاری...</p>
          </div>
        }>
          <AnimatePresence mode="wait">
            <motion.div  key={currentPage} className='pb-32' initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }}  transition={{ duration: 0.3, ease: 'easeInOut' }} >
              {currentPage === 'dashboard' && <DashboardPage user={user} onNavigate={handleNav} />}
              {currentPage === 'timetable' && <TimetablePage user={user} />}
              {currentPage === 'missions' && <Missions />}
              {currentPage === 'homework' && <HomeworkPage user={user} />}
              {currentPage === 'tasks' && <TasksPage user={user} />}
              {currentPage === 'exams' && <ExamsPage user={user} />}
              {currentPage === 'timer' && <TimerPage user={user} />}
              {currentPage === 'stats' && <StatsPage user={user} />}
              {currentPage === 'calendar' && <CalendarPage user={user} />}
              {currentPage === 'activities' && <ActivitiesPage user={user} />}
              {currentPage === 'flashcards' && <FlashcardsPage user={user} />}
              {currentPage === 'university' && <UniversityHub />}
              {currentPage === 'study-groups' && <StudyGroups user={user} />}
              {currentPage === 'invite' && <InvitePage user={user} />}
              {currentPage === 'xp-shop' && <XpShop user={user} />}
              {currentPage === 'settings' && (
  <SettingsPage user={user} onLogout={onLogout} darkMode={darkMode} toggleTheme={toggleTheme} />
)}
             {currentPage === 'game' && (
  <FocusGame
    onBack={() => handleNav('dashboard')}
    onGameEnd={async (score) => {
      const safeScore = Number(score) || 0;
      if (safeScore <= 0) return;
      awardXp(Math.max(5, Math.round(safeScore / 2)), 'focus-game');
    }}
  />
)}
              {currentPage === 'quizzes' && <QuizzesPage user={user} />}
              {currentPage === 'profile' && <ProfilePage user={user} onLogout={onLogout} darkMode={darkMode} toggleTheme={() => setDarkMode(!darkMode)} updateUser={updateUser} />}
              {currentPage === 'guide' && <GuidePage user={user} onBack={() => handleNav('dashboard')} />}
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </main>

  {/* 👇 منوی جدید شیشه‌ای */}
<div>
  <GlassNav 
    currentPage={currentPage} 
    onNavigate={handleNav} 
    user={user} 
  />
</div>
      
{milesVisible && (
  <MilesAI
    user={user}
    onNavigate={handleNav}
    onClose={() => setMilesVisible(false)}
  />
)}

      <ConfirmDialog 
        isOpen={isLogoutConfirmOpen} 
        onClose={() => setIsLogoutConfirmOpen(false)} 
        onConfirm={onLogout}
        title="خروج از حساب"
        message="آیا مطمئنی می‌خوای از حساب کاربریت خارج بشی؟"
        confirmText="بله، خارج شو"
      />
    </div>
  )
}


export default function App() {
  const [user, setUser] = useState<any>(null)
  const [brokenStreak, setBrokenStreak] = useState<number | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('sherpider_user')
    if (savedUser) setUser(JSON.parse(savedUser))
  }, [])

  useEffect(() => {
  if (!user) {
    applyTheme('classic');
    return;
  }
  applyTheme(user.equippedTheme || 'classic');

  const result = maintainStreak(user);
  if (result.changed) {
    localStorage.setItem('currentUser', JSON.stringify(result.profile));
    localStorage.setItem('sherpider_user', JSON.stringify(result.profile));
    setUser(result.profile);
    if (result.shieldUsed) {
      import('sonner').then((m) => m.toast.success('سپر استریک استفاده شد! استریکت حفظ شد 🛡️'));
    }
  }
  if (result.streakBroken && result.previousStreak > 0) {
    setBrokenStreak(result.previousStreak);
  }
}, [user]);

  const handleLogin = (userData: any) => {
    const newUser = { ...userData, avatar: null }
    localStorage.setItem('sherpider_user', JSON.stringify(newUser))
    setUser(newUser)
  }

  const handleLogout = async () => {
    try { await supabase.auth.signOut() } catch (e) { console.error(e) } 
    localStorage.removeItem('sherpider_user')
    setUser(null)
  }

  return (
  <>
    <SplashScreen />
    {brokenStreak !== null && (
  <StreakBrokenModal
    previousStreak={brokenStreak}
    onClose={() => setBrokenStreak(null)}
  />
)}
    {!user ? (
      <AuthScreen onLogin={handleLogin} />
    ) : (
      <>
        {/* پس‌زمینه یکدست کل صفحات برنامه */}
        <div className="fixed inset-0 w-screen h-screen pointer-events-none -z-10 overflow-hidden">
  <div className="absolute -top-24 -right-24 w-[26rem] h-[26rem] bg-[#E23636]/25 rounded-full blur-[110px]" />
  <div className="absolute top-1/4 -left-24 w-[24rem] h-[24rem] bg-[#0047BB]/20 rounded-full blur-[110px]" />
  <div className="absolute bottom-0 right-1/4 w-[22rem] h-[22rem] bg-orange-400/20 rounded-full blur-[100px]" />
</div>

        <MainApp user={user} setUser={setUser} onLogout={handleLogout} />
      </>
    )}
  </>
);
}
