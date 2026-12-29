# Hof baneguide

Webapp for Hof golfbane. Bare statiske filer: ingen server, innlogging eller byggesteg.

## Legg ut på GitHub Pages

1. Lag et nytt repo, for eksempel `hof-baneguide`.
2. Last opp alt i denne mappen til roten av repoet.
3. Åpne Settings, så Pages. Velg Deploy from a branch, `main` og `/ (root)`.
4. Åpne `https://<brukernavn>.github.io/hof-baneguide/` på telefonen.

GPS krever https. Det har GitHub Pages.

## Når du endrer noe

Øk versjonen tre steder til samme tall: `V` øverst i `sw.js` (`hof-v10`), `<meta name="versjon">` og alle `?v=` i `index.html`. Da henter spillet den nye utgaven selv. Glemmer du det, kan folk få en blanding av gammelt og nytt.

## Filer

- `ikoner/logo.png`: klubbens logo. Den tilhører Hof Golfklubb.
- `innhold.js`: tips, greenmål og lokale regler. Trygg å redigere.
- `bane.json`: kart, terreng, trær, utslag og lengder.
- `plan.html`, `plan.js`, `plan.css`: Shot Lab. Planlegger runden med 1000 simulerte slag per valg, ut fra spillerens hcp, køller og målte slag. Vær fra MET Norge.
- `tv.js`: storskjermen, åpnes med `index.html#storskjerm`. Følger spillerne på banen, og viser lister, klokke, sponsorer og QR-kode.
- Dagens slag (`#dag`) og Ukens turnering (`#uke`) ligger i `golfspill.js`. Hull, flagg og vind regnes ut fra datoen eller uka i norsk tid, så alle får det samme uten server.
- Egne turneringer (`#tur-<id>`) ligger i `golfspill.js`. Alle ser turneringene og stillingen. I en lukket turnering må man ha koden for å spille. Koden holder andre ute i appen, men er ikke en sikkerhetslås.
- `flagg.html`, `flagg.js`, `flagg.css`: greenkeeper-verktøyet. Flaggplassering med fall, slitasje, historikk, turneringer og flaggkart på A4. Arkivet ligger i nettleseren til greenkeeperen.
- `flaggnett.js`: deler flaggene med spillerne. Meldingene er signert, og bare den som har greenkeeper-lenken, kan legge dem ut.
- `greenkart.js`: tegner greenene med fall.
- `hoyder.json`, `hoyde.js`: finere høyder på greenene, ett punkt per halvmeter. Snitt av Kartverkets laserskanninger fra 2016 og 2021 (hoydedata.no). Brukes av spillet og Shot Lab.
- `plansim.js`: regnemotoren bak Shot Lab. Ingen skjerm eller nett, så den kan testes i node. Spredningen er stilt inn etter offentlige amatørtall.
- `guide.html`, `app.js`, `stil.css`: baneguiden med GPS, score og innstillinger.
- `3d.html`: 3D-visningen.
- `index.html`, `golfspill.js`, `golfspill.css`, `nett.js`, `bane3d.js`: golfspillet, som er forsiden.
- `regler.js`: spillformer, hcp og poeng. Ingen skjerm eller nett, så den kan testes i node.
- `golfspill.html`: sender gamle lenker videre til forsiden.
- `pynt.js`: sponsorskilt og Jens i traktoren. Bare til å se på, påvirker ikke ballen eller scoren. Hvilken sponsor som står på hvilket hull, endres øverst i filen. Bildene ligger i `sponsorer/`.
- `trening.js`: treningsområdet i 3D (matter, skilt, flagg og baller). Plasseringen av matter, mål og klipt gress står i `bane.json` under `tr`. Midten av matterekka og de to øvingsgreenene er satt etter Google Maps. Kantene på rangen og avstandene til målene er anslått.
- `vinter.js`, `vinterside.js`: regler og sider for Vintersesongen.
- `tale.js`: talemeldinger i chatten. Lyden ligger på serveren i ett døgn.
- `radio.js`, `radiolyd.js`: live stemme. Alle som spiller eller ser på, deler én kanal. En runde med venner har sin egen, som bare de hører. Lyden går gjennom serveren (`/lyd`) og lagres aldri.
- `diplom.js`: tegner diplomet til den som vinner.
- `live.js`: de andre spillerne ute på banen, med navn, score og ball. Bare til å se på.
- `sw.js`: gjør at appen virker uten nett.

## Golfspillet

En til fire spillere, på samme telefon eller hver sin. På hver sin telefon sender én spiller en lenke, og alle spiller i sitt eget tempo.

Hver telefon legger sin egen stilling på en åpen meldingstjeneste (MQTT) og leser de andres. Siste stilling ligger der i ett døgn, så spillet tåler at noen bytter app eller mister nettet. Det brukes to gratis tjenester samtidig, `broker.emqx.io` og `broker.hivemq.com`, i tilfelle den ene er nede. Navn og stilling er kryptert med spillkoden, men koden er kort, så ikke bruk det til noe hemmelig.

