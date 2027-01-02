import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateOrderQuote,
  evaluateCoupon,
  normalizeCouponCode,
} from "../src/lib/promoPricing.js";

const NOW = "2027-01-02T12:00:00Z";

test("normalizeCouponCode trims and uppercases", () => {
  assert.equal(normalizeCouponCode("  eid2027 "), "EID2027");
  assert.equal(normalizeCouponCode(null), "");
});

test("percent coupon applies cap and whole-BDT floor", () => {
  const quote = calculateOrderQuote({
    basePriceBdt: 350,
    addOns: [{ id: "custom_music", priceBdt: 150 }],
    coupon: {
      code: "SAVE25",
      type: "percent",
      value: 25,
      maxDiscountBdt: 100,
      minSubtotalBdt: 300,
      expiresAt: "2027-02-01T00:00:00Z",
    },
    nowIso: NOW,
  });

  assert.equal(quote.subtotalBdt, 500);
  assert.equal(quote.discountBdt, 100);
  assert.equal(quote.payableBdt, 400);
  assert.equal(quote.appliedCoupon, "SAVE25");
  assert.equal(quote.rejectedReason, null);
});

test("rejects expired and usage-exhausted coupons cleanly", () => {
  const expired = evaluateCoupon(
    { code: "OLD10", type: "fixed", value: 50, expiresAt: "2026-12-31T23:59:59Z" },
    500,
    NOW
  );
  assert.equal(expired.valid, false);
  assert.equal(expired.reason, "coupon_expired");

  const exhausted = evaluateCoupon(
    { code: "VIP50", type: "fixed", value: 50, maxUses: 10, usedCount: 10 },
    500,
    NOW
  );
  assert.equal(exhausted.valid, false);
  assert.equal(exhausted.reason, "coupon_usage_exhausted");
});

test("fixed discount never produces negative payableBdt", () => {
  const quote = calculateOrderQuote({
    basePriceBdt: 120,
    coupon: { code: "FREE500", type: "fixed", value: 500 },
    nowIso: NOW,
  });
  assert.equal(quote.discountBdt, 120);
  assert.equal(quote.payableBdt, 0);
});
