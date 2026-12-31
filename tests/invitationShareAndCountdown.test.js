import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildCanonicalCardUrl,
  buildOpenGraphMeta,
  buildShareLinks,
  computeEventCountdown,
} from '../src/lib/invitationShareAndCountdown.js';

test('buildCanonicalCardUrl constructs safe URL with guest & UTM params and rejects unsafe input', () => {
  const url = buildCanonicalCardUrl('https://priyobox.app/', 'rafiq-nikah-2027', {
    guestName: '  Karim Uncle  ',
    utmSource: 'whatsapp',
    utmMedium: 'share',
  });
  assert.equal(
    url,
    'https://priyobox.app/c/rafiq-nikah-2027?guest=Karim+Uncle&utm_source=whatsapp&utm_medium=share'
  );

  assert.equal(buildCanonicalCardUrl('javascript:alert(1)', 'valid-slug'), null);
  assert.equal(buildCanonicalCardUrl('https://priyobox.app', '../etc/passwd'), null);
  assert.equal(buildCanonicalCardUrl('https://priyobox.app', ''), null);
});

test('buildShareLinks generates Bengali and English share copy with encoded platform links', () => {
  const bn = buildShareLinks({
    cardUrl: 'https://priyobox.app/c/eid-gathering',
    title: 'ঈদ পুনর্মিলনী ২০২৭',
    hostName: 'নাদিম পরিবার',
    eventDateText: '২১ মার্চ ২০২৭, সন্ধ্যা ৭টা',
    venueName: 'কদমচাল, কিশোরগঞ্জ',
    guestName: 'রাফিক ভাই',
    lang: 'bn',
  });

  assert.equal(bn.lang, 'bn');
  assert.ok(bn.shareText.includes('প্রিয় রাফিক ভাই,'));
  assert.ok(bn.shareText.includes('নাদিম পরিবার-এর পক্ষ থেকে'));
  assert.ok(bn.links.whatsapp.startsWith('https://wa.me/?text='));
  assert.ok(bn.links.telegram.startsWith('https://t.me/share/url?url='));
  assert.ok(bn.links.facebook.startsWith('https://www.facebook.com/sharer/sharer.php?u='));
  assert.ok(bn.links.mailto.startsWith('mailto:?subject='));

  const en = buildShareLinks({
    cardUrl: 'https://priyobox.app/c/walima-2027',
    title: 'Royal Walima Reception',
    hostName: 'Rahman Family',
    lang: 'en',
  });
  assert.equal(en.lang, 'en');
  assert.ok(en.shareText.includes('Rahman Family warmly invites you'));

  assert.throws(() => buildShareLinks({ cardUrl: 'javascript:void(0)', title: 'Bad' }));
});

test('computeEventCountdown calculates upcoming, live, past, and invalid states in BST (UTC+6)', () => {
  // 2027-01-10 midnight BST = 2027-01-09T18:00:00Z
  const upcoming = computeEventCountdown('2027-01-10', {
    now: '2027-01-07T12:00:00Z',
  });
  assert.equal(upcoming.valid, true);
  assert.equal(upcoming.status, 'upcoming');
  assert.equal(upcoming.days, 2);
  assert.equal(upcoming.hours, 6);
  assert.equal(upcoming.labelBn, '২ দিন ৬ ঘণ্টা বাকি');
  assert.equal(upcoming.labelEn, '2d 6h left');

  const live = computeEventCountdown('2027-01-10T18:00:00+06:00', {
    now: '2027-01-10T19:30:00+06:00',
    liveWindowHours: 4,
  });
  assert.equal(live.status, 'live');
  assert.equal(live.labelBn, 'অনুষ্ঠান চলছে');

  const past = computeEventCountdown('2027-01-10T18:00:00+06:00', {
    now: '2027-01-11T00:00:00+06:00',
    liveWindowHours: 4,
  });
  assert.equal(past.status, 'past');
  assert.equal(past.labelEn, 'Event completed');

  const invalid = computeEventCountdown('2027-02-30');
  assert.equal(invalid.valid, false);
  assert.equal(invalid.status, 'invalid');
});

test('buildOpenGraphMeta produces sanitized OG and Twitter tags and strips unsafe URLs', () => {
  const meta = buildOpenGraphMeta({
    title: 'Nikah Invitation',
    hostName: 'Islam Family',
    eventDateText: 'Feb 14, 2027',
    venueName: 'Dhaka',
    cardUrl: 'https://priyobox.app/c/nikah-14',
    imageUrl: 'https://priyobox.app/og/nikah-14.png',
    lang: 'en',
  });
  assert.equal(meta['og:title'], 'Nikah Invitation');
  assert.equal(meta['og:description'], 'Hosted by Islam Family • Feb 14, 2027 • Dhaka');
  assert.equal(meta['twitter:card'], 'summary_large_image');

  const unsafe = buildOpenGraphMeta({
    title: 'Test',
    cardUrl: 'javascript:alert(1)',
    imageUrl: 'data:text/html,<script>alert(1)</script>',
  });
  assert.equal(unsafe['og:url'], '');
  assert.equal(unsafe['og:image'], '');
  assert.equal(unsafe['twitter:card'], 'summary');
});
