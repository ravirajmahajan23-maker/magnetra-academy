import { createAdminClient } from '../_shared/supabase.ts';
import { corsHeaders, emailForUsername, jsonResponse, usernameIsValid } from '../_shared/http.ts';
import { verifyTurnstile } from '../_shared/captcha.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405);

  try {
    const body = await req.json();
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    const captchaToken = String(body.captchaToken || '');

    if (!usernameIsValid(username)) return jsonResponse({ error: 'User ID must be 3–24 characters and use lowercase letters, numbers, dots, underscores or hyphens.' }, 400);
    if (password.length < 10 || password.length > 128) return jsonResponse({ error: 'Password must be at least 10 characters and no more than 128 characters.' }, 400);

    const captcha = await verifyTurnstile(captchaToken, req.headers.get('x-forwarded-for'));
    if (!captcha.success) return jsonResponse({ error: captcha.error }, 400);

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: emailForUsername(username),
      password,
      email_confirm: true,
      user_metadata: { username },
    });

    if (error || !data.user) {
      const message = error?.message?.toLowerCase().includes('already') ? 'That user ID is already taken. Choose another one.' : 'Could not create the account. Check the user ID and try again.';
      return jsonResponse({ error: message }, 400);
    }

    return jsonResponse({ success: true, username });
  } catch {
    return jsonResponse({ error: 'Invalid request. Please try again.' }, 400);
  }
});
