import { teamSwapLists, teamSwapSelection } from './guide-team-swaps.mjs?v=20261218.slot-alternatives';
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
const titles = {goals:'Stat targets',sands:'Sands', goblet:'Goblet', circlet:'Circlet',weapons:'Weapons', constellations:'Constellations', sets:'Artifact sets', teams:'Teams', members:'Team members', alternatives:'Alternative characters', substats:'Substat priority', order:'Talent priority', targets:'Talent targets', er:'Energy Recharge', rotation:'Rotation', why:'Why it works'};
const itemLabel = {goals:'target',sands:'main stat', goblet:'main stat', circlet:'main stat',weapons:'weapon', constellations:'constellation', sets:'artifact set', teams:'team', members:'character', alternatives:'alternative', substats:'substat', order:'priority', targets:'talent target', er:'ER target', rotation:'step', why:'note'};

export function catalogueImage(row) {
  return row?.image || (row?.icon ? gameImage(gameAsset(row.icon)) : '') || '';
}
export function editorIconSources(row) {
  const original = gameAsset(row?.icon);
  const preferred = original && gameImage(original);
  const onSite = preferred && preferred !== original ? preferred : '';
  const generic = /^UI_RelicIcon_/.test(row?.icon ?? '') ? new URL('../assets/guide-icons/artifact-sands.png', import.meta.url).href : '';
  // These legacy sets have no portrait at the catalogue's Enka icon URL.
  if (!onSite && !row?.image && /^UI_RelicIcon_(?:15004_1|15012_3)$/.test(row?.icon ?? '')) return [generic];
  return [...new Set([onSite, row?.image, original, generic].filter(Boolean))];
}
function picture(row, name='') {
  const [src, ...fallback] = editorIconSources(row);
  const initial = '<span class="guide-picker-icon">'+e((name || '?').slice(0,1))+'</span>';
  const img = src ? '<img src="'+e(src)+'" data-studio-icon data-icon-fallbacks="'+e(JSON.stringify(fallback))+'" alt="" width="34" height="34" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '';
  return '<span class="studio-picker-picture" aria-hidden="true">'+initial+img+'</span>';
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

function benchmarks(o) {
  return '<details class="gi-benchmark-editor"><summary>Optional damage comparison</summary>'
    +field('personal','Personal DPS (% of baseline)',o.personal)
    +field('teamDps','Team DPS (% of baseline)',o.teamDps)
    +field('basis','Source, baseline and assumptions',o.basis)+'</details>';
}
function fields(list,o,ctx) {
  const pick = (kind,key,label,value) => catalogPicker(kind,key,label,value,ctx.catalog);
  switch(list) {
    case 'sands': case 'goblet': case 'circlet': {
      const labels=Object.fromEntries(mainStatRelations.map(({value,label})=>[value,label]));
      return select('item','Main stat',mainStatChoices[list],o.item)
        +'<div class="guide-main-relation">'+select('relation','Compared with previous',Object.keys(labels),o.relation || '>',labels)+'</div>';
    }
    case 'goals': return select('stat','Stat',['HP','ATK','DEF','CRIT Rate','CRIT DMG','Energy Recharge','Elemental Mastery'],o.stat)+field('value','Target or range',o.value)+note(o);
    case 'weapons': return pick('weapons','name','Weapon',o.name)+select('rank','Recommendation',ranks,o.rank)+select('refinement','Refinement',['R1','R2','R3','R4','R5'],o.refinement)+note(o)+benchmarks(o);
    case 'sets': return pick('artifacts','name','Artifact set',o.name)+select('pieces','Pieces',['2','4'],o.pieces)+select('rank','Recommendation',ranks,o.rank)+note(o);
    case 'constellations': return select('level','Constellation',cons,o.level)+select('rank','Recommendation',[...ranks,'S+','S','A','B','C','D'],o.rank)+select('stop','Investment',['Recommended stop'],o.stop)+note(o)+benchmarks(o);
    case 'teams': return field('name','Team name',o.name)+select('difficulty','Difficulty',['Easy','Moderate','Advanced'],o.difficulty)+teamSlots(o,ctx)+field('alt','Swap instructions',o.alt,'textarea')+note(o);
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
function teamSlots(team, ctx) {
  const slots = Array.from({length:teamSize}, (_, i) => team.members?.[i] ?? '');
  const {bySlot,suggestions} = teamSwapLists(team);
  return '<fieldset class="guide-edit-list guide-team-slots" data-edit-list="members" data-fixed-slots><legend>Team members (4 required)</legend>'
    +'<div data-edit-rows>'+slots.map((name,i)=>'<div class="guide-edit-row guide-team-slot" data-edit-row data-base="{}">'
      +catalogPicker('characters','item','Slot '+(i+1),name,ctx.catalog)
      +'<div data-slot-alternatives>'
      +listView('alternatives',bySlot[i+1],ctx,{label:'Slot '+(i+1)+' alternatives',disabled:!name})
      +'</div></div>').join('')+'</div></fieldset>'
    +(suggestions.length?'<div data-unassigned-alternatives>'+listView('alternatives',suggestions,ctx,{label:'Unassigned suggestions'})+'</div>':'');
}
function rowView(list, value, ctx) {
  const o = typeof value === 'string' ? {item:value} : (value ?? {});
  return '<div class="guide-edit-row" data-edit-row data-list-kind="'+list+'" data-base="'+e(JSON.stringify(o))+'">'+fields(list,o,ctx)
    +'<div class="guide-edit-row-actions"><button type="button" class="button" data-row-up aria-label="Move up">↑</button><button type="button" class="button" data-row-down aria-label="Move down">↓</button><button type="button" class="button" data-row-remove>Remove</button></div></div>';
}
export function listView(list, rows=[], ctx={catalog:{}}, {label=titles[list],disabled=false}={}) {
  const entries = list==='order' ? (rows ?? []).filter(entry=>!legacyCharacterLevel(entry)) : (rows ?? []);
  return '<fieldset class="guide-edit-list" data-edit-list="'+list+'"><legend>'+e(label)+'</legend>'
    +'<div data-edit-rows>' +entries.map(x=>rowView(list,x,ctx)).join('')+'</div>'
    +'<button type="button" class="button" data-row-add'+(disabled?' disabled':'')+'>Add '+itemLabel[list]+'</button></fieldset>';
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
export function statsView(artifacts={},talent={},ctx, includeTalents = true) {
  const main=artifacts.main??{};
  const statsFor = slot => parseMainStatPriority(main[slot]);
  return '<fieldset class="guide-edit-list"><legend>Main stats</legend>'
    +'<small>List options in order. From the second option on, choose lower priority (&gt;) or the same priority (=).</small>'
    +mainStatSlots.map(slot=>listView(slot,statsFor(slot),ctx)).join('')+'</fieldset>'
    +'<fieldset class="guide-edit-list" data-sub-fields><legend>Substats</legend>'+listView('substats',artifacts.subs?.list,ctx)+'</fieldset>'
    +(includeTalents ? talentView(talent,ctx) : '');
}
export function talentView(talent={},ctx) {
  return '<fieldset class="guide-edit-list" data-priority-fields><legend>Talent build</legend>'+listView('order',talent.order?.list,ctx)+listView('targets',talent.targets,ctx)+'</fieldset>';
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
    const result={...Object.fromEntries(Object.entries(base).filter(([k])=>!['name','rank','pieces','level','note','item','relation','talent','alt','members','alternatives','id','label','url','version','checked','value','text','stat','refinement','difficulty','personal','teamDps','basis','stop','swapSlot','slotAlternatives'].includes(k))),...v};
    if(kind==='teams') {
      result.members=readList(el,'members',ctx);
      const fixed = scopedList(el,'members');
      const slots = [...(fixed?.querySelector(':scope > [data-edit-rows]').children ?? [])];
      const bySlot = teamSwapSelection(result.members,slots.map(slot=>({
        original:values(slot).item,
        alternatives:readList(slot.querySelector('[data-slot-alternatives]') ?? slot,'alternatives',ctx)
      })));
      if(Object.keys(bySlot).length)result.slotAlternatives=bySlot;
      const unassigned = el.querySelector(':scope > [data-unassigned-alternatives]');
      const suggestions = unassigned ? readList(unassigned,'alternatives',ctx) : [];
      if(suggestions.length)result.alternatives=suggestions;
    }
    if(kind==='sets' && typeof base.pieces==='number' && String(base.pieces)===v.pieces)result.pieces=base.pieces;
    return result;
  });
  if(mainStatSlots.includes(kind))return uniqueRows(rows,'item').slice(0,cap[kind]);
  if(kind==='members'||kind==='alternatives'||kind==='substats'||kind==='order')return uniqueRows(rows,'item').slice(0,cap[kind]).map(row=>row.item);
  if(kind==='goals')return rows.filter(r=>r.stat && r.value);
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
// The same catalogue stays available to read old drafts. The picker only offers usable weapons.
export function studioCatalogueChoices(ctx, kind) {
  const all = ctx.catalog[kind] ?? [];
  if (kind !== 'weapons' || !ctx.weaponType) return all;
  const normalize = value => String(value ?? '').toLowerCase().replace(/^weapon_/, '').replace(/[\s_-]/g, '');
  return all.filter(row => normalize(row.type || row.weaponType || row.weapon) === normalize(ctx.weaponType));
}

export function connectGuideFields(form, ctx) {
  const modal = document.createElement('dialog');
  modal.className = 'studio-catalog-dialog';
  modal.setAttribute('aria-labelledby', 'studio-catalog-title');
  modal.innerHTML = '<header><h2 id="studio-catalog-title"></h2><button class="button" type="button" data-studio-pick-close aria-label="Close picker">✕</button></header>'
    +'<label class="guide-field"><span class="sr-only">Search catalogue</span><input type="search" data-catalog-search placeholder="Search…"></label>'
    +'<div class="studio-catalog-grid" data-picker-results></div>';
  form.append(modal);
  const recover = img => {
    const next = JSON.parse(img.dataset.iconFallbacks || '[]');
    if(next.length){
      img.src = next.shift();
      img.dataset.iconFallbacks = JSON.stringify(next);
    }else img.hidden = true;
  };
  form.addEventListener('error', event=>{
    const img = event.target;
    if(img.matches?.('img[data-studio-icon]') && !img.hidden) recover(img);
  }, true);
  // Cached failures may have fired before the editor hooked up its listener.
  for(const img of form.querySelectorAll('img[data-studio-icon]')) {
    if(img.complete && !img.naturalWidth) recover(img);
  }
  const title = modal.querySelector('h2');
  const search = modal.querySelector('[data-catalog-search]');
  const results = modal.querySelector('[data-picker-results]');
  const normalize = value => String(value).normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
  const labels = { weapons:'weapon', artifacts:'artifact set', characters:'character' };
  const addKind = {weapons:'weapons', sets:'artifacts', alternatives:'characters'};
  let target;

  function renderResults() {
    if (!target) return;
    const all = studioCatalogueChoices(ctx, target.kind);
    const needle = normalize(search.value);
    const matches = all.filter(row=>normalize(row.name).includes(needle));
    results.innerHTML = matches.map(row=>
      '<button type="button" class="studio-catalog-tile" title="'+e(row.name)+'" data-pick-name="'+e(row.name)+'" data-rarity="'+e(row.rarity || '')+'">'+picture(row,row.name)
      +'<span class="studio-catalog-name">'+e(row.name)+'</span>'
      +(row.rarity ? '<small>'+e(row.rarity)+'★</small>':'<span aria-hidden="true"></span>')+'</button>').join('')
      || '<p>'+(all.length ? 'No matches.' : 'No matching catalogue entries. Existing selections are kept.')+'</p>';
  }
  function openPicker(kind, trigger, apply) {
    target = {kind,trigger,apply};
    title.textContent = 'Select '+labels[kind]+(kind==='weapons' && ctx.weaponType ? ' · '+ctx.weaponType : '');
    search.value = '';
    renderResults();
    results.scrollTop = 0;
    modal.showModal();
    search.focus();
  }
  function pickValue(picker, row) {
    const field = picker.querySelector('input[type="hidden"]');
    field.value = row.name;
    const slot = picker.parentElement?.matches('.guide-team-slot') ? picker.parentElement : null;
    const add = slot?.querySelector('[data-slot-alternatives] [data-row-add]');
    if (add) add.disabled = false;
    picker.querySelector('[data-picked]').innerHTML = picture(row,row.name)+'<span>'+e(row.name)+'</span>';
    picker.querySelector('summary').setAttribute('aria-label',picker.firstElementChild.textContent+': '+row.name);
    field.dispatchEvent(new Event('change', {bubbles:true}));
  }
  search.addEventListener('input',renderResults);
  search.addEventListener('keydown',event=>{ if(event.key==='Enter') event.preventDefault(); });
  modal.querySelector('[data-studio-pick-close]').addEventListener('click',()=>modal.close());
  modal.addEventListener('click',event=>{ if(event.target===modal) modal.close(); });
  modal.addEventListener('close',()=>{ target?.trigger?.focus(); target=undefined; });

  form.addEventListener('click',event=>{
    const summary=event.target.closest('summary');
    const picker=summary?.closest('[data-catalog-picker]');
    if(picker) {
      event.preventDefault();
      openPicker(picker.dataset.catalogPicker, summary, row=>{pickValue(picker,row);return summary;});
      return;
    }
    const button=event.target.closest('button');
    if(!button)return;
    const pick=button.closest('[data-pick-name]');
    if(pick && target && modal.contains(pick)){
      const row=studioCatalogueChoices(ctx,target.kind).find(x=>x.name===pick.dataset.pickName);
      if(!row)return;
      target.trigger=target.apply(row) || target.trigger;
      modal.close();
      return;
    }
    if(button.matches('[data-row-add]')) {
      const list=button.closest('[data-edit-list]');
      const container=list.querySelector(':scope > [data-edit-rows]');
      const type=list.dataset.editList;
      if(container.children.length >= (cap[type]??40)) return;
      if(addKind[type]){
        openPicker(addKind[type],button,row=>{
          container.insertAdjacentHTML('beforeend',rowView(type,{},ctx));
          const card=container.lastElementChild;
          pickValue(card.querySelector('[data-catalog-picker]'),row);
          return card.querySelector('[data-val="rank"]') || card.querySelector('summary');
        });
      }else{
        container.insertAdjacentHTML('beforeend',rowView(type,{},ctx));
        container.lastElementChild.querySelector('summary,input:not([type="hidden"]),select,textarea')?.focus();
      }
      return;
    }
    if(button.matches('[data-row-up],[data-row-down],[data-row-remove]')) {
      const row=button.closest('[data-edit-row]');
      const list=row.closest('[data-edit-list]');
      if(button.hasAttribute('data-row-remove')) {
        row.remove();
        list.querySelector(':scope > [data-row-add]')?.focus();
      } else {
        const up = button.hasAttribute('data-row-up');
        const other = up ? row.previousElementSibling : row.nextElementSibling;
        if(!other)return;
        if(mainStatSlots.includes(list.dataset.editList)) {
          const currentRelation=row.querySelector('[data-val="relation"]');
          const otherRelation=other.querySelector('[data-val="relation"]');
          [currentRelation.value, otherRelation.value]=[otherRelation.value, currentRelation.value];
        }
        row.parentNode.insertBefore(up ? row : other, up ? other : row);
        const nextControl = (up ? row.previousElementSibling : row.nextElementSibling) ? button : row.querySelector(up ? '[data-row-down]' : '[data-row-up]');
        nextControl?.focus();
      }
      form.dispatchEvent(new Event('change', {bubbles:true}));
    }
  });
}
