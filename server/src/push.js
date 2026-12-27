/* Kryptering og signering av varsler til telefoner (Web Push, RFC 8291). */
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const fra64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const enc = new TextEncoder(), sett = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, ES_ = { name: 'ECDSA', namedCurve: 'P-256' };
export const ES = ES_, enk = enc;

// Kryptering av innholdet etter RFC 8291
export async function krypter(tekst, p256dh, auth) {
  const ua = fra64(p256dh), par = await crypto.subtle.generateKey(EC, true, ['deriveBits']), min = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const felles = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) }, par.privateKey, 256));
  const ikm = await hkdf(fra64(auth), felles, sett(enc.encode('WebPush: info\0'), ua, min), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), sett(enc.encode(tekst), new Uint8Array([2]))));
  return sett(salt, new Uint8Array([0, 0, 16, 0, min.length]), min, c);
}

