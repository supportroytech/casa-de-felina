import { DEFAULT_PRODUCTS, DEFAULT_SETTINGS, GIFT_DESC } from './defaults.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS shop_kv (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS shop_orders (
    n INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT UNIQUE,
    created_at INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    customer_json TEXT NOT NULL,
    items_json TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    subtotal REAL NOT NULL DEFAULT 0,
    discount REAL NOT NULL DEFAULT 0,
    code TEXT,
    delivery REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL DEFAULT 0,
    phone_key TEXT NOT NULL DEFAULT '',
    email_key TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE INDEX IF NOT EXISTS shop_orders_created ON shop_orders (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS shop_codes (
    code TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    value REAL NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    max_uses INTEGER,
    per_customer INTEGER,
    starts_at INTEGER,
    ends_at INTEGER,
    used INTEGER NOT NULL DEFAULT 0,
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS shop_redemptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL,
    order_id TEXT NOT NULL,
    phone_key TEXT NOT NULL DEFAULT '',
    email_key TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS shop_redemptions_code ON shop_redemptions (code)`,
  `CREATE TABLE IF NOT EXISTS shop_events (
    product_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    n INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (product_id, kind)
  )`
];

let ready = null;

export function ensureSchema(env) {
  if (!ready) {
    ready = env.DB.batch(SCHEMA.map((sql) => env.DB.prepare(sql))).catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

export function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
}

export function fail(message, status = 400) {
  return json({ error: message }, status);
}

export async function withDb(env, run) {
  if (!env.DB) return fail('The shared database is not connected.', 503);
  await ensureSchema(env);
  return run(env.DB);
}

export async function readBody(request) {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? body : {};
  } catch {
    return {};
  }
}

export async function getKV(db, key) {
  const row = await db.prepare('SELECT value, updated_at FROM shop_kv WHERE key = ?').bind(key).first();
  if (!row) return null;
  try {
    return { value: JSON.parse(row.value), updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

export function putKVStatement(db, key, value) {
  return db.prepare(
    'INSERT INTO shop_kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
  ).bind(key, JSON.stringify(value), Date.now());
}

export function putKV(db, key, value) {
  return putKVStatement(db, key, value).run();
}

const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max);
const amount = (v) => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);

export function cleanProductPatch(patch) {
  const out = {};
  if ('name' in patch) out.name = text(patch.name, 80);
  if ('tag' in patch) out.tag = text(patch.tag, 80);
  if ('desc' in patch) out.desc = String(patch.desc ?? '').trim().slice(0, 1000);
  if ('price' in patch) out.price = amount(patch.price);
  if ('silk' in patch) out.silk = amount(patch.silk);
  if ('stock' in patch) out.stock = Math.max(0, Math.floor(Number(patch.stock) || 0));
  if ('cat' in patch && ROBE_CATS.includes(patch.cat)) out.cat = patch.cat;
  if ('visible' in patch) out.visible = !!patch.visible;
  if (out.name === '') delete out.name;
  return out;
}

export function cleanSettingsPatch(patch) {
  const out = {};
  if ('store' in patch) out.store = text(patch.store, 60) || DEFAULT_SETTINGS.store;
  if ('whatsapp' in patch) out.whatsapp = text(patch.whatsapp, 40);
  if ('delivery' in patch) out.delivery = amount(patch.delivery);
  if ('freeOver' in patch) out.freeOver = amount(patch.freeOver);
  if ('currency' in patch) out.currency = text(patch.currency, 4) || DEFAULT_SETTINGS.currency;
  if ('open' in patch) out.open = !!patch.open;
  if ('cities' in patch) out.cities = text(patch.cities, 400) || DEFAULT_SETTINGS.cities;
  for (const k of ['satinName', 'silkName']) if (k in patch) out[k] = text(patch[k], 40) || DEFAULT_SETTINGS[k];
  for (const k of ['satinNote', 'silkNote']) if (k in patch) out[k] = text(patch[k], 240) || DEFAULT_SETTINGS[k];
  if (out.whatsapp === '') delete out.whatsapp;
  return out;
}

const ROBE_CATS = ['short', 'long'];
const EDITABLE = ['name', 'tag', 'desc', 'price', 'silk', 'stock', 'cat', 'visible'];

export async function loadStore(db) {
  const [p, s] = await Promise.all([getKV(db, 'products'), getKV(db, 'settings')]);
  const stored = Array.isArray(p?.value) ? p.value : [];
  const products = DEFAULT_PRODUCTS.map((d) => {
    const out = structuredClone(d);
    const saved = stored.find((x) => x?.id === d.id);
    if (saved) for (const f of EDITABLE) if (f in saved) out[f] = saved[f];
    if (out.gift) {
      out.cat = 'gift';
      out.desc = GIFT_DESC;
    } else if (!ROBE_CATS.includes(out.cat)) out.cat = d.cat;
    return out;
  });
  const settings = { ...DEFAULT_SETTINGS, ...(s?.value || {}) };
  return {
    products,
    settings,
    updatedAt: Math.max(p?.updatedAt || 0, s?.updatedAt || 0) || null,
    saved: !!(p || s)
  };
}

export async function touchedStatement(db, keys, by) {
  const touched = (await getKV(db, 'touched'))?.value || {};
  const at = Date.now();
  for (const k of keys) touched[k] = { at, by };
  return putKVStatement(db, 'touched', touched);
}

export function eventStatement(db, productId, kind, n) {
  return db.prepare(
    'INSERT INTO shop_events (product_id, kind, n) VALUES (?, ?, ?) ON CONFLICT(product_id, kind) DO UPDATE SET n = n + excluded.n'
  ).bind(productId, kind, n);
}

export const phoneKey = (phone) => String(phone || '').replace(/\D/g, '').replace(/^00/, '').replace(/^961/, '').replace(/^0+/, '');
export const emailKey = (email) => String(email || '').trim().toLowerCase();
