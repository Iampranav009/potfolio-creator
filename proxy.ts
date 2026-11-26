import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  if (!request.cookies.getAll().some(cookie => /^sb-.+-auth-token(?:[.]\d+)?$/.test(cookie.name))) {
    return NextResponse.next({ request });
  }
  let response = NextResponse.next({ request });
  const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        response.headers.set('Cache-Control', 'private, no-store');
      },
    },
  });
  await client.auth.getClaims();
  return response;
}

export const config = { matcher: ['/studio/:path*', '/ops/:path*', '/auth/:path*', '/api/creator/:path*', '/api/ops/:path*', '/api/avatar'] };