Den som melder seg inn i spillklubben, får en profil på telefonen sin (navn, hcp og en tilfeldig id, uten passord). Dette er ikke medlemskap i Hof Golfklubb. Navn, hcp, score og om du er på nett er synlig for alle som har spillet åpent. Medlemslista og topplistene ligger hos de samme tjenestene, og hver telefon husker dem og legger dem tilbake hvis de forsvinner. Det finnes ingen kontroll mot juks.

Spillformer: slagspill, stableford, matchspill, best ball, én kølle og klubbmesterskap. Klubbmesterskapet går fra den første til den siste dagen i hver måned: 18 hull, samme vind for alle, ubegrenset antall runder, og den beste teller. Vinneren er den med færrest slag fra gul tee. Rød tee har egen liste. Direktelenke: `#km`.

Chatten i klubbhuset kan leses av alle som har spillet. Meldingene ligger i ett døgn. Admin kan slette meldinger, scorer og medlemmer, og hver spiller kan skjule andre.

Egen server ligger i mappen `server` (Cloudflare Workers med en Durable Object). Den tar vare på medlemsliste, scorer og chat, låser hver profil til telefonen med en nøkkel, sender varsler og fører Vintersesongen. De to åpne MQTT-tjenestene er fortsatt med som reserve. Er serveren nede, virker alt unntatt Vintersesongen og varsler til lukket telefon.

**Hall of Fame** (`fame.js`): serveren husker hver spillers beste score på hvert hull, og hvem som har vunnet. Rekorden står på skiltet ved utslaget. Er flere like gode, står den som gjorde det først. En vinner av Dagens slag, ukens turnering eller klubbmesterskapet skrives inn når admin eller tre spillere melder det samme. Direktelenke: `#fame`.

Direktelenke til påmelding: `#bli-med`.

**Vintersesongen** (`vinter.js`, `vinterside.js`): Damegolf, Seniorgolf, Onsdagsgolf og Herregolf spilles i spillet på faste dager fra 4. januar til banen åpner. Datoer, poeng og regler står øverst i `vinter.js`. Den samme filen ligger i `server/src`, og de to må være like. Hvert hull sendes til serveren når det er spilt. Sluttpoengene fra sommeren 2026 står i `server/src/sommer.js`, brukt etter avtale med klubben.

Tjenestene er laget for testing og hobbybruk og har ingen garanti. Blir spillet mye brukt, bør du sette opp din egen MQTT-tjeneste og sette `window.HOF_TJENESTER=['wss://din.server/mqtt']` før `nett.js` lastes.

## Admin

Admin blir du ved å åpne en hemmelig lenke én gang på telefonen din. Lenken inneholder en nøkkel som ikke ligger i dette repoet. Listen over det som er fjernet, er signert med nøkkelen, og alle spill sjekker signaturen mot `ADMIN` i `golfspill.js`. Er lenken på avveie, lag et nytt nøkkelpar og bytt `ADMIN`.

## Før den deles offentlig

- Få ja fra klubben til navn, eventuell logo og tips som bygger på baneguiden deres.
- Sjekk utslag, out of bounds, droppesone og fairwaykanter ute på banen. Bruk Mer, så Mål opp banen.
- Behold krediteringen av Kartverket og OpenStreetMap.

## Kilder

Kartverket (høydedata og kart), OpenStreetMap-bidragsytere (ODbL), hofgolfklubb.no (lengder, par, index, slope, lokale regler). Three.js r128 (MIT), qrcode-generator 2.0.4 (MIT) og Familjen Grotesk (OFL), se `vendor/`.

## The Scottish Dream og Engbanen

To baner med ni oppdiktede hull hver. The Scottish Dream ligger på jordene vest for Hofveien, og Engbanen øst for Kopstadlinna. Terreng, skog, veier og hus er ekte, fra Kartverkets laserdata og OpenStreetMap. Hullene ligger i `nye.js`, og landskapet i `bane2.json` og `bane3.json`. I spillet har de nummer 18–26 (D1–D9) og 27–35 (E1–E9). De kan spilles i vanlige runder, i runder med venner og i turneringer spillerne lager selv. Dagens slag, ukens turnering, klubbmesterskapet og Vintersesongen bruker bare hull 0–17.

`naboer.js` legger de tre banene i samme landskap, med bygda rundt fra `omland.json` (Kartverket og OpenStreetMap). Banen som spilles, har full kvalitet, og de andre tegnes enklere. Spillerne på alle banene vises live. `film.js` lager flyover-videoen under Admin.

`hullkart.js` tegner det lille kartet over hullet nede i hjørnet mens du spiller. Trykk på kartet for å gjøre det større. Nær greenen zoomer det inn.


## Grafikk

Spillet har tre valg i menyen under en runde: ny, vanlig og enkel.

- `ny3d.js`, `ny3dtre.js` og `ny3dtekstur.js` er den nye grafikken fra versjon 39. Den bruker samme grensesnitt som `bane3d.js` (vanlig og enkel).
- Fysikken ligger i `golfspill.js` og er lik i alle tre. Bunkerkanter, gress og trær i den nye er bare til å se på.
- Den nye har fem trinn og velger selv etter farten på telefonen. Går det for tregt på laveste trinn, eller feiler noe, brukes vanlig grafikk neste gang.
- Lite grafikkminne (`lav`) gir alltid den gamle grafikken.
