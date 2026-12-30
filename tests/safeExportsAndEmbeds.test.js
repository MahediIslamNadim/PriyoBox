import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSafeCsv,
  buildSafeIcsEvent,
  escapeCsvCell,
  escapeIcsText,
  parseSafeMusicEmbedUrl,
  sanitizeExternalHref,
} from '../src/lib/safeExportsAndEmbeds.js';

test('escapeCsvCell and buildSafeCsv neutralize spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+1+1'), `"'` + `+1+1"`);
  assert.equal(escapeCsvCell('-2+3'), `"'` + `-2+3"`);
  assert.equal(escapeCsvCell('@SUM(A1:A2)'), `"'@SUM(A1:A2)"`);
  assert.equal(escapeCsvCell('Normal Name, "Jr"'), `"Normal Name, ""Jr"""`);

  const csv = buildSafeCsv(
    ['Guest', 'Note'],
    [['Rahim', '=HYPERLINK("https://evil.test","click")']],
    { bom: true }
  );
  assert.ok(csv.startsWith('\uFEFF"Guest","Note"\r\n'));
  assert.ok(csv.includes(`"'=HYPERLINK(""https://evil.test"",""click"")"`));
});

test('parseSafeMusicEmbedUrl accepts valid Spotify and YouTube URLs only', () => {
  assert.equal(
    parseSafeMusicEmbedUrl('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc123'),
    'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator'
  );
  assert.equal(
    parseSafeMusicEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    parseSafeMusicEmbedUrl('https://youtu.be/dQw4w9WgXcQ?feature=shared'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    parseSafeMusicEmbedUrl('https://youtube.com/shorts/dQw4w9WgXcQ'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ'
  );
});

test('parseSafeMusicEmbedUrl blocks host spoofing, bad IDs, and unsafe protocols', () => {
  assert.equal(
    parseSafeMusicEmbedUrl('https://evil.com/?q=open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT'),
    ''
  );
  assert.equal(
    parseSafeMusicEmbedUrl('https://evil.com/youtu.be/dQw4w9WgXcQ'),
    ''
  );
  assert.equal(
    parseSafeMusicEmbedUrl('https://open.spotify.com/track/../../evil'),
    ''
  );
  assert.equal(
    parseSafeMusicEmbedUrl('https://www.youtube.com/watch?list=PL123'),
    ''
  );
  assert.equal(parseSafeMusicEmbedUrl('javascript:alert(1)'), '');
});

test('escapeIcsText and buildSafeIcsEvent prevent CRLF injection and escape RFC 5545 chars', () => {
  const injected = 'Nikah, Dhaka; Hall\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nSUMMARY:Fake';
  const escaped = escapeIcsText(injected);
  assert.ok(!escaped.includes('\r'));
  assert.ok(!escaped.includes('\n'));
  assert.equal(
    escaped,
    'Nikah\\, Dhaka\\; Hall\\nEND:VEVENT\\nBEGIN:VEVENT\\nSUMMARY:Fake'
  );

  const ics = buildSafeIcsEvent({
    uid: 'priyobox-1@priyobox.app',
    dtStamp: '20261231T000000Z',
    startDay: '2026-12-28',
    summary: 'Zayan & Meher\nWalima',
    location: 'Gulshan, Dhaka; Hall A',
    description: 'Line 1\r\nLine 2',
  });
  const veventCount = (ics.match(/^BEGIN:VEVENT$/gm) || []).length;
  assert.equal(veventCount, 1);
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261228'));
  assert.ok(ics.includes('LOCATION:Gulshan\\, Dhaka\\; Hall A'));
});

test('sanitizeExternalHref permits only http/https links', () => {
  assert.equal(
    sanitizeExternalHref('https://maps.google.com/?q=Dhaka'),
    'https://maps.google.com/?q=Dhaka'
  );
  assert.equal(sanitizeExternalHref('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalHref('data:text/html,<h1>x</h1>'), '');
  assert.equal(sanitizeExternalHref('not a url'), '');
});
