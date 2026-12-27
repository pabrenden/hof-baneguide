# Hof server

Serveren til golfspillet på Hof. Den kjører på Cloudflare og har fire jobber:

- **Meldinger:** hvem som spiller, chat, invitasjoner og topplister (samme språk som de åpne MQTT-tjenestene).
- **Spillere:** hver telefon får en nøkkel, og en personlig kode til ny telefon. Ingen passord og ingen e-post.
- **Vintersesongen:** tar imot hvert hull, regner ut poeng og tabeller, og tar kopi hver natt.
- **Varsler:** invitasjoner, spillere på nett og dagens runde.

Trykk her for å legge den ut på din egen konto:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/pabrenden/hof-baneguide/tree/main/server)

La navnet stå som `hof-server`. `src/vinter.js` er en kopi av `vinter.js` i spillet, og de to må være like.
