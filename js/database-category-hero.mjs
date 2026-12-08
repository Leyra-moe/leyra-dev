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
    medals:['achievement-icons/UI_AchievementIcon_O001', 'event-art/hero-fate', 'home/progress/heros-wit'],
  },
  events: {
    title:'Events &amp; Banners', subtitle:'See what’s running, what’s next, and how long you have left.',
    kicker:'Teyvat Calendar', glyph:'spark', scene:'', tint:'#b8d2ff',
    medals:['event-art/hero-primogem', 'event-art/hero-fate', 'event-art/hero-crown'],
  },
  wish: {
    title:'Wish Counter', subtitle:'Your Genshin wish history stays in this browser.',
    kicker:'Progress · Wishes', glyph:'nav-progress', scene:'', tint:'#cdb6ff',
    medals:['event-art/hero-primogem', 'event-art/hero-fate', 'event-art/hero-crown'],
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
.database-category-hero--events { --banner-tint:#b8d2ff; }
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
/* Calm version: no landscape. Gradient, constellation lines, stars, bigger medals. */
.database-category-hero {
  background:
    radial-gradient(60% 120% at 85% 40%, color-mix(in srgb, var(--banner-tint) 22%, transparent), transparent 65%),
    radial-gradient(90% 140% at 0% 100%, #2a1d46 0%, transparent 60%),
    linear-gradient(100deg, #150f22, #1b132d 60%, #1d1530);
}
.database-category-hero::before {
  content:""; position:absolute; z-index:-1; inset:0; pointer-events:none; opacity:.55;
  background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20400%22%20fill%3D%22none%22%20stroke%3D%22%23e9d9ff%22%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22200%22%20r%3D%22190%22%20stroke-opacity%3D%22.18%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22200%22%20r%3D%22150%22%20stroke-opacity%3D%22.22%22%20stroke-dasharray%3D%222%208%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22200%22%20r%3D%22112%22%20stroke-opacity%3D%22.16%22/%3E%3Cpath%20d%3D%22M200%204v392M4%20200h392%22%20stroke-opacity%3D%22.08%22/%3E%3Cpath%20d%3D%22m200%2040%2018%20142%20142%2018-142%2018-18%20142-18-142-142-18%20142-18z%22%20stroke-opacity%3D%22.14%22/%3E%3C/svg%3E") right -70px center / auto 175% no-repeat,
    url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20240%20160%22%3E%3Cg%20fill%3D%22%23f3e6c4%22%3E%3Cpath%20d%3D%22M40%2030c1%206%203%208%209%209-6%201-8%203-9%209-1-6-3-8-9-9%206-1%208-3%209-9z%22%20opacity%3D%22.55%22/%3E%3Cpath%20d%3D%22M180%20110c.7%204%202%205.3%206%206-4%20.7-5.3%202-6%206-.7-4-2-5.3-6-6%204-.7%205.3-2%206-6z%22%20opacity%3D%22.45%22/%3E%3C/g%3E%3Cg%20fill%3D%22%23d9c8ff%22%3E%3Cpath%20d%3D%22M120%2070c.6%203.5%201.8%204.6%205.2%205.2-3.4.6-4.6%201.8-5.2%205.2-.6-3.4-1.8-4.6-5.2-5.2%203.4-.6%204.6-1.8%205.2-5.2z%22%20opacity%3D%22.5%22/%3E%3C/g%3E%3C/svg%3E") 0 0 / 240px 160px,
    radial-gradient(circle, #fff 0 1px, transparent 1.6px) 30px 20px / 120px 90px,
    radial-gradient(circle, #e6d8ff 0 1px, transparent 1.6px) 80px 60px / 170px 110px;
  -webkit-mask-image:linear-gradient(90deg, transparent 20%, #000 70%); mask-image:linear-gradient(90deg, transparent 20%, #000 70%);
}
.database-category-hero::after { background:none; }
.database-category-medals { top:50%; bottom:auto; transform:translateY(-50%); align-items:center; }
.database-category-medals img { width:clamp(56px, 5vw, 80px); height:clamp(56px, 5vw, 80px); margin-left:-14px; padding:6px; }
.database-category-medals img:nth-child(2) { width:clamp(76px, 7vw, 112px); height:clamp(76px, 7vw, 112px);
  box-shadow:0 0 0 6px color-mix(in srgb, var(--banner-tint) 12%, transparent), 0 0 40px -6px color-mix(in srgb, var(--banner-tint) 55%, transparent); }
@media (max-width:768px) {
  .database-category-hero { padding:18px; min-height:0; display:flex; background:
    radial-gradient(80% 120% at 100% 0%, color-mix(in srgb, var(--banner-tint) 20%, transparent), transparent 65%), #170f24; }
  .database-category-copy { padding-right:96px; }
  .database-category-medals { top:50%; right:12px; transform:translateY(-50%); flex-direction:column; }
  .database-category-medals img, .database-category-medals img:nth-child(2) { width:40px; height:40px; margin:-8px 0 0; padding:3px; box-shadow:none; }
  .database-category-medals img:nth-child(2) { width:56px; height:56px; }
}
/* Genshin-style ornaments: thin gold inner frame with corner flourishes, star divider, ringed medals. */
.database-category-hero { --dch-gold:#d9bf86; }
.dch-frame { position:absolute; inset:9px; z-index:0; pointer-events:none; border:1px solid color-mix(in srgb, var(--dch-gold) 34%, transparent); border-radius:15px; }
.dch-corner { position:absolute; width:44px; height:44px; color:var(--dch-gold); filter:drop-shadow(0 0 4px #d9bf8666); }
.dch-corner--tl { top:-4px; left:-4px; }
.dch-corner--tr { top:-4px; right:-4px; transform:scaleX(-1); }
.dch-corner--bl { bottom:-4px; left:-4px; transform:scaleY(-1); }
.dch-corner--br { bottom:-4px; right:-4px; transform:scale(-1); }
.dch-divider { display:flex; align-items:center; gap:8px; width:min(260px, 70%); margin:2px 0 10px; color:var(--dch-gold); }
.dch-divider i { flex:1; height:1px; background:linear-gradient(90deg, color-mix(in srgb, var(--dch-gold) 70%, transparent), transparent); }
.dch-divider i:first-child { flex:0 0 28px; background:linear-gradient(90deg, transparent, color-mix(in srgb, var(--dch-gold) 70%, transparent)); }
.dch-divider b { font-size:.8rem; line-height:1; font-weight:400; }
.database-category-copy h1 { margin-bottom:4px; }
.database-category-kicker { color:var(--dch-gold); }
.database-category-medals img { border:1px solid color-mix(in srgb, var(--dch-gold) 55%, transparent);
  outline:1px solid color-mix(in srgb, var(--dch-gold) 22%, transparent); outline-offset:3px; background:radial-gradient(circle at 50% 35%, #2c2140, #140e20); }
@media (max-width:768px) { .dch-frame { inset:6px; border-radius:13px; } .dch-corner { width:30px; height:30px; } .database-category-medals img { outline-offset:2px; }
  .database-category-medals img:not(:nth-child(2)) { display:none; } .database-category-medals img:nth-child(2) { width:64px; height:64px; margin:0; } .database-category-copy { padding-right:76px; } }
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

export const goldFrame = () => `<span class="dch-frame" aria-hidden="true"><svg class="dch-corner dch-corner--tl" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M2 38V14Q2 2 14 2h24" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M7 38V17Q7 7 17 7h21" fill="none" stroke="currentColor" stroke-width=".6" opacity=".6"/><path d="m2 2 4 4-4 4-4-4z" transform="translate(5 5)" fill="currentColor"/></svg><svg class="dch-corner dch-corner--tr" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M2 38V14Q2 2 14 2h24" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M7 38V17Q7 7 17 7h21" fill="none" stroke="currentColor" stroke-width=".6" opacity=".6"/><path d="m2 2 4 4-4 4-4-4z" transform="translate(5 5)" fill="currentColor"/></svg><svg class="dch-corner dch-corner--bl" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M2 38V14Q2 2 14 2h24" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M7 38V17Q7 7 17 7h21" fill="none" stroke="currentColor" stroke-width=".6" opacity=".6"/><path d="m2 2 4 4-4 4-4-4z" transform="translate(5 5)" fill="currentColor"/></svg><svg class="dch-corner dch-corner--br" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M2 38V14Q2 2 14 2h24" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M7 38V17Q7 7 17 7h21" fill="none" stroke="currentColor" stroke-width=".6" opacity=".6"/><path d="m2 2 4 4-4 4-4-4z" transform="translate(5 5)" fill="currentColor"/></svg></span>`;

export function databaseCategoryHero(key, { heading = 'h1', extra = '' } = {}) {
  installCategoryStyles();
  const { title, subtitle, kicker, glyph, scene, medals } = banners[key];
  return `<header class="database-category-hero database-category-hero--${key}">
    <div class="database-category-copy">
      <span class="database-category-kicker">${icon(glyph,16)} ${kicker}</span>
      <${heading}>${title}</${heading}>
      <span class="dch-divider" aria-hidden="true"><i></i><b>✦</b><i></i></span>
      <p>${subtitle}</p>${extra}
    </div>
    <div class="database-category-medals" aria-hidden="true">${medals.map(src => `<img src="assets/${src}.webp" width="58" height="58" alt="" draggable="false" decoding="async">`).join('')}</div>
  </header>`;
}
