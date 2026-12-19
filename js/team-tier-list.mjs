import runs from './team-benchmark-data.mjs?v=20261203.binfa1';
import teams, { patch, benchmarkSource } from './team-tier-data.mjs?v=20261203.ainoc6';
import { weapons, testLoadouts } from './team-test-loadouts.mjs?v=20261203.signature-icons1';
import { characters } from './tier-data.mjs?v=20261205.mavuika-after-vesna';
import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { icon } from './icons.mjs?v=20261206.release-v2';
import { routeHref } from './routes.mjs?v=20261219.endgame-pages';
import { orderTeams, readTierOverrides } from './tier-overrides.mjs?v=20261218.not-ranked';
import { roles as tierRoles, tiers as tierNames } from './tier-data.mjs?v=20261205.mavuika-after-vesna';

const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const members = new Map(characters.map(({name,asset,element}) => [name,{asset,element}]));
for (const [name,element] of [['Illuga','Geo'],['Valeriy','Electro'],['Alyosha','Electro']]) {
  if (!members.has(name)) members.set(name,{asset:name,element});
}

export function tierListHeading(title, subtitle, version, date) {
  return `<div class="page-heading tier-heading">
    <div class="tier-heading-copy">
      <h1>${e(title)}</h1>
      <p>${e(subtitle)}</p>
    </div>
    <div class="tier-patch"><span class="tier-version">Version ${e(version)}</span><small>${e(date)}</small></div>
  </div>`;
}

export function tierMetaIndex() {
  return `<span class="tier-meta-index">${icon('spark',14)} Leyra Meta Index</span>`;
}

const tierElementAssets = { Anemo:'Wind', Geo:'Rock', Electro:'Electric', Dendro:'Grass', Hydro:'Water', Pyro:'Fire', Cryo:'Ice' };
export function teamMemberElement(name) {
  return members.get(name === 'Shinobu' ? 'Kuki Shinobu' : name)?.element;
}
export function tierElementFilter(label='Character element', skeleton=false) {
  return `<div class="team-element-switch" role="group" aria-label="${e(label)}">
    <button type="button" class="team-element-option" data-tier-element="" aria-pressed="true" aria-label="All elements">All</button>
    ${Object.entries(tierElementAssets).map(([element, code])=>{
      const asset = 'UI_Buff_Element_' + code;
      return `<button type="button" class="team-element-option rank-element-${element.toLowerCase()}" data-tier-element="${element}" aria-pressed="false" aria-label="${element}" title="${element}">
        <span class="tier-element-initial" aria-hidden="true">${element==='Cryo' ?
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#bce6fa" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M8.8 4.5 12 7l3.2-2.5m-6.4 15L12 17l3.2 2.5M4 10.1 8 9.7 7 5.8m10 12.4-1-3.9 4-.4M4 13.9l4 .4-1 3.9m10-12.4-1 3.9 4 .4"/></svg>' :
          element.slice(0,2)}</span>
        ${skeleton ? '<span aria-hidden="true" class="skeleton-shape tier-element-placeholder"></span>' :
          `<img src="${e(gameImage(gameAsset(asset)))}" data-tier-fallback="https://gi.yatta.moe/assets/UI/${asset}.png" width="22" height="22" alt="" referrerpolicy="no-referrer">`}
      </button>`;
    }).join('')}
  </div>`;
}
const tierElementSetters = new WeakMap();
export function setTierElementFilter(group, elements) {
  tierElementSetters.get(group)?.(elements);
}
export function connectTierElementFilter(group, change) {
  const options = [...group.querySelectorAll('button[data-tier-element]')];
  let selected = new Set();
  function apply(elements) {
    selected = new Set(elements);
    for(const option of options){
      const value=option.dataset.tierElement;
      option.setAttribute('aria-pressed',String(value ? selected.has(value) : selected.size===0));
    }
    change(selected);
  }
  tierElementSetters.set(group,apply);
  group.addEventListener('error', event=>{
    const img=event.target;
    if(img.tagName!=='IMG')return;
    if(img.dataset.tierFallback){
      img.src=img.dataset.tierFallback;
      delete img.dataset.tierFallback;
    }else img.hidden=true;
  },true);
  group.addEventListener('click', event=>{
    const button=event.target.closest('button[data-tier-element]');
    if(!button||!group.contains(button))return;
    const value=button.dataset.tierElement;
    if(!value){apply([]);return;}
    const next=new Set(selected);
    if(next.has(value))next.delete(value);
    else next.add(value);
    apply(next);
  });
}
export function tierListSwitch(view) {
  return `<nav class="tier-view-switch" aria-label="Tier list view">${[
    ['characters','Characters','tier-list'], ['teams','Teams','tier-list?view=teams'],
  ].map(([key,title,route])=>`<a href="${e(routeHref(route))}"${view===key?' aria-current="page"':''}>${title}</a>`).join('')}</nav>`;
}

