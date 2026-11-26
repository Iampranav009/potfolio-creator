'use client';

export default function ErrorView({ reset }: { reset: () => void }) {
  return <main className="auth-page"><section className="auth-card"><h1>Couldn’t load this page</h1><p>Try again in a moment.</p>
    <button className="button primary" onClick={reset}>Try again</button></section></main>;
}
