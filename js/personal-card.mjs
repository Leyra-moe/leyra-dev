import { isDevPreview } from './dev-host.mjs';
import { genshinStatIcon } from './genshin-stat-icons.mjs?v=20261202.329';
import { artifactCV, artifactRating, totalArtifactCV, totalCVRating, slots } from './cv.mjs?v=20261204.leyra-dev-total-cv-colors';
import { publicUid } from './data.mjs?v=20261206.release-v2';
import { gameAsset, gameImage, isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { icon } from './icons.mjs?v=20261206.release-v2';

const themes = {
  Anemo: ['#b2ffe5', '#257963', '#102f2e'],
  Geo: ['#ffe2a1', '#97642a', '#392a20'],
  Electro: ['#edd3ff', '#7546a4', '#292041'],
  Dendro: ['#e1ffa3', '#5b7d29', '#27351b'],
  Hydro: ['#c5edff', '#2876aa', '#192d47'],
  Pyro: ['#ffdcc0', '#9d263c', '#32121e'],
  Cryo: ['#cdfaff', '#285c94', '#202345'],
};
function statGlyph(label) {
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

export const localAnastasyaSplash = new URL('../assets/character-art/anastasya-build-splash.webp',import.meta.url).href;

const travelerArtwork = /\/UI_(?:Gacha_AvatarImg_|AvatarIcon_(?:Side_)?)(?:PlayerBoy|PlayerGirl)(?:Costume[A-Za-z0-9_]+)?\.png$/;
const travelerId = /^(?:c-)?1000000[57](?:-\d+)?$/;

export function portraitSources(build) {
  const sources = [build.portrait, build.artwork].filter(isGameAsset);
  const name = sources.map(source => source.match(/\/UI_AvatarIcon_(?:Side_)?([\w]+)\.png$/)?.[1]).find(Boolean);
  const localOriginal = name === 'Anastasya' ? localAnastasyaSplash : '';
  return [...new Set([localOriginal, name && gameAsset(`UI_Gacha_AvatarImg_${name}`), ...sources].filter(Boolean))];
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

const localCardSkills = new Set('Skill_A_01 Skill_A_02 Skill_A_03 Skill_A_04 Skill_A_Catalyst_MD Skill_E_Aino_01 Skill_E_Albedo_01 Skill_E_Alhatham_01 Skill_E_Aloy_01 Skill_E_Alyosha_01 Skill_E_Ambor Skill_E_Anastasya_01 Skill_E_Arlecchino_01 Skill_E_Ayaka Skill_E_Ayato_01 Skill_E_Baizhuer_01 Skill_E_Barbara_01 Skill_E_Beidou_01 Skill_E_Bennett_01 Skill_E_Candace_01 Skill_E_Charlotte_01 Skill_E_Chasca_01 Skill_E_Chevreuse_01 Skill_E_Chiori_01 Skill_E_Chongyun_01 Skill_E_Citlali_01 Skill_E_Clorinde_01 Skill_E_Collei_01 Skill_E_Columbina_01 Skill_E_Cyno_01 Skill_E_Dahlia_01 Skill_E_Danica_01 Skill_E_Dehya_01 Skill_E_Diluc_01 Skill_E_Diona_01 Skill_E_Dori_01 Skill_E_Durin_01 Skill_E_Emilie_01 Skill_E_Escoffier_01 Skill_E_Eula_01 Skill_E_Faruzan_01 Skill_E_Feiyan_01 Skill_E_Fischl_01 Skill_E_Flins_01 Skill_E_Freminet_01 Skill_E_Furina_01 Skill_E_Gaming_01 Skill_E_Ganyu_01 Skill_E_Gorou_01 Skill_E_Heizo_01 Skill_E_Hutao_01 Skill_E_Iansan_01 Skill_E_Ifa_01 Skill_E_Illuga_01 Skill_E_Ineffa_01 Skill_E_Itto_01 Skill_E_Jahoda_01 Skill_E_Kachina_01 Skill_E_Kaeya_01 Skill_E_Kaveh_01 Skill_E_Kazuha_01 Skill_E_Keqing_01 Skill_E_Kinich_01 Skill_E_Klee_01 Skill_E_Kokomi_01 Skill_E_Lanyan_01 Skill_E_Lauma_01 Skill_E_Layla_01 Skill_E_Linette_01 Skill_E_Liney_01 Skill_E_Linnea_01 Skill_E_Lisa_01 Skill_E_LittleIdol_01 Skill_E_Liuyun_01 Skill_E_Lohen_01 Skill_E_MarionetteNew_01 Skill_E_Mavuika_01 Skill_E_Mika_01 Skill_E_Mitya_01 Skill_E_Mizuki_01 Skill_E_Momoka_01 Skill_E_Mona_01 Skill_E_Mualani_01 Skill_E_Nahida_01 Skill_E_Navia_01 Skill_E_Nefer_01 Skill_E_Neuvillette_01 Skill_E_Nicole_01 Skill_E_Nilou_01 Skill_E_Ningguang_01 Skill_E_Noel_01 Skill_E_Odette_01 Skill_E_Olorun_01 Skill_E_PlayerElectric_01 Skill_E_PlayerFire_01 Skill_E_PlayerGrass_01 Skill_E_PlayerIce_01 Skill_E_PlayerRock_01 Skill_E_PlayerWater_01 Skill_E_PlayerWind_01 Skill_E_Prune_01 Skill_E_Qin_01 Skill_E_Qiqi_01 Skill_E_Razor_01 Skill_E_Rosaria_01 Skill_E_Sara_01 Skill_E_Sayu_01 Skill_E_Sethos_01 Skill_E_Shenhe_01 Skill_E_Shinobu_01 Skill_E_Shougun_01 Skill_E_Sigewinne_01 Skill_E_SkirkNew_01 Skill_E_Sucrose_01 Skill_E_Tartaglia_01 Skill_E_Tighnari_01 Skill_E_Tohma_01 Skill_E_Valeriy_01 Skill_E_Varesa_01 Skill_E_Varka_01 Skill_E_Venti_01 Skill_E_Vesna_01 Skill_E_Vodyanitsa_01 Skill_E_Wanderer_01 Skill_E_Wriothesley_01 Skill_E_Xiangling_01 Skill_E_Xiao_01 Skill_E_Xilonen_01 Skill_E_Xingqiu_01 Skill_E_Xinyan_01 Skill_E_Yae_01 Skill_E_Yaoyao_01 Skill_E_Yelan_01 Skill_E_Yoimiya_01 Skill_E_Yunjin_01 Skill_E_Zhongli_01 Skill_E_Zibai_01 Skill_S_Aino_01 Skill_S_Albedo_01 Skill_S_Alhatham_01 Skill_S_Aloy_01 Skill_S_Alyosha_01 Skill_S_Ambor_01 Skill_S_Anastasya_01 Skill_S_Arlecchino_01 Skill_S_Ayaka_01 Skill_S_Ayato_01 Skill_S_Baizhuer_01 Skill_S_Barbara_01 Skill_S_Beidou_01 Skill_S_Bennett_01 Skill_S_Candace_01 Skill_S_Charlotte_01 Skill_S_Chasca_01 Skill_S_Chevreuse_01 Skill_S_Chiori_01 Skill_S_Chongyun_01 Skill_S_Citlali_01 Skill_S_Clorinde_01 Skill_S_Collei_01 Skill_S_Columbina_01 Skill_S_Cyno_01 Skill_S_Dahlia_01 Skill_S_Danica_01 Skill_S_Dehya_01 Skill_S_Diluc_01_01 Skill_S_Diona_01 Skill_S_Dori_01 Skill_S_Durin_01 Skill_S_Emilie_01 Skill_S_Escoffier_01 Skill_S_Eula_01 Skill_S_Faruzan_01 Skill_S_Feiyan_01 Skill_S_Fischl_01 Skill_S_Flins_01 Skill_S_Freminet_01 Skill_S_Furina_01 Skill_S_Gaming_01 Skill_S_Ganyu_01 Skill_S_Gorou_01 Skill_S_Heizo_01 Skill_S_Hutao_01 Skill_S_Iansan_01 Skill_S_Ifa_01 Skill_S_Illuga_01 Skill_S_Ineffa_01 Skill_S_Itto_01 Skill_S_Jahoda_01 Skill_S_Kachina_01 Skill_S_Kaeya_01 Skill_S_Kaveh_01 Skill_S_Kazuha_01 Skill_S_Keqing_01 Skill_S_Kinich_01 Skill_S_Klee_01 Skill_S_Kokomi_01 Skill_S_Lanyan_01 Skill_S_Lauma_01 Skill_S_Layla_01 Skill_S_Linette_01 Skill_S_Liney_01 Skill_S_Linnea_01 Skill_S_Lisa_01 Skill_S_LittleIdol_01 Skill_S_Liuyun_01 Skill_S_Lohen_01 Skill_S_MarionetteNew_01 Skill_S_Mavuika_01 Skill_S_Mika_01 Skill_S_Mitya_01 Skill_S_Mizuki_01 Skill_S_Momoka_01 Skill_S_Mona_01 Skill_S_Mualani_01 Skill_S_Nahida_01 Skill_S_Navia_01 Skill_S_Nefer_01 Skill_S_Neuvillette_01 Skill_S_Nicole_01 Skill_S_Nilou_01 Skill_S_Ningguang_01 Skill_S_Noel_01 Skill_S_Odette_01 Skill_S_Olorun_01 Skill_S_PlayerElectric_01 Skill_S_PlayerFire_01 Skill_S_PlayerGrass_01 Skill_S_PlayerIce_01 Skill_S_PlayerRock_01 Skill_S_PlayerWater_01 Skill_S_PlayerWind_01 Skill_S_Prune_01 Skill_S_Qin_02 Skill_S_Qiqi_01 Skill_S_Razor_01 Skill_S_Rosaria_01 Skill_S_Sara_01 Skill_S_Sayu_01 Skill_S_Sethos_01 Skill_S_Shenhe_01 Skill_S_Shinobu_01 Skill_S_Shougun_01 Skill_S_Sigewinne_01 Skill_S_SkirkNew_01 Skill_S_Sucrose_01 Skill_S_Tartaglia_01 Skill_S_Tighnari_01 Skill_S_Tohma_01 Skill_S_Valeriy_01 Skill_S_Varesa_01 Skill_S_Varka_01 Skill_S_Venti_01 Skill_S_Vesna_01 Skill_S_Vodyanitsa_01 Skill_S_Wanderer_01 Skill_S_Wriothesley_01 Skill_S_Xiangling_01 Skill_S_Xiao_01 Skill_S_Xilonen_01 Skill_S_Xingqiu_01 Skill_S_Xinyan_01 Skill_S_Yae_01 Skill_S_Yaoyao_01 Skill_S_Yelan_01 Skill_S_Yoimiya_01 Skill_S_Yunjin_01 Skill_S_Zhongli_01 Skill_S_Zibai_01 UI_Talent_S_Aino_01 UI_Talent_S_Aino_02 UI_Talent_S_Aino_03 UI_Talent_S_Aino_04 UI_Talent_S_Albedo_01 UI_Talent_S_Albedo_02 UI_Talent_S_Albedo_03 UI_Talent_S_Albedo_04 UI_Talent_S_Alhatham_01 UI_Talent_S_Alhatham_02 UI_Talent_S_Alhatham_03 UI_Talent_S_Alhatham_04 UI_Talent_S_Aloy_Lock UI_Talent_S_Alyosha_01 UI_Talent_S_Alyosha_02 UI_Talent_S_Alyosha_03 UI_Talent_S_Alyosha_04 UI_Talent_S_Ambor_01 UI_Talent_S_Ambor_02 UI_Talent_S_Ambor_03 UI_Talent_S_Ambor_04 UI_Talent_S_Anastasya_01 UI_Talent_S_Anastasya_02 UI_Talent_S_Anastasya_03 UI_Talent_S_Anastasya_04 UI_Talent_S_Arlecchino_01 UI_Talent_S_Arlecchino_02 UI_Talent_S_Arlecchino_03 UI_Talent_S_Arlecchino_04 UI_Talent_S_Ayaka_01 UI_Talent_S_Ayaka_02 UI_Talent_S_Ayaka_03 UI_Talent_S_Ayaka_04 UI_Talent_S_Ayato_01 UI_Talent_S_Ayato_02 UI_Talent_S_Ayato_03 UI_Talent_S_Ayato_04 UI_Talent_S_Baizhuer_01 UI_Talent_S_Baizhuer_02 UI_Talent_S_Baizhuer_03 UI_Talent_S_Baizhuer_04 UI_Talent_S_Barbara_01 UI_Talent_S_Barbara_02 UI_Talent_S_Barbara_03 UI_Talent_S_Barbara_04 UI_Talent_S_Beidou_01 UI_Talent_S_Beidou_02 UI_Talent_S_Beidou_03 UI_Talent_S_Beidou_04 UI_Talent_S_Bennett_01 UI_Talent_S_Bennett_02 UI_Talent_S_Bennett_03 UI_Talent_S_Bennett_04 UI_Talent_S_Candace_01 UI_Talent_S_Candace_02 UI_Talent_S_Candace_03 UI_Talent_S_Candace_04 UI_Talent_S_Charlotte_01 UI_Talent_S_Charlotte_02 UI_Talent_S_Charlotte_03 UI_Talent_S_Charlotte_04 UI_Talent_S_Chasca_01 UI_Talent_S_Chasca_02 UI_Talent_S_Chasca_03 UI_Talent_S_Chasca_04 UI_Talent_S_Chevreuse_01 UI_Talent_S_Chevreuse_02 UI_Talent_S_Chevreuse_03 UI_Talent_S_Chevreuse_04 UI_Talent_S_Chiori_01 UI_Talent_S_Chiori_02 UI_Talent_S_Chiori_03 UI_Talent_S_Chiori_04 UI_Talent_S_Chongyun_01 UI_Talent_S_Chongyun_02 UI_Talent_S_Chongyun_03 UI_Talent_S_Chongyun_04 UI_Talent_S_Citlali_01 UI_Talent_S_Citlali_02 UI_Talent_S_Citlali_03 UI_Talent_S_Citlali_04 UI_Talent_S_Clorinde_01 UI_Talent_S_Clorinde_02 UI_Talent_S_Clorinde_03 UI_Talent_S_Clorinde_04 UI_Talent_S_Collei_01 UI_Talent_S_Collei_02 UI_Talent_S_Collei_03 UI_Talent_S_Collei_04 UI_Talent_S_Columbina_01 UI_Talent_S_Columbina_02 UI_Talent_S_Columbina_03 UI_Talent_S_Columbina_04 UI_Talent_S_Cyno_01 UI_Talent_S_Cyno_02 UI_Talent_S_Cyno_03 UI_Talent_S_Cyno_04 UI_Talent_S_Dahlia_01 UI_Talent_S_Dahlia_02 UI_Talent_S_Dahlia_03 UI_Talent_S_Dahlia_04 UI_Talent_S_Danica_01 UI_Talent_S_Danica_02 UI_Talent_S_Danica_03 UI_Talent_S_Danica_04 UI_Talent_S_Dehya_01 UI_Talent_S_Dehya_02 UI_Talent_S_Dehya_03 UI_Talent_S_Dehya_04 UI_Talent_S_Diluc_01 UI_Talent_S_Diluc_02 UI_Talent_S_Diluc_03 UI_Talent_S_Diluc_04 UI_Talent_S_Diona_01 UI_Talent_S_Diona_02 UI_Talent_S_Diona_03 UI_Talent_S_Diona_04 UI_Talent_S_Dori_01 UI_Talent_S_Dori_02 UI_Talent_S_Dori_03 UI_Talent_S_Dori_04 UI_Talent_S_Durin_03 UI_Talent_S_Durin_04 UI_Talent_S_Durin_05 UI_Talent_S_Durin_06 UI_Talent_S_Emilie_01 UI_Talent_S_Emilie_02 UI_Talent_S_Emilie_03 UI_Talent_S_Emilie_04 UI_Talent_S_Escoffier_01 UI_Talent_S_Escoffier_02 UI_Talent_S_Escoffier_03 UI_Talent_S_Escoffier_04 UI_Talent_S_Eula_01 UI_Talent_S_Eula_02 UI_Talent_S_Eula_03 UI_Talent_S_Eula_04 UI_Talent_S_Faruzan_01 UI_Talent_S_Faruzan_02 UI_Talent_S_Faruzan_03 UI_Talent_S_Faruzan_04 UI_Talent_S_Feiyan_01 UI_Talent_S_Feiyan_02 UI_Talent_S_Feiyan_03 UI_Talent_S_Feiyan_04 UI_Talent_S_Fischl_01 UI_Talent_S_Fischl_02 UI_Talent_S_Fischl_03 UI_Talent_S_Fischl_04 UI_Talent_S_Flins_01 UI_Talent_S_Flins_02 UI_Talent_S_Flins_03 UI_Talent_S_Flins_04 UI_Talent_S_Freminet_01 UI_Talent_S_Freminet_02 UI_Talent_S_Freminet_03 UI_Talent_S_Freminet_04 UI_Talent_S_Furina_01 UI_Talent_S_Furina_02 UI_Talent_S_Furina_03 UI_Talent_S_Furina_04 UI_Talent_S_Gaming_01 UI_Talent_S_Gaming_02 UI_Talent_S_Gaming_03 UI_Talent_S_Gaming_04 UI_Talent_S_Ganyu_01 UI_Talent_S_Ganyu_02 UI_Talent_S_Ganyu_03 UI_Talent_S_Ganyu_04 UI_Talent_S_Gorou_01 UI_Talent_S_Gorou_02 UI_Talent_S_Gorou_03 UI_Talent_S_Gorou_04 UI_Talent_S_Heizo_01 UI_Talent_S_Heizo_02 UI_Talent_S_Heizo_03 UI_Talent_S_Heizo_04 UI_Talent_S_Hutao_01 UI_Talent_S_Hutao_02 UI_Talent_S_Hutao_03 UI_Talent_S_Hutao_04 UI_Talent_S_Iansan_01 UI_Talent_S_Iansan_02 UI_Talent_S_Iansan_03 UI_Talent_S_Iansan_04 UI_Talent_S_Ifa_01 UI_Talent_S_Ifa_02 UI_Talent_S_Ifa_03 UI_Talent_S_Ifa_04 UI_Talent_S_Illuga_01 UI_Talent_S_Illuga_02 UI_Talent_S_Illuga_03 UI_Talent_S_Illuga_04 UI_Talent_S_Ineffa_01 UI_Talent_S_Ineffa_02 UI_Talent_S_Ineffa_03 UI_Talent_S_Ineffa_04 UI_Talent_S_Itto_01 UI_Talent_S_Itto_02 UI_Talent_S_Itto_03 UI_Talent_S_Itto_04 UI_Talent_S_Jahoda_01 UI_Talent_S_Jahoda_02 UI_Talent_S_Jahoda_03 UI_Talent_S_Jahoda_04 UI_Talent_S_Kachina_01 UI_Talent_S_Kachina_02 UI_Talent_S_Kachina_03 UI_Talent_S_Kachina_04 UI_Talent_S_Kaeya_01 UI_Talent_S_Kaeya_02 UI_Talent_S_Kaeya_03 UI_Talent_S_Kaeya_04 UI_Talent_S_Kaveh_01 UI_Talent_S_Kaveh_02 UI_Talent_S_Kaveh_03 UI_Talent_S_Kaveh_04 UI_Talent_S_Kazuha_01 UI_Talent_S_Kazuha_02 UI_Talent_S_Kazuha_03 UI_Talent_S_Kazuha_04 UI_Talent_S_Keqing_01 UI_Talent_S_Keqing_02 UI_Talent_S_Keqing_03 UI_Talent_S_Keqing_04 UI_Talent_S_Kinich_01 UI_Talent_S_Kinich_02 UI_Talent_S_Kinich_03 UI_Talent_S_Kinich_04 UI_Talent_S_Klee_01 UI_Talent_S_Klee_02 UI_Talent_S_Klee_03 UI_Talent_S_Klee_04 UI_Talent_S_Kokomi_01 UI_Talent_S_Kokomi_02 UI_Talent_S_Kokomi_03 UI_Talent_S_Kokomi_04 UI_Talent_S_Lanyan_01 UI_Talent_S_Lanyan_02 UI_Talent_S_Lanyan_03 UI_Talent_S_Lanyan_04 UI_Talent_S_Lauma_01 UI_Talent_S_Lauma_02 UI_Talent_S_Lauma_03 UI_Talent_S_Lauma_04 UI_Talent_S_Layla_01 UI_Talent_S_Layla_02 UI_Talent_S_Layla_03 UI_Talent_S_Layla_04 UI_Talent_S_Linette_01 UI_Talent_S_Linette_02 UI_Talent_S_Linette_03 UI_Talent_S_Linette_04 UI_Talent_S_Liney_01 UI_Talent_S_Liney_02 UI_Talent_S_Liney_03 UI_Talent_S_Liney_04 UI_Talent_S_Linnea_01 UI_Talent_S_Linnea_02 UI_Talent_S_Linnea_03 UI_Talent_S_Linnea_04 UI_Talent_S_Lisa_01 UI_Talent_S_Lisa_02 UI_Talent_S_Lisa_03 UI_Talent_S_Lisa_04 UI_Talent_S_Liuyun_01 UI_Talent_S_Liuyun_02 UI_Talent_S_Liuyun_03 UI_Talent_S_Liuyun_04 UI_Talent_S_Lohen_01 UI_Talent_S_Lohen_02 UI_Talent_S_Lohen_03 UI_Talent_S_Lohen_04 UI_Talent_S_MarionetteNew_01 UI_Talent_S_MarionetteNew_02 UI_Talent_S_MarionetteNew_03 UI_Talent_S_MarionetteNew_04 UI_Talent_S_Mavuika_01 UI_Talent_S_Mavuika_02 UI_Talent_S_Mavuika_03 UI_Talent_S_Mavuika_04 UI_Talent_S_Mika_01 UI_Talent_S_Mika_02 UI_Talent_S_Mika_03 UI_Talent_S_Mika_04 UI_Talent_S_Mitya_01 UI_Talent_S_Mitya_02 UI_Talent_S_Mitya_03 UI_Talent_S_Mitya_04 UI_Talent_S_Mizuki_01 UI_Talent_S_Mizuki_02 UI_Talent_S_Mizuki_03 UI_Talent_S_Mizuki_04 UI_Talent_S_Momoka_01 UI_Talent_S_Momoka_02 UI_Talent_S_Momoka_03 UI_Talent_S_Momoka_04 UI_Talent_S_Mona_01 UI_Talent_S_Mona_02 UI_Talent_S_Mona_03 UI_Talent_S_Mona_04 UI_Talent_S_Mualani_01 UI_Talent_S_Mualani_02 UI_Talent_S_Mualani_03 UI_Talent_S_Mualani_04 UI_Talent_S_Nahida_01 UI_Talent_S_Nahida_02 UI_Talent_S_Nahida_03 UI_Talent_S_Nahida_04 UI_Talent_S_Navia_01 UI_Talent_S_Navia_02 UI_Talent_S_Navia_03 UI_Talent_S_Navia_04 UI_Talent_S_Nefer_01 UI_Talent_S_Nefer_02 UI_Talent_S_Nefer_03 UI_Talent_S_Nefer_04 UI_Talent_S_Neuvillette_01 UI_Talent_S_Neuvillette_02 UI_Talent_S_Neuvillette_03 UI_Talent_S_Neuvillette_04 UI_Talent_S_Nicole_01 UI_Talent_S_Nicole_02 UI_Talent_S_Nicole_03 UI_Talent_S_Nicole_04 UI_Talent_S_Nilou_01 UI_Talent_S_Nilou_02 UI_Talent_S_Nilou_03 UI_Talent_S_Nilou_04 UI_Talent_S_Ningguang_01 UI_Talent_S_Ningguang_03 UI_Talent_S_Ningguang_04 UI_Talent_S_Ningguang_05 UI_Talent_S_Noel_01 UI_Talent_S_Noel_02 UI_Talent_S_Noel_03 UI_Talent_S_Noel_04 UI_Talent_S_Odette_01 UI_Talent_S_Odette_02 UI_Talent_S_Odette_03 UI_Talent_S_Odette_04 UI_Talent_S_Olorun_01 UI_Talent_S_Olorun_02 UI_Talent_S_Olorun_03 UI_Talent_S_Olorun_04 UI_Talent_S_PlayerElectric_01 UI_Talent_S_PlayerElectric_02 UI_Talent_S_PlayerElectric_03 UI_Talent_S_PlayerElectric_04 UI_Talent_S_PlayerFire_01 UI_Talent_S_PlayerFire_02 UI_Talent_S_PlayerFire_03 UI_Talent_S_PlayerFire_04 UI_Talent_S_PlayerGrass_01 UI_Talent_S_PlayerGrass_02 UI_Talent_S_PlayerGrass_03 UI_Talent_S_PlayerGrass_04 UI_Talent_S_PlayerGrass_05 UI_Talent_S_PlayerGrass_06 UI_Talent_S_PlayerIce_01 UI_Talent_S_PlayerIce_02 UI_Talent_S_PlayerIce_03 UI_Talent_S_PlayerIce_04 UI_Talent_S_PlayerRock_01 UI_Talent_S_PlayerRock_02 UI_Talent_S_PlayerRock_03 UI_Talent_S_PlayerRock_04 UI_Talent_S_PlayerWater_01 UI_Talent_S_PlayerWater_02 UI_Talent_S_PlayerWater_03 UI_Talent_S_PlayerWater_04 UI_Talent_S_PlayerWind_01 UI_Talent_S_PlayerWind_02 UI_Talent_S_PlayerWind_03 UI_Talent_S_PlayerWind_04 UI_Talent_S_Prune_01 UI_Talent_S_Prune_02 UI_Talent_S_Prune_03 UI_Talent_S_Prune_04 UI_Talent_S_Qin_01 UI_Talent_S_Qin_02 UI_Talent_S_Qin_03 UI_Talent_S_Qin_04 UI_Talent_S_Qiqi_01 UI_Talent_S_Qiqi_02 UI_Talent_S_Qiqi_03 UI_Talent_S_Qiqi_04 UI_Talent_S_Razor_01 UI_Talent_S_Razor_02 UI_Talent_S_Razor_03 UI_Talent_S_Razor_04 UI_Talent_S_Rosaria_01 UI_Talent_S_Rosaria_02 UI_Talent_S_Rosaria_03 UI_Talent_S_Rosaria_04 UI_Talent_S_Sara_02 UI_Talent_S_Sara_03 UI_Talent_S_Sara_04 UI_Talent_S_Sara_05 UI_Talent_S_Sayu_01 UI_Talent_S_Sayu_02 UI_Talent_S_Sayu_03 UI_Talent_S_Sayu_04 UI_Talent_S_Sethos_01 UI_Talent_S_Sethos_02 UI_Talent_S_Sethos_03 UI_Talent_S_Sethos_04 UI_Talent_S_Shenhe_01 UI_Talent_S_Shenhe_02 UI_Talent_S_Shenhe_03 UI_Talent_S_Shenhe_04 UI_Talent_S_Shinobu_01 UI_Talent_S_Shinobu_02 UI_Talent_S_Shinobu_03 UI_Talent_S_Shinobu_04 UI_Talent_S_Shougun_01 UI_Talent_S_Shougun_02 UI_Talent_S_Shougun_03 UI_Talent_S_Shougun_04 UI_Talent_S_Sigewinne_01 UI_Talent_S_Sigewinne_02 UI_Talent_S_Sigewinne_03 UI_Talent_S_Sigewinne_04 UI_Talent_S_SkirkNew_01 UI_Talent_S_SkirkNew_02 UI_Talent_S_SkirkNew_03 UI_Talent_S_SkirkNew_04 UI_Talent_S_Sucrose_01 UI_Talent_S_Sucrose_02 UI_Talent_S_Sucrose_03 UI_Talent_S_Sucrose_04 UI_Talent_S_Tartaglia_01 UI_Talent_S_Tartaglia_02 UI_Talent_S_Tartaglia_04 UI_Talent_S_Tartaglia_05 UI_Talent_S_Tighnari_01 UI_Talent_S_Tighnari_02 UI_Talent_S_Tighnari_03 UI_Talent_S_Tighnari_04 UI_Talent_S_Tohma_01 UI_Talent_S_Tohma_02 UI_Talent_S_Tohma_03 UI_Talent_S_Tohma_04 UI_Talent_S_Valeriy_01 UI_Talent_S_Valeriy_02 UI_Talent_S_Valeriy_03 UI_Talent_S_Valeriy_04 UI_Talent_S_Varesa_01 UI_Talent_S_Varesa_02 UI_Talent_S_Varesa_03 UI_Talent_S_Varesa_04 UI_Talent_S_Varka_01 UI_Talent_S_Varka_02 UI_Talent_S_Varka_03 UI_Talent_S_Varka_04 UI_Talent_S_Venti_01 UI_Talent_S_Venti_02 UI_Talent_S_Venti_03 UI_Talent_S_Venti_04 UI_Talent_S_Vesna_01 UI_Talent_S_Vesna_02 UI_Talent_S_Vesna_03 UI_Talent_S_Vesna_04 UI_Talent_S_Vodyanitsa_01 UI_Talent_S_Vodyanitsa_02 UI_Talent_S_Vodyanitsa_03 UI_Talent_S_Vodyanitsa_04 UI_Talent_S_Wanderer_01 UI_Talent_S_Wanderer_02 UI_Talent_S_Wanderer_03 UI_Talent_S_Wanderer_04 UI_Talent_S_Wriothesley_01 UI_Talent_S_Wriothesley_02 UI_Talent_S_Wriothesley_03 UI_Talent_S_Wriothesley_04 UI_Talent_S_Xiangling_01 UI_Talent_S_Xiangling_02 UI_Talent_S_Xiangling_03 UI_Talent_S_Xiangling_04 UI_Talent_S_Xiao_01 UI_Talent_S_Xiao_02 UI_Talent_S_Xiao_03 UI_Talent_S_Xiao_04 UI_Talent_S_Xilonen_01 UI_Talent_S_Xilonen_02 UI_Talent_S_Xilonen_03 UI_Talent_S_Xilonen_04 UI_Talent_S_Xingqiu_01 UI_Talent_S_Xingqiu_02 UI_Talent_S_Xingqiu_03 UI_Talent_S_Xingqiu_04 UI_Talent_S_Xinyan_01 UI_Talent_S_Xinyan_02 UI_Talent_S_Xinyan_03 UI_Talent_S_Xinyan_04 UI_Talent_S_Yae_01 UI_Talent_S_Yae_02 UI_Talent_S_Yae_03 UI_Talent_S_Yae_04 UI_Talent_S_Yaoyao_01 UI_Talent_S_Yaoyao_02 UI_Talent_S_Yaoyao_03 UI_Talent_S_Yaoyao_04 UI_Talent_S_Yelan_01 UI_Talent_S_Yelan_02 UI_Talent_S_Yelan_03 UI_Talent_S_Yelan_04 UI_Talent_S_Yoimiya_01 UI_Talent_S_Yoimiya_02 UI_Talent_S_Yoimiya_03 UI_Talent_S_Yoimiya_04 UI_Talent_S_Yunjin_01 UI_Talent_S_Yunjin_02 UI_Talent_S_Yunjin_03 UI_Talent_S_Yunjin_04 UI_Talent_S_Zhongli_01 UI_Talent_S_Zhongli_02 UI_Talent_S_Zhongli_03 UI_Talent_S_Zhongli_04 UI_Talent_S_Zibai_01 UI_Talent_S_Zibai_02 UI_Talent_S_Zibai_03 UI_Talent_S_Zibai_04 UI_Talent_U_Aino_01 UI_Talent_U_Aino_02 UI_Talent_U_Albedo_01 UI_Talent_U_Albedo_02 UI_Talent_U_Alhatham_01 UI_Talent_U_Alhatham_02 UI_Talent_U_Alyosha_01 UI_Talent_U_Alyosha_02 UI_Talent_U_Ambor_01 UI_Talent_U_Ambor_02 UI_Talent_U_Anastasya_01 UI_Talent_U_Anastasya_02 UI_Talent_U_Arlecchino_01 UI_Talent_U_Arlecchino_02 UI_Talent_U_Ayaka_01 UI_Talent_U_Ayaka_02 UI_Talent_U_Ayato_01 UI_Talent_U_Ayato_02 UI_Talent_U_Baizhuer_01 UI_Talent_U_Baizhuer_02 UI_Talent_U_Barbara_01 UI_Talent_U_Barbara_02 UI_Talent_U_Beidou_01 UI_Talent_U_Beidou_02 UI_Talent_U_Bennett_01 UI_Talent_U_Bennett_02 UI_Talent_U_Candace_01 UI_Talent_U_Candace_02 UI_Talent_U_Charlotte_01 UI_Talent_U_Charlotte_02 UI_Talent_U_Chasca_01 UI_Talent_U_Chasca_02 UI_Talent_U_Chevreuse_01 UI_Talent_U_Chevreuse_02 UI_Talent_U_Chiori_01 UI_Talent_U_Chiori_02 UI_Talent_U_Chongyun_01 UI_Talent_U_Chongyun_02 UI_Talent_U_Citlali_01 UI_Talent_U_Citlali_02 UI_Talent_U_Clorinde_01 UI_Talent_U_Clorinde_02 UI_Talent_U_Collei_01 UI_Talent_U_Collei_02 UI_Talent_U_Columbina_01 UI_Talent_U_Columbina_02 UI_Talent_U_Cyno_01 UI_Talent_U_Cyno_02 UI_Talent_U_Dahlia_01 UI_Talent_U_Dahlia_02 UI_Talent_U_Danica_01 UI_Talent_U_Danica_02 UI_Talent_U_Dehya_01 UI_Talent_U_Dehya_02 UI_Talent_U_Diluc_01 UI_Talent_U_Diluc_02 UI_Talent_U_Diona_01 UI_Talent_U_Diona_02 UI_Talent_U_Dori_01 UI_Talent_U_Dori_02 UI_Talent_U_Durin_01 UI_Talent_U_Durin_02 UI_Talent_U_Emilie_01 UI_Talent_U_Emilie_02 UI_Talent_U_Escoffier_01 UI_Talent_U_Escoffier_02 UI_Talent_U_Eula_01 UI_Talent_U_Eula_02 UI_Talent_U_Faruzan_01 UI_Talent_U_Faruzan_02 UI_Talent_U_Feiyan_01 UI_Talent_U_Feiyan_02 UI_Talent_U_Fischl_01 UI_Talent_U_Fischl_02 UI_Talent_U_Flins_01 UI_Talent_U_Flins_02 UI_Talent_U_Freminet_01 UI_Talent_U_Freminet_02 UI_Talent_U_Furina_01 UI_Talent_U_Furina_02 UI_Talent_U_Gaming_01 UI_Talent_U_Gaming_02 UI_Talent_U_Ganyu_01 UI_Talent_U_Ganyu_02 UI_Talent_U_Gorou_01 UI_Talent_U_Gorou_02 UI_Talent_U_Heizo_01 UI_Talent_U_Heizo_02 UI_Talent_U_Hutao_01 UI_Talent_U_Hutao_02 UI_Talent_U_Iansan_01 UI_Talent_U_Iansan_02 UI_Talent_U_Ifa_01 UI_Talent_U_Ifa_02 UI_Talent_U_Illuga_01 UI_Talent_U_Illuga_02 UI_Talent_U_Ineffa_01 UI_Talent_U_Ineffa_02 UI_Talent_U_Itto_01 UI_Talent_U_Itto_02 UI_Talent_U_Jahoda_01 UI_Talent_U_Jahoda_02 UI_Talent_U_Kachina_01 UI_Talent_U_Kachina_02 UI_Talent_U_Kaeya_01 UI_Talent_U_Kaeya_02 UI_Talent_U_Kaveh_01 UI_Talent_U_Kaveh_02 UI_Talent_U_Kazuha_01 UI_Talent_U_Kazuha_02 UI_Talent_U_Keqing_01 UI_Talent_U_Keqing_02 UI_Talent_U_Kinich_01 UI_Talent_U_Kinich_02 UI_Talent_U_Klee_01 UI_Talent_U_Klee_02 UI_Talent_U_Kokomi_01 UI_Talent_U_Kokomi_02 UI_Talent_U_Lanyan_01 UI_Talent_U_Lanyan_02 UI_Talent_U_Lauma_01 UI_Talent_U_Lauma_02 UI_Talent_U_Layla_01 UI_Talent_U_Layla_02 UI_Talent_U_Linette_01 UI_Talent_U_Linette_02 UI_Talent_U_Liney_01 UI_Talent_U_Liney_02 UI_Talent_U_Linnea_01 UI_Talent_U_Linnea_02 UI_Talent_U_Lisa_01 UI_Talent_U_Lisa_02 UI_Talent_U_Liuyun_01 UI_Talent_U_Liuyun_02 UI_Talent_U_Lohen_01 UI_Talent_U_Lohen_02 UI_Talent_U_MarionetteNew_01 UI_Talent_U_MarionetteNew_02 UI_Talent_U_Mavuika_01 UI_Talent_U_Mavuika_02 UI_Talent_U_Mika_01 UI_Talent_U_Mika_02 UI_Talent_U_Mitya_01 UI_Talent_U_Mitya_02 UI_Talent_U_Mizuki_01 UI_Talent_U_Mizuki_02 UI_Talent_U_Momoka_01 UI_Talent_U_Momoka_02 UI_Talent_U_Mona_01 UI_Talent_U_Mona_02 UI_Talent_U_Mualani_01 UI_Talent_U_Mualani_02 UI_Talent_U_Nahida_01 UI_Talent_U_Nahida_02 UI_Talent_U_Navia_01 UI_Talent_U_Navia_02 UI_Talent_U_Nefer_01 UI_Talent_U_Nefer_02 UI_Talent_U_Neuvillette_01 UI_Talent_U_Neuvillette_02 UI_Talent_U_Nicole_01 UI_Talent_U_Nicole_02 UI_Talent_U_Nilou_01 UI_Talent_U_Nilou_02 UI_Talent_U_Ningguang_01 UI_Talent_U_Ningguang_02 UI_Talent_U_Noel_01 UI_Talent_U_Noel_02 UI_Talent_U_Odette_01 UI_Talent_U_Odette_02 UI_Talent_U_Olorun_01 UI_Talent_U_Olorun_02 UI_Talent_U_PlayerElectric_01 UI_Talent_U_PlayerElectric_02 UI_Talent_U_PlayerFire_01 UI_Talent_U_PlayerFire_02 UI_Talent_U_PlayerIce_01 UI_Talent_U_PlayerIce_02 UI_Talent_U_PlayerRock_01 UI_Talent_U_PlayerRock_02 UI_Talent_U_PlayerWater_01 UI_Talent_U_PlayerWater_02 UI_Talent_U_PlayerWind_01 UI_Talent_U_PlayerWind_02 UI_Talent_U_Prune_01 UI_Talent_U_Prune_02 UI_Talent_U_Qin_01 UI_Talent_U_Qin_02 UI_Talent_U_Qiqi_01 UI_Talent_U_Qiqi_02 UI_Talent_U_Razor_01 UI_Talent_U_Razor_02 UI_Talent_U_Rosaria_01 UI_Talent_U_Rosaria_02 UI_Talent_U_Sara_01 UI_Talent_U_Sara_02 UI_Talent_U_Sayu_01 UI_Talent_U_Sayu_02 UI_Talent_U_Sethos_01 UI_Talent_U_Sethos_02 UI_Talent_U_Shenhe_01 UI_Talent_U_Shenhe_02 UI_Talent_U_Shinobu_01 UI_Talent_U_Shinobu_02 UI_Talent_U_Shougun_01 UI_Talent_U_Shougun_02 UI_Talent_U_Sigewinne_01 UI_Talent_U_Sigewinne_02 UI_Talent_U_SkirkNew_01 UI_Talent_U_SkirkNew_02 UI_Talent_U_Sucrose_01 UI_Talent_U_Sucrose_02 UI_Talent_U_Tartaglia_01 UI_Talent_U_Tartaglia_02 UI_Talent_U_Tighnari_01 UI_Talent_U_Tighnari_02 UI_Talent_U_Tohma_01 UI_Talent_U_Tohma_02 UI_Talent_U_Valeriy_01 UI_Talent_U_Valeriy_02 UI_Talent_U_Varesa_01 UI_Talent_U_Varesa_02 UI_Talent_U_Varka_01 UI_Talent_U_Varka_02 UI_Talent_U_Venti_01 UI_Talent_U_Venti_02 UI_Talent_U_Vesna_01 UI_Talent_U_Vesna_02 UI_Talent_U_Vodyanitsa_01 UI_Talent_U_Vodyanitsa_02 UI_Talent_U_Wanderer_01 UI_Talent_U_Wanderer_02 UI_Talent_U_Wriothesley_01 UI_Talent_U_Wriothesley_02 UI_Talent_U_Xiangling_01 UI_Talent_U_Xiangling_02 UI_Talent_U_Xiao_01 UI_Talent_U_Xiao_02 UI_Talent_U_Xilonen_01 UI_Talent_U_Xilonen_02 UI_Talent_U_Xingqiu_01 UI_Talent_U_Xingqiu_02 UI_Talent_U_Xinyan_01 UI_Talent_U_Xinyan_02 UI_Talent_U_Yae_01 UI_Talent_U_Yae_02 UI_Talent_U_Yaoyao_01 UI_Talent_U_Yaoyao_02 UI_Talent_U_Yelan_01 UI_Talent_U_Yelan_02 UI_Talent_U_Yoimiya_01 UI_Talent_U_Yoimiya_02 UI_Talent_U_Yunjin_01 UI_Talent_U_Yunjin_02 UI_Talent_U_Zhongli_01 UI_Talent_U_Zhongli_02 UI_Talent_U_Zibai_01 UI_Talent_U_Zibai_02'.split(' '));
export function cardSkillImage(source) {
  const name = isGameAsset(source) ? source.split('/').pop().replace(/\.[^.]+$/, '') : '';
  return localCardSkills.has(name) ? new URL('../assets/game/' + name + '.webp', import.meta.url).href : gameImage(source);
}

function asset(source, className) {
  const compact = !isGameAsset(source) ? source : className === 'card-artifact-icon' ? gameImage(source) : cardSkillImage(source);
  const preferred = className === 'card-artifact-icon' ? source : compact;
  const alternate = className === 'card-artifact-icon' ? compact : source;
  const fallback = preferred !== alternate ? ` data-game-icon-fallback="${cardText(alternate)}"` : '';
  return isGameAsset(source)
    ? `<img draggable="false" class="${className}" data-fallback${fallback} src="${cardText(preferred)}" alt="" referrerpolicy="no-referrer">`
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

export function weaponCardStatChips({base, secondary, secondaryLabel} = {}) {
  const values = [
    base == null ? null : ['Base ATK','ATK',base],
    secondary == null || !secondaryLabel ? null : [secondaryLabel,secondaryLabel,secondary],
  ].filter(Boolean);
  return values.map(([label, glyph, value]) => `<span class="card-weapon-stat" title="${cardText(label)}">${statGlyph(glyph)}<span class="card-stat-label">${cardText(label)}: </span>${cardText(displayStat(value))}</span>`).join('');
}

function statList(entries, className, iconsOnly = false) {
  return `<dl class="${className}">${entries.map(([label, value]) => `<div><dt${iconsOnly ? ' title="'+cardText(label)+'"' : ''}>${statGlyph(label)}${iconsOnly ? '<span class="card-stat-label">'+cardText(label)+'</span>' : cardText(label)}</dt><dd>${cardText(displayStat(value))}</dd></div>`).join('')}</dl>`;
}

function mainStatLine(mainStat) {
  const pair=typeof mainStat==='string' && mainStat.match(/^(.+?)\s+([+-]?\d[\d,.]*(?:\s?%)?)$/);
  if(!pair)return cardText(mainStat ?? 'Main stat unavailable');
  const [, label, value]=pair;
  return `<span class="card-artifact-value" title="${cardText(label)}">${statGlyph(label)}<span class="card-stat-label">${cardText(label)}: </span>${cardText(value)}</span>`;
}

function dateOnly(value) {
  return Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : '—';
}

// Keep the badges available without fetching constellation data while disabled.
export const portraitConstellationBadgesEnabled = false;

export function characterSelector(builds, selected, { showPrivateBadges = false } = {}) {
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
      data-portrait-build="${cardText(build.id)}" data-portrait-label="${cardText(label)}"
      title="${cardText(description)}" aria-label="${cardText(description)}"${build.id === selected?.id ? ' aria-current="true"' : ''}>
      <span class="portrait-frame">${showcasePortrait(isGameAsset(build.portrait) ? build.portrait : build.artwork, 'selector-image')}${portraitConstellationBadgesEnabled ? `<span class="portrait-constellation" aria-hidden="true"${c ? '' : ' hidden'}>${c}</span>` : ''}${lock}</span><span>${cardText(label)}</span>
      ${saved ? `<small>${cardText(dateOnly(build.savedAt))}${build.public ? '' : ' · Private'}</small>` : `
      `}</a>`;
  };
  if (builds.some(build => build.id?.startsWith('s-'))) return [...builds].sort(sortByElement).map(render).join('');
  const current = builds.filter(build => build.current === true).sort(sortByElement);
  const archived = builds.filter(build => build.current !== true).sort(sortByElement);
  const divider = current.length && archived.length ? '<span class="showcase-character-divider" aria-hidden="true"></span>' : '';
  return current.map(render).join('') + divider + archived.map(render).join('');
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
  const showCv = settings?.showCv !== false;
  const hasCharacterMeta = Boolean(displayName || displayUid || showCv);
  const totalCvValue = `<strong class="card-total-cv-value" data-total-cv-rating="${totalCVRating(data.total)}">${data.total?.toFixed(1) ?? '—'}</strong>`;
  return `<div class="build-card-frame"><article class="personal-card" style="--card-accent:${data.accent};--card-shade:${data.shade};--card-base:${data.base}" aria-labelledby="${cardText(titleId)}">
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
        ${build.talents?.length ? `<div class="card-talents" aria-label="Talents">${build.talents.map(([name, baseLevel, src, index, bonus]) => {
          const level = Number.isInteger(baseLevel) && Number.isInteger(bonus) && bonus > 0 && baseLevel + bonus <= 20 ? baseLevel + bonus : baseLevel;
          return `<span class="card-skill" ${hover('talents',charId,{level,index,'talent-name':name,'talent-icon':src},name+' details') || `title="${cardText(name)}: level ${cardText(level)}"`}>${asset(src, 'card-icon')}<b>${cardText(level)}</b></span>`; }).join('')}</div>` : ''}
      ${hasCharacterMeta ? `<div class="card-character-meta">
        ${displayName ? `<span class="card-owner-name">${cardText(displayName)}</span>` : ''}
        ${displayUid ? `<span class="card-owner-uid">UID ${cardText(displayUid)}</span>` : ''}
        ${showCv ? `<span class="card-character-cv">${totalCvValue} CV</span>` :
          '<span class="card-character-cv card-cv-placeholder" aria-hidden="true"><strong>&nbsp;</strong> CV</span>'}
      </div>` : ''}
      </div>
    <div class="card-loadout" aria-label="Weapon and character stats">
      ${weapon ? `<div class="card-weapon" data-build-weapon="${cardText(weapon.itemId ?? '')}" data-build-weapon-level="${cardText(weapon.level ?? '')}" data-build-weapon-promote="${cardText(weapon.promote ?? '')}"${hover('weapons',weapon.itemId,{level:weapon.level,refinement:weapon.refinement,promote:weapon.promote},weapon.name+' details')}>
        <span class="card-weapon-art">${asset(weapon.icon, 'card-weapon-icon')}<span class="card-weapon-stars" data-weapon-stars hidden></span></span>
        <div class="card-weapon-info"><strong>${cardText(weapon.name)}</strong>
          <div class="card-weapon-values" data-weapon-values></div>
          <div class="card-weapon-tags">${weapon.refinement != null ? `<span>R${cardText(weapon.refinement)}</span>` : ''}${weapon.level != null ? `<span>Lv. ${cardText(weapon.level)}</span>` : ''}</div>
        </div></div>`
        : '<p class="card-unavailable">Weapon unavailable</p>'}
      ${stats.length ? statList(stats, stats.length > 11 ? 'card-stats card-stats-dense' : 'card-stats') : '<p class="card-unavailable">Stats unavailable</p>'}
    </div>
    <div class="card-equipment" aria-label="Artifacts">
      ${data.rows.map(({ slot, artifact, cv, rating }) => `<section class="card-artifact"${artifact?hover('artifact-piece',artifact.setId,{piece:JSON.stringify({name:artifact.name,slot,icon:artifact.icon,level:artifact.level,rarity:artifact.rarity,mainStat:artifact.mainStat,substats:artifact.substats,...(showCv ? {cv,rating} : {})})},slot+' artifact details'):''}${interactive&&artifact?'':` aria-label="${slot}"`}>${artifact ?
        `${asset(artifact.icon, 'card-artifact-icon')}
        <div class="card-artifact-body">
          <div class="card-artifact-top"><strong title="${cardText(artifact.name)}">${cardText(artifact.name)}</strong>
            </div>
          <div class="card-artifact-main">${mainStatLine(artifact.mainStat)}
            ${artifact.level != null ? `<span class="card-artifact-meta" title="Artifact level">+${cardText(artifact.level)}</span>` : ''}</div>
          ${artifact.substats?.length ? statList(artifact.substats, 'card-substats', true) : ''}
          ${!showCv || cv === null ? '<span class="card-artifact-cv card-cv-placeholder" aria-hidden="true">&nbsp;</span>' : `<span class="card-artifact-cv" data-rating="${cardText(rating)}" title="CV-based rating: ${cardText(rating)}">${cv.toFixed(1)}<span class="card-artifact-cv-label"> CV · ${rating}</span></span>`}</div>`
        : `<p class="card-unavailable">${slot} · No artifact reported</p>`}</section>`).join('')}
    </div>
    <span class="card-footer-brand"><img draggable="false" src="assets/leyra.svg" alt=""> Leyra.${isDevPreview(globalThis.location) || globalThis.document?.querySelector('[data-beta-brand]')?.hidden === false ? '<span class="card-beta-badge">Beta</span>' : ''}</span><footer class="personal-card-foot"><span>${stamp ? `Updated ${cardText(stamp)}` : 'leyra.org'}</span></footer>
  </article></div>${data.incomplete && build.playerId && !build.savedName ? `<p class="card-refresh-note">This snapshot is missing artifact values. <a href="#players/${encodeURIComponent(build.playerId)}">Refresh the player profile</a> to retrieve the latest showcase.</p>` : ''}`;
}

