import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { plannerMaterialIconOverrides, plannerPortraitOverrides } from '../js/material-planner-art.mjs';

const [packageDirectory, avatarsPath, expPath, output] = process.argv.slice(2);
const require = createRequire(resolve(packageDirectory, 'package.json'));
const library = require('genshin-db');
const { version } = require('genshin-db/package.json');
const avatars = JSON.parse(await readFile(avatarsPath, 'utf8'));
const curve = JSON.parse(await readFile(expPath, 'utf8'));
const exp = Array.from({ length: 89 }, (_, index) => {
  const amount = curve.find(row => row.level === index + 1)?.exp;
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount % 5 !== 0) throw new Error('Invalid character EXP curve.');
  return amount;
});
const options = { matchCategories: true, verboseCategories: true, resultLanguage: 'English' };
const materials = {};
const icons = {};
const materialCatalogue = new Map(library.materials("names", options).map(item => [String(item.id), item]));
const characters = [];
const elements = { Fire: 'Pyro', Water: 'Hydro', Ice: 'Cryo', Electric: 'Electro',
  Wind: 'Anemo', Rock: 'Geo', Grass: 'Dendro' };

for (const character of library.characters('names', options)) {
  const ascension = {};
  for (const [key, items] of Object.entries(character.costs ?? {})) {
    if (!/^ascend[1-6]$/.test(key) || !Array.isArray(items)) continue;
    ascension[key.slice(-1)] = items.map(({ id, name, count }) => {
      if (typeof name === 'string' && name) {
        materials[id] = name;
        const item = materialCatalogue.get(String(id));
        const icon = String(item?.id) === String(id) ? item.images?.filename_icon : null;
        if (icon || plannerMaterialIconOverrides[id]) icons[id] = icon || plannerMaterialIconOverrides[id];
      }
      return [String(id), count];
    });
  }
  const id = String(character.id);
  characters.push({ id: 'c-' + id, name: character.name, portrait: character.images?.filename_icon || plannerPortraitOverrides['c-' + id], ascension });
  if (id === '10000005' || id === '10000007') {
    for (const [key, avatar] of Object.entries(avatars)) {
      if (!key.startsWith(id + '-') || !elements[avatar.Element]) continue;
      characters.push({ id: 'c-' + key, name: character.name + ' (' + elements[avatar.Element] + ')', portrait: character.images?.filename_icon, ascension });
    }
  }
}
characters.sort((a, b) => a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id));
const rows = characters.map(row => '    ' + JSON.stringify(row)).join(',\n');
await writeFile(output, '{\n' +
  '  "sourceVersion": ' + JSON.stringify(version) + ',\n' +
  '  "exp": ' + JSON.stringify(exp) + ',\n' +
  '  "materials": ' + JSON.stringify(materials) + ',\n' +
  '  "icons": ' + JSON.stringify(icons) + ',\n' +
  '  "characters": [\n' + rows + '\n  ]\n}\n');
