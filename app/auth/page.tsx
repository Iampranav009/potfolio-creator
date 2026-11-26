import Link from 'next/link';
import { authenticate, signInWithGoogle } from './actions';

const headings = { login: 'Welcome back', signup: 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password' };
const actions = { login: 'Sign in', signup: 'Create account', forgot: 'Send reset link', reset: 'Save password' };

export default async function Auth({ searchParams }: { searchParams: Promise<{ mode?: string; message?: string }> }) {
  const query = await searchParams;
  const mode = query.mode === 'signup' || query.mode === 'forgot' || query.mode === 'reset' ? query.mode : 'login';
  return <main className="auth-page">
    <Link className="brand" href="/">Portfolio Link</Link>
    <section className="auth-card">
      <h1>{headings[mode]}</h1>
      {query.message && <p className="banner" role="status">{query.message}</p>}
      <form action={authenticate}>
        <input type="hidden" name="mode" value={mode} />
        {mode !== 'reset' && <label>Email<input name="email" type="email" autoComplete="email" required /></label>}
        {mode !== 'forgot' && <label>Password<input name="password" type="password" minLength={mode === 'login' ? undefined : 8}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>}
        <button className="button primary">{actions[mode]}</button>
      </form>
      {(mode === 'login' || mode === 'signup') && (
        <form action={signInWithGoogle} className="auth-google">
          <input type="hidden" name="mode" value={mode} />
          <button className="button secondary">Continue with Google</button>
        </form>
      )}
      <div className="auth-links">
        {mode === 'login' ? <><Link href="/auth?mode=signup">Create an account</Link><Link href="/auth?mode=forgot">Forgot password?</Link></> : <Link href="/auth">Back to sign in</Link>}
      </div>
    </section>
  </main>;
}
