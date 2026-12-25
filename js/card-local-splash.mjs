import { artworkTone } from './card-tone.mjs?v=20261224.vivid-color';

// Only browser-local image blobs are used here. No account, backup, or network API.
const rasterTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const maxFileSizeMB = 25;
const maxFileSize = maxFileSizeMB * 1024 * 1024;
const originals = new WeakMap();
const paints = new WeakMap();

export function splashKey(build) {
  const id = /^(?:c-)?(\d{1,10}(?:-\d{1,10})?)$/.exec(String(build?.characterId ?? ''))?.[1];
  const name = typeof build?.name === 'string' ? build.name.trim().toLowerCase() : '';
  return id ? 'id:' + id : name ? 'name:' + name : null;
}

function openStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('leyra-custom-splasharts', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function useStore(mode, operation) {
  const db = await openStore();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('images', mode);
      const request = operation(transaction.objectStore('images'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('Storage unavailable.'));
    });
  } finally { db.close(); }
}

export function imageDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function imageFromClipboard(data) {
  if (!data) return null;
  const files = Array.from(data.files ?? []);
  for (const item of data.items ?? []) {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) continue;
    const file = item.getAsFile();
    if (file) files.push(file);
  }
  return files.find(file => rasterTypes.has(file.type)) ??
    files.find(file => file.type.startsWith('image/')) ?? null;
}

// Framing: x/y align the image inside the art area (0 = left/top, 100 = right/bottom), zoom enlarges it.
// "whole" shows the complete image; otherwise it fills the area. "shift" moves it further left or right than its
// own size allows, in percent of the area; the free side then shows the color of the card.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const number = (value, min, max, fallback) => typeof value === 'number' && Number.isFinite(value)
  ? Math.round(clamp(value, min, max) * 10) / 10 : fallback;
export const maxZoom = 300;
const maxShift = 45;
// Tall pictures usually have the face near the top.
export const defaultFraming = size => ({ x: 50, y: size?.width < size?.height ? 13 : 30, zoom: 100, shift: 0, whole: false });
export function splashFraming(value, size) {
  const start = defaultFraming(size);
  // Artwork saved before this framing used other units and starts at the new default.
  if (value?.version !== 2) return start;
  return { x: number(value.x, 0, 100, start.x), y: number(value.y, 0, 100, start.y),
    zoom: number(value.zoom, 100, maxZoom, start.zoom), shift: number(value.shift, -maxShift, maxShift, 0), whole: value.whole === true };
}
const validSize = size => [size?.width, size?.height].every(value => Number.isFinite(value) && value > 0);
// The drawn image in frame units; slack is the free space (negative while the image is larger than the frame).
export function splashRect(image, frame, framing) {
  if (!validSize(image) || !validSize(frame)) return null;
  const fit = framing.whole ? Math.min : Math.max;
  const scale = fit(frame.width / image.width, frame.height / image.height) * framing.zoom / 100;
  const width = image.width * scale, height = image.height * scale;
  const slackX = frame.width - width, slackY = frame.height - height;
  return { width, height, slackX, slackY, left: slackX * framing.x / 100 + frame.width * (framing.shift ?? 0) / 100, top: slackY * framing.y / 100 };
}
const alignment = (offset, slack, fallback) => Math.abs(slack) < .5 ? fallback : number(offset / slack * 100, 0, 100, fallback);
// Sideways the image first uses its spare width, then moves beyond it.
function placeSideways(left, slack, frame, fallback) {
  const inside = clamp(left, Math.min(0, slack), Math.max(0, slack));
  return { x: alignment(inside, slack, fallback), shift: number((left - inside) / frame.width * 100, -maxShift, maxShift, 0) };
}
export function dragSplash(image, frame, framing, deltaX, deltaY) {
  const rect = splashRect(image, frame, framing);
  if (!rect) return framing;
  return { ...framing, ...placeSideways(rect.left + deltaX, rect.slackX, frame, framing.x), y: alignment(rect.top + deltaY, rect.slackY, framing.y) };
}
// Zoom around the middle of the art area.
export function zoomSplash(image, frame, framing, zoom) {
  const next = { ...framing, zoom: number(zoom, 100, maxZoom, framing.zoom) };
  const before = splashRect(image, frame, framing), after = splashRect(image, frame, next);
  if (!before || !after) return next;
  const place = (size, start, length) => size / 2 - (size / 2 - start) / length.before * length.after;
  return { ...next,
    ...placeSideways(place(frame.width, before.left, { before:before.width, after:after.width }), after.slackX, frame, framing.x),
    y: alignment(place(frame.height, before.top, { before:before.height, after:after.height }), after.slackY, framing.y) };
}
export function paintFraming(image, { x, y, zoom, whole, shift = 0 }) {
  Object.assign(image.style, {
    width: zoom + '%', height: zoom + '%',
    left: (100 - zoom) * x / 100 + shift + '%', top: (100 - zoom) * y / 100 + '%',
    objectFit: whole ? 'contain' : 'cover', objectPosition: x + '% ' + y + '%',
  });
}

