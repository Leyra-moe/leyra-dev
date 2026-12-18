import { rankingDetail } from './game-database.mjs?v=20261218.dev-public-showcase-rebase';
import { isGameAsset } from './game.mjs?v=20261207.build-card-release';

export function connectEventWishPreview(page) {
  const panel = document.createElement('aside');
  if (typeof panel.showPopover !== 'function') return () => {};
  const selector = 'a[data-event-wish-id]';
  const hovering = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const events = new AbortController();
  const options = { signal: events.signal };
  panel.id = 'event-wish-preview';
  panel.className = 'ranking-preview calendar-wish-preview';
  panel.setAttribute('popover','manual');
  panel.setAttribute('role','tooltip');
  panel.hidden = true;
  page.append(panel);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  let target, timeout, focused, pointerIn;
  const close = () => {
    clearTimeout(timeout);
    if (target) target.removeAttribute('aria-describedby');
    target = null;
    pointerIn = false;
    if (panel.matches(':popover-open')) panel.hidePopover();
    panel.hidden = true;
  };
  const position = () => {
    if (!target || panel.hidden) return;
    if (!target.isConnected) return close();
    const rect = target.getBoundingClientRect();
    const margin = 10, gap = 7, { offsetWidth:width, offsetHeight:height } = panel;
    if (rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) return close();
    const left = rect.left + rect.width / 2 - width / 2;
    const top = rect.top >= margin + gap + height ? rect.top - gap - height : rect.bottom + gap;
    panel.style.left = Math.max(margin, Math.min(left, innerWidth - width - margin)) + 'px';
    panel.style.top = Math.max(margin, Math.min(top, innerHeight - height - margin)) + 'px';
  };
  const paint = (link, item) => {
    const name = link.querySelector('.calendar-wish-name').textContent;
    const weapon = link.dataset.eventWishCategory === 'weapons';
    const imgSrc = link.querySelector('img')?.src;
    const body = el('div',null,'ranking-preview-content');
    const heading = el('div',null,'ranking-preview-title');
    if (isGameAsset(imgSrc)) {
      const img = el('img',null,'ranking-preview-icon');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.src = imgSrc;
      heading.append(img);
    }
    const text = el('div');
    text.append(el('strong', name), el('small', [
      /^[1-5]$/.test(link.dataset.rarity) ? link.dataset.rarity + '★' : '', item?.weapon ?? (weapon ? 'Weapon' : 'Character')
    ].filter(Boolean).join(' · ')));
    heading.append(text);
    body.append(heading);
    const level90 = Array.isArray(item?.detail?.levels) ? item.detail.levels.find(row => String(row.label) === '90') : null;
    const atk = Number.isFinite(level90?.atk) ? ['Base ATK · Lv. 90', String(Math.round(level90.atk))] :
      ['Base ATK · Lv. 1', Number.isFinite(item?.baseAtk) ? String(Math.round(item.baseAtk)) : ''];
    const facts = weapon
      ? [atk, ['Secondary stat',item?.secondary]]
      : [['Element',item?.element], ['Region',item?.region]];
    const stats = el('dl',null,'ranking-preview-stats');
    for (const [label,value] of facts) {
      if (!value) continue;
      const row = el('div');
      row.append(el('dt',label),el('dd',value));
      stats.append(row);
    }
    if (stats.childElementCount) body.append(stats);
    panel.replaceChildren(body);
  };
  const open = link => {
    close();
    if (!link.isConnected) return;
    target = link;
    paint(link);
    link.setAttribute('aria-describedby',panel.id);
    panel.hidden = false;
    panel.showPopover();
    position();
    const category = link.dataset.eventWishCategory, id = link.dataset.eventWishId;
    void rankingDetail(category,id).then(data => {
      if (target !== link || !link.isConnected || panel.hidden || !data?.item) return;
      paint(link,data.item);
      position();
    }).catch(() => { /* Keep the item name and rarity if the database is unavailable. */ });
  };
  const schedule = (link, delay) => {
    clearTimeout(timeout);
    if (target && target !== link) close();
    if (target !== link) timeout = setTimeout(() => open(link),delay);
  };
  const leave = () => {
    clearTimeout(timeout);
    if (!pointerIn && target !== focused) timeout = setTimeout(close,180);
  };
  page.addEventListener('pointerover',event => {
    if (event.pointerType !== 'mouse') return;
    const link = event.target.closest(selector);
    if (link && !link.contains(event.relatedTarget)) schedule(link,200);
  },options);
  page.addEventListener('pointerout',event => {
    if (event.pointerType !== 'mouse') return;
    const link = event.target.closest(selector);
    if (link && !link.contains(event.relatedTarget)) leave();
  },options);
  page.addEventListener('focusin',event => {
    focused = event.target.closest(selector);
    if (focused && hovering.matches && focused.matches(':focus-visible')) schedule(focused,100);
  },options);
  page.addEventListener('focusout',event => { if (focused === event.target) { focused = null; leave(); } },options);
  page.addEventListener('click',event => { if (event.target.closest(selector)) close(); },options);
  panel.addEventListener('pointerenter',() => { pointerIn = true; clearTimeout(timeout); },options);
  panel.addEventListener('pointerleave',() => { pointerIn = false; leave(); },options);
  document.addEventListener('keydown',event => { if (event.key === 'Escape' && target) close(); },options);
  window.addEventListener('resize',position,options);
  window.addEventListener('scroll',position,{...options,capture:true});
  // Event snapshots can be replaced when switching tabs, servers, or refreshing.
  const list = page.querySelector('[data-calendar-list]');
  const observer = new MutationObserver(() => { if (target && !target.isConnected) close(); });
  observer.observe(list,{childList:true});
  return () => { close(); observer.disconnect(); events.abort(); panel.remove(); };
}
