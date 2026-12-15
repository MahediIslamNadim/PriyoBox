import { createClient } from '@supabase/supabase-js';
import { BRAND, FREE_TRIAL_LIMIT, FREE_VALIDITY_HOURS } from '../config/brand';
import { isSignatureTemplate } from '../data/templates';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('YOUR_PROJECT_ID')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const MEDIA_LIMITS = {
  maxPhotoBytes: 10 * 1024 * 1024, // 10 MB
  maxVoiceBytes: 10 * 1024 * 1024, // 10 MB
  maxBgmBytes: 15 * 1024 * 1024, // 15 MB
  maxVideoBytes: 70 * 1024 * 1024, // 70 MB
  maxFreePhotos: 3,
  maxProPhotos: 10,
  freeTrialCredits: FREE_TRIAL_LIMIT, // 3 lifetime free credits
  freeValidityHours: FREE_VALIDITY_HOURS, // 12-hour free link validity
};

const ALLOWED_MIME_PREFIXES = {
  photos: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  voices: ['audio/'],
  bgm: ['audio/'],
  videos: ['video/mp4', 'video/webm'],
};

function isAllowedMime(file, folder) {
  const mime = (file?.type || '').toLowerCase();
  if (!mime) return true; // Some mobile browsers omit MIME on recorded blobs
  const allowed = ALLOWED_MIME_PREFIXES[folder];
  if (!allowed) return true;
  return allowed.some((rule) => (rule.endsWith('/') ? mime.startsWith(rule) : mime === rule));
}

export function generateSlug(prefix = 'k') {
  const num = Math.floor(100000000 + Math.random() * 900000000);
  return `${prefix}-${num}`;
}

const GUEST_TRIAL_KEY = 'priyobox_guest_trial_used_v4';

export function checkGuestTrialCredits() {
  try {
    const used = Math.max(0, Number(localStorage.getItem(GUEST_TRIAL_KEY) || 0));
    const remaining = Math.max(0, MEDIA_LIMITS.freeTrialCredits - used);
    return {
      allowed: remaining > 0,
      used,
      remaining,
      limit: MEDIA_LIMITS.freeTrialCredits,
    };
  } catch {
    return { allowed: true, used: 0, remaining: MEDIA_LIMITS.freeTrialCredits, limit: MEDIA_LIMITS.freeTrialCredits };
  }
}

export function recordGuestTrialUsage() {
  try {
    const used = Math.max(0, Number(localStorage.getItem(GUEST_TRIAL_KEY) || 0));
    localStorage.setItem(GUEST_TRIAL_KEY, String(used + 1));
  } catch {
    // ignore storage errors
  }
}

// Keep alias for backward compatibility
export const checkRateLimit = checkGuestTrialCredits;
export const recordCreationForRateLimit = recordGuestTrialUsage;

export async function uploadMediaFile(fileOrBlob, folder = 'photos') {
  if (!fileOrBlob) return { url: '', path: '' };
  if (!isAllowedMime(fileOrBlob, folder)) {
    throw new Error(`Unsupported file type (${fileOrBlob.type || 'unknown'}) for ${folder}.`);
  }

  if (!isSupabaseConfigured) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve({ url: e.target.result, path: '' });
      reader.readAsDataURL(fileOrBlob);
    });
  }
  const rawExt = (fileOrBlob.name && fileOrBlob.name.split('.').pop()) || 'jpg';
  const ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('card-media')
    .upload(filePath, fileOrBlob, { upsert: false, contentType: fileOrBlob.type || undefined });
  if (error) throw error;
  const { data } = supabase.storage.from('card-media').getPublicUrl(filePath);
  return { url: data.publicUrl, path: filePath };
}

export function sanitizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function isProfilePro(profile) {
  if (!profile?.is_premium) return false;
  if (!profile.premium_expires_at) return true;
  return new Date(profile.premium_expires_at) > new Date();
}

export function getUserBoxCredits(profile) {
  return Math.max(0, Number(profile?.box_credits || 0));
}

