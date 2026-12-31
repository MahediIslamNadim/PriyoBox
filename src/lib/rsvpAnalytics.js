const VALID_STATUSES = new Set(['attending', 'declined', 'maybe']);
const MAX_GUEST_COUNT = 20;
const BENGALI_DIGITS = '০১২৩৪৫৬৭৮৯';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INTL_PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

function toAsciiDigits(value) {
  return value.replace(/[০-৯]/g, (ch) => String(BENGALI_DIGITS.indexOf(ch)));
}

/**
 * Normalizes Bangladeshi mobile numbers (01[3-9]XXXXXXXX, +880..., 880...,
 * including Bengali numerals) to canonical +8801XXXXXXXXX format.
 * Returns null if invalid.
 */
export function normalizeBdPhone(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const ascii = toAsciiDigits(String(raw)).trim();
  const stripped = ascii.replace(/[\s\-().]/g, '');

  let local = null;
  if (/^\+8801[3-9]\d{8}$/.test(stripped)) {
    local = stripped.slice(4);
  } else if (/^8801[3-9]\d{8}$/.test(stripped)) {
    local = stripped.slice(3);
  } else if (/^01[3-9]\d{8}$/.test(stripped)) {
    local = stripped.slice(1);
  }

  return local ? `+880${local}` : null;
}

function normalizeAnyPhone(raw) {
  const bd = normalizeBdPhone(raw);
  if (bd) return bd;
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const compact = toAsciiDigits(String(raw)).trim().replace(/[\s\-().]/g, '');
  return INTL_PHONE_PATTERN.test(compact) ? compact : null;
}

function clampGuestCount(status, rawCount) {
  if (status === 'declined') return 0;
  if (rawCount === undefined || rawCount === null || rawCount === '') return 1;
  const parsed = Number(rawCount);
  if (!Number.isFinite(parsed)) return null;
  const rounded = Math.trunc(parsed);
  if (rounded < 1 || rounded > MAX_GUEST_COUNT) return null;
  return rounded;
}

/**
 * Validates and sanitizes an incoming RSVP submission before persistence.
 */
export function validateRsvpPayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['RSVP payload must be an object'], sanitized: null };
  }

  const guestName = typeof payload.guestName === 'string' ? payload.guestName.trim() : '';
  if (!guestName) {
    errors.push('Guest name is required');
  } else if (guestName.length > 80) {
    errors.push('Guest name must be 80 characters or fewer');
  }

  const status = typeof payload.status === 'string' ? payload.status.trim().toLowerCase() : '';
  if (!VALID_STATUSES.has(status)) {
    errors.push('RSVP status must be one of attending, declined, or maybe');
  }

  const guestCount = VALID_STATUSES.has(status)
    ? clampGuestCount(status, payload.guestCount)
    : null;
  if (VALID_STATUSES.has(status) && guestCount === null) {
    errors.push(`Guest count must be an integer between 1 and ${MAX_GUEST_COUNT}`);
  }

  let phone = '';
  if (payload.phone !== undefined && payload.phone !== null && String(payload.phone).trim() !== '') {
    const normalized = normalizeAnyPhone(payload.phone);
    if (!normalized) {
      errors.push('Phone number must be a valid Bangladeshi or E.164 international number');
    } else {
      phone = normalized;
    }
  }

  let email = '';
  if (payload.email !== undefined && payload.email !== null && String(payload.email).trim() !== '') {
    const normalizedEmail = String(payload.email).trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 120) {
      errors.push('Email address is invalid');
    } else {
      email = normalizedEmail;
    }
  }

  const eventName = typeof payload.eventName === 'string' ? payload.eventName.trim() : '';
  if (eventName.length > 80) {
    errors.push('Event name must be 80 characters or fewer');
  }

  const dietaryNote = typeof payload.dietaryNote === 'string' ? payload.dietaryNote.trim() : '';
  if (dietaryNote.length > 160) {
    errors.push('Dietary note must be 160 characters or fewer');
  }

  const message = typeof payload.message === 'string' ? payload.message.trim() : '';
  if (message.length > 500) {
    errors.push('Message must be 500 characters or fewer');
  }

  if (errors.length > 0) {
    return { valid: false, errors, sanitized: null };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      guestName,
      status,
      guestCount,
      phone,
      email,
      eventName,
      dietaryNote,
      message,
      submittedAt: payload.submittedAt || new Date().toISOString(),
    },
  };
}

