import { travelerBase, travelerBases, travelerElement, travelerElements, travelerForm, travelerId, travelerPortraitFiles, travelerSearch } from './traveler-planning.mjs?v=20261204.planner-merged-traveler';
import { slugify } from './guide-store.mjs?v=20261214.guide-no-sources';
import { officialCharacterVisuals } from './official-character-art.mjs?v=20261214.website-artwork-guides';
import { navigate, routeHref } from './routes.mjs?v=20261214.guides';
import { publishedGameDetail } from './game-details.mjs';
import { publishedCatalogue } from './collection-catalogue.mjs?v=20261214.website-artwork-guides';
import { rvDisplayPoints, rvDisplayScore } from './rv-display.mjs?v=20261204.leyra-dev-rv-cap99';
import { gameAsset, gameImage, isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { escapeText as e } from './views.mjs?v=20261210.archive-privacy';
import { weaponCardStatChips } from './personal-card.mjs?v=20261210.archive-privacy';
import { icon } from './icons.mjs?v=20261206.release-v2';

import { databaseCategoryHero } from './database-category-hero.mjs?v=20261208.public-skeleton-parity';

const endpoint='https://rtofktdkjdblvwozdwil.supabase.co/functions/v1/leyra-game';
export const categories={characters:'Characters',weapons:'Weapons',artifacts:'Artifacts'};
export const categoryIcons={characters:'users',weapons:'sword',artifacts:'builds'};
export const elementOrder=['Pyro','Hydro','Dendro','Electro','Anemo','Cryo','Geo'];
const weapons=['Sword','Claymore','Polearm','Bow','Catalyst'];
const number = new Intl.NumberFormat('en-GB',{maximumFractionDigits:2});
const n = value => Number.isFinite(value)?number.format(value):'—';
const url = (category,id) => `#${category}/${category==='characters'?'c-':''}${encodeURIComponent(id)}`;
export function databasePreviewHref(category, id) {
  const home = routeHref('#home');
  return (home.startsWith('/') ? home : '') + url(category,id);
}
function followGuideDatabaseLink(event, link) {
  const {rankingCategory: category, rankingId: id} = link.dataset;
  if (!['weapons','artifacts'].includes(category) || !/^\d{1,10}$/.test(id ?? '') || Number(id) === 0) return;
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(url(category,id));
}
const values = list => list.map(x=>[x,x]);
const field = (name,label,options,first) => `<label class="game-filter"><span>${label}</span><select name="${name}">${first?`<option value="">${first}</option>`:''}${options.map(([value,text])=>`<option value="${e(value)}">${e(text)}</option>`).join('')}</select></label>`;
const text = value => value ? `<p class="game-description">${e(value)}</p>` : '';
const image = (name,className='game-icon',loading='lazy',localSrc='') => {
  const src=localSrc||gameAsset(name);
  const fallback=typeof name==='string' && name.endsWith('_HD') ? gameAsset(name.slice(0,-3)) : null;
  return src ? `<img class="${className}" width="64" height="64" src="${gameImage(src)}" loading="${loading}" decoding="async" alt="" data-fallback${fallback?` data-game-icon-fallback="${fallback}"`: ''} referrerpolicy="no-referrer">` : `<span class="${className} image-placeholder">${icon('spark')}</span>`;
};
let release;
async function request(params={}, timeout=10000){
  const href=new URL(endpoint);
  for(const [key,value] of Object.entries(params))if(value!=null && value!=='')href.searchParams.set(key,value);
  const response=await fetch(href,{signal:AbortSignal.timeout(timeout)});
  if(!response.ok){
    if(response.status===404)return null;
    throw new Error('Game data is temporarily unavailable. Please try again.');
  }
  return response.json();
}
async function getRelease(){
  if(!release || release.until<Date.now()){
    const entry={until:Date.now()+60_000,promise:request({},2500)};
    release=entry;
    entry.promise.catch(()=>{if(release===entry)entry.until=Date.now()+15_000;});
  }
  return release.promise;
}
async function gameData(params){
  const state=await getRelease();
  if(!state?.release)throw new Error('The game database is awaiting its first publication.');
  return request({...params,revision:state.release});
}

const localName=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const localKey=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();

// Introduction patches from the bundled Genshin-DB snapshot; latest additions use the 7.3 catalogue.
const characterRelease = new Map(Object.entries({
  '1.0':[10000003,10000005,10000006,10000007,10000014,10000015,10000016,10000020,10000021,10000022,10000023,10000024,10000025,10000027,10000029,10000031,10000032,10000034,10000035,10000036,10000041,10000042,10000043],
  '1.1':[10000030,10000033,10000039,10000044],
  '1.2':[10000037,10000038],
  '1.3':[10000026,10000046],
  '1.4':[10000045],
  '1.5':[10000048,10000051],
  '1.6':[10000047],
  '2.0':[10000002,10000049,10000053],
  '2.1':[10000052,10000054,10000056,10000062],
  '2.2':[10000050],
  '2.3':[10000055,10000057],
  '2.4':[10000063,10000064],
  '2.5':[10000058],
  '2.6':[10000066],
  '2.7':[10000060,10000065],
  '2.8':[10000059],
  '3.0':[10000067,10000068,10000069],
  '3.1':[10000070,10000071,10000072],
  '3.2':[10000073,10000074],
  '3.3':[10000075,10000076],
  '3.4':[10000077,10000078],
  '3.5':[10000079,10000080],
  '3.6':[10000081,10000082],
  '3.7':[10000061],
  '4.0':[10000083,10000084,10000085],
  '4.1':[10000086,10000087],
  '4.2':[10000088,10000089],
  '4.3':[10000090,10000091],
  '4.4':[10000092,10000093],
  '4.5':[10000094],
  '4.6':[10000096],
  '4.7':[10000095,10000097,10000098],
  '4.8':[10000099],
  '5.0':[10000100,10000101,10000102],
  '5.1':[10000103],
  '5.2':[10000104,10000105],
  '5.3':[10000106,10000107,10000108],
  '5.4':[10000109],
  '5.5':[10000110,10000111],
  '5.6':[10000112,10000113],
  '5.7':[10000114,10000115],
  '5.8':[10000116],
  '6.0':[10000119,10000120,10000121],
  '6.1':[10000117,10000118,10000122],
  '6.2':[10000123,10000124],
  '6.3':[10000125,10000126,10000127],
  '6.4':[10000128],
  '6.5':[10000130],
  '6.6':[10000129,10000131,10000132],
  '6.7':[10000133],
  '7.0':[10000148,10000150],
  '7.1':[10000140,10000143],
  '7.2':[10000136,10000137],
  '7.3':[10000149,10000147],
}).flatMap(([version,ids])=>{
  const [major,minor]=version.split('.').map(Number);
  return ids.map(id=>[String(id),major*100+minor]);
}));
async function localRows(category,{query='',sort='name',region=''}={},groups=[]){
  const needle=localKey(query.trim());
  const catalogue=await publishedCatalogue(category);
  const items=category==='characters' ? archiveTravelerRows(catalogue,{query,region},groups,true) : catalogue;
  const rows=items.filter(item=>item.groupedTraveler || (
    (!needle||localKey(item.name).includes(needle)||String(item.id)===needle) &&
    groups.every(([key,selected])=>!selected.length || (
      key==='rarity' ? (item.rarities??[item.rarity]).some(value=>selected.includes(String(value)))
        : selected.includes(item[key])
    ))));
  const byName=(a,b)=>localName.compare(a.name,b.name)||localName.compare(a.id,b.id);
  const elementIndex=item=>elementOrder.includes(item.element)?elementOrder.indexOf(item.element):elementOrder.length;
  if (category==='characters' && ['release','release_old'].includes(sort)) {
    const age=item=>characterRelease.get(String(item.id)) ?? 0;
    return rows.sort((a,b)=>(sort==='release' ? age(b)-age(a) : age(a)-age(b))||byName(a,b));
  }
  if (sort === 'release') return rows;
  if (sort === 'release_old') return rows.reverse();
  rows.sort(sort==='rarity'?(a,b)=>qualityTone(b)-qualityTone(a)||byName(a,b)
    :sort==='element'?(a,b)=>elementIndex(a)-elementIndex(b)||byName(a,b)
    :byName);
  return rows;
}
async function localDirectory(category,base,groups,offset){
  const rows=await localRows(category,base,groups);
  return {rows:rows.slice(offset,offset+24),hasMore:offset+24<rows.length,local:true};
}
async function localItem(category,id){
  const rows=(await publishedCatalogue(category))??[];
  return rows.find(item=>String(item.id)===String(id));
}

const directoryCache = new Map();
async function directoryData(params) {
  // Keep the published release and query in the key; never reuse an obsolete version.
  const state = await getRelease();
  if (!state?.release) throw new Error('The game database is awaiting its first publication.');
  const query = { ...params, revision:state.release };
  const key = JSON.stringify(query);
  let entry = directoryCache.get(key);
  if (entry?.until > Date.now()) return entry.promise;
  directoryCache.delete(key);
  if (directoryCache.size >= 24) directoryCache.delete(directoryCache.keys().next().value);
  entry = { until:Date.now() + 60_000, promise:request(query) };
  directoryCache.set(key,entry);
  void entry.promise.then(result => {
    if (!Array.isArray(result?.rows) && directoryCache.get(key) === entry) directoryCache.delete(key);
  }, () => { if (directoryCache.get(key) === entry) directoryCache.delete(key); });
  return entry.promise;
}

export async function publishedCharacterOptions() {
  try{
    const state=await getRelease();
    if(!state?.release)throw new Error('The character database is unavailable.');
    const result=[];
    for(let offset=0;offset<=10000;offset+=24){
      const page=await request({category:'characters',sort:'name',revision:state.release,offset});
      if(!Array.isArray(page?.rows))throw new Error('The character database is unavailable.');
      result.push(...page.rows.map(({id,name,icon})=>({id,name,icon})));
      if(!page.hasMore)return result;
    }
  }catch{ /* Return a complete local list rather than a partial published one. */ }
  return (await localRows('characters')).map(({id,name,icon})=>({id,name,icon}));
}

export async function publishedCharacters(element){
  let rows;
  try { rows=(await gameData({category:'characters',element,sort:'name'}))?.rows; }
  catch{ /* Use the bundled catalogue. */ }
  if(!Array.isArray(rows)){
    rows=(await localRows('characters',{},element?[['element',[element]]]:[])).slice(0,24);
  }
  return rows.map(x=>({id:'c-'+x.id,name:x.name,portrait:gameAsset(x.icon),element:x.element}));
}
function facts(pairs){
  return `<dl class="game-facts">${pairs.filter(([,value])=>value!=null&&value!=='').map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`;
}
const rarity = item => { const values=(item.rarities??[item.rarity]).filter(Boolean);return values.length?values.join(' / ')+'★':''; };
const filterAssets={element:{Pyro:'UI_Buff_Element_Fire',Hydro:'UI_Buff_Element_Water',Dendro:'UI_Buff_Element_Grass',Electro:'UI_Buff_Element_Electric',Anemo:'UI_Buff_Element_Wind',Cryo:'UI_Buff_Element_Ice',Geo:'UI_Buff_Element_Rock'},weapon:{Sword:'UI_EquipIcon_Sword',Claymore:'UI_EquipIcon_Claymore',Polearm:'UI_EquipIcon_Pole',Bow:'UI_EquipIcon_Bow',Catalyst:'UI_EquipIcon_Catalyst'}};
function filterIcon(name,value){
 const assets=filterAssets[name];
 if(!assets || !Object.hasOwn(assets,value)) return '';
 const src=name==='weapon'
   ? `https://gi.yatta.moe/assets/UI/UI_GachaTypeIcon_${value==='Polearm'?'Pole':value}.png`
   : gameImage(gameAsset(assets[value]));
 const fallback=name==='element' && value==='Cryo' ? 'https://gi.yatta.moe/assets/UI/UI_Buff_Element_Ice.png':'';
 const initial=name==='weapon' && value==='Claymore' ? 'Cl' : String(value).slice(0,2);
 return `<img class="game-filter-icon" data-alt-src="${fallback}" src="${e(src)}" width="24" height="24" alt="" referrerpolicy="no-referrer"><span class="game-filter-initial" aria-hidden="true">${e(initial)}</span>`;
}
function recoverFilterIcon(img){
 if(!img.matches?.('img.game-filter-icon')) return;
 if(img.dataset.altSrc){
   const next=img.dataset.altSrc;
   delete img.dataset.altSrc;
   img.src=next;
 }else img.remove();
}
const toolbarElements=['Anemo','Geo','Electro','Dendro','Hydro','Pyro','Cryo'];
function gameFacet(name,label,items){
 const iconFacet=name!=='rarity';
 return `<fieldset class="game-chip-group game-facet-${name}" data-game-facet>
   <legend class="sr-only">${e(label)}</legend>
   <div class="game-chip-row team-element-switch" style="--game-facet-count:${items.length+1}">
     <button type="button" class="team-element-option game-facet-all" data-game-facet-all aria-pressed="true" aria-label="All ${e(label.toLowerCase())}">All</button>
     ${items.map(([v,t])=>`<label class="game-chip${name==='element'?' rank-element-'+v.toLowerCase():''}" title="${e(t)}">
       <input type="checkbox" name="${name}" value="${e(v)}" aria-label="${e(t)}">
       <span class="team-element-option" data-filter-value="${e(v)}">${iconFacet?filterIcon(name,v):e(t)}</span></label>`).join('')}
   </div>
 </fieldset>`;
}
function fieldsFor(category){
 const label=categories[category].toLowerCase();
 const search=`<label class="db-search"><span class="sr-only">Search ${label}</span>${icon('search',18)}<input type="search" name="query" placeholder="Search ${label}…" maxlength="80" autocomplete="off"></label>`;
 const weapon=category!=='artifacts'?gameFacet('weapon','Weapon types',values(weapons)):'';
 const rarity=gameFacet('rarity','Rarities',(category==='characters'?[5,4]:[5,4,3,2,1]).map(v=>[v,v+' ★']));
 const element=category==='characters'?gameFacet('element','Elements',values(toolbarElements)):'';
 let extra='';
 if(category==='characters')extra=field('region','Region',[],'All regions');
 if(category==='weapons')extra=field('secondary','Secondary stat',[],'All stats');
 if(category==='artifacts')extra=`<label class="game-filter"><span>Set bonus</span><input type="search" name="effect" maxlength="80" placeholder="Search bonus text…"></label>`;
 const order=[['name','Name A–Z'],['rarity','Highest rarity']];
 if(category==='characters')order.unshift(['element','Element']);
 if(category==='weapons')order.push(['attack','Highest base ATK']);
 order.unshift(['release',category==='characters'?'Release: newest':'Newest'],['release_old',category==='characters'?'Release: oldest':'Oldest']);
 return `<div class="db-toolbar-top">${search}${field('sort','Sort by',order)}
   <button class="button db-reset" type="reset">Reset</button></div>
   <div class="db-toolbar-facets">${element}${weapon}${rarity}${extra}</div>`;
}
const archiveTraveler = { id:travelerId.slice(2), name:'Traveler', rarity:5, weapon:'Sword', groupedTraveler:true };
const isManekin = id => /^1000011[78](?:-\d+)?$/.test(String(id));
const archiveTravelerRows = (rows, base, groups, firstPage) => {
  const clean = rows.filter(item => !travelerBase('c-' + item.id) && !isManekin(item.id));
  const needle = localKey(base.query?.trim());
  const matches = !base.region && (!needle || travelerSearch.includes(needle) || /^1000000[57](?:-\d+)?$/.test(needle)) &&
    groups.every(([group, selected]) => !selected.length || (
      group === 'element' ? travelerElements.some(([name]) => selected.includes(name))
        : selected.includes(group === 'rarity' ? '5' : 'Sword')
    ));
  return firstPage && matches ? [...clean,archiveTraveler] : clean;
};
const qualityTone = item => Math.max(...(item.rarities??[item.rarity]).map(Number).filter(Number.isFinite), 0);
function tile(category,item){
  const tone=qualityTone(item);
  if(category==='artifacts')return `<a class="db-row" data-rarity="${tone}" href="${url(category,item.id)}">
    <span class="db-row-icon">${image(item.icon)}</span><span class="db-row-copy"><strong title="${e(item.name)}">${e(item.name)}</strong>
    <small class="db-stars">${e(rarity(item))}</small>${item.bonus?`<small class="db-row-bonus" title="${e(item.bonus)}">${e(item.bonus)}</small>`:''}</span></a>`;
  const sub=category==='characters'?[item.weapon,item.region].filter(Boolean).join(' · '):[item.secondary,item.baseAtk!=null?n(item.baseAtk)+' ATK':null].filter(Boolean).join(' · ');
  const badge=category==='characters'?filterIcon('element',item.element):filterIcon('weapon',item.weapon);
  const art=item.groupedTraveler
    ? `<span class="db-traveler-pair" aria-hidden="true">${travelerPortraitFiles.map((file,i)=>image(file,'game-icon db-traveler-half db-traveler-half--'+i)).join('')}</span>`
    : image(item.icon,'game-icon','lazy',category==='characters' ? officialCharacterVisuals(item.id).portrait : '');
  return `<a class="db-card" data-rarity="${tone}" href="${url(category,item.id)}" title="${e(item.name)}">
    <span class="db-card-art">${art}${badge?`<span class="db-card-badge" title="${e(category==='characters'?item.element:item.weapon)}">${badge}</span>`:''}<span class="db-card-stars" aria-label="${tone} stars">${'★'.repeat(tone)}</span></span>
    <span class="db-card-name">${e(item.name)}</span>${sub?`<small class="db-card-sub">${e(sub)}</small>`:''}</a>`;
}
function directoryTiles(category) {
  const shape = cls => `<span class="skeleton-shape ${cls ?? ''}"></span>`;
  return Array.from({length:24}, () => category === 'artifacts' ?
    `<div class="db-row db-loading" aria-hidden="true"><span class="db-row-icon">${shape('db-loading-image')}</span>
      <span class="db-row-copy"><strong>${shape('db-loading-title')}</strong><small class="db-stars">${shape('db-loading-short')}</small><small class="db-row-bonus">${shape('db-loading-meta')}</small></span></div>` :
    `<div class="db-card db-loading" aria-hidden="true"><span class="db-card-art">${shape('db-loading-image')}
      ${shape('db-card-badge')}<span class="db-card-stars">${shape('db-loading-short')}</span></span>
      <span class="db-card-name">${shape('db-loading-title')}</span><small class="db-card-sub">${shape('db-loading-meta')}</small></div>`).join('');
}
const directoryMarkup = category => `${databaseCategoryHero(category)}
    <section class="game-directory db-directory db-directory--${category}" aria-label="${categories[category]} database"><form class="db-toolbar">${fieldsFor(category)}</form>
      <p class="game-status db-status" role="status"></p><div class="db-grid${category==='artifacts'?' db-grid--rows':''}" aria-busy="true">${directoryTiles(category)}</div>
      <div class="db-more-sentinel" aria-hidden="true"></div>
      <button type="button" class="button game-more" hidden>Load more</button></section>`;
export function gameDirectorySkeleton(category) {
  return `<div class="game-directory-loading" data-game-loading="${category}" aria-hidden="true" inert>${directoryMarkup(category)}</div>`;
}
export function gameDirectory(root,category,params,active){
  const loading = root.querySelector(':scope > [data-game-loading]');
  if (loading?.dataset.gameLoading === category) loading.replaceWith(...loading.childNodes);
  else root.innerHTML=directoryMarkup(category);
  const form=root.querySelector('.db-toolbar'),grid=root.querySelector('.db-grid'),status=root.querySelector('.game-status'),more=root.querySelector('.game-more');
  if(category==='characters'&&elementOrder.includes(params.get('element')))form.querySelector('input[name=element][value="'+params.get('element')+'"]').checked=true;
  // Error does not bubble; capture it on both the toolbar and the dynamically populated grid.
  for(const container of [form,grid]) container.addEventListener('error',event=>recoverFilterIcon(event.target),true);
  for(const img of form.querySelectorAll('.game-filter-icon')) if(img.complete&&!img.naturalWidth) recoverFilterIcon(img);
  const facetGroups=[...form.querySelectorAll('[data-game-facet]')];
  const syncFacetButtons=()=>{
    for(const group of facetGroups)group.querySelector('[data-game-facet-all]').setAttribute('aria-pressed',String(!group.querySelector('input:checked')));
  };
  syncFacetButtons();
  let serial=0,offset=0,timer,afterLoad,usingLocal=false,pageQuery;
  const renderedIds=new Set();
  const configureLocalControls=local=>{
    for(const name of ['region','secondary','effect']){
      const control=form.elements[name];
      if(!control)continue;
      control.disabled=local;
      const label=control.closest('label');
      if(label)label.hidden=local;
    }
    const select=form.elements.sort;
    for(const option of select.options)option.disabled=local&&(option.value==='attack'||category!=='characters'&&['release','release_old'].includes(option.value));
    if(local&&select.selectedOptions[0]?.disabled)select.value='name';
  };
  const facets=(select,items)=>{
    if(!select)return;
    const value=select.value;
    select.replaceChildren(select.options[0],...items.sort().map(item=>new Option(item,item)));
    select.value=value;
  };
  async function load(append=false){
    if(!active())return;
    if(!append)offset=0;
    const attempt=++serial;
    more.hidden=true;
    grid.setAttribute('aria-busy','true');
    status.textContent='';
    if (!grid.children.length) grid.innerHTML=directoryTiles(category);
    try {
      if(!append || !pageQuery){
        const data=new FormData(form);
        pageQuery={base:Object.fromEntries(data),groups:['element','weapon','rarity'].map(key=>[key,data.getAll(key)])};
      }
      const {base,groups}=pageQuery;
      let queries=[base];
      for(const [key,vals] of groups)if(vals.length>1)queries=queries.flatMap(q=>vals.map(value=>({...q,[key]:value})));
      let result;
      let replace=false;
      try{
        if(append&&usingLocal)result=await localDirectory(category,base,groups,offset);
        else {
          const results=await Promise.all(queries.map(q=>directoryData({category,offset,...q})));
          if(!results.every(r=>Array.isArray(r?.rows)))throw new Error('The game database is unavailable.');
          result={...results[0],rows:[...new Map(results.flatMap(r=>r.rows).map(x=>[x.id,x])).values()],hasMore:results.some(r=>r.hasMore)};
        }
      }catch(error){
        if(append&&usingLocal)throw error;
        // An outage between pages requires starting over to avoid mixing page boundaries.
        if(append)replace=true;
        result=await localDirectory(category,base,groups,replace?0:offset);
      }
      if(!active()||attempt!==serial)return;
      if(replace)offset=0;
      usingLocal=Boolean(result.local);
      configureLocalControls(usingLocal);
      if(result.facets){facets(form.elements.region,result.facets.regions);facets(form.elements.secondary,result.facets.secondary);}
      const rows=category==='characters' && !result.local ? archiveTravelerRows(result.rows,base,groups,!append || replace) : result.rows;
      if(!append || replace)renderedIds.clear();
      const items=rows.filter(item=>{
        const key=String(item.id);
        if(renderedIds.has(key))return false;
        renderedIds.add(key);
        return true;
      }).map(item=>tile(category,item)).join('');
      if(append&&!replace)grid.insertAdjacentHTML('beforeend',items);
      else grid.innerHTML=items;
      status.textContent=[grid.querySelector('a') || result.hasMore?'':'No matching items.',usingLocal?'Showing the bundled catalogue. Advanced data and filters are temporarily unavailable.':''].filter(Boolean).join(' ');
      more.hidden=!result.hasMore;
    }catch(error){
      if(active()&&attempt===serial){
        grid.querySelectorAll('.db-loading').forEach(tile=>tile.remove());
        status.textContent=error.message;
        if(append){offset-=24;more.hidden=false;}
      }
    }finally{
      if(active()&&attempt===serial){grid.setAttribute('aria-busy','false');setTimeout(()=>afterLoad?.(),0);}
    }
  }
  form.addEventListener('submit',event=>{event.preventDefault();clearTimeout(timer);void load();});
  const scheduleLoad=delay=>{
    clearTimeout(timer);
    ++serial;
    more.hidden=true;
    timer=setTimeout(()=>{syncFacetButtons();void load();},delay);
  };
  form.addEventListener('click',event=>{
    const button=event.target.closest('[data-game-facet-all]');
    if(!button||button.getAttribute('aria-pressed')==='true')return;
    for(const input of button.closest('[data-game-facet]').querySelectorAll('input:checked'))input.checked=false;
    syncFacetButtons();
    scheduleLoad(0);
  });
  form.addEventListener('input',event=>{
    syncFacetButtons();
    scheduleLoad(event.target.matches('input[type="search"]')?220:0);
  });
  form.addEventListener('reset',()=>scheduleLoad(0));
  let loadingMore=false;
  const loadMore=async()=>{if(loadingMore||more.hidden||!active())return;loadingMore=true;offset+=24;try{await load(true);}finally{loadingMore=false;}};
  more.addEventListener('click',()=>void loadMore());
  // Load the next page on its own when the end of the grid scrolls into view.
  const sentinel=root.querySelector('.db-more-sentinel');
  if(sentinel&&typeof IntersectionObserver==='function'){
    const watcher=new IntersectionObserver(entries=>{
      if(!active()){watcher.disconnect();return;}
      if(entries.some(entry=>entry.isIntersecting))void loadMore();
    },{rootMargin:'0px 0px 600px 0px'});
    watcher.observe(sentinel);
    afterLoad=()=>{if(!more.hidden&&sentinel.getBoundingClientRect().top<innerHeight+600)void loadMore();};
  }
  void load();
}

function statLabel(value,type){
  if(value==null)return null;
  return /(?:ELEMENT_MASTERY|FIGHT_PROP_(?:HP|ATTACK|DEFENSE))$/.test(type??'')?n(value):n(value*100)+'%';
}
function stats(item,category){
  const {detail:d}=item;
  if(!d.levels?.length) return category==='weapons'&&item.baseAtk!=null
    ? `<section class="game-section"><h2>Weapon stats</h2>${facts([['Base ATK',n(item.baseAtk)]])}</section>` : '';
  return `<section class="game-section" id="game-levels"><h2>${category==='weapons'?'Weapon stats':'Base stats'}</h2>
    ${field('level','Level',d.levels.map(x=>[x.label,x.label]))}<div data-game-stats aria-live="polite"></div></section>`;
}
function costGroups(title,groups){
  if(!groups?.length)return '';
  return `<section class="game-section"><h2>${title}</h2><div class="game-costs">
    ${groups.map(group=>`<details><summary>${e(group.key.replace(/^ascend(\d+)$/i,'Ascension $1').replace(/^lvl(\d+)$/i,'Talent level $1'))}</summary>
      <ul>${group.items.map(item=>`<li>${image(item.icon,'game-material-icon')}<span>${e(item.name)}</span><strong>×${n(item.count)}</strong></li>`).join('')}</ul></details>`).join('')}</div></section>`;
}
function talentValues(attributes,level){
  const params=attributes?.parameters;
  return (attributes?.labels??[]).flatMap(label=>{
    const separator=label.indexOf('|');
    if(separator<0)return [];
    let missing=false;
    const value=label.slice(separator+1).replace(/\{(param\d+):([A-Z0-9]+)\}/g,(_,key,format)=>{
      const stat=params?.[key]?.[level-1];
      if(!Number.isFinite(stat)){missing=true;return '';}
      const digits=Number(format.match(/F(\d)/)?.[1]??0);
      return (format.endsWith('P')?(stat*100).toFixed(digits)+'%':stat.toFixed(digits));
    });
    return missing||value.includes('{param')?[]:[[label.slice(0,separator),value]];
  });
}
function talentSection(talents){
  if(!talents?.length)return '';
  return `<section class="game-section"><h2>Talents</h2><div class="game-entries">
    ${talents.map((talent,index)=>{
      const max=Math.max(0,...Object.values(talent.attributes?.parameters??{}).map(x=>x.length));
      return `<details class="game-entry" data-talent="${index}"><summary>${image(talent.icon)}<strong>${e(talent.name)}</strong></summary>
        ${text(talent.description)}${max?field('talent','Talent level',values(Array.from({length:max},(_,i)=>i+1))):''}<div data-scaling aria-live="polite"></div></details>`;
    }).join('')}</div></section>`;
}
function entries(title,items,label){
  if(!items?.length)return '';
  return `<section class="game-section"><h2>${title}</h2><div class="game-entries">${items.map(item=>
    `<article class="game-entry"><div class="game-entry-title">${image(item.icon)}<div><small>${e(label(item))}</small><h3>${e(item.name)}</h3></div></div>${text(item.description)}</article>`).join('')}</div></section>`;
}
function refine(d){
  if(!d.refinements?.length)return '';
  return `<section class="game-section" id="game-refine"><h2>${e(d.effect??'Passive effect')}</h2>
    ${d.refinements.length>1?field('refinement','Refinement',d.refinements.map(x=>[x.rank,'R'+x.rank])):''}
    <p class="game-description" aria-live="polite">${e(d.refinements[0].description)}</p></section>`;
}
async function resolvedGameDetail(category,id) {
  let staticUnavailable = false;
  try {
    const data = await publishedGameDetail(category,id);
    if (data) return data;
    // These selectable appearances share the same published base progression.
    const variant = category === 'characters' && /^(1000011[78])-\d+$/.exec(id);
    if (variant) {
      const [base, appearance] = await Promise.all([publishedGameDetail(category,variant[1]),localItem(category,id)]);
      if (base && appearance) return {...base,item:{...base.item,...appearance}};
    }
  } catch { staticUnavailable = true; }
  try {
    const data = await gameData({category,id});
    if (data?.item?.detail) return data;
  } catch { /* Some Enka index entries have no published game details. */ }
  const item = await localItem(category,id).catch(()=>null);
  return item ? {item,local:true,staticUnavailable} : null;
}

export function gameArchiveHeader(item, category, { kicker = categories[category], heading = item.name, extra = '', compactFallback = category === 'characters' } = {}) {
  const official = category === 'characters' ? officialCharacterVisuals(item.id) : {};
  const d = { ...official.profile, ...item.detail };
  const element = elementOrder.includes(item.element) ? item.element.toLowerCase() : '';
  const artwork = category !== 'characters' && d.artwork && d.artwork !== item.icon && gameAsset(d.artwork) ? d.artwork : '';
  const compact = compactFallback && !official.art && !artwork;
  const characterClass = category === 'characters' ? ' game-banner-character' : '';
  const bannerImage = image(artwork || item.icon, 'game-banner-art', 'eager', official.art || (compact ? official.portrait : ''));
  return `<header class="game-banner${characterClass}${compact ? ' game-banner-compact' : ''}" data-element="${element}" data-rarity="${Number(item.rarity)||0}">
    ${category === 'characters' && !compact ? `<div class="game-banner-art-frame">${bannerImage}</div>` : bannerImage}
    <div><p class="game-kicker">${e(kicker)}${rarity(item) ? ` <span class="game-rarity">${e(rarity(item))}</span>` : ''}</p>
    <h1>${e(heading)}</h1>${d.title ? `<h2>${e(d.title)}</h2>` : ''}${text(d.description)}
    ${facts([['Element',item.element],['Weapon type',item.weapon],['Region',item.region],['Birthday',d.birthday],['Affiliation',d.affiliation],
      ['Constellation',d.constellation],['Introduced',d.introduced],['Secondary stat',item.secondary]])}
    ${extra}</div>
  </header>`;
}
function travelerProfileControls(base, element) {
  const profileLink=(target,part,label,markup,checked)=>`<a class="team-element-option traveler-profile-option" href="${e(routeHref('#characters/' + travelerForm(target,part)))}" title="${e(label)}" aria-label="${e(label)}"${checked ? ' aria-current="true"' : ''}>${markup}</a>`;
  return `<section class="traveler-profile-switch" aria-label="Traveler options">
    <div><span class="traveler-profile-label">Traveler</span><div class="team-element-switch" role="group" aria-label="Traveler appearance">${travelerBases.map((choice,i)=>{
      const name=i===0?'Aether':'Lumine';
      return profileLink(choice,element,name,image(travelerPortraitFiles[i],'game-icon','eager')+`<span>${name}</span>`,base===choice);
    }).join('')}</div></div>
    <div><span class="traveler-profile-label">Element</span><div class="team-element-switch" role="group" aria-label="Traveler element">${travelerElements.map(([choice])=>profileLink(base,choice,choice,filterIcon('element',choice),choice===element)).join('')}</div></div>
  </section>`;
}
export async function gameDetail(root,category,id,active){
  const key=id.replace(/^c-/,'');
  if (category==='characters' && isManekin(key)) {
    if (active()) root.innerHTML='<div class="page-heading"><h1>Character unavailable</h1><a href="#characters">Browse Characters</a></div>';
    return '';
  }
  const base=category==='characters' ? travelerBase('c-' + key) : '';
  const element=base ? travelerElement('c-' + key) || 'Anemo' : '';
  const travelerOptions=base ? travelerProfileControls(base,element) : '';
  const result=await resolvedGameDetail(category,base ? travelerForm(base,element).slice(2) : key);
  const header = item => gameArchiveHeader(item,category,base ? { heading:'Traveler' } : undefined);
  if(!active())return;
  const guideRoute = async () => {
    if (category !== 'characters' || base) return '';
    const catalogue = await publishedCatalogue('characters').catch(() => []);
    const row = catalogue?.find(entry => String(entry.id) === key);
    return row && elementOrder.includes(row.element) && !/^(?:Manekina|Manekin|Traveler)$/.test(row.name)
      ? '#guides/' + slugify(row.name) : '';
  };
  if(result?.item && !result.item.detail){
    const item=result.item;
    root.innerHTML=`<div class="game-detail">${header(item)}${travelerOptions}
      <p class="game-source">${result.staticUnavailable?'Detailed game data could not be loaded. Please try again.':'No detailed record is available for this entry in the bundled game data.'}</p>
      <a class="button" href="#${category}">Browse ${categories[category]}</a></div>`;
    return guideRoute();
  }
  if(!active())return;
  if(!result?.item?.detail){
    root.innerHTML=`<div class="page-heading"><h1>Item unavailable</h1><a href="#${category}">Browse ${categories[category]}</a></div>`;
    return;
  }
  const item=result.item,d=item.detail;
  root.innerHTML=`<div class="game-detail">${header(item)}${travelerOptions}
    ${category!=='artifacts'?stats(item,category):''}
    ${category==='characters'?talentSection(d.talents)+entries('Constellations',d.constellations,x=>x.key.toUpperCase())+costGroups('Ascension',d.ascension)+costGroups('Talent materials',d.talentCosts):''}
    ${category==='weapons'?refine(d)+costGroups('Ascension',d.ascension)+(d.story?`<section class="game-section"><details><summary>Weapon story</summary>${text(d.story)}</details></section>`:''):''}
    ${category==='artifacts'?entries('Set bonuses',(d.bonuses??[]).map(x=>({...x,name:x.pieces+'-Piece Bonus'})),()=> '')+entries('Set pieces',d.pieces,x=>x.slot):''}
    ${Array.isArray(d.sources)&&d.sources.length?`<section class="game-section"><h2>Sources</h2><ul>${d.sources.map(source=>`<li>${e(source)}</li>`).join('')}</ul></section>`:''}
    <p class="game-source">Game data from <a href="https://github.com/theBowja/genshin-db">Genshin-DB</a> · ${e(result.version)}</p></div>`;
  for (const img of root.querySelectorAll('.traveler-profile-switch .game-filter-icon')) {
    img.addEventListener('error',()=>recoverFilterIcon(img));
    if (img.complete && !img.naturalWidth) recoverFilterIcon(img);
  }
  const levels=root.querySelector('#game-levels select');
  if(levels){
    levels.value=d.levels.some(x=>x.label==='90')?'90':d.levels.at(-1).label;
    const update=()=>{
      const row=d.levels.find(x=>x.label===levels.value);
      root.querySelector('[data-game-stats]').innerHTML=facts([['Base HP',row.hp==null?null:n(row.hp)],['Base ATK',n(row.atk)],
        ['Base DEF',row.def==null?null:n(row.def)],[(category==='weapons'?item.secondary:d.ascensionStat)??'Bonus',statLabel(row.special,d.secondaryType??d.ascensionType)]]);
    };
    levels.onchange=update;update();
  }
  for(const entry of root.querySelectorAll('[data-talent]')){
    const level=entry.querySelector('select');
    if(!level)continue;
    const update=()=>{entry.querySelector('[data-scaling]').innerHTML=facts(talentValues(d.talents[entry.dataset.talent].attributes,Number(level.value)));};
    level.onchange=update;update();
  }
  const refinement=root.querySelector('#game-refine select');
  if(refinement)refinement.onchange=()=>{root.querySelector('#game-refine .game-description').textContent=d.refinements.find(x=>x.rank===Number(refinement.value)).description;};
  return guideRoute();
}

function setMatchKey(name) {
  return String(name ?? '').normalize('NFKC').replace(/[’‘]/g, "'").trim().toLowerCase();
}

function artifactSetIcons(artifacts, bonuses, matches) {
  const groups = new Map();
  for (const piece of Object.values(artifacts ?? {})) {
    if (!Number.isSafeInteger(piece?.setId)) continue;
    const group = groups.get(piece.setId) ?? { count: 0 };
    group.count++;
    if (isGameAsset(piece.icon) && !group.icon) group.icon = piece.icon;
    groups.set(piece.setId, group);
  }
  const names = new Map(matches.filter(item => item.category === 'artifacts')
    .map(item => [setMatchKey(item.name), Number(item.id)]));
  const options = bonuses.map(text => {
    const [, count, name] = /^(2|4)(?:-piece\s*·\s*|×\s+)(.+)$/i.exec(text.trim()) ?? [];
    return { text, count: Number(count), id: names.get(setMatchKey(name)) };
  });
  const result = new Map(), assigned = new Set();
  for (const bonus of options) {
    const group = groups.get(bonus.id);
    if (!group || !bonus.count || (group.count >= 4 ? 4 : group.count) !== bonus.count) continue;
    assigned.add(bonus.id);
    if (group.icon) result.set(bonus.text, group.icon);
  }
  for (const bonus of options) {
    if (bonus.id !== undefined || !bonus.count) continue;
    const pool = [...groups].filter(([id, group]) => !assigned.has(id) && (group.count >= 4 ? 4 : group.count) === bonus.count);
    if (pool.length !== 1 || options.filter(x => x.id === undefined && x.count === bonus.count).length !== 1) continue;
    if (pool[0][1].icon) result.set(bonus.text, pool[0][1].icon);
  }
  return result;
}

function applyArtifactSetIcons(list, build, matches) {
  if (!list?.isConnected) return;
  const rows = [...list.querySelectorAll('li')];
  const sources = artifactSetIcons(build.artifacts, rows.map(row => row.textContent.trim()), matches);
  for (const row of rows) {
    const source = sources.get(row.textContent.trim());
    if (!source || row.querySelector('.card-set-icon')) continue;
    const image = document.createElement('img');
    image.className = 'card-set-icon';
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = source;
    row.prepend(image);
  }
}

export async function linkBuildDatabase(container,build,card){
  const setList = card?.querySelector('.card-sets');
  if(!container&&!setList)return;
  const items=[];
  const char=String(build.characterId??'').match(/^c-(\d+(?:-\d+)?)$/);
  if(container&&char)items.push('characters:'+char[1]);
  if(container&&Number.isSafeInteger(build.weapon?.itemId))items.push('weapons:'+build.weapon.itemId);
  for(const id of new Set(Object.values(build.artifacts??{}).map(x=>x?.setId).filter(Number.isSafeInteger)))items.push('artifacts:'+id);
  if(!items.length)return;
  let matches=[],published=false;
  try {
    const response=await request({matches:items.join(',')});
    if(Array.isArray(response)){matches=response;published=true;}
  }catch{ /* The local catalogue can still match known IDs. */ }
  if(!published){
    const fallback=await Promise.all(items.map(async key=>{
      const [category,id]=key.split(':');
      const item=await localItem(category,id);
      return item?{...item,category}:null;
    })).catch(()=>[]);
    matches.push(...fallback.filter(Boolean));
  }
  if(container?.isConnected&&matches.length){
    container.innerHTML=matches.sort((a,b)=>Object.keys(categories).indexOf(a.category)-Object.keys(categories).indexOf(b.category))
      .map(item=>`<a class="button" href="${url(item.category,item.id)}">${icon(categoryIcons[item.category])}${e(item.name)}</a>`).join('');
    container.hidden=false;
  }
  applyArtifactSetIcons(setList,build,matches);
}

// Compact leaderboard details use the same published data as the full database pages.
const rankingDetailCache = new Map();
export async function rankingDetail(category,id) {
  const key=category+':'+id;
  let entry=rankingDetailCache.get(key);
  if (!entry || entry.until<Date.now()) {
    if(rankingDetailCache.size>=80) rankingDetailCache.delete(rankingDetailCache.keys().next().value);
    const promise=resolvedGameDetail(category,String(id).replace(/^c-/,''));
    entry={until:Date.now()+60000,promise};
    rankingDetailCache.set(key,entry);
    entry.promise.catch(()=>{if(rankingDetailCache.get(key)===entry)rankingDetailCache.delete(key);});
  }
  return entry.promise;
}
export function buildWeaponSummary(item, level, promote) {
  const detail = item?.detail ?? {};
  const levels = Array.isArray(detail.levels) ? detail.levels : [];
  const matches = levels.filter(row => parseInt(String(row.label),10) === level);
  const step = [20,40,50,60,70,80].indexOf(level);
  const ascensionKnown = Number.isInteger(promote) && promote >= 0 && promote <= 6;
  const row = matches.length === 1 ? matches[0] :
    ascensionKnown && step >= 0 ? matches.find(entry => String(entry.label) === (promote > step ? level + '+' : String(level))) : null;
  const base = row?.atk ?? (level === 90 ? item?.baseAtk : null);
  const rarity = Number(item?.rarity);
  return {
    base: Number.isFinite(base) ? base : null,
    secondary: Number.isFinite(row?.special) && detail.secondaryType ? statLabel(row.special,detail.secondaryType) : null,
    secondaryLabel: typeof item?.secondary === 'string' ? item.secondary : null,
    stars: Number.isInteger(rarity) && rarity >= 1 && rarity <= 5 ? rarity : 0,
  };
}

// Share the existing weapon-detail cache with hover and the PNG renderer.
export async function fillBuildCardWeapons(root, { detached = false, timeoutMs = 0 } = {}) {
  const numberOrUnknown = raw => raw == null || raw === '' ? NaN : Number(raw);
  await Promise.all([...root.querySelectorAll('.card-weapon[data-build-weapon]')].map(async weapon => {
    const id = weapon.dataset.buildWeapon;
    if (!/^\d{1,8}$/.test(id)) return;
    let timer;
    try {
      const request = rankingDetail('weapons',id);
      const data = await (timeoutMs > 0 ? Promise.race([request,new Promise(resolve => {
        timer = setTimeout(()=>resolve(null),timeoutMs);
      })]) : request);
      if (!data?.item || (!detached && !weapon.isConnected)) return;
      const summary = buildWeaponSummary(data.item,
        numberOrUnknown(weapon.dataset.buildWeaponLevel), numberOrUnknown(weapon.dataset.buildWeaponPromote));
      weapon.querySelector('[data-weapon-values]').innerHTML = weaponCardStatChips(summary);
      if (!summary.stars) return;
      const stars = weapon.querySelector('[data-weapon-stars]');
      stars.textContent = '★'.repeat(summary.stars);
      stars.setAttribute('aria-label',summary.stars+'-star weapon');
      stars.hidden = false;
    } catch { /* The weapon name, image and equipped level remain available. */ }
    finally { clearTimeout(timer); }
  }));
}

function rankingDetailMarkup(item,category,trigger) {
  const d=item.detail??{};
  const guideLink = trigger.hasAttribute('data-ranking-link');
  const openDatabase = guideLink
    ? '<a class="ranking-preview-link" data-guide-db-target data-ranking-category="'+e(category)+'" data-ranking-id="'+e(item.id)+'" href="'+e(databasePreviewHref(category,item.id))+'">Open Database</a>'
    : '<a class="ranking-preview-link" href="'+url(category,item.id)+'">Open Database</a>';
  const heading='<div class="ranking-preview-title">'+image(item.icon,'ranking-preview-icon','eager')+'<div><strong>'+e(item.name)+'</strong><small>'+e(rarity(item))+(item.weapon?' · '+e(item.weapon):'')+'</small></div></div>';
  if(category==='characters'){
    return heading+'<dl class="ranking-preview-stats">'+[['Element',item.element],['Weapon',item.weapon],['Region',item.region]].filter(([,v])=>v).map(([k,v])=>'<div><dt>'+e(k)+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl><a class="ranking-preview-link" href="'+url('characters',item.id)+'">Open Database</a>';
  }
  if(category==='talents'){
    const name=trigger.dataset.talentName,source=trigger.dataset.talentIcon??'';
    const iconName=source.split('/').pop()?.replace(/\.png$/,'');
    const talent=(d.talents??[]).find(x=>x.name===name || (iconName&&String(x.icon??'').replace(/\.png$/,'')===iconName));
    const level=Number(trigger.dataset.level);
    if(!talent)return heading+'<p>Talent details unavailable for '+e(name??'this talent')+'.</p><a class="ranking-preview-link" href="'+url('characters',item.id)+'">Open Database</a>';
    const scaling=talentValues(talent.attributes,level);
    return heading+'<section class="ranking-preview-effect"><strong>'+e(talent.name)+' · Lv. '+e(level)+'</strong><p>'+e(talent.description??'')+'</p></section>'+(scaling.length?'<dl class="ranking-preview-stats">'+scaling.map(([label,value])=>'<div><dt>'+e(label)+'</dt><dd>'+e(value)+'</dd></div>').join('')+'</dl>':'')+'<a class="ranking-preview-link" href="'+url('characters',item.id)+'">Open Database</a>';
  }
  if(category==='constellation'){
    const index=Number(trigger.dataset.constellation),entry=d.constellations?.find(x=>String(x.key??'').toUpperCase()==='C'+index)??d.constellations?.[index-1];
    return heading+'<div class="ranking-preview-meta">C'+e(index)+' · '+(trigger.dataset.unlocked==='true'?'Unlocked':'Locked')+'</div>'+(entry?'<section class="ranking-preview-effect"><strong>'+e(entry.name??'Constellation')+'</strong><p>'+e(entry.description??'')+'</p></section>':'<p>Constellation details unavailable.</p>')+'<a class="ranking-preview-link" href="'+url('characters',item.id)+'">Open Database</a>';
  }
  if(category==='constellations'){
    const count=Math.max(0,Math.min(6,Number(trigger.dataset.constellation)||0));
    const entries=(d.constellations??[]).slice(0,count);
    return heading+'<div class="ranking-preview-meta">C'+count+' · '+count+'/6 unlocked</div>'+(count===0?'<p>No constellations unlocked.</p>':entries.length?entries.map((x,i)=>'<section class="ranking-preview-effect"><strong>C'+(i+1)+' · '+e(x.name??'Constellation')+'</strong><p>'+e(x.description??'')+'</p></section>').join(''):'<p>Constellation details unavailable.</p>')+'<a class="ranking-preview-link" href="'+url('characters',item.id)+'">Open Database</a>';
  }
  if(category==='artifacts'){
    const context=trigger.dataset.rankingSetContext;
    return heading+(context ? '<p class="ranking-preview-meta">'+e(context)+'</p>' : '')+(d.bonuses??[]).map(b=>'<section class="ranking-preview-effect"><strong>'+e(b.pieces)+'-Piece Bonus</strong><p>'+e(b.description)+'</p></section>').join('')+openDatabase;
  }
  const maxLevel = Math.max(0, ...(d.levels ?? []).map(row => parseInt(row.label, 10)).filter(Number.isFinite));
  const level = guideLink ? maxLevel || (Number.isFinite(item.baseAtk) ? 90 : 0) : Number(trigger.dataset.level);
  const refinement = guideLink ? 1 : Number(trigger.dataset.refinement);
  const promote = Number(trigger.dataset.promote);
  const {base,secondary}=buildWeaponSummary(item,level,promote);
  const effect=(d.refinements??[]).find(x=>Number(x.rank)===refinement);
  return heading+'<div class="ranking-preview-meta">'+(level>0?'Lv. '+level:'Level unavailable')+(refinement>=1&&refinement<=5?' · R'+refinement:'')+'</div>'+
    '<dl class="ranking-preview-stats"><div><dt>Base ATK</dt><dd>'+e(base==null?'—':n(base))+'</dd></div>'+(item.secondary?'<div><dt>'+e(item.secondary)+'</dt><dd>'+e(secondary??'—')+'</dd></div>':'')+'</dl>'+
    (effect?'<section class="ranking-preview-effect"><strong>'+e(d.effect??'Passive effect')+'</strong><p>'+e(effect.description)+'</p></section>':'')+
    openDatabase;
}
function rankingMetricMarkup(trigger,category) {
  const {value,critRate,critDmg,relevant,weightNote,substatRv,mainstatRv,scoreVersion,scoreModel,em,er}=trigger.dataset;
  const tier=trigger.querySelector('.ranking-score')?.getAttribute('title')??'';
  const number=v=>v==null||v===''||!Number.isFinite(Number(v))?'—':n(Number(v));
  const title='<strong>'+(category==='rv'?'Roll Value':'Crit Value')+'</strong><div class="ranking-preview-meta">'+e(number(value))+' · '+e(tier)+'</div>';
  if(category==='rv' && scoreVersion==='v2'){
    const {rank,total,top}=trigger.dataset;
    return '<strong>Score</strong><div class="ranking-preview-meta">'+e(number(value))+' · '+e(tier)+'</div>'+
      '<dl class="ranking-preview-stats"><div><dt>Placement</dt><dd>'+(rank&&total?e(rank)+' of '+e(n(Number(total))):'—')+'</dd></div><div><dt>Share</dt><dd>'+e(top||'—')+'</dd></div></dl>'+
      '<p>100 = a realistic top build for this ranking. Artifact substats count by weight; main stats multiply their piece.</p>';
  }
  const role=trigger.dataset.buildRole,team=trigger.dataset.teamType;
  const roleLine=role?'<p class="ranking-preview-meta">'+e(role)+(team?' · '+e(team):'')+'</p>':'';
  const displayedV3 = scoreVersion === '3' && scoreModel !== 'kazuha-support';
  const scoreHeading='<strong>'+(scoreModel==='kazuha-support'?'Kazuha Support Score':'RV Score v3')+'</strong><div class="ranking-preview-meta">'+e(number(displayedV3 ? rvDisplayScore(value) : value))+(displayedV3 ? '' : ' / 100')+' · '+e(tier)+'</div>'+roleLine;
  if(category==='rv' && scoreModel==='kazuha-support')return scoreHeading+'<dl class="ranking-preview-stats"><div><dt>Elemental Mastery</dt><dd>'+e(number(em))+' / 1,000</dd></div><div><dt>EM points</dt><dd>'+e(number(trigger.dataset.emPoints))+' / 75</dd></div><div><dt>Energy Recharge</dt><dd>'+e(number(er))+'% / 160%</dd></div><div><dt>ER points</dt><dd>'+e(number(trigger.dataset.erPoints))+' / 25</dd></div></dl><p>Total EM counts, including main stats. ER above 160% adds no points. These are leaderboard targets; energy needs depend on the team and rotation.</p>';
  const freezeCrit = trigger.dataset.freezeEffectiveCr;
  const freezeCritMarkup = freezeCrit == null ? '' : '<section class="ranking-preview-effect"><strong>Freeze CRIT Rate: '+e(number(freezeCrit))+'%</strong><p>'+e(number(trigger.dataset.freezeBaseCr))+'% from the build + '+e(number(trigger.dataset.freezeResonanceCr))+' percentage points from Cryo Resonance (two Cryo characters, enemy affected by Cryo or Frozen). Capped at 100%. Blizzard Strayer excluded. This display uses imported stats; the RV cap checks only artifact CRIT Rate plus 5% base and 15 percentage points for resonance, without weapon CRIT Rate. Resonance also gives a separate RV bonus.</p></section>';
  const setPoints = trigger.dataset.setBonusPoints;
  const setBonusLine = setPoints == null || setPoints === '' ? '' :
    '<div><dt>Artifact set bonus</dt><dd>+'+e(number(setPoints))+' RV</dd></div>';
  if(category==='rv' && scoreVersion==='3')return scoreHeading+freezeCritMarkup+'<dl class="ranking-preview-stats"><div><dt>'+ (freezeCrit == null ? 'Substat points' : 'Substats + resonance')+'</dt><dd>'+e(number(rvDisplayPoints(trigger.dataset.substatPoints)))+'</dd></div><div><dt>Mainstat points</dt><dd>'+e(number(rvDisplayPoints(trigger.dataset.mainstatPoints)))+'</dd></div>'+setBonusLine+'</dl><section class="ranking-preview-effect"><strong>Useful substat weights</strong><p>'+e(relevant||'Character-specific stats')+'</p><p>Each of the five artifacts is measured against its attainable weighted RV, excluding its main stat. Missing slots count zero. Suitable Sands, Goblet and Circlet main stats also contribute points.</p></section>';
  if(category==='rv' && scoreVersion==='2')return '<strong>RV Score</strong><div class="ranking-preview-meta">'+e(number(value))+' / 100 · '+e(tier)+'</div><p>Normalized artifact build score.</p>';
  if(category==='rv')return title+'<p>Character-weighted artifact substats plus suitable main stats.</p><dl class="ranking-preview-stats"><div><dt>Substat RV</dt><dd>'+e(number(substatRv))+'</dd></div><div><dt>Mainstat bonus</dt><dd>'+e(number(mainstatRv))+'</dd></div></dl><section class="ranking-preview-effect"><strong>Useful stats</strong><p>'+e(relevant||'Character-specific stats')+'</p><p>'+e(weightNote||'Useful stats count at full value; irrelevant stats count zero.')+'</p><p>A suitable Sands, Goblet or Circlet main stat adds up to 300 RV, scaled by its value relative to the maximum. Flower and Plume main stats are excluded. Five-star substat roll values are rounded to the nearest 10.</p></section>';
  if (trigger.dataset.cvIncludesMain === 'true') return title+'<p>Crit Value = 2 × CRIT Rate + CRIT DMG from equipped artifacts. Includes Crit main stats and substats, just like the Build Card. Weapons and character base stats are excluded.</p>';
  return title+'<dl class="ranking-preview-stats"><div><dt>CRIT Rate from substats</dt><dd>'+e(number(critRate))+'%</dd></div><div><dt>CRIT DMG from substats</dt><dd>'+e(number(critDmg))+'%</dd></div></dl><p>Crit Value = 2 × CRIT Rate + CRIT DMG. Artifact substats only; main stats, weapons and character base stats are excluded.</p>';
}
function rankingPieceMarkup(trigger,item) {
  let piece;
  try{piece=JSON.parse(trigger.dataset.piece);}catch{return 'Artifact details unavailable.';}
  const pic=typeof piece.icon==='string'&&/^https:\/\/enka\.network\/ui\/UI_[A-Za-z0-9_]+\.png$/.test(piece.icon)?'<img class="ranking-preview-icon" src="'+e(piece.icon)+'" alt="" data-fallback referrerpolicy="no-referrer">':'';
  const heading='<div class="ranking-preview-title">'+pic+'<div><strong>'+e(piece.name??piece.slot)+'</strong><small>'+e(piece.slot)+' · '+e(piece.rarity??'—')+'★ · +'+e(piece.level??'—')+'</small></div></div>';
  const stats=(Array.isArray(piece.substats)?piece.substats:[]).filter(x=>Array.isArray(x)&&x.length>=2);
  return heading+'<div class="ranking-preview-meta">'+e(item?.name??'Equipped artifact')+'</div><strong>'+e(piece.mainStat??'Main stat unavailable')+'</strong><dl class="ranking-preview-stats">'+stats.map(([k,v])=>'<div><dt>'+e(k)+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl>'+(piece.cv!=null?'<div class="ranking-preview-meta">'+e(piece.cv)+' CV · '+e(piece.rating)+'</div>':'')+(item?(item.detail?.bonuses??[]).map(b=>'<section class="ranking-preview-effect"><strong>'+e(b.pieces)+'-Piece Bonus</strong><p>'+e(b.description)+'</p></section>').join('')+'<a class="ranking-preview-link" href="'+url('artifacts',item.id)+'">Open Database</a>':'');
}
let rankingPreviewId=0;
export function connectRankingDetails(root) {
  void fillBuildCardWeapons(root);
  const panel=document.createElement('aside');
  panel.className='ranking-preview'; panel.setAttribute('popover','manual'); panel.id='ranking-preview-'+(++rankingPreviewId); panel.hidden=true;
  panel.setAttribute('aria-label','Game database details');
  panel.innerHTML='<div class="ranking-preview-top"><span class="ranking-preview-brand"><img src="assets/leyra.svg" alt="" width="18" height="18">LeyraDatabase</span><button type="button" aria-label="Close details">×</button></div><div class="ranking-preview-content" aria-live="polite"></div>';
  root.append(panel);
  const body=panel.querySelector('.ranking-preview-content');
  const closeButton=panel.querySelector('button');
  let active=null,pinned=false,ticket=0,timer,restoringFocus=false;
  function close(restore=false) {
    clearTimeout(timer); ticket++;
    const old=active; active=null;pinned=false;if(panel.matches(':popover-open'))panel.hidePopover();panel.hidden=true;body.replaceChildren();
    old?.setAttribute('aria-expanded','false');
    if(restore && old){
      restoringFocus=true;
      try{old.focus({preventScroll:true});}finally{restoringFocus=false;}
    }
  }
  function position(){
    if(!active||panel.hidden)return;
    const rect=active.getBoundingClientRect(),width=panel.offsetWidth,height=panel.offsetHeight;
    const margin=12,gap=8;
    const right=rect.right+gap,left=rect.left-width-gap;
    const x=right+width<=innerWidth-margin?right:left>=margin?left:Math.max(margin,Math.min(rect.left,innerWidth-width-margin));
    const side=right+width<=innerWidth-margin||left>=margin;
    const y=side?rect.top:rect.bottom+gap+height<=innerHeight-margin?rect.bottom+gap:rect.top-height-gap;
    panel.style.left=Math.max(margin,Math.min(x,innerWidth-width-margin))+'px';
    panel.style.top=Math.max(margin,Math.min(y,innerHeight-height-margin))+'px';
  }
  async function open(trigger,pin=false) {
    clearTimeout(timer);
    if(active===trigger){pinned ||= pin; return;}
    close();
    const category=trigger.dataset.rankingCategory,id=trigger.dataset.rankingId;
    const local=['rv','cv'].includes(category),piece=category==='artifact-piece';
    if(!local&&!piece&&(!['weapons','artifacts','characters','constellations','constellation','talents'].includes(category)||!/^\d{1,10}(?:-\d{1,10})?$/.test(id??'')))return;
    active=trigger;pinned=pin;trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',panel.id);
    const current=++ticket;
    body.textContent='Loading game details…';panel.hidden=false;panel.showPopover();position();
    if(local){body.innerHTML=rankingMetricMarkup(trigger,category);position();return;}
    if(piece){body.innerHTML=rankingPieceMarkup(trigger);position();if(!/^\d{1,10}$/.test(id??''))return;}
    try{
      const data=await rankingDetail(piece?'artifacts':['constellations','constellation','talents'].includes(category)?'characters':category,id);
      if(current!==ticket)return;
      body.innerHTML=piece?rankingPieceMarkup(trigger,data?.item):data?.item?rankingDetailMarkup(data.item,category,trigger):'Game details unavailable.';
    }catch{if(current!==ticket)return;if(!piece)body.textContent='Game database temporarily unavailable.';}
    position();
  }
  function schedule(){if(!pinned)timer=setTimeout(()=>close(),200);}
  for(const trigger of root.querySelectorAll('.ranking-detail-trigger,[data-card-detail],[data-ranking-link]')){
    trigger.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&!pinned)void open(trigger);});
    trigger.addEventListener('pointerleave',schedule);
    if(trigger.hasAttribute('data-ranking-link')){
      trigger.addEventListener('focus',()=>{if(!restoringFocus)void open(trigger);});
      trigger.addEventListener('blur',schedule);
      trigger.addEventListener('click',event=>{close();followGuideDatabaseLink(event,trigger);});
    }else{
      trigger.addEventListener('click',event=>{event.stopPropagation();if(active===trigger&&pinned)close();else void open(trigger,true);});
    }
    trigger.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}else if(trigger.matches('[data-card-detail]')&&['Enter',' '].includes(event.key)){event.preventDefault();if(active===trigger&&pinned)close();else void open(trigger,true);}});
  }
  panel.addEventListener('pointerenter',()=>clearTimeout(timer));
  panel.addEventListener('pointerleave',schedule);
  panel.addEventListener('click',event=>{
    const link=event.target.closest?.('[data-guide-db-target]');
    if(link)followGuideDatabaseLink(event,link);
    event.stopPropagation();
  });
  closeButton.addEventListener('click',()=>close(true));
  const outside=event=>{if(active&&!panel.contains(event.target)&&!active.contains(event.target))close();};
  const escape=event=>{if(event.key==='Escape'&&active){event.preventDefault();close(true);}};
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('keydown',escape);
  window.addEventListener('resize',position);
  window.addEventListener('scroll',position,true);
  return ()=>{close();document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape);window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);panel.remove();};
}
