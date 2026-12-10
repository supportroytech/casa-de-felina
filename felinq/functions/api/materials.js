import { readSession, deny } from '../_auth.js';

const DEFAULTS = {
  satin: {
    name: 'Satin',
    note: 'Elegant designs with a soft, liquid sheen, and a more accessible way into FELINA.'
  },
  silk: {
    name: 'Natural Silk',
    note: 'Crafted from natural silk for the woman who wants the real thing, every morning.'
  }
};

const KEYS = ['satin_name', 'satin_note', 'silk_name', 'silk_note'];

function clean(value, max) {
  return String(value || '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function fromMap(map) {
  return {
    satin: {
      name: map.satin_name || DEFAULTS.satin.name,
      note: map.satin_note || DEFAULTS.satin.note
    },
    silk: {
      name: map.silk_name || DEFAULTS.silk.name,
      note: map.silk_note || DEFAULTS.silk.note
    }
  };
}

async function readMaterials(env) {
  if (!env.DB) return structuredClone(DEFAULTS);
  try {
    const { results } = await env.DB.prepare(
      'SELECT key, value FROM settings WHERE key IN (?, ?, ?, ?)'
    ).bind(...KEYS).all();
    const map = {};
    for (const row of results || []) map[row.key] = row.value;
    return fromMap(map);
  } catch {
    return structuredClone(DEFAULTS);
  }
}

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
}

export async function onRequestGet({ env }) {
  return json(await readMaterials(env));
}

export async function onRequestPut({ request, env }) {
  const session = await readSession(request, env);
  if (!session) return deny();
  if (!env.DB) return json({ error: 'Database is not connected.' }, 503);
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const satinName = clean(body.satinName, 40);
  const silkName = clean(body.silkName, 40);
  const satinNote = clean(body.satinNote, 240);
  const silkNote = clean(body.silkNote, 240);
  if (!satinName || !silkName || !satinNote || !silkNote) {
    return json({ error: 'Each material needs a name and a short line for the site.' }, 400);
  }
  const rows = [
    ['satin_name', satinName],
    ['satin_note', satinNote],
    ['silk_name', silkName],
    ['silk_note', silkNote]
  ];
  await env.DB.batch(rows.map(([key, value]) =>
    env.DB.prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    ).bind(key, value)
  ));
  return json(await readMaterials(env));
}
