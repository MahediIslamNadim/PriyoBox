import test from "node:test";
import assert from "node:assert/strict";

import {
  DRAFT_SCHEMA_VERSION,
  DRAFT_STORAGE_PREFIX,
  saveCardDraft,
  loadCardDraft,
  listCardDrafts,
  deleteCardDraft,
  migrateDraftPayload,
} from "../src/lib/cardDraftStore.js";

import {
  sanitizeGuestMessage,
  evaluateGuestbookSpam,
  hashGiftPasscode,
  verifyGiftPasscode,
  constantTimeEqual,
} from "../src/lib/guestbookModeration.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

test("migrateDraftPayload upgrades legacy v1 card draft fields cleanly", () => {
  const migrated = migrateDraftPayload({
    template: "eid-gold",
    title: "Eid Mubarak",
    recipient: "Nadia",
    sender: "Nadim",
    body: "Wishing you joy and peace!",
    location: "Dhaka",
  });
  assert.equal(migrated.version, DRAFT_SCHEMA_VERSION);
  assert.equal(migrated.data.templateId, "eid-gold");
  assert.equal(migrated.data.recipientName, "Nadia");
  assert.equal(migrated.data.senderName, "Nadim");
  assert.equal(migrated.data.venue, "Dhaka");
});

test("saveCardDraft enforces LRU eviction and supports load/list/delete", () => {
  const storage = createMemoryStorage();
  for (let i = 1; i <= 4; i += 1) {
    const res = saveCardDraft(
      `draft_${i}`,
      { title: `Card ${i}`, message: `Hello ${i}` },
      { storage, now: i * 1000, maxDrafts: 3 }
    );
    assert.equal(res.ok, true);
  }

  const drafts = listCardDrafts({ storage });
  assert.equal(drafts.length, 3);
  assert.equal(drafts[0].id, "draft_4");
  assert.equal(loadCardDraft("draft_1", { storage }), null);
  assert.equal(loadCardDraft("draft_4", { storage }).data.title, "Card 4");

  deleteCardDraft("draft_4", { storage });
  assert.equal(listCardDrafts({ storage }).length, 2);
  assert.equal(storage.getItem(`${DRAFT_STORAGE_PREFIX}draft_4`), null);
});

test("saveCardDraft rejects invalid IDs and handles corrupted storage entries safely", () => {
  const storage = createMemoryStorage();
  assert.equal(saveCardDraft("!!!", { title: "Bad" }, { storage }).ok, false);
  storage.setItem(`${DRAFT_STORAGE_PREFIX}broken`, "{not-valid-json");
  assert.equal(loadCardDraft("broken", { storage }), null);
  assert.deepEqual(listCardDrafts({ storage }), []);
});

test("sanitizeGuestMessage strips HTML tags and dangerous URI schemes", () => {
  const res = sanitizeGuestMessage({
    guestName: "<b>Rafiq</b>",
    message: "Happy Birthday! <script>alert(1)</script> javascript:evil()\n\n\n\nStay blessed!",
  });
  assert.equal(res.valid, true);
  assert.equal(res.guestName, "Rafiq");
  assert.ok(!res.message.includes("<script>"));
  assert.ok(!res.message.toLowerCase().includes("javascript:"));
  assert.ok(!res.message.includes("\n\n\n"));
});

test("evaluateGuestbookSpam blocks link floods, rapid bursts, and duplicate wishes", () => {
  const now = 100_000;
  const linkSpam = evaluateGuestbookSpam(
    "Visit https://a.com https://b.com https://c.com now!",
    [],
    { nowMs: now }
  );
  assert.equal(linkSpam.allowed, false);
  assert.ok(linkSpam.reasons.some((r) => r.startsWith("too_many_links")));

  const burst = evaluateGuestbookSpam(
    "Best wishes!",
    [{ message: "Earlier wish", timestamp: now - 5_000 }],
    { nowMs: now }
  );
  assert.equal(burst.allowed, false);
  assert.ok(burst.reasons.includes("rate_limited"));

  const dup = evaluateGuestbookSpam(
    "Best wishes!",
    [{ message: "best wishes!", timestamp: now - 30_000 }],
    { nowMs: now }
  );
  assert.equal(dup.allowed, false);
  assert.ok(dup.reasons.includes("duplicate_message"));

  const ok = evaluateGuestbookSpam(
    "Warmest congratulations!",
    [{ message: "Different wish", timestamp: now - 30_000 }],
    { nowMs: now }
  );
  assert.equal(ok.allowed, true);
});

test("hashGiftPasscode and verifyGiftPasscode validate salted SHA-256 passcodes", async () => {
  const salt = "card-uuid-991";
  const hash = await hashGiftPasscode("Eid2027", salt);
  assert.equal(hash.length, 64);
  assert.equal(await verifyGiftPasscode("  Eid2027  ", salt, hash), true);
  assert.equal(await verifyGiftPasscode("WrongCode", salt, hash), false);
  assert.equal(await verifyGiftPasscode("Eid2027", "other-salt", hash), false);
  assert.equal(constantTimeEqual(hash, hash), true);
  assert.equal(constantTimeEqual(hash, "0".repeat(64)), false);
  await assert.rejects(() => hashGiftPasscode("123", salt));
});
