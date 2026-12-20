import { emailKey, eventStatement, fail, json, loadStore, phoneKey, putKVStatement, readBody, withDb } from '../../_lib/db.js';
import { requireAdmin } from '../../_lib/auth.js';
import { checkCode, deliveryFor, priceItems } from '../../_lib/shop.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (v, max) => String(v ?? '').trim().slice(0, max);

export function orderOut(row) {
  const parse = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
  return {
    id: row.id,
    date: row.created_at,
    status: row.status,
    customer: parse(row.customer_json, {}),
    items: parse(row.items_json, []),
    note: row.note,
    subtotal: row.subtotal,
    discount: row.discount,
    code: row.code,
    delivery: row.delivery,
    total: row.total
  };
}

export const onRequestGet = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const { results } = await db.prepare('SELECT * FROM shop_orders ORDER BY created_at DESC').all();
  return json({ orders: (results || []).map(orderOut) });
});

export const onRequestPost = ({ request, env }) => withDb(env, async (db) => {
  const body = await readBody(request);
  const c = body.customer || {};
  const customer = {
    name: text(c.name, 80),
    email: text(c.email, 120),
    phone: text(c.phone, 40),
    city: text(c.city, 60),
    address: text(c.address, 300),
    building: text(c.building, 160),
    window: text(c.window, 60),
    agreed: !!c.agreed
  };
  if (!customer.name || !EMAIL.test(customer.email) || customer.phone.replace(/\D/g, '').length < 7 || !customer.address || !customer.building) {
    return fail('Please add your name, a real email, a WhatsApp number, your street, and a building, floor, or landmark.');
  }
  if (!customer.agreed) return fail('Please read and agree to the order policy before the order can be placed.');

  const { products, settings } = await loadStore(db);
  if (!settings.open) return fail('The store is closed for now.', 409);
  const priced = priceItems(products, body.items);
  if (priced.error) return fail(priced.error, 409);

  const pk = phoneKey(customer.phone);
  const ek = emailKey(customer.email);
  let codeRow = null;
  let discount = 0;
  if (String(body.code || '').trim()) {
    const check = await checkCode(db, body.code, { subtotal: priced.subtotal, phone: pk, email: ek });
    if (check.error) return json({ error: check.error, field: 'code' }, 409);
    codeRow = check.row;
    discount = check.discount;
    const claim = await db.prepare(
      'UPDATE shop_codes SET used = used + 1 WHERE code = ? AND active = 1 AND (max_uses IS NULL OR used < max_uses)'
    ).bind(codeRow.code).run();
    if (!claim.meta?.changes) return json({ error: 'This code has just reached its limit.', field: 'code' }, 409);
  }

  const delivery = deliveryFor(settings, priced.subtotal);
  const total = Math.round((priced.subtotal - discount + delivery) * 100) / 100;
  const now = Date.now();
  for (const [id, qty] of Object.entries(priced.need)) {
    const p = products.find((x) => x.id === id);
    p.stock = Math.max(0, p.stock - qty);
  }

  const stmts = [
    db.prepare(`INSERT INTO shop_orders (created_at, status, customer_json, items_json, note, subtotal, discount, code, delivery, total, phone_key, email_key)
      VALUES (?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      now, JSON.stringify(customer), JSON.stringify(priced.lines), text(body.note, 600),
      priced.subtotal, discount, codeRow?.code || null, delivery, total, pk, ek
    ),
    db.prepare(`UPDATE shop_orders SET id = 'F' || (1040 + n) WHERE n = last_insert_rowid()`),
    db.prepare('SELECT * FROM shop_orders WHERE n = last_insert_rowid()'),
    putKVStatement(db, 'products', products),
    ...Object.entries(priced.need).filter(([id]) => id !== 'gift').map(([id, qty]) => eventStatement(db, id, 'checkout', qty))
  ];
  if (codeRow) {
    stmts.push(db.prepare(
      `INSERT INTO shop_redemptions (code, order_id, phone_key, email_key, created_at)
       VALUES (?, (SELECT id FROM shop_orders ORDER BY n DESC LIMIT 1), ?, ?, ?)`
    ).bind(codeRow.code, pk, ek, now));
  }
  let results;
  try {
    results = await db.batch(stmts);
  } catch (err) {
    if (codeRow) await db.prepare('UPDATE shop_codes SET used = MAX(0, used - 1) WHERE code = ?').bind(codeRow.code).run();
    throw err;
  }
  const order = orderOut(results[2].results[0]);
  return json({ ok: true, order });
});
