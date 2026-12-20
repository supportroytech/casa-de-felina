import { fail, json, readBody, withDb } from '../_lib/db.js';
import { passwordOk, sessionCookie } from '../_lib/auth.js';

export const onRequestPost = ({ request, env }) => withDb(env, async (db) => {
  const { password } = await readBody(request);
  if (!password || !(await passwordOk(env, db, password))) return fail('That password does not open the door.', 401);
  const { expiresAt, header } = await sessionCookie(request, env, db);
  return new Response(JSON.stringify({ ok: true, expiresAt }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'set-cookie': header }
  });
});
