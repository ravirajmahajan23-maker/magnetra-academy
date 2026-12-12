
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
    const setupKey = String(body.setupKey || '');
    const captchaToken = String(body.captchaToken || '');

    const expectedSetupKey = Deno.env.get('OWNER_SETUP_KEY');

    if (!expectedSetupKey) {
      return jsonResponse({
        error: 'Owner setup key is not configured on the server.'
      }, 500);
    }

    if (setupKey.length < 24 || setupKey !== expectedSetupKey) {
      return jsonResponse({
        error: 'The owner setup key is incorrect.'
      }, 403);
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return jsonResponse({
        error: 'Please enter a valid owner email address.'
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

    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          username: email
        }
      });

    if (createError || !created.user) {
      return jsonResponse({
        error: createError?.message?.toLowerCase().includes('already')
          ? 'This email address is already registered.'
          : 'Could not create the owner account.'
      }, 400);
    }

    const { data: claimed, error: claimError } = await admin.rpc(
      'claim_owner_account',
      { p_user_id: created.user.id }
    );

    if (claimError || claimed !== true) {
      await admin.auth.admin.deleteUser(created.user.id);

      return jsonResponse({
        error: 'The owner account has already been claimed. Owner registration is permanently closed.'
      }, 409);
    }

    return jsonResponse({
      success: true,
      username: email
    });

  } catch {
    return jsonResponse({
      error: 'Owner setup failed. Please check the configuration and try again.'
    }, 400);
  }
});
