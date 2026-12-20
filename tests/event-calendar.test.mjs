import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendar, calendarTime, eventTiming, timeLeft } from '../js/event-calendar-data.mjs';
import { calendarVisibleOnServer, mergeCalendar, parseCalendarFeed, wishWeaponRoster } from '../js/event-calendar-feed.mjs';
import { eventCardHTML, wishRosterHTML } from '../js/event-calendar.mjs';

const find = id => calendar.find(entry => entry.id === id);
test('official Phase II checks the selected fixed server clock, not device/DST', () => {
  const end = find('zibai').end;
  assert.equal(new Date(calendarTime(end,'europe')).toISOString(), '2026-12-15T13:59:00.000Z');
  assert.equal(new Date(calendarTime(end,'america')).toISOString(), '2026-12-15T19:59:00.000Z');
  assert.equal(new Date(calendarTime(end,'asia')).toISOString(), '2026-12-15T06:59:00.000Z');
  assert.equal(calendarTime(end,'tw'), calendarTime(end,'asia'));
});
test('web events have a single deadline', () => {
  for (const id of ['long-night','moments']) {
    assert.equal(calendarTime(find(id).end,'europe'),calendarTime(find(id).end,'america'));
  }
});
test('events go from upcoming to live to ended; countdown never goes negative', () => {
  const item = find('ley-lines');
  const start = calendarTime(item.start, 'europe');
  const cutoff = calendarTime(item.end, 'europe') + 60000;
  assert.equal(eventTiming(item,'europe',start-1).state,'upcoming');
  assert.equal(eventTiming(item,'europe',start).state,'live');
  assert.equal(eventTiming(item,'europe',cutoff-1).state,'live');
  assert.equal(eventTiming(item,'europe',cutoff).state,'ended');
  assert.deepEqual(timeLeft(start,start+40),[0,0,0,0]);
});
test('feed skips zero dates, rejects malformed responses and never relabels Asia times', () => {
  assert.throws(() => parseCalendarFeed({banners:[]}));
  const entries = parseCalendarFeed({banners:[{id:7,name:'Character Event Wish',version:'7.3',start_time:1797380000,end_time:1797500000,
    characters:[{name:'Example',icon:'https://example.com/image.png'}]}], events:[{id:1,name:'TBD',start_time:0,end_time:0}]});
  assert.equal(entries.length,1);
  assert.equal(entries[0].artwork,'');
  assert.equal(entries[0].asiaOnly,true);
  assert.equal(calendarTime(entries[0].end,'europe'),calendarTime(entries[0].end,'asia'));
});
test('feed override is scoped to the current edition; valid future entries are added', () => {
  const remote = parseCalendarFeed({banners:[{id:242,name:'Character Event Wish',version:'7.2',start_time:1795514400,end_time:1797317999,characters:[{name:'Zibai'}]},
    {id:500,name:'Weapon Event Wish',version:'7.3',start_time:1797380000,end_time:1797500000}],
    events:[]});
  const merged = mergeCalendar(remote);
  assert.equal(merged.filter(item => item.title === 'Zibai').length,1);
  assert.equal(merged.find(item => item.feedId === 500).asiaOnly,true);
  assert.ok(merged.find(item => item.id === 'long-night'));
});

test('feed accepts event covers only from known image hosts', () => {
  const events = [
    {id: 1,name:'Photo challenge',start_time:1797380000,end_time:1797500000,
     image_url:'https://static.wikia.nocookie.net/gensin-impact/images/d/da/Frames.png/revision/latest?cb=123'},
    {id: 2,name:'Unknown image',start_time:1797380000,end_time:1797500000,
     image_url:'https://example.com/tracking.png'},
  ];
  const entries = parseCalendarFeed({banners:[],events});
  assert.equal(entries[0].cover,'https://static.wikia.nocookie.net/gensin-impact/images/d/da/Frames.png/revision/latest/scale-to-width-down/800');
  assert.equal(entries[1].cover,'');
});

test('legacy Progress links map to standalone Events with the query retained', async () => {
  globalThis.location = new URL('https://leyra-moe.github.io/leyra-dev/');
  const { currentRoute, routeHref } = await import('../js/routes.mjs');
  assert.equal(routeHref('#tools/events?keep=1'),'/leyra-dev/events?keep=1');
  assert.equal(routeHref('#progress/events?keep=1'),'/leyra-dev/events?keep=1');
  assert.equal(currentRoute(new URL('https://leyra-moe.github.io/leyra-dev/events?keep=1')),'#events?keep=1');
  assert.equal(routeHref('#tools'),'/leyra-dev/progress');
});

