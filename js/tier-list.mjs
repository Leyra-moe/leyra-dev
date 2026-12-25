import { characterRarity } from './tier-rarity.mjs?v=20261204.tier-rarity';
import { characters, roles, tiers, tierVersion, compareWithinTier } from './tier-data.mjs?v=20261223.home-tier-picks';
import { gameAsset, gameImage, catalogue } from './game.mjs?v=20261207.build-card-release';
import { icon } from './icons.mjs?v=20261224.standard-color';
import { applyBoard, effectiveBoard, readTierOverrides } from './tier-overrides.mjs?v=20261225.build-comparison';
import { teamTierList, connectTierElementFilter, setTierElementFilter, tierElementFilter, tierListHeading, tierListSwitch, tierMetaIndex } from './team-tier-list.mjs?v=20261225.build-comparison';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roleDescriptions={'Main DPS':'On-field damage','Sub-DPS':'Off-field damage',Amplifier:'Buffs & debuffs',Sustain:'Healing & shields'};
const roleIcons={'Main DPS':'sword','Sub-DPS':'energy',Amplifier:'amplifier',Sustain:'shield'};
const descriptions={SS:'Meta-defining','S+':'Excellent',S:'Competitive',A:'Strong options',B:'Off-meta',C:'Niche',D:'Limited'};
const synergyNotes={
 Skirk:{partner:'Escoffier',text:'Escoffier helps Skirk deal more Cryo damage and heals the team.'},
 'Kamisato Ayaka':{partner:'Escoffier',text:'Escoffier makes Ayaka’s Burst hit harder and heals the team.'},
 Nefer:{partner:'Lauma',text:'Lauma helps Nefer deal more Lunar-Bloom damage.'}
};
const tierClass=t=>t.replace('+','plus').toLowerCase();
let selectedTierRarity = '';
function rarityFilter(skeleton) {
 const selected = skeleton ? '' : selectedTierRarity;
 return `<div class="tier-rarity-filter" role="group" aria-label="Character rarity">
  ${['','5','4'].map(value => `<button type="button" class="team-element-option tier-rarity-${value || 'all'}" data-tier-rarity="${value}" aria-pressed="${selected === value}" aria-label="${value ? value + ' stars' : 'All rarities'}">${value ? value + '★' : 'All'}</button>`).join('')}
 </div>`;
}
let cachedTierMetadata;
let tierMetadataRequest;
export function tierList(root,active=()=>true,view,skeleton=false){
 if(view==='teams'||view==='all-teams'){teamTierList(root,skeleton);return;}
 let metadata=cachedTierMetadata??new Map();
 const edit=skeleton?null:readTierOverrides({roles,tiers});
 const effective=edit?.characters||edit?.removed?applyBoard(characters,effectiveBoard(characters,{roles,tiers},compareWithinTier,edit),edit.people):{list:characters,compare:compareWithinTier};
 const reviewed=effective.list.filter(c=>c.tier);
 root.innerHTML=`${tierListHeading('Character Tier List', 'Ranked by character role', tierVersion, edit?.characters||edit?.removed?'Dev preview · Edited in the Leyra Console, this browser only':'Updated Dec 3, 2026 · Preview')}
 <div class="tier-controls">${tierListSwitch('characters')}${tierElementFilter('Character element',skeleton)}${rarityFilter(skeleton)}</div>
 <div data-tier-board class="tier-board"></div>
 <div class="tier-board-meta"><span data-tier-totals><strong>${new Set(reviewed.map(c=>c.name)).size}</strong> characters <span aria-hidden="true">·</span> <strong>${reviewed.length}</strong> role ratings</span>${tierMetaIndex()}</div>
 <dialog class="tier-synergy-dialog" id="tier-synergy" aria-labelledby="tier-synergy-title"><div data-tier-synergy-body></div></dialog>
 <details class="panel tier-method"><summary>How Leyra ratings work</summary><div><p>The Leyra Score is a curated 0–100 meta rating informed by external community analysis, not independent DPS testing. Characters may appear in multiple roles, each rated independently. Within a tier, characters are ordered from highest to lowest editorial priority, left to right and then top to bottom. This relative ordering is separate from the tier score and is not an exact damage comparison. Main DPS covers on-field damage, Sub-DPS off-field damage, Amplifier offensive buffs and debuffs, and Sustain healing and shields. Sustain ratings use a separate rubric: defensive strength (25%), reliability (15%), current endgame meta fit (35%), additional team utility (20%), and ease of use (5%). Either healing or shielding can achieve the top tier, but defensive strength alone is not enough. Meta fit includes team-slot competition and performance in relevant teams. The constellation label indicates the investment assumption for that role. A partner icon opens a team synergy note; it does not change the displayed tier.</p><p>SS is reserved for meta-defining performance; S+ covers excellent characters with meaningful limitations. S is competitive, A is strong but more replaceable, B is viable outside the leading meta, C is niche, and D is rarely competitive. No fixed quota applies to SS. SS: 95+, S+: 88+, S: 78+, A: 65+, B: 48+, C: 30+, D: below 30. Unlisted characters are not yet rated. Team composition and investment can change individual performance. Ratings are reviewed manually for each game version.</p></div></details>`;
 const board=root.querySelector('[data-tier-board]'), dialog=root.querySelector('#tier-synergy');
 const dialogBody=dialog.querySelector('[data-tier-synergy-body]');
 const partnerArt=name=>gameImage(metadata.get(name.toLowerCase())?.portrait||gameAsset('UI_AvatarIcon_'+(reviewed.find(c=>c.name===name)?.asset??name)));
 let openerKey='';
 board.addEventListener('click',event=>{
  const button=event.target.closest('[data-tier-synergy]');
  if(!button||dialog.open)return;
  const name=button.dataset.tierSynergy, note=Object.hasOwn(synergyNotes,name)?synergyNotes[name]:null;
  if(!note)return;
  openerKey=name;
  dialogBody.innerHTML=`<div class="tier-synergy-kicker">Team synergy</div><h2 id="tier-synergy-title">${e(name)} + ${e(note.partner)}</h2><p>${e(note.text)}</p><div class="tier-synergy-actions"><form method="dialog"><button class="button" type="submit" autofocus>Close</button></form></div>`;
  dialog.showModal();
 });
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 dialog.addEventListener('close',()=>{if(active())Array.from(board.querySelectorAll('[data-tier-synergy]')).find(button=>button.dataset.tierSynergy===openerKey)?.focus();});
 function tile(c){
 const m=metadata.get(c.name.toLowerCase()+'|'+c.element)||metadata.get(c.name.toLowerCase()),art=m?.portrait||gameAsset('UI_AvatarIcon_'+c.asset),id=m?.id?.replace(/^c-/,'');
 const href=!skeleton&&/^\d+(?:-\d+)?$/.test(id??'')?'#characters/'+id:'';
 const label=`${c.name} · ${c.element}${Number.isInteger(c.constellation)?' · C'+c.constellation:''} · ${c.role} · ${c.tier}`;
 const content=`<span class="tier-avatar">${skeleton?'<span class="skeleton-shape tier-avatar-placeholder"></span>':`<img src="${e(gameImage(art))}" alt="" width="68" height="68" loading="lazy" data-fallback referrerpolicy="no-referrer">`}${Number.isInteger(c.constellation)?`<small class="tier-constellation">C${c.constellation}</small>`:''}</span><strong class="tier-character-name">${e(c.name)}</strong>`;
 const team=c.role==='Main DPS'&&Object.hasOwn(synergyNotes,c.name)?synergyNotes[c.name]:null;
 const synergy=!skeleton&&team
  ? `<div class="tier-synergy-overlay"><button class="tier-synergy-trigger" type="button" data-tier-synergy="${e(c.name)}" aria-haspopup="dialog" aria-controls="tier-synergy" aria-label="${e('Team synergy: '+c.name+' + '+team.partner)}"><span class="tier-synergy-chip" aria-hidden="true"><img src="${e(partnerArt(team.partner))}" width="24" height="24" alt="" loading="lazy" referrerpolicy="no-referrer"></span></button></div>`:'';
 return `<article class="tier-character ranking-element--${c.element.toLowerCase()}" data-rarity="${characterRarity(c) ?? m?.rarity ?? ''}" title="${e(label)}">${href?`<a class="tier-character-main" href="${href}" aria-label="${e(label)}">${content}</a>`:`<div class="tier-character-main" aria-label="${e(label)}">${content}</div>`}${synergy}</article>`;
 }
 let selectedRarity=skeleton ? '' : selectedTierRarity;
 const rarityGroup=root.querySelector('.tier-rarity-filter');
 const elementGroup=root.querySelector('.team-element-switch');
 let selectedElements=new Set();
 const totals=root.querySelector('[data-tier-totals]');
 function paint(){
 if(!active())return;
 const visible=reviewed.filter(c=>(!selectedElements.size || selectedElements.has(c.element)) &&
   (!selectedRarity || (characterRarity(c) ?? metadata.get(c.name.toLowerCase()+'|'+c.element)?.rarity ??
     metadata.get(c.name.toLowerCase())?.rarity) === Number(selectedRarity)));
 if(!visible.length){
  totals.textContent='0 characters';
  board.innerHTML='<p class="empty-state">No characters match these filters.</p>';
  return;
 }
 totals.innerHTML=`<span><strong>${new Set(visible.map(c=>c.name)).size}</strong> characters <span aria-hidden="true">·</span> <strong>${visible.length}</strong> role ratings</span>`;
 board.innerHTML=`<div class="tier-column-head"><span class="tier-column-label">Tier</span>${roles.map(r=>`<div class="tier-role-heading"><span class="tier-role-icon">${icon(roleIcons[r])}</span><div><strong>${r}</strong><small>${roleDescriptions[r]}</small></div></div>`).join('')}</div>`+tiers.filter(t=>visible.some(c=>c.tier===t)).map(t=>`<section class="tier-band tier-band-${tierClass(t)}" aria-label="${t} tier"><div class="tier-rank"><strong>${t}</strong><small>${descriptions[t]}</small></div>${roles.map(r=>{const entries=visible.filter(c=>c.tier===t&&c.role===r).sort(effective.compare);return `<div class="tier-role-column"><h3>${icon(roleIcons[r])} ${r}</h3><div class="tier-character-grid">${entries.map(tile).join('')||'<span class="tier-no-role" aria-label="No characters in this tier">—</span>'}</div></div>`;}).join('')}</section>`).join('');
 }
 paint();
 if(skeleton)return;
 connectTierElementFilter(elementGroup,selection=>{selectedElements=selection;paint();});
 rarityGroup.addEventListener('click',event=>{
  const button=event.target.closest('button[data-tier-rarity]');
  if(!button)return;
  selectedRarity=selectedTierRarity=selectedRarity===button.dataset.tierRarity?'':button.dataset.tierRarity;
  for(const option of rarityGroup.querySelectorAll('button[data-tier-rarity]'))
    option.setAttribute('aria-pressed',String(option.dataset.tierRarity===selectedRarity));
  if(event.detail && document.activeElement===button)button.blur();
  paint();
 });
 if(!cachedTierMetadata){
   tierMetadataRequest??=catalogue().then(items=>{
     const lookup=new Map();
     for(const c of items){
       lookup.set(c.name.toLowerCase(),c);
       lookup.set(c.name.toLowerCase()+'|'+c.element,c);
       if(/traveler|aether|lumine/i.test(c.name)) lookup.set((c.element+' Traveler').toLowerCase()+'|'+c.element,c);
     }
     cachedTierMetadata=lookup;
     return lookup;
   }).finally(()=>{tierMetadataRequest=undefined;});
   tierMetadataRequest.then(lookup=>{if(active()){metadata=lookup;paint();}}).catch(()=>{});
 }
}

