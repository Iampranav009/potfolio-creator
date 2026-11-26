import Link from 'next/link';
import { creator } from '@/lib/data';
import { requireIdentity } from '@/lib/supabase/server';

export default async function Account() {
  const { user } = await creator(await requireIdentity());
  return <section className="inner-page"><h1>Account</h1><div className="link-card"><h2>Current plan</h2><p>{user.plan === 'pro' ? 'Pro' : 'Free'}</p></div>
    {user.is_admin && <Link className="button secondary" href="/ops">Platform operations</Link>}
  </section>;
}
