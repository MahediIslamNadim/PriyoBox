import test from 'node:test';
import assert from 'node:assert/strict';

import {
  auditTemplateCatalog,
  getCatalogSummary,
  getTemplateById,
  searchTemplates,
} from '../src/lib/templateCatalog.js';
import {
  deduplicateRsvps,
  exportRsvpsToCsv,
  normalizeBdPhone,
  summarizeRsvps,
  validateRsvpPayload,
} from '../src/lib/rsvpAnalytics.js';

test('auditTemplateCatalog passes on live PriyoBox templates.js catalog', () => {
  const result = auditTemplateCatalog();
  assert.equal(result.ok, true, `Catalog errors: ${result.errors.join('; ')}`);
  assert.equal(result.checkedCount, 22);
  assert.deepEqual(result.errors, []);
});

test('auditTemplateCatalog flags broken references, duplicate IDs, and unsafe URLs', () => {
  const broken = auditTemplateCatalog({
    categories: [{ id: 'wedding', label: 'Wedding' }],
    themes: [{ id: 'emerald', label: 'Emerald' }],
    centerpieceTypes: [{ id: 'cake', label: 'Cake' }],
    photoLayouts: [{ id: 'polaroid', label: 'Polaroid' }],
    signatureTemplateIds: ['tpl-1', 'ghost-id'],
    templates: [
      {
        id: 'tpl-1',
        title: 'Bad Template',
        category: 'unknown-cat',
        tier: 'free',
        description: 'Desc',
        defaults: {
          theme: 'missing-theme',
          centerpiece: 'missing-cp',
          photoLayout: 'missing-layout',
          venueUrl: 'javascript:alert(1)',
          letter: '',
        },
      },
    ],
  });

  assert.equal(broken.ok, false);
  assert.ok(broken.errors.some((e) => e.includes('invalid category')));
  assert.ok(broken.errors.some((e) => e.includes('Non-signature template')));
  assert.ok(broken.errors.some((e) => e.includes('unknown theme')));
  assert.ok(broken.errors.some((e) => e.includes('unsafe or malformed URL')));
  assert.ok(broken.errors.some((e) => e.includes('missing default letter')));
  assert.ok(broken.errors.some((e) => e.includes('ghost-id')));
});

test('searchTemplates ranks exact/title matches first and supports filters', () => {
  const nikahResults = searchTemplates('nikah', { category: 'wedding', tier: 'signature' });
  assert.ok(nikahResults.length >= 1);
  assert.equal(nikahResults[0].id, 'royal-nikah-walima');

  const limited = searchTemplates('', { tier: 'free', limit: 3 });
  assert.equal(limited.length, 3);
  assert.ok(limited.every((tpl) => tpl.tier === 'free'));

  assert.equal(getTemplateById('royal-nikah-walima')?.title, 'Royal Mughal Nikah');
  assert.equal(getTemplateById('nonexistent-id'), null);
});

test('getCatalogSummary aggregates counts accurately', () => {
  const summary = getCatalogSummary();
  assert.equal(summary.total, 22);
  assert.equal(summary.signatureCount, 14);
  assert.equal(summary.freeCount, 8);
  assert.equal(summary.signatureCount + summary.freeCount, summary.total);
  assert.ok(summary.byCategory.wedding >= 1);
});

test('normalizeBdPhone handles local, +880, 880, punctuation, and Bengali digits', () => {
  assert.equal(normalizeBdPhone('01711-123456'), '+8801711123456');
  assert.equal(normalizeBdPhone('+880 1812 345 678'), '+8801812345678');
  assert.equal(normalizeBdPhone('8801911223344'), '+8801911223344');
  assert.equal(normalizeBdPhone('০১৭১১-১২৩৪৫৬'), '+8801711123456');
  assert.equal(normalizeBdPhone('01211123456'), null);
  assert.equal(normalizeBdPhone('12345'), null);
});

