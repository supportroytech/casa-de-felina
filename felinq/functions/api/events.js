const KINDS = new Set(['click', 'cart', 'checkout']);

export async function onRequestPost({ request, env }) {
  if (!env.DB) return Response.json({ error: 'Database is not connected.' }, { status: 503 });
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const productId = String(body.productId || '').trim();
  const kind = String(body.kind || '');
  const n = Math.max(1, Math.min(20, Number(body.n) || 1));
  if (!productId || !KINDS.has(kind)) {
    return Response.json({ error: 'That count could not be saved.' }, { status: 400 });
  }
  await env.DB.prepare(
    'INSERT INTO events (product_id, kind, n, created_at) VALUES (?, ?, ?, ?)'
  ).bind(productId, kind, n, Date.now()).run();
  return Response.json({ ok: true });
}