export function artworkColor(pixels) {
  const sums = [0, 0, 0];
  let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const channels = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const [max, min] = [Math.max(...channels), Math.min(...channels)];
    const light = (max + min) / 510;
    const weight = pixels[i + 3] / 255 * (.1 + (max - min) / 255) * (1 - .8 * Math.abs(light - .48));
    total += weight;
    for (let j = 0; j < 3; j++) sums[j] += channels[j] * weight;
  }
  return total > 0 ? '#' + sums.map(sum => Math.round(sum / total).toString(16).padStart(2, '0')).join('') : null;
}

export const artworkRows = 5;
// The artwork's colors from top to bottom. The side next to the stats counts more, so the card continues it.
export function artworkStops(pixels, width) {
  const height = Math.floor(pixels.length / (4 * width));
  if (!Number.isInteger(width) || width < 1 || height < artworkRows) return null;
  const colors = Array.from({ length: artworkRows }, (_, row) => {
    const sums = [0, 0, 0];
    let total = 0;
    for (let y = Math.floor(row * height / artworkRows); y < Math.floor((row + 1) * height / artworkRows); y++) {
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4, alpha = pixels[index + 3] / 255;
        if (alpha < .1) continue;
        const rgb = [pixels[index], pixels[index + 1], pixels[index + 2]];
        const max = Math.max(...rgb);
        const weight = alpha * (.03 + ((max - Math.min(...rgb)) / 255) ** 2) * (x > width * .55 ? 1.6 : .7) * (max < 28 ? .3 : 1);
        for (let channel = 0; channel < 3; channel++) sums[channel] += rgb[channel] * weight;
        total += weight;
      }
    }
    return total ? '#' + sums.map(sum => Math.round(sum / total).toString(16).padStart(2, '0')).join('') : null;
  });
  const first = colors.find(Boolean);
  if (!first) return null;
  return colors.reduce((result, color) => [...result, color ?? result.at(-1) ?? first], []);
}

export const naturalSize = image => ({ width: image.naturalWidth, height: image.naturalHeight });
export function sampleStops(image, framing, size = { width: 3, height: 2 }) {
  const canvas = (image.ownerDocument ?? document).createElement('canvas');
  canvas.width = 60;
  canvas.height = 40;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const rect = splashRect(naturalSize(image), size, framing);
  if (!context || !rect) return null;
  try {
    const scaleX = canvas.width / size.width, scaleY = canvas.height / size.height;
    context.drawImage(image, rect.left * scaleX, rect.top * scaleY, rect.width * scaleX, rect.height * scaleY);
    return artworkStops(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width);
  } catch { return null; }
}
// Raised when the way colors are picked changes, so saved artwork is sampled again.
const sampling = 2;
const isHexColor = color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
const validStops = stops => Array.isArray(stops) && stops.length === artworkRows && stops.every(isHexColor) ? stops : null;
function paintStops(card, stops) {
  if (!card) return;
  // The comparison under the profile's Build Card takes the same colors.
  const comparison = card.closest('#build-card-view')?.parentElement?.querySelector(':scope > [data-build-comparison]');
  for (const { style } of [card, comparison].filter(Boolean)) for (let index = 0; index < artworkRows; index++) {
    if (stops) style.setProperty('--card-art-' + (index + 1), artworkTone(stops[index]));
    else style.removeProperty('--card-art-' + (index + 1));
  }
}

