import { calendar, eventTiming } from './event-calendar-data.mjs?v=20261205.reward-event-art';
const phase70 = 'https://genshin.hoyoverse.com/en/news/detail/165904';
const phase71 = 'https://genshin.hoyoverse.com/en/news/detail/166666';
const coverRoot = 'https://upload-os-bbs.hoyolab.com/upload/';
const cover = file => coverRoot + file;
export const archivePatchCovers = {
  '7.0':cover('2026/08/11/0/bce0963941ee2f288f37d8153053d04c_6055301608089306545.jpeg'),
  '7.1':cover('2026/09/22/0/769afb257533e1e3fc075b3262ba0623_8479938435863502783.jpeg'),
  '7.2':cover('2026/11/03/0/4fb6643771f39afd98e992be24db7c2a_1890517915922016676.jpeg'),
};
const article = id => 'https://www.hoyolab.com/article/' + id;

// Earlier, manually verified entries available before archive snapshots began.
const archived = {
  '7.1': { title: 'A Rekviem for the Underworld', entries: [
    ['Tabletop Troupe: A Gathering on Adventure’s Eve', 'Sep 23 – Nov 3, 2026', 'https://www.hoyolab.com/article/46791577'],
    ['The Godforsaken Frostlands', 'Ended Nov 3, 2026', phase71, 'Limited-time exploration rewards'],
    ['Starlit Gala', 'Oct 1 – Nov 3, 2026', article(47163124), 'Miliastra Wonderland web event', cover('2026/10/22/0/d47ad0324dc8ed26abedecf9f175f487_4405781992155324744.jpeg')],
    ['Overflowing Favor', 'Oct 26 – Nov 2, 2026', article(47058278), 'Double Artifact rewards'],
    ['Predictive Victory Dynamics', 'Oct 12–20, 2026', article(47031716), '', cover('2026/10/09/5d6d4968b2e59e6f3346af687966bd28_4610351778224248686.jpg')],
    ['Anniversary Memories Album', 'Sep 28 – Oct 18, 2026', article(46863658), 'Web event', cover('2026/09/24/4a880707a0f74e8ff5d1e70a5ea58d29_7957990220660453419.jpg')],
    ['Resplendent Starlight', 'Oct 1–19, 2026', article(46771533), 'Daily login event', cover('2026/09/18/13731601c5ec188f8221e2179960f25d_6141209247962584870.jpg')],
  ] },
  '7.0': { title: 'Everwinter Without Mercy', entries: [
    ['Everwinter Without Mercy', 'Ended Sep 22, 2026', phase70, 'Limited-time Archon Quest rewards'],
    ['Overflowing Abundance', 'Sep 14–21, 2026', phase70, 'Double Talent and weapon material rewards'],
    ['Trial of the Bastion', 'Sep 7–17, 2026', phase70],
    ['Great Expeditionist Challenge', 'Aug 28 – Sep 14, 2026', phase70],
    ['Version 7.0 Discord Quest', 'Aug 12–19, 2026', 'https://genshin.hoyoverse.com/en/news/detail/165669', 'Participation period'],
    ['Miliastra Wonderland Stage Creation Guide', 'Aug 14 – Sep 20, 2026', article(46285173), 'Submission period', cover('2026/08/14/c4897eb1d5cfea2961ce2d97dec244bd_3034695040207453336.jpg')],
  ] },
};
export const compareVersions = (a,b) => {
  const [majorA,minorA] = a.split('.').map(Number);
  const [majorB,minorB] = b.split('.').map(Number);
  return majorA - majorB || minorA - minorB;
};
const versionPattern = /^\d{1,2}\.\d{1,2}$/;
const unversioned = 'other';
const timePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})?$/;
const names = { '7.2':'Hour of Ruin', '7.3':'The World She Loves' };
const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0,limit) : '';
const link = (value, hosts) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && hosts.includes(url.host) ? url.origin + url.pathname : '';
  } catch { return ''; }
};
const coverHosts = ['sdk.hoyoverse.com','upload-os-bbs.hoyolab.com','static.wikia.nocookie.net'];
const archiveImageName = /([\w.-]{1,180})\.(?:webp|jpe?g|png)$/i;
export function archiveCoverPath(version, rawSource) {
  if (!versionPattern.test(version) && version !== unversioned) return '';
  const source = /^assets\/event-art\/[\w-]+\.(?:webp|jpe?g|png)$/i.test(rawSource ?? '')
    ? rawSource : link(rawSource,coverHosts);
  const name = archiveImageName.exec(source)?.[1];
  if (!name) return '';
  // Include a stable source fingerprint to distinguish common CDN filenames.
  let hash = 2166136261;
  for (let i=0;i<source.length;i++) hash = Math.imul(hash ^ source.charCodeAt(i),16777619);
  return 'assets/event/' + version + '/' + name.slice(0,100) + '-' + (hash>>>0).toString(16).padStart(8,'0') + '.webp';
}

export function archiveCoverEntries(history, now = Date.now()) {
  const covers = [
    ...Object.entries(archivePatchCovers),
    ...Object.entries(archived).flatMap(([version,group]) => group.entries.map(entry => [version,entry[4]])),
    ...history.filter(row=>Date.parse(row.end)+13*3600000 <= now).map(row=>[row.version,row.cover]),
  ];
  const entries = new Map();
  for (const [version, rawSource] of covers) {
    const path = archiveCoverPath(version,rawSource);
    if (!path) continue;
    const source = rawSource.startsWith('assets/') ? rawSource : link(rawSource,coverHosts);
    if (source) entries.set(path,source);
  }
  return [...entries].map(([path,source])=>({path,source}));
}

