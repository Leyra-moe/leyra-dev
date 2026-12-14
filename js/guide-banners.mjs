// Banner characters for the Guides page, read from the same calendar as Events.
import { calendarEntriesForServer, calendarVisibleOnServer } from './event-calendar-feed.mjs?v=20261205.reward-event-art';

export function guideBanners(remote, server, now) {
  const rows = calendarEntriesForServer(remote, server, now).filter(({ entry }) =>
    entry.kind === 'banner' && entry.tag === 'Character wish' && calendarVisibleOnServer(entry, server));
  const pick = state => {
    const seen = new Set();
    return rows.filter(row => row.timing.state === state)
      .sort((a, b) => (a.timing.target ?? 0) - (b.timing.target ?? 0))
      .flatMap(({ entry, timing }) => {
        const lead = entry.characters?.find(character => character.rarity === 5);
        if (!lead?.name || seen.has(lead.name)) return [];
        seen.add(lead.name);
        return [{ name: lead.name, icon: lead.icon, target: timing.target, version: entry.version ?? '', roster: entry.characters ?? [] }];
      });
  };
  const live = pick('live');
  if (live.length) return { state: 'live', leads: live.slice(0, 4) };
  const next = pick('upcoming');
  return next.length ? { state: 'upcoming', leads: next.slice(0, 4) } : { state: 'none', leads: [] };
}

