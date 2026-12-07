export function desktopCardGeometry(hostWidth, screenWidth, bleed = 0) {
  const designWidth = Math.max(1216, Math.min(1568, screenWidth - 72));
  const scale = (hostWidth + bleed * 2) / designWidth;
  return { designWidth, scale, margin: bleed ? -bleed / scale : 0 };
}

export function connectDesktopCardScale(root) {
  if (!globalThis.CSS?.supports('zoom', '.75') || typeof ResizeObserver !== 'function') return;
  const desktop = matchMedia('(hover: hover) and (pointer: fine)');
  const wideViewport = matchMedia('(min-width: 891px)');
  let host;
  const resize = new ResizeObserver(measure);
  const changes = new MutationObserver(sync);
  function measure() {
    if (!host?.isConnected || !desktop.matches) return;
    const available = host.getBoundingClientRect().width;
    if (available < 1) return;
    const bleed = wideViewport.matches && host.closest('#profile-build-content, .skeleton-uid-page') && !host.closest('.uid-v2') ? 8 : 0;
    const { designWidth, scale, margin } = desktopCardGeometry(available, window.screen.width, bleed);
    host.style.setProperty('--desktop-card-width', designWidth + 'px');
    host.style.setProperty('--desktop-card-scale', String(scale));
    host.style.setProperty('--desktop-card-margin', margin + 'px');
    host.setAttribute('data-desktop-card-scale', '');
  }
  function sync() {
    const next = desktop.matches ? root.querySelector('#build-card-view') : null;
    if (next === host) return;
    if (host) {
      resize.unobserve(host);
      host.removeAttribute('data-desktop-card-scale');
      for (const prop of ['width', 'scale', 'margin']) host.style.removeProperty('--desktop-card-' + prop);
    }
    host = next;
    if (host) {
      resize.observe(host);
      measure();
    }
  }
  function updateDevice() {
    changes.disconnect();
    if (desktop.matches) changes.observe(root, { subtree: true, childList: true });
    sync();
  }
  desktop.addEventListener('change', updateDevice);
  wideViewport.addEventListener('change', measure);
  window.addEventListener('resize', measure, { passive: true });
  updateDevice();
}