export function getUserFreeTrialCredits(profile) {
  if (!profile) return null;
  if (profile.free_trial_credits === undefined || profile.free_trial_credits === null) {
    return MEDIA_LIMITS.freeTrialCredits;
  }
  return Math.max(0, Number(profile.free_trial_credits));
}

const ALLOWED_FRAME_STYLES = ['editorial_linen', 'royal_mughal', 'boishakh_folk', 'celestial_gold'];
const ALLOWED_ATMOSPHERES = ['gold_dust', 'crescent_motes', 'marigold_petals', 'rose_petals', 'rain_mist'];
const ALLOWED_PAPER_STYLES = ['ivory_cotton', 'warm_parchment', 'blush_silk', 'midnight_velvet'];
const ALLOWED_ENVELOPE_LINERS = ['minimal_stripe', 'jamdani_weave', 'mughal_botanical', 'alpona_lotus', 'starry_foil'];
const ALLOWED_CREST_STYLES = ['wax_stamp', 'royal_laurel', 'mughal_medallion', 'floral_ring', 'minimal_editorial'];
const ALLOWED_FONT_PAIRINGS = ['heritage_serif', 'calligraphy', 'modern_editorial', 'bangla_kabbo'];

function sanitizeCardDataForTier(cardData, isPro) {
  const base = { ...(cardData || {}) };
  const rawPhotos = Array.isArray(base.photos) ? base.photos : [];

  // Normalize universal occasion/template fields (available on both Free and Pro)
  base.centerpiece = typeof base.centerpiece === 'string' ? base.centerpiece.slice(0, 40) : 'cake';
  base.melody = typeof base.melody === 'string' ? base.melody.slice(0, 32) : 'birthday';
  base.photoLayout = ['polaroid', 'filmstrip', 'gallery'].includes(base.photoLayout) ? base.photoLayout : 'polaroid';
  base.frameStyle = ALLOWED_FRAME_STYLES.includes(base.frameStyle) ? base.frameStyle : 'editorial_linen';
  base.atmosphere = ALLOWED_ATMOSPHERES.includes(base.atmosphere) ? base.atmosphere : 'gold_dust';
  base.paperStyle = ALLOWED_PAPER_STYLES.includes(base.paperStyle) ? base.paperStyle : 'ivory_cotton';
  base.envelopeLiner = ALLOWED_ENVELOPE_LINERS.includes(base.envelopeLiner) ? base.envelopeLiner : 'minimal_stripe';
  base.crestStyle = ALLOWED_CREST_STYLES.includes(base.crestStyle) ? base.crestStyle : 'wax_stamp';
  base.fontPairing = ALLOWED_FONT_PAIRINGS.includes(base.fontPairing) ? base.fontPairing : 'heritage_serif';
  base.foilTitle = Boolean(base.foilTitle);
  base.inkReveal = Boolean(base.inkReveal);
  base.waxSeal = typeof base.waxSeal === 'string' ? base.waxSeal.trim().slice(0, 8) : '';
  base.salamiAmount = typeof base.salamiAmount === 'string' ? base.salamiAmount.trim().slice(0, 32) : '';
  base.salamiNote = typeof base.salamiNote === 'string' ? base.salamiNote.trim().slice(0, 140) : '';
  base.degreeTitle = typeof base.degreeTitle === 'string' ? base.degreeTitle.trim().slice(0, 120) : '';
  base.venueUrl = typeof base.venueUrl === 'string' ? base.venueUrl.trim().slice(0, 300) : '';
  base.babyStats =
    base.babyStats && typeof base.babyStats === 'object'
      ? {
          name: String(base.babyStats.name || '').trim().slice(0, 60),
          birthDate: String(base.babyStats.birthDate || '').trim().slice(0, 40),
          birthTime: String(base.babyStats.birthTime || '').trim().slice(0, 32),
          weight: String(base.babyStats.weight || '').trim().slice(0, 32),
          city: String(base.babyStats.city || '').trim().slice(0, 60),
        }
      : { name: '', birthDate: '', birthTime: '', weight: '', city: '' };
  base.dressCodeColors = Array.isArray(base.dressCodeColors)
    ? base.dressCodeColors
        .filter((c) => c && /^#[0-9a-fA-F]{3,8}$/.test(String(c.hex || '').trim()))
        .slice(0, 4)
        .map((c) => ({
          name: String(c.name || '').trim().slice(0, 28),
          hex: String(c.hex).trim().slice(0, 9),
        }))
    : [];
  base.vouchers = Array.isArray(base.vouchers)
    ? base.vouchers
        .filter((v) => v && String(v.title || '').trim())
        .slice(0, 3)
        .map((v) => ({
          title: String(v.title || '').trim().slice(0, 80),
          subtitle: String(v.subtitle || '').trim().slice(0, 140),
          value: String(v.value || '').trim().slice(0, 20),
        }))
    : [];
  base.postcard =
    base.postcard && typeof base.postcard === 'object'
      ? {
          fromCity: String(base.postcard.fromCity || '').trim().slice(0, 48),
          toCity: String(base.postcard.toCity || '').trim().slice(0, 48),
          distance: String(base.postcard.distance || '').trim().slice(0, 40),
          dateLabel: String(base.postcard.dateLabel || '').trim().slice(0, 48),
        }
      : undefined;
  base.aqiqah =
    base.aqiqah && typeof base.aqiqah === 'object'
      ? {
          babyName: String(base.aqiqah.babyName || '').trim().slice(0, 60),
          arabicName: String(base.aqiqah.arabicName || '').trim().slice(0, 60),
          meaning: String(base.aqiqah.meaning || '').trim().slice(0, 120),
          parents: String(base.aqiqah.parents || '').trim().slice(0, 80),
          dateTime: String(base.aqiqah.dateTime || '').trim().slice(0, 80),
          venue: String(base.aqiqah.venue || '').trim().slice(0, 160),
        }
      : undefined;
  base.mixtape =
    base.mixtape && typeof base.mixtape === 'object'
      ? {
          tapeTitle: String(base.mixtape.tapeTitle || '').trim().slice(0, 60),
          sideLabel: String(base.mixtape.sideLabel || '').trim().slice(0, 32),
          tracks: Array.isArray(base.mixtape.tracks)
            ? base.mixtape.tracks
                .filter((t) => t && (String(t.title || '').trim() || String(t.note || '').trim()))
                .slice(0, 5)
                .map((t) => ({
                  title: String(t.title || '').trim().slice(0, 80),
                  artist: String(t.artist || '').trim().slice(0, 60),
                  note: String(t.note || '').trim().slice(0, 200),
                }))
            : [],
        }
      : undefined;
  base.sections = {
    showEmblem: base.sections?.showEmblem !== false,
    showCenterpiece: base.sections?.showCenterpiece !== false,
    showReasons: base.sections?.showReasons !== false,
    showPhotos: base.sections?.showPhotos !== false,
  };
  base.timeline = Array.isArray(base.timeline)
    ? base.timeline
        .filter((t) => t && (String(t.title || '').trim() || String(t.note || '').trim()))
        .slice(0, 5)
        .map((t) => ({
          date: String(t.date || '').trim().slice(0, 40),
          title: String(t.title || '').trim().slice(0, 80),
          note: String(t.note || '').trim().slice(0, 240),
        }))
    : [];
  base.weddingEvents = Array.isArray(base.weddingEvents)
    ? base.weddingEvents
        .filter((ev) => ev && String(ev.title || '').trim())
        .slice(0, 5)
        .map((ev) => ({
          title: String(ev.title || '').trim().slice(0, 80),
          dateTime: String(ev.dateTime || '').trim().slice(0, 60),
          venue: String(ev.venue || '').trim().slice(0, 140),
        }))
    : [];

  if (isPro) {
    base.photos = rawPhotos.slice(0, MEDIA_LIMITS.maxProPhotos);
    base.unlockAt = typeof base.unlockAt === 'string' && base.unlockAt.trim() ? base.unlockAt.trim() : '';
    base.bgmUrl = typeof base.bgmUrl === 'string' && base.bgmUrl.trim() ? base.bgmUrl.trim() : '';
    base.hideWatermark = Boolean(base.hideWatermark);
    base.partnerBrand = typeof base.partnerBrand === 'string' ? base.partnerBrand.trim().slice(0, 60) : '';
    base.envelopes = Array.isArray(base.envelopes)
      ? base.envelopes
          .filter((e) => e && (String(e.title || '').trim() || String(e.message || '').trim()))
          .map((e) => ({
            title: String(e.title || '').trim().slice(0, 80),
            message: String(e.message || '').trim().slice(0, 1200),
          }))
          .slice(0, 8)
      : [];
  } else {
    let uploadedCount = 0;
    base.photos = rawPhotos.slice(0, 5).map((p) => {
      const hasUrl = Boolean(p?.url);
      if (hasUrl) {
        uploadedCount += 1;
        if (uploadedCount > MEDIA_LIMITS.maxFreePhotos) {
          return { ...p, url: '' };
        }
      }
      return p;
    });
    base.unlockAt = '';
    base.bgmUrl = '';
    base.hideWatermark = false;
    base.partnerBrand = '';
    base.envelopes = [];
    base.voiceUrl = '';
    base.videoUrl = '';
  }

  return base;
}

export function hydrateCardData(record) {
  if (!record || !record.data) return record;
  const d = record.data;
  const isPremium = Boolean(record.is_premium);
  return {
    ...record,
    data: {
      ...d,
      centerpiece: typeof d.centerpiece === 'string' ? d.centerpiece : 'cake',
      melody: typeof d.melody === 'string' ? d.melody : 'birthday',
      photoLayout: ['polaroid', 'filmstrip', 'gallery'].includes(d.photoLayout) ? d.photoLayout : 'polaroid',
      frameStyle: ALLOWED_FRAME_STYLES.includes(d.frameStyle) ? d.frameStyle : 'editorial_linen',
      atmosphere: ALLOWED_ATMOSPHERES.includes(d.atmosphere) ? d.atmosphere : 'gold_dust',
      paperStyle: ALLOWED_PAPER_STYLES.includes(d.paperStyle) ? d.paperStyle : 'ivory_cotton',
      envelopeLiner: ALLOWED_ENVELOPE_LINERS.includes(d.envelopeLiner) ? d.envelopeLiner : 'minimal_stripe',
      crestStyle: ALLOWED_CREST_STYLES.includes(d.crestStyle) ? d.crestStyle : 'wax_stamp',
      fontPairing: ALLOWED_FONT_PAIRINGS.includes(d.fontPairing) ? d.fontPairing : (d.lang === 'bn' ? 'bangla_kabbo' : 'heritage_serif'),
      foilTitle: Boolean(d.foilTitle),
      inkReveal: Boolean(d.inkReveal),
      waxSeal: typeof d.waxSeal === 'string' ? d.waxSeal : '',
      babyStats: d.babyStats && typeof d.babyStats === 'object' ? d.babyStats : undefined,
      dressCodeColors: Array.isArray(d.dressCodeColors) ? d.dressCodeColors : [],
      vouchers: Array.isArray(d.vouchers) ? d.vouchers : [],
      postcard: d.postcard && typeof d.postcard === 'object' ? d.postcard : undefined,
      aqiqah: d.aqiqah && typeof d.aqiqah === 'object' ? d.aqiqah : undefined,
      mixtape: d.mixtape && typeof d.mixtape === 'object' ? d.mixtape : undefined,
      sections: d.sections && typeof d.sections === 'object' ? d.sections : undefined,
      timeline: Array.isArray(d.timeline) ? d.timeline : [],
      weddingEvents: Array.isArray(d.weddingEvents) ? d.weddingEvents : [],
      unlockAt: isPremium && typeof d.unlockAt === 'string' ? d.unlockAt : '',
      bgmUrl: isPremium && typeof d.bgmUrl === 'string' ? d.bgmUrl : '',
      hideWatermark: isPremium && Boolean(d.hideWatermark),
      partnerBrand: isPremium && typeof d.partnerBrand === 'string' ? d.partnerBrand : '',
      envelopes: isPremium && Array.isArray(d.envelopes) ? d.envelopes : [],
    },
  };
}

export async function createSurprisePage(
  templateId,
  cardData,
  mediaPaths = [],
  expiryHours = MEDIA_LIMITS.freeValidityHours,
  customSlug = '',
  isPro = false
) {
  if (!isPro && isSignatureTemplate(templateId)) {
    throw new Error('This Signature Edition template requires an Event Pass (৳79) or Pro plan.');
  }
  const clean = sanitizeSlug(customSlug);
  const slug = clean || generateSlug('k');
  const effectiveHours = isPro ? expiryHours : MEDIA_LIMITS.freeValidityHours;
  const expiresAt = new Date(Date.now() + effectiveHours * 3600 * 1000).toISOString();
  const normalizedData = sanitizeCardDataForTier(cardData, Boolean(isPro));

  if (!isSupabaseConfigured) {
    try {
      const existing = JSON.parse(localStorage.getItem('priyobox_local_db') || '{}');
      existing[slug] = {
        id: `local-${Date.now()}`,
        slug,
        template_id: templateId,
        data: normalizedData,
        expires_at: expiresAt,
        is_premium: Boolean(isPro),
        created_at: new Date().toISOString(),
      };
      localStorage.setItem('priyobox_local_db', JSON.stringify(existing));
    } catch {
      // ignore storage errors
    }
    if (!isPro) recordGuestTrialUsage();
    return { slug, expiresAt, mode: 'local' };
  }

  let userId = null;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id || null;
  } catch (e) {
    console.error('Get user error:', e);
  }

  const payload = {
    slug,
    template_id: templateId,
    data: normalizedData,
    media_paths: mediaPaths,
    expires_at: expiresAt,
    user_id: userId,
    is_premium: Boolean(isPro),
  };

  const { error } = await supabase.from('pages').insert([payload]);
  if (error) throw error;
  if (!isPro && !userId) recordGuestTrialUsage();
  return { slug, expiresAt, mode: 'supabase', userId };
}

