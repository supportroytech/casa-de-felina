import { clearCookie } from '../_lib/auth.js';

export const onRequestPost = ({ request }) => new Response(JSON.stringify({ ok: true }), {
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'set-cookie': clearCookie(request) }
});
