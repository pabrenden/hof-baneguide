# Ny grafikk, prøvehull

Prøve på ny grafikk for hull 5. Ligger bare på grenen `grafikk2`. Spillet på `main` er ikke endret.

Lag testsiden: `python3 grafikk2/bygg.py .` Resultatet er `grafikk2/ut/index.html`, én fil uten avhengigheter.

- `tekstur.js`: gress, sand, støy og løv, laget i nettleseren.
- `tre.js`: trær med greiner og løv, og bilder av de samme trærne til avstand.
- `bane2.js`: lys, himmel, dis, terreng, gress, bunkerkanter, vann med speiling, skog og hus.
- `demo.js`: kamera, slag, reprise, bytte mellom ny og dagens grafikk, automatisk kvalitet og fartstest.

Fysikken klippes ut av `golfspill.js` når siden bygges. Bunkerne er senket bare i bildet, ikke i fysikken.
Målte data: høyder, trær, bygninger, vann og veier (Kartverket). Anslått: tresort. Pynt: gresstuster, siv, blomster, bunkerkantens høyde, åker og skyer.
