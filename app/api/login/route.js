import { NextResponse } from 'next/server';
import { createSession, isConfigured, SESSION_COOKIE, SESSION_AGE_SECONDS, sameOrigin, verifyPassword } from '@/lib/auth';

export async function POST(request) {
  if (!isConfigured()) return NextResponse.json({ error: 'Pengaturan server belum lengkap.' }, { status: 503 });
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Permintaan ditolak.' }, { status: 403 });
  let input;
  try { input = await request.json(); } catch { return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 }); }
  if (typeof input?.password !== 'string' || input.password.length > 1024 || !verifyPassword(input.password)) {
    return NextResponse.json({ error: 'Password salah. Silakan coba lagi.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const response = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set(SESSION_COOKIE, createSession(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_AGE_SECONDS,
  });
  return response;
}
