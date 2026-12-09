import { createClient } from 'npm:@supabase/supabase-js@2';

function readDefaultKey(jsonEnvName: string, legacyEnvName: string) {
  const jsonValue = Deno.env.get(jsonEnvName);
  if (jsonValue) {
    try {
      const keys = JSON.parse(jsonValue);
      if (keys?.default) return String(keys.default);
    } catch {
      throw new Error(`${jsonEnvName} is not valid JSON.`);
    }
  }
  const legacyValue = Deno.env.get(legacyEnvName);
  if (legacyValue) return legacyValue;
  throw new Error(`Missing ${jsonEnvName} (or legacy ${legacyEnvName}) environment variable.`);
}

export function createAdminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  if (!url) throw new Error('SUPABASE_URL is not configured.');
  const secretKey = readDefaultKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function createPublicClient() {
  const url = Deno.env.get('SUPABASE_URL');
  if (!url) throw new Error('SUPABASE_URL is not configured.');
  const publishableKey = readDefaultKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
  return createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
