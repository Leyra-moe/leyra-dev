// Downloads the current HoYoverse event banners from the calendar feed and stores
// small WebP copies in assets/event-covers/ (used by the Home "Ending soon" list).
// Run by .github/workflows/event-covers.yml; needs `sharp` installed.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const feedURL = 'https://api.ennead.cc/mihoyo/genshin/calendar?lang=en-us';
const dir = 'assets/event-covers';
const width = 240;
const pattern = /^https:\/\/sdk\.hoyoverse\.com\/upload\/ann\/[\w/.-]*?([\w.-]+)\.(?:png|webp|jpe?g)$/i;

const feed = await (await fetch(feedURL)).json();
const urls = new Map();
(function collect(value) {
  if (typeof value === 'string') {
    const match = pattern.exec(value.split('?')[0]);
    if (match) urls.set(match[1], value.split('?')[0]);
  } else if (value && typeof value === 'object') Object.values(value).forEach(collect);
})(feed);

await mkdir(dir, { recursive: true });
const existing = new Set((await readdir(dir)).filter(name => name.endsWith('.webp')));
let added = 0;
for (const [name, url] of urls) {
  const file = `${name}.webp`;
  if (existing.has(file)) continue;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const image = await sharp(Buffer.from(await response.arrayBuffer()))
      .resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    await writeFile(`${dir}/${file}`, image);
    added++;
  } catch (error) {
    console.warn(`Skipped ${url}: ${error.message}`);
  }
}
// Drop copies of banners that are no longer in the feed.
let removed = 0;
for (const file of existing) {
  if (!urls.has(file.replace(/\.webp$/, ''))) { await rm(`${dir}/${file}`); removed++; }
}
console.log(`Event covers: ${urls.size} in feed, ${added} added, ${removed} removed.`);
