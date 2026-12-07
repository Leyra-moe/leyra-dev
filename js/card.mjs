import { isGameAsset } from './game.mjs?v=20261207.tier-icons';
import { fitWeaponTitles } from './weapon-title-fit.mjs?v=20261204.leyra-dev-weapon-inset';
import { personalCard } from './personal-card.mjs?v=20261207.card-stable-cv';
import { fillBuildCardWeapons } from './game-database.mjs?v=20261207.local-elements';

const width = 1216;

const stylesheet = new URL('../assets/build-card.css?v=20261207.card-sparkle-variation', import.meta.url);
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
  if (image.classList.contains('card-footer-brand')) return;
  if (image.getAttribute('src') === 'assets/leyra.svg') {
    try {
      const response = await fetch(logo, { signal: AbortSignal.timeout(3000) });
      if (!response.ok || !/^image\/svg\+xml\b/i.test(response.headers.get('content-type') ?? '')) throw new Error('Logo unavailable');
      image.src = await inlineLogo(response);
    } catch { image.remove(); } // The Leyra wordmark remains if the icon is unavailable.
    return;
  }
  const sources = [image.getAttribute('src'), ...(image.dataset.portraitFallback ?? '').split(' ')];
  for (const source of sources.filter(isGameAsset)) {
    try {
      const response = await fetch(source, { signal: AbortSignal.timeout(3000), referrerPolicy: 'no-referrer' });
      if (!response.ok || !/^image\/(?:png|jpeg|webp)\b/i.test(response.headers.get('content-type') ?? '')) continue;
      image.src = await dataUrl(await response.blob());
      if (source !== sources[0]) image.classList.add('card-portrait-fallback');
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
    const card = art.closest('.personal-card');
    if (card && !card.querySelector('.card-background-sparkles')) {
      card.insertAdjacentHTML('beforeend', '<svg class="card-background-sparkles" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true" focusable="false" fill="currentColor"><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(79 65) scale(0.4)" opacity="0.7"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(118 116) scale(0.64)" opacity="0.85"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(182 257) scale(0.29)" opacity="0.72"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(259 90) scale(0.32)" opacity="0.7"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(295 218) scale(0.8)" opacity="0.82"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(344 365) scale(0.51)" opacity="0.68"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(408 49) scale(0.33)" opacity="0.79"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(465 295) scale(0.43)" opacity="0.66"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(510 395) scale(0.62)" opacity="0.9"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(567 112) scale(0.53)" opacity="0.73"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(618 199) scale(0.36)" opacity="0.82"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(666 350) scale(0.46)" opacity="0.74"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(723 102) scale(0.46)" opacity="0.75"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(756 177) scale(0.79)" opacity="0.92"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(793 306) scale(0.35)" opacity="0.72"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(836 219) scale(0.52)" opacity="0.86"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(863 269) scale(0.63)" opacity="0.88"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(902 151) scale(0.37)" opacity="0.71"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(921 350) scale(0.83)" opacity="0.88"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(974 232) scale(0.31)" opacity="0.66"></path><path d="M0 -12C1.8 -4.8 4.8 -1.8 12 0C4.8 1.8 1.8 4.8 0 12C-1.8 4.8 -4.8 1.8 -12 0C-4.8 -1.8 -1.8 -4.8 0 -12Z" transform="translate(951 429) scale(0.46)" opacity="0.74"></path></svg>');
    }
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

export async function downloadCard(build, settings) {
  const template = document.createElement('template');
  template.innerHTML = personalCard(build, settings);
  const frame = template.content.firstElementChild;
  frame.id = 'leyra-export-frame';
  placeDesktopCV(frame);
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
    fitWeaponTitles(frame);
    const height = Math.ceil(frame.getBoundingClientRect().height);
    let png;
    try {
      png = await renderSvg(frame, height);
    } catch {
      const { default: renderCanvas } = await import('./vendor/html2canvas-pro.mjs');
      // Explicit stacking keeps the splash above the card background in the canvas renderer.
      frame.querySelector('.card-character').style.zIndex = '0';
      await rasterizeSplash(frame.querySelector('.card-splash'));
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
  const { width: boxWidth, height: boxHeight } = image.getBoundingClientRect();
  const [positionX, positionY] = style.objectPosition.split(' ').map(value => parseFloat(value) / 100);
  const fadeStart = parseFloat(style.getPropertyValue('--splash-fade-start')) / 100;
  const fadeEnd = parseFloat(style.getPropertyValue('--splash-fade-end')) / 100;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(boxWidth * 2);
  canvas.height = Math.ceil(boxHeight * 2);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const artWidth = image.naturalWidth * scale;
  const artHeight = image.naturalHeight * scale;
  context.drawImage(image, (canvas.width - artWidth) * positionX, (canvas.height - artHeight) * positionY, artWidth, artHeight);
  const mask = context.createLinearGradient(0, 0, canvas.width, 0);
  mask.addColorStop(fadeStart, '#000');
  mask.addColorStop(fadeEnd, 'transparent');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = mask;
  context.fillRect(0, 0, canvas.width, canvas.height);
  image.style.objectFit = 'fill';
  image.src = canvas.toDataURL('image/png');
  await image.decode();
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
