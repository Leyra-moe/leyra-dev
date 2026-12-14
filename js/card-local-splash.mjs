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

async function useStore(mode, operation) {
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

function imageDataUrl(file) {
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

const defaultPosition = Object.freeze({ x: 50, y: 40 });
const wholeImagePosition = Object.freeze({ x: 50, y: 50 });
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export function splashPosition(value) {
  return Object.fromEntries(Object.entries(defaultPosition).map(([axis, fallback]) =>
    [axis, typeof value?.[axis] === 'number' && Number.isFinite(value[axis])
      ? Math.round(clamp(value[axis], 0, 100)) : fallback]));
}

// Keep legacy cover-crop positions separate. A dimension can have zero cover
// overflow; frame-relative panning still moves the artwork on that axis.
// The center can travel as far as the frame edge, not beyond it.
const panLimit = 50;
export function splashPan(value) {
  const clean = coordinate => typeof coordinate === 'number' && Number.isFinite(coordinate)
    ? Math.round(clamp(coordinate, -panLimit, panLimit) * 10) / 10 || 0 : 0;
  return { panX: clean(value?.panX), panY: clean(value?.panY) };
}

export function splashDragPosition(start, point, size) {
  const delta = (origin, destination, length) =>
    Number.isFinite(origin) && Number.isFinite(destination) && Number.isFinite(length) && length > 0
      ? (destination - origin) / length * 100 : 0;
  return splashPan({
    panX: start.panX + delta(start.px, point.clientX, size.width),
    panY: start.panY + delta(start.py, point.clientY, size.height),
  });
}

const defaultFraming = Object.freeze({ zoom: 110, fit: true });
export function splashFraming(value) {
  return {
    zoom: typeof value?.zoom === 'number' && Number.isFinite(value.zoom)
      ? Math.round(clamp(value.zoom, 100, 200)) : defaultFraming.zoom,
    fit: value?.fit !== false,
  };
}

export function splashTransform(value) {
  const { panX, panY } = splashPan(value);
  const { zoom } = splashFraming(value);
  return [panX || panY ? `translate(${panX}%, ${panY}%)` : '', zoom === 100 ? '' : `scale(${zoom / 100})`].filter(Boolean).join(' ');
}

// Keep the crop anchored to the card, not to the moving image. Both the browser
// and PNG renderer use the same feather stops in frame-relative coordinates.
const framedImages = new WeakMap();
const framingObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => {
  for (const {target} of entries) {
    if (!target.isConnected) framingObserver.unobserve(target);
    else refreshFraming(target);
  }
}) : null;

function refreshFraming(image) {
  const value = framedImages.get(image);
  if (!value) return;
  const { zoom } = splashFraming(value);
  if (zoom === 100) {
    delete image.dataset.artFeather;
    image.style.maskImage = 'none';
    image.style.maskComposite = '';
    image.style.clipPath = '';
    return;
  }
  const factor = zoom / 100;
  const {panX,panY} = splashPan(value);
  const inverse = (fraction, pan) => (fraction - .5 - pan / 100) / factor + .5;
  image.style.clipPath = `inset(${inverse(0,panY)*100}% ${(1-inverse(1,panX))*100}% ${(1-inverse(1,panY))*100}% ${inverse(0,panX)*100}%)`;
  const crop = visibleSplashCrop({width:image.naturalWidth,height:image.naturalHeight},
    {width:image.clientWidth,height:image.clientHeight}, value);
  if (!crop) {
    delete image.dataset.artFeather;
    image.style.maskImage = 'none';
    return;
  }
  const [left,top,width,height] = crop.target;
  const edgeStops = (start, length, startFade, endFade) => {
    const end = clamp(start+length,0,1);
    return [
      ...(start > .012 ? [[start,0],[start + length*startFade,1]] : [[0,1]]),
      [end - length*endFade,1], [end,0],
    ];
  };
  const horizontal = edgeStops(left,width,.11,.21);
  const vertical = edgeStops(top,height,.11,.14);
  image.dataset.artFeather = JSON.stringify([horizontal,vertical]);
  const gradient = (direction, stops, pan) => `linear-gradient(${direction}, ${stops.map(([offset,alpha]) =>
    `rgba(0,0,0,${alpha}) ${inverse(offset,pan)*100}%`).join(', ')})`;
  image.style.maskImage = gradient('90deg',horizontal,panX) + ', ' + gradient('180deg',vertical,panY);
  image.style.maskComposite = 'intersect';
}

function paintFraming(image, value) {
  const { zoom, fit } = splashFraming(value);
  image.style.objectFit = fit ? 'contain' : '';
  image.style.maskImage = fit ? 'none' : '';
  image.style.transform = splashTransform(value);
  image.style.setProperty('--splash-zoom', zoom / 100);
  image.style.clipPath = zoom === 100 ? '' : `inset(${(1 - 100 / zoom) * 50}%)`;
  if (fit) {
    if (!framedImages.has(image)) image.addEventListener('load', () => refreshFraming(image));
    framedImages.set(image,value);
    if (image.isConnected) framingObserver?.observe(image);
    refreshFraming(image);
  }
}

// Match the CSS linear-gradient when a compensated stop falls outside the
// bitmap. Canvas requires offsets in range, so interpolate the boundary colors.
export function splashMaskStops({start,end,riseStart,riseEnd,pan=0,caps}) {
  if (!Number.isFinite(start) || !Number.isFinite(end)) return [[0,1],[1,1]];
  const stops = [];
  if (Number.isFinite(riseStart) && Number.isFinite(riseEnd)) {
    stops.push([riseStart-pan,0],[riseEnd-pan,1]);
  }
  stops.push([Math.min(caps?.[0] ?? Infinity,start-pan),1],
    [Math.min(caps?.[1] ?? Infinity,end-pan),0]);
  for (let i=1;i<stops.length;i++) stops[i][0] = Math.max(stops[i-1][0],stops[i][0]);
  const alphaAt = x => {
    if (x < stops[0][0]) return stops[0][1];
    let left = stops[0];
    for (const right of stops.slice(1)) {
      if (x < right[0]) return left[1] + (right[1]-left[1]) * (x-left[0]) / (right[0]-left[0]);
      left = right;
    }
    return left[1];
  };
  return [[0,alphaAt(0)], ...stops.filter(([x]) => x>0 && x<100).map(([x,a])=>[x/100,a]), [1,alphaAt(100)]];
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

// Pick hues from separate image regions, rather than averaging unlike colors into grey.
function regionalArtworkColors(pixels, width, columns) {
  if (!Number.isInteger(width) || width < columns) return null;
  const height = Math.floor(pixels.length / (4 * width));
  if (height < 3) return null;
  const zones = Array.from({length: 3 * columns}, () => ({ all: [], hues: Array.from({length: 12}, () => []), weights: Array(12).fill(0) }));
  for (let i = 0; i < width * height * 4; i += 4) {
    const [r, g, b, alpha] = [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]];
    if (alpha < 16) continue;
    const pixel = i / 4;
    const row = Math.floor(Math.floor(pixel / width) / height * 3);
    const column = Math.floor((pixel % width) / width * columns);
    const zone = zones[row * columns + column];
    zone.all.push(r, g, b, alpha);
    const max = Math.max(r,g,b), min = Math.min(r,g,b), delta = max - min;
    if (delta < 18 || max < 26) continue;
    const hue = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
    const bucket = Math.round(((hue + 6) % 6) * 2) % 12;
    zone.hues[bucket].push(r, g, b, alpha);
    zone.weights[bucket] += alpha / 255 * delta / 255;
  }
  const mains = zones.map(zone => zone.weights.indexOf(Math.max(...zone.weights)));
  const colors = zones.map((zone, index) => {
    const main = mains[index];
    const weight = zone.weights[main];
    if (!weight) return artworkColor(zone.all);
    const left = index % columns ? mains[index - 1] : -1;
    const sameHue = left >= 0 && Math.min(Math.abs(left - main), 12 - Math.abs(left - main)) < 2;
    if (sameHue) {
      // Let a substantial secondary color show when both halves otherwise yield the same hue.
      const alternative = zone.weights.reduce((best, value, bucket) => {
        const distance = Math.abs(main - bucket);
        return Math.min(distance, 12 - distance) >= 2 && value >= weight * .20 &&
          (best < 0 || value > zone.weights[best]) ? bucket : best;
      }, -1);
      if (alternative >= 0) return artworkColor(zone.hues[alternative]);
    }
    return artworkColor(zone.hues[main]);
  });
  const first = colors.find(Boolean);
  if (!first) return null;
  return colors.map((color, index) => color ?? colors[index % columns ? index - 1 : index + (columns - 1)]
    ?? colors[index - columns] ?? colors[index + columns] ?? first);
}

export const artworkPalette = (pixels, width) => regionalArtworkColors(pixels, width, 1);
export const artworkSpectrum = (pixels, width) => regionalArtworkColors(pixels, width, 2);

// Match object-fit: cover, then apply the same frame-relative translation as
// the image. Sample only source pixels that intersect the preview window.
export function visibleSplashCrop(imageSize, frameSize, position) {
  const { width: imageWidth, height: imageHeight } = imageSize;
  const { width, height } = frameSize;
  if (![imageWidth, imageHeight, width, height].every(value => Number.isFinite(value) && value > 0)) return null;
  const { zoom, fit } = splashFraming(position);
  const factor = zoom / 100;
  const baseScale = (fit ? Math.min : Math.max)(width / imageWidth, height / imageHeight);
  const scale = baseScale * factor;
  const fittedWidth = imageWidth * scale;
  const fittedHeight = imageHeight * scale;
  const { x, y } = splashPosition(position);
  const { panX, panY } = splashPan(position);
  const offsetX = width * panX / 100, offsetY = height * panY / 100;
  const left = (width - imageWidth * baseScale) * x / 100 * factor + width * (1 - factor) / 2 + offsetX;
  const top = (height - imageHeight * baseScale) * y / 100 * factor + height * (1 - factor) / 2 + offsetY;
  const visibleLeft = Math.max(0, left, fit ? 0 : offsetX);
  const visibleTop = Math.max(0, top, fit ? 0 : offsetY);
  const visibleWidth = Math.min(width, left + fittedWidth, fit ? width : width + offsetX) - visibleLeft;
  const visibleHeight = Math.min(height, top + fittedHeight, fit ? height : height + offsetY) - visibleTop;
  if (visibleWidth <= 0 || visibleHeight <= 0) return null;
  return {
    source: [(visibleLeft - left) / scale, (visibleTop - top) / scale, visibleWidth / scale, visibleHeight / scale],
    target: [visibleLeft / width, visibleTop / height, visibleWidth / width, visibleHeight / height],
  };
}

function samplePalette(image, size, position) {
  const natural = { width: image.naturalWidth, height: image.naturalHeight };
  const crop = size ? visibleSplashCrop(natural, size, position) : null;
  if (size && !crop) return null;
  const canvas = (image.ownerDocument ?? document).createElement('canvas');
  canvas.width = 48;
  canvas.height = 32;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  try {
    if (crop) {
      const area = crop.target.map((value, i) => value * (i % 2 ? canvas.height : canvas.width));
      context.drawImage(image, ...crop.source, ...area);
    } else {
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    }
    return artworkSpectrum(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width);
  } catch { return null; }
}

const isHexColor = color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
const validPalette = palette => Array.isArray(palette) && palette.length === 6 && palette.every(isHexColor) ? palette : null;
function legacyPalette(palette) {
  return Array.isArray(palette) && palette.length === 3 && palette.every(isHexColor)
    ? palette.flatMap(color => [color, color]) : null;
}
function paintPalette(element, palette, prefix) {
  if (!element) return;
  for (const [index, name] of ['top-left', 'top-right', 'mid-left', 'mid-right', 'bottom-left', 'bottom-right'].entries()) {
    if (palette) element.style.setProperty(prefix + name, palette[index]);
    else element.style.removeProperty(prefix + name);
  }
}

async function normalizeImage(file) {
  if (!rasterTypes.has(file.type) || !file.size || file.size > maxFileSize) {
    throw new Error(`Choose a PNG, JPG or WebP up to ${maxFileSizeMB} MB.`);
  }
  const src = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = src;
    try { await image.decode(); } catch { throw new Error('This image could not be opened.'); }
    const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not prepare the image.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const palette = samplePalette(image);
    const blob = await new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('This image could not be saved.')), 'image/webp', .94));
    return { blob, palette, color: palette?.[2] ?? null, ...defaultPosition, ...defaultFraming, adaptive: false };
  } finally { URL.revokeObjectURL(src); }
}

