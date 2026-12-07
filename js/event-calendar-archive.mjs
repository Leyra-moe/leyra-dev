import { calendar, eventTiming } from './event-calendar-data.mjs?v=20261205.reward-event-art';
import { compareVersions } from './event-calendar-versions.mjs?v=20261207.events-recent';
export { compareVersions };
const phase70 = 'https://genshin.hoyoverse.com/en/news/detail/165904';
const phase71 = 'https://genshin.hoyoverse.com/en/news/detail/166666';
const coverRoot = 'https://upload-os-bbs.hoyolab.com/upload/';
const cover = file => coverRoot + file;
const article = id => 'https://www.hoyolab.com/article/' + id;

// A dated selection of past limited-time events, not an exhaustive catalog.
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
export function buildArchives(currentVersion, now, server, regionDate) {
  const date = event => regionDate(eventTiming(event, server, now).target);
  const archived72 = calendar.filter(item => item.kind === 'event' && item.end &&
    eventTiming(item, server, now).state === 'ended').map(item =>
    [item.title, 'Ended ' + date(item), item.source, item.subtitle, item.cover]);
  const all = { ...archived, '7.2': { title: 'Hour of Ruin', entries: archived72 } };
  const [major, minor] = currentVersion.split('.').map(Number);
  return Object.keys(all).filter(version => {
    const [m,n] = version.split('.').map(Number);
    return compareVersions(version,currentVersion) < 0 && (m === major ? minor-n <= 2 :
      // Crossing to a new major is unusual. Only accept latest available
      // previous-major entries in that window, never fill with distant patches.
      m === major-1 && minor <= 1 && n >= Math.max(...Object.keys(all).filter(x=>x.startsWith(m+'.')).map(x=>Number(x.split('.')[1]))) - (1-minor));
  }).sort((a,b)=>compareVersions(b,a)).slice(0,2).map(version=>({version,...all[version]}));
}
