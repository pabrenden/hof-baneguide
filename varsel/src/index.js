import { DurableObject } from 'cloudflare:workers';

/* Hof varsel: tar imot «jeg er på nett» og invitasjoner fra spillet, og sender dem som varsel til telefoner som har bedt om det. */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fra64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const enc = new TextEncoder(), sett = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, ES = { name: 'ECDSA', namedCurve: 'P-256' };

// Kryptering av innholdet etter RFC 8291
async function krypter(tekst, p256dh, auth) {
  const ua = fra64(p256dh), par = await crypto.subtle.generateKey(EC, true, ['deriveBits']), min = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const felles = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) }, par.privateKey, 256));
  const ikm = await hkdf(fra64(auth), felles, sett(enc.encode('WebPush: info\0'), ua, min), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), sett(enc.encode(tekst), new Uint8Array([2]))));
  return sett(salt, new Uint8Array([0, 0, 16, 0, min.length]), min, c);
}

const VERT = /^(fcm\.googleapis\.com|.+\.push\.apple\.com|.+\.push\.services\.mozilla\.com|.+\.notify\.windows\.com)$/;
const pidOk = i => typeof i == 'string' && /^[a-z0-9]{6,20}$/.test(i), navnOk = n => String(n || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 14) || 'En spiller';

export class Lager extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.ip = new Map();
    this.sql.exec('CREATE TABLE IF NOT EXISTS ab(endpoint TEXT PRIMARY KEY, pid TEXT, p256dh TEXT, auth TEXT, blokk TEXT, t INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS brems(k TEXT PRIMARY KEY, t INTEGER)');
  }
  async nokler() {
    if (this.n) return this.n; let j = await this.ctx.storage.get('vapid');
    if (!j) { const p = await crypto.subtle.generateKey(ES, true, ['sign']); j = { priv: await crypto.subtle.exportKey('jwk', p.privateKey), pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)) }; await this.ctx.storage.put('vapid', j) }
    return this.n = { pub: j.pub, priv: await crypto.subtle.importKey('jwk', j.priv, ES, false, ['sign']) };
  }
  async send(r, data, ttl, emne) {
    const u = new URL(r.endpoint), n = await this.nokler(), d = b64(enc.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(enc.encode(JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: this.env.SIDE + '/hof-baneguide/' })));
    const jwt = d + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, n.priv, enc.encode(d)));
    const s = await fetch(r.endpoint, { method: 'POST', headers: { Authorization: `vapid t=${jwt}, k=${n.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high', Topic: emne }, body: await krypter(JSON.stringify(data), r.p256dh, r.auth) });
    if (s.status == 404 || s.status == 410) this.sql.exec('DELETE FROM ab WHERE endpoint=?', r.endpoint);
    return s.status;
  }
  // Slipper gjennom én gang per tidsrom
  brems(k, ms) { const na = Date.now(), r = this.sql.exec('SELECT t FROM brems WHERE k=?', k).toArray()[0]; if (r && na - r.t < ms) return false; this.sql.exec('INSERT OR REPLACE INTO brems VALUES(?,?)', k, na); if (Math.random() < .05) this.sql.exec('DELETE FROM brems WHERE t<?', na - 864e5); return true }
  forMange(ip) { const na = Date.now(), a = (this.ip.get(ip) || []).filter(t => na - t < 36e5); a.push(na); if (this.ip.size > 5000) this.ip.clear(); this.ip.set(ip, a); return a.length > 80 }
  async ta(sti, v, ip) {
    if (sti == '/nokkel') return { nokkel: (await this.nokler()).pub };
    if (this.forMange(ip)) return { feil: 'for mange', kode: 429 };
    if (sti == '/abonner') {
      const s = v.sub || {}, k = s.keys || {}; let u; try { u = new URL(s.endpoint) } catch { return { feil: 'adresse', kode: 400 } }
      if (!pidOk(v.pid) || !(u.protocol == 'https:' && VERT.test(u.hostname) || this.env.TEST) || s.endpoint.length > 1000 || !/^[\w-]{80,100}$/.test(k.p256dh || '') || !/^[\w-]{16,40}$/.test(k.auth || '')) return { feil: 'abonnement', kode: 400 };
      if (this.sql.exec('SELECT COUNT(*) n FROM ab').one().n > 2000) return { feil: 'fullt', kode: 507 };
      this.sql.exec('INSERT OR REPLACE INTO ab VALUES(?,?,?,?,?,?)', s.endpoint, v.pid, k.p256dh, k.auth, JSON.stringify((Array.isArray(v.blokk) ? v.blokk : []).filter(pidOk).slice(0, 100)), Date.now()); return { ok: true };
    }
    if (sti == '/av') { this.sql.exec('DELETE FROM ab WHERE endpoint=?', String(v.endpoint || '')); return { ok: true } }
    if (sti == '/hendelse') {
      if (!pidOk(v.fra)) return { feil: 'spiller', kode: 400 }; const navn = navnOk(v.navn); let mot, data, ttl, emne;
      if (v.type == 'inv') {
        if (!pidOk(v.til) || !/^[A-Z0-9]{4}$/.test(v.kode || '')) return { feil: 'invitasjon', kode: 400 }; if (!this.brems('inv:' + v.fra + ':' + v.til, 45e3)) return { ok: true, sendt: 0 };
        mot = this.sql.exec('SELECT * FROM ab WHERE pid=?', v.til).toArray(); data = { t: navn + ' inviterer deg til golf', b: 'Trykk for å bli med.', kode: v.kode }; ttl = 43200; emne = 'inv';
      } else if (v.type == 'paa') {
        if (!this.brems('paa:' + v.fra, 2 * 36e5)) return { ok: true, sendt: 0 };
        mot = this.sql.exec('SELECT * FROM ab WHERE pid<>? ORDER BY t DESC LIMIT 45', v.fra).toArray(); data = { t: navn + ' er på nett', b: 'Åpne spillet for å invitere til en runde.' }; ttl = 1800; emne = 'paa';
      } else return { feil: 'type', kode: 400 };
      const svar = await Promise.allSettled(mot.filter(r => !JSON.parse(r.blokk).includes(v.fra)).map(r => this.send(r, data, ttl, emne)));
      return { ok: true, sendt: svar.filter(s => s.status == 'fulfilled' && s.value < 300).length };
    }
    return { feil: 'finnes ikke', kode: 404 };
  }
}

export default {
  async fetch(q, env) {
    const u = new URL(q.url), h = { 'Access-Control-Allow-Origin': env.SIDE, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store' }, svar = (d, s = 200) => Response.json(d, { status: s, headers: h });
    if (q.method == 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (u.pathname == '/') return new Response('Varsler for Hof golfspill er i drift.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    let v = {};
    if (u.pathname != '/nokkel') {
      if (q.method != 'POST' || q.headers.get('Origin') != env.SIDE) return svar({ feil: 'ikke tillatt' }, 403);
      const t = await q.text(); if (t.length > 6000) return svar({ feil: 'for stort' }, 413); try { v = JSON.parse(t) } catch { return svar({ feil: 'json' }, 400) } if (!v || typeof v != 'object') return svar({ feil: 'json' }, 400);
    }
    const r = await env.LAGER.get(env.LAGER.idFromName('hof')).ta(u.pathname, v, q.headers.get('cf-connecting-ip') || '-');
    return svar(r, r.kode || 200);
  }
};