export async function updateSurprisePage(
  pageId,
  cardData,
  additionalMediaPaths = [],
  existingMediaPaths = [],
  isPro = false
) {
  const normalizedData = sanitizeCardDataForTier(cardData, Boolean(isPro));
  const mergedMediaPaths = Array.from(new Set([...(existingMediaPaths || []), ...(additionalMediaPaths || [])])).filter(Boolean);

  if (!isSupabaseConfigured) {
    try {
      const existing = JSON.parse(localStorage.getItem('priyobox_local_db') || '{}');
      const targetKey = Object.keys(existing).find((k) => existing[k]?.id === pageId || k === pageId);
      if (targetKey) {
        existing[targetKey] = {
          ...existing[targetKey],
          data: normalizedData,
          updated_at: new Date().toISOString(),
        };
        localStorage.setItem('priyobox_local_db', JSON.stringify(existing));
      }
      return { error: null };
    } catch (e) {
      return { error: e?.message || 'Failed to update local page' };
    }
  }

  try {
    const { error } = await supabase
      .from('pages')
      .update({
        data: normalizedData,
        media_paths: mergedMediaPaths,
      })
      .eq('id', pageId);
    if (error) throw error;
    return { error: null };
  } catch (e) {
    console.error('Update surprise page error:', e);
    return { error: e?.message || 'Failed to update page' };
  }
}

