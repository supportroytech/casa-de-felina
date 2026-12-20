import { cleanProductPatch, cleanSettingsPatch, fail, json, loadStore, putKVStatement, readBody, withDb } from '../_lib/db.js';
import { requireAdmin } from '../_lib/auth.js';
import { DEFAULT_PASS_HASH } from '../_lib/defaults.js';

export const onRequestPost = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const body = await readBody(request);
  if (!Array.isArray(body.products) || !body.products.length) return fail('There is nothing to upload from this browser.');
  const { products, settings } = await loadStore(db);
  for (const incoming of body.products) {
    const p = products.find((x) => x.id === incoming?.id);
    if (p) Object.assign(p, cleanProductPatch(incoming));
  }
  const stmts = [
    putKVStatement(db, 'products', products),
    putKVStatement(db, 'settings', { ...settings, ...cleanSettingsPatch(body.settings || {}) })
  ];
  const hash = String(body.settings?.adminPass || '');
  if (/^[0-9a-f]{64}$/.test(hash) && hash !== DEFAULT_PASS_HASH) stmts.push(putKVStatement(db, 'admin_pass', hash));
  await db.batch(stmts);
  return json({ ok: true });
});
