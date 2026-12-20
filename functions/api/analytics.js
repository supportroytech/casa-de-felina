import { json, withDb } from '../_lib/db.js';
import { requireAdmin } from '../_lib/auth.js';

export const onRequestGet = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const { results } = await db.prepare('SELECT product_id, kind, n FROM shop_events').all();
  const items = {};
  for (const r of results || []) {
    const it = (items[r.product_id] ??= { productId: r.product_id, clicks: 0, carts: 0, checkouts: 0 });
    if (r.kind === 'click') it.clicks = r.n;
    if (r.kind === 'cart') it.carts = r.n;
    if (r.kind === 'checkout') it.checkouts = r.n;
  }
  return json({ items: Object.values(items) });
});
