// Centralized Brand & 4-Tier Pricing Configuration

const ENV = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const parsedPagesOffset = Number(ENV.VITE_BASE_PAGES_OFFSET || 0);

export const BRAND = {
  name: ENV.VITE_BRAND_NAME || 'PriyoBox',
  tagline: ENV.VITE_BRAND_TAGLINE || 'Digital Stationery',
  domain: ENV.VITE_BRAND_DOMAIN || 'priyobox.com',
  supportEmail: ENV.VITE_SUPPORT_EMAIL || 'support@priyobox.com',
  supportWhatsApp: ENV.VITE_SUPPORT_WHATSAPP || '',
  currency: '৳',
  basePagesOffset: Number.isFinite(parsedPagesOffset) && parsedPagesOffset >= 0 ? parsedPagesOffset : 0,
  payments: {
    bkash: ENV.VITE_BKASH_NUMBER || '01786130439',
    nagad: ENV.VITE_NAGAD_NUMBER || '01786130439',
  },
};

export const FREE_TRIAL_LIMIT = 3;
export const FREE_VALIDITY_HOURS = 12;

export const PLANS = {
  free: {
    id: 'free',
    name: 'Free Trial',
    priceBdt: 0,
    priceLabel: '৳0',
    periodLabel: '3 lifetime credits',
    durationHours: 12,
    badge: '',
    description: 'Try up to 3 cards with 12-hour share links.',
    features: [
      '3 lifetime free card credits',
      '8 Free Standard templates (12-hour share links)',
      'Up to 3 photos per card',
      'PIN lock, melodies & occasion centerpieces',
      'Preview & customize any Signature template free',
    ],
  },
  event_pass: {
    id: 'event_pass',
    name: 'Event Pass',
    priceBdt: 79,
    priceLabel: '৳79',
    periodLabel: 'one-time (1 Pro card)',
    durationDays: 365,
    badge: 'Popular',
    description: 'Unlock every Pro tool for one keepsake card or event invite.',
    features: [
      '1 Pro Event Credit (active 365 days)',
      'Unlocks all 14 Signature Editions (Wedding, Aqiqah, Mixtape, Eid)',
      'Gold foil, Jamdani/Mughal envelope liners & Live RSVP CSV',
      'Up to 10 photos, custom MP3, voice note & video',
      'Scheduled lock, Open When envelopes & 4-Up QR sheet',
    ],
  },
  pro_monthly: {
    id: 'pro_monthly',
    name: 'Pro Monthly',
    priceBdt: 199,
    priceLabel: '৳199',
    periodLabel: '/ 30 days',
    durationDays: 30,
    badge: '',
    description: 'Unlimited Pro cards and studio controls for 30 days.',
    features: [
      'Unlimited cards & all 14 Signature Editions for 30 days',
      'Up to 10 photos, MP3 BGM, voice & video',
      'Live Wedding RSVP guestbook CSV & .ics calendar',
      'Scheduled unlock, custom slug & 30d–365d validity',
      'Gift shop header & 4-Up A4 QR print sheets',
    ],
  },
  pro_yearly: {
    id: 'pro_yearly',
    name: 'Pro Yearly',
    priceBdt: 499,
    priceLabel: '৳499',
    periodLabel: '/ year',
    durationDays: 365,
    badge: 'Best Value',
    description: 'Full year unlimited access for frequent senders and gift shops.',
    features: [
      'Everything in Pro Monthly for 365 days',
      'Save ৳1,889/year compared to monthly',
      '1-year keepsake links on every card',
      'Shop brand header on printed QR tags',
      'Direct email & WhatsApp support',
    ],
  },
};

export function getPlanMeta(planId) {
  if (planId === 'single_box_pass') return PLANS.event_pass;
  return PLANS[planId] || null;
}

export function getShareUrl(slug) {
  const cleaned = String(slug || '').trim().replace(/^\/+|\/+$/g, '');
  if (!cleaned) return '';
  const origin = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : `https://${BRAND.domain}`;
  return `${origin}/b/${encodeURIComponent(cleaned)}`;
}