function memberPortrait(name, size = 58, skeleton = false) {
  const member = members.get(name === 'Shinobu' ? 'Kuki Shinobu' : name);
  const asset = name === 'Skirk' ? 'SkirkNew' : member?.asset;
  const src = asset && gameAsset('UI_AvatarIcon_'+asset);
  const portrait = skeleton ? '<span class="skeleton-shape tier-avatar-placeholder"></span>' : src ? `<img src="${e(gameImage(src))}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback>` : `<span aria-hidden="true">${e(name.charAt(0))}</span>`;
  return `<span class="team-tier-avatar${member?.element?' ranking-element--'+e(member.element.toLowerCase()):''}">${portrait}</span>`;
}

function weaponIcon(weapon, size) {
  return `<img src="${e(gameImage(gameAsset('UI_EquipIcon_'+weapon[1])))}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback>`;
}

function testedMember(team, name, index, slot, skeleton) {
  if(skeleton)return `<li><span class="team-loadout-toggle">${memberPortrait(name,58,true)}</span><strong>${e(name)}</strong></li>`;
  const loadout = testLoadouts[team.loadoutKey]?.[slot];
  const weapon = weapons[loadout?.weapon];
  const constellation = loadout?.constellation;
  const refinement = loadout?.refinement;
  const hasRefinement = Number.isInteger(refinement);
  return `<li><button type="button" class="team-loadout-toggle" data-team-index="${index}" data-team-slot="${slot}" aria-haspopup="dialog" aria-label="Test setup: ${e(name)}${Number.isInteger(constellation)?`, C${constellation}`:''}${weapon?', '+e(weapon[0]):''}${hasRefinement?`, R${refinement}`:''}">
    ${memberPortrait(name)}
    ${Number.isInteger(constellation)?`<span class="team-loadout-constellation" aria-hidden="true">C${constellation}</span>`:''}
    ${weapon?`<span class="team-loadout-weapon" aria-hidden="true">${weaponIcon(weapon,25)}</span>`:hasRefinement?`<span class="team-loadout-weapon refinement-only" aria-hidden="true"><span class="team-loadout-refinement">R${refinement}</span></span>`:''}
  </button><strong>${e(name)}</strong></li>`;
}

function alternatives(team, skeleton) {
  if (!team.alternatives?.length) return '';
  if(skeleton)return '<details class="team-tier-alternatives"><summary>Alternatives</summary></details>';
  return `<details class="team-tier-alternatives"><summary>Alternatives</summary><ul role="list">
    ${team.alternatives.map(({replaces,character,constellation,note})=>`<li><div class="team-tier-swap">
      <span class="team-tier-swap-member">${memberPortrait(replaces,28)}<strong>${e(replaces)}</strong></span>
      <span class="team-tier-swap-arrow" aria-hidden="true">→</span><span class="sr-only"> can be replaced by </span>
      <span class="team-tier-swap-member">${memberPortrait(character,28)}<strong>${e(character)}${Number.isInteger(constellation) && constellation>=0 && constellation<=6?` C${constellation}`:""}</strong></span>
    </div><p>${e(note)}</p></li>`).join('')}
  </ul></details>`;
}