// Adaptive color for the standard artwork is a choice per character, stored next to the own artwork.
const standardKey = key => key + '#standard';
export async function readStandard(key) {
  if (!key) return null;
  const stored = await useStore('readonly', store => store.get(standardKey(key))).catch(() => null);
  const stops = validStops(stored?.stops);
  return stops ? { stops } : null;
}
export const writeStandard = (key, tone) => useStore('readwrite',
  store => tone ? store.put({ stops: tone.stops }, standardKey(key)) : store.delete(standardKey(key)));
// The artwork's own server has to allow reading its pixels.
export async function standardStops(source) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.referrerPolicy = 'no-referrer';
  image.src = source;
  try { await image.decode(); } catch { return null; }
  const size = naturalSize(image);
  return sampleStops(image, { x: 50, y: 50, zoom: 100, whole: true }, size);
}
export const standardSource = root => root?.querySelector('.card-character > .card-splash')?.currentSrc ?? '';

export async function normalizeImage(file) {
  if (!rasterTypes.has(file.type) || !file.size || file.size > maxFileSize) {
    throw new Error(`Choose a PNG, JPG or WebP up to ${maxFileSizeMB} MB.`);
  }
  const src = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = src;
    try { await image.decode(); } catch { throw new Error('This image could not be opened.'); }
    const scale = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not prepare the image.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const framing = defaultFraming(canvas);
    const blob = await new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('This image could not be saved.')), 'image/webp', .94));
    return { blob, version: 2, ...framing, stops: sampleStops(image, framing), sampling, adaptive: true };
  } finally { URL.revokeObjectURL(src); }
}

export function artistName(value) {
  return typeof value === 'string'
    ? Array.from(value.replace(/[\p{Cc}\p{Bidi_Control}]/gu,'').replace(/\s+/gu,' ').trim()).slice(0,48).join('').trimEnd()
    : '';
}

function paintArtistCredit(art, value) {
  const name = artistName(value);
  let meta = art.querySelector(':scope > .card-character-meta');
  let credit = meta?.querySelector(':scope > .card-artist-credit');
  if (!name) {
    credit?.remove();
    if (meta?.hasAttribute('data-art-credit-only')) meta.remove();
    return;
  }
  const doc = art.ownerDocument;
  if (!meta) {
    meta = doc.createElement('div');
    meta.className = 'card-character-meta';
    meta.setAttribute('data-art-credit-only','');
    art.append(meta);
  }
  if (!credit) {
    credit = doc.createElement('span');
    credit.className = 'card-artist-credit';
    credit.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6 4-4a2.1 2.1 0 0 1 3 3l-8 9-3-3 4-5Z"/><path d="M12 14c1 2-.4 5-3 5-2 0-3.5.5-5 2 .3-2.2-1.6-4.1.1-6.2C5.7 12.7 8.5 13 10 14"/></svg><bdi></bdi>';
    meta.prepend(credit);
  }
  credit.title = 'Artwork credit: ' + name;
  credit.querySelector('bdi').textContent = name;
}

export async function readSplash(key) {
  if (!key) return null;
  let stored;
  try { stored = await useStore('readonly', store => store.get(key)); }
  catch { return null; }
  const blob = stored instanceof Blob ? stored : stored?.blob; // Keep existing local images.
  if (!(blob instanceof Blob) || !rasterTypes.has(blob.type)) return null;
  const src = await imageDataUrl(blob);
  const image = new Image();
  image.src = src;
  try { await image.decode(); } catch { return null; }
  const framing = splashFraming(stored, naturalSize(image));
  return { blob, version: 2, ...framing, adaptive: stored.adaptive !== false,
    sampling, stops: (stored.sampling === sampling && validStops(stored.stops)) || sampleStops(image, framing), artist: artistName(stored.artist), src };
}

