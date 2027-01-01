/**
 * Manual bKash / Nagad / Rocket Payment Reference Validator for PriyoBox.
 *
 * Normalizes Bengali digits to ASCII, validates Bangladesh mobile numbers
 * and gateway TrxID formats, masks phone numbers for safe UI rendering,
 * prevents duplicate TrxID submissions, and builds receipt summaries.
 */

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

const TRX_PATTERNS = {
  bkash: /^[A-Z0-9]{8,12}$/,
  nagad: /^[A-Z0-9]{8,16}$/,
  rocket: /^[0-9A-Z]{8,16}$/,
};

export function normalizeDigits(input) {
  return String(input ?? "").replace(/[০-৯]/g, (ch) => String(BENGALI_DIGITS.indexOf(ch)));
}

export function normalizeTrxId(raw) {
  return normalizeDigits(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function normalizeBdPhone(raw) {
  let digits = normalizeDigits(raw).replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) {
    digits = `0${digits.slice(3)}`;
  }
  return digits;
}

export function maskPhone(phone) {
  const clean = normalizeBdPhone(phone);
  if (clean.length !== 11) return "***";
  return `${clean.slice(0, 3)}****${clean.slice(7)}`;
}

export function validatePaymentSubmission({
  provider,
  trxId,
  senderPhone,
  amountBdt,
  existingTrxIds = [],
} = {}) {
  const errors = [];
  const normalizedProvider = String(provider ?? "").trim().toLowerCase();
  const normalizedTrx = normalizeTrxId(trxId);
  const normalizedPhone = normalizeBdPhone(senderPhone);
  const amount = Number(normalizeDigits(amountBdt));

  if (!Object.prototype.hasOwnProperty.call(TRX_PATTERNS, normalizedProvider)) {
    errors.push("Unsupported payment provider. Choose bKash, Nagad, or Rocket.");
  } else if (!TRX_PATTERNS[normalizedProvider].test(normalizedTrx)) {
    errors.push(`Invalid ${normalizedProvider.toUpperCase()} TrxID format.`);
  }

  const seenSet = new Set(Array.from(existingTrxIds, (id) => normalizeTrxId(id)));
  if (normalizedTrx && seenSet.has(normalizedTrx)) {
    errors.push("This TrxID has already been submitted.");
  }

  if (!/^01[3-9]\d{8}$/.test(normalizedPhone)) {
    errors.push("Invalid Bangladesh mobile number (expected 01XXXXXXXXX).");
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    errors.push("Payment amount must be a positive number.");
  }

  return {
    valid: errors.length === 0,
    provider: normalizedProvider,
    trxId: normalizedTrx,
    senderPhone: normalizedPhone,
    maskedPhone: maskPhone(normalizedPhone),
    amountBdt: Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0,
    errors,
  };
}

export function buildReceiptSummary(submission, { cardTitle = "PriyoBox Card", orderId = "" } = {}) {
  return {
    orderId: String(orderId || `PB-${Date.now()}`),
    cardTitle: String(cardTitle).trim() || "PriyoBox Card",
    provider: String(submission.provider || "").toUpperCase(),
    trxId: submission.trxId,
    maskedPhone: submission.maskedPhone || maskPhone(submission.senderPhone),
    amountBdt: submission.amountBdt,
    status: "pending_verification",
  };
}
