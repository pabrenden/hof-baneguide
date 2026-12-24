// Tekst om banen. Kan redigeres uten å røre resten av appen.
window.TIPS=[
'Langtslående kan gå for greenen, men risikoen er stor: vann foran og på høyre side, stor bunker til venstre og out of bounds langs venstre side og bak. Legg deg heller foran greenen, litt til høyre. Greenen er nokså flat og faller fra bakkant mot forkant.',
'Vannet ligger bare tre meter foran greenen, og hvert år plukkes det rundt 3000 baller opp av det. Står flagget til venstre, er det dristig å gå rett på. Out of bounds på begge sider i starten og til venstre for vannet. Greenen er flat.',
'Kort par 4 der birdie er mulig. Går du for greenen, må du over vannet. Tryggest er fairway til venstre for det første vannet og et kort innspill. Out of bounds langs hele venstre side. Bakken faller mer mot vannet enn du tror.',
'Lengdekontroll avgjør. Greenen ligger på tvers og er bare sju meter dyp, med en bunker rett foran. Out of bounds til høyre og bak. Les greenen nøye før du putter.',
'Banens vanskeligste par 3, og lengre enn det ser ut. Vurder en kølle mer. Bunkeren i forkant trekker til seg baller, så høyre side av greenen er tryggest. Out of bounds til høyre, venstre og bak.',
'Slå rett. Vann til høyre og bak, bunker til venstre, og out of bounds langs hele høyre side. De fleste slag havner til venstre for greenen. Greenen er ondulert og faller mot forkant.',
'Banens lengste hull og index 1. Kommer du forbi bunkeren du ser fra tee, kan du nå greenen på tre. Andreslaget er trangt, med out of bounds langs hele venstre side. Greenen har to platåer og heller mot front og høyre.',
'Du trenger et langt utslag for å slippe et langt innspill til en liten green oppe på et platå. Utslaget avgjør om du går til høyre eller venstre for treet. Greenen er ondulert og faller framover. Bogey er godkjent her.',
'Oversiktlig hull med vann på venstre side. Havner du for langt til høyre, kommer bunkerne og vannet foran greenen i spill. Greenen er 42 meter lang, så merk deg hvor flagget står når du går ut fra 1. tee.',
'Hull 1 fra nytt utslagssted, ti meter lengre fra gul. Et jern midt i fairway gir et fullt slag inn. Nede til venstre tar du vannet ut av spill. Greenen voktes av vann til høyre og bunker til venstre.',
'Hull 2, men 17 meter kortere fra gul og 32 fra rød. Flagg til høyre kan du gå for. Flagg innerst til venstre er fortsatt svært risikabelt.',
'Hull 3, uendret fra gul. Fra rød er vannet mer med i spillelinjen. Bruk ikke for mye kølle, og legg deg til venstre for det første vannet. Greenen heller mot venstre, så sikt litt til høyre for flagget.',
'Hull 4, og banens korteste. Index 18, men bunkeren foran den grunne greenen gjør par langt fra sikkert. Treff riktig lengde.',
'Hull 5, litt kortere, men fortsatt vanskelig. Sikt trygt mellom greenen og bunkeren til høyre. En flaggplassering til venstre kan by på problemer.',
'Hull 6, likt fra gul. Fra rød er det 37 meter kortere, men bunkeren til venstre er mer i spillelinjen. Sikt midt på greenen og ta to putter.',
'Hull 7 fra et sted lenger til venstre, med bedre vinkel fra gul. Sikt mot høyre side av bunkeren og la ballen trille. Alt faller mot høyre. Langtslående kan nå greenen på to. Pass deg for out of bounds til venstre.',
'Hull 8, men en god del lengre. Du trenger et svært godt slag mot siktepinnen på veien. Litt for langt til høyre gir rough, og da er greenen nesten umulig å nå på to. Husk å ringe i bjella når du passerer.',
'Hull 9, kortere. På hard fairway kan langtslående nå greenen. Ellers er et jern eller en 5-wood tryggest. Fra kort til lang flaggplassering skiller det minst to køller.'];
window.GREENMAL=['18 × 28 m','13 × 30 m','13 × 28 m','7 × 24 m','8 × 23 m','300 m²','23 × 24 m','17 × 27 m','16 × 42 m'];

// Lokale regler som gjelder enkelthull (nummer 1-9, gjelder også 10-18)
window.HULLREGEL={2:'Droppesone bak straffeområdet. Ligger ballen i straffeområdet, kan du droppe der med ett straffeslag.',4:'Luftledning: Treffer ballen ledningen, teller ikke slaget. Spill om igjen uten straff.',5:'Luftledning: Treffer ballen ledningen, teller ikke slaget. Spill om igjen uten straff.'};
window.REGLER=[
['Out of bounds','Hvite staker viser banens grense. Stakene selv er også utenfor.'],
['Straffeområder','Røde staker, merker eller linjer.'],
['Droppesone på hull 2','Ligger bak straffeområdet. Er ballen i straffeområdet, eller er det så godt som sikkert at den er der, kan du droppe i droppesonen med ett straffeslag. Du kan også spille om igjen fra forrige sted, med ett straffeslag.'],
['Luftledning på hull 4 og 5','Er det kjent eller så godt som sikkert at ballen traff ledningen, teller ikke slaget. Du må spille en ny ball uten straff fra samme sted.'],
['Grunn under reparasjon','Områder med blå staker eller hvit linje, steiner i områder klippet til fairwayhøyde eller lavere, dype furer i bunker der vann har vasket bort sanden, og steinfylte dreneringsgrøfter.'],
['Nye dreneringsgrøfter','Det er forbudt å spille fra dem. Du må ta fritak på nærmeste punkt, ikke nærmere hullet.'],
['Veier og stier','Alle veier og stier på banen er uflyttbare hindringer, også uten fast dekke. Du kan ta fritak uten straff. Det samme gjelder 150-metersmerker og andre avstandsmerker.'],
['Farlig vær','Ett langt signal: stopp straks. Tre korte: spillet stanses. To korte: spillet starter igjen. Straffen for å bryte regelen er diskvalifikasjon.'],
['Avstandsmerker','Merkene i fairway er målt til midten av greenen.']];
window.REGELKILDE='https://hofgolfklubb.no/lokale-regler/';
