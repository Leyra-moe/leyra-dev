import { compareVersions } from './event-calendar-archive.mjs?v=20261208.events-archive-upcoming';
const sources = ['info','notices'].map(type => `https://api.ennead.cc/mihoyo/genshin/news/${type}?lang=en-us`);
const newsKey = 'leyra.events.patch-news.v2';
export const patchNewsTtl = 30 * 60 * 1000;
const fallback = [
  { title: '"Hour of Ruin" Version 7.2 Update Details', url:'https://www.hoyolab.com/article/47306125', created_at:1793746805, banner:'https://upload-os-bbs.hoyolab.com/upload/2026/11/03/0/4fb6643771f39afd98e992be24db7c2a_1890517915922016676.jpeg' },
  { title: 'Version 7.2 Update Maintenance Preview', url:'https://www.hoyolab.com/article/47283828', created_at:1793589005, banner:'https://upload-os-bbs.hoyolab.com/upload/2026/10/29/0/8320fa8820ace261f98ca8e2caa97cfc_8201903188242373386.jpeg' },
  { title: 'Version 7.3 "The World She Loves" Trailer', url:'https://genshin.hoyoverse.com/en/news/detail/167646', created_at:1796388606, banner:'https://upload-os-bbs.hoyolab.com/upload/2026/12/04/0/a191483fa70d17eec90b5b126717d504_7270720308288436840.jpeg' },
  { title: 'Version 7.3 Event Calendar', url:'https://www.hoyolab.com/article/47665080', created_at:1796391003, banner:'https://upload-os-bbs.hoyolab.com/upload/2026/12/04/990d014ffc73d0ac2e206070ab37bfc3_5453680942087247774.jpg' },
  { title: 'Genshin Impact Version 7.3 Special Program Preview', url:'https://www.hoyolab.com/article/47629506', created_at:1796184002, banner:'https://upload-os-bbs.hoyolab.com/upload/2026/12/02/0/11a2083eed6c98ba458eb94b4223f5a9_3639366094075494541.jpeg' },
];
function newsImageURL(value) {
  try {
    const u = new URL(value);
    const path = /^\/upload\/(?:ann\/)?\d{4}\/\d{2}\/\d{2}\/(?:\d+\/)?[a-z0-9_-]+\.(?:jpe?g|png|webp)$/i;
    if (u.username || u.password || !path.test(u.pathname)) return '';
    if (u.origin === 'https://upload-os-bbs.hoyolab.com' || u.origin === 'https://sdk.hoyoverse.com')
      return u.origin + u.pathname;
  } catch {}
  return '';
}
function newsKind(title) {
  if (/\bTrailer\b/i.test(title)) return 'Trailer';
  if (/Special Program/i.test(title)) return 'Special program';
  if (/Event Calendar/i.test(title)) return 'Calendar';
  if (/Event Wishes/i.test(title)) return 'Event wishes';
  if (/Maintenance/i.test(title)) return 'Maintenance';
  if (/Known Issues/i.test(title)) return 'Known issues';
  if (/Update Details|Version Details/i.test(title)) return 'Patch notes';
  return 'Preview';
}
function officialURL(value) {
  try {
    const u = new URL(value);
    if (u.username || u.password) return '';
    if (u.origin === 'https://www.hoyolab.com' && /^\/article\/\d+$/.test(u.pathname) ||
        u.origin === 'https://genshin.hoyoverse.com' && /^\/(?:m\/)?en\/news\/detail\/\d+$/.test(u.pathname)) return u.origin + u.pathname;
  } catch {}
  return '';
}
export function normalizeNews(rows, now = Date.now()) {
  if (!Array.isArray(rows)) return [];
  const unique = new Map();
  const titles = new Set();
  for (const row of rows.slice(0,80)) {
    const name = typeof row?.title === 'string' ? row.title.trim() : '';
    const match = /\b(?:Version\s*|V)(\d{1,2}\.\d{1,2})\b/i.exec(name);
    if (!match || name.length > 200 ||
      !/Special Program|\bTrailer\b|\bEvents? (?:Overview|Preview|Calendar)\b|Update (?:Details|Maintenance Preview)|Known Issues & Update|Event Wishes (?:Notice|Announcement)|Version Details/i.test(name) ||
      /\b(?:leaks?|rumou?rs?|giveaway|discussion room)\b/i.test(name)) continue;
    const url = officialURL(row.url);
    const date = Number.isSafeInteger(row.created_at) ? row.created_at * 1000 : 0;
    const fingerprint = name.replace(/\s*\|\s*Genshin Impact$/i,'').toLowerCase();
    if (!url || date < 1e12 || date > now + 5*60*1000 || unique.has(url) || titles.has(fingerprint)) continue;
    titles.add(fingerprint);
    unique.set(url,{ name, version:match[1], url, date, kind:newsKind(name), cover:newsImageURL(row.banner) });
  }
  return [...unique.values()].sort((a,b)=>b.date-a.date);
}
export function groupNews(rows,currentVersion,now) {
  const officialCovers = new Map(normalizeNews(fallback,now).map(row=>[row.url,row.cover]));
  const entries = normalizeNews([...(rows ?? []), ...fallback],now).map(row =>
    row.cover ? row : { ...row, cover:officialCovers.get(row.url) ?? '' });
  const [major,minor] = currentVersion.split('.').map(Number);
  const immediate = new Set([`${major}.${minor+1}`,`${major+1}.0`]);
  const confirmedPreview = row => row.kind === 'Trailer' || row.kind === 'Calendar' ||
    row.kind === 'Patch notes' || (row.kind === 'Special program' && /recap|replay|highlights|summary/i.test(row.name));
  const upcoming = entries.filter(row=>immediate.has(row.version) && confirmedPreview(row))
    .map(row=>row.version).sort(compareVersions)[0];
  return [
    { title:'Current patch', version:currentVersion, entries:entries.filter(x=>x.version===currentVersion).slice(0,6) },
    { title:'Upcoming patch', version:upcoming, entries:entries.filter(x=>x.version===upcoming).slice(0,6) },
  ];
}
export function readPatchNews(storage, now = Date.now()) {
  try {
    const cached=JSON.parse(storage?.getItem(newsKey));
    if (cached?.savedAt <= now && now-cached.savedAt < 7*86400000 && Array.isArray(cached.rows)) return cached;
  } catch {}
  return null;
}
export async function fetchPatchNews(storage, signal, previous) {
  const results = await Promise.allSettled(sources.map(async url=>{
    const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if (!response.ok) throw new Error('News unavailable');
    const data=await response.json();
    if (!Array.isArray(data)) throw new Error('Invalid news feed');
    return data.slice(0,40);
  }));
  const ok=results.filter(item=>item.status==='fulfilled');
  if (!ok.length) throw new Error('News sources unavailable');
  const raw=ok.flatMap(item=>item.value).concat(previous?.rows ?? []).slice(0,80);
  const indexed=normalizeNews(raw).map(({name,url,date,cover})=>({ title:name,url,created_at:date/1000,banner:cover }));
  const snapshot={rows:indexed,savedAt:Date.now()};
  try { storage?.setItem(newsKey,JSON.stringify(snapshot)); } catch {}
  return snapshot;
}
