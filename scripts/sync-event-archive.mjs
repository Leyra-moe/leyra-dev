import { access, readFile, mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { archiveCoverEntries, archiveFeedRows, curatedArchiveRows, mergeEventHistory } from '../js/event-calendar-archive.mjs';
import { feedURL, parseCalendarFeed } from '../js/event-calendar-feed.mjs';

const file = new URL('../assets/event-archive/history.json', import.meta.url);
let earlier = [];
try {
  earlier = JSON.parse(await readFile(file,'utf8'));
  if (!Array.isArray(earlier)) throw new Error('Invalid archive file');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
let feed = [];
try {
  const snapshot = process.argv[2] ? JSON.parse(await readFile(process.argv[2],'utf8')) : await (async () => {
    const response = await fetch(feedURL,{signal:AbortSignal.timeout(20000),redirect:'error'});
    if (!response.ok) throw new Error('HTTP '+response.status);
    return response.json();
  })();
  feed = archiveFeedRows(parseCalendarFeed(snapshot));
} catch (error) {
  if (process.argv[2]) throw error;
  console.warn('Calendar feed unavailable; keeping the saved archive:',error.message);
}
const rows = mergeEventHistory(earlier,[...feed,...curatedArchiveRows()]);
await mkdir(new URL('.',file),{recursive:true});
await writeFile(file,JSON.stringify(rows,null,2)+'\n');
console.log(rows.length+' dated events and banners recorded.');

const maxBytes = 12 * 1024 * 1024;
async function readImage(source) {
  if (source.startsWith('assets/event-art/')) return readFile(new URL('../' + source, import.meta.url));
  const result = await fetch(source, {signal:AbortSignal.timeout(18000), redirect:'error'});
  if (!result.ok || !result.body) throw new Error('HTTP ' + result.status);
  if (Number(result.headers.get('content-length')) > maxBytes) {
    await result.body.cancel();
    throw new Error('Image exceeds size limit');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of result.body) {
    size += chunk.length;
    if (size > maxBytes) throw new Error('Image exceeds size limit');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks,size);
}
// Start preserving public artwork at the recorded end instead of waiting for
// the last region. The site's archive still controls when entries appear.
const pending = archiveCoverEntries(rows, Date.now()+13*3600000);
let made = 0, existing = 0, unavailable = 0;
async function saveCover({path, source}) {
  const target = new URL('../' + path, import.meta.url);
  try { await access(target); existing++; return; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  try {
    const input = await readImage(source);
    if (input.length > maxBytes) throw new Error('Image exceeds size limit');
    const pipeline = sharp(input,{limitInputPixels:32000000});
    const {format} = await pipeline.metadata();
    if (!['png','jpeg','webp'].includes(format)) throw new Error('Unsupported image type');
    const image = await pipeline.rotate().resize({width:960,height:600,fit:'inside',withoutEnlargement:true})
      .webp({quality:79}).toBuffer();
    await mkdir(new URL('.',target),{recursive:true});
    await writeFile(target,image,{flag:'wx'});
    made++;
  } catch (error) {
    unavailable++;
    console.warn('Archive cover unavailable:',path,error.message);
  }
}
for (let i=0;i<pending.length;i+=4) await Promise.all(pending.slice(i,i+4).map(saveCover));
console.log('Archive covers: ' + made + ' saved, ' + existing + ' already stored, ' + unavailable + ' unavailable.');
