'use client';

import { startTransition, useActionState, type ReactNode } from 'react';

export function InquiryForm({ action, children, submitLabel }: {
  action?: (previous: string, form: FormData) => Promise<string>; children: ReactNode; submitLabel?: string;
}) {
  const [status, send, pending] = useActionState(action ?? (async () => ''), '');
  if (status === 'sent') return <p role="status">Your enquiry was sent.</p>;
  return <form className="inquiry" action={send} onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => send(form));
  }}>
    {children}
    {status && <strong role="alert">{status}</strong>}
    <button className="profile-link button primary" disabled={!action || pending}>{pending ? 'Sending…' : submitLabel || 'Submit enquiry'}</button>
  </form>;
}
