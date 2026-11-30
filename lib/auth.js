import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'antarfile_session';
export const SESSION_AGE_SECONDS = 60 * 60 * 24 * 14;

export function isConfigured() {
  return Boolean(process.env.SITE_PASSWORD && process.env.SESSION_SECRET);
}

function signingKey() {
  if (!isConfigured()) throw new Error('SITE_PASSWORD / SESSION_SECRET belum diatur.');
  // Changing the website password automatically invalidates existing sessions.
  return createHash('sha256')
    .update(`${process.env.SESSION_SECRET}:${process.env.SITE_PASSWORD}`)
    .digest();
}

function signature(payload) {
  return createHmac('sha256', signingKey()).update(payload).digest('hex');
}

function equalConstantTime(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function verifyPassword(password) {
  if (!isConfigured() || typeof password !== 'string') return false;
  // Compare fixed length digests rather than string contents.
  const actual = createHash('sha256').update(password).digest('hex');
  const expected = createHash('sha256').update(process.env.SITE_PASSWORD).digest('hex');
  return equalConstantTime(actual, expected);
}

export function createSession() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_AGE_SECONDS;
  const payload = `v1.${expires}`;
  return `${payload}.${signature(payload)}`;
}

export function validSession(token) {
  if (!isConfigured() || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const expires = Number(parts[1]);
  if (!Number.isSafeInteger(expires) || expires <= Date.now() / 1000) return false;
  if (expires > Date.now() / 1000 + SESSION_AGE_SECONDS) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  return equalConstantTime(signature(payload), parts[2]);
}

export function authenticated(request) {
  const cookieHeader = request.headers.get('cookie') || '';
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!cookie) return false;
  try { return validSession(decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1))); }
  catch { return false; }
}

export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true; // Non-browser callers may not send Origin.
  try { return new URL(origin).host === new URL(request.url).host; }
  catch { return false; }
}

export function noStoreJson(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
