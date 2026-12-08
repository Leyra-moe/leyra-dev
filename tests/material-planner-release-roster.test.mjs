import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { gameAsset, gameImage } from '../js/game.mjs';
import { plannerCharacterMatches } from '../js/material-planner-characters.mjs';
import { localPlannerMaterialIcon, plannerMaterialIconOverrides, plannerPortraitOverrides } from '../js/material-planner-art.mjs';

const file = path => new URL('../' + path, import.meta.url);
const catalogue = JSON.parse(readFileSync(file('assets/data/material-planner.json'), 'utf8'));
const talents = JSON.parse(readFileSync(file('assets/data/material-planner-talents.json'), 'utf8'));

test('7.2 Calculator roster includes Mitya and Valeriy with ascension, talents and local portraits', () => {
  for (const [id, name] of [['c-10000136', 'Mitya'], ['c-10000137', 'Valeriy']]) {
    const character = catalogue.characters.find(row => row.id === id);
    assert.ok(character);
    assert.equal(character.name, name);
    assert.equal(character.portrait, plannerPortraitOverrides[id]);
    const portrait = gameImage(gameAsset(character.portrait));
    assert.ok(portrait.endsWith(`/assets/game/UI_AvatarIcon_${name}.webp`));
    assert.ok(existsSync(new URL(portrait)));
    assert.equal(Object.keys(character.ascension).length, 6);
    assert.equal(talents.schedules[talents.byCharacter[id][0]].length, 9);
    assert.ok(plannerCharacterMatches(character, name));
  }
  const valeriy = catalogue.characters.find(row => row.id === 'c-10000137');
  assert.ok(plannerCharacterMatches(valeriy, 'Valerie'));
  assert.ok(!plannerCharacterMatches(valeriy, 'Mitya'));
});

test('all ascension materials have a validated icon asset name, including the three 7.2 additions', () => {
  for (const [id, name] of Object.entries(plannerMaterialIconOverrides)) {
    assert.equal(catalogue.icons[id], name);
    assert.ok(existsSync(new URL(localPlannerMaterialIcon(name))));
    assert.equal(gameAsset(name), `https://enka.network/ui/UI_ItemIcon_${id}.png`);
  }
  for (const id of Object.keys(catalogue.materials)) assert.ok(gameAsset(catalogue.icons[id]), `Missing icon for ${id}`);
});
