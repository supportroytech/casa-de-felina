import { fail, json, readBody, withDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';
import { cleanCode, codeOut, normCode } from '../../_lib/shop.js';

export const onRequestPatch = ({ request, env, params }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const code = normCode(params.code);
  const row = await db.prepare('SELECT * FROM shop_codes WHERE code = ?').bind(code).first();
  if (!row) return fail('That code does not exist.', 404);
  const clean = cleanCode({ ...codeOut(row), ...(await readBody(request)) });
  if (clean.error) return fail(clean.error);
  const v = clean.value;
  await db.prepare(
    'UPDATE shop_codes SET kind = ?, value = ?, active = ?, max_uses = ?, per_customer = ?, starts_at = ?, ends_at = ?, note = ? WHERE code = ?'
  ).bind(v.kind, v.value, v.active, v.max_uses, v.per_customer, v.starts_at, v.ends_at, v.note, code).run();
  const updated = await db.prepare('SELECT * FROM shop_codes WHERE code = ?').bind(code).first();
  return json({ ok: true, code: codeOut(updated) });
});

export const onRequestDelete = ({ request, env, params }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const res = await db.prepare('DELETE FROM shop_codes WHERE code = ?').bind(normCode(params.code)).run();
  if (!res.meta?.changes) return fail('That code does not exist.', 404);
  return json({ ok: true });
});
