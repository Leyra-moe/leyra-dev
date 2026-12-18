// Talent icons for character guides, read from the character's own game data by talent key.
// combat1 = Normal Attack, combat2 = Elemental Skill, combat3 = Elemental Burst. Never by list position:
// some characters list extra talents (alternate sprints, extra skills) before or between these.
const labelKeys = new Map([
  ['normal attack', 'combat1'],
  ['elemental skill', 'combat2'],
  ['elemental burst', 'combat3'],
]);
const iconName = /^Skill_[A-Za-z0-9_]{1,80}$/;

export function talentKey(label) {
  return labelKeys.get(String(label ?? '').trim().toLowerCase().replace(/\s+/g, ' ')) ?? '';
}

// Returns the in-game icon name for a priority label, or '' when this character has none for it.
export function talentIconName(character, label) {
  const key = talentKey(label);
  if (!key) return '';
  const talents = character?.detail?.talents;
  if (!Array.isArray(talents)) return '';
  const talent = talents.find(row => row?.key === key);
  const name = typeof talent?.icon === 'string' ? talent.icon.replace(/^\/ui\//, '').replace(/\.png$/i, '') : '';
  return iconName.test(name) ? name : '';
}

// Burst icons are named "..._HD" in the game data, while the local copy of the same icon drops "_HD".
// Prefer whichever local copy exists; otherwise keep the original name for the remote image.
export function localTalentIconName(name, hasLocal) {
  if (!name) return '';
  if (hasLocal(name)) return name;
  const standard = name.replace(/_HD$/, '');
  return standard !== name && hasLocal(standard) ? standard : name;
}

const constellationIcon = /^UI_Talent_[A-Za-z0-9_]{1,80}$/;
// The official name and icon of one constellation ("C1"…"C6"), matched by key, never by list position.
export function constellationInfo(character, level) {
  const key = /^c([1-6])$/i.exec(String(level ?? '').trim())?.[0].toLowerCase();
  const list = character?.detail?.constellations;
  if (!key || !Array.isArray(list)) return { name: '', icon: '' };
  const row = list.find(item => item?.key === key);
  const icon = typeof row?.icon === 'string' ? row.icon.replace(/^\/ui\//, '').replace(/\.png$/i, '') : '';
  return { name: typeof row?.name === 'string' ? row.name.trim().slice(0, 120) : '', icon: constellationIcon.test(icon) ? icon : '' };
}