const formatDps = new Intl.NumberFormat('en', {maximumFractionDigits: 1});
const perPage = 20;
const exactKey = (gid,dps,members) => JSON.stringify([gid,dps,members]);
const originals = new Map(teams.map(team=>[exactKey(team.gid,team.dps,team.members),team]));
const ranked = runs.map(([tab,gid,row,dps,members,extra,cryoFromShorthand]) => {
  const match=originals.get(exactKey(gid,dps,members));
  const source = gid === '' ? benchmarkSource :
    benchmarkSource + '#gid=' + gid + '&range=' + (extra ? 'L' : 'A') + row;
  return { ...match, tab, dps, members, extra, cryoFromShorthand, source, element:teamMemberElement(members[0]), loadoutKey: match?.gid, title:match?.title ?? members[0] + ' Team' };
});

function teamCard(team, index, skeleton) {
  return `<li><article class="panel team-tier-card">
    <div class="team-tier-card-title">
      <div><h2><span class="team-tier-rank">#${index+1}</span> ${e(team.title)}</h2></div>
      <div class="team-tier-card-meta">
        ${team.element ? `<small class="team-element-chip rank-element-${team.element.toLowerCase()}">${e(team.element)}</small>` : ''}
        ${team.custom || team.edited ? `<small class="team-edit-chip">${team.custom ? 'New' : 'Edited'}</small>` : ''}
        <span class="team-tier-score">${Number.isFinite(team.dps) ? formatDps.format(team.dps) + 'k DPS' : 'DPS not measured'}</span>
      </div>
    </div>
    <ul class="team-tier-members" role="list" aria-label="Team members">${team.members.map((name,slot)=>testedMember(team,name,index,slot,skeleton)).join('')}</ul>${(team.custom||team.edited)&&team.note?`<p class="team-edit-note">${e(team.note)}</p>`:''}${alternatives(team,skeleton)}
  </article></li>`;
}

