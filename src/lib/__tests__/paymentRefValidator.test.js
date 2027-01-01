import assert from "node:assert/strict";
import test from "node:test";
import {
  buildReceiptSummary,
  maskPhone,
  normalizeBdPhone,
  normalizeDigits,
  validatePaymentSubmission,
} from "../paymentRefValidator.js";

test("normalizes Bengali digits and Bangladesh phone numbers", () => {
  assert.equal(normalizeDigits("০১৭১২৩৪৫৬৭৮"), "01712345678");
  assert.equal(normalizeBdPhone("+880 1712-345678"), "01712345678");
  assert.equal(maskPhone("01712345678"), "017****5678");
});

test("accepts valid bKash/Nagad submissions and rejects duplicates or bad inputs", () => {
  const ok = validatePaymentSubmission({
    provider: "bKash",
    trxId: "ab12cd34ef",
    senderPhone: "০১৭১২৩৪৫৬৭৮",
    amountBdt: "১৫০",
    existingTrxIds: ["ZZ99XX88YY"],
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.trxId, "AB12CD34EF");
  assert.equal(ok.maskedPhone, "017****5678");
  assert.equal(ok.amountBdt, 150);

  const dup = validatePaymentSubmission({
    provider: "nagad",
    trxId: "ab12-cd34-ef",
    senderPhone: "01812345678",
    amountBdt: 150,
    existingTrxIds: ["AB12CD34EF"],
  });
  assert.equal(dup.valid, false);
  assert.ok(dup.errors.some((e) => e.includes("already been submitted")));

  const bad = validatePaymentSubmission({
    provider: "unknown",
    trxId: "123",
    senderPhone: "01112345678",
    amountBdt: -5,
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 3);
});

test("builds safe receipt summary with masked phone", () => {
  const receipt = buildReceiptSummary(
    { provider: "bkash", trxId: "AB12CD34EF", senderPhone: "01712345678", amountBdt: 200 },
    { cardTitle: "Aqiqah Invitation", orderId: "PB-1001" }
  );
  assert.equal(receipt.orderId, "PB-1001");
  assert.equal(receipt.provider, "BKASH");
  assert.equal(receipt.maskedPhone, "017****5678");
  assert.equal(receipt.status, "pending_verification");
});