// v3 Secure Flow: fetch ONLY safe public metadata (no PIN or content leak)
// Automatically falls back to legacy fetchSurprisePage if v3 SQL RPC is not installed yet.
export async function fetchPagePublicMeta(slug) {
  if (!slug) return { status: 'not_found' };

  if (!isSupabaseConfigured) {
    const localRec = await fetchSurprisePage(slug);
    if (!localRec) return { status: 'not_found' };
    if (localRec.expired) return { status: 'expired' };
    return { status: 'legacy_full', record: localRec };
  }

  try {
    const { data, error } = await supabase.rpc('get_page_public_meta', { p_slug: slug });
    if (!error && data && data.status) {
      return data;
    }
    // If RPC does not exist yet (older schema), fall back gracefully to direct query
    const legacy = await fetchSurprisePage(slug);
    if (!legacy) return { status: 'not_found' };
    if (legacy.expired) return { status: 'expired' };
    return { status: 'legacy_full', record: legacy };
  } catch {
    const legacy = await fetchSurprisePage(slug);
    if (!legacy) return { status: 'not_found' };
    if (legacy.expired) return { status: 'expired' };
    return { status: 'legacy_full', record: legacy };
  }
}

export async function unlockSurprisePage(slug, pin = '') {
  if (!isSupabaseConfigured) {
    const localRec = await fetchSurprisePage(slug);
    if (!localRec) return { status: 'not_found' };
    if (localRec.expired) return { status: 'expired' };
    const expected = (localRec.data?.pin || '1234').trim();
    if (String(pin).trim() !== expected) return { status: 'wrong_pin' };
    return { status: 'unlocked', page: localRec };
  }

  const { data, error } = await supabase.rpc('unlock_surprise_page', {
    p_slug: slug,
    p_pin: String(pin || '').trim(),
  });
  if (error) throw error;
  if (data?.status === 'unlocked' && data.page) {
    return { status: 'unlocked', page: hydrateCardData(data.page) };
  }
  return data || { status: 'not_found' };
}

