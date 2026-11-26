import { NextResponse } from 'next/server';
import { serverClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  const token_hash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  const code = url.searchParams.get('code');
  const flowId = url.searchParams.get('sb_flow_id');
  const client = await serverClient();
  if (token_hash && (type === 'email' || type === 'signup' || type === 'recovery')) {
    const { error } = await client.auth.verifyOtp({ token_hash, type });
    if (!error) return NextResponse.redirect(new URL(type === 'recovery' ? '/auth?mode=reset' : '/studio', origin));
  } else if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
    if (!error) return NextResponse.redirect(new URL(type === 'recovery' ? '/auth?mode=reset' : '/studio', origin));
  }
  if (url.searchParams.has('error')) {
    return NextResponse.redirect(new URL('/auth?message=Sign-in%20was%20not%20completed.%20Try%20again.', origin));
  }
  return NextResponse.redirect(new URL('/auth?message=This%20link%20is%20invalid%20or%20expired.', origin));
}