function artistName(value) {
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

async function readSplash(key) {
  if (!key) return null;
  let stored;
  try { stored = await useStore('readonly', store => store.get(key)); }
  catch { return null; }
  const blob = stored instanceof Blob ? stored : stored?.blob; // Keep existing local images.
  if (!(blob instanceof Blob) || !rasterTypes.has(blob.type)) return null;
  const src = await imageDataUrl(blob);
  const adaptive = stored.adaptive === true;
  let palette = validPalette(stored.palette);
  // Existing one-color artwork upgrades locally, with no re-upload or change to crop.
  if (!palette && adaptive) {
    try {
      const image = new Image();
      image.src = src;
      await image.decode();
      palette = samplePalette(image);
    } catch { /* Keep the saved fallback color if decoding fails. */ }
  }
  // Center existing artwork at 100% so a legacy pan cannot crop the full image.
  const framing = splashFraming({ ...stored, zoom: stored?.zoom ?? 100, fit: true });
  const position = framing.zoom === 100 ? wholeImagePosition : stored;
  return { blob, ...splashPosition(position), ...splashPan(position), ...framing, adaptive, palette: palette ?? (adaptive ? legacyPalette(stored.palette) : null),
    color: isHexColor(stored.color) ? stored.color : null, artist: artistName(stored.artist), src };
}

export function setWideSplashExtent(image) {
  image?.parentElement?.classList.toggle('card-character--wide-art',
    image.naturalHeight > 0 && image.naturalWidth >= image.naturalHeight * 1.55);
  refreshFraming(image);
}

function applySplash(art, artwork) {
  paintArtistCredit(art, artwork?.artist);
  const card = art.closest('.personal-card');
  const palette = artwork?.adaptive
    ? validPalette(artwork.palette) ?? (isHexColor(artwork.color) ? Array(6).fill(artwork.color) : null)
    : null;
  paintPalette(card, palette, '--card-art-color-');
  let current = art.querySelector(':scope > .card-splash--custom:not(.card-splash--bleed,.card-splash--tail)');
  let bleed = art.querySelector(':scope > .card-splash--bleed');
  let tail = art.querySelector(':scope > .card-splash--tail');
  if (!artwork) {
    if (current) framingObserver?.unobserve(current);
    bleed?.remove();
    tail?.remove();
    const original = originals.get(art);
    if (current && original) current.replaceWith(original);
    else current?.remove();
    originals.delete(art);
    art.classList.remove('card-character--wide-art');
    return;
  }
  if (!current) {
    const original = art.querySelector(':scope > .card-splash');
    if (original) originals.set(art, original);
    current = art.ownerDocument.createElement('img');
    current.className = 'card-splash card-splash--custom';
    current.alt = '';
    current.draggable = false;
    current.addEventListener('load', () => setWideSplashExtent(current));
    if (original) original.replaceWith(current);
    else art.prepend(current);
  }
  if (!bleed) {
    bleed = art.ownerDocument.createElement('img');
    bleed.className = 'card-splash card-splash--custom card-splash--bleed';
    bleed.alt = '';
    bleed.draggable = false;
    current.after(bleed);
  }
  if (!tail) {
    tail = art.ownerDocument.createElement('img');
    tail.className = 'card-splash card-splash--custom card-splash--tail';
    tail.alt = '';
    tail.draggable = false;
    bleed.after(tail);
  }
  if (current.getAttribute('src') !== artwork.src) {
    art.classList.remove('card-character--wide-art');
    current.src = artwork.src;
    bleed.src = artwork.src;
    tail.src = artwork.src;
  }
  const position = artwork.x + '% ' + artwork.y + '%';
  current.style.objectPosition = tail.style.objectPosition = position;
  bleed.style.objectPosition = '50% 40%';
  paintFraming(bleed, {panX:0,panY:0,zoom:100,fit:false});
  const {panX,panY} = splashPan(artwork);
  for (const layer of [current,tail]) {
    // The soft tail is 18% taller; compensate so all layers move by the same pixels.
    const y = layer === tail ? panY / 1.18 : panY;
    layer.style.setProperty('--splash-pan-x', panX + '%');
    layer.style.setProperty('--splash-pan-y', y + '%');
    // Keep the soft continuation blended, including when the foreground fits in full.
    paintFraming(layer, { ...artwork, panY: y, fit: layer === current });
  }
}

export async function paintLocalSplash(root, build) {
  const art = root?.querySelector('.card-character');
  if (!art) return;
  const token = {};
  paints.set(art, token);
  const artwork = await readSplash(splashKey(build)).catch(() => null);
  if (paints.get(art) === token && root.contains(art)) applySplash(art, artwork);
}

export function connectLocalSplashControls(container, root, build, onChange = () => {}) {
  const key = splashKey(build);
  if (!container || !key) return;
  const section = container.ownerDocument.createElement('section');
  section.className = 'card-local-art';
  section.innerHTML = `<h3 class="card-edit-heading">Artwork</h3>
    <div class="card-art-panel">
      <label class="card-art-paste">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.4"/><path d="m4 17 4-4 3 3 4-5 5 6"/></svg>
        <input type="text" data-art-paste aria-label="Paste image" placeholder="Paste an image here" autocomplete="off" spellcheck="false">
        <span class="card-art-shortcut" aria-hidden="true"><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>V</kbd></span>
      </label>
      <div class="card-art-actions">
        <button type="button" class="button" data-art-choose>Choose file</button>
        <button type="button" class="button" data-art-reset hidden>Restore original</button>
        <input type="file" accept="image/png,image/jpeg,image/webp" hidden>
      </div>
      <div class="card-art-position" data-art-position hidden>
        <h4>Adjust artwork</h4>
        <div class="card-art-preview" data-art-preview><img class="card-art-preview-backdrop" alt="" draggable="false"><img data-art-image alt="" draggable="false"></div>
        <p class="card-art-hint">100% shows the whole image. Zoom in to move it.</p>
        <div class="card-art-axes">
          <label>Horizontal <input type="range" min="${-panLimit}" max="${panLimit}" step="0.1" data-art-x></label>
          <label>Vertical <input type="range" min="${-panLimit}" max="${panLimit}" step="0.1" data-art-y></label>
          <label><span>Zoom: <output data-art-zoom-value>110%</output></span><input aria-label="Zoom" type="range" min="100" max="200" step="1" value="110" data-art-zoom></label>
        </div>
        <label class="card-art-match"><input type="checkbox" data-art-adaptive> Adaptive background</label>
        <label class="card-art-artist">Artist name <small>(optional)</small>
          <input type="text" data-art-artist maxlength="48" autocomplete="off" placeholder="Artist name">
        </label>
        <div class="card-art-actions">
          <button type="button" class="button" data-art-center>Reset framing</button>
        </div>
      </div>
      <p data-art-status role="status"></p>
    </div>`;
  const input = section.querySelector('input[type="file"]');
  const paste = section.querySelector('[data-art-paste]');
  const choose = section.querySelector('[data-art-choose]');
  const reset = section.querySelector('[data-art-reset]');
  const status = section.querySelector('[data-art-status]');
  const adjust = section.querySelector('[data-art-position]');
  const frame = section.querySelector('[data-art-preview]');
  const preview = frame.querySelector('[data-art-image]');
  const backdrop = frame.querySelector('.card-art-preview-backdrop');
  const horizontal = section.querySelector('[data-art-x]');
  const vertical = section.querySelector('[data-art-y]');
  const zoom = section.querySelector('[data-art-zoom]');
  const zoomValue = section.querySelector('[data-art-zoom-value]');
  const adaptive = section.querySelector('[data-art-adaptive]');
  const artist = section.querySelector('[data-art-artist]');
  const center = section.querySelector('[data-art-center]');
  let editVersion = 0;
  let selected = null;
  let busy = false;
  let draft = { ...defaultPosition, ...splashPan(), ...defaultFraming, adaptive: false };
  let previewPalette = null;
  let paletteTimer;
  let paletteKey;
  let lastPreviewSize;
  let drag = null;
  let saveTimer;
  let unsaved = false;
  let adjustmentVersion = 0;
  let writeTail = Promise.resolve();

  const previewAspect = () => {
    const art = root?.querySelector('.card-character');
    const rect = art?.getBoundingClientRect();
    if (rect?.width > 0 && rect.height > 0) {
      const wide = matchMedia('(min-width: 891px)').matches && root.querySelector('.build-card-frame')?.clientWidth >= 821 &&
        preview.naturalHeight > 0 && preview.naturalWidth >= preview.naturalHeight * 1.55;
      const ratio = rect.width / rect.height * (wide ? 1.24 : 1);
      frame.style.setProperty('--card-art-preview-ratio', String(ratio));
      queuePalette();
    }
  };
  const paintCard = artwork => {
    const art = root?.querySelector('.card-character');
    if (!art) return false;
    paints.delete(art);
    applySplash(art, artwork);
    return true;
  };
  const paintDraft = () => container.open && selected
    ? paintCard({ ...selected, ...draft, palette: previewPalette }) : false;
  const paintPreview = () => {
    preview.style.objectPosition = draft.x + '% ' + draft.y + '%';
    paintFraming(preview, draft);
    zoom.value = draft.zoom;
    zoom.setAttribute('aria-valuetext', draft.zoom + '%');
    zoomValue.value = draft.zoom + '%';
    horizontal.disabled = vertical.disabled = busy || draft.zoom === 100;
    preview.style.setProperty('--splash-pan-x', splashPan(draft).panX + '%');
    horizontal.value = draft.panX;
    vertical.value = draft.panY;
    adaptive.checked = draft.adaptive;
    paintPalette(frame, draft.adaptive ? previewPalette : null, '--card-art-preview-');
    paintDraft();
  };
  const previewSize = () => {
    if (frame.clientWidth && frame.clientHeight) lastPreviewSize = { width: frame.clientWidth, height: frame.clientHeight };
    return lastPreviewSize;
  };
  const samplePreview = () => {
    if (!selected || !draft.adaptive || !preview.complete || !preview.naturalWidth) return false;
    const size = previewSize();
    if (!size) return false;
    const stamp = [draft.x, draft.y, draft.panX, draft.panY, draft.zoom, draft.fit, (size.width / size.height).toFixed(4)].join(':');
    if (stamp === paletteKey) return false;
    paletteKey = stamp;
    const palette = samplePalette(preview, size, draft);
    // Keep the last meaningful palette if the artwork is dragged entirely out of view.
    if (!palette || palette.every((color, i) => color === previewPalette?.[i])) return false;
    previewPalette = palette;
    paintPreview();
    if (!container.open) paintCard({ ...selected, ...draft, palette: previewPalette });
    return true;
  };
  const queuePalette = () => {
    if (!container.open || !selected || !draft.adaptive || paletteTimer !== undefined) return;
    previewSize();
    // Batch pointer input while keeping the palette responsive during a drag.
    paletteTimer = setTimeout(() => {
      paletteTimer = undefined;
      if (container.open && section.isConnected && samplePreview() && !unsaved) scheduleAdjustment();
    }, 72);
  };
  preview.addEventListener('load', previewAspect);
  const showState = artwork => {
    clearTimeout(paletteTimer);
    paletteTimer = paletteKey = lastPreviewSize = undefined;
    selected = artwork;
    const hasCustom = Boolean(artwork);
    adjust.hidden = reset.hidden = !hasCustom;
    choose.textContent = hasCustom ? 'Replace image' : 'Choose file';
    artist.value = artwork?.artist ?? '';
    if (!hasCustom) { preview.removeAttribute('src'); backdrop.removeAttribute('src'); return; }
    previewPalette = artwork.palette;
    draft = { ...splashPosition(artwork), ...splashPan(artwork), ...splashFraming(artwork), adaptive: artwork.adaptive, artist: artistName(artwork.artist) };
    if (preview.getAttribute('src') !== artwork.src) preview.src = backdrop.src = artwork.src;
    previewAspect();
    paintPreview();
  };
  const initialVersion = editVersion;
  readSplash(key).then(artwork => {
    if (editVersion === initialVersion) showState(artwork);
  }).catch(() => {});
  choose.addEventListener('click', () => input.click());
  const setBusy = value => {
    busy = value;
    for (const control of [choose, reset, zoom, adaptive, artist, center]) control.disabled = value;
    horizontal.disabled = vertical.disabled = value || draft.zoom === 100;
  };
  const writeArtwork = artwork => {
    const { src, ...record } = artwork ?? {};
    const write = writeTail.then(() => useStore('readwrite', store => artwork ? store.put(record, key) : store.delete(key)));
    writeTail = write.catch(() => {});
    return write;
  };
  const flushAdjustments = () => {
    clearTimeout(saveTimer);
    clearTimeout(paletteTimer);
    paletteTimer = undefined;
    if (!selected || busy) return writeTail;
    const paletteChanged = samplePreview();
    if (!unsaved && !paletteChanged) return writeTail;
    if (paletteChanged && !unsaved) onChange();
    const artwork = { ...selected, ...draft, palette: previewPalette, color: previewPalette?.[2] ?? selected.color };
    const version = adjustmentVersion;
    unsaved = false;
    return writeArtwork(artwork).then(() => {
      selected = artwork;
      if (version === adjustmentVersion && !busy) status.textContent = 'Changes saved.';
    }).catch(() => {
      if (version !== adjustmentVersion || busy) return;
      status.textContent = 'Changes could not be saved in this browser.';
      if (container.open) unsaved = true;
      else {
        paintCard(selected);
        showState(selected);
      }
    });
  };
  const scheduleAdjustment = () => {
    if (busy || !selected) return;
    if (!unsaved && status.textContent !== 'Saving changes…') status.textContent = 'Saving changes…';
    unsaved = true;
    adjustmentVersion++;
    onChange();
    clearTimeout(saveTimer);
    if (!drag) saveTimer = setTimeout(flushAdjustments, 350);
  };
  const change = async file => {
    if (busy) return;
    void flushAdjustments();
    setBusy(true);
    editVersion++;
    status.textContent = file ? 'Saving artwork…' : 'Restoring artwork…';
    try {
      const artwork = file ? await normalizeImage(file) : null;
      if (artwork) artwork.src = await imageDataUrl(artwork.blob);
      await writeArtwork(artwork);
      unsaved = false;
      paintCard(artwork);
      showState(artwork);
      onChange();
      status.textContent = artwork ? 'Custom artwork saved.' : 'Original artwork restored.';
    } catch (error) {
      status.textContent = error.message || 'Artwork could not be saved in this browser.';
    } finally { setBusy(false); }
  };
  const setPosition = value => {
    const next = { ...splashPosition(value), ...splashPan(value), ...splashFraming(value) };
    if (Object.keys(next).every(key => draft[key] === next[key])) return;
    Object.assign(draft, next);
    paintPreview();
    queuePalette();
    scheduleAdjustment();
  };
  horizontal.addEventListener('input', () => setPosition({ ...draft, panX: +horizontal.value }));
  vertical.addEventListener('input', () => setPosition({ ...draft, panY: +vertical.value }));
  horizontal.addEventListener('change', () => void flushAdjustments());
  vertical.addEventListener('change', () => void flushAdjustments());
  zoom.addEventListener('input', () => {
    const value = +zoom.value;
    setPosition(value === 100 ? { ...wholeImagePosition, zoom: value } : { ...draft, zoom: value });
  });
  zoom.addEventListener('change', () => void flushAdjustments());
  adaptive.addEventListener('change', () => {
    draft.adaptive = adaptive.checked;
    paintPreview();
    scheduleAdjustment();
    void flushAdjustments();
  });
  center.addEventListener('click', () => {
    setPosition(defaultPosition);
    void flushAdjustments();
  });
  frame.addEventListener('pointerdown', event => {
    if (busy || drag || draft.zoom === 100 || event.button !== 0 || !preview.naturalWidth) return;
    const width = frame.clientWidth, height = frame.clientHeight;
    if (!width || !height) return;
    drag = { id: event.pointerId, px: event.clientX, py: event.clientY, ...splashPan(draft), width, height };
    frame.setPointerCapture(event.pointerId);
  });
  frame.addEventListener('pointermove', event => {
    if (busy || !drag || drag.id !== event.pointerId) return;
    setPosition({ ...draft, ...splashDragPosition(drag, event, drag) });
  });
  frame.addEventListener('lostpointercapture', event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    void flushAdjustments();
  });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void change(file);
  });
  container.addEventListener('paste', event => {
    if (event.defaultPrevented) return;
    if (event.target !== paste && event.target.closest?.('input, textarea, [contenteditable="true"]')) return;
    const file = imageFromClipboard(event.clipboardData);
    if (!file && event.target !== paste) return;
    event.preventDefault();
    if (busy) return;
    if (file) void change(file);
    else status.textContent = 'Copy the image itself, not its URL or filename.';
  });
  paste.addEventListener('input', () => { paste.value = ''; });
  artist.addEventListener('input', () => {
    if (busy || !selected) return;
    const name = artistName(artist.value);
    if (name === draft.artist) return;
    draft.artist = name;
    const art = root?.querySelector('.card-character');
    if (art) paintArtistCredit(art, name);
    scheduleAdjustment();
  });
  artist.addEventListener('blur', () => { artist.value = artistName(artist.value); });
  reset.addEventListener('click', () => void change(null));
  container.addEventListener('close', () => void flushAdjustments());
  container.append(section);
  return { paintDraft, refreshPreviewAspect: previewAspect, flushAdjustments };
}