// Where the image does not reach the edge of the art area, it fades out: a complete image into its blurred copy,
// a moved one into the color of the card.
const framings = new WeakMap();
const frameObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => {
  for (const { target } of entries) {
    if (target.isConnected) featherEdges(target);
    else frameObserver.unobserve(target);
  }
}) : null;
// The visible picture per axis inside the image element (0-1), and which of its edges leave a gap.
export function edgeGaps(image, frame, framing) {
  const rect = splashRect(image, frame, framing);
  if (!rect) return null;
  const axis = (start, length, size, align, shift) => {
    const box = size * framing.zoom / 100, offset = (size - box) * align / 100 + size * shift / 100;
    const from = Math.max(start, offset), to = Math.min(start + length, offset + box);
    return { from: (from - offset) / box, to: (to - offset) / box, before: from > .5, after: to < size - .5 };
  };
  return { x: axis(rect.left, rect.width, frame.width, framing.x, framing.shift ?? 0), y: axis(rect.top, rect.height, frame.height, framing.y, 0) };
}
export function edgeStops({ from, to, before, after }) {
  const soft = (to - from) * .22;
  return [...before ? [[from, 0], [from + soft, 1]] : [[0, 1]], ...after ? [[to - soft, 1], [to, 0]] : [[1, 1]]];
}
function featherEdges(image) {
  const framing = framings.get(image);
  const frame = image.parentElement;
  const gaps = framing && frame && edgeGaps(naturalSize(image), { width: frame.clientWidth, height: frame.clientHeight }, framing);
  const open = gaps ? ['x', 'y'].filter(name => gaps[name].before || gaps[name].after) : [];
  const gradient = name => `linear-gradient(${name === 'x' ? '90deg' : '180deg'}, ${edgeStops(gaps[name])
    .map(([position, alpha]) => `${alpha ? '#000' : 'transparent'} ${(position * 100).toFixed(2)}%`).join(', ')})`;
  frame?.toggleAttribute('data-gap', open.length > 0 && framing.whole);
  image.style.maskImage = open.map(gradient).join(', ') || 'none';
  image.style.maskComposite = open.length > 1 ? 'intersect' : '';
}
export function refreshArtFrame(root) {
  for (const image of root?.querySelectorAll('.card-art-image') ?? []) featherEdges(image);
}

// Paint a chosen artwork right away; a slower stored read must not replace it.
export function showSplash(root, artwork, standard = null) {
  const art = root?.querySelector('.card-character');
  if (!art) return;
  paints.delete(art);
  applySplash(art, artwork, standard);
}

function applySplash(art, artwork, standard) {
  paintArtistCredit(art, artwork?.artist);
  paintStops(art.closest('.personal-card'), (artwork ? artwork.adaptive : standard) ? validStops((artwork ?? standard).stops) : null);
  let frame = art.querySelector(':scope > .card-art-frame');
  if (!artwork) {
    const original = originals.get(art);
    if (frame && original) frame.replaceWith(original);
    else frame?.remove();
    originals.delete(art);
    return;
  }
  if (!frame) {
    const doc = art.ownerDocument;
    frame = doc.createElement('div');
    frame.className = 'card-art-frame';
    for (const name of ['card-art-fill', 'card-art-image']) {
      const image = doc.createElement('img');
      image.className = name;
      image.alt = '';
      image.draggable = false;
      frame.append(image);
    }
    frame.lastElementChild.addEventListener('load', event => featherEdges(event.currentTarget));
    const original = art.querySelector(':scope > .card-splash');
    if (original) { originals.set(art, original); original.replaceWith(frame); }
    else art.prepend(frame);
  }
  const [fill, image] = frame.children;
  for (const layer of [fill, image]) if (layer.getAttribute('src') !== artwork.src) layer.src = artwork.src;
  paintFraming(image, artwork);
  framings.set(image, artwork);
  frameObserver?.observe(image);
  featherEdges(image);
}

export async function paintLocalSplash(root, build) {
  const art = root?.querySelector('.card-character');
  if (!art) return;
  const token = {};
  paints.set(art, token);
  const key = splashKey(build);
  const artwork = await readSplash(key).catch(() => null);
  const standard = artwork ? null : await readStandard(key);
  if (paints.get(art) === token && root.contains(art)) applySplash(art, artwork, standard);
}

