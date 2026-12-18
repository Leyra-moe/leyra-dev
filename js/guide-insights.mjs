import { publicDevShowcaseEndpoint, readPublicDevShowcase } from './dev-public-showcase.mjs?v=20261218.dev-public-showcase-rebase';
import { resolveIndexedUid } from './uid-profile-route.mjs?v=20261204.leyra-dev-showcase-path';
import { uidRegion } from './regions.mjs';
import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';
import { leaderboardPublicPath } from './leaderboard-paths.mjs';

const stat = (row, key) => row.stats?.find?.(([name]) => name === key || (key === 'HP' && name === 'Max HP'))?.[1];
const numeric = value => {
  const clean = String(value ?? '').replaceAll(',', '').trim();
  return /^\d+(?:\.\d+)?%?$/.test(clean) ? parseFloat(clean) : NaN;
};

export function verdict(value, target) {
  const n = numeric(value);
  const match = String(target).replaceAll(',', '').match(/^\s*(\d+(?:\.\d+)?)%?\s*(?:[–—-]\s*(\d+(?:\.\d+)?)%?|\+)?\s*$/);
  if (!Number.isFinite(n) || !match || String(target).includes('%') !== String(value).includes('%')) return '';
  if (n < Number(match[1])) return 'Below';
  return match[2] && n > Number(match[2]) ? 'Above range' : 'On target';
}

