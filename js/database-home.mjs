import { icon } from './icons.mjs?v=20261224.standard-color';
import { sectionSwitch } from './section-switch.mjs?v=20261205.settings-switch';
import { leyraCatalogue, lookupKey } from './leyra-catalogue-preview.mjs?v=20261219.leyra-dev';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';

const entries = [
  { key:'characters', title:'Characters', kind:'Character', glyph:'nav-portrait', description:'Talents and ascension', image:'assets/database-rotation/furina-icon.webp' },
  { key:'weapons', title:'Weapons', kind:'Weapon', glyph:'sword', description:'Stats and passives', image:'assets/database-rotation/moonshard.webp' },
  { key:'artifacts', title:'Artifacts', kind:'Artifact set', glyph:'builds', description:'Pieces and set bonuses', image:'assets/database-rotation/whimsy.webp' },
];

const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const byName = new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const key = value => lookupKey(value).trim().replace(/\s+/g,' ');
const url = (category,id) => '#' + category + '/' + (category==='characters'?'c-':'') + encodeURIComponent(id);

export function databaseSwitch(current, detail = false, loading = false) {
  const tabs = [{key:'database',title:'Database'}, ...entries].map(({key,title}) => ({key,title,to:'#'+key}));
  return sectionSwitch('Database',tabs,current,detail,loading);
}

export function databaseHome(loading = false) {
  const shortcuts = entries.map(({key,title,description,image}) =>
    '<'+(loading?'div':'a')+' class="database-overview-shortcut"'+(loading?'':' href="#'+key+'"')+'>' +
    (loading?'<span class="database-overview-art"></span>':'<img class="database-overview-art" src="'+image+'" width="56" height="56" alt="" decoding="async">') +
    '<span><strong>'+title+'</strong><small>'+description+'</small></span><span class="database-overview-arrow" aria-hidden="true">→</span>' +
    '</'+(loading?'div':'a')+'>').join('');
  return '<div class="database-atlas database-overview'+(loading?' database-overview-loading':'')+'"'+(loading?' aria-hidden="true" inert':'')+'>' +
    '<header class="database-overview-head"><div><p class="database-overview-kicker">Teyvat reference</p>' +
    '<h1 class="database-overview-title">Database</h1>' +
    '<p class="database-overview-lede">Characters, weapons and artifact sets behind your builds.</p></div>' +
    '<p class="database-overview-version" hidden></p></header>' +
    '<form class="database-overview-search" role="search" aria-label="Database search">' +
      '<label class="sr-only" for="database-overview-query">Search the Database</label>' +
      '<div class="database-overview-field">'+icon('search',20)+'<input id="database-overview-query" type="search" autocomplete="off" maxlength="80" spellcheck="false" placeholder="Search characters, weapons, and artifact sets…" aria-controls="database-overview-results"'+(loading?' disabled':'')+'></div>' +
    '</form>' +
    '<div class="database-overview-status" role="status" hidden></div>' +
    '<div id="database-overview-results" class="database-overview-results" hidden></div>' +
    '<section class="database-overview-browse" aria-label="Browse categories"><h2>Browse categories</h2><div class="database-overview-shortcuts">'+shortcuts+'</div></section>' +
    '<section class="database-overview-new" aria-label="New catalogue entries" hidden></section></div>';
}

function scoreRow(item, needle) {
  const id = String(item.id ?? '');
  const name = key(item.name);
  if (!name || !/^\d{1,10}(?:-\d{1,10})?$/.test(id)) return -1;
  if (name === needle || id === needle) return 3;
  if (name.startsWith(needle) || (id==='10000005' && 'traveler'.startsWith(needle))) return 2;
  return needle.split(' ').every(word=>name.includes(word)) ? 1 : -1;
}

