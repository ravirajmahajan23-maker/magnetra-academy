import { createAdminClient } from '../_shared/supabase.ts';
import { corsHeaders, jsonResponse } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405);

  const admin = createAdminClient();
  const { data, error } = await admin.from('site_config').select('owner_user_id').eq('id', 1).single();
  if (error) return jsonResponse({ error: 'Could not read owner setup status.' }, 500);
  return jsonResponse({ claimed: Boolean(data?.owner_user_id) });
});
