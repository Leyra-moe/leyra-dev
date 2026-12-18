import { gameAsset, gameImage } from './game.mjs?v=20261207.build-card-release';
import { escapeText as e } from './views.mjs?v=20261218.dev-public-showcase-rebase';

const catalogueUrl = new URL('../assets/data/weapon-calculator.json?v=20261208.weapon-calculator', import.meta.url);
const format = new Intl.NumberFormat('en-GB');
const integer = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

export function weaponStagesAt(weapon, level) {
  return weapon.stages.filter((stage,index) => integer(level,index ? weapon.stages[index-1].max : 1,stage.max));
}

export function calculateWeaponPlan(catalogue, weapon, from, to, fromStage, toStage) {
  const before = weaponStagesAt(weapon,from);
  const after = weaponStagesAt(weapon,to);
  fromStage ??= before[0]?.stage;
  toStage ??= after[0]?.stage;
  if (from > to || fromStage > toStage || !before.some(row=>row.stage===fromStage) ||
    !after.some(row=>row.stage===toStage)) return null;
  let xp = 0;
  for (let level=from;level<to;level++) {
    const cost = catalogue.xp[level-1]?.[weapon.rarity-1];
    if (!integer(cost,1,Number.MAX_SAFE_INTEGER)) return null;
    xp += cost;
  }
  const materials = new Map();
  let ascensionMora = 0;
  for (const stage of weapon.stages.slice(fromStage+1,toStage+1)) {
    ascensionMora += stage.mora;
    for (const [id,count] of stage.mats) {
      if (!catalogue.materials[id]?.[0]) return null;
      materials.set(id,(materials.get(id)??0)+count);
    }
  }
  return { xp, oreEquivalent:Math.ceil(xp/10000), ascensionMora,
    materials:[...materials].sort(([a],[b])=>a-b) };
}

function art(icon) {
  const remote = gameAsset(icon);
  const local = remote && gameImage(remote);
  return '<span class="planner-art" aria-hidden="true">✦' +
    (local ? `<img src="${e(local)}" width="44" height="44" loading="lazy" decoding="async" alt=""${local!==remote ? ` data-fallback-src="${e(remote)}"` : ''}>` : '') + '</span>';
}

function unit(label, value, icon, kind='ascension') {
  return `<li data-material-kind="${kind}">${art(icon)}<div><strong>${format.format(value)}</strong><small>${e(label)}</small></div></li>`;
}

export function weaponCalculatorMarkup() {
  return `<section class="weapon-calculator" aria-labelledby="weapon-calculator-title">
    <header class="page-heading game-heading planner-page-heading">
      <h2 id="weapon-calculator-title">Weapon Calculator</h2>
      <p>Plan weapon levels and ascension materials separately from your characters.</p>
    </header>
    <div class="planner-layout">
      <form class="panel planner-inputs account-form" aria-label="Weapon progression">
        <label>Search weapons<input name="search" type="search" placeholder="Name or weapon type…" autocomplete="off" disabled></label>
        <label>Weapon<select name="weapon" required disabled><option value="">Choose a weapon</option></select></label>
        <p data-weapon-catalogue role="status">Loading weapon data…</p>
        <button class="button" data-weapon-retry type="button" hidden>Try again</button>
        <div data-weapon-portrait></div>
        <div class="planner-progression">
          <div><label>Current level<input name="from" type="number" min="1" max="90" value="1" step="1" inputmode="numeric" disabled></label>
            <label data-weapon-stage hidden>Current ascension<select name="fromStage" disabled></select></label></div>
          <span class="planner-arrow" aria-hidden="true">→</span>
          <div><label>Target level<input name="to" type="number" min="1" max="90" value="90" step="1" inputmode="numeric" disabled></label>
            <label data-weapon-stage hidden>Target ascension<select name="toStage" disabled></select></label></div>
        </div>
      </form>
      <section class="panel planner-result" aria-label="Weapon materials needed">
        <div class="planner-result-heading"><h3>Weapon materials needed</h3></div>
        <div data-weapon-results aria-live="polite"><p class="planner-empty">Choose a weapon to see what you need.</p></div>
      </section>
    </div>
  </section>`;
}

let catalogueRequest;
function loadWeaponCatalogue() {
  return catalogueRequest ??= fetch(catalogueUrl,{signal:AbortSignal.timeout(10000)}).then(async response=>{
    if (!response.ok) throw new Error('Weapon data unavailable.');
    const catalogue=await response.json();
    if (catalogue?.version!==1 || catalogue.xp?.length!==89 || !catalogue.weapons?.length) throw new Error('Weapon data unavailable.');
    return catalogue;
  }).catch(error=>{catalogueRequest=undefined;throw error;});
}

