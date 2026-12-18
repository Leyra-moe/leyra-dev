import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';

const stats = ['HP%', 'ATK%', 'DEF%', 'Elemental Mastery', 'Energy Recharge', 'CRIT Rate', 'CRIT DMG'];
const mainStatChoices = {
  sands: stats.slice(0,5),
  goblet: [...stats.slice(0,4),'Physical DMG%','Pyro DMG%','Hydro DMG%','Electro DMG%','Cryo DMG%','Dendro DMG%','Anemo DMG%','Geo DMG%'],
  circlet: [...stats.filter(x=>x!=='Energy Recharge'),'Healing Bonus','CRIT Rate or CRIT DMG'],
};
const mainStatRelations = [
  {value:'>', label:'Lower priority (>)'},
  {value:'=', label:'Same priority (=)'},
];
const mainStatSlots = Object.keys(mainStatChoices);
const ranks = ['Best', 'Great', 'Budget', 'Alternative', 'Placeholder'];
const talents = ['Normal Attack', 'Elemental Skill', 'Elemental Burst'];
const legacyCharacterLevel = entry => String(typeof entry==='string' ? entry : entry?.item ?? '').trim().toLowerCase() === 'character level 90';
const levels = Array.from({length:15}, (_, i) => String(i + 1));
const cons = Array.from({length:6}, (_, i) => 'C' + (i + 1));
const imageKinds = ['characters', 'weapons', 'artifacts'];
const cap = {sands:8, goblet:8, circlet:8,members:4, alternatives:12, substats:12, order:10};
const titles = {sands:'Sands', goblet:'Goblet', circlet:'Circlet',weapons:'Weapons', constellations:'Constellations', sets:'Artifact sets', teams:'Teams', members:'Team members', alternatives:'Alternative characters', substats:'Substat priority', order:'Talent priority', targets:'Talent targets', er:'Energy Recharge', rotation:'Rotation', why:'Why it works'};
const itemLabel = {sands:'main stat', goblet:'main stat', circlet:'main stat',weapons:'weapon', constellations:'constellation', sets:'artifact set', teams:'team', members:'character', alternatives:'alternative', substats:'substat', order:'priority', targets:'talent target', er:'ER target', rotation:'step', why:'note'};

export function catalogueImage(row) {
  return row?.image || (row?.icon ? gameImage(gameAsset(row.icon)) : '') || '';
}
function picture(row, name='') {
  const img = catalogueImage(row);
  return img ? '<img src="'+e(img)+'" alt="" width="34" height="34" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
    : '<span aria-hidden="true" class="guide-picker-icon">'+e((name || '?').slice(0,1))+'</span>';
}
export function catalogPicker(kind, field, label, value='', catalog={}) {
  const row = catalog[kind]?.find(item => item.name === value);
  return '<div class="guide-field" data-catalog-picker="'+kind+'"><span>'+e(label)+'</span>'
    +'<input type="hidden" data-val="'+field+'" value="'+e(value)+'">'
    +'<details><summary aria-label="'+e(label + ': ' + (value || 'none selected'))+'"><span data-picked>'
    +(value ? picture(row,value)+'<span>'+e(value)+'</span>' : '<span>Select '+e(label.toLowerCase())+'</span>')
    +'</span></summary><div class="guide-picker-pop"><input type="search" data-catalog-search placeholder="Search '+kind+'…" aria-label="'+e('Search ' + kind)+'"><div data-picker-results class="guide-picker-results"></div></div></details></div>';
}
const field = (key, label, value='', type='text') => '<label class="guide-field"><span>'+e(label)+'</span>'
  +(type === 'textarea' ? '<textarea rows="2" data-val="'+key+'">'+e(value)+'</textarea>' : '<input type="'+type+'" data-val="'+key+'" value="'+e(value)+'">')+'</label>';