export async function fetchSurprisePage(slug) {
  if (!isSupabaseConfigured) {
    try {
      const existing = JSON.parse(
        localStorage.getItem('priyobox_local_db') || localStorage.getItem('tinypages_local_db') || '{}'
      );
      const rec = existing[slug];
      if (!rec) return null;
      if (!rec.is_premium && rec.expires_at && new Date(rec.expires_at) < new Date()) return { expired: true };
      return hydrateCardData(rec);
    } catch {
      return null;
    }
  }

  const { data, error } = await supabase
    .from('pages')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) return null;
  if (data.is_suspended) return { suspended: true };
  if (!data.is_premium && data.expires_at && new Date(data.expires_at) < new Date()) {
    return { expired: true };
  }
  return hydrateCardData(data);
}

export async function submitBoxReaction(slug, emoji = '🥰', message = '') {
  if (!slug) return { error: 'Missing box slug' };
  const cleanEmoji = String(emoji || '🥰').trim().slice(0, 16) || '🥰';
  const cleanMessage = String(message || '').trim().slice(0, 1000);

  if (!isSupabaseConfigured) {
    try {
      const key = 'priyobox_local_reactions';
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      const entry = {
        id: `local-${Date.now()}`,
        page_slug: slug,
        emoji: cleanEmoji,
        message: cleanMessage,
        created_at: new Date().toISOString(),
      };
      existing.unshift(entry);
      localStorage.setItem(key, JSON.stringify(existing));
      return { data: entry, error: null };
    } catch (e) {
      return { error: e?.message || 'Failed to save reaction locally' };
    }
  }

  try {
    const { error } = await supabase.from('box_reactions').insert([
      {
        page_slug: slug,
        emoji: cleanEmoji,
        message: cleanMessage,
      },
    ]);
    if (error) throw error;
    return { error: null };
  } catch (e) {
    console.error('Submit box reaction error:', e);
    return { error: e?.message || 'Failed to save reaction' };
  }
}

