import { icon } from './icons.mjs?v=20261224.standard-color';
import { artistName, defaultFraming, dragSplash, imageDataUrl, imageFromClipboard, maxZoom, naturalSize, normalizeImage,
  readSplash, readStandard, sampleStops, showSplash, splashKey, standardSource, standardStops, useStore, writeStandard, zoomSplash } from './card-local-splash.mjs?v=20261224.vivid-color';

const toggle = (attributes, label) => `<label class="card-editor-toggle"><span>${label}</span><input type="checkbox" role="switch" ${attributes}></label>`;
export function cardEditorMarkup(settings) {
  const shown = field => settings?.[field] !== false ? ' checked' : '';
  return `<section id="card-settings" class="card-editor" aria-labelledby="card-settings-title" hidden>
      <h2 id="card-settings-title" tabindex="-1">Edit Build Card</h2>
      <div class="card-editor-groups">
        <div class="card-editor-group" data-editor-art>
          <h3>Artwork</h3>
          <div class="card-editor-image">
            <img data-art-thumb alt="" draggable="false" hidden>
            <button type="button" class="button" data-art-choose>${icon('image')}<span>Choose image</span></button>
            <button type="button" class="button card-editor-quiet" data-art-reset hidden>Original artwork</button>
            <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Artwork file" hidden>
          </div>
          <label class="card-editor-paste"><input type="text" data-art-paste aria-label="Paste an image" placeholder="Or paste an image here" autocomplete="off" spellcheck="false"></label>
        </div>
        <div class="card-editor-group" data-editor-framing hidden>
          <h3>Zoom</h3>
          <div class="card-editor-zoom">
            <button type="button" data-art-zoom-out aria-label="Zoom out" title="Zoom out">${icon('minus')}</button>
            <input type="range" min="100" max="${maxZoom}" step="1" value="100" aria-label="Zoom" data-art-zoom>
            <button type="button" data-art-zoom-in aria-label="Zoom in" title="Zoom in">${icon('plus')}</button>
            <button type="button" data-art-whole aria-label="Show the whole image" title="Show the whole image" aria-pressed="false">${icon('fit')}</button>
            <button type="button" data-art-center aria-label="Reset position and zoom" title="Reset position and zoom">${icon('restore')}</button>
          </div>
          <input class="card-editor-artist" type="text" data-art-artist maxlength="48" autocomplete="off" aria-label="Artist name (optional)" placeholder="Artist name (optional)">
        </div>
        <div class="card-editor-group" role="group" aria-label="Show on card">
          <h3>Show on card</h3>
          <div class="card-editor-toggles">
            ${toggle('data-art-adaptive', 'Adaptive color')}
            ${toggle(`name="showName"${shown('showName')}`, 'Player name')}
            ${toggle(`name="showUid"${shown('showUid')}`, 'UID')}
            ${toggle(`name="showCv"${shown('showCv')}`, 'Crit Value')}
            <div data-rank-toggle hidden>${toggle(`name="showRank"${shown('showRank')}`, 'Leaderboard rank')}</div>
          </div>
        </div>
      </div>
      <p data-art-status role="status"></p>
      <div class="card-editor-actions">
        <button type="button" class="button primary" data-editor-done>Done</button>
        <button type="button" class="button" data-editor-cancel>Cancel</button>
        <span>Saved in this browser only.</span>
      </div>
    </section>`;
}

