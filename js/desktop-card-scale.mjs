export function desktopCardGeometry(hostWidth, screenWidth, bleed = 0) {
  const designWidth = Math.max(1216, Math.min(1568, screenWidth - 72));
  const scale = (hostWidth + bleed * 2) / designWidth;
  return { designWidth, scale, margin: bleed ? -bleed / scale : 0 };
}

export function connectDesktopCardScale(root) {
  if (!globalThis.CSS?.supports('zoom', '.75') || typeof ResizeObserver !== 'function') return;
  const desktop = matchMedia('(hover: hover) and (pointer: fine)');
  const wideViewport = matchMedia('(min-width: 891px)');
  const hosts = new Set();
  const resize = new ResizeObserver(entries => {
    for (const { target } of entries) measureHost(target);
  });
  const changes = new MutationObserver(sync);
  function measureHost(host) {
    if (!host.isConnected || !hosts.has(host) || !desktop.matches) return;
    // The dialog animates with a transform; measure its layout, not the animated rect.
    const available = host.classList.contains('ranking-card-body') ? host.clientWidth : host.getBoundingClientRect().width;
    if (available < 1) return;
    const bleed = wideViewport.matches && host.closest('#profile-build-content, .skeleton-uid-page') ? 8 : 0;
    const { designWidth, scale, margin } = desktopCardGeometry(available, window.screen.width, bleed);
    host.style.setProperty('--desktop-card-width', designWidth + 'px');
    host.style.setProperty('--desktop-card-scale', String(scale));
    host.style.setProperty('--desktop-card-margin', margin + 'px');
    host.setAttribute('data-desktop-card-scale', '');
  }
  function measure() {
    for (const host of hosts) measureHost(host);
  }
  function sync() {
    const next = new Set(desktop.matches ? root.querySelectorAll('#build-card-view, #ranking-card-dialog .ranking-card-body') : []);
    for (const host of hosts) {
      if (next.has(host)) continue;
      resize.unobserve(host);
      hosts.delete(host);
      host.removeAttribute('data-desktop-card-scale');
      for (const prop of ['width', 'scale', 'margin']) host.style.removeProperty('--desktop-card-' + prop);
    }
    for (const host of next) {
      if (hosts.has(host)) continue;
      hosts.add(host);
      resize.observe(host);
      measureHost(host);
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
