const slots = ['1','2','3','4'];
const key = value => String(value ?? '').trim().toLowerCase();
function choices(values, exclude = []) {
  const seen = new Set(exclude.map(key));
  return (Array.isArray(values) ? values : []).filter(value => {
    const id = key(value);
    if (typeof value !== 'string' || !id || seen.has(id)) return false;
    seen.add(id);
    return true;
  }).slice(0,12);
}

// An older guide can have one assigned slot or a free list of suggestions.
export function teamSwapLists(team = {}) {
  const members = team.members ?? [];
  const slot = String(team.swapSlot ?? '');
  const assigned = slots.includes(slot) && !!members[Number(slot)-1];
  const bySlot = {};
  for (const id of slots) {
    if (!members[Number(id)-1]) continue;
    const values = team.slotAlternatives?.[id];
    const list = choices([...(Array.isArray(values) ? values : []),
      ...(assigned && id === slot && Array.isArray(team.alternatives) ? team.alternatives : [])],members);
    if (list.length) bySlot[id] = list;
  }
  return {bySlot, suggestions:assigned ? [] : choices(team.alternatives,members)};
}

export function teamSwapSelection(members, rows) {
  const bySlot = {};
  for (const {original,alternatives} of rows) {
    const index = members.indexOf(original);
    if (index < 0) continue;
    const list = choices(alternatives,members);
    if (list.length) bySlot[String(index+1)] = list;
  }
  return bySlot;
}
