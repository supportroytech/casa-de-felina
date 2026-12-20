import { GIFT_AMOUNTS, lengthExtra } from './defaults.js';

export const CODE_RE = /^[A-Z0-9_-]{3,24}$/;
export const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const round2 = (n) => Math.round(n * 100) / 100;
const intOrNull = (v) => (v === null || v === undefined || v === '' ? null : Math.max(0, Math.floor(Number(v))));
const timeOrNull = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

export const normCode = (code) => String(code || '').trim().toUpperCase();

export function codeOut(row) {
  return {
    code: row.code,
    kind: row.kind,
    value: row.value,
    active: !!row.active,
    maxUses: row.max_uses,
    perCustomer: row.per_customer,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    used: row.used,
    note: row.note,
    createdAt: row.created_at
  };
}

export function cleanCode(body, partial = false) {
  const out = {};
  const err = (e) => ({ error: e });
  if (!partial || 'kind' in body) {
    if (!['percent', 'amount'].includes(body.kind)) return err('Choose a percentage or a fixed amount.');
    out.kind = body.kind;
  }
  if (!partial || 'value' in body) {
    const v = round2(Number(body.value));
    if (!(v > 0)) return err('The discount must be more than zero.');
    out.value = v;
  }
  if ((out.kind ?? body.kind) === 'percent' && out.value > 100) return err('A percentage discount can be at most 100.');
  if (!partial || 'maxUses' in body) {
    out.max_uses = intOrNull(body.maxUses);
    if (out.max_uses === 0 || Number.isNaN(out.max_uses)) return err('Total uses must be at least 1, or left empty for no limit.');
  }
  if (!partial || 'perCustomer' in body) {
    out.per_customer = intOrNull(body.perCustomer);
    if (out.per_customer === 0 || Number.isNaN(out.per_customer)) return err('Uses per customer must be at least 1, or left empty for no limit.');
  }
  if (!partial || 'startsAt' in body) out.starts_at = timeOrNull(body.startsAt);
  if (!partial || 'endsAt' in body) out.ends_at = timeOrNull(body.endsAt);
  if (out.starts_at && out.ends_at && out.ends_at < out.starts_at) return err('The end date must come after the start date.');
  if (!partial || 'active' in body) out.active = body.active === undefined ? 1 : body.active ? 1 : 0;
  if (!partial || 'note' in body) out.note = String(body.note || '').trim().slice(0, 120);
  return { value: out };
}

export function discountFor(row, subtotal) {
  if (!row || subtotal <= 0) return 0;
  const d = row.kind === 'percent' ? subtotal * row.value / 100 : row.value;
  return round2(Math.min(subtotal, d));
}

export async function checkCode(db, code, { subtotal, phone = '', email = '', now = Date.now() }) {
  const c = normCode(code);
  if (!c) return { error: 'Enter a code.' };
  const row = await db.prepare('SELECT * FROM shop_codes WHERE code = ?').bind(c).first();
  if (!row) return { error: 'This code does not exist.' };
  if (!row.active) return { error: 'This code is not active.' };
  if (row.starts_at && now < row.starts_at) return { error: 'This code is not active yet.' };
  if (row.ends_at && now > row.ends_at) return { error: 'This code has expired.' };
  if (row.max_uses !== null && row.used >= row.max_uses) return { error: 'This code has reached its limit.' };
  if (row.per_customer !== null && (phone || email)) {
    const used = await db.prepare(
      `SELECT COUNT(*) AS n FROM shop_redemptions WHERE code = ? AND ((? <> '' AND phone_key = ?) OR (? <> '' AND email_key = ?))`
    ).bind(c, phone, phone, email, email).first();
    if ((used?.n || 0) >= row.per_customer) {
      return { error: row.per_customer === 1 ? 'You have already used this code.' : `This code can be used ${row.per_customer} times per customer.` };
    }
  }
  return { row, discount: discountFor(row, subtotal) };
}

export function priceItems(products, items) {
  if (!Array.isArray(items) || !items.length) return { error: 'Your bag is empty.' };
  if (items.length > 40) return { error: 'Too many pieces in one order.' };
  const lines = [];
  const need = {};
  for (const it of items) {
    const p = products.find((x) => x.id === it?.pid);
    if (!p) return { error: 'A piece in your bag is no longer available. Please remove it and try again.' };
    const qty = Math.max(1, Math.min(99, Math.floor(Number(it.qty) || 1)));
    let price;
    let line;
    if (p.gift) {
      const amt = Number(it.price);
      price = GIFT_AMOUNTS.includes(amt) ? amt : p.price;
      line = { pid: p.id, name: p.name, fit: '', gift: false, fabric: '', length: '', width: '', shoulders: '', qty, price };
    } else {
      const fit = it.fit === 'self' ? 'self' : it.fit === 'expert' ? 'expert' : '';
      const fabric = it.fabric === 'Silk' ? 'Silk' : 'Satin';
      const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || lo)));
      const length = fit === 'self' ? num(it.length, 75, 150) : '';
      const width = fit === 'self' ? num(it.width, 45, 85) : '';
      const shoulders = fit === 'self' ? num(it.shoulders, 34, 50) : '';
      price = round2(p.price + (fabric === 'Silk' ? p.silk : 0) + (fit === 'self' ? lengthExtra(length) : 0));
      line = { pid: p.id, name: p.name, fit, gift: !!it.gift, fabric, length, width, shoulders, qty, price };
      if (p.lengthStyle) line.lengthStyle = p.lengthStyle;
      if (p.color) line.color = p.color;
    }
    need[p.id] = (need[p.id] || 0) + qty;
    lines.push(line);
  }
  for (const [id, qty] of Object.entries(need)) {
    const p = products.find((x) => x.id === id);
    if (p.stock < qty) return { error: p.stock > 0 ? `Only ${p.stock} of ${p.name} left. Please lower the quantity.` : `${p.name} is sold out.` };
  }
  return { lines, need, subtotal: round2(lines.reduce((a, l) => a + l.price * l.qty, 0)) };
}

export function deliveryFor(settings, subtotal) {
  return subtotal === 0 || subtotal >= settings.freeOver ? 0 : Number(settings.delivery) || 0;
}
