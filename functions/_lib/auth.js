import { DEFAULT_PASS_HASH } from './defaults.js';
import { fail, getKV, putKV } from './db.js';

export const SESSION_MS = 12 * 60 * 60 * 1000;
const COOKIE = 'felina_admin';
const enc = new TextEncoder();

function b64url(buf) {
  let s = '';
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function sha256Hex(value) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(String(value)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function same(a, b) {
  const x = String(a);
  const y = String(b);
  let out = x.length === y.length ? 0 : 1;
  for (let i = 0; i < Math.max(x.length, y.length); i++) out |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return out === 0;
}

async function sessionSecret(env, db) {
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  const stored = await getKV(db, 'session_secret');
  if (stored?.value) return stored.value;
  const fresh = b64url(crypto.getRandomValues(new Uint8Array(32)));
  await db.prepare(
    'INSERT INTO shop_kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO NOTHING'
  ).bind('session_secret', JSON.stringify(fresh), Date.now()).run();
  return (await getKV(db, 'session_secret')).value;
}

async function sign(secret, value) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(value)));
}

export async function passHash(db) {
  return (await getKV(db, 'admin_pass'))?.value || DEFAULT_PASS_HASH;
}

export async function passwordOk(env, db, given) {
  if (env.ADMIN_PASSWORD && same(given, env.ADMIN_PASSWORD)) return true;
  return same(await sha256Hex(given), await passHash(db));
}

export async function setPassword(db, next) {
  await putKV(db, 'admin_pass', await sha256Hex(next));
}

const secure = (request) => new URL(request.url).protocol === 'https:';

export async function sessionCookie(request, env, db) {
  const expiresAt = Date.now() + SESSION_MS;
  const sig = await sign(await sessionSecret(env, db), String(expiresAt));
  const parts = [`${COOKIE}=${expiresAt}.${sig}`, 'HttpOnly', 'Path=/', 'SameSite=Lax', `Max-Age=${SESSION_MS / 1000}`];
  if (secure(request)) parts.push('Secure');
  return { expiresAt, header: parts.join('; ') };
}

export function clearCookie(request) {
  const parts = [`${COOKIE}=`, 'HttpOnly', 'Path=/', 'SameSite=Lax', 'Max-Age=0'];
  if (secure(request)) parts.push('Secure');
  return parts.join('; ');
}

export async function readSession(request, env, db) {
  const raw = (request.headers.get('Cookie') || '').split(';').map((s) => s.trim()).find((s) => s.startsWith(COOKIE + '='));
  if (!raw) return null;
  const token = decodeURIComponent(raw.slice(COOKIE.length + 1));
  const dot = token.indexOf('.');
  if (dot < 1) return null;
  const exp = token.slice(0, dot);
  if (!same(token.slice(dot + 1), await sign(await sessionSecret(env, db), exp))) return null;
  const expiresAt = Number(exp);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;
  return { expiresAt };
}

export async function requireAdmin(request, env, db) {
  return (await readSession(request, env, db)) ? null : fail('Sign in required.', 401);
}
