// Supabase Edge Function: Auto-delete expired Free & expired Pro pages AND their Storage files
// Deploy with: supabase functions deploy cleanup-expired
// Set secret: supabase secrets set CRON_SECRET=your-strong-random-secret
// Invoke with header: x-cron-secret: your-strong-random-secret
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function timingSafeEqualStr(a: string | null | undefined, b: string | null | undefined): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0 || b.length === 0) {
    return false;
  }
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', Allow: 'POST' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: 'Server misconfigured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const cronSecret = Deno.env.get('CRON_SECRET');
  const providedSecret = req.headers.get('x-cron-secret');
  const authHeader = req.headers.get('authorization');

  const authorizedByCronSecret = timingSafeEqualStr(providedSecret, cronSecret);
  const authorizedByServiceRole = timingSafeEqualStr(authHeader, `Bearer ${serviceKey}`);

  if (!authorizedByCronSecret && !authorizedByServiceRole) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  const nowIso = new Date().toISOString();

  // Only select truly expired Free pages OR Pro pages whose premium_expires_at has passed
  const { data: expired, error } = await supabase
    .from('pages')
    .select('id, media_paths')
    .or(`and(is_premium.eq.false,expires_at.lt.${nowIso}),and(is_premium.eq.true,premium_expires_at.lt.${nowIso})`)
    .limit(100);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!expired || expired.length === 0) {
    return new Response(JSON.stringify({ deletedPages: 0, deletedFiles: 0 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const allPaths = expired.flatMap((row) => row.media_paths || []).filter(Boolean);
  let storageWarning: string | null = null;
  if (allPaths.length > 0) {
    const { error: storageErr } = await supabase.storage.from('card-media').remove(allPaths);
    if (storageErr) {
      storageWarning = storageErr.message;
    }
  }

  const ids = expired.map((row) => row.id);
  const { error: deleteErr } = await supabase.from('pages').delete().in('id', ids);
  if (deleteErr) {
    return new Response(JSON.stringify({ error: deleteErr.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(
    JSON.stringify({
      deletedPages: ids.length,
      deletedFiles: storageWarning ? 0 : allPaths.length,
      ...(storageWarning ? { storageWarning } : {}),
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
});
