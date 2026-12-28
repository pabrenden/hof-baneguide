import { DurableObject } from 'cloudflare:workers';
import './vinter.js';
import SOMMER from './sommer.js';
import { b64, fra64, krypter, ES, enk } from './push.js';

/* Hof server. Alt ligger i ett objekt med egen database, så rekkefølgen alltid er riktig.
   Meldinger: /mqtt. Spillere: /inn /kode /hent. Live stemme: /lyd. Vintersesongen: /sesong /med /start /hull /krav. Hall of Fame: /fame /rekord /vinn. Admin: /admin. Varsler: /nokkel /abonner /av /hendelse. */
const V = globalThis.HofVinter, dek = new TextDecoder();
const ADMIN = { kty: 'EC', crv: 'P-256', x: 'JpJ9eomfmkb6tiuC6ZFgH-SuaLPvwPcT8-aWxcCFSkA', y: 'a9hXpObbvFVBon746GzOhYgGcqyvxC53kwYA-P6XTRs' };
const VERT = /^(fcm\.googleapis\.com|.+\.push\.apple\.com|.+\.push\.services\.mozilla\.com|.+\.notify\.windows\.com)$/;
const pidOk = i => typeof i == 'string' && /^[a-z0-9]{6,20}$/.test(i), navnOk = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'En spiller';
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sha = async s => hex(await crypto.subtle.digest('SHA-256', enk.encode(s)));
const TEGN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', tegn = n => { const o = []; while (o.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 256 - 256 % TEGN.length && o.length < n) o.push(TEGN[b % TEGN.length]); return o.join('') };
const feil = (f, kode = 400) => ({ feil: f, kode });
// Så mange timer etter midnatt kan en runde fortsettes, og så lenge tas et forsinket hull imot
const FERDIG = 4, SENT = 12;

/* ---------- MQTT 5, bare den delen spillet bruker ---------- */
const len = n => { const o = []; do { let b = n & 127; n >>= 7; if (n) b |= 128; o.push(b) } while (n); return o };
const publiser = (emne, d) => { const e = enk.encode(emne), n = len(2 + e.length + 1 + d.length), o = new Uint8Array(1 + n.length + 2 + e.length + 1 + d.length); o[0] = 0x31; o.set(n, 1); let i = 1 + n.length; o[i++] = e.length >> 8; o[i++] = e.length & 255; o.set(e, i); i += e.length; o[i++] = 0; o.set(d, i); return o };
const varint = (d, p) => { let v = 0, k = 1, x; do { x = d[p++]; v += (x & 127) * k; k *= 128 } while (x & 128 && k < 3e8); return [v, p] };
const streng = (d, p) => { const n = d[p] << 8 | d[p + 1]; return [dek.decode(d.subarray(p + 2, p + 2 + n)), p + 2 + n] };
const EMNE = /^hofgolf2\/[0-9a-f]{20}\/[\w\/-]{1,80}$/;