export function sample(rows, name) {
  const seen = new Set();
  return rows.filter(row => {
    if (!row?.id || row.characterName !== name || row.private || row.archivePrivate || row.public === false ||
        (row.visibility && row.visibility !== 'public') || seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
}

// Read the same first page as the public leaderboard, without a session or any writes.
async function rankings(slug) {
  const response = await fetch(publicDevShowcaseEndpoint, {
    method:'POST', credentials:'omit', redirect:'error', signal:AbortSignal.timeout(10000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(slug ? {action:'rankings',operation:'board',slug,offset:0} : {action:'rankings',operation:'boards'}),
  });
  if (!response.ok) throw new Error('Rankings unavailable');
  const data = await response.json();
  if (!Array.isArray(data?.rows)) throw new Error('Invalid leaderboard');
  return data.rows;
}

function distribution(rows, title, read) {
  const counts = new Map();
  for (const row of rows) {
    const label = read(row);
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  if (!counts.size) return '';
  return `<section><h3>${e(title)}</h3>${[...counts].sort((a,b)=>b[1]-a[1]).slice(0,7).map(([label,count])=>
    `<div class="gi-bar"><span>${e(label)}</span><b>${Math.round(count / rows.length * 100)}%</b><meter min="0" max="${rows.length}" value="${count}" aria-label="${e(label)}"></meter></div>`).join('')}</section>`;
}

export function statistics(rows) {
  if (rows.length < 10) return '<p>At least 10 public ranked builds are needed for a breakdown.</p>';
  const metrics = ['CRIT Rate','CRIT DMG','CV'].map(key=>{
    const values = rows.map(row=>numeric(key === 'CV' ? row.cv : stat(row,key))).filter(Number.isFinite);
    return values.length >= 10 ? `<div><dt>Avg. ${key}</dt><dd>${(values.reduce((sum,n)=>sum+n,0)/values.length).toFixed(1)}${key==='CV'?'':'%'}</dd></div>` : '';
  }).join('');
  return `<p>First ${rows.length} public builds by rank · Usage in this sample only</p>
    <dl class="gi-averages">${metrics}</dl><div class="gi-breakdown">
    ${distribution(rows,'Weapons',row=>row.weaponName)}
    ${distribution(rows,'Set combinations',row=>row.setBonuses?.join(' + '))}
    ${distribution(rows,'Constellations',row=>Number.isInteger(row.constellations) ? 'C'+row.constellations : '')}
    ${['Sands','Goblet','Circlet'].map(slot=>distribution(rows,slot,row=>mainStat(row,slot))).join('')}</div>`;
}

function mainStat(build,slot) {
  const value = build.artifacts?.[slot]?.mainStat ?? build.mainStats?.[slot];
  if (typeof value !== 'string') return '';
  const label = value.replace(/\s+[\d,.]+%?$/, '').trim();
  return /^(ATK|HP|DEF)$/.test(label) && value.endsWith('%') ? label+'%' : label;
}

export function comparison(build, style, weapons) {
  const values = (style.statTargets?.rows ?? []).map(row=>[row.stat,stat(build,row.stat),row.value,row.note]);
  if (!values.some(([key])=>key==='Energy Recharge')) {
    const er = style.er?.find(row=>/every rotation/i.test(row.label)) ?? style.er?.[0];
    if (er && /^\d.*%/.test(er.value)) values.push(['Energy Recharge',stat(build,'Energy Recharge'),er.value,er.label]);
  }
  const lines = values.map(([label,actual,target,note])=>{
    const status = verdict(actual,target);
    return [label,actual,target,status,note];
  });
  const priorities = lines.filter(row=>row[3]==='Below').map(([label,actual,target])=>{
    const gap = parseFloat(String(target).replaceAll(',','')) - numeric(actual);
    return `<li>${e(label)} · +${Number(gap.toFixed(2))}${String(target).includes('%')?' percentage points':''} to reach the lower target</li>`;
  });
  const weapon = weapons.find(item=>item.name === build.weapon?.name);
  if (weapons.length) lines.push(['Weapon',build.weapon?.name,weapon?.rank || weapon?.name || weapons[0].name,weapon?'Listed':'',weapon?.note]);
  for (const slot of ['Sands','Goblet','Circlet']) {
    const goal = style.artifacts?.main?.[slot.toLowerCase()];
    if (goal) lines.push([slot,mainStat(build,slot),goal]);
  }
  const sets = style.artifacts?.sets ?? [];
  if (sets.length) lines.push(['Set',build.setBonuses?.join(' + '),sets[0].name]);
  return `<h3>${e(build.name)} · ${e(style.name)}</h3>
    ${priorities.length ? `<section class="gi-priorities"><h4>Upgrade priorities</h4><ul>${priorities.join('')}</ul></section>` : ''}
    <table class="gi-table"><thead><tr><th>Stat</th><th>Yours</th><th>Guide</th></tr></thead><tbody>
    ${lines.map(([label,actual,target,status,note])=>`<tr><th>${e(label)}</th><td>${e(String(actual === 0 ? 0 : actual || '—'))}
      ${status ? `<small data-status="${status}">${e(status)}</small>` : ''}</td><td>${e(target)}${note ? `<small>${e(note)}</small>` : ''}</td></tr>`).join('')}
    </tbody></table><p>${e(style.statTargets?.note || 'Values are shown as recorded in your Showcase. Team buffs may change them.')}</p>`;
}

export const compareForm = `<form class="gi-compare"><label>Public Showcase UID
  <input type="text" inputmode="numeric" pattern="[0-9]{9,10}" required maxlength="10" autocomplete="off" placeholder="Enter UID"></label>
  <button class="button" type="submit">Compare my build</button></form>
  <p>Uses an existing public Leyra profile. No import or refresh.</p><div data-comparison aria-live="polite"></div>`;

export function connectInsights(root, guide, style, state) {
  const form = root.querySelector('.gi-compare');
  const output = root.querySelector('[data-comparison]');
  if (form) {
    const input = form.querySelector('input');
    const paint = () => {
      output.innerHTML = comparison(state.build,style,guide.weapons);
      const link = document.createElement('a');
      link.href = new URL('../showcase/'+state.uid,import.meta.url).pathname;
      link.textContent = 'Open Showcase →';
      output.append(link);
    };
    if (state.build) {input.value = state.uid; paint();}
    input.addEventListener('input',()=>{delete state.build;delete state.uid;output.replaceChildren();});
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const uid = input.value.trim();
      if (!uidRegion(uid)) {output.textContent='Check your UID and region.';return;}
      form.querySelector('button').disabled = input.disabled = true;
      output.textContent='Finding public build…';
      try {
        const profile = await resolveIndexedUid(readPublicDevShowcase,uid);
        if (!profile) {output.textContent='No indexed public profile found for this UID.';return;}
        const matches = profile.showcase.filter(row=>row.name === guide.character);
        const row = matches.find(item=>item.current) ?? matches[0];
        if (!row) {output.textContent='No public '+guide.character+' build on this profile.';return;}
        const build = await readPublicDevShowcase('build',{id:row.id});
        if (!form.isConnected) return;
        if (!build || build.name !== guide.character || build.playerId !== profile.id) {
          output.textContent='This build is no longer available.';return;
        }
        state.build=build;state.uid=uid;paint();
      } catch {output.textContent='Could not read the public Showcase. Try again later.';}
      finally {form.querySelector('button').disabled = input.disabled = false;}
    });
  }
  const box = root.querySelector('[data-usage]');
  return async function loadStats() {
    if (!box || box.dataset.loaded) return;
    box.dataset.loaded='true';
    box.textContent='Loading public rankings…';
    try {
      const boards = (await rankings()).filter(row=>row.character === guide.character && row.slug);
      if (!boards.length) {box.textContent='No public leaderboard yet for this character.';return;}
      const path=leaderboardPublicPath('build-score?character='+encodeURIComponent(guide.character));
      box.innerHTML=`<div class="gi-tools"><label>Leaderboard <select>${boards.map(row=>`<option value="${e(row.slug)}">${e(row.mode || row.character)}</option>`).join('')}</select></label>
        <a href="https://leyra.org/${e(path)}" target="_blank" rel="noopener">View leaderboard ↗</a></div><div aria-live="polite"></div>`;
      const select=box.querySelector('select'), result=box.lastElementChild;
      const update=async()=>{
        select.disabled=true;
        result.textContent='Loading builds…';
        try {result.innerHTML=statistics(sample(await rankings(select.value),guide.character));}
        catch {result.textContent='Rankings unavailable. Please try again.';delete box.dataset.loaded;}
        finally {select.disabled=false;}
      };
      select.addEventListener('change',update);
      await update();
    } catch {box.textContent='Rankings unavailable. Reopen Statistics to retry.';delete box.dataset.loaded;}
  };
}
