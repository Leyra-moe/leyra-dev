const prefix = 'leyra-achievement-progress:';
export const achievementProfileId = /^p-[0-9a-f]{32}$/;

export const achievementStorageKey = (owner, profile = 'local') => owner && achievementProfileId.test(profile)
  ? prefix + owner + ':' + profile
  : prefix + (owner || 'guest');

export function readAchievementProgress(storage, key) {
  const raw = storage.getItem(key);
  const saved = raw === null ? null : JSON.parse(raw);
  return { completed:Array.isArray(saved?.completed) ? saved.completed : [],
    revision:Number.isSafeInteger(saved?.revision) ? saved.revision : 0 };
}

// Read legacy account progress once, and only before this browser has made
// any changes to that UID. A failed request does not complete the migration.
export async function initializeLinkedAchievements(storage, owner, profile, readLegacy, active) {
  const key = achievementStorageKey(owner,profile);
  if (!owner || !achievementProfileId.test(profile)) return;
  if (storage.getItem(key) !== null || !active()) return;
  const legacy = await readLegacy(profile);
  if (!active() || storage.getItem(key) !== null) return;
  if (!Array.isArray(legacy?.completed)) throw new Error('Older account progress could not be copied.');
  const completed = [...new Set(legacy.completed.map(String).filter(id=>/^\d{1,12}$/.test(id)))];
  storage.setItem(key,JSON.stringify({completed,revision:0}));
}
