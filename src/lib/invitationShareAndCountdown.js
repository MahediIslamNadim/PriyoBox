/**
 * Invitation canonical link builder, localized WhatsApp/Telegram/Facebook/Email
 * share payload generator, BST (UTC+6) event countdown calculator, and
 * Open Graph preview metadata builder for PriyoBox.
 * Zero external dependencies.
 */

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const SAFE_SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]{1,79}$/i;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function toBengaliDigits(value) {
  return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)]);
}

function cleanText(value, maxLength = 160) {
  if (typeof value !== 'string') return '';
  const collapsed = value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  return collapsed.length > maxLength ? `${collapsed.slice(0, maxLength - 1).trimEnd()}…` : collapsed;
}

function parseSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Builds a validated canonical invitation URL with optional guest name and UTM tags.
 * Returns null if baseUrl or slug is invalid/unsafe.
 */
export function buildCanonicalCardUrl(baseUrl, slug, options = {}) {
  const parsedBase = parseSafeHttpUrl(baseUrl);
  if (!parsedBase) return null;

  const rawSlug = typeof slug === 'string' ? slug.trim() : '';
  if (!SAFE_SLUG_PATTERN.test(rawSlug)) {
    return null;
  }

  const normalizedPath = parsedBase.pathname.endsWith('/')
    ? parsedBase.pathname.slice(0, -1)
    : parsedBase.pathname;
  const url = new URL(parsedBase.origin);
  url.pathname = `${normalizedPath}/c/${encodeURIComponent(rawSlug)}`;

  const guestName = cleanText(options.guestName, 60);
  if (guestName) {
    url.searchParams.set('guest', guestName);
  }

  const utmSource = cleanText(options.utmSource, 40);
  const utmMedium = cleanText(options.utmMedium, 40);
  const utmCampaign = cleanText(options.utmCampaign, 60);
  if (utmSource) url.searchParams.set('utm_source', utmSource);
  if (utmMedium) url.searchParams.set('utm_medium', utmMedium);
  if (utmCampaign) url.searchParams.set('utm_campaign', utmCampaign);

  return url.toString();
}

/**
 * Generates localized (bn/en) invitation share text and deep-share URLs
 * for WhatsApp, Telegram, Facebook, and Email.
 */
