import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { artworkColor, artworkStops, defaultFraming, dragSplash, imageFromClipboard, splashFraming, splashKey, splashRect, edgeGaps, edgeStops, zoomSplash } from '../js/card-local-splash.mjs';
import { artworkTone, elementTones } from '../js/card-tone.mjs';
import { cardEditorMarkup } from '../js/card-editor.mjs';

test('local artwork is keyed by character, independent of player or build', () => {
  assert.equal(splashKey({characterId:'c-10000014',id:'b-first'}), splashKey({characterId:10000014,id:'b-second'}));
  assert.notEqual(splashKey({characterId:'c-10000005-1'}), splashKey({characterId:'c-10000005-2'}));
  assert.notEqual(splashKey({characterId:10000014}), splashKey({characterId:10000015}));
  assert.equal(splashKey({name:' Vodyanitsa '}), 'name:vodyanitsa');
  assert.equal(splashKey({}), null);
});

test('custom artwork uses isolated browser storage and is painted before PNG image processing', () => {
  const local = readFileSync(new URL('../js/card-local-splash.mjs', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../js/card.mjs', import.meta.url), 'utf8');
  assert.match(local, /indexedDB\.open\('leyra-custom-splasharts'/);
  const editor = readFileSync(new URL('../js/card-editor.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(editor, /\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage)\b/);
  assert.doesNotMatch(local, /\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage)\b/);
  const generate = card.slice(card.indexOf('export async function downloadCard'));
  assert.ok(generate.indexOf('await paintLocalSplash(frame, build)') >= 0);
  assert.ok(generate.indexOf('await paintLocalSplash(frame, build)') < generate.indexOf('.map(inlineImage)'));
});

test('clipboard accepts an image file without interpreting copied links or HTML', () => {
  const png = { type: 'image/png' };
  const gif = { type: 'image/gif' };
  const item = { kind: 'file', type: 'image/png', getAsFile: () => png };
  const text = { kind: 'string', type: 'text/html', getAsFile: () => assert.fail('must not read as a file') };
  assert.equal(imageFromClipboard(null), null);
  assert.equal(imageFromClipboard({ files: [{ type: 'text/plain' }], items: [text] }), null);
  assert.equal(imageFromClipboard({ files: [png] }), png);
  assert.equal(imageFromClipboard({ files: [gif], items: [text, item] }), png);
  assert.equal(imageFromClipboard({ files: [gif] }), gif); // Normal validation shows the supported formats.
});

test('adaptive artwork tint samples visible pixels and ignores transparent pixels', () => {
  assert.equal(artworkColor(new Uint8ClampedArray([255, 0, 0, 0])), null);
  assert.equal(artworkColor(new Uint8ClampedArray([255, 0, 0, 0, 23, 45, 205, 255])), '#172dcd');
});

test('changing Build Card visibility patches only metadata and CV, never the mounted artwork', () => {
  const app = readFileSync(new URL('../js/app.mjs', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../js/card.mjs', import.meta.url), 'utf8');
  const settings = app.slice(app.indexOf("  settings.addEventListener('change'", app.indexOf('function connectBuild')), app.indexOf('  let exportVersion', app.indexOf('function connectBuild')));
  assert.match(settings, /updateBuildCardDisplay\(card, build, settingsForBuild\(build\), field\)/);
  assert.doesNotMatch(settings, /\.innerHTML|paintLocalSplash|paintDraft/);
  const update = card.slice(card.indexOf('export function updateBuildCardDisplay'), card.indexOf('export async function downloadCard'));
  assert.match(update, /oldMeta\.replaceWith\(newMeta\)/);
  assert.doesNotMatch(update, /root\.innerHTML|oldArt\.replaceWith|card-splash/);
});

test('artifact tiles show the whole piece with its main stat below, on the page and in the PNG', () => {
  const css = readFileSync(new URL('../assets/build-card.css', import.meta.url), 'utf8');
  assert.match(css, /:is\(#content, #leyra-export-frame\) \.personal-card \.card-artifact-icon \{[^}]*object-fit: contain/);
  assert.match(css, /:is\(#content, #leyra-export-frame\) \.personal-card \.card-artifact-main \{[^}]*align-self: end/);
  assert.doesNotMatch(css, /img\.card-artifact-icon/);
});

const wide = { width: 1600, height: 800 }, tall = { width: 600, height: 1200 }, frame = { width: 600, height: 400 };
const near = (value, expected) => assert.ok(Math.abs(value - expected) < .6, `${value} is not ${expected}`);

test('own artwork fills the art area by default; tall images keep the face side', () => {
  assert.deepEqual(defaultFraming(wide), { x: 50, y: 30, zoom: 100, shift: 0, whole: false });
  assert.equal(defaultFraming(tall).y, 13);
  for (const image of [wide, tall]) {
    const rect = splashRect(image, frame, defaultFraming(image));
    assert.ok(rect.width >= frame.width && rect.height >= frame.height);
    assert.ok(rect.left <= 0 && rect.top <= 0 && rect.left + rect.width >= frame.width && rect.top + rect.height >= frame.height);
  }
  assert.equal(splashRect({ width: 0, height: 5 }, frame, defaultFraming(wide)), null);
});
test('stored framing is validated, and artwork from the previous editor starts at the default', () => {
  assert.deepEqual(splashFraming({ x: 50, y: 40, zoom: 180, fit: true }, wide), defaultFraming(wide));
  assert.deepEqual(splashFraming({ version: 2, x: -4, y: 700, zoom: 9000, whole: 'yes' }, wide), { x: 0, y: 100, zoom: 300, shift: 0, whole: false });
  assert.deepEqual(splashFraming({ version: 2, x: 12.34, y: NaN, zoom: 140, shift: 80, whole: true }, tall), { x: 12.3, y: 13, zoom: 140, shift: 45, whole: true });
});
test('dragging follows the pointer', () => {
  const start = { x: 50, y: 30, zoom: 100, whole: false };
  const before = splashRect(wide, frame, start), moved = dragSplash(wide, frame, start, 40, 25);
  near(splashRect(wide, frame, moved).left - before.left, 40);
  assert.equal(moved.y, 30); // No spare height at this zoom.
  assert.equal(dragSplash(wide, frame, start, 5000, 0).x, 0);
  assert.equal(dragSplash(wide, frame, start, -5000, 0).x, 100);
  const zoomed = { ...start, zoom: 200 };
  near(splashRect(wide, frame, dragSplash(wide, frame, zoomed, 0, -50)).top - splashRect(wide, frame, zoomed).top, -50);
});
test('zoom keeps the middle of the art area in place', () => {
  const start = { x: 30, y: 60, zoom: 120, whole: false }, next = zoomSplash(wide, frame, start, 190);
  const middle = framing => { const rect = splashRect(wide, frame, framing); return [(300 - rect.left) / rect.width, (200 - rect.top) / rect.height]; };
  middle(start).forEach((value, index) => assert.ok(Math.abs(value - middle(next)[index]) < .002));
  assert.equal(zoomSplash(wide, frame, start, 5).zoom, 100);
});
test('every image moves left and right, also without spare width', () => {
  const start = defaultFraming(tall); // Exactly as wide as the art area.
  const right = dragSplash(tall, frame, start, 90, 0);
  assert.deepEqual([right.x, right.shift], [50, 15]);
  near(splashRect(tall, frame, right).left, 90);
  near(splashRect(tall, frame, dragSplash(tall, frame, right, -90, 0)).left, 0);
  assert.equal(dragSplash(tall, frame, start, -5000, 0).shift, -45);
  const beyond = dragSplash(wide, frame, defaultFraming(wide), 160, 0); // 100 spare, 60 beyond.
  assert.deepEqual([beyond.x, beyond.shift], [0, 10]);
  assert.equal(zoomSplash(tall, frame, right, 200).shift, 0);
});
test('only edges that leave a gap fade out', () => {
  const whole = edgeGaps(tall, frame, { x: 50, y: 50, zoom: 100, whole: true });
  assert.deepEqual([whole.x.before, whole.x.after, whole.y.before, whole.y.after], [true, true, false, false]);
  near((whole.x.to - whole.x.from) * 100, 33.3);
  const filled = edgeGaps(tall, frame, defaultFraming(tall));
  assert.ok(!filled.x.before && !filled.x.after && !filled.y.before && !filled.y.after);
  const moved = edgeGaps(tall, frame, { ...defaultFraming(tall), shift: 15 });
  assert.deepEqual([moved.x.before, moved.x.after], [true, false]);
  assert.deepEqual(edgeStops(moved.x).map(([, alpha]) => alpha), [0, 1, 1]);
});
test('adaptive color follows the artwork from top to bottom', () => {
  const rows = [[232, 53, 56], [232, 53, 56], [40, 200, 90], [41, 101, 220], [41, 101, 220]];
  const pixels = Uint8ClampedArray.from(rows.flatMap(color => Array(10).fill([...color, 255]).flat()));
  assert.deepEqual(artworkStops(pixels, 10), ['#e83538', '#e83538', '#28c85a', '#2965dc', '#2965dc']);
  assert.equal(artworkStops(new Uint8ClampedArray(200), 10), null);
});
test('card tones stay dark enough for light text and keep the hue', () => {
  const luminance = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
  const gold = luminance('#ffd98c');
  for (const color of ['#ffffff', '#ffd000', '#00ffcc', '#f02018', '#1820f0', '#101010', '#8f8f8f']) {
    const tone = artworkTone(color);
    assert.match(tone, /^#[0-9a-f]{6}$/);
    assert.ok((gold + .05) / (luminance(tone) + .05) >= 4.5, `${color} becomes ${tone}`);
  }
  for (const shade of ['#257963', '#97642a', '#7546a4', '#5b7d29', '#2876aa', '#9d263c', '#285c94']) {
    for (const tone of elementTones(shade)) assert.ok((gold + .05) / (luminance(tone) + .05) >= 4.5, `${shade} becomes ${tone}`);
  }
});
test('the editor is part of the page, saves by itself and names every control', () => {
  const html = cardEditorMarkup({ showUid: false });
  assert.match(html, /<section id="card-settings"[^>]*hidden>/);
  assert.doesNotMatch(html, /<dialog/);
  assert.match(html, /name="showName" checked/);
  assert.match(html, /name="showUid">/);
  for (const [, attributes, content] of html.matchAll(/<button([^>]*)>([^]*?)<\/button>/g)) {
    assert.ok(/aria-label=/.test(attributes) || content.replace(/<[^>]+>/g, '').trim(), attributes);
  }
  const editor = readFileSync(new URL('../js/card-editor.mjs', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../js/app.mjs', import.meta.url), 'utf8');
  assert.match(editor, /saveTimer = setTimeout\(flush, 400\)/);
  assert.match(app, /await splashEditor\?\.flushAdjustments\(\);/);
});
test('adaptive color of the standard artwork is off until chosen and never loads the artwork again', () => {
  const editor = readFileSync(new URL('../js/card-editor.mjs', import.meta.url), 'utf8');
  const local = readFileSync(new URL('../js/card-local-splash.mjs', import.meta.url), 'utf8');
  assert.match(editor, /adaptive\.checked = custom \? selected\.adaptive : Boolean\(standard\)/);
  assert.match(local, /stops: sampleStops\(image, framing\), sampling, adaptive: true \};/); // Every newly chosen image starts with it on.
  const paint = local.slice(local.indexOf('export async function paintLocalSplash'));
  assert.match(paint, /readStandard\(key\)/);
  assert.doesNotMatch(paint, /standardStops/);
});
test('choosing another character while editing opens the editor of that card', () => {
  const app = readFileSync(new URL('../js/app.mjs', import.meta.url), 'utf8');
  const connect = app.slice(app.indexOf('splashEditor = connectCardEditor('));
  assert.match(connect.slice(0, 500), /hasAttribute\('data-card-editing'\)\) void splashEditor\.open\(\{ focus: false \}\)/);
});
