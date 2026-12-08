import { travelerBase, travelerId } from './traveler-planning.mjs?v=20261204.planner-merged-traveler';
import { talentKeys } from './collection-data.mjs';

const field = (fields,key) => {
  const value = fields.get(key);
  return value == null || value === '' ? undefined : Number(value);
};

export function createTravelerDraft(initialLevel) {
  return {
    level:initialLevel,
    forms:new Map(),
    capture(element,id,fields,includeForm) {
      this.level = field(fields,'level');
      if (!includeForm || !element || id === travelerId || !travelerBase(id)) return;
      const constellation = field(fields,'constellation');
      const talents = Object.fromEntries(talentKeys.map(key=>[key,field(fields,key)])
        .filter(([,value])=>value !== undefined));
      this.forms.set(element,{id,values:{constellation,talents}});
    },
  };
}

export function travelerDraftChanges(rows,draft) {
  const ids = new Set([travelerId, ...Object.keys(rows).filter(travelerBase)]);
  const changed = new Map([...draft.forms.values()].map(({id,values})=>[id,values]));
  for (const id of changed.keys()) ids.add(id);
  return [...ids].map(id=>{
    const before = rows[id], after = {...before,owned:true};
    // Level belongs to Traveler as a whole; remove stale per-element levels.
    delete after.level;
    if (id === travelerId && draft.level !== undefined) after.level = draft.level;
    if (changed.has(id)) {
      const {constellation,talents} = changed.get(id);
      delete after.constellation;
      if (constellation !== undefined) after.constellation = constellation;
      after.talents = talents;
    }
    return {section:'characters',id,before,after};
  });
}
