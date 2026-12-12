
import { createAdminClient, createPublicClient } from '../_shared/supabase.ts';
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
        error: 'Invalid email address or password.'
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

    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .select('id, username, role, is_active')
      .eq('username', email)
      .maybeSingle();

    if (profileError || !profile || !profile.is_active) {
      return jsonResponse({
        error: 'Invalid email or password, or the account is inactive.'
      }, 401);
    }

    const publicClient = createPublicClient();

    const { data: authData, error: authError } =
      await publicClient.auth.signInWithPassword({
        email,
        password
      });

    if (authError || !authData.session || !authData.user) {
      return jsonResponse({
        error: 'Invalid email or password.'
      }, 401);
    }

    return jsonResponse({
      success: true,
      user: authData.user,
      session: authData.session,
      profile: {
        id: profile.id,
        username: profile.username,
        role: profile.role
      }
    });

  } catch {
    return jsonResponse({
      error: 'Sign-in could not be completed. Please try again.'
    }, 400);
  }
});
