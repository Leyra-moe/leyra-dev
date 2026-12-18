import { isGameAsset } from './game.mjs?v=20261207.build-card-release';
import { fitWeaponTitles } from './weapon-title-fit.mjs?v=20261204.leyra-dev-weapon-inset';
import { cardSkillImage, localAnastasyaSplash, personalCard } from './personal-card.mjs?v=20261218.artifact-hd';
import { fillBuildCardWeapons } from './game-database.mjs?v=20261218.artifact-hd';

import { paintLocalSplash, setWideSplashExtent, splashMaskStops } from './card-local-splash.mjs?v=20261218.clean-card-backdrop';

const width = 1216;

const stylesheet = new URL('../assets/build-card.css?v=20261218.artifact-hd', import.meta.url);
const logo = new URL('../assets/leyra.svg', import.meta.url);

const dataUrl = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});


// Resolve the fixed export layout before SVG/WebKit or the canvas fallback paints it.
function fixedExportCss(css) {
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    const scope = '#leyra-export-frame';
    const splitSelectors = selector => {
      const parts = [];
      let start = 0, depth = 0, quote = '';
      for (let i = 0; i < selector.length; i++) {
        const c = selector[i];
        if (c === '\\') { i++; continue; }
        if (quote) { if (c === quote) quote = ''; continue; }
        if (c === '"' || c === "'") { quote = c; continue; }
        if (c === '(' || c === '[') depth++;
        if (c === ')' || c === ']') depth--;
        if (c === ',' && depth === 0) { parts.push(selector.slice(start, i).trim()); start = i + 1; }
      }
      parts.push(selector.slice(start).trim());
      return parts;
    };
    const convert = value => value.replace(/(-?(?:\d*\.\d+|\d+))cqw\b/g, (_, n) => Number(n) * width / 100 + 'px');
    function emit(rules) {
      return Array.from(rules, rule => {
        if (rule.selectorText) {
          const selectors = splitSelectors(rule.selectorText.replace(/:is\(#content,\s*#leyra-export-frame\)/g, scope))
            .map(selector => selector.startsWith(scope) ? selector : selector === '.build-card-frame' ? scope : scope + ' ' + selector);
          return selectors.join(', ') + '{' + convert(rule.style.cssText) + '}';
        }
        if (/^@(container|media)\b/.test(rule.cssText)) {
          const condition = rule.cssText.slice(0, rule.cssText.indexOf('{'));
          const threshold = condition.match(/\((min|max)-width:\s*(\d+)px\)/);
          if (!threshold) throw new Error('Unrecognized export condition');
          const [, bound, pixels] = threshold;
          return (bound === 'min' ? width >= Number(pixels) : width <= Number(pixels)) ? emit(rule.cssRules) : '';
        }
        throw new Error('Unrecognized export stylesheet rule');
      }).join('\n');
    }
    const result = emit(sheet.cssRules);
    return result.includes('#leyra-export-frame .personal-card .card-character .card-talents') ? result : css;
  } catch { return css; }
}

async function inlineLogo(response) {
  const logoImage = new Image();
  logoImage.src = await dataUrl(await response.blob());
  await logoImage.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.drawImage(logoImage, 0, 0, 128, 128);
  return canvas.toDataURL('image/png');
}

async function inlineImage(image) {
  const importantArtwork = image.matches('.card-splash, .card-skill img');
  const timeout = importantArtwork ? 6500 : 3000;
  if (image.classList.contains('card-splash--custom') && /^data:image\/(?:png|jpeg|webp);base64,/i.test(image.getAttribute('src') ?? '')) return;
  if (image.classList.contains('card-footer-brand')) return;
  if (image.getAttribute('src') === 'assets/leyra.svg') {
    try {
      const response = await fetch(logo, { signal: AbortSignal.timeout(3000) });
      if (!response.ok || !/^image\/svg\+xml\b/i.test(response.headers.get('content-type') ?? '')) throw new Error('Logo unavailable');
      image.src = await inlineLogo(response);
    } catch { image.remove(); } // The Leyra wordmark remains if the icon is unavailable.
    return;
  }
  const original = image.getAttribute('src');
  const fallback = image.dataset.gameIconFallback;
  const remote = isGameAsset(original) ? original : isGameAsset(fallback) ? fallback : null;
  const compact = remote ? cardSkillImage(remote) : null;
  const sources = [original, image.dataset.gameIconFallback, ...(image.dataset.portraitFallback ?? '').split(' ')];
  for (const source of new Set(sources.filter(source => isGameAsset(source) || Boolean(source && (source === compact || source === localAnastasyaSplash))))) {
    try {
      const response = await fetch(source, { signal: AbortSignal.timeout(source === image.getAttribute('src') ? timeout : 2600), referrerPolicy: 'no-referrer' });
      if (!response.ok || !/^image\/(?:png|jpeg|webp)\b/i.test(response.headers.get('content-type') ?? '')) continue;
      image.src = await dataUrl(await response.blob());
      if (image.classList.contains('card-splash')) image.classList.toggle('card-portrait-fallback', source !== localAnastasyaSplash && !source.includes('UI_Gacha_AvatarImg_'));
      return;
    } catch {
      // Continue with the next permitted portrait.
    }
  }
  if (image.classList.contains('card-splash')) {
    image.remove();
  } else {
    const placeholder = document.createElement('span');
    placeholder.className = `${image.className} image-placeholder`;
    image.replaceWith(placeholder);
  }
}

// Prefer solid paints and real PNG badges; some mobile canvas renderers
// treat inset shadows as a fill and skip CSS background images on pseudo-elements.
function styleExportIcons(frame) {
  const logo = frame.querySelector('.card-footer-brand > img');
  if (logo) Object.assign(logo.style, { width: '1.45em', height: '1.45em', flexShrink: '0' });
  const accent = frame.querySelector('.personal-card').style.getPropertyValue('--card-accent').trim() || '#c6a9ff';
  let lockUrl;
  for (const skill of frame.querySelectorAll('.card-constellations .card-skill, .card-talents .card-skill')) {
    const locked = skill.classList.contains('card-locked');
    const talent = skill.closest('.card-talents');
    Object.assign(skill.style, {
      background: locked ? '#10121b' : talent ? '#151624' : '#202b40',
      border: locked ? '1px solid #50535e' : (talent ? '1px solid ' : '2px solid ') + accent,
      boxShadow: 'none'
    });
    if (!locked) continue;
    if (lockUrl === undefined) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#21182e';
        ctx.strokeStyle = '#aa91cc';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(48, 48, 44, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#e4d2ff';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(36, 47); ctx.lineTo(36, 37); ctx.arc(48, 37, 12, Math.PI, 0);
        ctx.lineTo(60, 47); ctx.stroke();
        ctx.strokeRect(29, 47, 38, 29);
        ctx.beginPath(); ctx.moveTo(48, 59); ctx.lineTo(48, 66); ctx.stroke();
        lockUrl = canvas.toDataURL('image/png');
      } else lockUrl = null;
    }
    if (!lockUrl) continue;
    const mark = document.createElement('img');
    mark.className = 'export-lock-badge';
    mark.alt = '';
    mark.src = lockUrl;
    Object.assign(mark.style, { position:'absolute', top:'26%', left:'26%', width:'48%', height:'48%', filter:'none', opacity:'1', zIndex:'1' });
    skill.classList.add('export-has-lock');
    skill.append(mark);
  }
}

export function placeDesktopCV(root) {
  for (const art of root.querySelectorAll('.card-character')) {
    if (art.querySelector(':scope > .card-top-cv')) continue;
    const value = art.querySelector('.card-character-cv:not(.card-cv-placeholder) .card-total-cv-value');
    if (!value || value.textContent.trim() === '—') continue;
    const number = document.createElement('span');
    number.className = 'card-top-cv';
    number.setAttribute('role', 'img');
    number.setAttribute('aria-label', 'Crit Value: ' + value.textContent.trim());
    number.append(value.cloneNode(true));
    art.append(number);
  }
}

// Update only privacy-controlled nodes. The current splash (and a live crop) stays mounted.
export function updateBuildCardDisplay(root, build, settings, field) {
  const template = root.ownerDocument.createElement('template');
  template.innerHTML = personalCard(build, settings, true);
  const oldArt = root.querySelector('.card-character');
  const newArt = template.content.querySelector('.card-character');
  if (!oldArt || !newArt) return;
  const oldMeta = oldArt.querySelector(':scope > .card-character-meta');
  const newMeta = newArt.querySelector(':scope > .card-character-meta');
  const credit = oldMeta?.querySelector(':scope > .card-artist-credit');
  if (oldMeta && newMeta) {
    if (credit) newMeta.prepend(credit);
    oldMeta.replaceWith(newMeta);
  } else if (oldMeta && credit) {
    oldMeta.replaceChildren(credit);
    oldMeta.setAttribute('data-art-credit-only','');
  } else if (oldMeta) oldMeta.remove();
  else if (newMeta) oldArt.append(newMeta);
  if (field !== 'showCv') return;

  oldArt.querySelector(':scope > .card-top-cv')?.remove();
  placeDesktopCV(root);
  const nextPieces = template.content.querySelectorAll('.card-artifact');
  root.querySelectorAll('.card-artifact').forEach((piece, index) => {
    const next = nextPieces[index];
    if (!next) return;
    if (next.hasAttribute('data-piece')) piece.setAttribute('data-piece', next.getAttribute('data-piece'));
    else piece.removeAttribute('data-piece');
    const oldCv = piece.querySelector('.card-artifact-cv');
    const newCv = next.querySelector('.card-artifact-cv');
    if (oldCv && newCv) oldCv.replaceWith(newCv);
  });
}

export async function downloadCard(build, settings) {
  const template = document.createElement('template');
  template.innerHTML = personalCard(build, settings);
  const frame = template.content.firstElementChild;
  frame.id = 'leyra-export-frame';
  placeDesktopCV(frame);
  await paintLocalSplash(frame, build);
  const weaponDetails = fillBuildCardWeapons(frame,{detached:true,timeoutMs:2200});
  const css = await fetch(stylesheet).then(response => {
    if (!response.ok) throw new Error('Card styling is unavailable');
    return response.text();
  });
  const style = document.createElement('style');
  style.textContent = fixedExportCss(css) + '\n#leyra-export-frame .card-constellations .card-skill.export-has-lock::after { display: none; }';
  frame.prepend(style);
  frame.style.width = `${width}px`;
  await Promise.all([weaponDetails,...[...frame.querySelectorAll('img')].map(inlineImage)]);
  styleExportIcons(frame);

  frame.style.position = 'absolute';
  frame.style.left = '100vw';
  document.body.append(frame);
  try {
    await Promise.all([...frame.querySelectorAll('img')].map(image => image.decode().catch(() => {})));
    setWideSplashExtent(frame.querySelector('.card-splash--custom:not(.card-splash--bleed,.card-splash--tail)'));
    fitWeaponTitles(frame);
    const height = Math.ceil(frame.getBoundingClientRect().height);
    let png;
    try {
      png = await renderSvg(frame, height);
    } catch {
      const { default: renderCanvas } = await import('./vendor/html2canvas-pro.mjs');
      // Explicit stacking keeps the splash above the card background in the canvas renderer.
      frame.querySelector('.card-character').style.zIndex = '0';
      await Promise.all([
        ...[...frame.querySelectorAll('.card-splash')].map(rasterizeSplash),
        ...[...frame.querySelectorAll('img.card-artifact-icon')].map(image => rasterizeArtifactFade(image, 2)),
      ]);
      const canvas = await renderCanvas(frame, {
        width, height, scale: 2, windowWidth: width, backgroundColor: null, logging: false,
      });
      png = await encodePng(canvas);
    }
    const filename = `LeyraShowcase-${String(build.name || 'Showcase').trim().replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-+|-+$/g, '') || 'Showcase'}.png`;
    const download = document.createElement('a');
    download.href = URL.createObjectURL(png);
    download.download = filename;
    download.textContent = 'Download PNG';
    const file = new File([png], filename, { type: 'image/png' });
    return { download, file };
  } finally {
    frame.remove();
  }
}

// The canvas fallback does not paint CSS masks. Bake the desktop crop and fade into its bitmap.
async function rasterizeSplash(image) {
  if (!image) return;
  await image.decode();
  const style = getComputedStyle(image);
  const rect = image.getBoundingClientRect();
  const zoom = Number(style.getPropertyValue('--splash-zoom')) || 1;
  const boxWidth = rect.width / zoom, boxHeight = rect.height / zoom;
  if (boxWidth <= 0 || boxHeight <= 0) return;
  const [positionX, positionY] = style.objectPosition.split(' ').map(value => parseFloat(value) / 100);
  const get = name => parseFloat(style.getPropertyValue('--splash-' + name));
  const custom = image.classList.contains('card-splash--custom');
  const feather = image.dataset.artFeather ? JSON.parse(image.dataset.artFeather) : null;
  const horizontal = splashMaskStops({start:get('fade-start'),end:get('fade-end'),
    riseStart:get('fade-in-start'),riseEnd:get('fade-in-end'),
    pan:custom ? get('pan-x') || 0 : 0,caps:custom ? [90,100] : undefined});
  const vertical = splashMaskStops({start:get('floor-start'),end:get('floor-end'),
    riseStart:get('rise-start'),riseEnd:get('rise-end'),
    pan:get('pan-y') || 0,caps:[92,100]});
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(boxWidth * 2);
  canvas.height = Math.ceil(boxHeight * 2);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  const fit = style.objectFit === 'contain' ? Math.min : Math.max;
  const scale = fit(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const artWidth = image.naturalWidth * scale;
  const artHeight = image.naturalHeight * scale;
  if (image.classList.contains('card-splash--bleed')) {
    if ('filter' in context) context.filter = 'blur(24px) brightness(.52)';
    else context.globalAlpha = .52;
  } else if (image.classList.contains('card-splash--tail')) {
    if ('filter' in context) context.filter = 'blur(14px) brightness(.66)';
    else context.globalAlpha = .66;
  }
  context.save();
  if (feather) context.translate(canvas.width * (get('pan-x') || 0) / 100, canvas.height * (get('pan-y') || 0) / 100);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(zoom, zoom);
  context.translate(-canvas.width / 2, -canvas.height / 2);
  context.drawImage(image, (canvas.width - artWidth) * positionX, (canvas.height - artHeight) * positionY, artWidth, artHeight);
  context.restore();
  if ('filter' in context) context.filter = 'none';
  context.globalAlpha = 1;
  context.globalCompositeOperation = 'destination-in';
  function applyMask(stops, x, y) {
    const mask = context.createLinearGradient(0, 0, x, y);
    for (const [stop,alpha] of stops) mask.addColorStop(stop,`rgba(0,0,0,${alpha})`);
    context.fillStyle = mask;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (feather) {
    applyMask(feather[0],canvas.width,0);
    applyMask(feather[1],0,canvas.height);
  } else if (!(custom && style.objectFit === 'contain')) {
    if (zoom !== 1) {
      // Draw the same scaled gradient as the CSS image, over the cropped bitmap.
      context.translate(canvas.width / 2, canvas.height / 2);
      context.scale(zoom, zoom);
      context.translate(-canvas.width / 2, -canvas.height / 2);
    }
    applyMask(horizontal,canvas.width,0);
    applyMask(vertical,0,canvas.height);
  }
  if (zoom !== 1) {
    image.style.clipPath = 'none';
    image.style.transform = feather ? 'none' : `translate(${get('pan-x') || 0}%, ${get('pan-y') || 0}%)`;
  }
  image.style.objectFit = 'fill';
  image.style.filter = 'none';
  image.style.maskImage = 'none';
  image.src = canvas.toDataURL('image/png');
  await image.decode();
}

// Canvas rendering does not support CSS masks. Bake the same desktop fade
// into the original artwork, preserving its on-card dimensions and position.
async function rasterizeArtifactFade(image, pixelScale) {
  if (!image.naturalWidth || !image.naturalHeight) return;
  const style = getComputedStyle(image);
  const stops = style.getPropertyValue('--artifact-art-fade').trim();
  const box = image.getBoundingClientRect();
  if (!stops || !box.width || !box.height) return;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(box.width * pixelScale);
  canvas.height = Math.ceil(box.height * pixelScale);
  try {
    const context = canvas.getContext('2d');
    if (!context) return;
    const fit = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const artWidth = image.naturalWidth * fit;
    const artHeight = image.naturalHeight * fit;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, canvas.height - artHeight, artWidth, artHeight);
    const mask = context.createLinearGradient(0, 0, canvas.width, 0);
    for (const stop of stops.split(',')) {
      const match = stop.trim().match(/^(#[a-f0-9]{3,8})\s+(\d+)%$/i);
      if (!match) return;
      mask.addColorStop(Number(match[2]) / 100, match[1]);
    }
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = mask;
    context.fillRect(0, 0, canvas.width, canvas.height);
    image.src = canvas.toDataURL('image/png');
    image.style.maskImage = 'none';
    image.style.objectFit = 'fill';
    await image.decode();
  } finally {
    canvas.width = canvas.height = 0;
  }
}

async function renderSvg(frame, height) {
  const snapshot = frame.cloneNode(true);
  snapshot.style.position = '';
  snapshot.style.left = '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${height * 2}" viewBox="0 0 ${width} ${height}"><foreignObject width="${width}" height="${height}">${new XMLSerializer().serializeToString(snapshot)}</foreignObject></svg>`;
  const rendered = new Image();
  rendered.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await rendered.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.drawImage(rendered, 0, 0);
  if (!context.getImageData(width, height, 1, 1).data[3]) throw new Error('Empty image');
  return encodePng(canvas);
}

function encodePng(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')),
    'image/png',
  ));
}
