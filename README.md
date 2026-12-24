# Hof baneguide

Webapp for Hof golfbane. Bare statiske filer: ingen server, innlogging eller byggesteg.

## Legg ut på GitHub Pages

1. Lag et nytt repo, for eksempel `hof-baneguide`.
2. Last opp alt i denne mappen til roten av repoet.
3. Åpne Settings, så Pages. Velg Deploy from a branch, `main` og `/ (root)`.
4. Åpne `https://<brukernavn>.github.io/hof-baneguide/` på telefonen.

GPS krever https. Det har GitHub Pages.

## Når du endrer noe

Øk `V` øverst i `sw.js` (for eksempel `hof-v3` til `hof-v4`). Ellers ser folk den gamle utgaven.

## Filer

- `innhold.js`: tips, greenmål og lokale regler. Trygg å redigere.
- `bane.json`: kart, terreng, trær, utslag og lengder.
- `index.html`, `app.js`, `stil.css`: spillemodus, score og innstillinger.
- `3d.html`: 3D-visningen.
- `golfspill.html`, `golfspill.js`, `golfspill.css`, `bane3d.js`: golfspillet.
- `sw.js`: gjør at appen virker uten nett.

## Golfspillet

En til fire spillere, på samme telefon eller hver sin. På hver sin telefon lager én spiller et spill og deler koden.

Telefonene kobles direkte sammen med PeerJS (WebRTC). Den gratis tjenesten til PeerJS (`0.peerjs.com`) brukes til å finne hverandre, så dette krever nett og at tjenesten er oppe. Direkte kobling betyr også at spillerne i prinsippet kan se hverandres IP-adresse. Vil du drive koblingstjenesten selv, kjør pakken `peer` og sett for eksempel `window.HOF_PEER={host:'din.server',port:443,secure:true}` før `golfspill.js` lastes.

Verten må ha siden åpen hele tiden.

## Før den deles offentlig

- Få ja fra klubben til navn, eventuell logo og tips som bygger på baneguiden deres.
- Sjekk utslag, out of bounds, droppesone og fairwaykanter ute på banen. Bruk Mer, så Mål opp banen.
- Behold krediteringen av Kartverket og OpenStreetMap.

## Kilder

Kartverket (høydedata og kart), OpenStreetMap-bidragsytere (ODbL), hofgolfklubb.no (lengder, par, index, slope, lokale regler). Three.js r128 (MIT), PeerJS 1.5.4 (MIT) og Familjen Grotesk (OFL), se `vendor/`.
