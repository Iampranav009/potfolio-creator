'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

export function Claim() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const handle = String(new FormData(event.currentTarget).get('handle') ?? '').trim().toLowerCase();
    try {
      const response = await fetch('/api/creator/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ handle }) });
      if (!response.ok) throw new Error((await response.json()).message || 'Could not claim this handle.');
      router.refresh();
    } catch (cause) { setError((cause as Error).message || 'Could not claim this handle.'); }
    finally { setBusy(false); }
  }

  return <section className="auth-card claim-card"><h1>Claim your handle</h1><p>Your handle becomes the address of your public page.</p>
    <form onSubmit={submit}><label>Handle<input name="handle" required minLength={3} maxLength={32} placeholder="sam-rivera" autoCapitalize="none" /></label>
      {error && <p className="banner error" role="alert">{error}</p>}<button className="button primary" disabled={busy}>{busy ? 'Claiming…' : 'Claim handle'}</button>
    </form></section>;
}
