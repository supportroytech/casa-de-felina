import { cleanProductPatch, cleanSettingsPatch, fail, getKV, json, loadStore, putKVStatement, readBody, withDb } from '../_lib/db.js';
import { requireAdmin } from '../_lib/auth.js';
import { DEFAULT_PASS_HASH, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from '../_lib/defaults.js';

const PRODUCT_FIELDS = { name: 'name', price: 'price', silk: 'silk extra', stock: 'stock', cat: 'collection', visible: 'visibility', desc: 'description', tag: 'tagline' };
const SETTING_FIELDS = { whatsapp: 'WhatsApp number', delivery: 'delivery fee', freeOver: 'free delivery from', currency: 'currency', open: 'store open', cities: 'delivery areas', store: 'store name' };
const CONFLICT_DAYS = 14;
const OLD_PLACEHOLDER_WA = '96170000000';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const onRequestGet = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const since = Date.now() - CONFLICT_DAYS * 864e5;
  const conflicts = ((await getKV(db, 'import_conflicts'))?.value || []).filter((c) => c.at > since);
  return json({ conflicts });
});

export const onRequestPost = ({ request, env }) => withDb(env, async (db) => {
  const denied = await requireAdmin(request, env, db);
  if (denied) return denied;
  const body = await readBody(request);
  if (!Array.isArray(body.products) || !body.products.length) return fail('There is nothing to bring over from this browser.');

  const { products, settings } = await loadStore(db);
  const touched = (await getKV(db, 'touched'))?.value || {};
  const conflicts = (await getKV(db, 'import_conflicts'))?.value || [];
  const at = Date.now();
  let applied = 0;

  const merge = (key, label, incoming, fallback, current, set) => {
    if (incoming === undefined || same(incoming, fallback)) return;
    const mark = touched[key];
    if (!mark) {
      set(incoming);
      touched[key] = { at, by: 'import' };
      applied++;
    } else if (mark.by === 'import' && !same(incoming, current)) {
      conflicts.push({ label, kept: current, other: incoming, at });
    }
  };

  for (const raw of body.products) {
    const p = products.find((x) => x.id === raw?.id);
    const d = DEFAULT_PRODUCTS.find((x) => x.id === raw?.id);
    if (!p || !d) continue;
    const incoming = cleanProductPatch(raw);
    const fallback = cleanProductPatch(d);
    for (const [f, label] of Object.entries(PRODUCT_FIELDS)) {
      if (p.gift && f === 'desc') continue;
      merge(`product:${p.id}:${f}`, `${p.name}, ${label}`, incoming[f], fallback[f], p[f], (v) => { p[f] = v; });
    }
  }

  const incomingSettings = cleanSettingsPatch(body.settings || {});
  if (String(incomingSettings.whatsapp || '').replace(/\D/g, '') === OLD_PLACEHOLDER_WA) delete incomingSettings.whatsapp;
  const fallbackSettings = cleanSettingsPatch(DEFAULT_SETTINGS);
  for (const [k, label] of Object.entries(SETTING_FIELDS)) {
    merge(`settings:${k}`, label, incomingSettings[k], fallbackSettings[k], settings[k], (v) => { settings[k] = v; });
  }

  const stmts = [
    putKVStatement(db, 'products', products),
    putKVStatement(db, 'settings', settings),
    putKVStatement(db, 'touched', touched),
    putKVStatement(db, 'import_conflicts', conflicts.slice(-100))
  ];
  const hash = String(body.settings?.adminPass || '');
  if (/^[0-9a-f]{64}$/.test(hash) && hash !== DEFAULT_PASS_HASH && !(await getKV(db, 'admin_pass'))) {
    stmts.push(putKVStatement(db, 'admin_pass', hash));
  }
  await db.batch(stmts);
  return json({ ok: true, applied, conflicts: conflicts.filter((c) => c.at === at).length });
});
