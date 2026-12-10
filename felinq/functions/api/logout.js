import { clearCookie, isSecure } from '../_auth.js';

export async function onRequestPost({ request }) {
  return Response.json({ ok: true }, {
    headers: { 'Set-Cookie': clearCookie(isSecure(request)) }
  });
}
