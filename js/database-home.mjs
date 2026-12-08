import { motionPreference } from './motion-preference.mjs?v=20261205.reduce-motion';
import { icon } from './icons.mjs?v=20261205.achievement-checklist';

import { databaseCategoryHero } from './database-category-hero.mjs?v=20261208.events-banner';
import { sectionSwitch } from './section-switch.mjs?v=20261205.settings-switch';

const entries = [
  { key:'characters', title:'Characters', glyph:'nav-portrait', label:'The roster', description:'Explore character talents, constellations and ascension materials.', tags:['Elements','Talents','Ascension'], image:'assets/database-rotation/furina-icon.webp' },
  { key:'weapons', title:'Weapons', glyph:'sword', label:'The arsenal', description:'Compare weapon stats, passives and refinement effects.', tags:['Weapon types','Rarity','Refinement'], image:'assets/database-rotation/moonshard.webp' },
  { key:'artifacts', title:'Artifacts', glyph:'builds', label:'The sets', description:'Find artifact pieces and see what each set bonus does.', tags:['Set bonuses','Pieces','Rarity'], image:'assets/database-rotation/whimsy.webp' },
];

// The characters and weapons are 5★. The set images represent their 5★ drops.
const alternates = {
  characters: [
    'assets/database-rotation/raiden-icon.webp',
    'assets/database-rotation/nahida-icon.webp',
    'assets/database-rotation/ayaka-icon.webp',
    'assets/database-rotation/kazuha-icon.webp',
    'assets/database-rotation/mavuika-icon.webp',
    'assets/database-rotation/skirk-icon.webp',
    'assets/database-rotation/columbina-icon.webp',
  ],
  weapons: [
    'assets/database-rotation/homa.webp',
    'assets/database-rotation/mistsplitter.webp',
    'assets/database-category/aquila-favonia.webp',
    'assets/database-rotation/aqua.webp',
    'assets/database-rotation/engulfing.webp',
  ],
  artifacts: [
    'assets/database-rotation/gladiator.webp',
    'assets/database-rotation/emblem.webp',
    'assets/database-rotation/clam.webp',
    'assets/database-rotation/golden-troupe.webp',
    'assets/database-rotation/marechaussee.webp',
  ],
};
const rotationInterval = 6200;

const arrow='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>';
const orbit='<svg class="database-atlas-orbit" width="320" height="240" viewBox="0 0 320 240" fill="none" aria-hidden="true"><g stroke="currentColor"><circle cx="160" cy="120" r="79"/><circle cx="160" cy="120" r="100" stroke-dasharray="2 7"/><path d="M35 120h250M160 4v232" opacity=".35"/><path d="m160 30 88 90-88 90-88-90 88-90Z" opacity=".42"/></g><g fill="currentColor"><circle cx="96" cy="73" r="3"/><circle cx="240" cy="102" r="2"/><circle cx="179" cy="219" r="2"/><path d="m257 52 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/><path d="m67 174 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></g></svg>';


export function databaseSwitch(current, detail = false, loading = false) {
  const tabs = [{key:'database',title:'Database'}, ...entries].map(({key,title}) => ({key,title,to:'#'+key}));
  return sectionSwitch('Database',tabs,current,detail,loading);
}

