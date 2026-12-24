import { achievementStorageKey, initializeLinkedAchievements, readAchievementProgress } from './achievement-storage.mjs';
import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { publicUid } from './data.mjs?v=20261206.release-v2';
import { escapeText as e } from './views.mjs?v=20261224.profile-larger-card';
import { isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { achievementPageSkeleton, achievementSkeletonParts } from './skeleton.mjs?v=20261224.profile-leaderboard';
import { achievementStats, completionPercent, versionCompare, achievementImportSources, previewAchievementImport, almostDoneCategories, loadAchievementCatalogue } from './achievement-data.mjs?v=20261219.leyra-dev';
import { routeHref } from './routes.mjs?v=20261221.moe-texts';

function img(file) {
  const local = /^(?:UI_AchievementIcon_[A-Za-z0-9_]+|UI_ItemIcon_201)$/.test(file ?? '');
  const source = local ? `assets/achievement-icons/${file}.webp` : 'assets/leyra.svg';
  return `<img src="${source}" alt="" width="24" height="24" loading="lazy" decoding="async" data-fallback>`;
}
const gems = count => `<span class="achievement-gems">${img('UI_ItemIcon_201')} ${count.toLocaleString('en-GB')}</span>`;
const bar = (stats,label) => {
  const value=completionPercent(stats);
  return `<div class="achievement-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" aria-label="${e(label)}"><span style="transform:scaleX(${value/100})"></span></div>`;
};
const transferIcon = direction => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${direction === 'import' ? 'M12 15V3m-4 4 4-4 4 4' : 'M12 3v12m-4-4 4 4 4-4'}M4 16v4h16v-4"/></svg>`;
const action = (name,label) => `<button type="button" class="button" data-ach-action="${name}">${label}</button>`;
const options = rows => rows.map(([value,label])=>`<option value="${e(value)}">${e(label)}</option>`).join('');
const statusOptions = [['all','All achievements'],['completed','Completed'],['incomplete','Incomplete']];
const categoryOptions = [['all','All Categories'],['progress','In Progress'],['completed','Completed'],['new','Not Started']];
const sorts = [['default','Default'],['high','Highest Progress'],['low','Lowest Progress'],['newest','Newest'],['oldest','Oldest'],['name','Name A–Z']];

export async function showAchievements(root, categoryId, {api, userId, active, initialCompletion, preview = false}) {
  root.innerHTML=achievementPageSkeleton(categoryId!==undefined, {guest:!userId, preview});
  const main=root.querySelector('.achievement-content');
  const localProfile='local';
  const guestKey=achievementStorageKey();
  const storageKey=(profile=localProfile)=>achievementStorageKey(userId,profile);
  const readLocal=(key=storageKey())=>readAchievementProgress(localStorage,key);
  async function request(operation,data={}){
    const key=storageKey(data.profile);
    const saved=readLocal(key);
    if(operation==='read')return saved;
    if(saved.revision!==data.revision)throw new Error('Progress changed in another tab. Please try again.');
    const next={completed:[...new Set([...saved.completed,...data.add])].filter(id=>!data.remove.includes(id)),revision:saved.revision+1};
    localStorage.setItem(key,JSON.stringify(next));
    return next;
  }
  let accounts=[],groups,achievements,accountError;
  try {
    const [data, account] = await Promise.all([
      loadAchievementCatalogue(),
      userId ? api('account',{operation:'state'}).catch(error=>{accountError=error.message;}) : null,
    ]);
    if(!active())return;
    accounts=(account?.owned??[]).filter(item=>!item.banned&&!item.removed);
    groups=data.groups;
    achievements=data.achievements;
  }catch(error){if(active()){main.classList.remove('skeleton-shell');main.removeAttribute('aria-hidden');main.innerHTML=`<p class="feedback" role="status">${e(error.message)} <button class="button" type="button" data-retry-route>Try again</button></p>`;};return;}
  const linkedDefault=(accounts.find(item=>item.primary)??accounts[0])?.id;
  accounts=[...accounts,{id:localProfile,name:'Local progress'}];
  const indexed = new Map(achievements.map(item=>[item.id,item]));
  const byGroup = new Map(groups.map(group=>[group.id,[]]));
  for(const item of achievements) byGroup.get(item.group)?.push(item);
  // Category view: 'sidebar' (default, like the game) or 'tiles'. Remembered in this browser.
  const viewKey='leyra-achievement-view', lastCategoryKey='leyra-achievement-category', handoff={next:null};
  let view='sidebar';
  try{if(localStorage.getItem(viewKey)==='tiles')view='tiles';}catch{}
  const orderedGroups=[...groups].sort((a,b)=>(a.order??0)-(b.order??0));
  let lastCategory;
  try{lastCategory=sessionStorage.getItem(lastCategoryKey);}catch{}
  const home=categoryId===undefined;
  const group = home
    ? (view==='sidebar' ? groups.find(item=>item.id===lastCategory)??orderedGroups[0] : undefined)
    : groups.find(item=>item.id===categoryId);
  const sidebarView=Boolean(group)&&view==='sidebar';
  if(group){try{sessionStorage.setItem(lastCategoryKey,group.id);}catch{}}
  main.classList.remove('skeleton-shell');
  main.removeAttribute('aria-hidden');
  if(categoryId!==undefined&&!group){main.innerHTML='<p>Achievement category unavailable.</p><a class="button" href="#achievements">All Categories</a>';return;}
  const rows = group ? byGroup.get(group.id) : [];
  const allChains = new Map();
  for(const item of rows){
    if(!allChains.has(item.chain))allChains.set(item.chain,[]);
    allChains.get(item.chain).push(item);
  }
  const openIncomplete = Boolean(group && initialCompletion === 'incomplete');
  const filterFields = group
    ? `<label>Version <select name="version"><option value="">All versions</option>${options([...new Set(rows.map(item=>item.version).filter(Boolean))].sort((a,b)=>versionCompare(b,a)).map(v=>[v,v]))}</select></label>
      ${rows.some(item=>item.hidden)?'<label class="achievement-inline"><input type="checkbox" name="hidden"> Hidden only</label>':''}`
    : `<label>Sort by <select name="sort">${options(sorts)}</select></label>`;
  const categoryNavigation=group?`<aside class="panel achievement-category-sidebar">
    <details ${matchMedia('(min-width: 860px)').matches?'open':''}>
      <summary>Categories</summary>
      <nav aria-label="Achievement categories">
        ${orderedGroups.map(entry=>`<a href="#achievements/${e(entry.id)}" data-group-link="${e(entry.id)}"${entry.id===group.id?' aria-current="page"':''}>
          ${img(entry.icon)}<span>${e(entry.name)}</span><small data-group-percent></small></a>`).join('')}
      </nav>
    </details>
  </aside>`:'';
  if(group)main.classList.add('achievement-category-layout');
  const viewSwitch=`<div class="achievement-view-switch" role="group" aria-label="Category view">
    ${[['sidebar','List'],['tiles','Tiles']].map(([value,label])=>`<a class="button" href="#achievements" data-ach-view="${value}" aria-pressed="${view===value}">${label}</a>`).join('')}
  </div>`;
  main.innerHTML=`${categoryNavigation}<div class="achievement-main">${!group||sidebarView?`<div class="panel achievement-toolbar">
      ${linkedDefault?`<div class="achievement-account-identity">
        <span class="achievement-account-avatar" aria-hidden="true"></span>
        <div class="achievement-account-details">
          <select id="achievement-account" aria-label="Achievement progress profile">${options(accounts.map(item=>[item.id,`${item.name??'Genshin account'}${item.primary?' · Primary':''}`]))}</select>
          <span class="achievement-account-uid"></span>
        </div>
      </div>`:''}
      <div class="achievement-transfers" role="group" aria-label="Achievement data">
        <a class="button" href="#settings/data?action=import">${transferIcon('import')} Import JSON</a>
        <a class="button" href="#settings/data?action=export">${transferIcon('export')} Export JSON</a>
        <label class="button achievement-file">Import achievement JSON<input type="file" accept=".json,application/json" id="achievement-import" disabled></label>
      </div>
      ${viewSwitch}
    </div>`:''}
    <div class="achievement-storage-note" data-achievement-storage-note hidden>
      <span data-achievement-storage-copy></span>
      ${userId?'<button type="button" class="button" data-ach-action="merge-browser" hidden>Copy browser progress</button>':''}
    </div>
    <div id="achievement-summary"></div>
    ${!group?`<section class="panel achievement-almost-done" aria-labelledby="achievement-almost-heading" hidden><h2 id="achievement-almost-heading">Almost done</h2><ul data-almost-list role="list"></ul></section>`:''}
    <div class="achievement-filters">
      <input name="query" type="search" aria-label="Search ${group?'achievements':'categories'}" placeholder="Search ${group?'achievements':'categories'}…">
      ${group?`<select class="achievement-status-filter" name="completion" aria-label="Achievement status">${options(statusOptions)}</select>`:
        `<select class="achievement-status-filter" name="categoryStatus" aria-label="Category status">${options(categoryOptions)}</select>`}
      <button type="button" class="button achievement-options" aria-controls="achievement-filter-fields" aria-expanded="false">Filters</button>
      ${group?`<button type="button" class="button achievement-options" aria-controls="achievement-bulk" aria-expanded="false" hidden>Actions</button>`:''}
      <div id="achievement-filter-fields" class="achievement-filter-fields" hidden>${filterFields}</div>
      ${group?'<div class="actions" id="achievement-bulk" hidden></div>':''}
    </div>
    <div id="achievement-notice" role="status"></div>
    <div id="achievement-results"></div></div>
    <div class="achievement-save-toast" aria-hidden="true"><span data-ach-toast-icon></span><span data-ach-toast-copy></span></div>
    <dialog id="achievement-confirm" aria-labelledby="achievement-confirm-title">
      <h2 id="achievement-confirm-title">Confirm changes</h2><p data-confirm-text></p>
      <label data-import-choice hidden>Import source <select></select></label>
      <form method="dialog" class="actions"><button class="button" value="cancel">Cancel</button><button class="button primary" value="apply">Apply</button></form>
    </dialog>
    <dialog id="achievement-guest-dialog" aria-labelledby="achievement-guest-title" aria-describedby="achievement-guest-copy">
      <h2 id="achievement-guest-title">Saved in this browser</h2>
      <p id="achievement-guest-copy">Achievements are saved only in this browser, even when you’re signed in. Clearing this site’s data removes your progress. Make a manual JSON backup regularly in Settings → Data so you can restore it later.</p>
      <form method="dialog" class="actions"><button type="submit" class="button primary" autofocus>Got it</button></form>
    </dialog>`;
  const pick=main.querySelector('#achievement-account'), results=main.querySelector('#achievement-results');
  const notice=main.querySelector('#achievement-notice'), header=main.querySelector('#achievement-summary');
  const bulk=main.querySelector('#achievement-bulk'), filters=main.querySelector('.achievement-filters');
  const almost=main.querySelector('.achievement-almost-done');
  if(openIncomplete)filters.querySelector('[name=completion]').value='incomplete';
  const confirm=main.querySelector('#achievement-confirm'), importChoice=confirm?.querySelector('[data-import-choice]');
  const file=main.querySelector('#achievement-import');
  const toast=main.querySelector('.achievement-save-toast');
  const guestDialog=main.querySelector('#achievement-guest-dialog');
  const guestNoticeKey='leyra-achievement-local-notice-v2';
  let guestNoticeShown=false;
  function showLocalNoticeOnce(){
    if(!guestDialog?.isConnected||guestDialog.open||guestNoticeShown)return;
    try{if(localStorage.getItem(guestNoticeKey)==='1')return;}catch{}
    guestDialog.showModal();
    guestNoticeShown=true;
    try{localStorage.setItem(guestNoticeKey,'1');}catch{}
  }
  let toastTimer;
  function hideSaveToast() {
    clearTimeout(toastTimer);
    toast?.removeAttribute('data-visible');
  }
  function showSaveToast(text, error=false) {
    if(!toast)return;
    clearTimeout(toastTimer);
    toast.querySelector('[data-ach-toast-icon]').textContent=error?'!':'✓';
    toast.querySelector('[data-ach-toast-copy]').textContent=text;
    toast.toggleAttribute('data-error',error);
    toast.setAttribute('data-visible','');
    toastTimer=setTimeout(hideSaveToast,2600);
  }
  const chosen=new Set();
  let selecting=false, completed=new Set(), revision=0, busy=false, loaded=false, generation=0, limit=60, undo, pending;
  const storageNote=main.querySelector('[data-achievement-storage-note]');
  const mergeButton=storageNote.querySelector('[data-ach-action="merge-browser"]');
  let remembered;
  try{remembered=sessionStorage.getItem('leyra-achievement-account');}catch{}
  const defaultProfile=accounts.some(item=>item.id===remembered)?remembered:((preview||!linkedDefault)?localProfile:linkedDefault);
  if(pick)pick.value=defaultProfile;
  const activeProfile=()=>pick?.value??defaultProfile;
  function newBrowserAchievements(){
    try{
      const browserIds=readLocal(guestKey).completed;
      if(activeProfile()!==localProfile)browserIds.push(...readLocal().completed);
      return [...new Set(browserIds)].filter(id=>indexed.has(id)&&!completed.has(id));
    }
    catch{return [];}
  }
  function paintStorageNote(){
    const local=activeProfile()===localProfile;
    const canMerge=Boolean(userId && loaded && (!preview||local) && newBrowserAchievements().length);
    storageNote.hidden=false;
    if(mergeButton){
      mergeButton.hidden=!canMerge;
      mergeButton.disabled=busy;
      mergeButton.textContent=local?'Copy guest progress':'Copy browser progress';
    }
    storageNote.querySelector('[data-achievement-storage-copy]').textContent=
      'Saved only in this browser. Export a manual JSON backup in Settings → Data.';
  }

  async function renderAccountIdentity(){
    if(!pick)return;
    const entry=accounts.find(item=>item.id===pick.value);
    const avatar=main.querySelector('.achievement-account-avatar');
    const isLocal=entry.id===localProfile;
    const uid=publicUid(entry.uid);
    avatar.textContent=(entry.name||'G').slice(0,1).toUpperCase();
    main.querySelector('.achievement-account-uid').textContent=isLocal?(accountError?'Linked accounts unavailable. Progress stays in this browser.':'Saved in this browser only.'):uid==='—'&&entry.uidLastFour
      ? `UID ••••${entry.uidLastFour}` : `UID ${uid}`;
    if(!entry.published)return;
    try{
      const data=await api('profile',{id:entry.id});
      if(!active()||pick.value!==entry.id||!isGameAsset(data?.avatar))return;
      const portrait=new Image(44,44);
      portrait.alt='';
      portrait.referrerPolicy='no-referrer';
      portrait.onload=()=>{
        if(active()&&pick.value===entry.id)avatar.replaceChildren(portrait);
      };
      portrait.src=data.avatar.replace('/UI_AvatarIcon_Side_Xiao.png','/UI_AvatarIcon_Xiao.png');
    }catch{ /* Keep the fallback initial. */ }
  }
  void renderAccountIdentity();

  const bulkToggle=filters.querySelector('[aria-controls="achievement-bulk"]');
  for(const toggle of filters.querySelectorAll('.achievement-options')){
    const panel=main.querySelector('#'+toggle.getAttribute('aria-controls'));
    toggle.addEventListener('click',()=>{
      panel.hidden=!panel.hidden;
      toggle.setAttribute('aria-expanded',String(!panel.hidden));
    });
  }

  function message(text, canUndo=false){
    notice.textContent=text;
    if(canUndo)notice.insertAdjacentHTML('beforeend', ' '+action('undo','Undo'));
  }
  function filtered(){
    if(!group)return [];
    const q=filters.querySelector('[name=query]').value.trim().toLowerCase();
    const completion=filters.querySelector('[name=completion]')?.value??'all';
    const version=filters.querySelector('[name=version]').value;
    const hidden=filters.querySelector('[name=hidden]')?.checked;
    return rows.filter(item=>(completion==='all'||completed.has(item.id)===(completion==='completed'))
      &&(!version||item.version===version)&&(!hidden||item.hidden)
      &&(!q||[item.name,item.title,item.description].some(value=>String(value??'').toLowerCase().includes(q))));
  }
  function overview(stats, overall){
    const percent=completionPercent(stats);
    const completeCategories=groups.filter(entry=>{
      const list=byGroup.get(entry.id);
      return list.length&&list.every(item=>completed.has(item.id));
    }).length;
    const ring=overall?`<div class="achievement-ring" style="--progress:${Math.min(100,Math.max(0,Number(percent)||0))}" aria-hidden="true"><span>${percent}%<small>complete</small></span></div>`:'';
    const trophy=overall?'<img class="achievement-hero-art" src="assets/achievement-icons/UI_AchievementIcon_O001.webp" alt="" width="150" height="150" decoding="async" aria-hidden="true">':'';
    return `<section class="panel details achievement-overview${overall?' achievement-overview-hero':''}">${trophy}<div class="achievement-title">
      ${ring}<div>${group&&!overall?`<h2>${img(group.icon)} ${e(group.name)}</h2>`:'<h2>Overall progress</h2>'}<p>${stats.completed} of ${stats.total} completed · ${stats.total-stats.completed} remaining</p></div><strong>${percent}%</strong></div>
      ${bar(stats,overall?'Overall completion':group?.name??'Overall completion')}
      <dl class="achievement-metrics"><div><dt>Earned Primogems</dt><dd>${gems(stats.earned)}</dd></div>
      <div><dt>Remaining Primogems</dt><dd>${gems(stats.available-stats.earned)}</dd></div>
      ${overall?`<div><dt>Completed categories</dt><dd>${completeCategories} / ${groups.length}</dd></div>`:''}</dl></section>`;
  }
  let lastAlmostMarkup = '';
  function paintAlmostDone(entries) {
    if(!almost)return;
    const markup=entries.map(({entry,remaining})=>`
      <li><a href="${e(routeHref('achievements/'+encodeURIComponent(entry.id)+'?completion=incomplete'))}">${img(entry.icon)}<span class="achievement-almost-name">${e(entry.name)}</span><strong class="achievement-almost-count">${remaining} left</strong><span aria-hidden="true">→</span></a></li>`).join('');
    almost.hidden=!entries.length;
    if(markup===lastAlmostMarkup)return;
    lastAlmostMarkup=markup;
    almost.querySelector('[data-almost-list]').innerHTML=markup;
  }

  function categoryTiles(){
    const categoryStatus=filters.querySelector('[name=categoryStatus]')?.value??'all';
    const sort=filters.querySelector('[name=sort]').value;
    const query=filters.querySelector('[name=query]').value.trim().toLowerCase();
    const cards=groups.map(entry=>({entry,stats:achievementStats(byGroup.get(entry.id),completed)}))
      .filter(({entry})=>entry.name.toLowerCase().includes(query))
      .filter(({stats})=>categoryStatus==='all'||(categoryStatus==='completed' ? stats.total>0&&stats.completed===stats.total :
        categoryStatus==='new' ? stats.completed===0 : stats.completed>0&&stats.completed<stats.total));
    if(sort!=='default')cards.sort((a,b)=>{
      if(sort==='name')return a.entry.name.localeCompare(b.entry.name);
      if(sort==='newest'||sort==='oldest')return versionCompare(a.entry.version,b.entry.version)*(sort==='newest'?-1:1);
      return (completionPercent(a.stats)-completionPercent(b.stats))*(sort==='high'?-1:1);
    });
    return `<div class="achievement-grid">${cards.map(({entry,stats})=>`<article class="panel achievement-category" data-complete="${stats.total>0&&stats.completed===stats.total}">
      <div class="achievement-title"><a href="#achievements/${entry.id}">${img(entry.icon)}<strong>${e(entry.name)}</strong></a>
      <details class="achievement-menu" data-group="${entry.id}"><summary aria-label="Actions for ${e(entry.name)}">⋯</summary>
        <div class="achievement-menu-items">${action('category-complete','Complete category')}${action('category-reset','Reset category')}</div></details></div>
      <p>${stats.completed} / ${stats.total} · ${completionPercent(stats)}%</p>${bar(stats,entry.name)}
      <p><span class="achievement-gems achievement-gems-progress" title="Earned / available Primogems">${img('UI_ItemIcon_201')}<span>${stats.earned.toLocaleString('en-GB')} <span class="achievement-gems-total">/ ${stats.available.toLocaleString('en-GB')}</span></span></span></p>
    </article>`).join('')}</div>`+(cards.length?'':'<p>No categories match these filters.</p>');
  }
  function list(visible){
    const chains=new Map();
    for(const item of visible){
      if(!chains.has(item.chain))chains.set(item.chain,[]);
      chains.get(item.chain).push(item);
    }
    function renderStage(item){
      const stage=item.stages>1?`Stage ${item.stage} / ${item.stages}`:'';
      const label=stage?`${item.name}, ${stage}`:item.name;
      const body=`
        <span class="achievement-stage-copy">
          ${stage?`<strong>${stage}</strong>`:`<strong>${e(item.name)}</strong>`}
          <span>${e(item.description)}</span>
        </span>
        <span class="achievement-stage-meta">${gems(item.reward)}${item.version?`<span>v${e(item.version)}</span>`:''}
          ${item.hidden?'<span>Hidden</span>':''}</span>`;
      const state=completed.has(item.id);
      return `<label class="achievement-stage" data-completed="${state}">
        <input type="checkbox" class="achievement-check" ${selecting?`data-selection="${e(item.id)}" ${chosen.has(item.id)?'checked':''}`:
          `data-completion="${e(item.id)}" ${state?'checked':''}`} aria-label="${e(selecting?`Select ${label}`:`Complete ${label}`)}">
        ${body}</label>`;
    }
    const openChains=[], completedChains=[];
    for(const [id,items] of chains){
      const done=allChains.get(id).every(item=>completed.has(item.id));
      (done?completedChains:openChains).push(items);
    }
    return `<div class="achievement-list">${[...openChains,...completedChains].slice(0,limit).map(items=>{
      const first=items[0], multi=first.stages>1;
      const stats=multi?achievementStats(allChains.get(first.chain),completed):null;
      return `<article class="panel achievement-chain">
        ${multi?`<div class="achievement-title"><h3>${e(first.name)}</h3>
          <details class="achievement-menu" data-chain="${e(first.chain)}"><summary aria-label="Actions for ${e(first.name)}">⋯</summary>
            <div class="achievement-menu-items">${action('chain-complete','Complete All Stages')}${action('chain-reset','Reset Stages')}</div></details></div>`:''}
        ${stats?`<div class="achievement-stage-progress"><span>${stats.completed} / ${stats.total} stages completed</span>${bar(stats,`${first.name} stages completed`)}</div>`:''}
        ${items.map(renderStage).join('')}</article>`;
    }).join('')}</div>
      ${chains.size>limit?action('more','Show more'):''}${visible.length?'':'<p>No achievements match these filters.</p>'}`;
  }
  function paintBulk(visible=filtered()){
    if(!bulk)return;
    bulkToggle.hidden=false;
    bulkToggle.disabled=false;
    bulk.innerHTML=`${action('category-complete','Complete category')}${action('category-reset','Reset category')}
      ${visible.length?`${action('filtered-complete',`Complete filtered (${visible.length})`)}${action('filtered-reset','Reset filtered')}`:''}
      <button type="button" class="button" data-ach-action="selection-mode" aria-pressed="${selecting}">Selection mode</button>
      ${chosen.size?`${action('selected-complete',`Complete selected (${chosen.size})`)}${action('selected-reset','Reset selected')}${action('clear','Clear selection')}`:''}`;
  }
  function paint(focus, updateShortlist=true){
    if(!loaded)return;
    const stats=achievementStats(group?rows:achievements,completed);
    const previous=Number(header.querySelector(sidebarView?'.achievement-overview:not(.achievement-overview-hero) [role=progressbar]':'[role=progressbar]')?.getAttribute('aria-valuenow')??0);
    header.innerHTML=(sidebarView?overview(achievementStats(achievements,completed),true):'')+overview(stats,!group);
    if(sidebarView)for(const link of main.querySelectorAll('[data-group-link]')){
      const entryStats=achievementStats(byGroup.get(link.dataset.groupLink),completed);
      link.querySelector('[data-group-percent]').textContent=completionPercent(entryStats)+'%';
      link.toggleAttribute('data-complete',entryStats.total>0&&entryStats.completed===entryStats.total);
    }
    if(almost&&updateShortlist)paintAlmostDone(almostDoneCategories(groups,byGroup,completed));
    const progress=header.querySelector(sidebarView?'.achievement-overview:not(.achievement-overview-hero) [role=progressbar]':'[role=progressbar]');
    const value=Number(progress.getAttribute('aria-valuenow'));
    if(previous!==value && !motionPreference.matches)
      progress.firstElementChild.animate([{transform:`scaleX(${previous/100})`},{transform:`scaleX(${value/100})`}],{duration:220,easing:'ease-out'});
    const visible=filtered();
    results.innerHTML=group?list(visible):categoryTiles();
    paintBulk(visible);
    if(focus)results.querySelector(`[data-completion="${focus}"]`)?.focus({preventScroll:true});
  }
  function setBusy(value){
    busy=value;
    paintStorageNote();
    main.toggleAttribute('data-saving',value);
    if(pick)pick.disabled=value;
    if(file)file.disabled=value||!loaded;
    results.setAttribute('aria-busy',String(value));
    for (const control of main.querySelectorAll('#achievement-results input, #achievement-results button, #achievement-bulk button')) control.disabled=value;
  }
  async function load(background=false){
    if(busy)return;
    const token=++generation, profile=activeProfile();
    if(!background){
      loaded=false;undo=undefined;selecting=false;chosen.clear();
      const skeleton = achievementSkeletonParts(Boolean(group));
      header.innerHTML = `<div class="skeleton-shell" aria-hidden="true">${skeleton.summary}</div>`;
      results.innerHTML = `<div class="skeleton-shell" aria-hidden="true">${skeleton.results}</div>`;
      if(bulk){bulk.replaceChildren();bulk.hidden=true;bulkToggle.hidden=false;bulkToggle.disabled=true;bulkToggle.setAttribute('aria-expanded','false');}
      paintAlmostDone([]);
      message('');setBusy(false);results.setAttribute('aria-busy','true');
    }
    try{
      let legacyUnavailable=false;
      if(!background && !preview && profile!==localProfile) {
        try {
          await initializeLinkedAchievements(localStorage,userId,profile,
            id=>api('achievements',{operation:'read',profile:id}),
            ()=>active()&&token===generation&&profile===activeProfile()&&!busy);
        } catch { legacyUnavailable=true; }
      }
      const data=await request('read',{profile});
      if(!active()||token!==generation||profile!==activeProfile()||busy)return;
      if(background && data.revision===revision)return;
      completed=new Set(data.completed);revision=data.revision;
      if(background){undo=undefined;message('Progress updated from this browser.');}
      loaded=true;setBusy(false);paint();
      if(legacyUnavailable){
        loaded=false;setBusy(false);
        for(const control of main.querySelectorAll('#achievement-results input, #achievement-results button, #achievement-bulk button')) control.disabled=true;
        message('Older account progress could not be copied. Reload this page to retry, or select Local progress.');
      }
    }catch(error){if(active()&&token===generation&&!background){header.replaceChildren();results.replaceChildren();if(bulkToggle)bulkToggle.hidden=true;message(error.message);}}
    finally{if(active()&&token===generation&&!busy)results.setAttribute('aria-busy','false');}
  }
  async function save(change,{remember=false,focus}={}){
    if(busy||!loaded||change.profile!==activeProfile())return;
    generation++;
    hideSaveToast();
    const prior=completed;
    let savedFirstCheck=false;
    completed=new Set(prior);
    for(const id of change.add)completed.add(id);
    for(const id of change.remove)completed.delete(id);
    paint(focus,false);setBusy(true);message('Saving progress…');
    try{
      const data=await request('save',{profile:change.profile,revision,add:change.add,remove:change.remove});
      if(!active())return;
      revision=data.revision;completed=new Set(data.completed);
      undo=remember?{profile:change.profile,add:change.remove,remove:change.add}:undefined;
      const count=change.add.length+change.remove.length;
      const label=count===1 ? (change.add.length ? 'Achievement completed' : 'Marked incomplete') : `${count} achievements updated`;
      message(label + '. Saved in this browser.',Boolean(undo));
      savedFirstCheck=change.add.some(id=>!prior.has(id)&&completed.has(id));
      showSaveToast(label);
    }catch(error){
      if(!active())return;
      completed=prior;
      undo=undefined;
      try{
        const data=await request('read',{profile:change.profile});
        if(!active())return;
        completed=new Set(data.completed);revision=data.revision;
      }catch{}
      message(`Progress could not be saved. ${error.message}`);
      showSaveToast('Could not save progress',true);
    }finally{
      if(active()){setBusy(false);paint(focus);if(savedFirstCheck)showLocalNoticeOnce();}
    }
  }
  function changes(items,checked){
    const ids=[...new Set(items.map(item=>typeof item==='string'?item:item.id))];
    return {profile:activeProfile(),add:checked?ids.filter(id=>!completed.has(id)):[],remove:checked?[]:ids.filter(id=>completed.has(id))};
  }
  function previewChange(change,label){
    const count=change.add.length+change.remove.length;
    if(!count){message('No achievements need to change.');return;}
    pending=change;importChoice.hidden=true;
    confirm.querySelector('[data-confirm-text]').textContent=`${label}: ${count} achievement${count===1?'':'s'} for ${change.profile===localProfile?'local progress':'the selected account'}.`;
    confirm.querySelector('[value=apply]').disabled=false;
    confirm.returnValue='';
    confirm.showModal();
  }
  filters.addEventListener('input',()=>{limit=60;if(!busy)paint();});
  confirm.addEventListener('close',()=>{
    if(confirm.returnValue==='apply'&&pending)void save(pending,{remember:true});
    pending=undefined;
  });
  pick?.addEventListener('change',()=>{
    try{sessionStorage.setItem('leyra-achievement-account',pick.value);}catch{}
    limit=60;void renderAccountIdentity();void load();
  });
  results.addEventListener('change',event=>{
    const input=event.target;
    if(busy||!loaded)return;
    if(input.dataset.completion)void save(changes([input.dataset.completion],input.checked),{focus:input.dataset.completion});
    else if(input.dataset.selection){if(input.checked)chosen.add(input.dataset.selection);else chosen.delete(input.dataset.selection);paintBulk();}
  });
  main.addEventListener('click',event=>{
    const viewLink=event.target.closest('[data-ach-view]');
    if(viewLink){
      const next=viewLink.dataset.achView;
      try{localStorage.setItem(viewKey,next);}catch{}
      // Same route: render again here. From a category page the router takes the link to the overview.
      if(home){
        event.preventDefault();
        event.stopPropagation();
        if(next!==view){
          // Render again in place and keep the Tools tabs that the app put above the page.
          const tabs=root.querySelector(':scope > .section-switch');
          disconnect();
          const again=showAchievements(root,undefined,{api,userId,active,preview});
          if(tabs)root.prepend(tabs);
          void again.then(cleanup=>{handoff.next=cleanup;});
        }
      }
      return;
    }
    const opened=event.target.closest('.achievement-menu');
    for (const menu of main.querySelectorAll('.achievement-menu[open]')) if(menu!==opened)menu.open=false;
    const button=event.target.closest('button[data-ach-action]');
    if(!button||busy||!loaded)return;
    const key=button.dataset.achAction;
    if(key==='merge-browser'){
      if(!userId||(preview&&activeProfile()!==localProfile))return;
      previewChange(changes(newBrowserAchievements(),true),activeProfile()===localProfile?'Copy guest progress':'Copy browser progress');
      return;
    }
    if(key==='undo'){if(undo)void save(undo);return;}
    if(key==='more'){limit+=60;paint();return;}
    if(key==='selection-mode'){
      selecting=!selecting;
      chosen.clear();
      paint();
      bulk.querySelector('[data-ach-action="selection-mode"]').focus({preventScroll:true});
      return;
    }
    if(key==='clear'){chosen.clear();paint();return;}
    const [scope,operation]=key.split('-');
    const card=button.closest('[data-group]');
    if(opened){
      opened.open=false;
      opened.querySelector('summary').focus();
    }
    const items=scope==='filtered'?filtered():scope==='selected'?[...chosen]:
      scope==='chain'?allChains.get(opened.dataset.chain):
      byGroup.get(card?.dataset.group??group?.id)??[];
    previewChange(changes(items,operation==='complete'),operation==='complete'?'Mark completed':'Mark incomplete');
  });
  file?.addEventListener('change',async()=>{
    const source=file.files[0], profile=activeProfile();
    file.value='';
    if(!source||busy||!loaded)return;
    try{
      if(source.size>12_000_000)throw new Error('The JSON export exceeds 12 MB.');
      const imports=achievementImportSources(JSON.parse(await source.text()));
      if(!active()||profile!==activeProfile()||busy)return;
      if(!imports.length)throw new Error('No supported Leyra or Paimon.moe achievement data was found.');
      const choice=importChoice.querySelector('select');
      choice.replaceChildren(...imports.map((entry,i)=>new Option(entry.label,i)));
      importChoice.hidden=imports.length===1;
      function preview(){
        const entry=imports[Number(choice.value)];
        const plan=previewAchievementImport(entry.ids,indexed,completed);
        pending={profile,add:plan.add,remove:[]};
        confirm.querySelector('[data-confirm-text]').textContent=`Add ${plan.add.length} achievement${plan.add.length===1?'':'s'}. ${plan.existing} already completed, ${plan.unmatched} unsupported or unmatched. Existing progress stays checked.`;
        confirm.querySelector('[value=apply]').disabled=plan.add.length===0;
      }
      choice.onchange=preview;preview();confirm.returnValue='';confirm.showModal();
    }catch(error){if(active())message(error instanceof SyntaxError?'The selected file is not valid JSON.':error.message);}
  });
  main.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const menu=event.target.closest('.achievement-menu[open]');
    if(menu){menu.open=false;menu.querySelector('summary').focus();}
  });
  const refresh=()=>{if(active()&&loaded&&!busy&&!confirm.open&&!guestDialog?.open)void load(true);};
  const onStorage=event=>{
    if(event.key===storageKey(activeProfile()))refresh();
    else if(event.key===guestKey&&active())paintStorageNote();
  };
  window.addEventListener('focus',refresh);
  window.addEventListener('storage',onStorage);
  void load();
  function disconnect(){window.removeEventListener('focus',refresh);window.removeEventListener('storage',onStorage);hideSaveToast();}
  // After a view switch the page renders itself again; the app's cleanup reaches the new render through this.
  return ()=>{disconnect();handoff.next?.();};
}

