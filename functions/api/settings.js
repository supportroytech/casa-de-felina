import { cleanSettingsPatch, fail, getKV, json, putKVStatement, readBody, touchedStatement, withDb } from '../_lib/db.js';
import { requireAdmin } from '../_lib/auth.js';

export const onRequestPatch = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const patch = cleanSettingsPatch(await readBody(request));
  if (!Object.keys(patch).length) return fail('Nothing to save.');
  const current = (await getKV(db, 'settings'))?.value || {};
  await db.batch([
    putKVStatement(db, 'settings', { ...current, ...patch }),
    await touchedStatement(db, Object.keys(patch).map((k) => `settings:${k}`), 'admin')
  ]);
  return json({ ok: true });
});
