/**
 * Deterministic BDT pricing and coupon evaluation utility for PriyoBox orders.
 * Prevents expired/overused coupon redemption, discount overflow, and rounding drift.
 */

const COUPON_RE = /^[A-Z0-9_-]{3,24}$/;

export function normalizeCouponCode(rawCode) {
  if (typeof rawCode !== "string") return "";
  return rawCode.trim().toUpperCase();
}

export function evaluateCoupon(coupon, subtotalBdt, nowIso = new Date().toISOString()) {
  if (!coupon || typeof coupon !== "object") {
    return { valid: false, reason: "coupon_not_found", discountBdt: 0 };
  }

  const code = normalizeCouponCode(coupon.code);
  if (!COUPON_RE.test(code)) {
    return { valid: false, reason: "invalid_code_format", discountBdt: 0 };
  }
  if (coupon.active === false) {
    return { valid: false, reason: "coupon_inactive", discountBdt: 0 };
  }

  if (coupon.expiresAt) {
    const expMs = Date.parse(coupon.expiresAt);
    const nowMs = Date.parse(nowIso);
    if (!Number.isNaN(expMs) && !Number.isNaN(nowMs) && nowMs > expMs) {
      return { valid: false, reason: "coupon_expired", discountBdt: 0 };
    }
  }

  if (
    typeof coupon.maxUses === "number" &&
    typeof coupon.usedCount === "number" &&
    coupon.usedCount >= coupon.maxUses
  ) {
    return { valid: false, reason: "coupon_usage_exhausted", discountBdt: 0 };
  }

  const minSubtotal = Number(coupon.minSubtotalBdt) || 0;
  if (subtotalBdt < minSubtotal) {
    return { valid: false, reason: "below_min_subtotal", discountBdt: 0 };
  }

  let rawDiscount = 0;
  if (coupon.type === "percent") {
    const pct = Math.max(0, Math.min(100, Number(coupon.value) || 0));
    rawDiscount = Math.floor((subtotalBdt * pct) / 100);
    if (typeof coupon.maxDiscountBdt === "number" && coupon.maxDiscountBdt >= 0) {
      rawDiscount = Math.min(rawDiscount, Math.floor(coupon.maxDiscountBdt));
    }
  } else if (coupon.type === "fixed") {
    rawDiscount = Math.max(0, Math.floor(Number(coupon.value) || 0));
  } else {
    return { valid: false, reason: "unsupported_coupon_type", discountBdt: 0 };
  }

  const discountBdt = Math.min(subtotalBdt, Math.max(0, rawDiscount));
  return { valid: true, reason: null, code, discountBdt };
}

export function calculateOrderQuote({
  basePriceBdt,
  addOns = [],
  coupon = null,
  nowIso = new Date().toISOString(),
}) {
  const base = Math.max(0, Math.round(Number(basePriceBdt) || 0));
  const normalizedAddOns = Array.isArray(addOns)
    ? addOns.map((item) => ({
        id: String(item.id || ""),
        priceBdt: Math.max(0, Math.round(Number(item.priceBdt) || 0)),
      }))
    : [];

  const addOnTotalBdt = normalizedAddOns.reduce((sum, item) => sum + item.priceBdt, 0);
  const subtotalBdt = base + addOnTotalBdt;

  if (!coupon) {
    return {
      basePriceBdt: base,
      addOnTotalBdt,
      subtotalBdt,
      discountBdt: 0,
      payableBdt: subtotalBdt,
      appliedCoupon: null,
      rejectedReason: null,
    };
  }

  const evalRes = evaluateCoupon(coupon, subtotalBdt, nowIso);
  return {
    basePriceBdt: base,
    addOnTotalBdt,
    subtotalBdt,
    discountBdt: evalRes.discountBdt,
    payableBdt: Math.max(0, subtotalBdt - evalRes.discountBdt),
    appliedCoupon: evalRes.valid ? evalRes.code : null,
    rejectedReason: evalRes.valid ? null : evalRes.reason,
  };
}
