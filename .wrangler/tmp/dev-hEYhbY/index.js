var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// server/src/index.js
import { DurableObject } from "cloudflare:workers";

// server/src/vinter.js
((rot) => {
  const O = [15, 12, 10, 8, 6, 5, 4, 3, 2, 1], SERIER = {
    d: { n: "Damegolf", dag: 0, f: "stable", p: O, u: "For damene" },
    s: { n: "Seniorgolf", dag: 1, f: "stable", p: [25, 20, 15, 12, 10, 8, 6, 5, 4, 3, 2, 1], u: "For deg over 50" },
    o: { n: "Onsdagsgolf", dag: 2, f: "stable", p: O, u: "For alle" },
    h: { n: "Herregolf", dag: 3, f: "slag", p: [12, 10, 8, 7, 6, 5, 4, 3, 2, 1], u: "For alle, ogs\xE5 damer" }
  };
  const PROVE = "2026-12-28", FRA = "2027-01-04", TIL = "2027-04-18", TELLER = 10, DAGER = ["mandag", "tirsdag", "onsdag", "torsdag", "fredag", "l\xF8rdag", "s\xF8ndag"];
  const PAR = [4, 3, 4, 3, 3, 3, 5, 4, 4, 4, 3, 4, 3, 3, 3, 5, 4, 4], IX = [11, 7, 15, 17, 3, 13, 1, 5, 9, 12, 8, 16, 18, 4, 14, 2, 6, 10];
  const DF = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Oslo", year: "numeric", month: "2-digit", day: "2-digit" }), TF = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Oslo", hour: "2-digit", hour12: false });
  const dato = /* @__PURE__ */ __name((t = Date.now()) => DF.format(t), "dato"), time = /* @__PURE__ */ __name((t = Date.now()) => +TF.format(t) % 24, "time"), pluss = /* @__PURE__ */ __name((d, n) => new Date(Date.parse(d + "T12:00Z") + n * 864e5).toISOString().slice(0, 10), "pluss"), mellom = /* @__PURE__ */ __name((a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), "mellom"), ukedag = /* @__PURE__ */ __name((d) => ((/* @__PURE__ */ new Date(d + "T12:00Z")).getUTCDay() + 6) % 7, "ukedag");
  const kalender = /* @__PURE__ */ __name((k) => {
    const L = [];
    for (let d = pluss(PROVE, SERIER[k].dag); d <= TIL; d = pluss(d, 7)) {
      const u = Math.floor(mellom(FRA, d) / 7) + 1;
      L.push({ d, u, prove: d < FRA, dobbel: mellom(d, TIL) < 7, liste: Array.from({ length: 9 }, (_, i) => i + (u % 2 ? 0 : 9)) });
    }
    return L;
  }, "kalender");
  const rundeFor = /* @__PURE__ */ __name((k, d) => Object.hasOwn(SERIER, k) && kalender(k).find((r) => r.d == d) || null, "rundeFor"), neste = /* @__PURE__ */ __name((k, d = dato()) => kalender(k).find((r) => r.d >= d) || null, "neste"), serieI = /* @__PURE__ */ __name((d = dato()) => Object.keys(SERIER).find((k) => rundeFor(k, d)) || null, "serieI");
  const tildelt = /* @__PURE__ */ __name((p, ix) => p < 0 ? ix > 18 + p ? -1 : 0 : Math.floor(p / 18) + (ix <= p % 18 ? 1 : 0), "tildelt");
  const regn = /* @__PURE__ */ __name((k, s, liste, hc) => {
    let a = 0, d = 0, v = 0;
    for (const h of liste) {
      a += s[h];
      d += s[h] - PAR[h];
      v += Math.max(0, 2 + PAR[h] - (s[h] - tildelt(hc, IX[h])));
    }
    return { slag: a, d, v: SERIER[k].f == "stable" ? v : a };
  }, "regn");
  const hcp = /* @__PURE__ */ __name((siste, best) => {
    const L = siste.slice(-3), n = L.length ? L.reduce((a, b) => a + b, 0) / L.length : Number.isFinite(best) ? best + 2 : 4;
    return Math.max(-18, Math.min(36, Math.round(n * 2)));
  }, "hcp");
  const plasser = /* @__PURE__ */ __name((k, R) => {
    const st = SERIER[k].f == "stable";
    return [...R].sort((a, b) => (st ? b.v - a.v : a.v - b.v) || a.d - b.d || a.t - b.t);
  }, "plasser");
  const tabell = /* @__PURE__ */ __name((k, runder, sommer = {}, idag = dato()) => {
    const P = /* @__PURE__ */ new Map(), hent = /* @__PURE__ */ __name((i) => {
      let p = P.get(i);
      if (!p) P.set(i, p = { pid: i, rp: [], n: 0, sommer: sommer[i] || 0 });
      return p;
    }, "hent");
    Object.keys(sommer).forEach(hent);
    for (const r of kalender(k)) {
      if (r.prove || r.d >= idag) continue;
      plasser(k, runder.filter((x) => x.serie == k && x.dato == r.d)).forEach((x, i) => {
        const p = hent(x.pid);
        p.n++;
        p.rp.push((SERIER[k].p[i] || 0) * (r.dobbel ? 2 : 1));
      });
    }
    const L = [...P.values()].map((p) => ({ pid: p.pid, n: p.n, sommer: p.sommer, vinter: [...p.rp].sort((a, b) => b - a).slice(0, TELLER).reduce((a, b) => a + b, 0), siste: p.rp[p.rp.length - 1] || 0 }));
    L.forEach((p) => p.sum = p.sommer + p.vinter);
    return { vinter: L.filter((p) => p.n).sort((a, b) => b.vinter - a.vinter || b.n - a.n), sammen: L.filter((p) => p.sum || p.n).sort((a, b) => b.sum - a.sum || b.vinter - a.vinter) };
  }, "tabell");
  const NF = /* @__PURE__ */ __name((n) => String(n || "").normalize("NFC").toLowerCase().replace(/[^\p{L}]+/gu, " ").trim(), "NF");
  rot.HofVinter = { SERIER, PROVE, FRA, TIL, TELLER, DAGER, PAR, IX, dato, time, pluss, mellom, ukedag, kalender, rundeFor, neste, serieI, tildelt, regn, hcp, plasser, tabell, navn: NF };
})(globalThis);

