import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { localTalentIconName, talentIconName, talentKey } from '../js/guide-talent-icons.mjs';
import { localGameIcons } from '../js/local-game-icons.mjs';

const shard = id => JSON.parse(gunzipSync(readFileSync(new URL(`../assets/data/game-details/5.2.15/characters/${id % 16}.json.gz`, import.meta.url))).toString());
const character = id => shard(id).items[String(id)];

test('priority labels map to the combat talent keys', () => {
  assert.equal(talentKey('Normal Attack'), 'combat1');
  assert.equal(talentKey(' elemental  skill '), 'combat2');
  assert.equal(talentKey('Elemental Burst'), 'combat3');
  assert.equal(talentKey('Character Level 90'), '');
});

test('Zibai uses her own Skill and Burst icons', () => {
  const zibai = character(10000126);
  assert.equal(talentIconName(zibai, 'Elemental Skill'), 'Skill_S_Zibai_01');
  assert.equal(talentIconName(zibai, 'Elemental Burst'), 'Skill_E_Zibai_01_HD');
  assert.equal(talentIconName(zibai, 'Normal Attack'), 'Skill_A_01');
});

test('icons follow talent keys, not list position, for characters with extra talents', () => {
  // Ayaka and Mona list an alternate sprint, Ororon an extra jump, before their Burst.
  assert.equal(talentIconName(character(10000002), 'Elemental Burst'), 'Skill_E_Ayaka_HD');
  assert.equal(talentIconName(character(10000041), 'Elemental Burst'), 'Skill_E_Mona_01_HD');
  assert.equal(talentIconName(character(10000105), 'Elemental Burst'), 'Skill_E_Olorun_01_HD');
});

test('missing or unexpected data gives no icon instead of a guess', () => {
  assert.equal(talentIconName(undefined, 'Elemental Skill'), '');
  assert.equal(talentIconName({ detail: { talents: [] } }, 'Elemental Skill'), '');
  assert.equal(talentIconName({ detail: { talents: [{ key: 'combat2', icon: 'https://evil.example/x.png' }] } }, 'Elemental Skill'), '');
  assert.equal(talentIconName({ detail: { talents: [{ key: 'combat2', icon: 'Skill_S_Test_01' }] } }, 'Constellations'), '');
});

test('the guide drops a failed talent icon and keeps the label', () => {
  const source = readFileSync(new URL('../js/guides.mjs', import.meta.url), 'utf8');
  assert.match(source, /talentIconName\(archiveCharacter, item\)/);
  assert.match(source, /img\[data-talent-icon\][\s\S]{0,400}classList\.add\('is-plain'\); image\.parentElement\?\.remove\(\)/);
  assert.doesNotMatch(source.match(/const talentStep = [\s\S]*?\n  };/)[0], /data-fallback/);
});

test('the Guide hub keeps its category cards outside the hero', () => {
  const source = readFileSync(new URL('../js/guides.mjs', import.meta.url), 'utf8');
  const hub = source.slice(source.indexOf('export async function showGuidesHome'), source.indexOf('async function showCharacterGuides'));
  assert.match(hub, /characters: 'home\/zibai-artwork\.webp'/);
  const hero = hub.indexOf('<section class="guides-hero guide-hub-hero"');
  const heroEnd = hub.indexOf('</section>', hero);
  assert.ok(hero > 0 && heroEnd > hero && hub.indexOf('<section class="guide-category-grid"') > heroEnd);
  assert.match(hub, /category\('characters', 'Character Guides', [^\n]*, characterPath\)/);
  assert.match(hub, /category\('onslaught', 'Stygian Onslaught', [^\n]*', route\('stygian-onslaught', params\)\)\}/);
  assert.match(hub, /category\('abyss', 'Spiral Abyss', [^\n]*', route\('spiral-abyss', params\)\)\}/);
});

test('local copies are used where they exist, including the standard copy of an _HD burst icon', () => {
  const has = name => localGameIcons.has(name);
  assert.equal(localTalentIconName('Skill_E_Zibai_01_HD', has), localGameIcons.has('Skill_E_Zibai_01_HD') ? 'Skill_E_Zibai_01_HD' : 'Skill_E_Zibai_01');
  assert.equal(localTalentIconName('Skill_S_Zibai_01', has), 'Skill_S_Zibai_01');
  assert.equal(localTalentIconName('Skill_E_Nobody_01_HD', () => false), 'Skill_E_Nobody_01_HD');
  assert.equal(localTalentIconName('', has), '');
});

test('the newest-guides shelf only exists on the hub, not in the Studio', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../js/guides.mjs', import.meta.url), 'utf8');
  assert.equal(source.split('A short shelf of the newest guides').length, 2);
  assert.equal(source.split('[data-guide-latest]').length, 2);
});

test('constellation icons and names come from the character data by key', async () => {
  const { constellationInfo } = await import('../js/guide-talent-icons.mjs');
  const character = { detail: { constellations: [
    { key: 'c2', name: 'Second', icon: 'UI_Talent_S_Zibai_02' },
    { key: 'c1', name: 'First', icon: '/ui/UI_Talent_S_Zibai_01.png' },
  ] } };
  assert.deepEqual(constellationInfo(character, 'C1'), { name: 'First', icon: 'UI_Talent_S_Zibai_01' });
  assert.deepEqual(constellationInfo(character, 'C2'), { name: 'Second', icon: 'UI_Talent_S_Zibai_02' });
  assert.deepEqual(constellationInfo(character, 'C6'), { name: '', icon: '' });
  assert.deepEqual(constellationInfo({}, 'C1'), { name: '', icon: '' });
  assert.deepEqual(constellationInfo({ detail: { constellations: [{ key: 'c1', icon: 'x"><script>' }] } }, 'C1'), { name: '', icon: '' });
});

test('rotation shorthand becomes keys only for standalone N1-N9, E and Q', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../js/guides.mjs', import.meta.url), 'utf8');
  const pattern = /const rotationToken = (\/.+\/g);/.exec(source)?.[1];
  assert.ok(pattern);
  const token = eval(pattern);
  const keys = text => [...text.matchAll(token)].map(match => match[2]);
  assert.deepEqual(keys('C0: E, then 4× (N4 E). Replace an N4 with N1 Q.'), ['E', 'N4', 'E', 'N4', 'N1', 'Q']);
  assert.deepEqual(keys('Elemental Energy Quick NA Echo E2 Q-swap'), ['Q']);
});

test('every home menu icon has a small local copy', async () => {
  const { readFile, access } = await import('node:fs/promises');
  const source = await readFile(new URL('../js/home.mjs', import.meta.url), 'utf8');
  const block = source.slice(source.indexOf('const exploreGroups = ['), source.indexOf('];', source.indexOf('const exploreGroups = [')));
  const arts = [...block.matchAll(/'(assets\/[^']+\.webp)'\]/g)].map(match => match[1].split('/').pop());
  assert.ok(arts.length >= 7);
  for (const name of arts) await access(new URL('../assets/home/thumbs/' + name, import.meta.url));
  assert.match(source, /href="#guides"/); // Guides have their own section on Home.
});
