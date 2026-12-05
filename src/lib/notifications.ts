import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

export const requestNotificationPermission = async () => {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const perm = await LocalNotifications.requestPermissions();
    return perm.display === 'granted';
  } catch (e) {
    return false;
  }
};

export const scheduleDeadlineNotifications = async (
  id: string, 
  title: string, 
  type: 'امتحان' | 'پروژه' | 'تکلیف', 
  dateString: string
) => {
  if (!Capacitor.isNativePlatform()) return;

  const targetDate = new Date(dateString);
  if (isNaN(targetDate.getTime())) return;

  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return;

  const notifications: any[] = [];
  const now = new Date();
  const baseId = parseInt(id.replace(/\D/g, '').slice(0, 6) || Date.now().toString().slice(-6));

  // ۳ روز قبل
  const threeDaysBefore = new Date(targetDate);
  threeDaysBefore.setDate(threeDaysBefore.getDate() - 3);
  threeDaysBefore.setHours(9, 0, 0, 0);

  if (threeDaysBefore > now) {
    notifications.push({
      id: baseId + 1,
      // 👇 بک‌تیک‌ها رو برداشتم و با + جایگزین کردم
      title: 'یادآوری ' + type + ' ⏰',
      body: 'فقط ۳ روز تا ' + title + ' مونده! برنامه‌ریزی رو شروع کن.',
      schedule: { at: threeDaysBefore },
      smallIcon: 'ic_stat_icon_config_sample',
    });
  }

  // ۱ روز قبل
  const oneDayBefore = new Date(targetDate);
  oneDayBefore.setDate(oneDayBefore.getDate() - 1);
  oneDayBefore.setHours(9, 0, 0, 0);

  if (oneDayBefore > now) {
    notifications.push({
      id: baseId + 2,
      // 👇 اینجا هم بک‌تیک‌ها حذف شدند
      title: 'یادآوری ' + type + ' ⚠️',
      body: 'فردا ' + title + ' داری! امروز حتماً مرور کن.',
      schedule: { at: oneDayBefore },
      smallIcon: 'ic_stat_icon_config_sample',
    });
  }

  if (notifications.length > 0) {
    await LocalNotifications.schedule({ notifications });
  }
};