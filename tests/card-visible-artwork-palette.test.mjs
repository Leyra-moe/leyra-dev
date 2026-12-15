import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { artworkSpectrum, visibleSplashCrop } from '../js/card-local-splash.mjs';

const image = { width: 800, height: 400 };
const frame = { width: 400, height: 400 };

// Legacy cover framing (100% zoom, no fit). Panned art stays clipped to the card edge it moved from.
test('cover sampling crops the unpanned art and keeps a panned crop anchored to the card', () => {
  assert.deepEqual(visibleSplashCrop(image, frame,{ x:50,y:40 , zoom:100, fit:false }), {
    source:[200,0,400,400], target:[0,0,1,1],
  });
  assert.deepEqual(visibleSplashCrop(image, frame,{ x:50,y:40,panX:50 , zoom:100, fit:false }), {
    source:[200,0,200,400], target:[.5,0,.5,1],
  });
  assert.deepEqual(visibleSplashCrop(image, frame,{ x:50,y:40,panX:-50 , zoom:100, fit:false }), {
    source:[400,0,200,400], target:[0,0,.5,1],
  });
  assert.deepEqual(visibleSplashCrop(frame, frame,{ panY:50 , zoom:100, fit:false }), {
    source:[0,0,400,200], target:[0,.5,1,.5],
  });
  assert.deepEqual(visibleSplashCrop(frame, frame,{ panX:100 , zoom:100, fit:false }), {
    source:[0,0,200,400], target:[.5,0,.5,1],
  });
  assert.equal(visibleSplashCrop(image,{width:0,height:400},{}), null);
});

test('panning to opposite color regions yields clearly different adaptive palettes', () => {
  const paletteFor = (panX) => {
    const {source:[left,,width]} = visibleSplashCrop(image, frame,{ x:50,y:40,panX , zoom:100, fit:false });
    const pixels = Uint8ClampedArray.from(Array.from({length:48 * 32}, (_,i) =>
      left + ((i % 48) + .5) / 48 * width < 400 ? [232,53,56,255] : [41,101,220,255]).flat());
    return artworkSpectrum(pixels,48);
  };
  assert.deepEqual(paletteFor(50), Array(6).fill('#e83538'));
  assert.deepEqual(paletteFor(-50), Array(6).fill('#2965dc'));
});

test('palette sampling is batched during editing and flushed before saving the crop', () => {
  const source = readFileSync(new URL('../js/card-local-splash.mjs', import.meta.url), 'utf8');
  assert.match(source, /const queuePalette = \(\) => \{[^}]*paletteTimer !== undefined/);
  const position = source.slice(source.indexOf('const setPosition ='),source.indexOf("  horizontal.addEventListener('input'"));
  assert.match(position, /paintPreview\(\);\s*queuePalette\(\);\s*scheduleAdjustment\(\);/);
  const flush = source.slice(source.indexOf('const flushAdjustments ='),source.indexOf('const scheduleAdjustment ='));
  const sampling = flush.indexOf('const paletteChanged = samplePreview()');
  const writing = flush.indexOf('return writeArtwork(artwork)');
  assert.ok(sampling >= 0 && writing > sampling);
  assert.match(flush,/palette: previewPalette/);
});