// Edits the mounted card directly: the artwork is dragged on the card itself.
export function connectCardEditor(section, card, build, { onChange = () => {}, onClose = () => {} } = {}) {
  const key = splashKey(build);
  const find = name => section.querySelector(`[data-${name}]`);
  const [choose, reset, thumb, paste, framingGroup, zoom, whole, artist, status] =
    ['art-choose', 'art-reset', 'art-thumb', 'art-paste', 'editor-framing', 'art-zoom', 'art-whole', 'art-artist', 'art-status'].map(find);
  const file = section.querySelector('input[type="file"]');
  const adaptive = find('art-adaptive');
  const art = () => card?.querySelector('.card-character');
  let selected = null;
  let standard = null; // Adaptive color of the standard artwork; off unless chosen.
  let before = null;
  let surface = null;
  let listeners = null;
  let busy = false;
  let unsaved = false;
  let saveTimer, stopsTimer;
  let version = 0;
  let writeTail = Promise.resolve();

  const image = () => art()?.querySelector('.card-art-image');
  const frameSize = () => {
    const box = art()?.querySelector('.card-art-frame')?.getBoundingClientRect();
    return box && { width: box.width, height: box.height };
  };
  const write = artwork => {
    const { src, ...record } = artwork ?? {};
    const request = writeTail.then(() => useStore('readwrite', store => artwork ? store.put(record, key) : store.delete(key)));
    writeTail = request.catch(() => {});
    return request;
  };
  const showState = () => {
    const custom = Boolean(selected);
    framingGroup.hidden = reset.hidden = thumb.hidden = !custom;
    adaptive.closest('label').hidden = !custom && !art()?.querySelector('.card-splash');
    choose.querySelector('span').textContent = custom ? 'Change image' : 'Choose image';
    if (custom) { if (thumb.getAttribute('src') !== selected.src) thumb.src = selected.src; }
    else thumb.removeAttribute('src');
    zoom.value = selected?.zoom ?? 100;
    zoom.style.setProperty('--zoom-share', (zoom.value - 100) / (maxZoom - 100) * 100 + '%');
    zoom.setAttribute('aria-valuetext', Math.round(zoom.value) + '%');
    whole.setAttribute('aria-pressed', String(Boolean(selected?.whole)));
    adaptive.checked = custom ? selected.adaptive : Boolean(standard);
    if (section.ownerDocument.activeElement !== artist) artist.value = selected?.artist ?? '';
    if (surface) surface.hidden = !custom;
  };
  const refreshStops = () => {
    clearTimeout(stopsTimer);
    stopsTimer = undefined;
    const size = frameSize(), current = image();
    if (!selected || !current?.naturalWidth || !size?.width) return;
    const stops = sampleStops(current, selected, size);
    if (stops) { selected = { ...selected, stops }; showSplash(card, selected); }
  };
  const flush = () => {
    clearTimeout(saveTimer);
    if (!unsaved || busy || !selected) return writeTail;
    refreshStops();
    unsaved = false;
    const saved = version;
    return write(selected).then(() => { if (saved === version && !busy) status.textContent = ''; })
      .catch(() => { status.textContent = 'Changes could not be saved in this browser.'; });
  };
  const update = change => {
    if (busy || !selected) return;
    selected = { ...selected, ...change };
    version++;
    unsaved = true;
    showSplash(card, selected);
    showState();
    onChange();
    // Colors follow the artwork while it moves, without sampling on every pointer event.
    stopsTimer ??= setTimeout(refreshStops, 90);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 400);
  };
  const setZoom = value => {
    const size = frameSize(), current = image();
    if (selected && size && current?.naturalWidth) update(zoomSplash(naturalSize(current), size, selected, value));
  };
  const setBusy = value => {
    busy = value;
    for (const control of section.querySelectorAll('.card-editor-groups :is(button, input)')) control.disabled = value;
  };
  const replace = async next => {
    if (busy || !key) return;
    void flush();
    setBusy(true);
    status.textContent = next ? 'Preparing image…' : '';
    try {
      const artwork = next ? await normalizeImage(next) : null;
      if (artwork) artwork.src = await imageDataUrl(artwork.blob);
      await write(artwork);
      selected = artwork;
      unsaved = false;
      version++;
      showSplash(card, artwork, standard);
      onChange();
      status.textContent = '';
      if (artwork) {
        await image()?.decode().catch(() => {});
        refreshStops();
        void write(selected);
      }
    } catch (error) {
      status.textContent = error.message || 'The image could not be saved in this browser.';
    } finally { setBusy(false); showState(); }
  };

  const writeTone = tone => {
    const request = writeTail.then(() => writeStandard(key, tone));
    writeTail = request.catch(() => {});
    return request;
  };
  const setStandard = async enabled => {
    if (busy || !key) return;
    setBusy(true);
    status.textContent = '';
    try {
      const stops = enabled ? await standardStops(standardSource(card)) : null;
      if (enabled && !stops) throw new Error('The colors of this artwork could not be read.');
      standard = stops ? { stops } : null;
      showSplash(card, null, standard);
      onChange();
      await writeTone(standard).catch(() => { throw new Error('Changes could not be saved in this browser.'); });
    } catch (error) { status.textContent = error.message; }
    finally { setBusy(false); showState(); }
  };

  const pointers = new Map();
  let start = null;
  const begin = () => {
    const points = [...pointers.values()];
    start = { framing: selected, points, distance: points.length > 1 ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) : 0 };
  };
  const move = event => {
    if (!pointers.has(event.pointerId) || !selected || !start) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.values()], size = frameSize(), current = image();
    if (!size || !current?.naturalWidth) return;
    const middle = list => ({ x: list.reduce((sum, p) => sum + p.x, 0) / list.length, y: list.reduce((sum, p) => sum + p.y, 0) / list.length });
    const from = middle(start.points), to = middle(points);
    let next = start.framing;
    if (points.length > 1 && start.distance > 10) {
      next = zoomSplash(naturalSize(current), size, next, next.zoom * Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) / start.distance);
    }
    const { x, y, shift, zoom: scale } = dragSplash(naturalSize(current), size, next, to.x - from.x, to.y - from.y);
    surface.toggleAttribute('data-moved', true);
    update({ x, y, shift, zoom: scale });
  };
  const end = event => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size) begin();
    else { start = null; void flush(); }
  };
  const mountSurface = () => {
    const host = art();
    if (!host) return;
    surface = section.ownerDocument.createElement('button');
    surface.type = 'button';
    surface.className = 'card-art-drag';
    surface.setAttribute('aria-label', 'Move artwork. Use the arrow keys.');
    surface.innerHTML = `<span>${icon('move')}Drag to move</span>`;
    surface.addEventListener('pointerdown', event => {
      if (busy || event.button !== 0 || pointers.size > 1) return;
      surface.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      begin();
    });
    surface.addEventListener('pointermove', move);
    surface.addEventListener('lostpointercapture', end);
    surface.addEventListener('keydown', event => {
      const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[event.key];
      const size = frameSize(), current = image();
      if (!step || !selected || !size || !current?.naturalWidth) return;
      event.preventDefault();
      update(dragSplash(naturalSize(current), size, selected, ...step));
    });
    host.append(surface);
  };

  const close = () => {
    if (section.hidden) return;
    void flush();
    listeners?.abort();
    surface?.remove();
    surface = listeners = null;
    pointers.clear();
    section.hidden = true;
    section.parentElement?.removeAttribute('data-card-editing');
    onClose();
  };
  const cancel = async () => {
    const previous = before;
    for (const [name, checked] of Object.entries(previous.fields)) {
      const input = section.querySelector(`input[name="${name}"]`);
      if (input.checked === checked) continue;
      input.checked = checked;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (previous.standard !== standard) {
      standard = previous.standard;
      void writeTone(standard).catch(() => {});
      if (!selected) showSplash(card, null, standard);
      onChange();
    }
    if (previous.artwork !== selected) {
      clearTimeout(saveTimer);
      clearTimeout(stopsTimer);
      stopsTimer = undefined;
      unsaved = false;
      version++;
      selected = previous.artwork;
      showSplash(card, selected, standard);
      onChange();
      void write(selected).catch(() => {});
      showState();
    }
    close();
  };
  const open = async ({ focus = true } = {}) => {
    if (!section.hidden) return;
    section.hidden = false;
    section.parentElement?.setAttribute('data-card-editing', '');
    mountSurface();
    listeners = new AbortController();
    const { signal } = listeners;
    const doc = section.ownerDocument;
    doc.addEventListener('keydown', event => {
      if (!section.isConnected) { listeners?.abort(); return; }
      if (event.key === 'Escape' && !doc.querySelector('dialog[open]')) close();
    }, { signal });
    doc.addEventListener('paste', event => {
      if (!section.isConnected) { listeners?.abort(); return; }
      if (event.target !== paste && event.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      const pasted = imageFromClipboard(event.clipboardData);
      if (!pasted && event.target !== paste) return;
      event.preventDefault();
      if (pasted) void replace(pasted);
      else status.textContent = 'Copy the image itself, not its link or file name.';
    }, { signal });
    for (const target of [card, section]) {
      target.addEventListener('dragover', event => {
        if ([...event.dataTransfer?.types ?? []].includes('Files')) event.preventDefault();
      }, { signal });
      target.addEventListener('drop', event => {
        const dropped = imageFromClipboard(event.dataTransfer);
        if (!event.dataTransfer?.files?.length) return;
        event.preventDefault();
        if (dropped) void replace(dropped);
      }, { signal });
    }
    before = null;
    setBusy(true);
    selected = await readSplash(key).catch(() => null);
    standard = await readStandard(key);
    if (selected) showSplash(card, selected);
    before = { artwork: selected, standard, fields: Object.fromEntries([...section.querySelectorAll('input[name]')].map(input => [input.name, input.checked])) };
    setBusy(false);
    showState();
    if (focus) section.querySelector('h2').focus({ preventScroll: true });
  };

  choose.addEventListener('click', () => file.click());
  file.addEventListener('change', () => {
    const next = file.files?.[0];
    file.value = '';
    if (next) void replace(next);
  });
  paste.addEventListener('input', () => { paste.value = ''; });
  reset.addEventListener('click', () => void replace(null));
  zoom.addEventListener('input', () => setZoom(+zoom.value));
  zoom.addEventListener('change', () => void flush());
  find('art-zoom-out').addEventListener('click', () => setZoom((selected?.zoom ?? 100) - 10));
  find('art-zoom-in').addEventListener('click', () => setZoom((selected?.zoom ?? 100) + 10));
  whole.addEventListener('click', () => update({ x: 50, y: 50, zoom: 100, shift: 0, whole: !selected?.whole,
    ...(selected?.whole ? defaultFraming(naturalSize(image())) : {}) }));
  find('art-center').addEventListener('click', () => update(defaultFraming(naturalSize(image()))));
  adaptive.addEventListener('change', () => {
    if (selected) update({ adaptive: adaptive.checked });
    else void setStandard(adaptive.checked);
  });
  artist.addEventListener('input', () => update({ artist: artistName(artist.value) }));
  artist.addEventListener('blur', () => { artist.value = artistName(artist.value); });
  find('editor-done').addEventListener('click', close);
  find('editor-cancel').addEventListener('click', () => { if (before) void cancel(); });
  return { open, close, flushAdjustments: flush };
}