export function teamTierList(root, skeleton = false) {
  const overrides = skeleton ? null : readTierOverrides({ roles: tierRoles, tiers: tierNames });
  const edit = overrides?.teams;
  for (const [name, person] of Object.entries(overrides?.people ?? {})) if (!members.has(name)) members.set(name, person);
  const list = orderTeams(ranked, edit, teamMemberElement);
  root.innerHTML=`${tierListHeading('Team Tier List', 'Ranked by measured team DPS', patch.version, 'Reviewed ' + patch.reviewed)}
    <div class="tier-controls">${tierListSwitch('teams')}${tierElementFilter('Carry element',skeleton)}
      <label class="tier-element-filter tier-toolbar-search"><span class="sr-only">Search teams</span><input type="search" data-team-search aria-label="Search teams" placeholder="Search any character…"></label>
    </div>
    <p class="sr-only" data-team-count role="status"></p>
    <ol class="team-tier-grid" role="list" aria-label="Ranked by measured team DPS"></ol>
    <div class="team-pager" aria-label="Team pages">
      <button type="button" class="button" data-team-prev>Previous</button><span data-team-page></span><button type="button" class="button" data-team-next>Next</button>
    </div>
    <div class="tier-board-meta tier-board-meta-teams">${tierMetaIndex()}</div>
    <p class="team-tier-benchmark-note"><strong>Dummy DPS, not a C0R0 comparison.</strong> ${list.length} characters, one measured team each.${edit ? ' <strong>Dev preview: teams edited in the Leyra Console, in this browser only. New and edited teams are not part of the measured benchmark.</strong>' : ''} Element groups follow the lead character. Weapon investment and constellations vary; untested estimates and extra comparisons are excluded. Alternatives do not share the listed DPS. Tap a portrait for available loadout details and the source. <a href="${e(benchmarkSource)}">Source: Jello Impact</a></p>
    <dialog class="team-loadout-dialog" aria-labelledby="team-loadout-title"><div class="team-loadout-dialog-head"><h2 id="team-loadout-title"></h2>
      <form method="dialog"><button class="button" type="submit" autofocus>Close</button></form></div><div data-team-loadout-body></div></dialog>`;
  const dialog=root.querySelector('.team-loadout-dialog');
  const grid=root.querySelector('.team-tier-grid');
  const elementGroup=root.querySelector('.team-element-switch');
  const search=root.querySelector('[data-team-search]');
  const count=root.querySelector('[data-team-count]');
  const previous=root.querySelector('[data-team-prev]');
  const next=root.querySelector('[data-team-next]');
  const pageLabel=root.querySelector('[data-team-page]');
  let opener, page=0, elements=new Set();
  function paint() {
    const query=search.value.trim().toLowerCase();
    const visible=list.map((team,index)=>({team,index})).filter(({team})=>
      (!elements.size||elements.has(team.element)) &&
      (!query||[team.title,team.tab,...team.members].filter(Boolean).some(name=>name.toLowerCase().includes(query))));
    const pages = Math.max(1,Math.ceil(visible.length/perPage));
    page=Math.max(0,Math.min(page,pages-1));
    count.textContent=visible.length + ' teams';
    grid.innerHTML=visible.slice(page*perPage,(page+1)*perPage).map(({team,index})=>teamCard(team,index,skeleton)).join('') || '<li>No teams match these filters.</li>';
    previous.disabled=page===0;
    next.disabled=page+1>=pages;
    pageLabel.textContent=(page+1)+' / '+pages;
  }
  paint();
  if(skeleton)return;
  connectTierElementFilter(elementGroup,selection=>{elements=selection;page=0;paint();});
  search.addEventListener('input',()=>{page=0;paint();});
  function go(step) {
    page+=step;paint();
    grid.scrollIntoView({block:'start',behavior:'instant'});
  }
  previous.addEventListener('click',()=>go(-1));
  next.addEventListener('click',()=>go(1));
  grid.addEventListener('click',event=>{
    const button=event.target.closest('button[data-team-index]');
    if(!button||dialog.open)return;
    const team=list[Number(button.dataset.teamIndex)], slot=Number(button.dataset.teamSlot);
    if(!team||!team.members[slot])return;
    opener=button;
    const entry=testLoadouts[team.loadoutKey]?.[slot]??{};
    const weapon=weapons[entry.weapon];
    dialog.querySelector('h2').textContent=team.members[slot]+' · Test setup';
    dialog.querySelector('[data-team-loadout-body]').innerHTML=`<dl class="team-loadout-facts">
      <div><dt>Constellation</dt><dd>${Number.isInteger(entry.constellation)?'C'+entry.constellation:'Not recorded here'}</dd></div>
      <div><dt>Weapon used</dt><dd>${weapon?`${weaponIcon(weapon,36)}<span>${e(weapon[0])}${Number.isInteger(entry.refinement)?' · R'+entry.refinement:''}</span>`:Number.isInteger(entry.refinement)?`<span>R${entry.refinement} · Weapon name not recorded</span>`:'Not recorded here'}</dd></div>
    </dl>${entry.note?`<p>${e(entry.note)}</p>`:''}${team.cryoFromShorthand&&team.members[slot]==='Cryo Traveler'?'<p>The sheet lists Traveler without an element; shown as Cryo for this Odette lineup.</p>':''}${team.source?`<p><a href="${e(team.source)}" target="_blank" rel="noopener noreferrer">Open Jello Impact’s test sheet</a></p>`:'<p>Added in the Leyra Console. No test sheet is linked.</p>'}`;
    dialog.showModal();
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>opener?.isConnected&&opener.focus({preventScroll:true}));
}

export const teamRanking = () => ranked;
export const teamMemberNames = () => [...members.keys()].sort((a, b) => a.localeCompare(b));
