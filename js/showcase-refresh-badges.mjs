const lifetime = 30 * 60 * 1000;
const storageKey = 'leyra.showcase-refresh-badges.v1';
const valid = mark => mark && ['new','updated'].includes(mark.kind) && Number.isFinite(mark.expiresAt);

// Session-only feedback. Refreshes in other profiles or tabs don't create badges here.
export function createShowcaseRefreshBadges({ storage, now = Date.now } = {}) {
  const profiles = new Map();
  try {
    for (const [id, entries] of JSON.parse(storage?.getItem(storageKey) ?? '[]')) {
      const marks = new Map(entries.filter(([, mark]) => valid(mark) && mark.expiresAt > now()));
      if (marks.size) profiles.set(id, marks);
    }
  } catch {}

  function persist() {
    try {
      storage?.setItem(storageKey, JSON.stringify([...profiles].map(([id, marks]) => [id, [...marks]])));
    } catch {}
  }
  function prune() {
    for (const [id, marks] of profiles) {
      for (const [build, mark] of marks) if (mark.expiresAt <= now()) marks.delete(build);
      if (!marks.size) profiles.delete(id);
    }
  }
  return {
    record(profile, changes) {
      if (!Array.isArray(changes)) return;
      prune();
      const marks = profiles.get(profile) ?? new Map();
      for (const item of changes) {
        if (typeof item?.id !== 'string' || !['new','updated'].includes(item.kind)) continue;
        marks.set(item.id, {kind:item.kind, expiresAt:now() + lifetime});
      }
      if (marks.size) profiles.set(profile, marks);
      persist();
    },
    markSeen(profile, build) {
      if (profiles.get(profile)?.delete(build)) {
        prune();
        persist();
      }
    },
    read(profile) {
      prune();
      return new Map(profiles.get(profile));
    },
  };
}

export function paintShowcaseRefreshBadges(selector, marks) {
  let nextExpiry = Infinity;
  for (const link of selector.querySelectorAll('a[data-portrait-build]')) {
    const mark = marks.get(link.dataset.portraitBuild);
    let badge = link.querySelector('.showcase-refresh-badge');
    if (!mark && !badge) continue;
    if (!mark) {
      // Remove only our description; other badges retain their labels.
      link.setAttribute('aria-label', (link.getAttribute('aria-label') ?? '').replace(/ · (?:New|Updated) build$/, ''));
      badge.remove();
      continue;
    }
    const label = mark.kind === 'new' ? 'New' : 'Updated';
    if (!badge) {
      badge = link.ownerDocument.createElement('span');
      badge.className = 'showcase-refresh-badge';
      badge.setAttribute('aria-hidden', 'true');
      link.querySelector('.portrait-frame').append(badge);
    }
    badge.dataset.kind = mark.kind;
    badge.textContent = label;
    const previousLabel = (link.getAttribute('aria-label') ?? '').replace(/ · (?:New|Updated) build$/, '');
    link.setAttribute('aria-label', previousLabel + ' · ' + label + ' build');
    nextExpiry = Math.min(nextExpiry, mark.expiresAt);
  }
  return nextExpiry;
}
