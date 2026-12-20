import { eventStatement, json, readBody, withDb } from '../_lib/db.js';
import { DEFAULT_PRODUCTS } from '../_lib/defaults.js';

const KINDS = ['click', 'cart'];

export const onRequestPost = ({ request, env }) => withDb(env, async (db) => {
  const { productId, kind, n } = await readBody(request);
  if (!KINDS.includes(kind) || !DEFAULT_PRODUCTS.some((p) => p.id === productId)) return json({ ok: false }, 400);
  await eventStatement(db, productId, kind, Math.max(1, Math.min(20, Math.floor(Number(n) || 1)))).run();
  return json({ ok: true });
});
