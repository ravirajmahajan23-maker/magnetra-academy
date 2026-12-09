export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function usernameIsValid(username: string) {
  return /^[a-z0-9._-]{3,24}$/.test(username);
}

export function emailForUsername(username: string) {
  // A non-routable internal email is used because the requested first version
  // signs in with user ID + password, without collecting student email.
  return `${username}@users.magnetra.invalid`;
}
