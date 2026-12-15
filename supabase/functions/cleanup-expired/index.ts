// Supabase Edge Function: Auto-delete expired Free & expired Pro pages AND their Storage files
// Deploy with: supabase functions deploy cleanup-expired
// Set secret: supabase secrets set CRON_SECRET=your-strong-random-secret
// Invoke with header: x-cron-secret: your-strong-random-secret
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const cronSecret = Deno.env.get('CRON_SECRET');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const providedSecret = req.headers.get('x-cron-secret');
  const authHeader = req.headers.get('authorization');

  const authorizedByCronSecret = Boolean(cronSecret && providedSecret === cronSecret);
  const authorizedByServiceRole = Boolean(authHeader && authHeader === `Bearer ${serviceKey}`);

  if (!authorizedByCronSecret && !authorizedByServiceRole) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey);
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
  if (allPaths.length > 0) {
    await supabase.storage.from('card-media').remove(allPaths);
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
    JSON.stringify({ deletedPages: ids.length, deletedFiles: allPaths.length }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
});
