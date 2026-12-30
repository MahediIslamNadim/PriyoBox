/**
 * Security & export helpers for PriyoBox:
 * - CSV formula-injection neutralization (OWASP / RFC 4180)
 * - Strict Spotify & YouTube embed URL parsing (prevents host spoofing & injection)
 * - RFC 5545 .ics calendar text escaping & VEVENT builder (prevents CRLF injection)
 * - Safe external http/https href sanitization
 */

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;
const SPOTIFY_TRACK_ID = /^[A-Za-z0-9]{22}$/;
const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Neutralize spreadsheet formula injection and apply RFC 4180 CSV quoting.
 * @param {unknown} val
 * @returns {string}
 */
export function escapeCsvCell(val) {
  let str = String(val ?? '');
  if (CSV_FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Build an RFC 4180 CSV string with formula-injection protection.
 * @param {string[]} headers
 * @param {Array<Array<unknown>>} rows
 * @param {{ bom?: boolean, lineEnding?: string }} [options]
 * @returns {string}
 */
export function buildSafeCsv(headers, rows, options = {}) {
  const { bom = false, lineEnding = '\r\n' } = options;
  const safeHeaders = Array.isArray(headers) ? headers.map(escapeCsvCell).join(',') : '';
  const safeRows = (Array.isArray(rows) ? rows : []).map((row) =>
    (Array.isArray(row) ? row : []).map(escapeCsvCell).join(',')
  );
  const content = [safeHeaders, ...safeRows].join(lineEnding);
  return bom ? `\uFEFF${content}` : content;
}

/**
 * Strictly parse a Spotify track or YouTube video URL into a safe iframe embed URL.
 * Rejects spoofed hostnames, non-http(s) protocols, and malformed IDs.
 * @param {unknown} rawUrl
 * @returns {string}
 */
export function parseSafeMusicEmbedUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return '';

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return '';
  }

  const host = parsed.hostname.toLowerCase();

  // Spotify track: https://open.spotify.com/track/<22-char-id> or /intl-xx/track/<id>
  if (host === 'open.spotify.com') {
    const segments = parsed.pathname.split('/').filter(Boolean);
    const trackIdx = segments.indexOf('track');
    const id = trackIdx >= 0 ? segments[trackIdx + 1] : '';
    if (id && SPOTIFY_TRACK_ID.test(id)) {
      return `https://open.spotify.com/embed/track/${id}?utm_source=generator`;
    }
    return '';
  }

  // YouTube watch / shorts / embed
  if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com') {
    let id = '';
    if (parsed.pathname === '/watch') {
      id = parsed.searchParams.get('v') || '';
    } else if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/embed/')) {
      id = parsed.pathname.split('/').filter(Boolean)[1] || '';
    }
    if (id && YOUTUBE_VIDEO_ID.test(id)) {
      return `https://www.youtube.com/embed/${id}`;
    }
    return '';
  }

  // Short YouTube URL: https://youtu.be/<11-char-id>
  if (host === 'youtu.be') {
    const id = parsed.pathname.split('/').filter(Boolean)[0] || '';
    if (id && YOUTUBE_VIDEO_ID.test(id)) {
      return `https://www.youtube.com/embed/${id}`;
    }
    return '';
  }

  return '';
}

/**
 * Escape text for RFC 5545 iCalendar fields (SUMMARY, LOCATION, DESCRIPTION).
 * Neutralizes CR/LF line-injection attempts and escapes reserved characters.
 * @param {unknown} text
 * @returns {string}
 */
export function escapeIcsText(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .trim();
}

/**
 * Build an RFC 5545-compliant single-event VCALENDAR payload.
 * @param {{
 *   uid: string,
 *   dtStamp: string,
 *   startDay: string,
 *   prodId?: string,
 *   summary: string,
 *   location?: string,
 *   description?: string
 * }} params
 * @returns {string}
 */
export function buildSafeIcsEvent(params) {
  const safeUid = String(params?.uid || `priyobox-${Date.now()}@priyobox.app`)
    .replace(/[\r\n\s]+/g, '')
    .slice(0, 128);
  const safeStamp = /^\d{8}T\d{6}Z$/.test(String(params?.dtStamp || ''))
    ? String(params.dtStamp)
    : new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const cleanDay = String(params?.startDay || '').replace(/-/g, '');
  const safeStartDay = /^\d{8}$/.test(cleanDay)
    ? cleanDay
    : new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  const safeProdId = escapeIcsText(params?.prodId || '-//PriyoBox//Digital Stationery//EN');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${safeProdId}`,
    'BEGIN:VEVENT',
    `UID:${safeUid}`,
    `DTSTAMP:${safeStamp}`,
    `DTSTART;VALUE=DATE:${safeStartDay}`,
    `SUMMARY:${escapeIcsText(params?.summary || 'PriyoBox Event')}`,
    `LOCATION:${escapeIcsText(params?.location || 'Venue details in invitation')}`,
    `DESCRIPTION:${escapeIcsText(params?.description || 'Save the date via PriyoBox')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Sanitize an external link href so only http(s) URLs are allowed.
 * @param {unknown} rawUrl
 * @returns {string}
 */
export function sanitizeExternalHref(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}
