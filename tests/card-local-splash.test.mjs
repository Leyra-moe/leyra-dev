import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { artworkColor, artworkPalette, artworkSpectrum, imageFromClipboard, splashKey, splashPosition, splashPan, splashDragPosition, splashTransform, splashMaskStops } from '../js/card-local-splash.mjs';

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

test('legacy cover crop retains its stored position and clamps invalid values', () => {
  assert.deepEqual(splashPosition(new Blob()), { x: 50, y: 40 });
  assert.deepEqual(splashPosition({ x: -72, y: 1000 }), { x: 0, y: 100 });
  assert.deepEqual(splashPosition({ x: Infinity, y: '50' }), { x: 50, y: 40 });
  assert.deepEqual(splashPosition({ x: 34.8, y: 15.2 }), { x: 35, y: 15 });
});

test('adaptive artwork tint samples visible pixels and ignores transparent pixels', () => {
  assert.equal(artworkColor(new Uint8ClampedArray([255, 0, 0, 0])), null);
  assert.equal(artworkColor(new Uint8ClampedArray([255, 0, 0, 0, 23, 45, 205, 255])), '#172dcd');
});

test('artwork adjustments autosave locally and keep their controls visible', () => {
  const local = readFileSync(new URL('../js/card-local-splash.mjs', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../js/app.mjs', import.meta.url), 'utf8');
  assert.match(local, /const paintDraft = \(\) => container\.open && selected\s*\? paintCard/);
  assert.match(local, /return writeArtwork\(artwork\)\.then/);
  assert.match(local, /setTimeout\(flushAdjustments, 350\)/);
  assert.match(local, /addEventListener\('close', \(\) => void flushAdjustments\(\)\)/);
  assert.match(app, /await splashEditor\?\.flushAdjustments\(\);/);
  assert.doesNotMatch(local, /<details class="card-art-position"|data-art-save/);
});

test('adaptive background keeps distinct hues from different regions', () => {
  const rgb = new Uint8ClampedArray([240, 32, 24, 255, 24, 160, 60, 255, 24, 32, 240, 255]);
  assert.deepEqual(artworkPalette(rgb, 1), ['#f02018', '#18a03c', '#1820f0']);
  assert.equal(artworkPalette(new Uint8ClampedArray(12), 1), null);
  const partial = new Uint8ClampedArray([200, 30, 30, 255, 0, 0, 0, 0, 24, 32, 240, 255]);
  assert.deepEqual(artworkPalette(partial, 1), ['#c81e1e', '#c81e1e', '#1820f0']);
});

test('wide custom art layers and the vertical tail share their crop and render in PNG fallback', () => {
  const local = readFileSync(new URL('../js/card-local-splash.mjs', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../js/card.mjs', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../assets/build-card.css', import.meta.url), 'utf8');
  // Foreground and tail share the chosen crop; the blurred bleed stays a neutral, unpanned fill.
  assert.match(local, /current\.style\.objectPosition = tail\.style\.objectPosition = position/);
  assert.match(local, /bleed\.style\.objectPosition = '50% 40%';\s*paintFraming\(bleed, \{panX:0,panY:0,zoom:100,fit:false\}\)/);
  assert.match(card, /querySelectorAll\('\.card-splash'\)\]\.map\(rasterizeSplash\)/);
  assert.match(css, /\.card-character--wide-art > \.card-splash--bleed \{/);
});

test('adaptive background samples both sides and retains meaningful accent colors', () => {
  const clean = new Uint8ClampedArray([
    240, 32, 24, 255, 24, 160, 60, 255,
    24, 32, 240, 255, 220, 32, 186, 255,
    208, 98, 12, 255, 16, 170, 192, 255,
  ]);
  assert.deepEqual(artworkSpectrum(clean, 2), ['#f02018','#18a03c','#1820f0','#dc20ba','#d0620c','#10aac0']);
  const withAccent = new Uint8ClampedArray([
    240, 32, 24, 255, 240, 32, 24, 255, 240, 32, 24, 255, 225, 210, 16, 255,
    24, 32, 240, 255, 24, 32, 240, 255, 220, 32, 186, 255, 220, 32, 186, 255,
    208, 98, 12, 255, 208, 98, 12, 255, 16, 170, 192, 255, 16, 170, 192, 255,
  ]);
  assert.equal(artworkSpectrum(withAccent, 4)[1], '#e1d210');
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

test('PNG keeps the same artifact placement and fade as the Showcase card', () => {
  const css = readFileSync(new URL('../assets/build-card.css', import.meta.url), 'utf8');
  assert.match(css, /:is\(#content, #leyra-export-frame\) \.personal-card img\.card-artifact-icon \{[^}]*--artifact-art-fade:[^}]*mask-image: linear-gradient\(to right, var\(--artifact-art-fade\)\)/);
  assert.doesNotMatch(css, /^\s*#leyra-export-frame \.personal-card img\.card-artifact-icon\s*\{/m);
  const ratios = [...css.matchAll(/grid-template-columns: minmax\(0, (53\.684%)\) minmax\(0, 1fr\)/g)].map(match=>match[1]);
  assert.deepEqual(ratios, ['53.684%', '53.684%']);
  const card = readFileSync(new URL('../js/card.mjs', import.meta.url), 'utf8');
  assert.match(card, /\.map\(image => rasterizeArtifactFade\(image, (?:2|scale)\)\)/);
});

test('frame-relative pan works on both axes with no crop overflow', () => {
  const start = { px: 20, py: 25, panX: 0, panY: 0 };
  const size = { width: 200, height: 100 };
  assert.deepEqual(splashDragPosition(start,{clientX:35,clientY:45},size),{panX:7.5,panY:20});
  assert.deepEqual(splashDragPosition(start,{clientX:140,clientY:-45},size),{panX:50,panY:-50});
  assert.deepEqual(splashDragPosition(start,{clientX:240,clientY:-100},size),{panX:50,panY:-50});
  assert.deepEqual(splashPan({x:20,y:90}),{panX:0,panY:0});
  assert.deepEqual(splashPan({panX:Infinity,panY:'0'}),{panX:0,panY:0});
});

test('same normalized pan is painted on preview, live artwork and exported layers', () => {
  const draft = {x: 43,y: 60,panX: -42.25,panY: 26.4};
  assert.equal(splashTransform({...draft,zoom:100}),'translate(-42.2%, 26.4%)');
  assert.equal(splashTransform({x:43,y:60,zoom:100}),'');
  assert.equal(splashTransform(draft),'translate(-42.2%, 26.4%) scale(1.1)');
  const local = readFileSync(new URL('../js/card-local-splash.mjs', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../js/card.mjs', import.meta.url), 'utf8');
  // Preview, foreground and tail all go through paintFraming, which applies splashTransform.
  assert.match(local, /function paintFraming\(image, value\) \{[\s\S]*?image\.style\.transform = splashTransform\(value\)/);
  assert.match(local, /paintFraming\(preview, draft\)/);
  assert.match(local, /const y = layer === tail \? panY \/ 1\.18 : panY;[\s\S]*?paintFraming\(layer, \{ \.\.\.artwork, panY: y/);
  assert.match(card, /await paintLocalSplash\(frame, build\)/);
  assert.match(card, /const snapshot = frame\.cloneNode\(true\)/);
  // The PNG bitmap already contains the zoom, so export keeps only the pan (or none when the crop is feathered).
  const raster = card.slice(card.indexOf('async function rasterizeSplash'));
  assert.match(raster, /image\.style\.transform = feather \? 'none' : `translate\(\$\{get\('pan-x'\) \|\| 0\}%, \$\{get\('pan-y'\) \|\| 0\}%\)`/);
  assert.doesNotMatch(raster, /image\.style\.transform = [^\n]*scale\(/);
});

test('pan compensation keeps both fades anchored and clamps stops for Canvas', () => {
  const horizontal = splashMaskStops({start:73,end:98,pan:30,caps:[90,100]});
  assert.deepEqual(horizontal, [[0,1],[.43,1],[.68,0],[1,0]]);
  assert.deepEqual(splashMaskStops({start:73,end:98,pan:-50,caps:[90,100]}), [[0,1],[.9,1],[1,0]]);
  assert.deepEqual(splashMaskStops({start:88,end:100,pan:25,caps:[92,100]}), [[0,1],[.63,1],[.75,0],[1,0]]);
  assert.deepEqual(splashMaskStops({start:80,end:99,riseStart:61,riseEnd:77,pan:-50,caps:[90,100]}), [[0,0],[1,0]]);
  const croppedRise = splashMaskStops({start:29,end:72,riseStart:5,riseEnd:20,pan:15,caps:[90,100]});
  assert.ok(Math.abs(croppedRise[0][1] - 2/3) < 1e-10);
  assert.deepEqual(croppedRise.slice(1),[[.05,1],[.14,1],[.57,0],[1,0]]);
});

test('the card and canvas export apply the vertical fade behind artifacts', () => {
  const css = readFileSync(new URL('../assets/build-card.css', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../js/card.mjs', import.meta.url), 'utf8');
  assert.match(css, /mask-image: var\(--splash-horizontal-mask\), var\(--splash-vertical-mask\)/);
  assert.match(css, /\.card-splash--tail \{\s*display: block;\s*height: 118%/);
  assert.match(card, /applyMask\(vertical,0,canvas\.height\)/);
});
