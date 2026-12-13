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
  maxPhotoBytes: 10 * 1024 * 1024,  // 10 MB
  maxVoiceBytes: 10 * 1024 * 1024,  // 10 MB
  maxVideoBytes: 70 * 1024 * 1024,  // 70 MB
  maxPagesPerHour: 3,
};

export function generateSlug(prefix = 'k') {
  const num = Math.floor(100000000 + Math.random() * 900000000);
  return `${prefix}-${num}`;
}

export function checkRateLimit() {
  try {
    const key = 'tinypages_created_timestamps';
    const oneHourAgo = Date.now() - 3600 * 1000;
    const list = JSON.parse(localStorage.getItem(key) || '[]').filter((t) => t > oneHourAgo);
    return { allowed: list.length < MEDIA_LIMITS.maxPagesPerHour, remaining: MEDIA_LIMITS.maxPagesPerHour - list.length };
  } catch (e) {
    return { allowed: true, remaining: MEDIA_LIMITS.maxPagesPerHour };
  }
}

export function recordCreationForRateLimit() {
  try {
    const key = 'tinypages_created_timestamps';
    const oneHourAgo = Date.now() - 3600 * 1000;
    const list = JSON.parse(localStorage.getItem(key) || '[]').filter((t) => t > oneHourAgo);
    list.push(Date.now());
    localStorage.setItem(key, JSON.stringify(list));
  } catch (e) {}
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

export async function createSurprisePage(templateId, cardData, mediaPaths = [], expiryHours = 168, customSlug = '') {
  const clean = sanitizeSlug(customSlug);
  const slug = clean || generateSlug('k');
  const expiresAt = new Date(Date.now() + expiryHours * 3600 * 1000).toISOString();

  if (!isSupabaseConfigured) {
    try {
      const existing = JSON.parse(localStorage.getItem('tinypages_local_db') || '{}');
      existing[slug] = { slug, template_id: templateId, data: cardData, expires_at: expiresAt, created_at: new Date().toISOString() };
      localStorage.setItem('tinypages_local_db', JSON.stringify(existing));
    } catch (e) {}
    recordCreationForRateLimit();
    return { slug, expiresAt, mode: 'local' };
  }

  // Try to get current authenticated user to attach user_id
  let userId = null;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id || null;
  } catch (e) {
    console.error('Get user error:', e);
  }

  const { error } = await supabase
    .from('pages')
    .insert([{ slug, template_id: templateId, data: cardData, media_paths: mediaPaths, expires_at: expiresAt, user_id: userId }]);

  if (error) throw error;
  recordCreationForRateLimit();
  return { slug, expiresAt, mode: 'supabase', userId };
}

export async function fetchSurprisePage(slug) {
  if (!isSupabaseConfigured) {
    try {
      const existing = JSON.parse(localStorage.getItem('tinypages_local_db') || '{}');
      const rec = existing[slug];
      if (!rec) return null;
      if (rec.expires_at && new Date(rec.expires_at) < new Date()) return { expired: true };
      return rec;
    } catch (e) {
      return null;
    }
  }

  const { data, error } = await supabase
    .from('pages')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error || !data) return null;
  if (data.expires_at && new Date(data.expires_at) < new Date()) return { expired: true };
  return data;
}

export async function incrementPageViews(slug) {
  if (!isSupabaseConfigured || !slug) return;
  try {
    // Use RPC for safe view increment via SECURITY DEFINER function
    const { error } = await supabase.rpc('increment_page_views', { page_slug: slug });
    if (error) console.error('View increment error:', error);
  } catch (e) {}
}

export async function fetchTotalPagesCount() {
  if (!isSupabaseConfigured) return 45013;
  const { count } = await supabase
    .from('pages')
    .select('*', { count: 'exact', head: true });
  return 45000 + (count || 0);
}

export async function validatePremiumCode(code) {
  if (!isSupabaseConfigured) {
    // Local mode: check localStorage
    try {
      const existing = JSON.parse(localStorage.getItem('tinypages_local_db') || '{}');
      if (existing[code]) {
        existing[code].premium = true;
        existing[code].premium_expires_at = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(); // 1 year
        localStorage.setItem('tinypages_local_db', JSON.stringify(existing));
        return { valid: true, premium: true, mode: 'local' };
      }
      return { valid: false, premium: false, mode: 'local' };
    } catch (e) {
      return { valid: false, premium: false, mode: 'local' };
    }
  }

  // Check if code exists and is valid
  const { data, error } = await supabase
    .from('premium_codes')
    .select('*')
    .eq('code', code)
    .single();

  if (error || !data) return { valid: false, premium: false, mode: 'supabase' };
  if (data.is_used) return { valid: false, premium: false, mode: 'supabase' };
  if (data.expires_at && new Date(data.expires_at) < new Date()) return { valid: false, premium: false, mode: 'supabase' };

  // Mark as used and set premium status
  const now = new Date().toISOString();
  await supabase
    .from('premium_codes')
    .update({ is_used: true, used_at: now })
    .eq('code', code);

  return { valid: true, premium: true, mode: 'supabase' };
}

export async function checkPremiumStatus(userId) {
  if (!isSupabaseConfigured) {
    // Local mode: check if user has premium in localStorage
    // This would need to be tracked per user, but for now return false
    return { isPremium: false, mode: 'local' };
  }

  // Check user's premium status from their profile or pages
  const { data: userPages } = await supabase
    .from('pages')
    .select('is_premium')
    .eq('user_id', userId)
    .single();

  // For now, check if any pages are marked premium
  // In a full implementation, you'd have a user_profiles table
  return { isPremium: !!userPages?.is_premium, mode: 'supabase' };
}

export function useAuthState() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check auth state on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user: user, setUser, supabase };
}

export async function createUserProfile(userId) {
  if (!isSupabaseConfigured) {
    return { error: null };
  }
  try {
    const { error } = await supabase
      .from('user_profiles')
      .insert({ id: userId, role: 'user' });
    return { error };
  } catch (e) {
    // Ignore duplicate key errors (user_profile already exists)
    if (e?.code === '23505') {
      return { error: null };
    }
    throw e;
  }
}

export async function fetchMyPages(userId) {
  if (!isSupabaseConfigured) {
    return [];
  }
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
  if (!isSupabaseConfigured) {
    return { error: 'Supabase not configured' };
  }
  try {
    const { error } = await supabase
      .from('pages')
      .delete()
      .eq('id', pageId);
    if (error) throw error;
    return { error: null };
  } catch (e) {
    console.error('Delete page error:', e);
    return { error: e.message ?? 'Failed to delete page' };
  }
}

export async function fetchUserProfile(userId) {
  if (!isSupabaseConfigured) {
    return null;
  }
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error) throw error;
    return data || null;
  } catch (e) {
    console.error('Fetch user profile error:', e);
    return null;
  }
}

export async function updateUserPremiumStatus(userId, isPremium, premiumExpiresAt) {
  if (!isSupabaseConfigured) {
    return { error: null };
  }
  try {
    const { error } = await supabase
      .from('user_profiles')
      .update({
        is_premium: isPremium,
        premium_expires_at: premiumExpiresAt
      })
      .eq('id', userId);
    return { error };
  } catch (e) {
    console.error('Update premium status error:', e);
    return { error: e.message ?? 'Failed to update premium status' };
  }
}