'use server';

import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';

export async function authenticate(form: FormData) {
  const client = await serverClient();
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  const mode = String(form.get('mode') ?? 'login');
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const returnTo = (message: string) => '/auth?mode=' + encodeURIComponent(mode) + '&message=' + encodeURIComponent(message);

  if (mode === 'signup') {
    const { data, error } = await client.auth.signUp({ email, password });
    if (error) redirect(returnTo('Could not create your account. Check your details and try again.'));
    if (!data.session) redirect(returnTo('Could not start your session. Try signing in.'));
  } else if (mode === 'forgot') {
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: site + '/auth/confirm' });
    if (error) redirect(returnTo('Could not request a reset. Try again shortly.'));
    redirect(returnTo('If that address has an account, a reset link will arrive shortly.'));
  } else if (mode === 'reset') {
    const { error } = await client.auth.updateUser({ password });
    if (error) redirect(returnTo('Could not update your password. Request a fresh reset link.'));
  } else {
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) redirect(returnTo('Check your email and password, then try again.'));
  }
  redirect('/studio');
}

export async function signInWithGoogle(form: FormData) {
  const mode = form.get('mode') === 'signup' ? 'signup' : 'login';
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const client = await serverClient();
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: new URL('/auth/confirm', site).href },
  });
  if (error || !data.url) {
    redirect('/auth?mode=' + mode + '&message=Could%20not%20start%20Google%20sign-in.%20Try%20again.');
  }
  redirect(data.url);
}

export async function signOut() {
  const client = await serverClient();
  await client.auth.signOut();
  redirect('/');
}
