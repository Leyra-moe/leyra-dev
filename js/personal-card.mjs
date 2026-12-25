import { isDevPreview } from './dev-host.mjs';
import { genshinStatIcon } from './genshin-stat-icons.mjs?v=20261224.standard-color';
import { artifactCV, artifactRating, totalArtifactCV, totalCVRating, slots } from './cv.mjs?v=20261204.leyra-dev-total-cv-colors';
import { publicUid } from './data.mjs?v=20261206.release-v2';
import { gameAsset, gameImage, isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { icon } from './icons.mjs?v=20261224.standard-color';
import { elementTones } from './card-tone.mjs?v=20261224.vivid-color';
import { boardWeights, cardRankingTitle, focusStat, isUsefulStat } from './card-stat-focus.mjs?v=20261225.card-badge';

const themes = {
  Anemo: ['#b2ffe5', '#257963', '#102f2e'],
  Geo: ['#ffe2a1', '#97642a', '#392a20'],
  Electro: ['#edd3ff', '#7546a4', '#292041'],
  Dendro: ['#e1ffa3', '#5b7d29', '#27351b'],
  Hydro: ['#c5edff', '#2876aa', '#192d47'],
  Pyro: ['#ffdcc0', '#9d263c', '#32121e'],
  Cryo: ['#cdfaff', '#285c94', '#202345'],
};
export function statGlyph(label) {
  const png = genshinStatIcon(label);
  const alignment = /(?:\b(?:DMG|Healing) Bonus|^Shield Strength)$/i.test(label) ? ' class="card-extra-stat-icon"' : '';
  return png
    ? `<svg${alignment} width="20" height="20" viewBox="0 0 64 64" aria-hidden="true"><image width="64" height="64" href="data:image/png;base64,${png}" /></svg>`
    : icon('spark');
}
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
export const displayStat = value => typeof value === 'number' ? number.format(value) : value;
export const cardText = value => String(value ?? '—').replace(/[&<>"']/g, char => entities[char]);

const travelerArtwork = /\/UI_(?:Gacha_AvatarImg_|AvatarIcon_(?:Side_)?)(?:PlayerBoy|PlayerGirl)(?:Costume[A-Za-z0-9_]+)?\.png$/;
const travelerId = /^(?:c-)?1000000[57](?:-\d+)?$/;

export function portraitSources(build) {
  const sources = [build.portrait, build.artwork].filter(isGameAsset);
  const name = sources.map(source => source.match(/\/UI_AvatarIcon_(?:Side_)?([\w]+)\.png$/)?.[1]).find(Boolean);
  return [...new Set([name && gameAsset(`UI_Gacha_AvatarImg_${name}`), ...sources].filter(Boolean))];
}

// Older Enka summaries can store transparent side art as the portrait.
export function showcasePortrait(source, className, { lazy = false } = {}) {
  if (!isGameAsset(source)) return asset(source, className);
  const portrait = source.replace('/ui/UI_AvatarIcon_Side_', '/ui/UI_AvatarIcon_');
  const preferred = gameImage(portrait);
  const fallback = preferred === portrait ? '' : ` data-game-icon-fallback="${cardText(portrait)}"`;
  return `<img draggable="false" class="${className}" data-fallback${fallback} src="${cardText(preferred)}" alt=""${lazy ? ' loading="lazy"' : ''} referrerpolicy="no-referrer">`;
}

export function personalCardData(build, settings = {}) {
  const [accent, shade, base] = Object.hasOwn(themes, build.element) ? themes[build.element] : ['#eadbff', '#67508c', '#302041'];
  return {
    ...build, accent, shade, base, displayUid: settings.showUid === false ? null : publicUid(build.uid),
    displayName: settings.showName === false ? null : build.playerName,
    total: totalArtifactCV(build),
    incomplete: Object.values(build.artifacts ?? {}).some(piece => piece && (!piece.mainStat || !Array.isArray(piece.substats))),
    rows: slots.map(slot => {
      const artifact = build.artifacts?.[slot];
      const cv = artifactCV(artifact);
      return { slot, artifact, cv, rating: artifactRating(cv, artifact?.mainStat, slot) };
    }),
  };
}

function asset(source, className) {
  return isGameAsset(source)
    ? `<img draggable="false" class="${className}" data-fallback src="${cardText(source)}" alt="" referrerpolicy="no-referrer">`
    : `<span class="${className} image-placeholder">${icon('star')}</span>`;
}

// Limit the character summary only; artifact stats and imported data stay intact.
export function visibleCharacterStats(stats, element) {
  const ownElement = String(element ?? '').trim().toLowerCase();
  const elementBonus = /^(anemo|geo|electro|dendro|hydro|pyro|cryo)\s+(?:dmg|damage)\s+bonus$/i;
  const genericBonus = /^(?:all\s+)?elemental\s+(?:dmg|damage)\s+bonus$/i;
  let shown = false;
  return (stats ?? []).filter(([label, value]) => {
    const name = String(label).trim();
    if (/^healing bonus$/i.test(name) && /^0(?:\.0+)?%?$/.test(String(value))) return false;
    const match = name.match(elementBonus);
    if (!match) return !genericBonus.test(name);
    if (shown || match[1].toLowerCase() !== ownElement) return false;
    shown = true;
    return true;
  });
}

// Weapon values are shown as whole numbers, also in percent.
export const wholeNumber = value => typeof value === 'number' ? Math.round(value)
  : /^[\d,]+\.\d+%?$/.test(value) ? Math.round(parseFloat(value.replaceAll(',', ''))) + (value.endsWith('%') ? '%' : '') : value;
export function weaponCardStatChips({base, secondary, secondaryLabel} = {}) {
  const values = [
    base == null ? null : ['Base ATK','ATK',base],
    secondary == null || !secondaryLabel ? null : [secondaryLabel,secondaryLabel,secondary],
  ].filter(Boolean);
  return values.map(([label, glyph, value]) => `<span class="card-weapon-stat" title="${cardText(label)}: ${cardText(displayStat(wholeNumber(value)))}">${statGlyph(glyph)}<span class="card-stat-label">${cardText(label)}<span class="card-label-rest">: </span></span>${cardText(displayStat(wholeNumber(value)))}</span>`).join('');
}

function statList(entries, className, weights, iconsOnly = false) {
  const focus = (label, value) => {
    const stat = focusStat(label, value, !iconsOnly);
    return ` data-stat="${cardText(stat)}"${isUsefulStat(weights, stat) ? ' class="card-stat-useful"' : ''}`;
  };
  return `<dl class="${className}">${entries.map(([label, value]) => `<div${focus(label, value)}><dt${iconsOnly ? ' title="'+cardText(label)+'"' : ''}>${statGlyph(label)}${iconsOnly ? '<span class="card-stat-label">'+cardText(label)+'</span>' : cardText(label)}</dt><dd>${cardText(displayStat(value))}</dd></div>`).join('')}</dl>`;
}

function mainStatLine(mainStat) {
  const pair=typeof mainStat==='string' && mainStat.match(/^(.+?)\s+([+-]?\d[\d,.]*(?:\s?%)?)$/);
  if(!pair)return cardText(mainStat ?? 'Main stat unavailable');
  const [, label, value]=pair;
  return `<span class="card-artifact-value" title="${cardText(label)}">${statGlyph(label)}<span class="card-stat-label">${cardText(label.replace(/ Bonus$/i,''))}<span class="card-label-rest">${/ Bonus$/i.test(label) ? ' Bonus' : ''}: </span></span>${cardText(value)}</span>`;
}

function dateOnly(value) {
  return Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : '—';
}

// Keep the badges available without fetching constellation data while disabled.
export const portraitConstellationBadgesEnabled = false;

export function characterSelector(builds, selected, { showPrivateBadges = false, grouped = false } = {}) {
  const order = ['Pyro','Hydro','Dendro','Electro','Anemo','Cryo','Geo'];
  const rank = b => { const i = order.findIndex(e => e.toLowerCase() === String(b.element ?? '').toLowerCase()); return i < 0 ? order.length : i; };
  const sortByElement = (a,b) => rank(a)-rank(b) || String(a.name ?? '').localeCompare(String(b.name ?? ''),'en') || String(a.savedName ?? '').localeCompare(String(b.savedName ?? ''),'en');
  const render = build => {
    const saved = build.id?.startsWith('s-');
    const label = build.savedName ?? build.name;
    const c = portraitConstellationBadgesEnabled && Number.isInteger(build.constellations) && build.constellations >= 0 && build.constellations <= 6 ? 'C' + build.constellations : '';
    const privateArchive = showPrivateBadges && !saved && build.current === false && build.archivePrivate === true;
    const description = (c ? label + ' · ' + c : label) + (privateArchive ? ' · Private build' : '');
    const lock = privateArchive ? '<span class="portrait-private-badge" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span>' : '';
    return `<a draggable="false" class="portrait-choice${saved ? ' saved-portrait-choice' : ''}" href="#${saved ? 'saved' : 'builds'}/${encodeURIComponent(build.id)}"
      data-portrait-build="${cardText(build.id)}" data-portrait-label="${cardText(label)}" data-element="${cardText(String(build.element ?? '').toLowerCase())}"
      title="${cardText(description)}" aria-label="${cardText(description)}"${build.id === selected?.id ? ' aria-current="true"' : ''}>
      <span class="portrait-frame">${showcasePortrait(isGameAsset(build.portrait) ? build.portrait : build.artwork, 'selector-image')}${portraitConstellationBadgesEnabled ? `<span class="portrait-constellation" aria-hidden="true"${c ? '' : ' hidden'}>${c}</span>` : ''}${lock}</span><span>${cardText(label)}</span>
      ${saved ? `<small>${cardText(dateOnly(build.savedAt))}${build.public ? '' : ' · Private'}</small>` : `
      `}</a>`;
  };
  if (builds.some(build => build.id?.startsWith('s-'))) return [...builds].sort(sortByElement).map(render).join('');
  const current = builds.filter(build => build.current === true).sort(sortByElement);
  const archived = builds.filter(build => build.current !== true).sort(sortByElement);
  if (grouped) {
    // UID profiles name both groups, so the in-game Showcase needs no separate filter.
    const group = (title, rows) => rows.length ? `<div class="portrait-group" role="group" aria-label="${title}"><span class="portrait-group-title" aria-hidden="true">${title}</span><div class="portrait-group-row">${rows.map(render).join('')}</div></div>` : '';
    return group('Showcase', current) + group('Saved', archived);
  }
  const divider = current.length && archived.length ? '<span class="showcase-character-divider" aria-hidden="true"></span>' : '';
  return current.map(render).join('') + divider + archived.map(render).join('');
}

// Place on the character's leaderboard, known once the ranking answered. Absent for unranked builds.
export function cardRankMarkup(build, settings) {
  const top = build?.leaderboardTop;
  if (settings?.showRank === false || typeof top !== 'number' || !(top > 0 && top <= 100)) return '';
  const example = build.leaderboardTopExample === true;
  return `<span class="card-rank" role="img" aria-label="${example ? 'Example: ' : ''}Leaderboard Top ${top}%" title="${example ? 'Example placement' : 'Leaderboard placement'}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 20h8"/></svg><strong>${top}%</strong></span>`;
}

export function personalCard(build, settings, interactive = false, titleId = 'personal-card-title') {
  const charId=String(build.characterId??'').match(/^c-(\d{1,10}(?:-\d{1,10})?)$/)?.[1];
  function hover(category,id,fields={},label='Game details'){
    if(!interactive || (category!=='artifact-piece' && !/^\d{1,10}(?:-\d{1,10})?$/.test(String(id??''))))return '';
    return ' data-card-detail="true" data-ranking-category="'+category+'" data-ranking-id="'+cardText(id??'')+'" tabindex="0" role="button" aria-expanded="false" aria-label="'+cardText(label)+'"'+Object.entries(fields).filter(([,value])=>value!=null).map(([key,value])=>' data-'+key+'="'+cardText(value)+'"').join('');
  }
  const data = personalCardData(build, settings);
  const art = portraitSources(build);
  const traveler = travelerId.test(String(build.characterId ?? '')) || art.some(src => travelerArtwork.test(src));
  const stamp = build.updatedAt ? new Date(build.updatedAt).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : null;
  const displayName = data.displayName && data.displayName !== '—' ? data.displayName : null;
  const displayUid = data.displayUid && data.displayUid !== '—' ? data.displayUid : null;
  const weapon = data.weapon;
  const stats = visibleCharacterStats(data.stats, build.element);
  const rankingTitle = cardRankingTitle(build) ?? '';
  const weights = boardWeights(rankingTitle);
  const showCv = settings?.showCv !== false;
  const hasCharacterMeta = Boolean(displayName || displayUid || showCv);
  const totalCvValue = `<strong class="card-total-cv-value" data-total-cv-rating="${totalCVRating(data.total)}">${data.total?.toFixed(1) ?? '—'}</strong>`;
  return `<div class="build-card-frame"><article class="personal-card" data-ranking-title="${cardText(rankingTitle)}" style="--card-accent:${data.accent};--card-shade:${data.shade};--card-base:${data.base}${elementTones(data.shade).map((tone, index) => `;--card-bg-${index + 1}:${tone}`).join('')}" aria-labelledby="${cardText(titleId)}">
    <div class="card-character card-character--with-meta">
      ${art.length ? `<img draggable="false" class="card-splash${traveler ? ' card-splash--traveler' : ''}" data-fallback data-portrait-fallback="${cardText(art.slice(1).join(' '))}"
        src="${cardText(art[0])}" alt="" referrerpolicy="no-referrer">` : ''}
      
      <div class="card-character-info">
        <p class="card-element">${cardText(build.element)} ${build.weaponType ? `· ${cardText(build.weaponType)}` : ''}</p>
        <h2 id="${cardText(titleId)}"${hover('characters',charId,{},build.name+' details')}>${cardText(build.name)}</h2>
        <div class="card-vitals">
          ${build.level != null ? `<span>Lv. ${cardText(build.level)}</span>` : ''}

          ${build.constellations != null ? `<span>C${cardText(build.constellations)}</span>` : ''}
        </div>
      </div>
        ${build.constellationIcons?.length ? `<div class="card-constellations" aria-label="Constellations">${build.constellationIcons.map((src, index) =>
          `<span class="card-skill ${index >= build.constellations ? 'card-locked' : ''}" ${hover('constellation',charId,{'constellation':index+1,unlocked:index<build.constellations},'Constellation '+(index+1)) || `title="Constellation ${index + 1}, ${index < build.constellations ? 'unlocked' : 'locked'}"`}>${asset(src, 'card-icon')}</span>`).join('')}</div>` : ''}
        ${build.talents?.length ? `<div class="card-talents" aria-label="Talents">${build.talents.map(([name, level, src, index]) =>
          `<span class="card-skill" ${hover('talents',charId,{level,index,'talent-name':name,'talent-icon':src},name+' details') || `title="${cardText(name)}: level ${cardText(level)}"`}>${asset(src, 'card-icon')}<b>${cardText(level)}</b></span>`).join('')}</div>` : ''}
      ${hasCharacterMeta ? `<div class="card-character-meta">
        ${displayName ? `<span class="card-owner-name">${cardText(displayName)}</span>` : ''}
        ${displayUid ? `<span class="card-owner-uid">UID ${cardText(displayUid)}</span>` : ''}
        ${showCv ? `<span class="card-character-cv" role="img" aria-label="Crit Value ${data.total?.toFixed(1) ?? 'unavailable'}" title="Crit Value">${totalCvValue}</span>` :
          '<span class="card-character-cv card-cv-placeholder" aria-hidden="true"><strong>&nbsp;</strong></span>'}
      </div>` : ''}
      ${cardRankMarkup(build, settings)}
      </div>
    <div class="card-loadout" aria-label="Weapon and character stats">
      ${weapon ? `<div class="card-weapon" data-build-weapon="${cardText(weapon.itemId ?? '')}" data-build-weapon-level="${cardText(weapon.level ?? '')}" data-build-weapon-promote="${cardText(weapon.promote ?? '')}"${hover('weapons',weapon.itemId,{level:weapon.level,refinement:weapon.refinement,promote:weapon.promote},weapon.name+' details')}>
        <span class="card-weapon-art">${asset(weapon.icon, 'card-weapon-icon')}<span class="card-weapon-stars" data-weapon-stars hidden></span></span>
        <div class="card-weapon-info"><strong>${cardText(weapon.name)}</strong>
          <div class="card-weapon-values" data-weapon-values></div>
          <div class="card-weapon-tags">${weapon.refinement != null ? `<span>R${cardText(weapon.refinement)}</span>` : ''}${weapon.level != null ? `<span>Lv. ${cardText(weapon.level)}</span>` : ''}</div>
        </div></div>`
        : '<p class="card-unavailable">Weapon unavailable</p>'}
      ${stats.length ? statList(stats, stats.length > 11 ? 'card-stats card-stats-dense' : 'card-stats', weights) : '<p class="card-unavailable">Stats unavailable</p>'}
    </div>
    <div class="card-equipment" aria-label="Artifacts">
      ${data.rows.map(({ slot, artifact, cv, rating }) => `<section class="card-artifact"${artifact?hover('artifact-piece',artifact.setId,{piece:JSON.stringify({name:artifact.name,slot,icon:artifact.icon,level:artifact.level,rarity:artifact.rarity,mainStat:artifact.mainStat,substats:artifact.substats,...(showCv ? {cv,rating} : {})})},slot+' artifact details'):''}${interactive&&artifact?'':` aria-label="${slot}"`}>${artifact ?
        `${asset(artifact.icon, 'card-artifact-icon')}
        <div class="card-artifact-body">
          <div class="card-artifact-top"><strong title="${cardText(artifact.name)}">${cardText(artifact.name)}</strong>
            </div>
          <div class="card-artifact-main">${mainStatLine(artifact.mainStat)}
            ${artifact.level != null ? `<span class="card-artifact-meta" title="Artifact level">+${cardText(artifact.level)}</span>` : ''}</div>
          ${artifact.substats?.length ? statList(artifact.substats, 'card-substats', weights, true) : ''}
          ${!showCv || cv === null ? '<span class="card-artifact-cv card-cv-placeholder" aria-hidden="true">&nbsp;</span>' : `<span class="card-artifact-cv" data-rating="${cardText(rating)}" title="CV-based rating: ${cardText(rating)}"><span class="card-artifact-cv-name" aria-hidden="true">CV </span>${cv.toFixed(1)}<span class="card-artifact-cv-label"> CV · ${rating}</span></span>`}</div>`
        : `<p class="card-unavailable">${slot} · No artifact reported</p>`}</section>`).join('')}
    </div>
    <span class="card-footer-brand"><img draggable="false" src="assets/leyra.svg" alt=""> Leyra.${isDevPreview(globalThis.location) || globalThis.document?.querySelector('[data-beta-brand]')?.hidden === false ? '<span class="card-beta-badge">Beta</span>' : ''}</span><footer class="personal-card-foot"><span>${stamp ? `Updated ${cardText(stamp)}` : 'leyra.moe'}</span></footer>
  </article></div>${data.incomplete && build.playerId && !build.savedName ? `<p class="card-refresh-note">This snapshot is missing artifact values. <a href="#players/${encodeURIComponent(build.playerId)}">Refresh the player profile</a> to retrieve the latest showcase.</p>` : ''}`;
}