export class Lager extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.ip = new Map(); this.igjen = new Map(); this.tempo = new WeakMap();
    for (const q of ['ab(endpoint TEXT PRIMARY KEY, pid TEXT, p256dh TEXT, auth TEXT, blokk TEXT, t INTEGER)', 'brems(k TEXT PRIMARY KEY, t INTEGER)',
      'ret(emne TEXT PRIMARY KEY, d BLOB, ut INTEGER)', 'spiller(pid TEXT PRIMARY KEY, navn TEXT, kode TEXT, t INTEGER, sommer INTEGER)', 'nokkel(h TEXT PRIMARY KEY, pid TEXT, t INTEGER)',
      'runde(serie TEXT, dato TEXT, pid TEXT, start INTEGER, hc INTEGER, s TEXT, ferdig INTEGER, slag INTEGER, d INTEGER, v INTEGER, PRIMARY KEY(serie, dato, pid))',
      'krav(pid TEXT PRIMARY KEY, n INTEGER, t INTEGER)', 'med(pid TEXT PRIMARY KEY, t INTEGER, navn TEXT)', 'rekord(hull INTEGER, tee INTEGER, pid TEXT, slag INTEGER, t INTEGER, PRIMARY KEY(hull,tee,pid))', 'vinn(id TEXT PRIMARY KEY, pid TEXT, navn TEXT, res TEXT, d TEXT, av INTEGER, t INTEGER)', 'stemme(id TEXT, av TEXT, pid TEXT, PRIMARY KEY(id,av))', 'kopi(dag TEXT PRIMARY KEY, j TEXT)', 'tale(id TEXT PRIMARY KEY, pid TEXT, t INTEGER, d BLOB)']) this.sql.exec('CREATE TABLE IF NOT EXISTS ' + q);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('.', ','));
    ctx.blockConcurrencyWhile(async () => {
      this.lobby = 'hofgolf2/' + (await sha('emne:' + (env.LOBBY || 'lobby-1'))).slice(0, 20) + '/';
      for (const r of this.sql.exec('SELECT * FROM ret')) this.igjen.set(r.emne, { d: new Uint8Array(r.d), ut: r.ut });
      if (!await ctx.storage.getAlarm()) await ctx.storage.setAlarm(Date.now() + 6e4);
    });
  }
  naa() { return Date.now() + (+this.env.FORSKYV || 0) }
  en(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] || null }
  alle(q, ...a) { return this.sql.exec(q, ...a).toArray() }
  // Slipper gjennom én gang per tidsrom
  brems(k, ms) { const na = Date.now(), r = this.en('SELECT t FROM brems WHERE k=?', k); if (r && na - r.t < ms) return false; this.sql.exec('INSERT OR REPLACE INTO brems VALUES(?,?)', k, na); return true }
  forMange(ip, n, hva = '') { const na = Date.now(), k = ip + hva, a = (this.ip.get(k) || []).filter(t => na - t < 36e5); a.push(na); if (this.ip.size > 5000) this.ip.clear(); this.ip.set(k, a); return a.length > n }

  /* ---------- meldinger ---------- */
  async fetch(q) {
    if (q.headers.get('Upgrade') != 'websocket') return new Response('', { status: 426 });
    const ip = q.headers.get('cf-connecting-ip') || '-', W = this.ctx.getWebSockets(); if (W.length > 2000 || this.ctx.getWebSockets(ip).length > 60) return new Response('fullt', { status: 503 });
    const u = new URL(q.url), [a, b] = Object.values(new WebSocketPair());
    if (u.pathname == '/lyd') {
      const rom = u.searchParams.get('rom') || ''; if (!/^(klubb|[A-Z0-9]{4})$/.test(rom)) return new Response('', { status: 400 }); if (this.forMange(ip, 400, 'lyd')) return new Response('', { status: 429 });
      this.ctx.acceptWebSocket(b, [ip, 'lyd:' + rom]); b.serializeAttachment({ l: rom, i: '', t: Date.now() }); return new Response(null, { status: 101, webSocket: a });
    }
    this.ctx.acceptWebSocket(b, [ip]); b.serializeAttachment({ p: '', i: '' });
    return new Response(null, { status: 101, webSocket: a, headers: { 'Sec-WebSocket-Protocol': 'mqtt' } });
  }
  async webSocketMessage(w, m) {
    const A = w.deserializeAttachment(); if (A && A.l) return this.lyd(w, A, m); if (typeof m == 'string') return; const b = new Uint8Array(m), na = Date.now(); let T = this.tempo.get(w); if (!T || na - T.t > 1e4) this.tempo.set(w, T = { t: na, n: 0 }); if (++T.n > 250) { w.close(1008); return }
    try {
      for (let i = 0; i < b.length;) {
        const t = b[i] >> 4, q = b[i] >> 1 & 3, [n, p] = varint(b, i + 1), d = b.subarray(p, p + n); if (d.length < n || n > 7000) { w.close(1002); return } i = p + n;
        if (t == 1) await this.koblet(w, d); else if (t == 8) this.lytt(w, d); else if (t == 3) this.inn(w, d, q); else if (t == 12) w.send(new Uint8Array([0xD0, 0])); else if (t == 14) w.close(1000);
      }
    } catch (e) { console.error(e); try { w.close(1011) } catch { } }
  }
  webSocketClose(w) { const a = w.deserializeAttachment(); try { w.close() } catch { } if (a && a.l && a.k) this.lydListe(a.l, w) }
  webSocketError(w) { const a = w.deserializeAttachment(); if (a && a.l && a.k) this.lydListe(a.l, w) }

  /* ---------- live stemme ----------
     Et rom er enten «klubb», for alle som spiller eller ser på, eller koden til en runde, for dem som spiller sammen.
     Første melding er nøkkelen. Etter det sendes små lydpakker rett videre til de andre i rommet, og ingenting lagres. */
  async lyd(w, a, m) {
    if (typeof m == 'string') {
      if (m == '?') { w.send(this.lydFolk(a.l)); return } if (m.length > 300) return; let v; try { v = JSON.parse(m) } catch { return } const i = v && v.nokkel ? await this.hvem(v.nokkel) : '';
      if (!i && a.l != 'klubb') { w.close(4001); return } a.i = i; a.k = 1; w.serializeAttachment(a); this.lydListe(a.l); return;
    }
    if (!a.i || m.byteLength < 12 || m.byteLength > 1400) return; const na = Date.now(); let T = this.tempo.get(w); if (!T || na - T.t > 1e4) this.tempo.set(w, T = { t: na, n: 0 }); if (++T.n > 110) return;
    const p = enk.encode(a.i), o = new Uint8Array(1 + p.length + m.byteLength); o[0] = p.length; o.set(p, 1); o.set(new Uint8Array(m), 1 + p.length);
    for (const x of this.ctx.getWebSockets('lyd:' + a.l)) if (x != w) try { if (x.deserializeAttachment().i != a.i) x.send(o) } catch { }
  }
  // Den som ikke har gitt lyd fra seg på en stund, har mistet nettet og tas ut
  lydFolk(rom, uten) {
    const na = Date.now(), M = new Map(); let n = 0; for (const x of this.ctx.getWebSockets('lyd:' + rom)) { if (x == uten) continue; const a = x.deserializeAttachment(), s = this.ctx.getWebSocketAutoResponseTimestamp(x); if (na - Math.max(a.t, s ? +s : 0) > 9e4) { try { x.close(4002) } catch { } continue } if (a.i) M.set(a.i, 1); else n++ }
    return JSON.stringify({ n: n + M.size, m: [...M.keys()].slice(0, 60).map(i => [i, (this.en('SELECT navn FROM spiller WHERE pid=?', i) || {}).navn || 'En spiller']) });
  }
  lydListe(rom, uten) { const t = this.lydFolk(rom, uten); for (const x of this.ctx.getWebSockets('lyd:' + rom)) if (x != uten) try { x.send(t) } catch { } }
  async koblet(w, d) {
    let p = streng(d, 0)[1] + 1; const f = d[p]; p += 3; let n; [n, p] = varint(d, p); p += n; [, p] = streng(d, p); let i = '', k = '';
    if (f & 0x80) [i, p] = streng(d, p); if (f & 0x40) [k, p] = streng(d, p);
    const a = w.deserializeAttachment(); a.i = i && k && await this.hvem(k) == i ? i : ''; w.serializeAttachment(a); w.send(new Uint8Array([0x20, 3, 0, 0, 0]));
  }
  lytt(w, d) {
    let [n, p] = varint(d, 2); const [e] = streng(d, p + n), pre = e.replace(/#$/, ''); if (!/^hofgolf2\/[0-9a-f]{20}\/$/.test(pre)) { w.send(new Uint8Array([0x90, 4, d[0], d[1], 0, 0x8F])); return }
    const a = w.deserializeAttachment(); a.p = pre; w.serializeAttachment(a); w.send(new Uint8Array([0x90, 4, d[0], d[1], 0, 0]));
    const na = Date.now(); for (const [k, v] of this.igjen) if (k.startsWith(pre)) if (v.ut && v.ut < na) this.glem(k); else w.send(publiser(k, v.d));
  }
  glem(k) { this.igjen.delete(k); this.sql.exec('DELETE FROM ret WHERE emne=?', k) }
  inn(w, d, q) {
    let [e, p] = streng(d, 0); if (q) p += 2; let [n, r] = varint(d, p), ut = 0; for (const slutt = r + n; r < slutt;) { if (d[r] != 2) break; ut = Date.now() + (d[r + 1] * 2 ** 24 + (d[r + 2] << 16) + (d[r + 3] << 8) + d[r + 4]) * 1000; r += 5 } const inn = d.slice(p + n + 1);
    const a = w.deserializeAttachment(); if (!EMNE.test(e) || inn.length > 6100 || !e.startsWith(a.p || '-')) return;
    // Bare spilleren selv kan endre profilen, scorene, chatten og turneringsrundene sine
    const sti = e.slice(e.indexOf('/', 9) + 1), lobby = e.startsWith(this.lobby);
    if (lobby) { const m = /^(?:[hmp]\/|r\/[a-z0-9]+\/)([a-z0-9]{6,20})$/.exec(sti); if (m && m[1] != a.i && this.en('SELECT 1 x FROM nokkel WHERE pid=? LIMIT 1', m[1])) return }
    if (!inn.length) { if (!this.igjen.has(e)) return; this.glem(e) }
    else {
      if (this.igjen.size > 20000 && !this.igjen.has(e)) return; this.igjen.set(e, { d: inn, ut });
      // Hvem som er på nett, meldes på nytt hele tiden og trenger ikke lagres
      if (!(lobby && sti.startsWith('p/'))) this.sql.exec('INSERT OR REPLACE INTO ret VALUES(?,?,?)', e, inn, ut);
    }
    const pk = publiser(e, inn); for (const x of this.ctx.getWebSockets()) try { const y = x.deserializeAttachment(); if (y.p && e.startsWith(y.p)) x.send(pk) } catch { }
  }

  /* ---------- spillere ---------- */
  async hvem(k) { if (typeof k != 'string' || k.length != 43) return ''; const r = this.en('SELECT pid FROM nokkel WHERE h=?', await sha('n:' + k)); return r ? r.pid : '' }
  async nyNokkel(pid, egen) { const k = egen || b64(crypto.getRandomValues(new Uint8Array(32))); this.sql.exec('INSERT INTO nokkel VALUES(?,?,?)', await sha('n:' + k), pid, Date.now()); this.sql.exec('DELETE FROM nokkel WHERE pid=? AND h NOT IN (SELECT h FROM nokkel WHERE pid=? ORDER BY t DESC LIMIT 6)', pid, pid); return k }
  async nyKode(pid) { const k = tegn(8); this.sql.exec('UPDATE spiller SET kode=? WHERE pid=?', await sha('k:' + k), pid); return k.slice(0, 4) + '-' + k.slice(4) }

  /* ---------- vintersesongen ---------- */
  navn() { return Object.fromEntries(this.alle('SELECT pid, navn, sommer FROM spiller').map(s => [s.pid, s])) }
  // Visningsnavn: fullt navn fra sommeren eller påmeldingen, ellers navnet i spillet
  navner() {
    const N = this.navn(), MN = Object.fromEntries(this.alle('SELECT pid, navn FROM med WHERE navn IS NOT NULL').map(m => [m.pid, m.navn]));
    return (i, ellers) => i[0] == '#' ? SOMMER[+i.slice(1)].navn : !N[i] ? ellers || 'En spiller' : N[i].sommer !== null && SOMMER[N[i].sommer] ? SOMMER[N[i].sommer].navn : MN[i] || N[i].navn;
  }
  sesong() {
    this.navner_ = this.navner(); const na = this.naa(), idag = V.dato(na), N = this.navn(), R = this.alle('SELECT serie,dato,pid,slag,d,v,ferdig t FROM runde WHERE ferdig>0'), ute = this.alle('SELECT serie,pid,s FROM runde WHERE ferdig IS NULL AND dato=?', idag);
    const tatt = new Map(Object.values(N).filter(s => s.sommer !== null).map(s => [s.sommer, s.pid])), nv = i => this.navner_(i), ut = { t: na, dag: idag, serier: {} };
    for (const k in V.SERIER) {
      const som = {}; SOMMER.forEach((s, n) => { if (s[k]) som[tatt.get(n) || '#' + n] = s[k] });
      const alle = R.filter(r => r.serie == k), T = V.tabell(k, alle, som, idag), rad = p => ({ i: p.pid, navn: nv(p.pid), n: p.n, so: p.sommer, vi: p.vinter, su: p.sum, si: p.siste }), dager = [...new Set(alle.map(r => r.dato))].sort().slice(-3);
      ut.serier[k] = { vinter: T.vinter.slice(0, 120).map(rad), sammen: T.sammen.slice(0, 120).map(rad), runder: Object.fromEntries(dager.map(d => [d, V.plasser(k, alle.filter(r => r.dato == d)).slice(0, 80).map(r => ({ i: r.pid, navn: nv(r.pid), v: r.v, d: r.d, slag: r.slag }))])), ute: ute.filter(r => r.serie == k).map(r => ({ i: r.pid, navn: nv(r.pid), n: Object.keys(JSON.parse(r.s)).length })) };
    }
    const M = this.medlemmer(); ut.med = { n: M.length, navn: M.slice(0, 60).map(nv) };
    ut.navn = SOMMER.map((s, n) => ({ n, navn: s.navn, o: s.o || 0, h: s.h || 0, s: s.s || 0, tatt: tatt.has(n) ? 1 : 0 })); return ut;
  }
  // Påmeldte, nyeste først. Den som har spilt eller fått navnet sitt godkjent, er også med
  medlemmer() { return this.alle('SELECT pid, MAX(t) t FROM (SELECT pid, t FROM med UNION ALL SELECT pid, start t FROM runde UNION ALL SELECT pid, t FROM krav UNION ALL SELECT pid, 0 t FROM spiller WHERE sommer IS NOT NULL) GROUP BY pid ORDER BY t DESC').map(r => r.pid) }
  hc(pid, best) { const L = this.alle('SELECT d FROM runde WHERE pid=? AND ferdig>0 ORDER BY dato DESC, ferdig DESC LIMIT 3', pid).map(r => r.d).reverse(); return V.hcp(L, Number.isInteger(best) && best > -20 && best < 60 ? best : NaN) }
  start(pid, v) {
    const na = this.naa(), dag = V.dato(na), r = V.rundeFor(v.serie, dag); let g = this.en('SELECT * FROM runde WHERE serie=? AND dato IN (?,?) AND pid=? ORDER BY dato DESC LIMIT 1', String(v.serie), dag, V.dato(na - FERDIG * 36e5), pid);
    if (!g) { if (!r) return feil('ikke i dag', 409); this.sql.exec('INSERT INTO runde(serie,dato,pid,start,hc,s) VALUES(?,?,?,?,?,?)', v.serie, dag, pid, na, this.hc(pid, v.best), '{}'); g = this.en('SELECT * FROM runde WHERE serie=? AND dato=? AND pid=?', v.serie, dag, pid) }
    return { ok: true, serie: g.serie, dato: g.dato, hc: g.hc, s: JSON.parse(g.s), ferdig: !!g.ferdig, v: g.v, liste: V.rundeFor(g.serie, g.dato).liste };
  }
  // Et hull kan leveres én gang. Når alle ni er inne, er runden ferdig
  hull(pid, v) {
    const g = this.en('SELECT * FROM runde WHERE serie=? AND dato=? AND pid=?', String(v.serie), String(v.dato), pid), na = this.naa(); if (!g) return feil('ikke startet', 409);
    if (V.dato(na - SENT * 36e5) > g.dato) return feil('for sent', 409); const L = V.rundeFor(g.serie, g.dato).liste, s = JSON.parse(g.s);
    if (!g.ferdig) {
      for (const h of L) { const n = v.s && v.s[h]; if (n === undefined || s[h]) continue; if (!Number.isInteger(n) || n < 1 || n > 30) return feil('slag'); s[h] = n }
      const n = Object.keys(s).length; if (na - g.start < n * 6000 && !this.env.TEST) return feil('for raskt', 409);
      if (n == L.length) { const r = V.regn(g.serie, s, L, g.hc); this.sql.exec('UPDATE runde SET s=?,ferdig=?,slag=?,d=?,v=? WHERE serie=? AND dato=? AND pid=?', JSON.stringify(s), na, r.slag, r.d, r.v, g.serie, g.dato, pid); g.ferdig = na; g.v = r.v }
      else this.sql.exec('UPDATE runde SET s=? WHERE serie=? AND dato=? AND pid=?', JSON.stringify(s), g.serie, g.dato, pid);
    }
    const ut = { ok: true, s, ferdig: !!g.ferdig, v: g.v ?? null }; if (g.ferdig) ut.plass = 1 + V.plasser(g.serie, this.alle('SELECT pid,d,v,ferdig t FROM runde WHERE serie=? AND dato=? AND ferdig>0', g.serie, g.dato)).findIndex(r => r.pid == pid); return ut;
  }
  meg(pid) { const s = this.en('SELECT * FROM spiller WHERE pid=?', pid), k = this.en('SELECT n FROM krav WHERE pid=?', pid), dag = V.dato(this.naa() - FERDIG * 36e5); return { ok: true, sommer: s.sommer, krav: k ? k.n : null, med: this.medlemmer().includes(pid), harKode: !!s.kode, idag: this.alle('SELECT serie,dato,hc,s,ferdig,v FROM runde WHERE pid=? AND dato>=?', pid, dag).map(r => ({ ...r, s: JSON.parse(r.s), ferdig: !!r.ferdig })) } }
  innhold() { return { t: Date.now(), spillere: this.alle('SELECT pid,navn,t,sommer FROM spiller'), runder: this.alle('SELECT * FROM runde'), krav: this.alle('SELECT * FROM krav'), med: this.alle('SELECT * FROM med'), rekord: this.alle('SELECT * FROM rekord'), vinn: this.alle('SELECT * FROM vinn') } }

  /* ---------- Hall of Fame ---------- */
  fame() {
    const nv = this.navner(), na = this.naa(), idag = V.dato(na), rek = [0, 1].map(() => Array(36).fill(null));
    for (const r of this.alle('SELECT * FROM rekord ORDER BY slag, t')) { const g = rek[r.tee][r.hull]; if (!g) rek[r.tee][r.hull] = [r.slag, r.pid, nv(r.pid), r.t, 0]; else if (g[0] == r.slag) g[4]++ }
    const R = this.alle('SELECT serie,dato,pid,slag,d,v,ferdig t FROM runde WHERE ferdig>0 AND dato<?', idag), G = {}, vinter = []; for (const r of R) (G[r.serie + r.dato] ||= []).push(r);
    for (const k in G) { const L = V.plasser(k[0], G[k]); if (V.rundeFor(k[0], k.slice(1))?.prove) continue; if (L.length) vinter.push({ id: 'v' + k, i: L[0].pid, navn: nv(L[0].pid), res: L[0].v + (V.SERIER[k[0]].f == 'stable' ? ' poeng' : ' slag'), d: k.slice(1), av: L.length }) }
    const mestere = {}; for (const k in V.SERIER) { const L = V.kalender(k); if (idag > L[L.length - 1].d) { const s = this.sesong().serier[k], f = l => l[0] ? l[0].navn : null; mestere[k] = [f(s.sammen), f(s.vinter)] } }
    return { t: na, rek, mestere, ess: this.alle('SELECT hull h,tee,pid i,t FROM rekord WHERE slag=1 AND hull<18 ORDER BY t DESC LIMIT 100').map(e => ({ ...e, navn: nv(e.i) })),
      vinn: this.alle("SELECT id,pid i,navn,res,d,av FROM vinn ORDER BY d DESC LIMIT 600").map(v => ({ ...v, navn: v.i ? nv(v.i, v.navn) : '' })), vinter: vinter.sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 80) };
  }
  rekord(pid, L) {
    if (!Array.isArray(L) || !L.length || L.length > 60) return feil('hull'); const na = this.naa();
    for (const x of L) { if (!Array.isArray(x)) return feil('hull'); const [h, t, n, naar] = x; if (!Number.isInteger(h) || h < 0 || h > 35 || t !== 0 && t !== 1 || !Number.isInteger(n) || n < (V.PAR[h] == 5 || h == 22 || h == 25 || h == 30 ? 2 : 1) || n > 20) return feil('hull'); const g = this.en('SELECT slag FROM rekord WHERE hull=? AND tee=? AND pid=?', h, t, pid); if (!g || n < g.slag) this.sql.exec('INSERT OR REPLACE INTO rekord VALUES(?,?,?,?,?)', h, t, pid, n, Number.isInteger(naar) && naar <= na && naar > na - 14 * 864e5 ? naar : na) }
    this.fm = null; return { ok: true };
  }
  // En vinner skrives inn når admin melder det, eller når tre ulike spillere har kommet fram til det samme
  vinn(av, L, sikker) {
    if (!Array.isArray(L) || L.length > 30) return feil('vinner'); const idag = V.dato(this.naa());
    for (const v of L) {
      if (!v || !/^(d20\d\d-\d\d-\d\d|u20\d\d-\d\d|k20\d\d-\d\dr?)$/.test(v.id) || !pidOk(v.pid) || !/^20\d\d-\d\d-\d\d$/.test(v.d) || v.d >= idag || v.d < V.pluss(idag, -120) || v.id[0] == 'd' && v.id.slice(1) != v.d || v.id[0] == 'k' && v.id.slice(1, 8) != v.d.slice(0, 7)) return feil('vinner');
      if (this.en('SELECT 1 x FROM vinn WHERE id=?', v.id)) continue; if (!sikker) { this.sql.exec('INSERT OR REPLACE INTO stemme VALUES(?,?,?)', v.id, av, v.pid); if (this.en('SELECT COUNT(*) n FROM stemme WHERE id=? AND pid=?', v.id, v.pid).n < 3) continue }
      this.sql.exec('INSERT INTO vinn VALUES(?,?,?,?,?,?,?)', v.id, v.pid, navnOk(v.navn), String(v.res || '').replace(/[<>]/g, '').slice(0, 40), v.d, Math.min(999, Math.max(1, v.av | 0)), Date.now()); this.sql.exec('DELETE FROM stemme WHERE id=?', v.id);
    }
    this.fm = null; return { ok: true };
  }

  /* ---------- talemeldinger: de første 43 tegnene er nøkkelen, resten er lyden ---------- */
  async taleInn(b, ip) {
    const pid = await this.hvem(dek.decode(b.slice(0, 43))), d = new Uint8Array(b.slice(43)), na = Date.now(); if (!pid) return feil('nokkel', 401);
    if (d.length < 1000 || d.length > 250000 || d[0] != 72 || d[1] != 84 || d[2] != 49) return feil('lyd'); this.sql.exec('DELETE FROM tale WHERE t<?', na - 864e5);
    if (this.forMange(ip, 120, 'tale') || this.en('SELECT COUNT(*) n FROM tale WHERE pid=?', pid).n >= 40 || this.en('SELECT COUNT(*) n FROM tale').n >= 2000) return feil('for mange', 429);
    const id = tegn(20).toLowerCase(); this.sql.exec('INSERT INTO tale VALUES(?,?,?,?)', id, pid, na, d); return { ok: true, id };
  }
  taleUt(id) { const r = this.en('SELECT d FROM tale WHERE id=? AND t>?', id, Date.now() - 864e5 - 36e5); return r ? r.d : null }

  /* ---------- admin: signert med nøkkelen i admin-lenken ---------- */
  async admin(v) {
    let d; try { if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('jwk', this.env.ADMIN_X ? { ...ADMIN, x: this.env.ADMIN_X, y: this.env.ADMIN_Y } : ADMIN, ES, false, ['verify']), fra64(v.s), enk.encode(v.d))) return feil('signatur', 403); d = JSON.parse(v.d) } catch { return feil('signatur', 403) }
    if (!Number.isInteger(d.t) || Math.abs(this.naa() - d.t) > 9e5) return feil('klokke', 403); if (!this.brems('adm:' + (await sha(v.d)).slice(0, 24), 864e5)) return feil('brukt', 403);
    if (d.hva == 'krav') return { ok: true, krav: this.alle('SELECT k.pid,k.n,k.t,s.navn FROM krav k LEFT JOIN spiller s ON s.pid=k.pid ORDER BY k.t').map(k => ({ ...k, sommer: SOMMER[k.n] || null, tatt: (this.en('SELECT navn FROM spiller WHERE sommer=? AND pid<>?', k.n, k.pid) || {}).navn || null })), koblet: this.alle('SELECT pid,navn,sommer FROM spiller WHERE sommer IS NOT NULL').map(s => ({ ...s, som: (SOMMER[s.sommer] || {}).navn })), kopier: this.alle('SELECT dag FROM kopi ORDER BY dag DESC').map(k => k.dag) };
    if (d.hva == 'kopi') return { ok: true, data: this.innhold() }; if (d.hva == 'vinn') return this.vinn('admin', d.L, true);
    // Raden blir stående tom, så den ikke meldes inn på nytt
    if (d.hva == 'slettvinn') { this.sql.exec("UPDATE vinn SET pid='', navn='', res='' WHERE id=?", String(d.id)); return { ok: true } } if (!pidOk(d.pid)) return feil('spiller');
    if (d.hva == 'godkjenn') { const k = this.en('SELECT n FROM krav WHERE pid=?', d.pid); if (!k || !SOMMER[k.n]) return feil('krav', 409); this.sql.exec('UPDATE spiller SET sommer=NULL WHERE sommer=?', k.n); this.sql.exec('UPDATE spiller SET sommer=? WHERE pid=?', k.n, d.pid); this.sql.exec('DELETE FROM krav WHERE n=?', k.n); this.sql.exec('DELETE FROM krav WHERE pid=?', d.pid) }
    else if (d.hva == 'avvis') this.sql.exec('DELETE FROM krav WHERE pid=?', d.pid);
    else if (d.hva == 'frakoble') this.sql.exec('UPDATE spiller SET sommer=NULL WHERE pid=?', d.pid);
    else if (d.hva == 'slett') this.sql.exec('DELETE FROM runde WHERE serie=? AND dato=? AND pid=?', String(d.serie), String(d.dato), d.pid);
    else if (d.hva == 'slettrekord') this.sql.exec('DELETE FROM rekord WHERE hull=? AND tee=? AND pid=?', d.hull | 0, d.tee | 0, d.pid);
    else if (d.hva == 'nykode') { this.sql.exec('INSERT OR IGNORE INTO spiller VALUES(?,?,NULL,?,NULL)', d.pid, navnOk(d.navn), Date.now()); return { ok: true, kode_: await this.nyKode(d.pid) } }
    else return feil('ukjent'); return { ok: true };
  }

  /* ---------- varsler ---------- */
  async nokler() {
    if (this.n) return this.n; let j = await this.ctx.storage.get('vapid');
    if (!j) { const p = await crypto.subtle.generateKey(ES, true, ['sign']); j = { priv: await crypto.subtle.exportKey('jwk', p.privateKey), pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)) }; await this.ctx.storage.put('vapid', j) }
    return this.n = { pub: j.pub, priv: await crypto.subtle.importKey('jwk', j.priv, ES, false, ['sign']) };
  }
  async send(r, data, ttl, emne) {
    const u = new URL(r.endpoint), n = await this.nokler(), d = b64(enk.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(enk.encode(JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: this.env.SIDE + '/hof-baneguide/' })));
    const jwt = d + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, n.priv, enk.encode(d)));
    const s = await fetch(r.endpoint, { method: 'POST', headers: { Authorization: `vapid t=${jwt}, k=${n.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high', Topic: emne }, body: await krypter(JSON.stringify(data), r.p256dh, r.auth) });
    if (s.status == 404 || s.status == 410) this.sql.exec('DELETE FROM ab WHERE endpoint=?', r.endpoint); return s.status;
  }
  async sendAlle(mot, data, ttl, emne) { const S = await Promise.allSettled(mot.slice(0, 45).map(r => this.send(r, data, ttl, emne))); return S.filter(s => s.status == 'fulfilled' && s.value < 300).length }
  // Hver time: rydd, ta kopi om natta, og minn om dagens runde klokka 17
  async alarm() {
    const na = this.naa(), t = V.time(na), dag = V.dato(na); await this.ctx.storage.setAlarm(Date.now() + 36e5 - (na % 36e5) + 12e4);
    try {
      if (t == 4 && !this.en('SELECT 1 x FROM kopi WHERE dag=?', dag)) { this.sql.exec('INSERT OR REPLACE INTO kopi VALUES(?,?)', dag, JSON.stringify(this.innhold())); this.sql.exec('DELETE FROM kopi WHERE dag NOT IN (SELECT dag FROM kopi ORDER BY dag DESC LIMIT 14)'); this.sql.exec('DELETE FROM brems WHERE t<?', na - 2 * 864e5); this.sql.exec('DELETE FROM tale WHERE t<?', Date.now() - 864e5); for (const [k, v] of this.igjen) if (v.ut && v.ut < Date.now()) this.glem(k) }
      // Mandag kveld: si fra om at ukens turnering har startet på nytt. Høyst 45 om gangen, så det går over flere timer
      if (V.ukedag(dag) == 0 && t >= 18 && t < 22) {
        const side = this.en('SELECT COUNT(*) n FROM brems WHERE k LIKE ?', 'uke:' + dag + '%').n; if (this.brems('uke:' + dag + t, 6048e5)) {
        const f = this.en("SELECT navn, pid FROM vinn WHERE id LIKE 'u%' AND pid<>'' AND d>=? ORDER BY d DESC LIMIT 1", V.pluss(dag, -2));
        await this.sendAlle(this.alle('SELECT * FROM ab ORDER BY t DESC LIMIT 45 OFFSET ?', side * 45), { t: 'Ny uke, ny turnering', b: (f ? this.navner()(f.pid, f.navn) + ' vant forrige uke. ' : '') + 'Ukens turnering har startet på nytt. Klarer du å lede?', sti: '#uke' }, 14400, 'uke'); }
      }
      const k = V.serieI(dag); if (t == 17 && k && this.brems('minn:' + dag, 864e5)) {
        const med = this.alle('SELECT * FROM ab WHERE pid IN (SELECT pid FROM runde WHERE serie=? UNION SELECT pid FROM spiller WHERE sommer IS NOT NULL UNION SELECT pid FROM med) AND pid NOT IN (SELECT pid FROM runde WHERE serie=? AND dato=?) ORDER BY t DESC LIMIT 45', k, k, dag).filter(r => { const p = this.en('SELECT sommer FROM spiller WHERE pid=?', r.pid); return this.en('SELECT 1 x FROM runde WHERE serie=? AND pid=? LIMIT 1', k, r.pid) || p && p.sommer !== null && SOMMER[p.sommer][k] || k == 'o' && !this.en('SELECT 1 x FROM runde WHERE pid=? LIMIT 1', r.pid) }), n = this.en('SELECT COUNT(*) n FROM runde WHERE serie=? AND dato=? AND ferdig>0', k, dag).n;
        await this.sendAlle(med, { t: V.SERIER[k].n + ' i kveld', b: n ? n + (n > 1 ? ' har' : ' har') + ' levert. Du kan spille til midnatt.' : 'Du kan spille til midnatt.', sti: '#vinter' }, 14400, 'runde');
      }
    } catch (e) { console.error(e) }
  }

  async ta(sti, v, ip) {
    if (sti == '/nokkel') return { nokkel: (await this.nokler()).pub };
    if (sti == '/sesong') { const na = Date.now(); if (!this.ses || na - this.ses.t > 4000) this.ses = this.sesong(); return this.ses }
    if (sti == '/fame') { if (!this.fm || Date.now() - this.fm.t0 > 6e4) this.fm = { t0: Date.now(), d: this.fame() }; return this.fm.d }
    if (this.forMange(ip, 900)) return feil('for mange', 429);
    if (sti == '/inn') {
      // Telefonen lager nøkkelen selv. Kommer svaret aldri fram, kan den spørre igjen med samme nøkkel uten å bli stengt ute
      const egen = typeof v.n == 'string' && /^[\w-]{43}$/.test(v.n) ? v.n : ''; if (!pidOk(v.id)) return feil('spiller'); if (egen) { const h = await this.hvem(egen); if (h) return h == v.id ? { ok: true, nokkel: egen } : feil('nokkel') } if (this.en('SELECT 1 x FROM nokkel WHERE pid=? LIMIT 1', v.id)) return feil('opptatt', 409); if (this.forMange(ip, 40, 'inn') || this.en('SELECT COUNT(*) n FROM spiller').n > 5000) return feil('for mange', 429);
      this.sql.exec('INSERT OR IGNORE INTO spiller VALUES(?,?,NULL,?,NULL)', v.id, navnOk(v.navn), Date.now()); return { ok: true, nokkel: await this.nyNokkel(v.id, egen) };
    }
    if (sti == '/hent') {
      if (this.forMange(ip, 15, 'hent')) return feil('for mange', 429); const s = this.en('SELECT pid,navn FROM spiller WHERE kode=?', await sha('k:' + String(v.kode || '').toUpperCase().replace(/[^A-Z0-9]/g, '')));
      return s ? { ok: true, id: s.pid, navn: s.navn, nokkel: await this.nyNokkel(s.pid) } : feil('kode', 404);
    }
    if (sti == '/admin') { if (this.forMange(ip, 300, 'adm')) return feil('for mange', 429); const r = await this.admin(v); this.ses = this.fm = null; return r }
    if (['/navn', '/kode', '/meg', '/start', '/hull', '/krav', '/med', '/rekord', '/vinn', '/slett'].includes(sti)) {
      const pid = await this.hvem(v.nokkel); if (!pid) return feil('nokkel', 401);
      if (sti == '/navn') { this.sql.exec('UPDATE spiller SET navn=? WHERE pid=?', navnOk(v.navn), pid); this.ses = this.fm = null; return { ok: true } }
      if (sti == '/kode') return { ok: true, kode_: await this.nyKode(pid) };
      if (sti == '/meg') return this.meg(pid);
      if (sti == '/start') { const r = this.start(pid, v); this.ses = null; return r } if (sti == '/hull') { const r = this.hull(pid, v); this.ses = null; return r }
      if (sti == '/rekord') return this.rekord(pid, v.L); if (sti == '/vinn') return this.vinn(pid, v.L);
      if (sti == '/med') { this.sql.exec('INSERT OR IGNORE INTO med(pid,t) VALUES(?,?)', pid, Date.now()); if (v.navn !== undefined) { const n = String(v.navn).replace(/[^\p{L}\p{M} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 28); if (n.length < 2) return feil('navn'); const i = SOMMER.findIndex(s => V.navn(s.navn) == V.navn(n)); if (i >= 0 && !this.en('SELECT 1 x FROM spiller WHERE pid=? AND sommer=?', pid, i)) return { ...feil('sommer', 409), n: i }; this.sql.exec('UPDATE med SET navn=? WHERE pid=?', n, pid) } this.ses = null; return { ok: true } }
      if (sti == '/krav') { if (v.n === null) { this.sql.exec('DELETE FROM krav WHERE pid=?', pid); return { ok: true } } if (!Number.isInteger(v.n) || !SOMMER[v.n]) return feil('navn'); if (this.en('SELECT 1 x FROM spiller WHERE sommer=?', v.n)) return feil('tatt', 409); this.sql.exec('INSERT OR REPLACE INTO krav VALUES(?,?,?)', pid, v.n, Date.now()); this.sql.exec('INSERT OR IGNORE INTO med(pid,t) VALUES(?,?)', pid, Date.now()); this.ses = null; return { ok: true } }
      // Profilen slettes. Rundene slettes også, så ingenting om spilleren blir liggende
      for (const t of ['spiller', 'nokkel', 'krav', 'runde', 'ab', 'tale', 'med', 'rekord', 'vinn', 'stemme']) this.sql.exec(`DELETE FROM ${t} WHERE pid=?`, pid); this.ses = this.fm = null; return { ok: true };
    }
    if (sti == '/abonner') {
      const s = v.sub || {}, k = s.keys || {}; let u; try { u = new URL(s.endpoint) } catch { return feil('adresse') }
      if (!pidOk(v.pid) || !(u.protocol == 'https:' && VERT.test(u.hostname) || this.env.TEST) || s.endpoint.length > 1000 || !/^[\w-]{80,100}$/.test(k.p256dh || '') || !/^[\w-]{16,40}$/.test(k.auth || '')) return feil('abonnement');
      if (this.en('SELECT COUNT(*) n FROM ab').n > 2000) return feil('fullt', 507);
      this.sql.exec('INSERT OR REPLACE INTO ab VALUES(?,?,?,?,?,?)', s.endpoint, v.pid, k.p256dh, k.auth, JSON.stringify((Array.isArray(v.blokk) ? v.blokk : []).filter(pidOk).slice(0, 100)), Date.now()); return { ok: true };
    }
    if (sti == '/av') { this.sql.exec('DELETE FROM ab WHERE endpoint=?', String(v.endpoint || '')); return { ok: true } }
    if (sti == '/hendelse') {
      if (!pidOk(v.fra)) return feil('spiller'); const navn = navnOk(v.navn); let mot, data, ttl, emne;
      if (v.type == 'inv') {
        if (!pidOk(v.til) || !/^[A-Z0-9]{4}$/.test(v.kode || '')) return feil('invitasjon'); if (!this.brems('inv:' + v.fra + ':' + v.til, 45e3)) return { ok: true, sendt: 0 };
        mot = this.alle('SELECT * FROM ab WHERE pid=?', v.til); data = { t: navn + ' inviterer deg til golf', b: 'Trykk for å bli med.', kode: v.kode }; ttl = 43200; emne = 'inv';
      } else if (v.type == 'paa') {
        if (!this.brems('paa:' + v.fra, 2 * 36e5)) return { ok: true, sendt: 0 };
        mot = this.alle('SELECT * FROM ab WHERE pid<>? ORDER BY t DESC LIMIT 45', v.fra); data = { t: navn + ' er på nett', b: 'Åpne spillet for å invitere til en runde.' }; ttl = 1800; emne = 'paa';
      } else return feil('type');
      return { ok: true, sendt: await this.sendAlle(mot.filter(r => !JSON.parse(r.blokk).includes(v.fra)), data, ttl, emne) };
    }
    return feil('finnes ikke', 404);
  }
}

export default {
  async fetch(q, env) {
    const u = new URL(q.url), h = { 'Access-Control-Allow-Origin': env.SIDE, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store' }, svar = (d, s = 200) => Response.json(d, { status: s, headers: h }), L = env.LAGER.get(env.LAGER.idFromName('hof'));
    if (q.method == 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (u.pathname == '/') return new Response('Serveren til Hof golfspill er i drift.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if (u.pathname == '/mqtt' || u.pathname == '/lyd') return q.headers.get('Origin') == env.SIDE ? L.fetch(q) : new Response('', { status: 403 });
    if (u.pathname.startsWith('/tale/')) { const id = u.pathname.slice(6), d = q.method == 'GET' && /^[a-z0-9]{20}$/.test(id) ? await L.taleUt(id) : null; return d ? new Response(d, { headers: { ...h, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, max-age=86400' } }) : svar({ feil: 'finnes ikke' }, 404) }
    if (u.pathname == '/tale') {
      if (q.method != 'POST' || q.headers.get('Origin') != env.SIDE) return svar({ feil: 'ikke tillatt' }, 403); if (+q.headers.get('content-length') > 260000) return svar({ feil: 'for stort' }, 413);
      const b = await q.arrayBuffer(); if (b.byteLength > 260000 || b.byteLength < 100) return svar({ feil: 'for stort' }, 413); const r = await L.taleInn(b, q.headers.get('cf-connecting-ip') || '-'); return svar(r, r.kode || 200);
    }
    let v = {};
    if (!['/nokkel', '/sesong', '/fame'].includes(u.pathname)) {
      if (q.method != 'POST' || q.headers.get('Origin') != env.SIDE) return svar({ feil: 'ikke tillatt' }, 403);
      const t = await q.text(); if (t.length > 6000) return svar({ feil: 'for stort' }, 413); try { v = JSON.parse(t) } catch { return svar({ feil: 'json' }, 400) } if (!v || typeof v != 'object') return svar({ feil: 'json' }, 400);
    }
    const r = await L.ta(u.pathname, v, q.headers.get('cf-connecting-ip') || '-'); return svar(r, r.kode || 200);
  }
};
