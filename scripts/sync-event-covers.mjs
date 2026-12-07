// Downloads the current HoYoverse event banners from the calendar feed and stores
// small WebP copies in assets/event-covers/: <name>.webp (240 px, Home "Ending soon")
// and <name>-720.webp (720 px, Events page cards).
// Run by .github/workflows/event-covers.yml; needs `sharp` installed.
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const feedURL = 'https://api.ennead.cc/mihoyo/genshin/calendar?lang=en-us';
const dir = 'assets/event-covers';
const sizes = [['', 240, 78], ['-720', 720, 74]];
const pattern = /^https:\/\/sdk\.hoyoverse\.com\/upload\/ann\/[\w/.-]*?([\w.-]+)\.(?:png|webp|jpe?g)$/i;

const feed = await (await fetch(feedURL)).json();
const urls = new Map();
(function collect(value) {
  if (typeof value === 'string') {
    const match = pattern.exec(value.split('?')[0]);
    if (match) urls.set(match[1], value.split('?')[0]);
  } else if (value && typeof value === 'object') Object.values(value).forEach(collect);
})(feed);

// Most banners are listed in the site's own calendar data (artRoot + path).
const calendarData = await readFile('js/event-calendar-data.mjs', 'utf8');
const artRoot = /const artRoot = "([^"]+)"/.exec(calendarData)?.[1] ?? '';
for (const [, path] of calendarData.matchAll(/artRoot \+ '([^']+)'/g)) {
  const match = pattern.exec(artRoot + path);
  if (match) urls.set(match[1], artRoot + path);
}

await mkdir(dir, { recursive: true });
const existing = new Set((await readdir(dir)).filter(name => name.endsWith('.webp')));
let added = 0;
for (const [name, url] of urls) {
  const missing = sizes.filter(([suffix]) => !existing.has(`${name}${suffix}.webp`));
  if (!missing.length) continue;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const source = Buffer.from(await response.arrayBuffer());
    for (const [suffix, width, quality] of missing) {
      const image = await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();
      await writeFile(`${dir}/${name}${suffix}.webp`, image);
      added++;
    }
  } catch (error) {
    console.warn(`Skipped ${url}: ${error.message}`);
  }
}
// Drop copies of banners that are no longer in the feed.
let removed = 0;
for (const file of existing) {
  if (!urls.has(file.replace(/(?:-720)?\.webp$/, ''))) { await rm(`${dir}/${file}`); removed++; }
}
console.log(`Event covers: ${urls.size} in feed, ${added} added, ${removed} removed.`);