function getGuestDedupeKey(entry) {
  const normalizedPhone = entry?.phone ? normalizeAnyPhone(entry.phone) : null;
  if (normalizedPhone) return `phone:${normalizedPhone}`;

  const email = typeof entry?.email === 'string' ? entry.email.trim().toLowerCase() : '';
  if (email) return `email:${email}`;

  const name = typeof entry?.guestName === 'string' ? entry.guestName.trim().toLowerCase() : '';
  const event = typeof entry?.eventName === 'string' ? entry.eventName.trim().toLowerCase() : '';
  return `name:${name}|event:${event}`;
}

function getTimestampMs(entry) {
  if (!entry?.submittedAt) return 0;
  const parsed = Date.parse(entry.submittedAt);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Deduplicates repeat RSVP submissions from the same guest, keeping the most
 * recent submission (by submittedAt timestamp, or later array position on tie).
 */
export function deduplicateRsvps(entries = []) {
  if (!Array.isArray(entries)) return [];
  const winners = new Map();

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (!entry || typeof entry !== 'object') continue;

    const key = getGuestDedupeKey(entry);
    const ts = getTimestampMs(entry);
    const existing = winners.get(key);

    if (!existing || ts >= existing.ts) {
      winners.set(key, { entry, ts, index });
    }
  }

  return [...winners.values()]
    .sort((a, b) => a.index - b.index)
    .map((item) => item.entry);
}

/**
 * Aggregates RSVP responses into host-ready headcounts and per-event summaries.
 */
export function summarizeRsvps(entries = [], { deduplicate = true } = {}) {
  const rawList = Array.isArray(entries) ? entries.filter((e) => e && typeof e === 'object') : [];
  const active = deduplicate ? deduplicateRsvps(rawList) : rawList;

  let attendingCount = 0;
  let declinedCount = 0;
  let maybeCount = 0;
  let confirmedHeadcount = 0;
  let maybeHeadcount = 0;
  let withDietaryNotes = 0;
  let withMessages = 0;
  const byEvent = {};

  for (const entry of active) {
    const status = typeof entry.status === 'string' ? entry.status.trim().toLowerCase() : '';
    if (!VALID_STATUSES.has(status)) continue;

    const safeCount = status === 'declined'
      ? 0
      : Math.min(MAX_GUEST_COUNT, Math.max(1, Math.trunc(Number(entry.guestCount) || 1)));

    if (status === 'attending') {
      attendingCount += 1;
      confirmedHeadcount += safeCount;
    } else if (status === 'declined') {
      declinedCount += 1;
    } else if (status === 'maybe') {
      maybeCount += 1;
      maybeHeadcount += safeCount;
    }

    if (typeof entry.dietaryNote === 'string' && entry.dietaryNote.trim()) {
      withDietaryNotes += 1;
    }
    if (typeof entry.message === 'string' && entry.message.trim()) {
      withMessages += 1;
    }

    const eventKey = typeof entry.eventName === 'string' && entry.eventName.trim()
      ? entry.eventName.trim()
      : 'General';
    if (!byEvent[eventKey]) {
      byEvent[eventKey] = { respondents: 0, attendingCount: 0, confirmedHeadcount: 0 };
    }
    byEvent[eventKey].respondents += 1;
    if (status === 'attending') {
      byEvent[eventKey].attendingCount += 1;
      byEvent[eventKey].confirmedHeadcount += safeCount;
    }
  }

  return {
    totalSubmissions: rawList.length,
    uniqueRespondents: attendingCount + declinedCount + maybeCount,
    attendingCount,
    declinedCount,
    maybeCount,
    confirmedHeadcount,
    potentialHeadcount: confirmedHeadcount + maybeHeadcount,
    withDietaryNotes,
    withMessages,
    byEvent,
  };
}

function escapeCsvCell(value) {
  let str = value === undefined || value === null ? '' : String(value);
  if (FORMULA_PREFIX_PATTERN.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports RSVP entries as formula-injection-safe CSV for Excel and Google Sheets.
 */
export function exportRsvpsToCsv(entries = [], { deduplicate = true } = {}) {
  const rows = deduplicate ? deduplicateRsvps(entries) : (Array.isArray(entries) ? entries : []);
  const header = ['Guest Name', 'Status', 'Guest Count', 'Phone', 'Email', 'Event', 'Dietary Note', 'Message', 'Submitted At'];
  const lines = [header.join(',')];

  for (const entry of rows) {
    if (!entry || typeof entry !== 'object') continue;
    const cols = [
      entry.guestName ?? '',
      entry.status ?? '',
      entry.guestCount ?? '',
      entry.phone ?? '',
      entry.email ?? '',
      entry.eventName ?? '',
      entry.dietaryNote ?? '',
      entry.message ?? '',
      entry.submittedAt ?? '',
    ].map(escapeCsvCell);
    lines.push(cols.join(','));
  }

  return lines.join('\n');
}
