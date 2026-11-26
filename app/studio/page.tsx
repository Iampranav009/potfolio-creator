import { creator } from '@/lib/data';
import { requireIdentity } from '@/lib/supabase/server';
import { Screen } from '@/ui/Screen';
import { Claim } from './Claim';

export default async function Studio() {
  const { page } = await creator(await requireIdentity());
  if (!page) return <Claim />;
  return <Screen screen="editor" data={{ initial: page, site: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000' }} />;
}