export function buildShareLinks({
  cardUrl,
  title,
  hostName = '',
  eventDateText = '',
  venueName = '',
  guestName = '',
  lang = 'bn',
} = {}) {
  const safeUrl = parseSafeHttpUrl(cardUrl);
  if (!safeUrl) {
    throw new Error('A valid http(s) cardUrl is required to build share links');
  }

  const normalizedLang = lang === 'en' ? 'en' : 'bn';
  const safeTitle = cleanText(title, 100) || (normalizedLang === 'bn' ? 'বিশেষ আমন্ত্রণপত্র' : 'Special Invitation');
  const safeHost = cleanText(hostName, 80);
  const safeDate = cleanText(eventDateText, 80);
  const safeVenue = cleanText(venueName, 100);
  const safeGuest = cleanText(guestName, 60);
  const canonicalUrl = safeUrl.toString();

  const lines = [];
  if (normalizedLang === 'bn') {
    lines.push(safeGuest ? `প্রিয় ${safeGuest},` : 'সুধী,');
    lines.push(
      safeHost
        ? `${safeHost}-এর পক্ষ থেকে "${safeTitle}"-এ আপনাকে সাদর আমন্ত্রণ।`
        : `"${safeTitle}"-এ আপনাকে সাদর আমন্ত্রণ।`
    );
    if (safeDate) lines.push(`তারিখ: ${safeDate}`);
    if (safeVenue) lines.push(`স্থান: ${safeVenue}`);
    lines.push(`ডিজিটাল কার্ড দেখুন: ${canonicalUrl}`);
  } else {
    lines.push(safeGuest ? `Dear ${safeGuest},` : 'Hello,');
    lines.push(
      safeHost
        ? `${safeHost} warmly invites you to "${safeTitle}".`
        : `You are warmly invited to "${safeTitle}".`
    );
    if (safeDate) lines.push(`Date: ${safeDate}`);
    if (safeVenue) lines.push(`Venue: ${safeVenue}`);
    lines.push(`View invitation: ${canonicalUrl}`);
  }

  const shareText = lines.join('\n');
  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(canonicalUrl);
  const encodedSubject = encodeURIComponent(safeTitle);

  return {
    lang: normalizedLang,
    cardUrl: canonicalUrl,
    shareText,
    links: {
      whatsapp: `https://wa.me/?text=${encodedText}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      mailto: `mailto:?subject=${encodedSubject}&body=${encodedText}`,
    },
  };
}

function parseEventTimestampMs(eventDateInput, timezoneOffsetMinutes) {
  if (eventDateInput instanceof Date) {
    const ms = eventDateInput.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof eventDateInput === 'number') {
    return Number.isFinite(eventDateInput) ? eventDateInput : null;
  }
  if (typeof eventDateInput !== 'string') return null;

  const trimmed = eventDateInput.trim();
  if (!trimmed) return null;

  const dateOnlyMatch = trimmed.match(DATE_ONLY_PATTERN);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const utcMidnight = Date.UTC(year, month - 1, day, 0, 0, 0);
    const verify = new Date(utcMidnight);
    if (
      verify.getUTCFullYear() !== year ||
      verify.getUTCMonth() !== month - 1 ||
      verify.getUTCDate() !== day
    ) {
      return null;
    }
    return utcMidnight - timezoneOffsetMinutes * 60 * 1000;
  }

  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Computes an event countdown relative to `now` (defaulting to Bangladesh Standard Time UTC+6
 * for YYYY-MM-DD date-only strings) with Bengali and English formatted badges.
 */
export function computeEventCountdown(eventDateInput, options = {}) {
  const timezoneOffsetMinutes = Number.isFinite(options.timezoneOffsetMinutes)
    ? options.timezoneOffsetMinutes
    : 360; // Asia/Dhaka (UTC+06:00)
  const liveWindowHours = Number.isFinite(options.liveWindowHours)
    ? Math.max(0, options.liveWindowHours)
    : 4;
  const nowMs = options.now !== undefined
    ? parseEventTimestampMs(options.now, timezoneOffsetMinutes)
    : Date.now();

  const targetMs = parseEventTimestampMs(eventDateInput, timezoneOffsetMinutes);
  if (targetMs === null || nowMs === null) {
    return {
      valid: false,
      status: 'invalid',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSecondsRemaining: 0,
      labelBn: 'তারিখ নির্ধারিত নয়',
      labelEn: 'Date not set',
    };
  }

  const diffMs = targetMs - nowMs;
  const liveWindowMs = liveWindowHours * 3600 * 1000;

  if (diffMs <= 0) {
    if (Math.abs(diffMs) < liveWindowMs) {
      return {
        valid: true,
        status: 'live',
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        totalSecondsRemaining: 0,
        labelBn: 'অনুষ্ঠান চলছে',
        labelEn: 'Happening now',
      };
    }
    return {
      valid: true,
      status: 'past',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSecondsRemaining: 0,
      labelBn: 'অনুষ্ঠান সম্পন্ন হয়েছে',
      labelEn: 'Event completed',
    };
  }

  const totalSecondsRemaining = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSecondsRemaining / 86400);
  const hours = Math.floor((totalSecondsRemaining % 86400) / 3600);
  const minutes = Math.floor((totalSecondsRemaining % 3600) / 60);
  const seconds = totalSecondsRemaining % 60;

  let labelBn;
  let labelEn;
  if (days > 0) {
    labelBn = `${toBengaliDigits(days)} দিন ${toBengaliDigits(hours)} ঘণ্টা বাকি`;
    labelEn = `${days}d ${hours}h left`;
  } else if (hours > 0) {
    labelBn = `${toBengaliDigits(hours)} ঘণ্টা ${toBengaliDigits(minutes)} মিনিট বাকি`;
    labelEn = `${hours}h ${minutes}m left`;
  } else {
    labelBn = `${toBengaliDigits(minutes)} মিনিট ${toBengaliDigits(seconds)} সেকেন্ড বাকি`;
    labelEn = `${minutes}m ${seconds}s left`;
  }

  return {
    valid: true,
    status: 'upcoming',
    days,
    hours,
    minutes,
    seconds,
    totalSecondsRemaining,
    labelBn,
    labelEn,
  };
}

/**
 * Builds sanitized, length-bounded Open Graph and Twitter Card preview metadata
 * for digital invitation links shared on WhatsApp, Facebook, and Messenger.
 */
export function buildOpenGraphMeta({
  title,
  hostName = '',
  eventDateText = '',
  venueName = '',
  cardUrl = '',
  imageUrl = '',
  lang = 'bn',
} = {}) {
  const normalizedLang = lang === 'en' ? 'en' : 'bn';
  const safeTitle = cleanText(title, 70) || (normalizedLang === 'bn' ? 'প্রিয়বক্স আমন্ত্রণপত্র' : 'PriyoBox Invitation');
  const safeHost = cleanText(hostName, 50);
  const safeDate = cleanText(eventDateText, 50);
  const safeVenue = cleanText(venueName, 60);

  const parts = [];
  if (safeHost) {
    parts.push(normalizedLang === 'bn' ? `আমন্ত্রণে: ${safeHost}` : `Hosted by ${safeHost}`);
  }
  if (safeDate) parts.push(safeDate);
  if (safeVenue) parts.push(safeVenue);

  const fallbackDesc = normalizedLang === 'bn'
    ? 'প্রিয়বক্সে তৈরি ডিজিটাল আমন্ত্রণপত্র ও ইভেন্ট কার্ড দেখুন।'
    : 'Open this personalized digital invitation created with PriyoBox.';
  const description = cleanText(parts.join(' • ') || fallbackDesc, 160);

  const safeCardUrl = parseSafeHttpUrl(cardUrl)?.toString() || '';
  const safeImageUrl = parseSafeHttpUrl(imageUrl)?.toString() || '';

  return {
    'og:type': 'website',
    'og:title': safeTitle,
    'og:description': description,
    'og:url': safeCardUrl,
    'og:image': safeImageUrl,
    'twitter:card': safeImageUrl ? 'summary_large_image' : 'summary',
    'twitter:title': safeTitle,
    'twitter:description': description,
  };
}
