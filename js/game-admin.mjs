import { escapeText as e } from './views.mjs?v=20261207.in-game-showcase-filter';

import { accountSkeleton } from './skeleton.mjs?v=20261207.in-game-showcase-filter';

const time=value=>value?new Date(value).toLocaleString('en-GB'):'—';
const metric = ([label,value]) => `<div><dt>${e(label)}</dt><dd>${e(value??'—')}</dd></div>`;
const count = ids => Array.isArray(ids) ? ids.length : null;
const issue = ([label,ids]) => ids?.length
  ? `<details><summary>${e(label)} (${ids.length})</summary><p class="announcement-body">${e(ids.join(', '))}</p></details>` : '';
function achievementValidation(data){
  const report=data.validation;
  const cfg=data.configuration;
  const reference=report?.reference;
  const brokenIcons=reference?.categoryIcons;
  const iconIssues=brokenIcons?.missing?.length||brokenIcons?.unverified?.length;
  const state=cfg.validation_requested ? 'Queued' : cfg.current_run ? 'Running' :
    data.history?.[0]?.status==='failed' ? 'Last run failed' :
    ({passed:iconIssues?'Needs review':'Passed',review:'Needs review',failed:'Failed'}[report?.status]??'Not yet validated');
  const metrics=[
    ['Current game version',data.gameVersion],['Validation status',state],['Validated dataset',report?.gameVersion],
    ['Total achievements',report?.total],['Expected from source',report?.expected],
    ['Total categories',report?.categories],['Expected categories',report?.expectedCategories],
    ['Available Primogems',report?.primogems],['Hidden achievements',report?.hidden],
    ['Missing entries',count(report?.missing)],['Duplicate entries',count(report?.duplicates)],
    ['Missing category icons',report ? (count(report.missingIcons)??0)+(count(brokenIcons?.missing)??0) : null],['Newly added achievements',count(report?.added)],
    ['Removed since previous dataset',count(report?.removed)],['Last successful synchronization',time(data.lastSuccessfulSync)],
    ['Last validation',time(report?.validatedAt)],
  ];
  const issues=[
    ['Missing entries',report?.missing],['Duplicate source entries',report?.duplicates],
    ['Unexpected entries',report?.unexpected],['Field differences',report?.mismatched],
    ['Unreleased achievements',report?.unreleased],['Missing category icons',report?.missingIcons],['Unavailable Enka category icons',brokenIcons?.missing],
    ['Category icons with inconclusive checks',brokenIcons?.unverified],
    ['Newly added achievements',report?.added],['Removed achievements',report?.removed],
    ['Genshin-DB only within reference coverage',reference?.upstreamOnly],['Paimon.moe only',reference?.referenceOnly],
    ['Reference reward differences',reference?.rewardDifferences],['Reference category differences',reference?.categoryDifferences],
  ];
  return `<section class="panel details admin-card"><h3>Achievement Data Validation</h3>
    <dl class="game-facts">${metrics.map(metric).join('')}</dl>
    ${reference?.status==='compared'? `<p>Paimon.moe reference · Game ${e(reference.maxVersion)} · ${e(reference.total)} IDs · ${e(reference.upstreamNewer)} achievements newer than reference coverage.</p>`:
      reference?.reason?`<p>Independent reference unavailable. ${e(reference.reason)}</p>`:''}
    ${issues.map(issue).join('')}
    <div class="actions"><button type="button" class="button primary" data-game-action="validate" ${cfg.validation_requested||!cfg.current_release?'disabled':''}>Run Validation</button></div>
  </section>`;
}
export function connectGameAdmin(root,api,active,role){
  const request=(operation,data={})=>api('admin',{section:'game',operation,...data});
  root.innerHTML=`<p id="game-admin-status" role="status"></p><div id="game-admin-content" aria-busy="true">${accountSkeleton()}</div>`;
  const content=root.querySelector('#game-admin-content'), status=root.querySelector('#game-admin-status');
  async function load(){
    try{
      const data=await request('read');
      if(!active())return;
      const cfg=data.configuration;
      const label=cfg.current_run?'Running':(cfg.requested||cfg.validation_requested)?'Queued':cfg.enabled?'Scheduled':'Paused';
      content.innerHTML=`<section class="panel details admin-card"><h3>Synchronization</h3>
        <dl class="game-facts">${[
          ['Source','Genshin-DB npm registry'],['Installed package',data.installed],['Reported game version',data.gameVersion],['Latest checked version',data.latest],
          ['Last publication',time(data.lastSuccess)],['Next due',cfg.enabled?time(cfg.next_at):'Paused'],['Status',label],
          ...Object.entries(data.counts??{}).map(([name,value])=>[name==='achievementgroups'?'Achievement categories':name==='achievements'?'Achievement stages':name[0].toUpperCase()+name.slice(1),value]),
        ].map(metric).join('')}</dl>
        <p>GitHub Actions checks queued work every 15 minutes. A scheduled check normally runs every ${e(cfg.interval_hours)} hours.</p>
        <div class="actions"><button type="button" class="button primary" data-game-action="queue" ${cfg.requested?'disabled':''}>${data.history?.[0]?.status==='failed'?'Retry synchronization':'Sync now'}</button>
        <button type="button" class="button" data-game-action="reload">Refresh status</button>
        ${role==='Owner'&&cfg.previous_release?`<button type="button" class="button danger" data-game-action="rollback" ${cfg.current_run?'disabled':''}>Restore previous data</button>`:''}</div>
        ${role==='Owner'?`<form class="account-form" id="game-configuration">
          <label><input name="enabled" type="checkbox" ${cfg.enabled?'checked':''}> Enable automatic synchronization</label>
          <label>Sync interval in hours<input name="interval" type="number" min="1" max="168" value="${e(cfg.interval_hours)}" required></label>
          <button type="submit" class="button">Save synchronization settings</button></form>`:''}
        </section>${achievementValidation(data)}<section class="panel details admin-card"><h3>Recent runs</h3>${data.history.length?`<ol class="game-run-list">${data.history.map(row=>`<li><strong>${e(row.status)}</strong> · ${e(time(row.started_at))}${row.latest_version?' · '+e(row.latest_version):''}${row.error?`<p>${e(row.error)}</p>`:''}</li>`).join('')}</ol>`:'<p>No synchronization runs yet.</p>'}</section>`;
      status.textContent='';
    }catch(error){
      if(active()){
        content.querySelector('.skeleton-shell')?.remove();
        status.textContent=error.message;
      }
    }finally{if(active())content.removeAttribute('aria-busy');}
  }
  async function mutate(operation,data,control){
    control.disabled=true;
    try{
      await request(operation,data);
      if(!active())return;
      await load();
      if(active())status.textContent=operation==='queue'?'Synchronization queued.':operation==='validate'?'Validation queued.':'Changes saved.';
    }catch(error){if(active())status.textContent=error.message;}
    finally{control.disabled=false;}
  }
  content.addEventListener('click',event=>{
    const button=event.target.closest('[data-game-action]');
    if(!button)return;
    const action=button.dataset.gameAction;
    if(action==='reload'){void load();return;}
    if(action==='rollback'&&!confirm('Restore the previous game data and pause automatic synchronization?'))return;
    void mutate(action,action==='rollback'?{confirm:true}:{},button);
  });
  content.addEventListener('submit',event=>{
    if(event.target.id!=='game-configuration')return;
    event.preventDefault();
    const form=event.target;
    void mutate('configure',{enabled:form.elements.enabled.checked,interval:Number(form.elements.interval.value)},event.submitter);
  });
  void load();
}
