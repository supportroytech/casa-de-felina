import { cleanProductPatch, fail, json, loadStore, putKVStatement, readBody, touchedStatement, withDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';

export const onRequestPatch = ({ request, env, params }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const patch = cleanProductPatch(await readBody(request));
  if (!Object.keys(patch).length) return fail('Nothing to save.');
  const { products } = await loadStore(db);
  const p = products.find((x) => x.id === params.id);
  if (!p) return fail('That product does not exist.', 404);
  if (p.gift) delete patch.cat;
  if (!Object.keys(patch).length) return fail('Nothing to save.');
  Object.assign(p, patch);
  await db.batch([
    putKVStatement(db, 'products', products),
    await touchedStatement(db, Object.keys(patch).map((f) => `product:${p.id}:${f}`), 'admin')
  ]);
  return json({ ok: true, product: p });
});
