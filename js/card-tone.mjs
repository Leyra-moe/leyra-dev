// Card backgrounds keep the hue of their source at one calm lightness, so every value stays readable on top.
const linear = value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
const gamma = value => value <= .0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - .055;
const channels = hex => [1, 3, 5].map(index => linear(parseInt(hex.slice(index, index + 2), 16) / 255));

function toOklab(hex) {
  const [r, g, b] = channels(hex);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
    .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function toHex([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
    -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
    .map(value => Math.round(Math.min(1, Math.max(0, gamma(Math.max(0, value)))) * 255).toString(16).padStart(2, '0')).join('');
}
// lightness: base + share of the source lightness. chroma: factor and upper limit.
export function toneColor(hex, { base, share = 0, chroma, limit }) {
  const [L, a, b] = toOklab(hex);
  const strength = Math.hypot(a, b);
  const factor = strength > 0 ? Math.min(limit, strength * chroma) / strength : 0;
  return toHex([base + L * share, a * factor, b * factor]);
}
export const artworkTone = hex => toneColor(hex, { base:.25, share:.14, chroma:1.05, limit:.095 });
// Without own artwork the element color runs down the card.
export const elementTones = shade => [
  { base:.37, chroma:1.05, limit:.12 }, { base:.35, chroma:1.02, limit:.115 }, { base:.33, chroma:1, limit:.11 },
  { base:.37, chroma:.93, limit:.105 }, { base:.42, chroma:.85, limit:.1 },
].map(tone => toneColor(shade, tone));
