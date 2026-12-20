import { formatDateStr, addDays } from './streak';
export interface StudySessionInput {
  minutes: number;
  subject?: string;
  source?: string;
  date?: string;
}

export async function recordStudyTime(
  input: StudySessionInput,
  user?: any,
  supabaseClient?: any
) {
  const minutes = Math.max(0, Math.round(input.minutes || 0));
  if (minutes <= 0) return false;

  const now = new Date();
  const iso = now.toISOString();
  const dateStr = input.date || iso.slice(0, 10);

  let currentUser: any = {};
  try {
    currentUser = {
      ...JSON.parse(localStorage.getItem('sherpider_user') || '{}'),
      ...JSON.parse(localStorage.getItem('currentUser') || '{}'),
      ...(user || {})
    };
  } catch (e) {}

  const userId = currentUser?.id || user?.id || 'offline';
  const userName =
    currentUser?.name ||
    currentUser?.username ||
    currentUser?.user_metadata?.name ||
    'کاربر Spyra';

  // ۱. ثبت در db_study_sessions (منبع اصلی آمار داشبورد، پروفایل، آمار و مایلز)
  let sessions: any[] = [];
  try {
    sessions = JSON.parse(localStorage.getItem('db_study_sessions') || '[]');
  } catch (e) {
    sessions = [];
  }

  const newSession = {
    id: 'sess_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    user_id: userId,
    subject: input.subject || 'مطالعه آزاد',
    duration_minutes: minutes,
    duration: minutes,
    source: input.source || 'timer',
    date: dateStr,
    created_at: iso
  };

  sessions.push(newSession);
  localStorage.setItem('db_study_sessions', JSON.stringify(sessions));

  // ۲. آپدیت مجموع زمان و XP در currentUser و users
 const prevTotal = Number(
  currentUser.totalStudyMinutes ??
    currentUser.total_study_minutes ??
    currentUser.studyMinutes ??
    0
);
const newTotal = prevTotal + minutes;

// بوستر دوبرابر XP
const boosterUntil = Number(localStorage.getItem('spyra_xp_booster_until') || '0');
const boosterActive = Date.now() < boosterUntil;
const xpGain = boosterActive ? minutes * 4 : minutes * 2;
const newXp = Number(currentUser.xp || 0) + xpGain;
const newTotalXp = Number(currentUser.totalXp || currentUser.xp || 0) + xpGain;

// آپدیت استریک
const todayStr = formatDateStr(now);
const lastStudy = currentUser.lastStudyDate;
let newStreak = Number(currentUser.streak || 0);
if (lastStudy !== todayStr) {
  const yesterdayStr = formatDateStr(addDays(now, -1));
  if (lastStudy === yesterdayStr) newStreak = newStreak + 1;
  else if (newStreak === 0) newStreak = 1;
  else newStreak = 1;
}
  const updatedUser: any = {
    ...currentUser,
    id: userId,
    name: userName,
    totalStudyMinutes: newTotal,
    total_study_minutes: newTotal,
    studyMinutes: newTotal,
    xp: newXp,
    updated_at: iso,
    totalXp: newTotalXp,
level: Math.floor(newTotalXp / 500) + 1,
streak: newStreak,
lastStudyDate: todayStr,
  };

  localStorage.setItem('currentUser', JSON.stringify(updatedUser));
  localStorage.setItem('sherpider_user', JSON.stringify(updatedUser));

  try {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const idx = users.findIndex(
      (u: any) =>
        u.id === userId ||
        (u.email && updatedUser.email && u.email === updatedUser.email)
    );
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...updatedUser };
    } else {
      users.push(updatedUser);
    }
    localStorage.setItem('users', JSON.stringify(users));
  } catch (e) {}

  // ۳. اطلاع‌رسانی به صفحات باز (داشبورد، پروفایل و...)
  try {
    window.dispatchEvent(
      new CustomEvent('spyra-data-updated', {
        detail: { minutes, total: newTotal, session: newSession }
      })
    );
  } catch (e) {}

  // ۴. ثبت در Supabase (study_sessions و گروه‌ها)
  if (
    supabaseClient &&
    userId &&
    userId !== 'offline' &&
    userId !== 'test-user-123'
  ) {
    try {
      await supabaseClient.from('study_sessions').insert([
        {
          user_id: userId,
          subject: newSession.subject,
          duration_minutes: minutes
        }
      ]);
    } catch (e) {
      console.log('Supabase session sync skipped:', e);
    }

    try {
      const { data: memberData } = await supabaseClient
        .from('group_members')
        .select('id, study_minutes')
        .eq('user_id', userId);

      if (memberData && memberData.length > 0) {
        for (const row of memberData) {
          const newRowTotal = Number(row.study_minutes || 0) + minutes;
          await supabaseClient
            .from('group_members')
            .update({ study_minutes: newRowTotal })
            .eq('id', row.id);
        }
      }
    } catch (e) {
      console.log('Group sync skipped:', e);
    }
  }

  return true;
}