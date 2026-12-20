import { fail, json, readBody, withDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';
import { STATUSES } from '../../_lib/shop.js';

export const onRequestPatch = ({ request, env, params }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const { status } = await readBody(request);
  if (!STATUSES.includes(status)) return fail('Unknown status.');
  const res = await db.prepare('UPDATE shop_orders SET status = ? WHERE id = ?').bind(status, params.id).run();
  if (!res.meta?.changes) return fail('That order does not exist.', 404);
  return json({ ok: true });
});
