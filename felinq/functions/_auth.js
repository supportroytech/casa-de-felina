export const SESSION_MS = 30 * 60 * 1000;
const COOKIE = 'felina_admin';

function bytesToB64url(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return bytesToB64url(sig);
}

function timingSafeEqual(a, b) {
  const aa = String(a);
  const bb = String(b);
  const len = Math.max(aa.length, bb.length);
  let out = aa.length === bb.length ? 0 : 1;
  for (let i = 0; i < len; i++) out |= (aa.charCodeAt(i) || 0) ^ (bb.charCodeAt(i) || 0);
  return out === 0;
}

function secretOf(env) {
  return env.ADMIN_PASSWORD || '';
}

export function isSecure(request) {
  return new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
}

export async function readSession(request, env) {
  const secret = secretOf(env);
  if (!secret) return null;
  const raw = (request.headers.get('Cookie') || '')
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(COOKIE + '='));
  if (!raw) return null;
  const token = decodeURIComponent(raw.slice(COOKIE.length + 1));
  const dot = token.indexOf('.');
  if (dot < 1) return null;
  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = await hmac(secret, exp);
  if (!timingSafeEqual(sig, expected)) return null;
  const expiresAt = Number(exp);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;
  return { expiresAt };
}

export async function sessionCookie(env, secure) {
  const secret = secretOf(env);
  const expiresAt = Date.now() + SESSION_MS;
  const sig = await hmac(secret, String(expiresAt));
  const parts = [
    `${COOKIE}=${expiresAt}.${sig}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_MS / 1000)}`
  ];
  if (secure) parts.push('Secure');
  return { expiresAt, header: parts.join('; ') };
}

export function clearCookie(secure) {
  const parts = [`${COOKIE}=`, 'HttpOnly', 'Path=/', 'SameSite=Lax', 'Max-Age=0'];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function passwordOk(given, expected) {
  if (!expected) return false;
  return timingSafeEqual(String(given || ''), String(expected));
}

export function deny() {
  return Response.json({ error: 'Sign in required.' }, { status: 401 });
}