function select(key,label,values,value='',labels={}) {
  const current=String(value ?? '');
  const options = [...new Set([...(values ?? []).map(String), ...(current ? [current] : [])])];
  return '<label class="guide-field"><span>'+e(label)+'</span><select data-val="'+key+'">'
    +'<option value="">'+('Select '+e(label.toLowerCase()))+'</option>'
    +options.map(x=>'<option value="'+e(x)+'"'+(x===current?' selected':'')+'>'+e(labels[x] ?? x)+'</option>').join('')
    +'</select></label>';
}
const note = o => field('note','Note',o?.note,'textarea');

function fields(list,o,ctx) {
  const pick = (kind,key,label,value) => catalogPicker(kind,key,label,value,ctx.catalog);
  switch(list) {
    case 'sands': case 'goblet': case 'circlet': {
      const labels=Object.fromEntries(mainStatRelations.map(({value,label})=>[value,label]));
      return select('item','Main stat',mainStatChoices[list],o.item)
        +'<div class="guide-main-relation">'+select('relation','Compared with previous',Object.keys(labels),o.relation || '>',labels)+'</div>';
    }
    case 'weapons': return pick('weapons','name','Weapon',o.name)+select('rank','Recommendation',ranks,o.rank)+note(o);
    case 'sets': return pick('artifacts','name','Artifact set',o.name)+select('pieces','Pieces',['2','4'],o.pieces)+select('rank','Recommendation',ranks,o.rank)+note(o);
    case 'constellations': return select('level','Constellation',cons,o.level)+select('rank','Recommendation',ranks,o.rank)+note(o);
    case 'teams': return field('name','Team name',o.name)+teamSlots(o.members,ctx)+listView('alternatives',o.alternatives,ctx)+field('alt','Swap instructions',o.alt,'textarea')+note(o);
    case 'members': case 'alternatives': return pick('characters','item','Character',o.item);
    case 'substats': return select('item','Substat',[...stats,'HP','ATK','DEF'],o.item);
    case 'order': return select('item','Priority',talents,legacyCharacterLevel(o) ? '' : o.item);
    case 'targets': return select('talent','Talent',talents,o.talent)+select('level','Target level',levels,o.level)+note(o);
    case 'er': return field('label','Situation',o.label)+field('value','ER target or range',o.value);
    case 'rotation': case 'why': return field('text',list==='rotation'?'Step':'Note',o.text,'textarea');
    default: return '';
  }
}
// A team always has exactly four members, so the editor shows four fixed slots.
export const teamSize = 4;
function teamSlots(members=[], ctx) {
  const slots = Array.from({length:teamSize}, (_, i) => members?.[i] ?? '');
  return '<fieldset class="guide-edit-list guide-team-slots" data-edit-list="members" data-fixed-slots><legend>Team members (4 required)</legend>'
    +'<div data-edit-rows>'+slots.map((name,i)=>'<div class="guide-edit-row guide-team-slot" data-edit-row data-base="{}">'
      +catalogPicker('characters','item','Slot '+(i+1),name,ctx.catalog)+'</div>').join('')+'</div></fieldset>';
}
function rowView(list, value, ctx) {
  const o = typeof value === 'string' ? {item:value} : (value ?? {});
  return '<div class="guide-edit-row" data-edit-row data-base="'+e(JSON.stringify(o))+'">'+fields(list,o,ctx)
    +'<div class="guide-edit-row-actions"><button type="button" class="button" data-row-up>↑ <span>Move up</span></button><button type="button" class="button" data-row-remove>Remove</button></div></div>';
}
export function listView(list, rows=[], ctx={catalog:{}}) {
  const entries = list==='order' ? (rows ?? []).filter(entry=>!legacyCharacterLevel(entry)) : (rows ?? []);
  return '<fieldset class="guide-edit-list" data-edit-list="'+list+'"><legend>'+titles[list]+'</legend>'
    +'<div data-edit-rows>' +entries.map(x=>rowView(list,x,ctx)).join('')+'</div>'
    +'<button type="button" class="button" data-row-add>Add '+itemLabel[list]+'</button></fieldset>';
}
export function parseMainStatPriority(value) {
  const tokens=String(value ?? '').split(/\s*([>=])\s*/);
  return tokens.flatMap((item,i)=>i%2===0 && item.trim() ? [{item:item.trim(), relation:i===0?'>':tokens[i-1]}] : []);
}
export function formatMainStatPriority(rows) {
  return rows.reduce((result,row)=>result
    ? result + (row.relation==='=' ? ' = ' : ' > ') + row.item
    : row.item, '');
}
export function statsView(artifacts={},talent={},ctx) {
  const main=artifacts.main??{};
  const statsFor = slot => parseMainStatPriority(main[slot]);
  return '<fieldset class="guide-edit-list"><legend>Main stats</legend>'
    +'<small>List options in order. From the second option on, choose lower priority (&gt;) or the same priority (=).</small>'
    +mainStatSlots.map(slot=>listView(slot,statsFor(slot),ctx)).join('')+'</fieldset>'
    +'<fieldset class="guide-edit-list" data-sub-fields><legend>Substats</legend>'+listView('substats',artifacts.subs?.list,ctx)+'</fieldset>'
    +'<fieldset class="guide-edit-list" data-priority-fields><legend>Talent build</legend>'+listView('order',talent.order?.list,ctx)+listView('targets',talent.targets,ctx)+'</fieldset>';
}
function values(root) {
  const result={};
  if (!root) return result;
  for (const field of root.querySelectorAll('[data-val]')) {
    if (root.hasAttribute('data-edit-row') && field.closest('[data-edit-row]') !== root) continue;
    if (!root.hasAttribute('data-edit-row') && field.closest('[data-edit-row]')) continue;
    const value=String(field.value ?? '').trim();
    if(value) result[field.dataset.val]=value;
  }
  return result;
}
function scopedList(root,kind) {
  return [...root.querySelectorAll('[data-edit-list="'+kind+'"]')].find(list=>list.closest('[data-style-index]')===root.closest('[data-style-index]'));
}
function uniqueRows(rows,key) {
  const seen=new Set();
  return rows.filter(row=>{const keyValue=String(row[key]??'').trim().toLowerCase();if(!keyValue||seen.has(keyValue))return false;seen.add(keyValue);return true;});
}
export function readList(root,kind,ctx) {
  const list=scopedList(root,kind);
  if(!list) return [];
  const rows=[...list.querySelector(':scope > [data-edit-rows]').children].map(el=>{
    const v=values(el);
    const base=JSON.parse(el.dataset.base || '{}');
    if(kind==='weapons' && base.name!==v.name) delete base.rarity;
    if(kind==='weapons' && v.name) {
      const match=ctx.catalog.weapons?.find(row=>row.name===v.name);
      if(Number.isInteger(match?.rarity)) v.rarity=match.rarity;
    }
    const result={...Object.fromEntries(Object.entries(base).filter(([k])=>!['name','rank','pieces','level','note','item','relation','talent','alt','members','alternatives','id','label','url','version','checked','value','text'].includes(k))),...v};
    if(kind==='teams') {
      result.members=readList(el,'members',ctx);
      const alternatives=readList(el,'alternatives',ctx);
      if(alternatives.length)result.alternatives=alternatives;
    }
    if(kind==='sets' && typeof base.pieces==='number' && String(base.pieces)===v.pieces)result.pieces=base.pieces;
    return result;
  });
  if(mainStatSlots.includes(kind))return uniqueRows(rows,'item').slice(0,cap[kind]);
  if(kind==='members'||kind==='alternatives'||kind==='substats'||kind==='order')return uniqueRows(rows,'item').slice(0,cap[kind]).map(row=>row.item);
  if(kind==='constellations')return rows.filter(r=>r.level);
  if(kind==='weapons'||kind==='sets')return rows.filter(r=>r.name);
  if(kind==='targets')return rows.filter(r=>r.talent && r.level);
  if(kind==='teams')return rows.filter(r=>r.name && r.members.length);
  if(kind==='rotation'||kind==='why')return rows.filter(r=>r.text);
  return rows.filter(r=>r.label && r.value);
}
export function readBuildFields(root,ctx) {
  const priority=root.querySelector('[data-priority-fields]');
  return {
    main:Object.fromEntries(mainStatSlots.map(slot=>[slot,formatMainStatPriority(readList(root,slot,ctx))]).filter(([,value])=>value)),
    subs:{list:readList(root,'substats',ctx),...values(root.querySelector('[data-sub-fields]'))},
    order:{list:readList(root,'order',ctx),...values(priority)}
  };
}
export function readCatalogField(root, field) {
  return root.querySelector('[data-val="'+field+'"]')?.value || '';
}
export function buildEditorContext(catalog) {
  return {catalog:Object.fromEntries(imageKinds.map(k=>[k,[...(catalog[k]??[])].sort((a,b)=>a.name.localeCompare(b.name))]))};
}
export function connectGuideFields(form, ctx) {
  function renderResults(picker) {
    const input=picker.querySelector('[data-catalog-search]');
    const normalized = value => String(value).normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
    const needle=normalized(input.value);
    const all=ctx.catalog[picker.dataset.catalogPicker]??[];
    const matches=all.filter(row=>normalized(row.name).includes(needle));
    picker.querySelector('[data-picker-results]').innerHTML=matches.slice(0,20).map(row=>
      '<button type="button" class="button" data-pick-name="'+e(row.name)+'">'+picture(row,row.name)
      +'<span>'+e(row.name)+(row.rarity ? '<small>'+e(row.rarity)+'★</small>':'')+'</span></button>').join('')
      +(matches.length ? (matches.length>20?'<small>Type to narrow the results.</small>':'')
        : '<p>'+(!all.length?'Catalogue unavailable. Existing selections are kept.':'No matches.')+'</p>');
  }
  form.addEventListener('toggle',event=>{
    const picker=event.target.closest?.('[data-catalog-picker]');
    if(picker && event.target.open)renderResults(picker);
  },true);
  form.addEventListener('input',event=>{
    const field=event.target;
    if(field.matches('[data-catalog-search]'))renderResults(field.closest('[data-catalog-picker]'));
  });
  form.addEventListener('keydown',event=>{
    if(event.key==='Enter' && event.target.matches('[data-catalog-search]'))event.preventDefault();
  });
  form.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const pick=button.closest('[data-pick-name]');
    if(pick){
      const picker=pick.closest('[data-catalog-picker]');
      const name=pick.dataset.pickName, row=ctx.catalog[picker.dataset.catalogPicker]?.find(x=>x.name===name);
      if(!row)return;
      picker.querySelector('input[type="hidden"]').value=name;
      picker.querySelector('[data-picked]').innerHTML=picture(row,name)+'<span>'+e(name)+'</span>';
      const label=picker.firstElementChild.textContent;
      const summary=picker.querySelector('summary');
      summary.setAttribute('aria-label',label+': '+name);
      picker.querySelector('details').open=false;
      summary.focus();
      return;
    }
    if(button.matches('[data-row-add]')) {
      const list=button.closest('[data-edit-list]');
      const container=list.querySelector(':scope > [data-edit-rows]');
      const type=list.dataset.editList;
      if(container.children.length >= (cap[type]??40)) return;
      container.insertAdjacentHTML('beforeend',rowView(type,{},ctx));
      container.lastElementChild.querySelector('summary,input:not([type="hidden"]),select,textarea')?.focus();
      return;
    }
    if(button.matches('[data-row-up],[data-row-remove]')) {
      const row=button.closest('[data-edit-row]');
      const list=row.closest('[data-edit-list]');
      if(button.hasAttribute('data-row-remove')) {
        row.remove();
        list.querySelector(':scope > [data-row-add]')?.focus();
      } else if(row.previousElementSibling) {
        const previous=row.previousElementSibling;
        if(mainStatSlots.includes(list.dataset.editList)) {
          const currentRelation=row.querySelector('[data-val="relation"]');
          const previousRelation=previous.querySelector('[data-val="relation"]');
          [currentRelation.value, previousRelation.value]=[previousRelation.value, currentRelation.value];
        }
        row.parentNode.insertBefore(row,previous);
        button.focus();
      }
    }
  });
}
