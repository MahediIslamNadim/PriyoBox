/**
 * Guestbook message sanitization, anti-spam flood protection, and salted SHA-256
 * passcode helpers for private PriyoBox cards.
 */

const URL_RE = /\b(?:https?:\/\/|www\.)\S+/gi;
const DANGEROUS_SCHEME_RE = /\b(?:javascript|data|vbscript)\s*:/gi;
const HTML_TAG_RE = /<\/?[^>]+(>|$)/g;

/**
 * Strips HTML tags, dangerous URI schemes, control characters, and trims length
 * for public guestbook/wish entries.
 */
export function sanitizeGuestMessage(
  { guestName = "", message = "" } = {},
  { maxNameLength = 80, maxMessageLength = 500 } = {}
) {
  const cleanField = (str, maxLen) =>
    String(str ?? "")
      .replace(HTML_TAG_RE, "")
      .replace(DANGEROUS_SCHEME_RE, "")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim()
      .slice(0, maxLen);

  const safeName = cleanField(guestName, maxNameLength) || "Anonymous Guest";
  const safeMessage = cleanField(message, maxMessageLength);

  return {
    guestName: safeName,
    message: safeMessage,
    valid: safeMessage.length >= 1,
  };
}

/**
 * Evaluates a guestbook submission for link-spam, duplicate flooding, or rapid bursts.
 */
export function evaluateGuestbookSpam(
  message,
  recentSubmissions = [],
  {
    nowMs = Date.now(),
    minIntervalMs = 15_000,
    maxLinks = 2,
    duplicateWindowMs = 5 * 60_000,
  } = {}
) {
  const reasons = [];
  const text = String(message || "").trim();

  if (!text) {
    return { allowed: false, reasons: ["empty_message"] };
  }

  const links = text.match(URL_RE) || [];
  if (links.length > maxLinks) {
    reasons.push(`too_many_links:${links.length}`);
  }

  const normalizedText = text.toLowerCase();
  for (const prev of recentSubmissions) {
    if (!prev || typeof prev.timestamp !== "number") continue;
    const elapsed = nowMs - prev.timestamp;
    if (elapsed >= 0 && elapsed < minIntervalMs) {
      reasons.push("rate_limited");
      break;
    }
  }

  for (const prev of recentSubmissions) {
    if (!prev || typeof prev.timestamp !== "number") continue;
    const elapsed = nowMs - prev.timestamp;
    if (
      elapsed >= 0 &&
      elapsed <= duplicateWindowMs &&
      String(prev.message || "").trim().toLowerCase() === normalizedText
    ) {
      reasons.push("duplicate_message");
      break;
    }
  }

  return {
    allowed: reasons.length === 0,
    reasons,
  };
}

export function normalizeGiftPasscode(code) {
  return String(code ?? "").trim().replace(/\s+/g, " ");
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Constant-time string comparison to avoid timing side-channels on passcode hashes.
 */
export function constantTimeEqual(a, b) {
  const strA = String(a ?? "");
  const strB = String(b ?? "");
  if (strA.length !== strB.length) return false;
  let diff = 0;
  for (let i = 0; i < strA.length; i += 1) {
    diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i);
  }
  return diff === 0;
}

async function resolveSubtleCrypto(customSubtle) {
  if (customSubtle) return customSubtle;
  if (globalThis.crypto?.subtle) return globalThis.crypto.subtle;
  // Node.js 18 fallback without triggering static browser bundler resolution
  if (typeof process !== "undefined" && process.versions?.node) {
    const nodeCryptoSpec = "node:" + "crypto";
    const mod = await import(nodeCryptoSpec);
    if (mod.webcrypto?.subtle) return mod.webcrypto.subtle;
  }
  throw new Error("Web Crypto subtle API is unavailable");
}

/**
 * Computes a salted SHA-256 hex digest using Web Crypto (`crypto.subtle`) in both
 * modern browsers and Node.js 18+.
 */
export async function hashGiftPasscode(passcode, salt, { subtle: customSubtle } = {}) {
  const normalized = normalizeGiftPasscode(passcode);
  const safeSalt = String(salt ?? "").trim();
  if (normalized.length < 4) {
    throw new Error("Passcode must be at least 4 characters");
  }
  if (!safeSalt) {
    throw new Error("Salt is required for passcode hashing");
  }
  const subtle = await resolveSubtleCrypto(customSubtle);
  const data = new TextEncoder().encode(`${safeSalt}:${normalized}`);
  const digest = await subtle.digest("SHA-256", data);
  return toHex(digest);
}

export async function verifyGiftPasscode(passcode, salt, expectedHash, options = {}) {
  if (!expectedHash || typeof expectedHash !== "string") return false;
  try {
    const computed = await hashGiftPasscode(passcode, salt, options);
    return constantTimeEqual(computed, expectedHash);
  } catch {
    return false;
  }
}
