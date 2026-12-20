import { json, loadStore, withDb } from '../_lib/db.js';

export const onRequestGet = ({ env }) => withDb(env, async (db) => {
  const { products, settings, updatedAt } = await loadStore(db);
  return json({ products, settings, updatedAt });
});
