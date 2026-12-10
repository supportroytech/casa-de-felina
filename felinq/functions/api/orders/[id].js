import { readSession, deny } from '../../_auth.js';

const STATUSES = new Set(['new', 'confirmed', 'shipped', 'delivered', 'cancelled']);

export async function onRequestPatch({ request, env, params }) {
  const session = await readSession(request, env);
  if (!session) return deny();
  if (!env.DB) return Response.json({ error: 'Database is not connected.' }, { status: 503 });
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const status = String(body.status || '');
  if (!STATUSES.has(status)) return Response.json({ error: 'Unknown status.' }, { status: 400 });
  await env.DB.prepare('UPDATE orders SET status = ? WHERE id = ?').bind(status, params.id).run();
  return Response.json({ ok: true, expiresAt: session.expiresAt });
}
