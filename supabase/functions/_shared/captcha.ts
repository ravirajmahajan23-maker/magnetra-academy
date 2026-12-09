export async function verifyTurnstile(token: string, remoteIp?: string | null) {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
  if (!secret) return { success: false, error: 'CAPTCHA server key is not configured.' };
  if (!token) return { success: false, error: 'Complete the CAPTCHA and try again.' };

  const form = new URLSearchParams({ secret, response: token });
  if (remoteIp) form.set('remoteip', remoteIp);

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!response.ok) return { success: false, error: 'CAPTCHA verification service is unavailable.' };
    const result = await response.json();
    return result.success ? { success: true } : { success: false, error: 'CAPTCHA verification failed. Complete a new challenge.' };
  } catch {
    return { success: false, error: 'Could not verify CAPTCHA. Check the network and try again.' };
  }
}
