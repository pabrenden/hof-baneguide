# Varsler for Hof golfspill

Sender varsler til telefoner der spillet er lukket (Web Push). Kjører gratis på Cloudflare Workers.

[Legg ut på Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/pabrenden/hof-baneguide/tree/main/varsel)

Behold navnet `hof-varsel`. Spillet leter etter `https://hof-varsel.patborje.workers.dev` (se `VARSEL` i `golfspill.js`).

Nøkkelen som signerer varslene, lages av tjenesten selv første gang den brukes. Tjenesten lagrer bare varseladressen til hver telefon og spiller-id-en. Teksten i varslene lages her, så ingen kan sende egen tekst.
