import { icon } from './icons.mjs?v=20261205.achievement-checklist';

// One banner for the Database hub and its catalogues: copy on a calm surface,
// a Teyvat landscape on the right that fades into it (same look as Home and UID pages).
const banners = {
  database: {
    title:'Database', subtitle:'Look up the characters, weapons and artifact sets behind your builds.',
    kicker:'Teyvat Reference', glyph:'spark', scene:'snezhnaya', tint:'#b9a2ff',
    medals:['database-rotation/homa', 'database-category/traveler', 'database-rotation/whimsy'],
  },
  characters: {
    title:'Characters', subtitle:'Explore elements, talents and constellations.',
    kicker:'Database · The Roster', glyph:'nav-portrait', scene:'fontaine', tint:'#cdb6ff',
    medals:['database-rotation/furina-icon', 'database-rotation/raiden-icon', 'database-rotation/nahida-icon'],
  },
  weapons: {
    title:'Weapons', subtitle:'Compare weapon stats and refinements.',
    kicker:'Database · The Arsenal', glyph:'sword', scene:'liyue', tint:'#ffd88f',
    medals:['database-rotation/homa', 'database-rotation/mistsplitter', 'database-rotation/moonshard'],
  },
  progress: {
    title:'Progress', subtitle:'Your achievements, pity, upgrade plans and collection at a glance.',
    kicker:'Adventurer’s Toolkit', glyph:'nav-progress', scene:'sumeru', tint:'#f1bdd4',
    medals:['achievement-icons/UI_AchievementIcon_O001', 'home/progress/collection-chest', 'home/progress/heros-wit'],
  },
  artifacts: {
    title:'Artifacts', subtitle:'Explore artifact sets and their bonuses.',
    kicker:'Database · The Sets', glyph:'builds', scene:'inazuma', tint:'#a8f0dd',
    medals:['database-rotation/golden-troupe', 'database-rotation/emblem', 'database-rotation/whimsy'],
  },
};

function installCategoryStyles() {
  if (typeof document === 'undefined' || document.getElementById('database-category-styles')) return;
  const style = document.createElement('style');
  style.id = 'database-category-styles';
  style.textContent = `
.database-category-hero {
  --banner-tint:#cdb6ff;
  isolation:isolate; position:relative; overflow:hidden; display:flex; align-items:center;
  min-height:clamp(180px, 16vw, 240px); margin:0 0 1rem; padding:clamp(20px, 3.4vw, 44px);
  border:1px solid #c6a9ff2e; border-radius:22px; color:#f8f6ff; box-shadow:0 26px 60px -34px #000;
  background:radial-gradient(90% 140% at 0% 100%, #2a1d46 0%, transparent 60%), linear-gradient(90deg, #150f22, #18112a);
}
.database-category-scene {
  position:absolute; z-index:-2; inset:0 0 0 40%; width:60%; height:100%; object-fit:cover; object-position:center 55%;
  -webkit-mask-image:linear-gradient(90deg, transparent 0%, #0006 14%, #000c 30%, #000 48%);
          mask-image:linear-gradient(90deg, transparent 0%, #0006 14%, #000c 30%, #000 48%);
}
.database-category-hero::after { content:""; position:absolute; z-index:-1; inset:0; pointer-events:none;
  background:linear-gradient(180deg, transparent 55%, #100b1a8c 100%); }
.database-category-copy { position:relative; min-width:0; max-width:620px; }
.database-category-kicker { display:flex; align-items:center; gap:.45rem; color:var(--banner-tint);
  font-size:.72rem; font-weight:750; text-transform:uppercase; letter-spacing:.135em; }
.database-category-kicker svg { flex:none; }
.database-category-copy h1 { margin:6px 0 8px; color:inherit; font-size:clamp(2rem, 3.6vw, 3.4rem); line-height:1.04; letter-spacing:-.04em; text-shadow:0 2px 14px #0008; }
.database-category-copy p { margin:0; color:#dfdbea; font-size:1rem; line-height:1.45; max-width:52ch; }
.database-category-medals { position:absolute; right:clamp(16px, 3vw, 40px); bottom:clamp(14px, 2vw, 24px); display:flex; }
.database-category-medals img { width:clamp(44px, 4vw, 58px); height:clamp(44px, 4vw, 58px); margin-left:-10px; padding:4px; object-fit:contain;
  border-radius:50%; background:#160f24d9; border:1px solid color-mix(in srgb, var(--banner-tint) 45%, transparent);
  box-shadow:0 8px 22px -8px #000; backdrop-filter:blur(6px); }
.database-category-medals img:nth-child(2) { width:clamp(54px, 5vw, 72px); height:clamp(54px, 5vw, 72px); z-index:1; align-self:center; }
.database-category-hero--weapons { --banner-tint:#ffd88f; }
.database-category-hero--artifacts { --banner-tint:#a8f0dd; }
.database-category-hero--progress { --banner-tint:#f1bdd4; }
@media (max-width:768px) {
  .database-category-hero { display:block; min-height:0; padding:clamp(108px, 30vw, 170px) 18px 18px; border-radius:18px; background:#150f22; }
  .database-category-scene { inset:0 0 auto; width:100%; height:clamp(140px, 40vw, 220px);
    -webkit-mask-image:linear-gradient(180deg, #000 0%, #000 40%, #0008 70%, transparent 100%);
            mask-image:linear-gradient(180deg, #000 0%, #000 40%, #0008 70%, transparent 100%); }
  .database-category-hero::after { background:none; }
  .database-category-medals { top:12px; bottom:auto; right:12px; }
  .database-category-medals img, .database-category-medals img:nth-child(2) { width:40px; height:40px; }
  .database-category-copy h1 { font-size:2rem; }
}
#content:has(> .database-category-hero) > a.back { display:none }
@media (min-width:1051px) {
  #content.shell:has(.database-category-hero) { width:min(var(--leyra-wide-page-max,1800px),calc(100% - 40px)); }
}
@media (max-width:1050px) {
  #content.shell:has(.database-category-hero) { width:calc(100% - 28px); }
}
`;
  document.head.append(style);
}

export function databaseCategoryHero(key, { heading = 'h1' } = {}) {
  installCategoryStyles();
  const { title, subtitle, kicker, glyph, scene, medals } = banners[key];
  return `<header class="database-category-hero database-category-hero--${key}">
    <img class="database-category-scene" src="assets/home/official-${scene}-800.webp"
      srcset="assets/home/official-${scene}-800.webp 800w, assets/home/official-${scene}.webp 1600w" sizes="(max-width:768px) 100vw, 60vw"
      width="800" height="450" alt="" draggable="false" decoding="async" fetchpriority="high">
    <div class="database-category-copy">
      <span class="database-category-kicker">${icon(glyph,16)} ${kicker}</span>
      <${heading}>${title}</${heading}>
      <p>${subtitle}</p>
    </div>
    <div class="database-category-medals" aria-hidden="true">${medals.map(src => `<img src="assets/${src}.webp" width="58" height="58" alt="" draggable="false" decoding="async">`).join('')}</div>
  </header>`;
}
