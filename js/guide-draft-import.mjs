export const maxGuideDraftBytes = 64 * 1024;
const invalid = () => { throw new Error('Choose a valid Leyra Guide Draft v1 JSON file.'); };
function record(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
  return value;
}
function string(value, limit, required = false) {
  if (value === undefined && !required) return '';
  if (typeof value !== 'string' || value.length > limit || required && !value.trim()) invalid();
  return value.trim();
}
function rows(value, convert, limit = 40) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > limit) invalid();
  return value.map(convert);
}
const names = (value, limit = 12) => rows(value, item => string(item, 100, true), limit);
const description = (value) => string(value, 1200);
const statements = value => rows(value, item => ({text: string(record(item).text, 1200, true)}));
function pick(value, title) {
  const x = record(value);
  return {...title(x),rank:string(x.rank,40),note:description(x.note)};
}
function style(value, index) {
  const x = record(value), a = record(x.artifacts ?? {}), t = record(x.talents ?? {});
  const m = record(a.main ?? {}), s = record(a.subs ?? {}), o = record(t.order ?? {});
  return {
    id:'style-' + (index + 1), name:string(x.name,60,true), summary:description(x.summary),
    teams:rows(x.teams,item=>{
      const team = record(item);
      return {name:string(team.name,100,true),members:names(team.members,4),alternatives:names(team.alternatives),alt:description(team.alt),note:description(team.note)};
    }),
    artifacts:{
      sets:rows(a.sets,item=>pick(item,x=>{
        const pieces = string(x.pieces,1);
        if(pieces && !['2','4'].includes(pieces)) invalid();
        return {name:string(x.name,100,true),pieces};
      })),
      main:{sands:string(m.sands,250),goblet:string(m.goblet,250),circlet:string(m.circlet,250)},
      subs:{list:names(s.list),note:description(s.note)},
    },
    talents:{
      order:{list:names(o.list,10)},
      targets:rows(t.targets,item=>{
        const x=record(item);
        const level=string(x.level,2,true);
        if(!/^(?:[1-9]|1[0-5])$/.test(level)) invalid();
        return {talent:string(x.talent,30,true),level,note:description(x.note)};
      }),
    },
    er:rows(x.er,item=>{const x=record(item);return {label:string(x.label,100,true),value:description(x.value)};}),
    rotation:statements(x.rotation),why:statements(x.why),
  };
}
export function parseGuideDraft(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > maxGuideDraftBytes) invalid();
  let payload;
  try { payload=record(JSON.parse(raw)); } catch { invalid(); }
  if(payload.format!=='leyra.guide-draft' || payload.version!==1) invalid();
  const x=record(payload.content);
  const playstyles=rows(x.playstyles,style,12);
  if(!playstyles.length) invalid();
  return {
    character:string(x.character,80,true),tagline:string(x.tagline,160),patch:string(x.patch,12),
    weapons:rows(x.weapons,item=>pick(item,x=>{
      if(x.rarity!==undefined && (!Number.isInteger(x.rarity) || x.rarity<1 || x.rarity>5)) invalid();
      return {name:string(x.name,100,true),...(x.rarity===undefined ? {} : {rarity:x.rarity})};
    })),
    constellations:rows(x.constellations,item=>pick(item,x=>{
      const level=string(x.level,2,true);
      if(!/^C[1-6]$/.test(level)) invalid();
      return {level};
    }),6),
    playstyles,sources:[],
  };
}
