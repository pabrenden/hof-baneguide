# Hof server

Serveren til golfspillet på Hof. Den kjører på Cloudflare og har fire jobber:

- **Meldinger:** hvem som spiller, chat, invitasjoner og topplister (samme språk som de åpne MQTT-tjenestene).
- **Spillere:** hver telefon får en nøkkel, og en personlig kode til ny telefon. Ingen passord og ingen e-post.
- **Vintersesongen:** tar imot hvert hull, regner ut poeng og tabeller, og tar kopi hver natt.
- **Varsler:** invitasjoner, spillere på nett og dagens runde.

Cloudflare er koblet til dette repoet (Workers Builds, rotmappe `/`, kommando `npx wrangler deploy`). Oppsettet står i `wrangler.jsonc` i rotmappen, og serveren legges ut på nytt ved hver endring på `main`. Data blir liggende.

Adressen står i `nett.js`. `src/vinter.js` er en kopi av `vinter.js` i spillet, og de to må være like.
