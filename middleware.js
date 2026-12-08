// Vercel Routing Middleware for the hub's static copy (Dec 6, 2026). Copied to site/middleware.js by tools/build_site.js.
// Every path (the page, manifest, icons, sync/*.json, db/*.json) needs a valid login cookie. The password lives ONLY in the Vercel
// environment variable HUB_PASSWORD; it is never written in code, chat or commits. If it is missing, the site refuses everything.
// Login: a small form posts to /__hub_login; on the right password the browser gets an HttpOnly cookie holding an HMAC of a fixed
// label keyed by the password (not the password), valid 90 days, so the iPhone home-screen app stays signed in. /__hub_logout clears it.
import { next } from '@vercel/functions';

export const config = { matcher: '/(.*)' }; // every path, including /sync/*.json and /db/*.json

// LOCKED = false (Dec 8, Joe): the site is open to anyone with the link so a friend can see the model. Still read-only and noindex
// (vercel.json). Set it back to true and ship to restore the password lock exactly as before.
export const LOCKED = false;

const COOKIE = 'hub_auth', MAX_AGE = 90 * 24 * 3600, LABEL = 'tysworld-hub v1';
const enc = new TextEncoder();

async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
  return Array.from(s, b => b.toString(16).padStart(2, '0')).join('');
}
// constant-time comparison of two hex strings of the same length
function same(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; }
function cookieOf(req, name) { const c = req.headers.get('cookie') || ''; const m = c.split(/;\s*/).find(x => x.startsWith(name + '=')); return m ? decodeURIComponent(m.slice(name.length + 1)) : null; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeNext = p => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/__hub')) ? p : '/';

function loginPage(nextPath, wrong) {
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#05080c"><meta name="robots" content="noindex"><title>Fantasy Basketball Hub</title>
<style>:root{color-scheme:dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#05080c;color:#e6f0f7;font:16px/1.5 system-ui,-apple-system,sans-serif;padding:16px;box-sizing:border-box}
form{width:min(360px,100%);padding:24px;border:1px solid rgba(46,230,255,.42);border-radius:18px;background:rgba(14,22,31,.8)}h1{margin:0 0 4px;font-size:24px}p{margin:0 0 16px;color:#93a6b7}
input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border-radius:10px;border:1px solid rgba(130,190,230,.3);background:#0c141d;color:#e6f0f7}
button{margin-top:12px;width:100%;min-height:44px;font-size:16px;font-weight:700;border:0;border-radius:999px;background:#2ee6ff;color:#02141a}.e{color:#ff5470;margin:10px 0 0}</style></head>
<body><form method="post" action="/__hub_login"><h1>Fantasy Basketball Hub</h1><p>Enter the hub password.</p>
<input type="hidden" name="next" value="${esc(nextPath)}"><input id="pw" name="password" type="password" autocomplete="current-password" required autofocus aria-label="Password">
<button type="submit">Open the hub</button>${wrong ? '<p class="e">Wrong password.</p>' : ''}</form></body></html>`,
    { status: 401, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

export default async function middleware(request) {
  if (!LOCKED) {
    const p = new URL(request.url).pathname;
    if (p.startsWith('/__hub_')) return new Response(null, { status: 303, headers: { location: '/', 'cache-control': 'no-store' } });
    return next();
  }
  const secret = process.env.HUB_PASSWORD;
  if (!secret) return new Response('This site is locked: HUB_PASSWORD is not set in Vercel.', { status: 503, headers: { 'cache-control': 'no-store' } });
  const url = new URL(request.url);
  const token = await hmac(secret, LABEL);
  if (url.pathname === '/__hub_logout') return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store' } });
  if (url.pathname === '/__hub_login' && request.method === 'POST') {
    let pw = '', nx = '/';
    try { const f = await request.formData(); pw = String(f.get('password') || ''); nx = safeNext(String(f.get('next') || '/')); } catch (e) {}
    // compare HMACs, not the raw strings, so the comparison takes the same time whatever was typed
    if (same(await hmac(pw, LABEL), token)) return new Response(null, { status: 303, headers: { location: nx, 'set-cookie': `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store' } });
    return loginPage(nx, true);
  }
  if (same(cookieOf(request, COOKIE), token)) return next();
  return loginPage(safeNext(url.pathname + url.search), false);
}
