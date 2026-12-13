// Supabase Edge Function: Auto-delete expired pages AND their Storage files (photos/voice/video)
// Deploy with: supabase functions deploy cleanup-expired
// Schedule via Supabase Cron (every 6 hours) or external cron calling this function URL.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const nowIso = new Date().toISOString();
  const { data: expired, error } = await supabase
    .from('pages')
    .select('id, media_paths')
    .lt('expires_at', nowIso)
    .limit(100);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  if (!expired || expired.length === 0) {
    return new Response(JSON.stringify({ deletedPages: 0, deletedFiles: 0 }), { status: 200 });
  }

  const allPaths = expired.flatMap((row) => row.media_paths || []).filter(Boolean);
  if (allPaths.length > 0) {
    await supabase.storage.from('card-media').remove(allPaths);
  }

  const ids = expired.map((row) => row.id);
  await supabase.from('pages').delete().in('id', ids);

  return new Response(
    JSON.stringify({ deletedPages: ids.length, deletedFiles: allPaths.length }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
});
