import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isAdmin, opsSummary } from '@/lib/data';
import { requireIdentity } from '@/lib/supabase/server';
import { Screen } from '@/ui/Screen';

export default async function Ops() {
  if (!await isAdmin(await requireIdentity())) notFound();
  return <main><nav className="app-nav"><Link className="brand" href="/studio">Portfolio Link</Link></nav>
    <Screen screen="ops" data={{ initial: await opsSummary() }} /></main>;
}
