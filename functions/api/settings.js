import { cleanSettingsPatch, fail, getKV, json, putKV, readBody, withDb } from '../_lib/db.js';
import { requireAdmin } from '../_lib/auth.js';

export const onRequestPatch = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const patch = cleanSettingsPatch(await readBody(request));
  if (!Object.keys(patch).length) return fail('Nothing to save.');
  const current = (await getKV(db, 'settings'))?.value || {};
  const settings = { ...current, ...patch };
  await putKV(db, 'settings', settings);
  return json({ ok: true });
});
