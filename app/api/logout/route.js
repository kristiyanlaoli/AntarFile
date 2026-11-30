import { NextResponse } from 'next/server';
import { SESSION_COOKIE, sameOrigin } from '@/lib/auth';

export async function POST(request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Permintaan ditolak.' }, { status: 403 });
  const response = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return response;
}
