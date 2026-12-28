// Web Push: VAPID imzası (RFC 8292) ve içerik şifreleme (RFC 8291, aes128gcm)
const te = new TextEncoder();
export const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', namedCurve: 'P-256' };

export async function newVapid() {
  const k = await crypto.subtle.generateKey(SIG, true, ['sign', 'verify']);
  return { pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
}
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
// test: RFC örneğini doğrulamak için sabit anahtar ve tuz
export async function encrypt(text, p256dh, auth, test) {
  const ua = unb64u(p256dh), sec = unb64u(auth), salt = test?.salt || crypto.getRandomValues(new Uint8Array(16));
  const me = test?.keys || (await crypto.subtle.generateKey(EC, true, ['deriveBits']));
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, me.privateKey, 256));
  const ikm = await hkdf(sec, shared, cat(te.encode('WebPush: info\0'), ua, pub), 32);
  const cek = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cek, cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, pub.length]), pub, ct);
}
async function jwt(vapid, aud, sub) {
  const head = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), body = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 43200, sub })));
  const key = await crypto.subtle.importKey('jwk', vapid.jwk, SIG, false, ['sign']);
  return `${head}.${body}.${b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(`${head}.${body}`)))}`;
}
// Yalnızca bilinen bildirim servislerine istek gönderilir
const HOSTS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com)$/;
export function validSub(s) {
  try {
    const u = new URL(s.endpoint);
    return u.protocol === 'https:' && !u.port && HOSTS.test(u.hostname) && s.endpoint.length < 1500 && unb64u(s.p256dh).length === 65 && unb64u(s.auth).length === 16;
  } catch { return false; }
}
// 'ok' | 'gone' (cihaz bildirimi kapatmış) | 'fail'
export async function send(sub, data, vapid, origin, urgent) {
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { authorization: `vapid t=${await jwt(vapid, new URL(sub.endpoint).origin, origin)}, k=${vapid.pub}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: urgent ? '21600' : '43200', urgency: urgent ? 'high' : 'normal' },
    body: await encrypt(JSON.stringify(data), sub.p256dh, sub.auth),
  });
  if (r.status === 404 || r.status === 410) return 'gone';
  if (!r.ok) { console.error('bildirim', r.status, (await r.text()).slice(0, 200)); return 'fail'; }
  return 'ok';
}
