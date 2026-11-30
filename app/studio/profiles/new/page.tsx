import Link from 'next/link';
import { studioAccount, studioProfiles } from '@/lib/data';
import { requireIdentity } from '@/lib/supabase/server';
import { Claim } from '../../Claim';

export default async function NewProfile() {
  const owner = await requireIdentity();
  const [account, profiles] = await Promise.all([studioAccount(owner), studioProfiles(owner)]);
  if (account.plan === 'free' && profiles.length >= 3) {
    return <section className="inner-page">
      <h1>Create profile</h1>
      <p>The Free plan allows up to three profiles. You already have three or more.</p>
      <Link href="/studio/account">View plans</Link>
    </section>;
  }
  return <Claim additional />;
}