export async function fetchBoxReactions(slugs = []) {
  const validSlugs = Array.isArray(slugs) ? slugs.filter(Boolean) : [];
  if (validSlugs.length === 0) return [];

  if (!isSupabaseConfigured) {
    try {
      const existing = JSON.parse(localStorage.getItem('priyobox_local_reactions') || '[]');
      return existing.filter((r) => validSlugs.includes(r.page_slug));
    } catch {
      return [];
    }
  }

  try {
    const { data, error } = await supabase
      .from('box_reactions')
      .select('id, page_slug, emoji, message, created_at')
      .in('page_slug', validSlugs)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (e) {
    console.error('Fetch box reactions error:', e);
    return [];
  }
}

export async function submitPageReport(slug, reason = 'inappropriate', details = '') {
  if (!slug) return { error: 'Missing box slug' };
  if (!isSupabaseConfigured) return { error: null };
  try {
    const { error } = await supabase.from('page_reports').insert([
      {
        page_slug: slug,
        reason: String(reason || 'inappropriate').slice(0, 80),
        details: String(details || '').trim().slice(0, 1000),
      },
    ]);
    if (error) throw error;
    return { error: null };
  } catch (e) {
    console.error('Submit report error:', e);
    return { error: e?.message || 'Failed to submit report' };
  }
}

export async function incrementPageViews(slug) {
  if (!isSupabaseConfigured || !slug) return;
  try {
    const { error } = await supabase.rpc('increment_page_views', { page_slug: slug });
    if (error) console.error('View increment error:', error);
  } catch {
    // ignore
  }
}

export async function fetchTotalPagesCount() {
  const offset = BRAND.basePagesOffset || 0;
  if (!isSupabaseConfigured) return offset;
  try {
    const { data, error } = await supabase.rpc('get_public_stats');
    if (!error && typeof data?.totalPages === 'number') {
      return offset + data.totalPages;
    }
  } catch {
    // fallback below
  }
  const { count } = await supabase
    .from('pages')
    .select('*', { count: 'exact', head: true });
  return offset + (count || 0);
}

export async function createUserProfile(userId) {
  if (!isSupabaseConfigured || !userId) return { error: null };
  try {
    const { error } = await supabase
      .from('user_profiles')
      .upsert(
        { id: userId, role: 'user', free_trial_credits: MEDIA_LIMITS.freeTrialCredits },
        { onConflict: 'id', ignoreDuplicates: true }
      );
    return { error };
  } catch (e) {
    return { error: e.message || 'Failed to ensure profile' };
  }
}

export async function fetchUserProfile(userId) {
  if (!isSupabaseConfigured || !userId) return null;
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  } catch (e) {
    console.error('Fetch user profile error:', e);
    return null;
  }
}

