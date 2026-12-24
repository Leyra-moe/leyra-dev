import { publicDevShowcaseEndpoint } from './dev-public-showcase.mjs?v=20261224.dev-enka';
import { showcasePortrait } from './personal-card.mjs?v=20261224.builds-labels';

async function read(options) {
  const response = await fetch(publicDevShowcaseEndpoint, {
    method:'POST', credentials:'omit', redirect:'error', signal:AbortSignal.timeout(6000),
    headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'rankings', ...options})
  });
  if (!response.ok) throw new Error('Rankings unavailable');
  return response.json();
}

const cache = new Map();
async function cached(key, options) {
  const entry = cache.get(key);
  if (entry?.expires > Date.now()) return entry.value;
  const value = await read(options);
  if (cache.size >= 300) cache.delete(cache.keys().next().value);
  cache.set(key, {value, expires:Date.now()+60000});
  return value;
}

export async function bestRanks(player, boards, find, current) {
  const portraits = new Map();
  for (const row of player.showcase ?? []) {
    const name = row.name === 'Kazuha' ? 'Kaedehara Kazuha' :
      row.element === 'Cryo' && ['c-10000005-505','c-10000007-705'].includes(row.characterId) ? 'Cryo Traveler' : row.name;
    if (name && !portraits.has(name)) portraits.set(name, row.portrait);
  }
  const queue = boards.filter(b => b?.slug && portraits.has(b.character));
  const results = [];
  async function worker() {
    while (current() && queue.length) {
      const board = queue.shift();
      try {
        const {rank,total} = await find(board.slug, player.uid);
        if (Number.isSafeInteger(rank) && Number.isSafeInteger(total) && rank > 0 && rank <= total)
          results.push({...board,rank,total,portrait:portraits.get(board.character)});
      } catch { /* One unavailable board should not hide the others. */ }
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  results.sort((a,b) => a.rank/a.total - b.rank/b.total || a.rank-b.rank || a.slug.localeCompare(b.slug));
  return results.filter((r,i) => results.findIndex(x => x.character === r.character) === i).slice(0,3);
}

export async function showProfileRanks(anchor, player, isCurrent, escape) {
  const current = () => isCurrent() && anchor.isConnected;
  const {rows} = await cached('boards',{operation:'boards'});
  if (!Array.isArray(rows)) return;
  const ranks = await bestRanks(player, rows, (slug,uid) =>
    cached(uid + ':' + slug,{operation:'find',slug,uid}), current);
  if (!current() || !ranks.length) return;
  const section = document.createElement('section');
  section.className = 'profile-ranks';
  section.innerHTML = '<h2>Best Rankings</h2><div>' + ranks.map(r =>
    `<article>${showcasePortrait(r.portrait,'profile-rank-icon')}
      <div><strong>${escape(r.character)}</strong><small>${escape(r.mode || 'Leaderboard')}</small></div>
      <div><b>Top ${Math.ceil(100*r.rank/r.total)}%</b><small>#${r.rank} / ${r.total}</small></div>
    </article>`).join('') + '</div>';
  anchor.before(section);
}
