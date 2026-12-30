import test from 'node:test';
import assert from 'node:assert/strict';

import { BRAND, getPlanMeta, getShareUrl } from '../src/config/brand.js';
import {
  buildPosterFilename,
  computeCoverCrop,
  isSafeImageUrl,
  wrapLines,
} from '../src/lib/keepsakePoster.js';
import {
  MELODY_PRESETS,
  getMelodySequence,
  playPop,
  playSynthTone,
  startBgmLoop,
  stopBgmLoop,
} from '../src/lib/melodies.js';

test('brand.js resolves safe defaults and URL-encodes share slugs', () => {
  assert.equal(BRAND.name, 'PriyoBox');
  assert.equal(BRAND.basePagesOffset, 0);
  assert.equal(getPlanMeta('single_box_pass')?.id, 'event_pass');
  assert.equal(getPlanMeta('unknown_plan'), null);
  assert.equal(getShareUrl(''), '');
  assert.equal(getShareUrl(' /eid card?x=1/ '), 'https://priyobox.com/b/eid%20card%3Fx%3D1');
});

test('isSafeImageUrl allows https/http/blob/data:image and rejects dangerous schemes', () => {
  assert.equal(isSafeImageUrl('https://cdn.example.com/photo.jpg'), true);
  assert.equal(isSafeImageUrl('blob:https://priyobox.com/1234'), true);
  assert.equal(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo='), true);

  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafeImageUrl('file:///etc/passwd'), false);
  assert.equal(isSafeImageUrl(''), false);
});

test('buildPosterFilename sanitizes unicode and special characters cleanly', () => {
  assert.equal(buildPosterFilename('Rahim & Karim!'), 'priyobox-keepsake-rahim-karim.png');
  assert.equal(buildPosterFilename('প্রিয় বন্ধু'), 'priyobox-keepsake-card.png');
  assert.equal(buildPosterFilename('---'), 'priyobox-keepsake-card.png');
});

test('computeCoverCrop handles landscape, portrait, and invalid zero/NaN dimensions', () => {
  const landscape = computeCoverCrop(1600, 900, 500, 500);
  assert.ok(landscape);
  assert.equal(landscape.sw, 900);
  assert.equal(landscape.sx, 350);

  const portrait = computeCoverCrop(600, 1200, 500, 500);
  assert.ok(portrait);
  assert.equal(portrait.sh, 600);
  assert.equal(portrait.sy, 300);

  assert.equal(computeCoverCrop(0, 100, 500, 500), null);
  assert.equal(computeCoverCrop(100, 0, 500, 500), null);
  assert.equal(computeCoverCrop(Number.NaN, 100, 500, 500), null);
});

test('wrapLines preserves explicit paragraph breaks and respects maxLines', () => {
  const fakeCtx = { measureText: (s) => ({ width: s.length * 10 }) };
  const lines = wrapLines(fakeCtx, 'Hello world\n\nSecond paragraph here', 120, 10);
  assert.deepEqual(lines, ['Hello world', '', 'Second', 'paragraph', 'here']);

  const capped = wrapLines(fakeCtx, 'one two three four five six', 80, 2);
  assert.equal(capped.length, 2);
});

test('melodies.js exposes valid presets and degrades safely outside browser', () => {
  for (const preset of MELODY_PRESETS) {
    const seq = getMelodySequence(preset.id);
    assert.ok(seq.notes.length > 0);
    for (const [freq, dur] of seq.notes) {
      assert.ok(freq > 0 && dur > 0);
    }
  }
  assert.equal(getMelodySequence('nonexistent'), getMelodySequence('birthday'));

  assert.doesNotThrow(() => playSynthTone(440, 0.2, 0.08));
  assert.doesNotThrow(() => playSynthTone(Number.NaN, -1, 0));
  assert.doesNotThrow(() => playPop(false));

  assert.doesNotThrow(() => startBgmLoop(true, 'eid'));
  stopBgmLoop();
});
