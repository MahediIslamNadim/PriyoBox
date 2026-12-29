export const ALLOWED_MIME_PREFIXES = {
  photos: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  voices: ['audio/'],
  bgm: ['audio/'],
  videos: ['video/mp4', 'video/webm'],
};

const FOLDER_LIMIT_KEYS = {
  photos: 'maxPhotoBytes',
  voices: 'maxVoiceBytes',
  bgm: 'maxBgmBytes',
  videos: 'maxVideoBytes',
};

/**
 * Sanitize an external URL so only http:// and https:// links are permitted.
 * Blocks javascript:, data:, vbscript:, and malformed URLs.
 */
export function sanitizeSafeHttpUrl(rawUrl, maxLen = 300) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > maxLen) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    if (!parsed.hostname) return '';
    return parsed.href.slice(0, maxLen);
  } catch {
    return '';
  }
}

export function sanitizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function isAllowedMediaMime(file, folder) {
  const mime = (file?.type || '').toLowerCase();
  if (!mime) return true; // Some mobile browsers omit MIME on recorded blobs
  const allowed = ALLOWED_MIME_PREFIXES[folder];
  if (!allowed) return true;
  return allowed.some((rule) => (rule.endsWith('/') ? mime.startsWith(rule) : mime === rule));
}

export function getMaxBytesForFolder(folder, limits = {}) {
  const key = FOLDER_LIMIT_KEYS[folder];
  return key && typeof limits[key] === 'number' ? limits[key] : null;
}

export function validateMediaFile(file, folder, limits = {}) {
  if (!file) return;
  if (!isAllowedMediaMime(file, folder)) {
    throw new Error(`Unsupported file type (${file.type || 'unknown'}) for ${folder}.`);
  }
  const maxBytes = getMaxBytesForFolder(folder, limits);
  if (maxBytes && typeof file.size === 'number' && file.size > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    throw new Error(`File exceeds maximum allowed size (${maxMb} MB) for ${folder}.`);
  }
}

export function isProfilePro(profile, now = new Date()) {
  if (!profile?.is_premium) return false;
  if (!profile.premium_expires_at) return true;
  const expiresMs = new Date(profile.premium_expires_at).getTime();
  if (Number.isNaN(expiresMs)) return false;
  return expiresMs > now.getTime();
}

export function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}
