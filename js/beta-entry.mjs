// Keep this exception limited to static About/Privacy content, never account or support routes.
export function isPublicAboutRoute(section, rawId, extra) {
  return section === 'about' && rawId === undefined && extra === undefined;
}

export function isBetaEntryPreview(search, section, rawId, extra) {
  return new URLSearchParams(search).get('preview') === 'closed-beta'
    && !isPublicAboutRoute(section, rawId, extra);
}

export function betaEntryLinks() {
  return `<nav class="beta-entry-links" aria-label="Leyra beta information">
    <a class="button" href="#about?privacy">Privacy</a>
    <a class="button" data-discord-invite hidden target="_blank" rel="noopener noreferrer">Give feedback on Discord</a>
  </nav>`;
}

export function betaEntryPreview() {
  return `<section class="panel details maintenance-screen" aria-labelledby="beta-entry-heading">
    <p class="service-kicker">Leyra · Beta preview</p>
    <h1 id="beta-entry-heading" tabindex="-1">Coming soon</h1>
    <p>Leyra is currently in closed beta. Have beta access? Sign in with Discord.</p>
    ${betaEntryLinks()}
  </section>`;
}
