/**
 * Versioned, quota-safe local draft persistence for PriyoBox gift/invitation cards.
 * Zero external dependencies; accepts any Web Storage-compatible adapter for testing.
 */

export const DRAFT_SCHEMA_VERSION = 2;
export const DRAFT_STORAGE_PREFIX = "priyobox:draft:";
export const MAX_STORED_DRAFTS = 20;
export const MAX_DRAFT_BYTES = 64 * 1024; // 64 KB safety cap

const ALLOWED_FIELDS = [
  "templateId",
  "title",
  "recipientName",
  "senderName",
  "message",
  "eventDate",
  "venue",
  "themeColor",
  "musicUrl",
];

function getDefaultStorage() {
  if (typeof globalThis !== "undefined" && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

function cleanString(value, maxLen = 2000) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

export function sanitizeDraftId(rawId) {
  if (typeof rawId !== "string") return "";
  return rawId.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

/**
 * Upgrades legacy v1 card drafts to schema v2 without losing fields.
 */
export function migrateDraftPayload(raw) {
  if (!raw || typeof raw !== "object") return null;

  const data = raw.version === DRAFT_SCHEMA_VERSION && raw.data && typeof raw.data === "object"
    ? raw.data
    : raw;

  const normalized = {
    templateId: cleanString(data.templateId ?? data.template ?? "", 80),
    title: cleanString(data.title ?? "", 160),
    recipientName: cleanString(data.recipientName ?? data.recipient ?? "", 100),
    senderName: cleanString(data.senderName ?? data.sender ?? "", 100),
    message: cleanString(data.message ?? data.body ?? "", 4000),
    eventDate: cleanString(data.eventDate ?? data.date ?? "", 40),
    venue: cleanString(data.venue ?? data.location ?? "", 200),
    themeColor: cleanString(data.themeColor ?? "", 32),
    musicUrl: cleanString(data.musicUrl ?? "", 500),
  };

  return {
    version: DRAFT_SCHEMA_VERSION,
    updatedAt: typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now(),
    data: normalized,
  };
}

function getAllDraftEntries(storage) {
  const entries = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!key || !key.startsWith(DRAFT_STORAGE_PREFIX)) continue;
    try {
      const parsed = JSON.parse(storage.getItem(key) || "null");
      const migrated = migrateDraftPayload(parsed);
      if (migrated) {
        entries.push({
          id: key.slice(DRAFT_STORAGE_PREFIX.length),
          key,
          ...migrated,
        });
      }
    } catch {
      // Ignore corrupted entries
    }
  }
  entries.sort((a, b) => b.updatedAt - a.updatedAt);
  return entries;
}

/**
 * Saves a card draft with byte-budget enforcement and LRU eviction above MAX_STORED_DRAFTS.
 */
export function saveCardDraft(
  draftId,
  payload,
  { storage = getDefaultStorage(), now = Date.now(), maxDrafts = MAX_STORED_DRAFTS } = {}
) {
  if (!storage) {
    return { ok: false, error: "Storage unavailable" };
  }
  const safeId = sanitizeDraftId(draftId);
  if (!safeId) {
    return { ok: false, error: "Invalid draftId" };
  }
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Draft payload must be an object" };
  }

  const picked = {};
  for (const field of ALLOWED_FIELDS) {
    if (field in payload) picked[field] = payload[field];
  }
  // Support legacy keys if passed directly
  if (!picked.recipientName && typeof payload.recipient === "string") {
    picked.recipientName = payload.recipient;
  }
  if (!picked.senderName && typeof payload.sender === "string") {
    picked.senderName = payload.sender;
  }

  const record = migrateDraftPayload({ ...picked, updatedAt: now });
  const serialized = JSON.stringify(record);
  const byteLength = new TextEncoder().encode(serialized).length;
  if (byteLength > MAX_DRAFT_BYTES) {
    return { ok: false, error: `Draft exceeds ${MAX_DRAFT_BYTES} byte limit` };
  }

  // LRU eviction if adding a new key would exceed maxDrafts
  const existing = getAllDraftEntries(storage);
  const key = `${DRAFT_STORAGE_PREFIX}${safeId}`;
  const isUpdate = existing.some((e) => e.key === key);
  if (!isUpdate && existing.length >= maxDrafts) {
    const toEvict = existing.slice(maxDrafts - 1);
    for (const old of toEvict) {
      storage.removeItem(old.key);
    }
  }

  storage.setItem(key, serialized);
  return { ok: true, id: safeId, bytes: byteLength, record };
}

export function loadCardDraft(draftId, { storage = getDefaultStorage() } = {}) {
  if (!storage) return null;
  const safeId = sanitizeDraftId(draftId);
  if (!safeId) return null;
  const raw = storage.getItem(`${DRAFT_STORAGE_PREFIX}${safeId}`);
  if (!raw) return null;
  try {
    return migrateDraftPayload(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function listCardDrafts({ storage = getDefaultStorage() } = {}) {
  if (!storage) return [];
  return getAllDraftEntries(storage);
}

export function deleteCardDraft(draftId, { storage = getDefaultStorage() } = {}) {
  if (!storage) return false;
  const safeId = sanitizeDraftId(draftId);
  if (!safeId) return false;
  storage.removeItem(`${DRAFT_STORAGE_PREFIX}${safeId}`);
  return true;
}