export async function connectWeaponCalculator(root, active = () => true) {
  const after = root.querySelector('.planner-layout');
  if (!after || root.querySelector('.weapon-calculator')) return;
  after.insertAdjacentHTML('afterend',weaponCalculatorMarkup());
  const widget = root.querySelector('.weapon-calculator');
  if (!widget) return;
  const form = widget.querySelector('form');
  const { search, weapon: select, from, to, fromStage, toStage } = form.elements;
  const status = widget.querySelector('[data-weapon-catalogue]');
  const retry = widget.querySelector('[data-weapon-retry]');
  const portrait = widget.querySelector('[data-weapon-portrait]');
  const results = widget.querySelector('[data-weapon-results]');
  let catalogue;
  let selected;
  form.onsubmit = event=>event.preventDefault();
  widget.addEventListener('error', event=>{
    const image=event.target;
    if (image?.tagName!=='IMG') return;
    const fallback=image.dataset.fallbackSrc;
    if (fallback) {
      delete image.dataset.fallbackSrc;
      image.src=fallback;
    } else image.remove();
  },true);
  function filterOptions() {
    if (!catalogue) return;
    const value = select.value;
    const query=search.value.trim().toLocaleLowerCase('en');
    const matches=catalogue.weapons.filter(w=>w.id===Number(value)||`${w.name} ${w.type}`.toLocaleLowerCase('en').includes(query));
    select.innerHTML=`<option value="">${matches.length?'Choose a weapon':'No weapons found'}</option>`+matches.map(w=>
      `<option value="${w.id}">${e(w.name)} · ${w.rarity}★ ${e(w.type)}</option>`).join('');
    select.value=value;
  }
  function selectStages(input, menu) {
    const level=input.valueAsNumber;
    const current=menu.value;
    const available=selected ? weaponStagesAt(selected,level):[];
    // The extra choice matters only exactly at an ascension cap.
    menu.closest('[data-weapon-stage]').hidden=available.length<2;
    menu.disabled=available.length<2;
    menu.innerHTML=available.map(({stage,max})=>`<option value="${stage}">Lv. ${level}/${max}</option>`).join('');
    if (available.some(x=>String(x.stage)===current)) menu.value=current;
  }
  function update() {
    selectStages(from,fromStage);
    selectStages(to,toStage);
    if (!selected) {
      results.innerHTML='<p class="planner-empty">Choose a weapon to see what you need.</p>';
      return;
    }
    const plan=calculateWeaponPlan(catalogue,selected,from.valueAsNumber,to.valueAsNumber,
      Number(fromStage.value),Number(toStage.value));
    if (!plan) {
      results.innerHTML='<p class="planner-empty">Enter valid levels and choose a target that is at or above your current ascension.</p>';
      return;
    }
    results.innerHTML=`<ul class="planner-materials planner-materials--priority">
      ${unit('Weapon EXP',plan.xp,'UI_ItemIcon_104013','exp')}
      ${unit('Ascension Mora',plan.ascensionMora,'UI_ItemIcon_202','mora')}</ul>
      ${plan.xp ? `<p class="planner-note">About ${format.format(plan.oreEquivalent)} Mystic Enhancement Ore in total EXP. Actual leveling Mora depends on the materials used; it isn’t included above.</p>` : ''}
      ${plan.materials.length ? `<ul class="planner-materials">${plan.materials.map(([id,count])=>unit(catalogue.materials[id][0],count,catalogue.materials[id][1])).join('')}</ul>`
        : '<p class="planner-note">No ascension materials needed for this range.</p>'}`;
  }
  select.onchange=()=>{
    selected=catalogue?.weapons.find(w=>String(w.id)===select.value);
    from.disabled=to.disabled=!selected;
    if (selected) {
      const max=selected.stages.at(-1).max;
      from.max=to.max=String(max);
      if (from.valueAsNumber>max) from.value='1';
      to.value=String(max);
      fromStage.innerHTML=toStage.innerHTML='';
    }
    portrait.innerHTML=selected ? art(selected.icon) : '';
    update();
  };
  search.oninput=filterOptions;
  for (const field of [from,to,fromStage,toStage]) field.oninput=update;
  async function start() {
    retry.hidden=true;
    status.textContent='Loading weapon data…';
    try {
      catalogue=await loadWeaponCatalogue();
      if (!active() || !widget.isConnected) return;
      search.disabled=select.disabled=false;
      status.textContent=`${format.format(catalogue.weapons.length)} weapons with complete upgrade data.`;
      filterOptions();
    } catch {
      if (!active() || !widget.isConnected) return;
      status.textContent='Weapon data couldn’t load. Try again in a moment.';
      retry.hidden=false;
    }
  }
  retry.onclick=start;
  await start();
}
