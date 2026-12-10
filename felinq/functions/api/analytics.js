import { readSession, deny } from '../_auth.js';

export async function onRequestGet({ request, env }) {
  const session = await readSession(request, env);
  if (!session) return deny();
  if (!env.DB) return Response.json({ error: 'Database is not connected.' }, { status: 503 });
  const { results } = await env.DB.prepare(`
    SELECT product_id AS productId,
      SUM(CASE WHEN kind = 'click' THEN n ELSE 0 END) AS clicks,
      SUM(CASE WHEN kind = 'cart' THEN n ELSE 0 END) AS carts,
      SUM(CASE WHEN kind = 'checkout' THEN n ELSE 0 END) AS checkouts
    FROM events
    GROUP BY product_id
  `).all();
  const items = (results || []).map((row) => ({
    productId: row.productId,
    clicks: Number(row.clicks) || 0,
    carts: Number(row.carts) || 0,
    checkouts: Number(row.checkouts) || 0
  }));
  return Response.json({ items, expiresAt: session.expiresAt });
}
