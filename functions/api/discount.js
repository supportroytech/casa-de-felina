import { emailKey, json, loadStore, phoneKey, readBody, withDb } from '../_lib/db.js';
import { checkCode, priceItems } from '../_lib/shop.js';

export const onRequestPost = ({ request, env }) => withDb(env, async (db) => {
  const body = await readBody(request);
  const { products } = await loadStore(db);
  const priced = priceItems(products, body.items);
  if (priced.error) return json({ error: priced.error }, 409);
  const check = await checkCode(db, body.code, {
    subtotal: priced.subtotal,
    phone: phoneKey(body.phone),
    email: emailKey(body.email)
  });
  if (check.error) return json({ error: check.error }, 409);
  const { code, kind, value } = check.row;
  return json({ ok: true, code, kind, value, subtotal: priced.subtotal, discount: check.discount });
});
