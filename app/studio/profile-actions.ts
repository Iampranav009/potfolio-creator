'use server';

import { redirect } from 'next/navigation';
import { selectStudioProfile, studioProfiles } from '@/lib/data';
import { requireIdentity } from '@/lib/supabase/server';

export async function switchProfile(form: FormData) {
  const owner = await requireIdentity();
  const handle = form.get('handle');
  const profiles = await studioProfiles(owner);
  if (typeof handle === 'string' && profiles.some(profile => profile.handle === handle)) {
    await selectStudioProfile(handle);
  }
  redirect('/studio');
}