export function databaseHome(loading = false) {
  return `<div class="database-atlas${loading ? ' database-atlas-loading' : ''}"${loading ? ' aria-hidden="true" inert' : ''}>
    ${databaseCategoryHero('database')}
    <div class="database-atlas-grid">${entries.map((entry,i)=>{
      const {key,title,glyph,label,description,tags,image}=entry;
      return `<${loading ? 'div' : 'a'} class="database-atlas-card database-atlas-${key}"${loading ? '' : ` href="#${key}"`}>
        <div class="database-atlas-scene" data-atlas-scene="${key}" aria-hidden="true">
          ${orbit}<span class="database-atlas-scene-icon">${icon(glyph,94)}</span>
          ${loading ? '' : `<img src="${image}" data-fallback data-portrait-fallback="" alt="" referrerpolicy="no-referrer" decoding="async" draggable="false">`}
          <span class="database-atlas-index">0${i+1}</span>
        </div>
        <div class="database-atlas-copy">
          <div class="database-atlas-kicker">${icon(glyph,17)} ${label}</div>
          <h2>${title}</h2>
          <p>${description}</p>
          <ul class="database-atlas-tags" aria-label="Topics">${tags.map(tag=>`<li>${tag}</li>`).join('')}</ul>
        </div>
        <div class="database-atlas-foot">Browse ${title.toLowerCase()} ${arrow}</div>
      </${loading ? 'div' : 'a'}>`;
    }).join('')}</div>
    <div class="database-atlas-motion" ${loading ? 'data-atlas-control-placeholder' : ''}><button class="button" type="button" ${loading ? 'disabled' : 'data-atlas-motion hidden'}>Pause artwork</button></div>
  </div>`;
}

export function connectDatabaseArt(root, active) {
  const button = root.querySelector('[data-atlas-motion]');
  if (!button) return () => {};
  const reduce = motionPreference;
  const cards = entries.map(({ key, image }) => ({
    scene:root.querySelector('[data-atlas-scene="' + key + '"]'), sources:[image, ...alternates[key]],
    index:0, pending:false,
  })).filter(({ scene }) => scene);
  let timer, paused = false, disposed = false;
  const running = () => !disposed && active() && !paused && !reduce.matches && !document.hidden;

  async function rotate(card) {
    if (!running() || card.pending || !card.scene.isConnected) return;
    card.pending = true;
    const next = new Image();
    next.alt = '';
    next.referrerPolicy = 'no-referrer';
    next.draggable = false;
    next.decoding = 'async';
    const index = (card.index + 1) % card.sources.length;
    next.src = card.sources[index];
    try {
      await next.decode();
      if (!running() || !card.scene.isConnected) return;
      const previous = card.scene.querySelector('img');
      card.index = index;
      card.scene.append(next);
      if (!reduce.matches && typeof next.animate === 'function') {
        const transition = { duration:560, easing:'cubic-bezier(.22,.7,.25,1)', fill:'both' };
        const reveal = next.animate([
          { opacity:0, transform:'translateX(10px) scale(1.025)' },
          { opacity:1, transform:'translateX(0) scale(1)' },
        ],transition);
        const leave = previous?.animate([
          { opacity:1, transform:'translateX(0) scale(1)' },
          { opacity:0, transform:'translateX(-7px) scale(.99)' },
        ],transition);
        await Promise.allSettled([reveal.finished, leave?.finished]);
        previous?.remove();
        reveal.cancel(); // Keep the new image's original CSS positioning.
        return;
      }
      previous?.remove();
    } catch {
      // A missing image must never replace good artwork; try the next one next time.
      card.index = index;
    } finally { card.pending = false; }
  }

  function schedule() {
    clearInterval(timer);
    timer = undefined;
    button.hidden = reduce.matches;
    button.textContent = paused ? 'Play artwork' : 'Pause artwork';
    if (running()) timer = setInterval(() => cards.forEach(card => void rotate(card)), rotationInterval);
  }
  const toggle = () => {
    if (reduce.matches) return;
    paused = !paused;
    schedule();
    if (running()) cards.forEach(card => void rotate(card));
  };
  const motionChanged = () => schedule();
  button.addEventListener('click', toggle);
  reduce.addEventListener('change',motionChanged);
  document.addEventListener('visibilitychange',schedule);
  schedule();
  return () => {
    disposed = true;
    clearInterval(timer);
    button.removeEventListener('click',toggle);
    reduce.removeEventListener('change',motionChanged);
    document.removeEventListener('visibilitychange',schedule);
  };
}
