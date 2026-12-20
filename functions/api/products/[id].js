import { cleanProductPatch, fail, json, loadStore, putKV, readBody, withDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';

export const onRequestPatch = ({ request, env, params }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const patch = cleanProductPatch(await readBody(request));
  if (!Object.keys(patch).length) return fail('Nothing to save.');
  const { products } = await loadStore(db);
  const p = products.find((x) => x.id === params.id);
  if (!p) return fail('That product does not exist.', 404);
  Object.assign(p, patch);
  await putKV(db, 'products', products);
  return json({ ok: true, product: p });
});
