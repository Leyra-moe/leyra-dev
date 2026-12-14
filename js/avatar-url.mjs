// Fetches are made only by the viewer's browser. Never resolve an avatar URL on the server.
const imageHosts = new Set(['cdn.discordapp.com','media.discordapp.net','i.imgur.com','i.postimg.cc','images.unsplash.com']);
const discordHosts = new Set(['cdn.discordapp.com','media.discordapp.net']);

export function avatarImageUrl(value) {
  if (typeof value !== 'string' || value.length > 2048 || !/^https:\/\//i.test(value) || /[\s\\]/u.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && imageHosts.has(url.hostname) && !url.username && !url.password && !url.port && !url.hash && url.pathname.length > 1
      ? url.href : null;
  } catch { return null; }
}

export function discordAvatarUrl(value) {
  const clean = avatarImageUrl(value);
  if (!clean) return null;
  const url = new URL(clean);
  return discordHosts.has(url.hostname) && /^\/(?:avatars\/\d+\/[a-z\d_]+|embed\/avatars\/[0-5])\.(?:png|webp|jpe?g|gif)$/i.test(url.pathname)
    ? clean : null;
}

// A failed custom image should not leave a broken portrait behind.
export function installAvatarFallback(root = globalThis.document) {
  if (!root || root.__leyraAvatarFallback) return;
  root.__leyraAvatarFallback = true;
  root.addEventListener('error', event => {
    const img = event.target;
    if (!img?.matches?.('img[data-account-avatar]')) return;
    if (img.closest('.user-upload')) return;
    const fallback = discordAvatarUrl(img.dataset.discordFallback);
    if (fallback && img.src !== fallback) img.src = fallback;
    else img.hidden = true;
  }, true);
}