test('validateRsvpPayload validates and sanitizes valid and invalid submissions', () => {
  const ok = validateRsvpPayload({
    guestName: '  Rafiqul Islam  ',
    status: 'Attending',
    guestCount: 3,
    phone: '০১৮১১-৯৯৮৮৭৭',
    email: 'RAFIQ@EXAMPLE.COM',
    eventName: 'Walima',
    dietaryNote: 'Halal only',
    message: 'Mubarak!',
  });

  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized.guestName, 'Rafiqul Islam');
  assert.equal(ok.sanitized.status, 'attending');
  assert.equal(ok.sanitized.guestCount, 3);
  assert.equal(ok.sanitized.phone, '+8801811998877');
  assert.equal(ok.sanitized.email, 'rafiq@example.com');

  const declined = validateRsvpPayload({
    guestName: 'Nadia',
    status: 'declined',
    guestCount: 5,
  });
  assert.equal(declined.valid, true);
  assert.equal(declined.sanitized.guestCount, 0);

  const bad = validateRsvpPayload({
    guestName: '',
    status: 'going',
    guestCount: 99,
    phone: '01000000000',
    email: 'not-an-email',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 4);
});

test('deduplicateRsvps and summarizeRsvps keep latest submission and compute headcounts', () => {
  const entries = [
    {
      guestName: 'Tanvir',
      status: 'maybe',
      guestCount: 2,
      phone: '01711123456',
      eventName: 'Nikah',
      submittedAt: '2026-12-20T10:00:00Z',
    },
    {
      guestName: 'Tanvir Ahmed',
      status: 'attending',
      guestCount: 4,
      phone: '+8801711123456',
      eventName: 'Nikah',
      dietaryNote: 'No nuts',
      message: 'See you there!',
      submittedAt: '2026-12-21T12:00:00Z',
    },
    {
      guestName: 'Sadia',
      status: 'declined',
      guestCount: 0,
      email: 'sadia@example.com',
      eventName: 'Walima',
      submittedAt: '2026-12-21T13:00:00Z',
    },
    {
      guestName: 'Karim',
      status: 'maybe',
      guestCount: 2,
      eventName: 'Walima',
      submittedAt: '2026-12-21T14:00:00Z',
    },
  ];

  const deduped = deduplicateRsvps(entries);
  assert.equal(deduped.length, 3);
  assert.equal(deduped[0].guestName, 'Tanvir Ahmed');

  const summary = summarizeRsvps(entries);
  assert.equal(summary.totalSubmissions, 4);
  assert.equal(summary.uniqueRespondents, 3);
  assert.equal(summary.attendingCount, 1);
  assert.equal(summary.declinedCount, 1);
  assert.equal(summary.maybeCount, 1);
  assert.equal(summary.confirmedHeadcount, 4);
  assert.equal(summary.potentialHeadcount, 6);
  assert.equal(summary.withDietaryNotes, 1);
  assert.equal(summary.withMessages, 1);
  assert.equal(summary.byEvent.Nikah.confirmedHeadcount, 4);
  assert.equal(summary.byEvent.Walima.respondents, 2);
});

test('exportRsvpsToCsv neutralizes spreadsheet formula injection', () => {
  const csv = exportRsvpsToCsv([
    {
      guestName: '=HYPERLINK("http://evil.example","Click")',
      status: 'attending',
      guestCount: 1,
      phone: '+8801711123456',
      email: 'guest@example.com',
      eventName: 'Holud',
      dietaryNote: '+123',
      message: 'Line 1, "quoted"',
      submittedAt: '2026-12-21T15:00:00Z',
    },
  ]);

  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].startsWith(`"'=HYPERLINK(`));
  assert.ok(lines[1].includes("'+8801711123456"));
  assert.ok(lines[1].includes("'+123"));
  assert.ok(lines[1].includes('"Line 1, ""quoted"""'));
});
