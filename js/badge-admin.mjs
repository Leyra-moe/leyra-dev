import { badgeAssignmentData, badgeCreateData, badgeIcons, badgeTones, publicProfileBadges, readBadge } from './profile-badges.mjs?v=20261208.custom-badges';

const options = values => values.map(value=>`<option value="${value}">${value[0].toUpperCase()+value.slice(1)}</option>`).join('');

export function customBadgeSettings() {
  return `<article class="panel details admin-card">
    <h2>Profile badges</h2>
    <p>Custom badges decorate Leyra profiles. They never grant staff or Beta access.</p>
    <div data-badge-catalogue></div>
    <p role="status" data-badge-status>Loading badges…</p>
    <form class="account-form" data-badge-create>
      <fieldset disabled><legend>Create a badge</legend>
        <label>Badge name<input name="label" maxlength="30" minlength="2" required></label>
        <label>Color<select name="tone">${options(badgeTones)}</select></label>
        <label>Icon<select name="icon">${options(badgeIcons)}</select></label>
        <label>How to earn it<select name="rule"><option value="manual">Manual assignment</option><option value="age">Account anniversary</option></select></label>
        <label data-badge-years hidden>Years since registration<input type="number" name="years" min="1" max="10" step="1" value="1" disabled required></label>
        <div class="actions"><button class="button primary" type="submit">Create badge</button></div>
      </fieldset>
    </form>
    <form class="account-form" data-badge-assign>
      <fieldset disabled><legend>Assign or remove a manual badge</legend>
        <label>Manual badge<select name="badge" required></select></label>
        <label>Exact Leyra username<input name="account" required maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
        <div class="actions"><button class="button primary" type="submit" name="operation" value="assign">Assign badge</button>
        <button class="button" type="submit" name="operation" value="revoke">Remove badge</button></div>
      </fieldset>
    </form>
  </article>`;
}

export function connectCustomBadgeSettings(container, api, active) {
  const create=container.querySelector('[data-badge-create]');
  if (!create) return;
  const assign=container.querySelector('[data-badge-assign]');
  const catalogue=container.querySelector('[data-badge-catalogue]');
  const status=container.querySelector('[data-badge-status]');
  const years=create.querySelector('[data-badge-years]');
  const createFields=create.querySelector('fieldset');
  const assignFields=assign.querySelector('fieldset');
  const alive=()=>active()&&create.isConnected;
  let ready=false, busy=false, manual=[];
  const reflect=()=>{
    const age=create.elements.rule.value==='age';
    years.hidden=!age;
    create.elements.years.disabled=!age;
    createFields.disabled=!ready||busy;
    assignFields.disabled=!ready||busy||!manual.length;
  };
  async function load() {
    const result=await api('admin',{section:'badges',operation:'read'});
    if(!alive())return;
    const rows=(Array.isArray(result?.badges)?result.badges:[]).filter(row=>readBadge(row));
    manual=rows.filter(row=>row.minYears===null || row.minYears===undefined);
    catalogue.innerHTML=rows.length ? '<ul>'+rows.map(row=>`<li>${publicProfileBadges([row])} · ${Number.isInteger(row.minYears)&&row.minYears >= 1&&row.minYears <=10 ? 'After '+row.minYears+' '+(row.minYears===1?'year':'years') : 'Manual'}</li>`).join('')+'</ul>' : '<p>No badges yet.</p>';
    const select=assign.elements.badge;
    const current=select.value;
    select.replaceChildren(...manual.map(row=>{
      const option=assign.ownerDocument.createElement('option');
      option.value=typeof row.id==='string' ? row.id : '';
      option.textContent=row.label;
      return option;
    }));
    if(manual.some(row=>row.id===current))select.value=current;
    ready=true;
    reflect();
  }
  create.elements.rule.addEventListener('change',reflect);
  async function submit(event, operation, payload) {
    event.preventDefault();
    if(!alive()||!ready||busy)return;
    busy=true;
    reflect();
    status.textContent='Saving badge…';
    let saved=false;
    try {
      const data=payload();
      const result=await api('admin',{...data,section:'badges',operation});
      if(!alive())return;
      saved=result?.ok===true;
      if(!saved)throw new Error('The badge was not saved.');
      const message=operation==='create' ? 'Badge created.' : result?.changed===false
        ? 'No change was needed.' : operation==='assign' ? 'Badge assigned.' : 'Badge removed.';
      if(operation==='create') {
        create.reset();
        await load();
      }
      if(alive())status.textContent=message;
    } catch(error) {
      if(alive())status.textContent=saved?'Badge created. Reload this page to see it.':error.message;
    } finally {
      busy=false;
      if(alive())reflect();
    }
  }
  create.addEventListener('submit',event=>void submit(event,'create',()=>{
    const {label,tone,icon,rule,years}=create.elements;
    return badgeCreateData({label:label.value,tone:tone.value,icon:icon.value,minYears:rule.value==='age'?years.valueAsNumber:null});
  }));
  assign.addEventListener('submit',event=>{
    const operation=event.submitter?.value;
    if(!['assign','revoke'].includes(operation)){event.preventDefault();return;}
    void submit(event,operation,()=>badgeAssignmentData({id:assign.elements.badge.value,account:assign.elements.account.value}));
  });
  void load().then(()=>{if(alive())status.textContent='';}).catch(()=>{if(alive())status.textContent='Could not load badges. Reload this page to try again.';});
}
