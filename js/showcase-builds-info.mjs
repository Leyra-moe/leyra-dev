export function showcaseBuildsInfoButton() {
  return `<button class="button uid-showcase-info-trigger" type="button" data-showcase-builds-info
      aria-label="About Showcase builds" aria-haspopup="dialog" aria-controls="showcase-builds-info" title="About Showcase builds">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>
    </button>`;
}

export function showcaseBuildsInfoDialog() {
  return `<dialog id="showcase-builds-info" class="showcase-search-help uid-showcase-info-dialog" aria-labelledby="showcase-builds-info-title">
      <h2 id="showcase-builds-info-title">How Showcase builds work</h2>
      <p><strong>In-game builds.</strong> Leyra always shows the builds currently in your public Genshin Showcase. Those previews don’t use a retention slot.</p>
      <p><strong>Automatic retention.</strong> By default, Leyra keeps up to <strong>50</strong> builds for a linked UID and <strong>30</strong> for an unlinked UID. Already-kept builds aren’t evicted when the limit is reached.</p>
      <p><strong>Manual retention.</strong> Once you’ve verified and linked your UID, you can switch to Manual under <strong>Settings → Linked Accounts</strong>. Select <strong>Save to Leyra</strong> on an active build that isn’t already retained to keep it in the same character list, even after it leaves the in-game Showcase. It uses one slot and doesn’t open a separate page.</p>
      <p><strong>No duplicate builds.</strong> Refreshing replaces the previous build with the latest one for that character. Each Traveler element is treated separately.</p>
      <form method="dialog"><button type="submit" class="button primary" autofocus>Got it</button></form>
    </dialog>`;
}

export function connectShowcaseBuildsInfo(root) {
  const button = root.querySelector('[data-showcase-builds-info]');
  const dialog = root.querySelector('#showcase-builds-info');
  if (!button || !dialog) return null;
  button.addEventListener('click', () => {
    if (!dialog.open) dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    if (button.isConnected) button.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  return button;
}