test('archive keeps every recorded version and never shows a live event as ended', async () => {
  const { buildArchives } = await import('../js/event-calendar-archive.mjs');
  const date = stamp => new Date(stamp).toISOString().slice(0, 10);
  assert.deepEqual(buildArchives('7.2',Date.parse('2026-12-05'), 'europe',date).map(x=>x.version),['7.1','7.0']);
  const next=buildArchives('7.3',Date.parse('2026-12-17'),'europe',date);
  assert.deepEqual(next.map(x=>x.version),['7.2','7.1','7.0']);
  assert.ok(next[0].entries.some(row=>row[0]==='Long Night'));
  assert.deepEqual(buildArchives('7.5',Date.parse('2027-01-19'),'europe',date).map(x=>x.version),['7.2','7.1','7.0']);
  assert.ok(!next[0].entries.some(row=>row[0]==='Where Kristall Roots Run Deep'));
});

test('patch news shows official current and upcoming posts without duplicate links or rumours', async () => {
  const { groupNews, normalizeNews } = await import('../js/event-patch-news.mjs');
  const now=Date.parse('2026-12-06');
  const rows=[
    {title:'Version 7.3 "The World She Loves" Trailer',url:'https://www.hoyolab.com/article/47663783',created_at:1796388606},
    {title:'Version 7.3 Trailer Leaks',url:'https://www.hoyolab.com/article/123',created_at:1796388606},
    {title:'Version 7.4 Update Details',url:'https://tracker.example/456',created_at:1796388606},
  ];
  assert.equal(normalizeNews(rows,now).length,1);
  const groups=groupNews(rows,'7.2',now);
  assert.equal(groups[0].version,'7.2');
  assert.equal(groups[1].version,'7.3');
  assert.ok(groups[0].entries.some(row=>row.name.includes('Hour of Ruin')));
  assert.equal(groups[1].entries.filter(row=>row.name.includes('Trailer')).length,1);
  assert.equal(groupNews(rows,'7.3',now)[1].version,undefined);
});

test('banner trials are not standalone events in bundled data or future feed responses', () => {
  assert.ok(!calendar.some(item => item.id === 'test-run'));
  const titles = ['Test Run', '“Test Run” Character Trial Event','Character Trial: Zibai','A regular event'];
  const events = titles.map((name,id)=>({id,name,start_time:1797380000,end_time:1797500000}));
  assert.deepEqual(parseCalendarFeed({banners:[],events}).map(entry=>entry.title),['A regular event']);
});

test('The Forge Realm artwork is shown when the feed provides no image', () => {
  const events=[{id:470,name:"The Forge Realm's Temper: Endless Swarm",start_time:1793746800,end_time:1797375600,image_url:null}];
  const [entry]=parseCalendarFeed({banners:[],events});
  assert.equal(entry.cover,new URL('../assets/event-art/forge-realm.jpg',import.meta.url).href);
  assert.equal(entry.asiaOnly,true);
});

test('unverified Asia times appear only for Asia; global and confirmed entries stay visible', () => {
  for (const server of ['europe','america','tw','asia']) {
    assert.equal(calendarVisibleOnServer({asiaOnly:true},server),server==='asia');
    assert.equal(calendarVisibleOnServer({id:'long-night'},server),true);
  }
});

test('auto server selection uses device timezone first, then explicit language region', async () => {
  const { detectCalendarServer } = await import('../js/event-calendar-server.mjs');
  for(const [timeZone,server] of [
    ['Europe/Berlin','europe'],['Africa/Cairo','europe'],['Asia/Dubai','europe'],
    ['America/New_York','america'],['America/Sao_Paulo','america'],['Pacific/Honolulu','america'],
    ['Asia/Tokyo','asia'],['Australia/Sydney','asia'],
    ['Asia/Taipei','tw'],['Asia/Hong_Kong','tw'],['Asia/Macau','tw'],
  ]) assert.equal(detectCalendarServer({timeZone,languages:['de-DE']}),server);
  assert.equal(detectCalendarServer({timeZone:'UTC',languages:['en-US']}),'america');
  assert.equal(detectCalendarServer({timeZone:'Etc/UTC',languages:['zh-Hant-HK']}),'tw');
  assert.equal(detectCalendarServer({languages:['ja-JP']}),'asia');
  assert.equal(detectCalendarServer({languages:['---','en']}),'europe');
});

