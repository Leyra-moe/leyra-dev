// Server and sort controls for the Showcase player directory. They act on the profiles
// currently shown, so the rotating selection keeps working as before.
const regionOf = item => item.querySelector('article')?.dataset.region ?? 'global';
const achievementsOf = item => Number(item.querySelector('.showcase-card-achievements .showcase-stat-value')?.textContent.replace(/[^\d]/g, '')) || 0;
const nameOf = item => item.querySelector('.showcase-card-profile strong')?.textContent.trim().toLowerCase() ?? '';

export function applyDirectoryTools(root) {
  const tools = root.querySelector('[data-directory-tools]');
  const list = root.querySelector('#player-results .showcase-directory-grid');
  if (!tools || !list) return;
  const region = tools.elements.region.value, sort = tools.elements.sort.value;
  const items = [...list.children];
  items.forEach((item, index) => { item.dataset.order ??= String(index); });
  const sorted = sort === 'achievements' ? items.sort((a, b) => achievementsOf(b) - achievementsOf(a))
    : sort === 'name' ? items.sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
    : items.sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
  let visible = 0;
  for (const item of sorted) {
    const show = !region || regionOf(item) === region;
    item.hidden = !show;
    if (show) visible += 1;
    list.append(item);
  }
  const note = root.querySelector('[data-directory-empty]');
  if (note) note.hidden = visible > 0;
}

export function connectDirectoryTools(root) {
  root.addEventListener('change', event => {
    if (event.target.closest('[data-directory-tools]')) applyDirectoryTools(root);
  });
  new MutationObserver(() => {
    const list = root.querySelector('#player-results .showcase-directory-grid');
    if (list && !list.dataset.toolsApplied) { list.dataset.toolsApplied = 'true'; applyDirectoryTools(root); }
  }).observe(root, { childList: true, subtree: true });
}