// server/src/sommer.js
var sommer_default = [
  { "navn": "Aleksander Baastad Nilsen", "o": 4, "h": 14 },
  { "navn": "Anne Ki Klemetsen", "s": 156 },
  { "navn": "Anne Landsverk Vestskogen", "o": 24 },
  { "navn": "Anne Marie Rustad", "o": 34 },
  { "navn": "Anne Undersrud", "s": 39 },
  { "navn": "Arne Brovold", "o": 1, "s": 238 },
  { "navn": "Arne Georg Johnsen", "s": 99 },
  { "navn": "Atle Stenseth", "h": 19 },
  { "navn": "Bent Bruun", "h": 28, "s": 6 },
  { "navn": "Bent Gr\xF8nvold", "h": 45 },
  { "navn": "Bj\xF8rn Andersen", "o": 1, "h": 134 },
  { "navn": "Bj\xF8rn Erik Gramdal", "s": 55 },
  { "navn": "Bj\xF8rn Vestskogen", "s": 148 },
  { "navn": "Christopher S\xF8berg Fl\xF8tten", "o": 2 },
  { "navn": "Claus Henrik Holm", "o": 31, "h": 1 },
  { "navn": "Dag Torstein Mjelde", "o": 1 },
  { "navn": "Edvard Evjen Lindem", "h": 32 },
  { "navn": "Einar Berg Hansen", "o": 41, "h": 33, "s": 157 },
  { "navn": "Eira Baastad", "o": 8 },
  { "navn": "Eivind Berger", "o": 7, "h": 3 },
  { "navn": "Else Feiring Olsen", "o": 19, "s": 129 },
  { "navn": "Erik Jensen", "s": 158 },
  { "navn": "Erik Stab\xE6k", "s": 19 },
  { "navn": "Eskild Raaen", "h": 1 },
  { "navn": "Espen Svendsrud", "o": 18, "h": 10 },
  { "navn": "Fredrik Hoel", "o": 24, "h": 11 },
  { "navn": "George Boyd", "o": 83, "h": 28, "s": 21 },
  { "navn": "Glenn Thormodsrud", "o": 13 },
  { "navn": "Greig Scott", "h": 98 },
  { "navn": "Gunhild Rustad", "o": 128 },
  { "navn": "Halvor Auen", "h": 11 },
  { "navn": "Henning Vestskogen", "o": 66 },
  { "navn": "Henrik Tallakstad", "o": 8 },
  { "navn": "Henry Smidsr\xF8d", "s": 44 },
  { "navn": "Jacob R\xF8nningen Skaug", "h": 24 },
  { "navn": "Jan Roar Jensen", "o": 10 },
  { "navn": "Jens Sundby", "s": 174 },
  { "navn": "Jim Wessel Johansen", "h": 1 },
  { "navn": "John Andre Haugen Johansen", "o": 15 },
  { "navn": "Joop Cuppen", "s": 132 },
  { "navn": "Justin Seawright", "o": 4, "h": 9 },
  { "navn": "Kai Haase", "o": 16, "h": 4, "s": 22 },
  { "navn": "Kevin Andre Haugen Johansen", "o": 13 },
  { "navn": "Kim Brede Lie", "h": 5 },
  { "navn": "Kjell Vidar Kjennerud", "o": 22, "h": 108, "s": 12 },
  { "navn": "Kjell Vidar Wike", "o": 84, "h": 56, "s": 5 },
  { "navn": "Knut Almenningen", "s": 10 },
  { "navn": "Kristoffer Helmersen", "o": 12, "h": 6 },
  { "navn": "Kyrre Hansen", "o": 29, "h": 3 },
  { "navn": "Leif Myhre", "h": 34 },
  { "navn": "Mikkel Smidsr\xF8d", "o": 12 },
  { "navn": "Odd-Arne Evju", "s": 27 },
  { "navn": "Ole Henrik Guttormsen", "o": 1 },
  { "navn": "Ole Jacob Ovenstad", "o": 11 },
  { "navn": "Ole Tallakstad", "o": 24 },
  { "navn": "Per Christian Stab\xE6k", "h": 8 },
  { "navn": "Petter Nordseth", "o": 56, "h": 43 },
  { "navn": "P\xE5l Fritz Eftang", "o": 136, "h": 78, "s": 296 },
  { "navn": "Roar Hansen", "s": 10 },
  { "navn": "Roger Gr\xF8nvold", "h": 32 },
  { "navn": "Roger Olafsen", "o": 11 },
  { "navn": "Rolf Christian Lund", "h": 18 },
  { "navn": "Terje Vesterhagen", "o": 30 },
  { "navn": "Thomas Akselsen Seawright", "o": 9, "h": 91 },
  { "navn": "Thomas Furuheim", "o": 11 },
  { "navn": "Thorleif Rustad", "o": 44, "h": 32 },
  { "navn": "Tim \xD8hman", "o": 28, "s": 7 },
  { "navn": "Tor Emil Howden", "o": 17, "s": 211 },
  { "navn": "Tor Klemetsen", "s": 123 },
  { "navn": "Trond Walther Ellefsen", "h": 84 },
  { "navn": "Trygve Rhoden", "o": 15 },
  { "navn": "Villy Weum", "s": 108 },
  { "navn": "\xD8ystein Berg", "o": 55, "h": 10 }
];

// server/src/push.js
var b64 = /* @__PURE__ */ __name((b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64");
var fra64 = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), "fra64");
var enc = new TextEncoder();
var sett = /* @__PURE__ */ __name((...a) => {
  const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of a) {
    o.set(x, i);
    i += x.length;
  }
  return o;
}, "sett");
var hkdf = /* @__PURE__ */ __name(async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8)), "hkdf");
var EC = { name: "ECDH", namedCurve: "P-256" };
var ES_ = { name: "ECDSA", namedCurve: "P-256" };
var ES = ES_;
var enk = enc;
async function krypter(tekst, p256dh, auth) {
  const ua = fra64(p256dh), par = await crypto.subtle.generateKey(EC, true, ["deriveBits"]), min = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const felles = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", ua, EC, false, []) }, par.privateKey, 256));
  const ikm = await hkdf(fra64(auth), felles, sett(enc.encode("WebPush: info\0"), ua, min), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16), iv = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]), sett(enc.encode(tekst), new Uint8Array([2]))));
  return sett(salt, new Uint8Array([0, 0, 16, 0, min.length]), min, c);
}
__name(krypter, "krypter");

