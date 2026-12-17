'use client';

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from 'react';

export function InquiryForm({ action, children, submitLabel, confirmationMessage }: {
  action?: (previous: string, form: FormData) => Promise<string>; children: ReactNode; submitLabel?: string; confirmationMessage?: string;
}) {
  const [status, send, pending] = useActionState(action ?? (async () => ''), '');
  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status === 'sent') confirmation.current?.focus();
  }, [status]);
  if (status === 'sent') return <div className="inquiry inquiry-confirmation" role="status"
    aria-live="polite" aria-atomic="true" tabIndex={-1} ref={confirmation}>
    <span className="inquiry-confirmation-icon" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 12 4 4L19 6" /></svg>
    </span>
    <p>{confirmationMessage?.trim() || 'Form submitted.'}</p>
  </div>;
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
