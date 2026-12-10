import { passwordOk, sessionCookie, isSecure } from '../_auth.js';

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD) {
    return Response.json({ error: 'The admin password is not set on this deployment yet.' }, { status: 503 });
  }
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  if (!passwordOk(body.password, env.ADMIN_PASSWORD)) {
    return Response.json({ error: 'That password does not open the door.' }, { status: 401 });
  }
  const session = await sessionCookie(env, isSecure(request));
  return Response.json({ ok: true, expiresAt: session.expiresAt }, {
    headers: { 'Set-Cookie': session.header }
  });
}
