import { json, withDb } from '../_lib/db.js';
import { readSession } from '../_lib/auth.js';

export const onRequestGet = ({ request, env }) => withDb(env, async (db) => {
  const session = await readSession(request, env, db);
  return json({ admin: !!session, expiresAt: session?.expiresAt || null });
});
