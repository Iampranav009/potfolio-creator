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
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: site + '/auth/confirm' } });
    if (error) redirect(returnTo('Could not create your account. Check your details and try again.'));
    if (!data.session) redirect(returnTo('Check your email to confirm your account.'));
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

export async function signOut() {
  const client = await serverClient();
  await client.auth.signOut();
  redirect('/');
}
