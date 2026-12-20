// Stores small WebP copies of the in-game enemy icons used by the Spiral Abyss guide in assets/abyss/.
// Source: Project Amber (gi.yatta.moe), which serves the game's UI_MonsterIcon files.
// Run by .github/workflows/asset-sync.yml; needs `sharp` installed. Existing copies are kept.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const source = 'https://gi.yatta.moe/assets/UI/monster/';
const dir = 'assets/abyss';
export const monsterIcons = [
  'UI_MonsterIcon_Chimera_Manticore',
  'UI_MonsterIcon_Zharptitsa_02',
  'UI_MonsterIcon_Drake_Primo_Rock',
  'UI_MonsterIcon_Watcher_Primo_01',
  'UI_MonsterIcon_Volkodlak_Greyhound',
];

await mkdir(dir, { recursive: true });
const have = new Set((await readdir(dir)).map(file => file.replace(/\.webp$/, '')));
for (const name of monsterIcons) {
  if (have.has(name)) continue;
  try {
    const response = await fetch(source + name + '.png');
    if (!response.ok) { console.warn('Skipped', name, response.status); continue; }
    const image = await sharp(Buffer.from(await response.arrayBuffer())).resize(128, 128, { fit: 'cover' }).webp({ quality: 86 }).toBuffer();
    await writeFile(`${dir}/${name}.webp`, image);
    console.log('Saved', name);
  } catch (error) { console.warn('Skipped', name, error.message); }
}
