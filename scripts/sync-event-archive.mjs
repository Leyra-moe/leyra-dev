import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { archiveFeedRows, curatedArchiveRows, mergeEventHistory } from '../js/event-calendar-archive.mjs';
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
