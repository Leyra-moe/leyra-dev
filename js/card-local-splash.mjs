// Only browser-local image blobs are used here. No account, backup, or network API.
const rasterTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const maxFileSize = 10 * 1024 * 1024;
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

async function normalizeImage(file) {
  if (!rasterTypes.has(file.type) || !file.size || file.size > maxFileSize) {
    throw new Error('Choose a PNG, JPG or WebP up to 10 MB.');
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
    return await new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('This image could not be saved.')), 'image/webp', .94));
  } finally { URL.revokeObjectURL(src); }
}

async function readSplash(key) {
  if (!key) return null;
  let blob;
  try { blob = await useStore('readonly', store => store.get(key)); }
  catch { return null; }
  return blob instanceof Blob && rasterTypes.has(blob.type) ? imageDataUrl(blob) : null;
}

function applySplash(art, src) {
  const current = art.querySelector(':scope > .card-splash--custom');
  if (!src) {
    const original = originals.get(art);
    if (current && original) current.replaceWith(original);
    else current?.remove();
    originals.delete(art);
    return;
  }
  if (current) { current.src = src; return; }
  const original = art.querySelector(':scope > .card-splash');
  if (original) originals.set(art, original);
  const image = art.ownerDocument.createElement('img');
  image.className = 'card-splash card-splash--custom';
  image.alt = '';
  image.draggable = false;
  image.src = src;
  if (original) original.replaceWith(image);
  else art.prepend(image);
}

export async function paintLocalSplash(root, build) {
  const art = root?.querySelector('.card-character');
  if (!art) return;
  const token = {};
  paints.set(art, token);
  const src = await readSplash(splashKey(build)).catch(() => null);
  if (paints.get(art) === token && root.contains(art)) applySplash(art, src);
}

export function connectLocalSplashControls(container, root, build, onChange = () => {}) {
  const key = splashKey(build);
  if (!container || !key) return;
  const section = container.ownerDocument.createElement('section');
  section.className = 'card-local-art';
  section.innerHTML = '<h3>Artwork</h3><div class="actions"><button type="button" class="button" data-art-choose>Choose image</button><button type="button" class="button" data-art-reset hidden>Restore original</button><input type="file" accept="image/png,image/jpeg,image/webp" hidden></div><p>Saved for this character in this browser only. Included in PNG downloads.</p><p data-art-status role="status"></p>';
  const input = section.querySelector('input');
  const choose = section.querySelector('[data-art-choose]');
  const reset = section.querySelector('[data-art-reset]');
  const status = section.querySelector('[data-art-status]');
  let editVersion = 0;
  let hasCustom = false;
  const showState = () => {
    reset.hidden = !hasCustom;
    choose.textContent = hasCustom ? 'Replace image' : 'Choose image';
  };
  const initialVersion = editVersion;
  readSplash(key).then(src => {
    if (editVersion !== initialVersion) return;
    hasCustom = Boolean(src);
    showState();
  }).catch(() => {});
  choose.addEventListener('click', () => input.click());
  const change = async file => {
    editVersion++;
    choose.disabled = reset.disabled = true;
    try {
      const blob = file ? await normalizeImage(file) : null;
      const src = blob ? await imageDataUrl(blob) : null;
      try {
        await useStore('readwrite', store => blob ? store.put(blob, key) : store.delete(key));
      } catch {
        throw new Error('The image could not be saved in this browser. Check available storage and try again.');
      }
      const art = root?.querySelector('.card-character');
      if (art) {
        paints.delete(art);
        applySplash(art, src);
      }
      hasCustom = Boolean(blob);
      showState();
      status.textContent = blob ? 'Custom artwork saved.' : 'Original artwork restored.';
      onChange();
    } catch (error) { status.textContent = error.message || 'Artwork could not be changed.'; }
    finally { choose.disabled = reset.disabled = false; }
  };
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void change(file);
  });
  reset.addEventListener('click', () => void change(null));
  container.append(section);
}
