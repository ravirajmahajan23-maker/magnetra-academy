
import { createAdminClient } from '../_shared/supabase.ts';
import { corsHeaders, jsonResponse } from '../_shared/http.ts';
import { verifyTurnstile } from '../_shared/captcha.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  try {
    const body = await req.json();

    const email = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    const captchaToken = String(body.captchaToken || '');

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return jsonResponse({
        error: 'Please enter a valid email address.'
      }, 400);
    }

    if (password.length < 10 || password.length > 128) {
      return jsonResponse({
        error: 'Password must be at least 10 characters and no more than 128 characters.'
      }, 400);
    }

    const captcha = await verifyTurnstile(
      captchaToken,
      req.headers.get('x-forwarded-for')
    );

    if (!captcha.success) {
      return jsonResponse({ error: captcha.error }, 400);
    }

    const admin = createAdminClient();

    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        username: email
      }
    });

    if (error || !data.user) {
      const message = error?.message?.toLowerCase().includes('already')
        ? 'This email address is already registered.'
        : 'Could not create the account. Check the email address and try again.';

      return jsonResponse({ error: message }, 400);
    }

    return jsonResponse({
      success: true,
      username: email
    });

  } catch {
    return jsonResponse({
      error: 'Invalid request. Please try again.'
    }, 400);
  }
});
