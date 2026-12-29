import test from 'node:test';
import assert from 'node:assert/strict';

import {
  sanitizeSafeHttpUrl,
  sanitizeSlug,
  validateMediaFile,
  isProfilePro,
  timingSafeEqualStr,
} from '../src/lib/cardValidation.js';

const TEST_LIMITS = {
  maxPhotoBytes: 10 * 1024 * 1024,
  maxVoiceBytes: 10 * 1024 * 1024,
  maxBgmBytes: 15 * 1024 * 1024,
  maxVideoBytes: 70 * 1024 * 1024,
};

test('sanitizeSafeHttpUrl permits http and https URLs', () => {
  assert.equal(sanitizeSafeHttpUrl('https://maps.google.com/?q=Dhaka'), 'https://maps.google.com/?q=Dhaka');
  assert.equal(sanitizeSafeHttpUrl('  http://example.com/venue  '), 'http://example.com/venue');
});

test('sanitizeSafeHttpUrl blocks javascript, data, and malformed URLs', () => {
  assert.equal(sanitizeSafeHttpUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeHttpUrl('JAVASCRIPT:void(0)'), '');
  assert.equal(sanitizeSafeHttpUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeHttpUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeSafeHttpUrl('not a url'), '');
  assert.equal(sanitizeSafeHttpUrl(''), '');
});

test('sanitizeSafeHttpUrl enforces max length', () => {
  const longUrl = `https://example.com/${'a'.repeat(350)}`;
  assert.equal(sanitizeSafeHttpUrl(longUrl, 300), '');
});

test('sanitizeSlug normalizes characters and trims dashes', () => {
  assert.equal(sanitizeSlug('  Happy Birthday!! 2026  '), 'happy-birthday-2026');
  assert.equal(sanitizeSlug('---my___card---'), 'my-card');
  assert.equal(sanitizeSlug('a'.repeat(80)).length, 40);
});

test('validateMediaFile accepts valid photo and rejects unsafe MIME or oversize files', () => {
  assert.doesNotThrow(() =>
    validateMediaFile({ type: 'image/jpeg', size: 1024 * 1024 }, 'photos', TEST_LIMITS)
  );
  assert.throws(
    () => validateMediaFile({ type: 'image/svg+xml', size: 1024 }, 'photos', TEST_LIMITS),
    /Unsupported file type/
  );
  assert.throws(
    () => validateMediaFile({ type: 'image/png', size: 12 * 1024 * 1024 }, 'photos', TEST_LIMITS),
    /exceeds maximum allowed size/
  );
});

test('isProfilePro validates premium flag and expiration timestamps safely', () => {
  const now = new Date('2026-12-29T12:00:00Z');
  assert.equal(isProfilePro({ is_premium: true, premium_expires_at: null }, now), true);
  assert.equal(isProfilePro({ is_premium: true, premium_expires_at: '2027-01-01T00:00:00Z' }, now), true);
  assert.equal(isProfilePro({ is_premium: true, premium_expires_at: '2026-01-01T00:00:00Z' }, now), false);
  assert.equal(isProfilePro({ is_premium: true, premium_expires_at: 'not-a-date' }, now), false);
  assert.equal(isProfilePro({ is_premium: false }, now), false);
});

test('timingSafeEqualStr compares strings safely', () => {
  assert.equal(timingSafeEqualStr('secret-123', 'secret-123'), true);
  assert.equal(timingSafeEqualStr('secret-123', 'secret-124'), false);
  assert.equal(timingSafeEqualStr('short', 'much-longer-string'), false);
  assert.equal(timingSafeEqualStr(null, 'secret'), false);
});