test('patch news preserves artwork from approved CDN hosts and strips unknown tracking URLs', async () => {
  const { normalizeNews, groupNews } = await import('../js/event-patch-news.mjs');
  const cover='https://upload-os-bbs.hoyolab.com/upload/2026/12/04/987_example.jpg';
  const date=Date.parse('2026-12-06');
  const rows=[
    {title:'Version 7.3 Trailer',url:'https://www.hoyolab.com/article/123',created_at:1796388606,banner:cover+'?tracker=value'},
    {title:'Version 7.3 Event Calendar',url:'https://www.hoyolab.com/article/456',created_at:1796391003,banner:'https://example.com/image.jpg'},
  ];
  const entries=normalizeNews(rows,date);
  assert.equal(entries.find(row=>row.kind==='Trailer').cover,cover);
  assert.equal(entries.find(row=>row.kind==='Calendar').cover,'');
  assert.ok(groupNews([],'7.2',date).every(group=>group.entries.every(row=>row.cover)));
});
test('all four verified Phase II Event Wishes have distinct official banner art', () => {
  const wishes=calendar.filter(item=>item.kind==='banner');
  assert.equal(wishes.length,4);
  assert.equal(new Set(wishes.map(wish=>wish.cover)).size,4);
  assert.ok(wishes.every(wish=>wish.cover.startsWith('https://sdk.hoyoverse.com/upload/ann/')));
});

test('wish rosters sort five-star characters first and retain safe Database identifiers', async () => {
  const { wishCharacterRoster }=await import('../js/event-calendar-feed.mjs');
  const icon='https://act-webstatic.hoyoverse.com/hk4e/e20200928calculate/item_icon/f01/zibai.png';
  const roster=wishCharacterRoster([{name:'Illuga',id:10000127,rarity:4},
    {name:'Zibai',id:10000126,rarity:5,icon},{name:'Aino',id:10000121,rarity:4},
    {name:'Unknown',id:'javascript:alert(1)',rarity:'999',icon:'https://example.com/image.png'}]);
  assert.deepEqual(roster.map(x=>x.name),['Zibai','Illuga','Aino','Unknown']);
  assert.equal(roster[0].id,'10000126');
  assert.equal(roster[0].icon,icon);
  assert.equal(roster.at(-1).id,'');
  assert.equal(roster.at(-1).icon,'');
  assert.deepEqual(calendar.find(x=>x.id==='zibai').characters.map(x=>x.rarity),[5,4,4,4]);
});

