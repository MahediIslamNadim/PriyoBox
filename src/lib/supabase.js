import { createClient } from '@supabase/supabase-js';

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
  maxVideoBytes: 70 * 1024 * 1024, // 70 MB
  maxPagesPerHour: 3,
};

export function generateSlug(prefix = 'k') {
  const num = Math.floor(100000000 + Math.random() * 900000000);
  return `${prefix}-${num}`;
}

export function checkRateLimit() {
  try {
    const key = 'priyobox_created_timestamps';
    const legacyKey = 'tinypages_created_timestamps';
    const oneHourAgo = Date.now() - 3600 * 1000;
    const raw = localStorage.getItem(key) || localStorage.getItem(legacyKey) || '[]';
    const list = JSON.parse(raw).filter((t) => t > oneHourAgo);
    return {
      allowed: list.length < MEDIA_LIMITS.maxPagesPerHour,
      remaining: Math.max(0, MEDIA_LIMITS.maxPagesPerHour - list.length),
    };
  } catch {
    return { allowed: true, remaining: MEDIA_LIMITS.maxPagesPerHour };
  }
}

export function recordCreationForRateLimit() {
  try {
    const key = 'priyobox_created_timestamps';
    const oneHourAgo = Date.now() - 3600 * 1000;
    const list = JSON.parse(localStorage.getItem(key) || '[]').filter((t) => t > oneHourAgo);
    list.push(Date.now());
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export async function uploadMediaFile(fileOrBlob, folder = 'photos') {
  if (!fileOrBlob) return { url: '', path: '' };
  if (!isSupabaseConfigured) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve({ url: e.target.result, path: '' });
      reader.readAsDataURL(fileOrBlob);
    });
  }
  const ext = (fileOrBlob.name && fileOrBlob.name.split('.').pop()) || 'jpg';
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('card-media')
    .upload(filePath, fileOrBlob, { upsert: false });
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

export async function createSurprisePage(
  templateId,
  cardData,
  mediaPaths = [],
  expiryHours = 72,
  customSlug = '',
  isPro = false
) {
  const clean = sanitizeSlug(customSlug);
  const slug = clean || generateSlug('k');
  const expiresAt = new Date(Date.now() + expiryHours * 3600 * 1000).toISOString();

  if (!isSupabaseConfigured) {
    try {
      const existing = JSON.parse(localStorage.getItem('priyobox_local_db') || '{}');
      existing[slug] = {
        slug,
        template_id: templateId,
        data: cardData,
        expires_at: expiresAt,
        is_premium: Boolean(isPro),
        created_at: new Date().toISOString(),
      };
      localStorage.setItem('priyobox_local_db', JSON.stringify(existing));
    } catch {
      // ignore storage errors
    }
    recordCreationForRateLimit();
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
    data: cardData,
    media_paths: mediaPaths,
    expires_at: expiresAt,
    user_id: userId,
    is_premium: Boolean(isPro),
  };

  const { error } = await supabase.from('pages').insert([payload]);
  if (error) throw error;
  recordCreationForRateLimit();
  return { slug, expiresAt, mode: 'supabase', userId };
}

export async function fetchSurprisePage(slug) {
  if (!isSupabaseConfigured) {
    try {
      const existing = JSON.parse(
        localStorage.getItem('priyobox_local_db') || localStorage.getItem('tinypages_local_db') || '{}'
      );
      const rec = existing[slug];
      if (!rec) return null;
      if (rec.expires_at && new Date(rec.expires_at) < new Date()) return { expired: true };
      return rec;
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
  if (!data.is_premium && data.expires_at && new Date(data.expires_at) < new Date()) {
    return { expired: true };
  }
  return data;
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
  if (!isSupabaseConfigured) return 45013;
  const { count } = await supabase
    .from('pages')
    .select('*', { count: 'exact', head: true });
  return 45000 + (count || 0);
}

export async function createUserProfile(userId) {
  if (!isSupabaseConfigured || !userId) return { error: null };
  try {
    const { error } = await supabase
      .from('user_profiles')
      .upsert({ id: userId, role: 'user' }, { onConflict: 'id', ignoreDuplicates: true });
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
    return { isPremium: false, role: 'user', mode: isSupabaseConfigured ? 'supabase' : 'local' };
  }
  const profile = await fetchUserProfile(userId);
  return {
    isPremium: isProfilePro(profile),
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

export async function validatePremiumCode(code) {
  if (!isSupabaseConfigured || !code) return { valid: false, premium: false };
  const { data, error } = await supabase
    .from('premium_codes')
    .select('*')
    .eq('code', code.trim())
    .maybeSingle();

  if (error || !data || data.is_used) return { valid: false, premium: false };
  if (data.expires_at && new Date(data.expires_at) < new Date()) return { valid: false, premium: false };

  await supabase
    .from('premium_codes')
    .update({ is_used: true, used_at: new Date().toISOString() })
    .eq('id', data.id);

  return { valid: true, premium: true };
}