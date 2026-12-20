import { fail, json, readBody, withDb } from '../_lib/db.js';
import { passwordOk, requireAdmin, setPassword } from '../_lib/auth.js';

export const onRequestPut = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const { current, next } = await readBody(request);
  if (!(await passwordOk(env, db, current || ''))) return fail('Current password is wrong.', 403);
  if (String(next || '').length < 8) return fail('Use at least 8 characters.');
  await setPassword(db, String(next));
  return json({ ok: true });
});
