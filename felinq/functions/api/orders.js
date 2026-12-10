import { readSession, deny } from '../_auth.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function rowToOrder(row) {
  let items = [];
  try { items = JSON.parse(row.items_json); } catch { items = []; }
  return {
    id: row.id,
    date: row.created_at,
    status: row.status,
    customer: {
      name: row.name,
      email: row.email,
      phone: row.phone,
      city: row.city,
      address: row.address
    },
    items,
    subtotal: row.subtotal,
    delivery: row.delivery,
    total: row.total,
    note: row.note,
    sample: false
  };
}

export async function onRequestGet({ request, env }) {
  const session = await readSession(request, env);
  if (!session) return deny();
  if (!env.DB) return Response.json({ error: 'Database is not connected.' }, { status: 503 });
  const { results } = await env.DB.prepare(
    'SELECT * FROM orders ORDER BY created_at DESC'
  ).all();
  return Response.json({
    orders: (results || []).map(rowToOrder),
    expiresAt: session.expiresAt
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return Response.json({ error: 'Database is not connected.' }, { status: 503 });
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim();
  if (!name || !EMAIL.test(email) || phone.replace(/\D/g, '').length < 7) {
    return Response.json({ error: 'Name, email, and a phone number are required.' }, { status: 400 });
  }
  const id = String(body.id || '').trim() || ('F' + Date.now().toString().slice(-6));
  const items = Array.isArray(body.items) ? body.items : [];
  await env.DB.prepare(`
    INSERT INTO orders (id, created_at, name, email, phone, city, address, note, items_json, subtotal, delivery, total, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      email = excluded.email,
      phone = excluded.phone,
      city = excluded.city,
      address = excluded.address,
      note = excluded.note,
      items_json = excluded.items_json,
      subtotal = excluded.subtotal,
      delivery = excluded.delivery,
      total = excluded.total
  `).bind(
    id,
    Date.now(),
    name,
    email,
    phone,
    String(body.city || ''),
    String(body.address || ''),
    String(body.note || ''),
    JSON.stringify(items),
    Number(body.subtotal) || 0,
    Number(body.delivery) || 0,
    Number(body.total) || 0
  ).run();
  return Response.json({ ok: true, id });
}
