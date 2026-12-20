export function awardXp(amount: number, reason?: string): number {
  if (!amount || amount <= 0) return 0;

  let currentUser: any = {};
  try {
    currentUser = {
      ...JSON.parse(localStorage.getItem('sherpider_user') || '{}'),
      ...JSON.parse(localStorage.getItem('currentUser') || '{}')
    };
  } catch (e) {}

  // اعمال بوستر دوبرابر XP اگر فعال باشد
  const boosterUntil = Number(localStorage.getItem('spyra_xp_booster_until') || '0');
  const multiplier = Date.now() < boosterUntil ? 2 : 1;
  const finalAmount = Math.round(amount * multiplier);

  const oldXp = Number(currentUser.xp || 0);
  const oldTotalXp = Number(currentUser.totalXp || oldXp || 0);

  const newXp = oldXp + finalAmount;
  const newTotalXp = oldTotalXp + finalAmount;
  const newLevel = Math.floor(newTotalXp / 500) + 1;

  const updatedUser = {
    ...currentUser,
    xp: newXp,
    totalXp: newTotalXp,
    level: newLevel,
    updated_at: new Date().toISOString()
  };

  localStorage.setItem('currentUser', JSON.stringify(updatedUser));
  localStorage.setItem('sherpider_user', JSON.stringify(updatedUser));

  try {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const uid = updatedUser.id;
    const email = updatedUser.email;
    let found = false;
    const updatedUsers = users.map((u: any) => {
      if ((uid && u.id === uid) || (email && u.email === email)) {
        found = true;
        return { ...u, ...updatedUser };
      }
      return u;
    });
    if (!found) updatedUsers.push(updatedUser);
    localStorage.setItem('users', JSON.stringify(updatedUsers));
  } catch (e) {}

  try {
    window.dispatchEvent(new CustomEvent('spyra-data-updated', { detail: { xp: newXp, totalXp: newTotalXp, reason } }));
  } catch (e) {}

  return finalAmount;
}

export function getUserXpInfo() {
  let u: any = {};
  try {
    u = {
      ...JSON.parse(localStorage.getItem('sherpider_user') || '{}'),
      ...JSON.parse(localStorage.getItem('currentUser') || '{}')
    };
  } catch (e) {}
  const xp = Number(u.xp || 0);
  const totalXp = Number(u.totalXp || xp || 0);
  const level = Math.floor(totalXp / 500) + 1;
  return { xp, totalXp, level };
}