export async function checkPremiumStatus(userId) {
  if (!isSupabaseConfigured || !userId) {
    return { isPremium: false, boxCredits: 0, role: 'user', mode: isSupabaseConfigured ? 'supabase' : 'local' };
  }
  const profile = await fetchUserProfile(userId);
  return {
    isPremium: isProfilePro(profile),
    boxCredits: getUserBoxCredits(profile),
    role: profile?.role || 'user',
    premiumExpiresAt: profile?.premium_expires_at || null,
    mode: 'supabase',
  };
}

export async function fetchMyPages(userId) {
  if (!isSupabaseConfigured || !userId) return [];
  try {
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (e) {
    console.error('Fetch my pages error:', e);
    return [];
  }
}

export async function fetchMyPaymentRequests(userId) {
  if (!isSupabaseConfigured || !userId) return [];
  try {
    const { data, error } = await supabase
      .from('payment_requests')
      .select('id, plan, amount_bdt, method, sender_number, trx_id, status, admin_note, reviewed_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) throw error;
    return data || [];
  } catch (e) {
    console.error('Fetch payment requests error:', e);
    return [];
  }
}

export async function deleteMyPage(pageId) {
  if (!isSupabaseConfigured) return { error: 'Supabase not configured' };
  try {
    const { error } = await supabase.from('pages').delete().eq('id', pageId);
    if (error) throw error;
    return { error: null };
  } catch (e) {
    console.error('Delete page error:', e);
    return { error: e.message ?? 'Failed to delete page' };
  }
}

export async function redeemPremiumCode(code) {
  if (!isSupabaseConfigured || !code?.trim()) {
    return { valid: false, error: 'Please enter a valid promo code.' };
  }
  try {
    const { data, error } = await supabase.rpc('redeem_premium_code', {
      p_code: code.trim(),
    });
    if (error) throw error;
    return data || { valid: false, error: 'Failed to redeem promo code.' };
  } catch (e) {
    return { valid: false, error: e?.message || 'Failed to redeem promo code.' };
  }
}
