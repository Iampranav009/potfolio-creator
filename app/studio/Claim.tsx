'use client';

import { useState, type FormEvent } from 'react';

export function Claim({ additional = false }: { additional?: boolean }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);
    const handle = String(fields.get('handle') ?? '').trim().toLowerCase();
    try {
      const response = await fetch('/api/creator/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ handle, name: fields.get('name') }) });
      if (!response.ok) throw new Error((await response.json()).message || 'Could not claim this handle.');
      window.location.assign('/studio');
    } catch (cause) { setError((cause as Error).message || 'Could not claim this handle.'); }
    finally { setBusy(false); }
  }

  return <section className="auth-card claim-card"><h1>{additional ? 'Create profile' : 'Claim your handle'}</h1><p>Your handle becomes the address of your public page.</p>
    <form onSubmit={submit}>
      {additional && <label>Profile name<input name="name" required maxLength={60} placeholder="Rivera Studio" /></label>}
      <label>Handle<input name="handle" required minLength={3} maxLength={32} placeholder="sam-rivera" autoCapitalize="none" /></label>
      {error && <p className="banner error" role="alert">{error}</p>}<button className="button primary" disabled={busy}>{busy ? 'Creating…' : additional ? 'Create profile' : 'Claim handle'}</button>
    </form></section>;
}