// server/src/index.js
var V = globalThis.HofVinter;
var dek = new TextDecoder();
var ADMIN = { kty: "EC", crv: "P-256", x: "JpJ9eomfmkb6tiuC6ZFgH-SuaLPvwPcT8-aWxcCFSkA", y: "a9hXpObbvFVBon746GzOhYgGcqyvxC53kwYA-P6XTRs" };
var VERT = /^(fcm\.googleapis\.com|.+\.push\.apple\.com|.+\.push\.services\.mozilla\.com|.+\.notify\.windows\.com)$/;
var pidOk = /* @__PURE__ */ __name((i) => typeof i == "string" && /^[a-z0-9]{6,20}$/.test(i), "pidOk");
var navnOk = /* @__PURE__ */ __name((n) => String(n || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 14) || "En spiller", "navnOk");
var hex = /* @__PURE__ */ __name((b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), "hex");
var sha = /* @__PURE__ */ __name(async (s) => hex(await crypto.subtle.digest("SHA-256", enk.encode(s))), "sha");
var TEGN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var tegn = /* @__PURE__ */ __name((n) => {
  const o = [];
  while (o.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 256 - 256 % TEGN.length && o.length < n) o.push(TEGN[b % TEGN.length]);
  return o.join("");
}, "tegn");
var feil = /* @__PURE__ */ __name((f, kode = 400) => ({ feil: f, kode }), "feil");
var FERDIG = 4;
var SENT = 12;
var len = /* @__PURE__ */ __name((n) => {
  const o = [];
  do {
    let b = n & 127;
    n >>= 7;
    if (n) b |= 128;
    o.push(b);
  } while (n);
  return o;
}, "len");
var publiser = /* @__PURE__ */ __name((emne, d) => {
  const e = enk.encode(emne), n = len(2 + e.length + 1 + d.length), o = new Uint8Array(1 + n.length + 2 + e.length + 1 + d.length);
  o[0] = 49;
  o.set(n, 1);
  let i = 1 + n.length;
  o[i++] = e.length >> 8;
  o[i++] = e.length & 255;
  o.set(e, i);
  i += e.length;
  o[i++] = 0;
  o.set(d, i);
  return o;
}, "publiser");
var varint = /* @__PURE__ */ __name((d, p) => {
  let v = 0, k = 1, x;
  do {
    x = d[p++];
    v += (x & 127) * k;
    k *= 128;
  } while (x & 128 && k < 3e8);
  return [v, p];
}, "varint");
var streng = /* @__PURE__ */ __name((d, p) => {
  const n = d[p] << 8 | d[p + 1];
  return [dek.decode(d.subarray(p + 2, p + 2 + n)), p + 2 + n];
}, "streng");
var EMNE = /^hofgolf2\/[0-9a-f]{20}\/[\w\/-]{1,80}$/;
var Lager = class extends DurableObject {
  static {
    __name(this, "Lager");
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.ip = /* @__PURE__ */ new Map();
    this.igjen = /* @__PURE__ */ new Map();
    this.tempo = /* @__PURE__ */ new WeakMap();
    for (const q of [
      "ab(endpoint TEXT PRIMARY KEY, pid TEXT, p256dh TEXT, auth TEXT, blokk TEXT, t INTEGER)",
      "brems(k TEXT PRIMARY KEY, t INTEGER)",
      "ret(emne TEXT PRIMARY KEY, d BLOB, ut INTEGER)",
      "spiller(pid TEXT PRIMARY KEY, navn TEXT, kode TEXT, t INTEGER, sommer INTEGER)",
      "nokkel(h TEXT PRIMARY KEY, pid TEXT, t INTEGER)",
      "runde(serie TEXT, dato TEXT, pid TEXT, start INTEGER, hc INTEGER, s TEXT, ferdig INTEGER, slag INTEGER, d INTEGER, v INTEGER, PRIMARY KEY(serie, dato, pid))",
      "krav(pid TEXT PRIMARY KEY, n INTEGER, t INTEGER)",
      "med(pid TEXT PRIMARY KEY, t INTEGER, navn TEXT)",
      "rekord(hull INTEGER, tee INTEGER, pid TEXT, slag INTEGER, t INTEGER, PRIMARY KEY(hull,tee,pid))",
      "vinn(id TEXT PRIMARY KEY, pid TEXT, navn TEXT, res TEXT, d TEXT, av INTEGER, t INTEGER)",
      "stemme(id TEXT, av TEXT, pid TEXT, PRIMARY KEY(id,av))",
      "kopi(dag TEXT PRIMARY KEY, j TEXT)",
      "tale(id TEXT PRIMARY KEY, pid TEXT, t INTEGER, d BLOB)"
    ]) this.sql.exec("CREATE TABLE IF NOT EXISTS " + q);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(".", ","));
    ctx.blockConcurrencyWhile(async () => {
      this.lobby = "hofgolf2/" + (await sha("emne:" + (env.LOBBY || "lobby-1"))).slice(0, 20) + "/";
      for (const r of this.sql.exec("SELECT * FROM ret")) this.igjen.set(r.emne, { d: new Uint8Array(r.d), ut: r.ut });
      if (!await ctx.storage.getAlarm()) await ctx.storage.setAlarm(Date.now() + 6e4);
    });
  }
  naa() {
    return Date.now() + (+this.env.FORSKYV || 0);
  }
  en(q, ...a) {
    return this.sql.exec(q, ...a).toArray()[0] || null;
  }
  alle(q, ...a) {
    return this.sql.exec(q, ...a).toArray();
  }
  // Slipper gjennom én gang per tidsrom
  brems(k, ms) {
    const na = Date.now(), r = this.en("SELECT t FROM brems WHERE k=?", k);
    if (r && na - r.t < ms) return false;
    this.sql.exec("INSERT OR REPLACE INTO brems VALUES(?,?)", k, na);
    return true;
  }
  forMange(ip, n, hva = "") {
    const na = Date.now(), k = ip + hva, a = (this.ip.get(k) || []).filter((t) => na - t < 36e5);
    a.push(na);
    if (this.ip.size > 5e3) this.ip.clear();
    this.ip.set(k, a);
    return a.length > n;
  }
  /* ---------- meldinger ---------- */
  async fetch(q) {
    if (q.headers.get("Upgrade") != "websocket") return new Response("", { status: 426 });
    const ip = q.headers.get("cf-connecting-ip") || "-", W = this.ctx.getWebSockets();
    if (W.length > 2e3 || this.ctx.getWebSockets(ip).length > 60) return new Response("fullt", { status: 503 });
    const u = new URL(q.url), [a, b] = Object.values(new WebSocketPair());
    if (u.pathname == "/lyd") {
      const rom = u.searchParams.get("rom") || "";
      if (!/^(klubb|[A-Z0-9]{4})$/.test(rom)) return new Response("", { status: 400 });
      if (this.forMange(ip, 400, "lyd")) return new Response("", { status: 429 });
      this.ctx.acceptWebSocket(b, [ip, "lyd:" + rom]);
      b.serializeAttachment({ l: rom, i: "", t: Date.now() });
      return new Response(null, { status: 101, webSocket: a });
    }
    this.ctx.acceptWebSocket(b, [ip]);
    b.serializeAttachment({ p: "", i: "" });
    return new Response(null, { status: 101, webSocket: a, headers: { "Sec-WebSocket-Protocol": "mqtt" } });
  }
  async webSocketMessage(w, m) {
    const A = w.deserializeAttachment();
    if (A && A.l) return this.lyd(w, A, m);
    if (typeof m == "string") return;
    const b = new Uint8Array(m), na = Date.now();
    let T = this.tempo.get(w);
    if (!T || na - T.t > 1e4) this.tempo.set(w, T = { t: na, n: 0 });
    if (++T.n > 250) {
      w.close(1008);
      return;
    }
    try {
      for (let i = 0; i < b.length; ) {
        const t = b[i] >> 4, q = b[i] >> 1 & 3, [n, p] = varint(b, i + 1), d = b.subarray(p, p + n);
        if (d.length < n || n > 7e3) {
          w.close(1002);
          return;
        }
        i = p + n;
        if (t == 1) await this.koblet(w, d);
        else if (t == 8) this.lytt(w, d);
        else if (t == 3) this.inn(w, d, q);
        else if (t == 12) w.send(new Uint8Array([208, 0]));
        else if (t == 14) w.close(1e3);
      }
    } catch (e) {
      console.error(e);
      try {
        w.close(1011);
      } catch {
      }
    }
  }
  webSocketClose(w) {
    const a = w.deserializeAttachment();
    try {
      w.close();
    } catch {
    }
    if (a && a.l && a.k) this.lydListe(a.l, w);
  }
  webSocketError(w) {
    const a = w.deserializeAttachment();
    if (a && a.l && a.k) this.lydListe(a.l, w);
  }
  /* ---------- live stemme ----------
     Et rom er enten «klubb», for alle som spiller eller ser på, eller koden til en runde, for dem som spiller sammen.
     Første melding er nøkkelen. Etter det sendes små lydpakker rett videre til de andre i rommet, og ingenting lagres. */
  async lyd(w, a, m) {
    if (typeof m == "string") {
      if (m == "?") {
        w.send(this.lydFolk(a.l));
        return;
      }
      if (m.length > 300) return;
      let v;
      try {
        v = JSON.parse(m);
      } catch {
        return;
      }
      const i = v && v.nokkel ? await this.hvem(v.nokkel) : "";
      if (!i && a.l != "klubb") {
        w.close(4001);
        return;
      }
      a.i = i;
      a.k = 1;
      w.serializeAttachment(a);
      this.lydListe(a.l);
      return;
    }
    if (!a.i || m.byteLength < 12 || m.byteLength > 1400) return;
    const na = Date.now();
    let T = this.tempo.get(w);
    if (!T || na - T.t > 1e4) this.tempo.set(w, T = { t: na, n: 0 });
    if (++T.n > 110) return;
    const p = enk.encode(a.i), o = new Uint8Array(1 + p.length + m.byteLength);
    o[0] = p.length;
    o.set(p, 1);
    o.set(new Uint8Array(m), 1 + p.length);
    for (const x of this.ctx.getWebSockets("lyd:" + a.l)) if (x != w) try {
      if (x.deserializeAttachment().i != a.i) x.send(o);
    } catch {
    }
  }
  // Den som ikke har gitt lyd fra seg på en stund, har mistet nettet og tas ut
  lydFolk(rom, uten) {
    const na = Date.now(), M = /* @__PURE__ */ new Map();
    let n = 0;
    for (const x of this.ctx.getWebSockets("lyd:" + rom)) {
      if (x == uten) continue;
      const a = x.deserializeAttachment(), s = this.ctx.getWebSocketAutoResponseTimestamp(x);
      if (na - Math.max(a.t, s ? +s : 0) > 9e4) {
        try {
          x.close(4002);
        } catch {
        }
        continue;
      }
      if (a.i) M.set(a.i, 1);
      else n++;
    }
    return JSON.stringify({ n: n + M.size, m: [...M.keys()].slice(0, 60).map((i) => [i, (this.en("SELECT navn FROM spiller WHERE pid=?", i) || {}).navn || "En spiller"]) });
  }
  lydListe(rom, uten) {
    const t = this.lydFolk(rom, uten);
    for (const x of this.ctx.getWebSockets("lyd:" + rom)) if (x != uten) try {
      x.send(t);
    } catch {
    }
  }
  async koblet(w, d) {
    let p = streng(d, 0)[1] + 1;
    const f = d[p];
    p += 3;
    let n;
    [n, p] = varint(d, p);
    p += n;
    [, p] = streng(d, p);
    let i = "", k = "";
    if (f & 128) [i, p] = streng(d, p);
    if (f & 64) [k, p] = streng(d, p);
    const a = w.deserializeAttachment();
    a.i = i && k && await this.hvem(k) == i ? i : "";
    w.serializeAttachment(a);
    w.send(new Uint8Array([32, 3, 0, 0, 0]));
  }
  lytt(w, d) {
    let [n, p] = varint(d, 2);
    const [e] = streng(d, p + n), pre = e.replace(/#$/, "");
    if (!/^hofgolf2\/[0-9a-f]{20}\/$/.test(pre)) {
      w.send(new Uint8Array([144, 4, d[0], d[1], 0, 143]));
      return;
    }
    const a = w.deserializeAttachment();
    a.p = pre;
    w.serializeAttachment(a);
    w.send(new Uint8Array([144, 4, d[0], d[1], 0, 0]));
    const na = Date.now();
    for (const [k, v] of this.igjen) if (k.startsWith(pre)) if (v.ut && v.ut < na) this.glem(k);
    else w.send(publiser(k, v.d));
  }
  glem(k) {
    this.igjen.delete(k);
    this.sql.exec("DELETE FROM ret WHERE emne=?", k);
  }
  inn(w, d, q) {
    let [e, p] = streng(d, 0);
    if (q) p += 2;
    let [n, r] = varint(d, p), ut = 0;
    for (const slutt = r + n; r < slutt; ) {
      if (d[r] != 2) break;
      ut = Date.now() + (d[r + 1] * 2 ** 24 + (d[r + 2] << 16) + (d[r + 3] << 8) + d[r + 4]) * 1e3;
      r += 5;
    }
    const inn = d.slice(p + n + 1);
    const a = w.deserializeAttachment();
    if (!EMNE.test(e) || inn.length > 6100 || !e.startsWith(a.p || "-")) return;
    const sti = e.slice(e.indexOf("/", 9) + 1), lobby = e.startsWith(this.lobby);
    if (lobby) {
      const m = /^(?:[hmp]\/|r\/[a-z0-9]+\/)([a-z0-9]{6,20})$/.exec(sti);
      if (m && m[1] != a.i && this.en("SELECT 1 x FROM nokkel WHERE pid=? LIMIT 1", m[1])) return;
    }
    if (!inn.length) {
      if (!this.igjen.has(e)) return;
      this.glem(e);
    } else {
      if (this.igjen.size > 2e4 && !this.igjen.has(e)) return;
      this.igjen.set(e, { d: inn, ut });
      if (!(lobby && sti.startsWith("p/"))) this.sql.exec("INSERT OR REPLACE INTO ret VALUES(?,?,?)", e, inn, ut);
    }
    const pk = publiser(e, inn);
    for (const x of this.ctx.getWebSockets()) try {
      const y = x.deserializeAttachment();
      if (y.p && e.startsWith(y.p)) x.send(pk);
    } catch {
    }
  }
  /* ---------- spillere ---------- */
  async hvem(k) {
    if (typeof k != "string" || k.length != 43) return "";
    const r = this.en("SELECT pid FROM nokkel WHERE h=?", await sha("n:" + k));
    return r ? r.pid : "";
  }
  async nyNokkel(pid, egen) {
    const k = egen || b64(crypto.getRandomValues(new Uint8Array(32)));
    this.sql.exec("INSERT INTO nokkel VALUES(?,?,?)", await sha("n:" + k), pid, Date.now());
    this.sql.exec("DELETE FROM nokkel WHERE pid=? AND h NOT IN (SELECT h FROM nokkel WHERE pid=? ORDER BY t DESC LIMIT 6)", pid, pid);
    return k;
  }
  async nyKode(pid) {
    const k = tegn(8);
    this.sql.exec("UPDATE spiller SET kode=? WHERE pid=?", await sha("k:" + k), pid);
    return k.slice(0, 4) + "-" + k.slice(4);
  }
  /* ---------- vintersesongen ---------- */
  navn() {
    return Object.fromEntries(this.alle("SELECT pid, navn, sommer FROM spiller").map((s) => [s.pid, s]));
  }
  // Visningsnavn: fullt navn fra sommeren eller påmeldingen, ellers navnet i spillet
  navner() {
    const N = this.navn(), MN = Object.fromEntries(this.alle("SELECT pid, navn FROM med WHERE navn IS NOT NULL").map((m) => [m.pid, m.navn]));
    return (i, ellers) => i[0] == "#" ? sommer_default[+i.slice(1)].navn : !N[i] ? ellers || "En spiller" : N[i].sommer !== null && sommer_default[N[i].sommer] ? sommer_default[N[i].sommer].navn : MN[i] || N[i].navn;
  }
  sesong() {
    this.navner_ = this.navner();
    const na = this.naa(), idag = V.dato(na), N = this.navn(), R = this.alle("SELECT serie,dato,pid,slag,d,v,ferdig t FROM runde WHERE ferdig>0"), ute = this.alle("SELECT serie,pid,s FROM runde WHERE ferdig IS NULL AND dato=?", idag);
    const tatt = new Map(Object.values(N).filter((s) => s.sommer !== null).map((s) => [s.sommer, s.pid])), nv = /* @__PURE__ */ __name((i) => this.navner_(i), "nv"), ut = { t: na, dag: idag, serier: {} };
    for (const k in V.SERIER) {
      const som = {};
      sommer_default.forEach((s, n) => {
        if (s[k]) som[tatt.get(n) || "#" + n] = s[k];
      });
      const alle = R.filter((r) => r.serie == k), T = V.tabell(k, alle, som, idag), rad = /* @__PURE__ */ __name((p) => ({ i: p.pid, navn: nv(p.pid), n: p.n, so: p.sommer, vi: p.vinter, su: p.sum, si: p.siste }), "rad"), dager = [...new Set(alle.map((r) => r.dato))].sort().slice(-3);
      ut.serier[k] = { vinter: T.vinter.slice(0, 120).map(rad), sammen: T.sammen.slice(0, 120).map(rad), runder: Object.fromEntries(dager.map((d) => [d, V.plasser(k, alle.filter((r) => r.dato == d)).slice(0, 80).map((r) => ({ i: r.pid, navn: nv(r.pid), v: r.v, d: r.d, slag: r.slag }))])), ute: ute.filter((r) => r.serie == k).map((r) => ({ i: r.pid, navn: nv(r.pid), n: Object.keys(JSON.parse(r.s)).length })) };
    }
    const M = this.medlemmer();
    ut.med = { n: M.length, navn: M.slice(0, 60).map(nv) };
    ut.navn = sommer_default.map((s, n) => ({ n, navn: s.navn, o: s.o || 0, h: s.h || 0, s: s.s || 0, tatt: tatt.has(n) ? 1 : 0 }));
    return ut;
  }
  // Påmeldte, nyeste først. Den som har spilt eller fått navnet sitt godkjent, er også med
  medlemmer() {
    return this.alle("SELECT pid, MAX(t) t FROM (SELECT pid, t FROM med UNION ALL SELECT pid, start t FROM runde UNION ALL SELECT pid, t FROM krav UNION ALL SELECT pid, 0 t FROM spiller WHERE sommer IS NOT NULL) GROUP BY pid ORDER BY t DESC").map((r) => r.pid);
  }
  hc(pid, best) {
    const L = this.alle("SELECT d FROM runde WHERE pid=? AND ferdig>0 ORDER BY dato DESC, ferdig DESC LIMIT 3", pid).map((r) => r.d).reverse();
    return V.hcp(L, Number.isInteger(best) && best > -20 && best < 60 ? best : NaN);
  }
  start(pid, v) {
    const na = this.naa(), dag = V.dato(na), r = V.rundeFor(v.serie, dag);
    let g = this.en("SELECT * FROM runde WHERE serie=? AND dato IN (?,?) AND pid=? ORDER BY dato DESC LIMIT 1", String(v.serie), dag, V.dato(na - FERDIG * 36e5), pid);
    if (!g) {
      if (!r) return feil("ikke i dag", 409);
      this.sql.exec("INSERT INTO runde(serie,dato,pid,start,hc,s) VALUES(?,?,?,?,?,?)", v.serie, dag, pid, na, this.hc(pid, v.best), "{}");
      g = this.en("SELECT * FROM runde WHERE serie=? AND dato=? AND pid=?", v.serie, dag, pid);
    }
    return { ok: true, serie: g.serie, dato: g.dato, hc: g.hc, s: JSON.parse(g.s), ferdig: !!g.ferdig, v: g.v, liste: V.rundeFor(g.serie, g.dato).liste };
  }
  // Et hull kan leveres én gang. Når alle ni er inne, er runden ferdig
  hull(pid, v) {
    const g = this.en("SELECT * FROM runde WHERE serie=? AND dato=? AND pid=?", String(v.serie), String(v.dato), pid), na = this.naa();
    if (!g) return feil("ikke startet", 409);
    if (V.dato(na - SENT * 36e5) > g.dato) return feil("for sent", 409);
    const L = V.rundeFor(g.serie, g.dato).liste, s = JSON.parse(g.s);
    if (!g.ferdig) {
      for (const h of L) {
        const n2 = v.s && v.s[h];
        if (n2 === void 0 || s[h]) continue;
        if (!Number.isInteger(n2) || n2 < 1 || n2 > 30) return feil("slag");
        s[h] = n2;
      }
      const n = Object.keys(s).length;
      if (na - g.start < n * 6e3 && !this.env.TEST) return feil("for raskt", 409);
      if (n == L.length) {
        const r = V.regn(g.serie, s, L, g.hc);
        this.sql.exec("UPDATE runde SET s=?,ferdig=?,slag=?,d=?,v=? WHERE serie=? AND dato=? AND pid=?", JSON.stringify(s), na, r.slag, r.d, r.v, g.serie, g.dato, pid);
        g.ferdig = na;
        g.v = r.v;
      } else this.sql.exec("UPDATE runde SET s=? WHERE serie=? AND dato=? AND pid=?", JSON.stringify(s), g.serie, g.dato, pid);
    }
    const ut = { ok: true, s, ferdig: !!g.ferdig, v: g.v ?? null };
    if (g.ferdig) ut.plass = 1 + V.plasser(g.serie, this.alle("SELECT pid,d,v,ferdig t FROM runde WHERE serie=? AND dato=? AND ferdig>0", g.serie, g.dato)).findIndex((r) => r.pid == pid);
    return ut;
  }
  meg(pid) {
    const s = this.en("SELECT * FROM spiller WHERE pid=?", pid), k = this.en("SELECT n FROM krav WHERE pid=?", pid), dag = V.dato(this.naa() - FERDIG * 36e5);
    return { ok: true, sommer: s.sommer, krav: k ? k.n : null, med: this.medlemmer().includes(pid), harKode: !!s.kode, idag: this.alle("SELECT serie,dato,hc,s,ferdig,v FROM runde WHERE pid=? AND dato>=?", pid, dag).map((r) => ({ ...r, s: JSON.parse(r.s), ferdig: !!r.ferdig })) };
  }
  innhold() {
    return { t: Date.now(), spillere: this.alle("SELECT pid,navn,t,sommer FROM spiller"), runder: this.alle("SELECT * FROM runde"), krav: this.alle("SELECT * FROM krav"), med: this.alle("SELECT * FROM med"), rekord: this.alle("SELECT * FROM rekord"), vinn: this.alle("SELECT * FROM vinn") };
  }
  /* ---------- Hall of Fame ---------- */
  fame() {
    const nv = this.navner(), na = this.naa(), idag = V.dato(na), rek = [0, 1].map(() => Array(27).fill(null));
    for (const r of this.alle("SELECT * FROM rekord ORDER BY slag, t")) {
      const g = rek[r.tee][r.hull];
      if (!g) rek[r.tee][r.hull] = [r.slag, r.pid, nv(r.pid), r.t, 0];
      else if (g[0] == r.slag) g[4]++;
    }
    const R = this.alle("SELECT serie,dato,pid,slag,d,v,ferdig t FROM runde WHERE ferdig>0 AND dato<?", idag), G = {}, vinter = [];
    for (const r of R) (G[r.serie + r.dato] ||= []).push(r);
    for (const k in G) {
      const L = V.plasser(k[0], G[k]);
      if (V.rundeFor(k[0], k.slice(1))?.prove) continue;
      if (L.length) vinter.push({ id: "v" + k, i: L[0].pid, navn: nv(L[0].pid), res: L[0].v + (V.SERIER[k[0]].f == "stable" ? " poeng" : " slag"), d: k.slice(1), av: L.length });
    }
    const mestere = {};
    for (const k in V.SERIER) {
      const L = V.kalender(k);
      if (idag > L[L.length - 1].d) {
        const s = this.sesong().serier[k], f = /* @__PURE__ */ __name((l) => l[0] ? l[0].navn : null, "f");
        mestere[k] = [f(s.sammen), f(s.vinter)];
      }
    }
    return {
      t: na,
      rek,
      mestere,
      ess: this.alle("SELECT hull h,tee,pid i,t FROM rekord WHERE slag=1 AND hull<18 ORDER BY t DESC LIMIT 100").map((e) => ({ ...e, navn: nv(e.i) })),
      vinn: this.alle("SELECT id,pid i,navn,res,d,av FROM vinn ORDER BY d DESC LIMIT 600").map((v) => ({ ...v, navn: v.i ? nv(v.i, v.navn) : "" })),
      vinter: vinter.sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 80)
    };
  }
  rekord(pid, L) {
    if (!Array.isArray(L) || !L.length || L.length > 60) return feil("hull");
    const na = this.naa();
    for (const x of L) {
      if (!Array.isArray(x)) return feil("hull");
      const [h, t, n, naar] = x;
      if (!Number.isInteger(h) || h < 0 || h > 26 || t !== 0 && t !== 1 || !Number.isInteger(n) || n < (V.PAR[h] == 5 || h == 22 || h == 25 ? 2 : 1) || n > 20) return feil("hull");
      const g = this.en("SELECT slag FROM rekord WHERE hull=? AND tee=? AND pid=?", h, t, pid);
      if (!g || n < g.slag) this.sql.exec("INSERT OR REPLACE INTO rekord VALUES(?,?,?,?,?)", h, t, pid, n, Number.isInteger(naar) && naar <= na && naar > na - 14 * 864e5 ? naar : na);
    }
    this.fm = null;
    return { ok: true };
  }
  // En vinner skrives inn når admin melder det, eller når tre ulike spillere har kommet fram til det samme
  vinn(av, L, sikker) {
    if (!Array.isArray(L) || L.length > 30) return feil("vinner");
    const idag = V.dato(this.naa());
    for (const v of L) {
      if (!v || !/^(d20\d\d-\d\d-\d\d|u20\d\d-\d\d|k20\d\d-\d\dr?)$/.test(v.id) || !pidOk(v.pid) || !/^20\d\d-\d\d-\d\d$/.test(v.d) || v.d >= idag || v.d < V.pluss(idag, -120) || v.id[0] == "d" && v.id.slice(1) != v.d || v.id[0] == "k" && v.id.slice(1, 8) != v.d.slice(0, 7)) return feil("vinner");
      if (this.en("SELECT 1 x FROM vinn WHERE id=?", v.id)) continue;
      if (!sikker) {
        this.sql.exec("INSERT OR REPLACE INTO stemme VALUES(?,?,?)", v.id, av, v.pid);
        if (this.en("SELECT COUNT(*) n FROM stemme WHERE id=? AND pid=?", v.id, v.pid).n < 3) continue;
      }
      this.sql.exec("INSERT INTO vinn VALUES(?,?,?,?,?,?,?)", v.id, v.pid, navnOk(v.navn), String(v.res || "").replace(/[<>]/g, "").slice(0, 40), v.d, Math.min(999, Math.max(1, v.av | 0)), Date.now());
      this.sql.exec("DELETE FROM stemme WHERE id=?", v.id);
    }
    this.fm = null;
    return { ok: true };
  }
  /* ---------- talemeldinger: de første 43 tegnene er nøkkelen, resten er lyden ---------- */
  async taleInn(b, ip) {
    const pid = await this.hvem(dek.decode(b.slice(0, 43))), d = new Uint8Array(b.slice(43)), na = Date.now();
    if (!pid) return feil("nokkel", 401);
    if (d.length < 1e3 || d.length > 25e4 || d[0] != 72 || d[1] != 84 || d[2] != 49) return feil("lyd");
    this.sql.exec("DELETE FROM tale WHERE t<?", na - 864e5);
    if (this.forMange(ip, 120, "tale") || this.en("SELECT COUNT(*) n FROM tale WHERE pid=?", pid).n >= 40 || this.en("SELECT COUNT(*) n FROM tale").n >= 2e3) return feil("for mange", 429);
    const id = tegn(20).toLowerCase();
    this.sql.exec("INSERT INTO tale VALUES(?,?,?,?)", id, pid, na, d);
    return { ok: true, id };
  }
  taleUt(id) {
    const r = this.en("SELECT d FROM tale WHERE id=? AND t>?", id, Date.now() - 864e5 - 36e5);
    return r ? r.d : null;
  }
  /* ---------- admin: signert med nøkkelen i admin-lenken ---------- */
  async admin(v) {
    let d;
    try {
      if (!await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await crypto.subtle.importKey("jwk", this.env.ADMIN_X ? { ...ADMIN, x: this.env.ADMIN_X, y: this.env.ADMIN_Y } : ADMIN, ES, false, ["verify"]), fra64(v.s), enk.encode(v.d))) return feil("signatur", 403);
      d = JSON.parse(v.d);
    } catch {
      return feil("signatur", 403);
    }
    if (!Number.isInteger(d.t) || Math.abs(this.naa() - d.t) > 9e5) return feil("klokke", 403);
    if (!this.brems("adm:" + (await sha(v.d)).slice(0, 24), 864e5)) return feil("brukt", 403);
    if (d.hva == "krav") return { ok: true, krav: this.alle("SELECT k.pid,k.n,k.t,s.navn FROM krav k LEFT JOIN spiller s ON s.pid=k.pid ORDER BY k.t").map((k) => ({ ...k, sommer: sommer_default[k.n] || null, tatt: (this.en("SELECT navn FROM spiller WHERE sommer=? AND pid<>?", k.n, k.pid) || {}).navn || null })), koblet: this.alle("SELECT pid,navn,sommer FROM spiller WHERE sommer IS NOT NULL").map((s) => ({ ...s, som: (sommer_default[s.sommer] || {}).navn })), kopier: this.alle("SELECT dag FROM kopi ORDER BY dag DESC").map((k) => k.dag) };
    if (d.hva == "kopi") return { ok: true, data: this.innhold() };
    if (d.hva == "vinn") return this.vinn("admin", d.L, true);
    if (d.hva == "slettvinn") {
      this.sql.exec("UPDATE vinn SET pid='', navn='', res='' WHERE id=?", String(d.id));
      return { ok: true };
    }
    if (!pidOk(d.pid)) return feil("spiller");
    if (d.hva == "godkjenn") {
      const k = this.en("SELECT n FROM krav WHERE pid=?", d.pid);
      if (!k || !sommer_default[k.n]) return feil("krav", 409);
      this.sql.exec("UPDATE spiller SET sommer=NULL WHERE sommer=?", k.n);
      this.sql.exec("UPDATE spiller SET sommer=? WHERE pid=?", k.n, d.pid);
      this.sql.exec("DELETE FROM krav WHERE n=?", k.n);
      this.sql.exec("DELETE FROM krav WHERE pid=?", d.pid);
    } else if (d.hva == "avvis") this.sql.exec("DELETE FROM krav WHERE pid=?", d.pid);
    else if (d.hva == "frakoble") this.sql.exec("UPDATE spiller SET sommer=NULL WHERE pid=?", d.pid);
    else if (d.hva == "slett") this.sql.exec("DELETE FROM runde WHERE serie=? AND dato=? AND pid=?", String(d.serie), String(d.dato), d.pid);
    else if (d.hva == "slettrekord") this.sql.exec("DELETE FROM rekord WHERE hull=? AND tee=? AND pid=?", d.hull | 0, d.tee | 0, d.pid);
    else if (d.hva == "nykode") {
      this.sql.exec("INSERT OR IGNORE INTO spiller VALUES(?,?,NULL,?,NULL)", d.pid, navnOk(d.navn), Date.now());
      return { ok: true, kode_: await this.nyKode(d.pid) };
    } else return feil("ukjent");
    return { ok: true };
  }
  /* ---------- varsler ---------- */
  async nokler() {
    if (this.n) return this.n;
    let j = await this.ctx.storage.get("vapid");
    if (!j) {
      const p = await crypto.subtle.generateKey(ES, true, ["sign"]);
      j = { priv: await crypto.subtle.exportKey("jwk", p.privateKey), pub: b64(await crypto.subtle.exportKey("raw", p.publicKey)) };
      await this.ctx.storage.put("vapid", j);
    }
    return this.n = { pub: j.pub, priv: await crypto.subtle.importKey("jwk", j.priv, ES, false, ["sign"]) };
  }
  async send(r, data, ttl, emne) {
    const u = new URL(r.endpoint), n = await this.nokler(), d = b64(enk.encode('{"typ":"JWT","alg":"ES256"}')) + "." + b64(enk.encode(JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1e3) + 43200, sub: this.env.SIDE + "/hof-baneguide/" })));
    const jwt = d + "." + b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, n.priv, enk.encode(d)));
    const s = await fetch(r.endpoint, { method: "POST", headers: { Authorization: `vapid t=${jwt}, k=${n.pub}`, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: String(ttl), Urgency: "high", Topic: emne }, body: await krypter(JSON.stringify(data), r.p256dh, r.auth) });
    if (s.status == 404 || s.status == 410) this.sql.exec("DELETE FROM ab WHERE endpoint=?", r.endpoint);
    return s.status;
  }
  async sendAlle(mot, data, ttl, emne) {
    const S = await Promise.allSettled(mot.slice(0, 45).map((r) => this.send(r, data, ttl, emne)));
    return S.filter((s) => s.status == "fulfilled" && s.value < 300).length;
  }
  // Hver time: rydd, ta kopi om natta, og minn om dagens runde klokka 17
  async alarm() {
    const na = this.naa(), t = V.time(na), dag = V.dato(na);
    await this.ctx.storage.setAlarm(Date.now() + 36e5 - na % 36e5 + 12e4);
    try {
      if (t == 4 && !this.en("SELECT 1 x FROM kopi WHERE dag=?", dag)) {
        this.sql.exec("INSERT OR REPLACE INTO kopi VALUES(?,?)", dag, JSON.stringify(this.innhold()));
        this.sql.exec("DELETE FROM kopi WHERE dag NOT IN (SELECT dag FROM kopi ORDER BY dag DESC LIMIT 14)");
        this.sql.exec("DELETE FROM brems WHERE t<?", na - 2 * 864e5);
        this.sql.exec("DELETE FROM tale WHERE t<?", Date.now() - 864e5);
        for (const [k2, v] of this.igjen) if (v.ut && v.ut < Date.now()) this.glem(k2);
      }
      if (V.ukedag(dag) == 0 && t >= 18 && t < 22) {
        const side = this.en("SELECT COUNT(*) n FROM brems WHERE k LIKE ?", "uke:" + dag + "%").n;
        if (this.brems("uke:" + dag + t, 6048e5)) {
          const f = this.en("SELECT navn, pid FROM vinn WHERE id LIKE 'u%' AND pid<>'' AND d>=? ORDER BY d DESC LIMIT 1", V.pluss(dag, -2));
          await this.sendAlle(this.alle("SELECT * FROM ab ORDER BY t DESC LIMIT 45 OFFSET ?", side * 45), { t: "Ny uke, ny turnering", b: (f ? this.navner()(f.pid, f.navn) + " vant forrige uke. " : "") + "Ukens turnering har startet p\xE5 nytt. Klarer du \xE5 lede?", sti: "#uke" }, 14400, "uke");
        }
      }
      const k = V.serieI(dag);
      if (t == 17 && k && this.brems("minn:" + dag, 864e5)) {
        const med = this.alle("SELECT * FROM ab WHERE pid IN (SELECT pid FROM runde WHERE serie=? UNION SELECT pid FROM spiller WHERE sommer IS NOT NULL UNION SELECT pid FROM med) AND pid NOT IN (SELECT pid FROM runde WHERE serie=? AND dato=?) ORDER BY t DESC LIMIT 45", k, k, dag).filter((r) => {
          const p = this.en("SELECT sommer FROM spiller WHERE pid=?", r.pid);
          return this.en("SELECT 1 x FROM runde WHERE serie=? AND pid=? LIMIT 1", k, r.pid) || p && p.sommer !== null && sommer_default[p.sommer][k] || k == "o" && !this.en("SELECT 1 x FROM runde WHERE pid=? LIMIT 1", r.pid);
        }), n = this.en("SELECT COUNT(*) n FROM runde WHERE serie=? AND dato=? AND ferdig>0", k, dag).n;
        await this.sendAlle(med, { t: V.SERIER[k].n + " i kveld", b: n ? n + (n > 1 ? " har" : " har") + " levert. Du kan spille til midnatt." : "Du kan spille til midnatt.", sti: "#vinter" }, 14400, "runde");
      }
    } catch (e) {
      console.error(e);
    }
  }
  async ta(sti, v, ip) {
    if (sti == "/nokkel") return { nokkel: (await this.nokler()).pub };
    if (sti == "/sesong") {
      const na = Date.now();
      if (!this.ses || na - this.ses.t > 4e3) this.ses = this.sesong();
      return this.ses;
    }
    if (sti == "/fame") {
      if (!this.fm || Date.now() - this.fm.t0 > 6e4) this.fm = { t0: Date.now(), d: this.fame() };
      return this.fm.d;
    }
    if (this.forMange(ip, 900)) return feil("for mange", 429);
    if (sti == "/inn") {
      const egen = typeof v.n == "string" && /^[\w-]{43}$/.test(v.n) ? v.n : "";
      if (!pidOk(v.id)) return feil("spiller");
      if (egen) {
        const h = await this.hvem(egen);
        if (h) return h == v.id ? { ok: true, nokkel: egen } : feil("nokkel");
      }
      if (this.en("SELECT 1 x FROM nokkel WHERE pid=? LIMIT 1", v.id)) return feil("opptatt", 409);
      if (this.forMange(ip, 40, "inn") || this.en("SELECT COUNT(*) n FROM spiller").n > 5e3) return feil("for mange", 429);
      this.sql.exec("INSERT OR IGNORE INTO spiller VALUES(?,?,NULL,?,NULL)", v.id, navnOk(v.navn), Date.now());
      return { ok: true, nokkel: await this.nyNokkel(v.id, egen) };
    }
    if (sti == "/hent") {
      if (this.forMange(ip, 15, "hent")) return feil("for mange", 429);
      const s = this.en("SELECT pid,navn FROM spiller WHERE kode=?", await sha("k:" + String(v.kode || "").toUpperCase().replace(/[^A-Z0-9]/g, "")));
      return s ? { ok: true, id: s.pid, navn: s.navn, nokkel: await this.nyNokkel(s.pid) } : feil("kode", 404);
    }
    if (sti == "/admin") {
      if (this.forMange(ip, 300, "adm")) return feil("for mange", 429);
      const r = await this.admin(v);
      this.ses = this.fm = null;
      return r;
    }
    if (["/navn", "/kode", "/meg", "/start", "/hull", "/krav", "/med", "/rekord", "/vinn", "/slett"].includes(sti)) {
      const pid = await this.hvem(v.nokkel);
      if (!pid) return feil("nokkel", 401);
      if (sti == "/navn") {
        this.sql.exec("UPDATE spiller SET navn=? WHERE pid=?", navnOk(v.navn), pid);
        this.ses = this.fm = null;
        return { ok: true };
      }
      if (sti == "/kode") return { ok: true, kode_: await this.nyKode(pid) };
      if (sti == "/meg") return this.meg(pid);
      if (sti == "/start") {
        const r = this.start(pid, v);
        this.ses = null;
        return r;
      }
      if (sti == "/hull") {
        const r = this.hull(pid, v);
        this.ses = null;
        return r;
      }
      if (sti == "/rekord") return this.rekord(pid, v.L);
      if (sti == "/vinn") return this.vinn(pid, v.L);
      if (sti == "/med") {
        this.sql.exec("INSERT OR IGNORE INTO med(pid,t) VALUES(?,?)", pid, Date.now());
        if (v.navn !== void 0) {
          const n = String(v.navn).replace(/[^\p{L}\p{M} .'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 28);
          if (n.length < 2) return feil("navn");
          const i = sommer_default.findIndex((s) => V.navn(s.navn) == V.navn(n));
          if (i >= 0 && !this.en("SELECT 1 x FROM spiller WHERE pid=? AND sommer=?", pid, i)) return { ...feil("sommer", 409), n: i };
          this.sql.exec("UPDATE med SET navn=? WHERE pid=?", n, pid);
        }
        this.ses = null;
        return { ok: true };
      }
      if (sti == "/krav") {
        if (v.n === null) {
          this.sql.exec("DELETE FROM krav WHERE pid=?", pid);
          return { ok: true };
        }
        if (!Number.isInteger(v.n) || !sommer_default[v.n]) return feil("navn");
        if (this.en("SELECT 1 x FROM spiller WHERE sommer=?", v.n)) return feil("tatt", 409);
        this.sql.exec("INSERT OR REPLACE INTO krav VALUES(?,?,?)", pid, v.n, Date.now());
        this.sql.exec("INSERT OR IGNORE INTO med(pid,t) VALUES(?,?)", pid, Date.now());
        this.ses = null;
        return { ok: true };
      }
      for (const t of ["spiller", "nokkel", "krav", "runde", "ab", "tale", "med", "rekord", "vinn", "stemme"]) this.sql.exec(`DELETE FROM ${t} WHERE pid=?`, pid);
      this.ses = this.fm = null;
      return { ok: true };
    }
    if (sti == "/abonner") {
      const s = v.sub || {}, k = s.keys || {};
      let u;
      try {
        u = new URL(s.endpoint);
      } catch {
        return feil("adresse");
      }
      if (!pidOk(v.pid) || !(u.protocol == "https:" && VERT.test(u.hostname) || this.env.TEST) || s.endpoint.length > 1e3 || !/^[\w-]{80,100}$/.test(k.p256dh || "") || !/^[\w-]{16,40}$/.test(k.auth || "")) return feil("abonnement");
      if (this.en("SELECT COUNT(*) n FROM ab").n > 2e3) return feil("fullt", 507);
      this.sql.exec("INSERT OR REPLACE INTO ab VALUES(?,?,?,?,?,?)", s.endpoint, v.pid, k.p256dh, k.auth, JSON.stringify((Array.isArray(v.blokk) ? v.blokk : []).filter(pidOk).slice(0, 100)), Date.now());
      return { ok: true };
    }
    if (sti == "/av") {
      this.sql.exec("DELETE FROM ab WHERE endpoint=?", String(v.endpoint || ""));
      return { ok: true };
    }
    if (sti == "/hendelse") {
      if (!pidOk(v.fra)) return feil("spiller");
      const navn = navnOk(v.navn);
      let mot, data, ttl, emne;
      if (v.type == "inv") {
        if (!pidOk(v.til) || !/^[A-Z0-9]{4}$/.test(v.kode || "")) return feil("invitasjon");
        if (!this.brems("inv:" + v.fra + ":" + v.til, 45e3)) return { ok: true, sendt: 0 };
        mot = this.alle("SELECT * FROM ab WHERE pid=?", v.til);
        data = { t: navn + " inviterer deg til golf", b: "Trykk for \xE5 bli med.", kode: v.kode };
        ttl = 43200;
        emne = "inv";
      } else if (v.type == "paa") {
        if (!this.brems("paa:" + v.fra, 2 * 36e5)) return { ok: true, sendt: 0 };
        mot = this.alle("SELECT * FROM ab WHERE pid<>? ORDER BY t DESC LIMIT 45", v.fra);
        data = { t: navn + " er p\xE5 nett", b: "\xC5pne spillet for \xE5 invitere til en runde." };
        ttl = 1800;
        emne = "paa";
      } else return feil("type");
      return { ok: true, sendt: await this.sendAlle(mot.filter((r) => !JSON.parse(r.blokk).includes(v.fra)), data, ttl, emne) };
    }
    return feil("finnes ikke", 404);
  }
};
var src_default = {
  async fetch(q, env) {
    const u = new URL(q.url), h = { "Access-Control-Allow-Origin": env.SIDE, "Access-Control-Allow-Headers": "content-type", "Access-Control-Max-Age": "86400", Vary: "Origin", "Cache-Control": "no-store" }, svar = /* @__PURE__ */ __name((d, s = 200) => Response.json(d, { status: s, headers: h }), "svar"), L = env.LAGER.get(env.LAGER.idFromName("hof"));
    if (q.method == "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (u.pathname == "/") return new Response("Serveren til Hof golfspill er i drift.", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    if (u.pathname == "/mqtt" || u.pathname == "/lyd") return q.headers.get("Origin") == env.SIDE ? L.fetch(q) : new Response("", { status: 403 });
    if (u.pathname.startsWith("/tale/")) {
      const id = u.pathname.slice(6), d = q.method == "GET" && /^[a-z0-9]{20}$/.test(id) ? await L.taleUt(id) : null;
      return d ? new Response(d, { headers: { ...h, "Content-Type": "application/octet-stream", "Cache-Control": "private, max-age=86400" } }) : svar({ feil: "finnes ikke" }, 404);
    }
    if (u.pathname == "/tale") {
      if (q.method != "POST" || q.headers.get("Origin") != env.SIDE) return svar({ feil: "ikke tillatt" }, 403);
      if (+q.headers.get("content-length") > 26e4) return svar({ feil: "for stort" }, 413);
      const b = await q.arrayBuffer();
      if (b.byteLength > 26e4 || b.byteLength < 100) return svar({ feil: "for stort" }, 413);
      const r2 = await L.taleInn(b, q.headers.get("cf-connecting-ip") || "-");
      return svar(r2, r2.kode || 200);
    }
    let v = {};
    if (!["/nokkel", "/sesong", "/fame"].includes(u.pathname)) {
      if (q.method != "POST" || q.headers.get("Origin") != env.SIDE) return svar({ feil: "ikke tillatt" }, 403);
      const t = await q.text();
      if (t.length > 6e3) return svar({ feil: "for stort" }, 413);
      try {
        v = JSON.parse(t);
      } catch {
        return svar({ feil: "json" }, 400);
      }
      if (!v || typeof v != "object") return svar({ feil: "json" }, 400);
    }
    const r = await L.ta(u.pathname, v, q.headers.get("cf-connecting-ip") || "-");
    return svar(r, r.kode || 200);
  }
};

// ../srvtest/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../srvtest/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-H0ywBU/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../srvtest/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-H0ywBU/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  Lager,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