function normalizeArchiveRow(row) {
  if (!row || !['banner','event'].includes(row.kind) || (!versionPattern.test(row.version) && row.version !== unversioned) ||
      !timePattern.test(row.end) || !Number.isFinite(Date.parse(row.end)) ||
      typeof row.id !== 'string' || !/^[\w-]{1,100}$/.test(row.id)) return null;
  const title = text(row.title,150);
  if (!title) return null;
  return {id:row.id,version:row.version,kind:row.kind,title,
    tag:text(row.tag,36),subtitle:text(row.subtitle,160),end:row.end,
    ...(Number.isSafeInteger(row.feedId) ? {feedId:row.feedId} : {}),
    source:link(row.source,['www.hoyolab.com','genshin.hoyoverse.com']),
    cover:(/\/assets\/event-art\/([\w-]+\.(?:webp|jpe?g|png))$/i.exec(row.cover ?? '')?.[1]
      ? 'assets/event-art/' + /\/assets\/event-art\/([\w-]+\.(?:webp|jpe?g|png))$/i.exec(row.cover)[1]
      : /^assets\/event-art\/[\w-]+\.(?:webp|jpe?g|png)$/i.test(row.cover ?? '') ? row.cover
      : link(row.cover,['sdk.hoyoverse.com','upload-os-bbs.hoyolab.com','static.wikia.nocookie.net'])),
    ...(row.asiaOnly ? {asiaOnly:true} : {})};
}

export function curatedArchiveRows(entries = calendar) {
  const phase = entries.find(item => item.kind === 'banner' && versionPattern.test(item.version));
  return entries.map(item => ({...item,version:item.version || phase?.version,
    end:item.end || (item.window ? phase?.end : undefined)}));
}

export function archiveFeedRows(entries) {
  const phases = entries.filter(row=>row.kind === 'banner' && versionPattern.test(row.version))
    .map(row=>({version:row.version,start:Date.parse(row.start),end:Date.parse(row.end)}));
  const curated = curatedArchiveRows();
  return entries.map(row=>{
    if (versionPattern.test(row.version)) return row;
    const match = curated.find(item=>item.kind === row.kind && item.feedId === row.feedId);
    if (match?.version) return {...row,version:match.version};
    const start = Date.parse(row.start), end = Date.parse(row.end);
    const phase = phases.find(p=>start >= p.start && start < p.end) ??
      phases.find(p=>start < p.end && end > p.start);
    return {...row,version:phase?.version ?? unversioned};
  });
}

export function mergeEventHistory(earlier, incoming = []) {
  const records = new Map();
  const identity = row => [row.kind,row.feedId === undefined ? row.id : 'feed-' + row.feedId].join(':');
  const rows = [...earlier,...incoming].map(normalizeArchiveRow).filter(Boolean);
  const known = new Set(rows.filter(row=>row.version !== unversioned).map(identity));
  for (const row of rows) {
    const id = identity(row);
    if (row.version === unversioned && known.has(id)) continue;
    const key = row.version + ':' + id;
    const before = records.get(key);
    if (!before || !row.asiaOnly || before.asiaOnly) records.set(key,{
      ...row,cover:row.cover || before?.cover || '',subtitle:row.subtitle || before?.subtitle || '',
    });
  }
  return [...records.values()].sort((a,b)=>a.end.localeCompare(b.end) || a.id.localeCompare(b.id));
}

export function buildArchives(currentVersion, now, server, regionDate, history = [], feed = []) {
  const groups = new Map();
  for (const [version, group] of Object.entries(archived)) {
    if (compareVersions(version,currentVersion) < 0) groups.set(version,{...group,entries:[...group.entries]});
  }
  const dated = mergeEventHistory(history,[...archiveFeedRows(feed),...curatedArchiveRows()]);
  for (const row of dated.reverse()) {
    if (row.version !== unversioned && compareVersions(row.version,currentVersion) > 0) continue;
    // Feed dates are only confirmed on Asia. Keep entries in the archive for every
    // visitor, but wait until they are over on every game server before doing so.
    const timing = eventTiming(row,server,row.asiaOnly ? now-13*3600000 : now);
    if (timing.state !== 'ended') continue;
    const group = groups.get(row.version) ?? {title:row.version === unversioned ? 'Other recorded events' : names[row.version] ?? 'Version '+row.version,entries:[]};
    const date = 'Ended ' + regionDate(timing.target) + (row.asiaOnly ? ' · Asia schedule' : '');
    if (group.entries.some(item => item[0] === row.title && (row.version in archived || item[1] === date))) continue;
    group.entries.push([row.title,date,row.source,row.subtitle,row.cover,row.kind === 'banner' ? row.tag : 'Ended']);
    groups.set(row.version,group);
  }
  return [...groups].sort(([a],[b])=>a === unversioned ? 1 : b === unversioned ? -1 : compareVersions(b,a)).map(([version,group])=>({version,...group}));
}

export async function fetchArchiveHistory(signal, fetcher = fetch) {
  const bundled = new URL('../assets/event-archive/history.json', import.meta.url);
  // A scheduled bot commit does not republish branch-based GitHub Pages. On Dev
  // read the durable journal directly, with the deployed snapshot as fallback.
  const urls = ['leyra-moe.github.io', 'leyra-org.github.io'].includes(bundled.hostname)
    ? ['https://raw.githubusercontent.com/Leyra-moe/leyra-dev/main/assets/event-archive/history.json', bundled]
    : [bundled];
  for (const url of urls) {
    try {
      const response = await fetcher(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
      if (!response.ok) continue;
      const rows = await response.json();
      if (Array.isArray(rows)) return mergeEventHistory(rows);
    } catch (error) {
      if (signal?.aborted) throw error;
    }
  }
  throw new Error('Saved history could not be loaded.');
}
