import { fail, json, readBody, withDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';
import { CODE_RE, cleanCode, codeOut, normCode } from '../../_lib/shop.js';

export const onRequestGet = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const { results } = await db.prepare('SELECT * FROM shop_codes ORDER BY created_at DESC').all();
  return json({ codes: (results || []).map(codeOut) });
});

export const onRequestPost = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const body = await readBody(request);
  const code = normCode(body.code);
  if (!CODE_RE.test(code)) return fail('Codes use 3 to 24 letters, numbers, dashes or underscores.');
  const clean = cleanCode(body);
  if (clean.error) return fail(clean.error);
  const v = clean.value;
  const res = await db.prepare(
    `INSERT INTO shop_codes (code, kind, value, active, max_uses, per_customer, starts_at, ends_at, used, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?) ON CONFLICT(code) DO NOTHING`
  ).bind(code, v.kind, v.value, v.active, v.max_uses, v.per_customer, v.starts_at, v.ends_at, v.note, Date.now()).run();
  if (!res.meta?.changes) return fail('A code with that name already exists.', 409);
  const row = await db.prepare('SELECT * FROM shop_codes WHERE code = ?').bind(code).first();
  return json({ ok: true, code: codeOut(row) });
});