export function searchDatabaseOverview(groups, query) {
  const needle=key(query);
  if (!needle) return [];
  return entries.flatMap(entry=>{
    const candidates=(groups?.[entry.key] ?? []).flatMap(item=>{
      if (!item) return [];
      const id=String(item.id ?? '');
      // The short list should not fill with the elemental variants of one character.
      if (entry.key==='characters' && id.includes('-') && needle!==id) return [];
      const score=scoreRow(item,needle);
      return score<0 ? [] : [{item:{...item,id},score}];
    });
    candidates.sort((a,b)=>b.score-a.score || byName.compare(a.item.name,b.item.name));
    return candidates.length ? [{...entry, count:candidates.length, items:candidates.slice(0,6).map(row=>row.item)}] : [];
  });
}

function resultRow(entry,item) {
  const src=gameImage(gameAsset(item.icon));
  const art=src
    ? '<img src="'+e(src)+'" width="32" height="32" alt="" loading="lazy" decoding="async" data-fallback referrerpolicy="no-referrer">'
    : '<span aria-hidden="true">'+icon(entry.glyph,18)+'</span>';
  return '<li><a href="'+e(url(entry.key,item.id))+'">'+art+'<strong>'+e(item.name)+'</strong><small>'+entry.kind+'</small></a></li>';
}

function resultSections(groups) {
  return groups.map(entry=>'<section><h2>'+entry.title+'</h2><ul>'+entry.items.map(item=>resultRow(entry,item)).join('')+'</ul>'+
    (entry.count>entry.items.length?'<p class="database-overview-more">Refine your search to see other matches.</p>':'')+'</section>').join('');
}

function newest(snapshot) {
  const items=entries.flatMap(entry=>(snapshot.groups[entry.key] ?? [])
    .filter(row=>row.introduced===snapshot.version).slice(0,3)
    .map(item=>resultRow(entry,item)));
  return items.length ? '<h2>New in '+e(snapshot.version)+'</h2><ul>'+items.join('')+'</ul>' : '';
}

export function connectDatabaseArt(root, active, readCatalogue = leyraCatalogue) {
  const form=root.querySelector('.database-overview-search');
  const input=form?.querySelector('input');
  if (!input) return () => {};
  const results=root.querySelector('.database-overview-results');
  const status=root.querySelector('.database-overview-status');
  const fresh=root.querySelector('.database-overview-new');
  let alive=true, loading=false, failed=false, snapshot;
  const live=()=>alive && active();
  const setStatus=message=>{status.textContent=message; status.hidden=!message;};
  function render() {
    if (!live()) return;
    if (!key(input.value)) {
      results.hidden=true;
      results.replaceChildren();
      setStatus('');
      return;
    }
    const matches=snapshot ? searchDatabaseOverview(snapshot.groups,input.value) : [];
    results.hidden=!matches.length;
    results.innerHTML=resultSections(matches);
    const count=matches.reduce((n,entry)=>n+entry.count,0);
    setStatus(failed?'Search could not load. Edit your search to retry.':!snapshot?'Loading catalogue…':
      !count?'No matches. Try another name.':count===1?'1 match':count+' matches');
  }
  async function ensureCatalogue() {
    if (loading || snapshot || !live()) return;
    loading=true;
    failed=false;
    render();
    try {
      const loaded=await readCatalogue();
      if (!live()) return;
      snapshot=loaded;
      fresh.innerHTML=newest(snapshot);
      fresh.hidden=!fresh.innerHTML;
      const version=root.querySelector('.database-overview-version');
      if (version && snapshot.version) { version.textContent='Updated for Version '+snapshot.version; version.hidden=false; }
    } catch { failed=true; }
    finally { loading=false; render(); }
  }
  const onInput=()=>{render(); if(key(input.value)) void ensureCatalogue();};
  const onSubmit=event=>{event.preventDefault(); onInput();};
  input.addEventListener('input',onInput);
  form.addEventListener('submit',onSubmit);
  void ensureCatalogue();
  return () => {
    alive=false;
    input.removeEventListener('input',onInput);
    form.removeEventListener('submit',onSubmit);
  };
}
