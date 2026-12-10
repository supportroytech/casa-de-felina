import { readSession, deny } from '../_auth.js';

export async function onRequestGet({ request, env }) {
  const session = await readSession(request, env);
  if (!session) return deny();
  return Response.json({ ok: true, expiresAt: session.expiresAt });
}