export function tierListSkeleton(view) {
  const panel=document.createElement('div');
  tierList(panel,()=>true,view,true);
  return `<div class="skeleton-shell tier-layout-skeleton" aria-hidden="true" inert>${panel.innerHTML}</div>`;
}

export function switchTierListView(root, active, view) {
  const controls = root.querySelector(':scope > .tier-controls');
  const tabs = controls?.querySelector('.tier-view-switch');
  const heading = root.querySelector(':scope > .tier-heading');
  if (!tabs || !heading) { tierList(root,active,view); return; }

  // Render the incoming board offscreen. Keep the existing navigation and header nodes.
  const next = document.createElement('div');
  tierList(next,active,view);
  const nextControls = next.querySelector('.tier-controls');
  const nextTabs = nextControls.querySelector('.tier-view-switch');
  const oldFilter = controls.querySelector('.team-element-switch');
  const selected = [...oldFilter.querySelectorAll('[data-tier-element][aria-pressed="true"]')].map(button=>button.dataset.tierElement).filter(Boolean);
  const nextFilter = nextControls.querySelector('.team-element-switch');
  oldFilter.replaceWith(nextFilter);
  controls.querySelector('.tier-rarity-filter')?.remove();
  const nextRarity = nextControls.querySelector('.tier-rarity-filter');
  if(nextRarity)controls.append(nextRarity);
  controls.querySelector('.tier-toolbar-search')?.remove();
  const nextSearch=nextControls.querySelector('.tier-toolbar-search');
  if(nextSearch)controls.append(nextSearch);
  const activeHref = nextTabs.querySelector('[aria-current="page"]')?.getAttribute('href');
  for (const link of tabs.querySelectorAll('a')) {
    if (link.getAttribute('href') === activeHref) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  for (const selector of ['h1','.tier-heading-copy p','.tier-patch small']) {
    heading.querySelector(selector).textContent = next.querySelector(selector).textContent;
  }
  const panels = [];
  while(nextControls.nextSibling) {
    const node = nextControls.nextSibling;
    next.removeChild(node);
    panels.push(node);
  }
  while(controls.nextSibling) controls.nextSibling.remove();
  for(const node of panels) root.append(node);
  if(selected.length)setTierElementFilter(nextFilter,selected);
  root.querySelector(':scope > :is(.tier-board,.team-tier-grid)')?.classList.add('tier-board-enter');
}