test('weapon Event Wishes render safe numeric Database links in rarity order', () => {
  const fallbacks = find('epitome').weapons;
  assert.deepEqual(fallbacks.map(w => w.id), ['11519','15516','12427','15427','11403','13407','14409']);
  assert.deepEqual(fallbacks.map(w => w.rarity), [5,5,4,4,4,4,4]);
  assert.equal(find('chronicled').weapons.length, 5);
  assert.equal(find('chronicled').characters.length, 5);
  const items = wishWeaponRoster([
    fallbacks[6], { ...fallbacks[0], id:'10000126', icon:'https://example.com/weapon.png' }, fallbacks[1], null,
  ]);
  assert.deepEqual(items.map(w => [w.id,w.icon]), [['',''],[fallbacks[1].id,fallbacks[1].icon],[fallbacks[6].id,fallbacks[6].icon]]);
  const menu = wishRosterHTML(fallbacks, true);
  assert.match(menu,/aria-label="Featured weapons"/);
  assert.match(menu,/href="#weapons\/11519"/);
  assert.doesNotMatch(menu,/#characters\//);
  assert.match(wishRosterHTML(find('zibai').characters), /href="#characters\/c-10000126"/);
  assert.ok(menu.indexOf('href="#weapons/11519"') < menu.indexOf('href="#weapons/14409"'));
});

test('feed-only weapon wishes retain their verified roster and confirmed banners keep their fallback', () => {
  const fallback = find('epitome');
  const end = calendarTime(fallback.end,'asia') / 1000;
  const start = end - 86400;
  const [matching,future] = parseCalendarFeed({
    events: [], banners: [{ id:244, name:'Weapon Event Wish', start_time:start, end_time:end,
      weapons:[fallback.weapons[6]] }, { id:999, name:'Weapon Event Wish', start_time:end+100, end_time:end+86400,
      weapons:[fallback.weapons[6],fallback.weapons[0]] }],
  });
  assert.equal(matching.weapons.length, 1);
  assert.deepEqual(future.weapons.map(w => w.id), ['11519','14409']);
  const merged = mergeCalendar([matching, future]);
  assert.deepEqual(merged.find(w => w.id === 'epitome').weapons, fallback.weapons);
  assert.equal(merged.find(w => w.feedId === 999).weapons.length, 2);
});

test('the verified training and exploration reward events are shown on all servers with separate deadlines', () => {
  const cases=[
    ['temper-thyself','2027-01-25T03:00:00Z','2027-01-24T20:00:00Z'],
    ['kristall-roots','2027-01-26T14:00:00Z','2027-01-26T07:00:00Z'],
  ];
  for (const [id,eu,asia] of cases) {
    const row=find(id);
    for(const server of ['europe','america','asia','tw']) {
      assert.equal(calendarVisibleOnServer(row,server),true);
      assert.equal(eventTiming(row,server,Date.parse('2026-12-05T05:30Z')).state,'live');
    }
    for(const [server,iso] of [['europe',eu],['asia',asia]]) {
      const cutoff=Date.parse(iso);
      assert.equal(eventTiming(row,server,cutoff-1).state,'live');
      assert.equal(eventTiming(row,server,cutoff).state,'ended');
    }
  }
});

test('feed aliases merge the confirmed edition only and do not assume future reward dates', () => {
  const day=86400;
  const epoch=stamp=>Date.parse(stamp)/1000;
  const end=epoch('2027-01-24T19:59:59Z');
  const current={id:123,name:'“To Temper Thyself and Journey Far”: Rewards of Dedication', start_time:end-84*day+1,end_time:end};
  const next={...current,id:124,start_time:end+1,end_time:end+84*day};
  const rows=mergeCalendar(parseCalendarFeed({banners:[],events:[current,next]}));
  assert.equal(rows.filter(row=>row.id==='temper-thyself').length,1);
  assert.equal(rows.some(row=>row.feedId===123),false);
  assert.equal(rows.find(row=>row.feedId===124).asiaOnly,true);
});

test('Temper stays across patches and waits without a timer when the known cycle ends', async () => {
  const {calendarEntriesForServer}=await import('../js/event-calendar-feed.mjs');
  const resolve=(now, server='europe', feed=[])=>calendarEntriesForServer(feed,server,Date.parse(now)).filter(x=>x.entry.recurring);
  assert.deepEqual(resolve('2026-12-17T14:00Z').map(x=>x.timing.state),['live']);
  assert.deepEqual(resolve('2027-01-25T02:59:59Z').map(x=>x.timing.state),['live']);
  assert.deepEqual(resolve('2027-01-25T03:00:00Z').map(x=>x.timing),[{state:'waiting',target:null}]);
  const start=Date.parse('2027-01-31T20:00:00Z')/1000;
  const feed=parseCalendarFeed({banners:[],events:[{id:234,name:'“To Temper Thyself and Journey Far”: Rewards of Dedication', start_time:start,end_time:start+70*86400}]});
  assert.deepEqual(resolve('2027-02-01T22:00Z','asia',feed).map(x=>x.timing.state),['live']);
  assert.deepEqual(resolve('2027-02-01T22:00Z','europe',feed).map(x=>x.timing.state),['waiting']);
});

test('limited wish cards link 5-stars from the artwork and show only 4-star portraits below', () => {
  for (const [id, featuredCount, supportingCount] of [['zibai',1,3],['linnea',1,3],['epitome',2,5]]) {
    const [cover, body] = eventCardHTML(find(id), {state:'live',target:null}).split('<div class="calendar-card-copy">');
    assert.match(cover, /<div class="calendar-event-media">/);
    assert.equal((cover.match(/data-rarity="5"/g) ?? []).length, featuredCount);
    assert.equal((cover.match(/data-event-wish-id=/g) ?? []).length, featuredCount);
    assert.equal((body.match(/data-rarity="4"/g) ?? []).length, supportingCount);
    assert.doesNotMatch(body, /data-rarity="5"/);
  }
  const limited = eventCardHTML({...find('epitome'),weapons:find('epitome').weapons.slice(0,2)}, {state:'live',target:null});
  assert.doesNotMatch(limited.split('<div class="calendar-card-copy">')[1], /Lightbearing Moonshard/);
});

test('Chronicled Wish keeps both full rosters below unlinked artwork', () => {
  const [cover, body] = eventCardHTML(find('chronicled'), {state:'live',target:null}).split('<div class="calendar-card-copy">');
  assert.doesNotMatch(cover, /calendar-wish-featured-links/);
  assert.match(body, /calendar-wish-characters/);
  assert.match(body, /calendar-wish-weapons/);
  assert.equal((body.match(/data-rarity="5"/g) ?? []).length, 10);
});

test('archive snapshots preserve dated entries when the feed drops them and deduplicate refreshed rows', async () => {
  const { archiveFeedRows, buildArchives, mergeEventHistory } = await import('../js/event-calendar-archive.mjs');
  const row = { id:'event-feed-99', feedId:99, kind:'event',title:'Recorded event',
    start:'2027-02-01T04:00:00Z',end:'2027-02-05T04:00:00Z',asiaOnly:true };
  const banner = { id:'banner-feed-98',kind:'banner',title:'Example banner',version:'7.4',
    start:'2027-01-30T04:00:00Z',end:'2027-02-14T04:00:00Z' };
  const history = mergeEventHistory([],archiveFeedRows([row,banner]));
  assert.equal(history.find(x=>x.id===row.id).version,'7.4');
  assert.equal(mergeEventHistory(history,[]).length,2);
  assert.equal(mergeEventHistory(history,archiveFeedRows([row,banner])).length,2);
  const date = stamp => new Date(stamp).toISOString().slice(0,10);
  assert.ok(!buildArchives('7.4',Date.parse('2027-02-05T08:00:00Z'),'america',date,history)
    .some(group=>group.entries.some(entry=>entry[0]==='Recorded event')));
  assert.equal(buildArchives('8.0',Date.parse('2027-10-01'),'america',date,history)
    .find(group=>group.version==='7.4').entries.filter(entry=>entry[0]==='Recorded event').length,1);
});

test('Upcoming waits for published next-version details rather than a stream announcement', async () => {
  const { groupNews } = await import('../js/event-patch-news.mjs');
  const now = Date.parse('2027-02-01');
  const rows = [{title:'Genshin Impact Version 7.4 Special Program Preview',url:'https://www.hoyolab.com/article/123',created_at:now/1000-60}];
  assert.equal(groupNews(rows,'7.3',now)[1].version,undefined);
  rows.push({title:'Version 7.4 Event Calendar',url:'https://www.hoyolab.com/article/124',created_at:now/1000-20});
  assert.equal(groupNews(rows,'7.3',now)[1].version,'7.4');
  assert.equal(groupNews(rows,'7.4',now)[1].version,undefined);
});

test('historical artwork has a stable versioned WebP destination and validates the source', async () => {
  const { archiveCoverEntries, archiveCoverPath } = await import('../js/event-calendar-archive.mjs');
  const cover = 'https://sdk.hoyoverse.com/upload/ann/2026/10/banner.png';
  const path = archiveCoverPath('7.1',cover);
  assert.match(path,/^assets\/event\/7\.1\/banner-[a-f0-9]{8}\.webp$/);
  assert.equal(archiveCoverPath('7.1',cover + '?size=720'),path);
  assert.notEqual(archiveCoverPath('7.1',cover.replace('/10/','/11/')),path);
  assert.equal(archiveCoverPath('../',cover),'');
  assert.equal(archiveCoverPath('7.1','https://unrelated.test/banner.png'),'');
  assert.equal(archiveCoverPath('7.1','assets/event-art/../banner.png'),'');
  const now = Date.parse('2026-11-05T00:00:00Z');
  const covers = archiveCoverEntries([
    {version:'7.1',end:'2026-11-03T00:00:00Z',cover},
    {version:'7.1',end:'2026-11-04T20:00:00Z',cover:cover.replace('banner','not-ended')},
    {version:'7.1',end:'2026-11-03T00:00:00Z',cover},
  ],now);
  assert.equal(covers.filter(entry=>entry.path === path).length,1);
  assert.ok(covers.some(entry=>entry.path.startsWith('assets/event/7.0/')));
  assert.ok(!covers.some(entry=>entry.path.includes('not-ended')));
  const html = eventCardHTML({title:'Archive example',kind:'event',tone:'blue',cover,archiveVersion:'7.1',dates:'Earlier'},
    {state:'archived'});
  assert.ok(html.includes(path));
  assert.ok(html.includes('data-cover-src="' + cover + '"'));
});
