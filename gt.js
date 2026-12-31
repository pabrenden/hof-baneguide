'use strict';
/* Golftwin: henter klubben og banene, og gjør dem klare for spillet, baneguiden, Shot Lab og greenkeeper.
   Klubben velges med ?klubb=<id>. Alt som skiller klubbene, ligger i klubber/<id>/. Motoren har ingen klubbnavn i seg. */
{
const O=window.GT_OPPSETT||{},Q=new URLSearchParams(location.search),V=41,ok=/^[a-z0-9][a-z0-9-]{1,30}$/;
// Noen steder får siden ikke bruke adressen (O.husk). Da huskes valget i nettleseren i stedet
const husket=()=>{try{const v=localStorage.getItem('gt-valgt')||'';return ok.test(v)?v:''}catch(e){return''}},husk=v=>{try{localStorage.setItem('gt-valgt',v)}catch(e){}};
// O.klubb: klubben som vises når adressen ikke sier noe. ?klubb= uten navn viser listen
const id=O.husk?husket():Q.has('klubb')?(ok.test(Q.get('klubb'))?Q.get('klubb'):''):O.klubb||'',sp=O.husk||!Q.has('klubb')?'':'?klubb='+id;
// Sperre: denne koden skal aldri snakke med en produksjonsserver den ikke hører til
const server=O.server=='her'?location.origin:O.server||'';
if((window.GT_FORBUDT||['hof-baneguide.patborje.workers.dev','pabrenden.github.io']).some(h=>server.includes(h)))throw Error('Denne serveren hører til en annen løsning');
const hent=async f=>{const r=await fetch(f,{cache:'no-cache'});if(!r.ok)throw Error(f+' '+r.status);return r.json()};
const sti=(b,f)=>`klubber/${id}/${b.mappe}/${f}`;
const GT=window.GT={V,id,miljo:O.miljo||'',server:server&&id?server+'/k/'+id:'',meglere:(O.meglere||[]).map(m=>m),lager:'gt-'+id+'-',
  url:(side='index.html',hash='')=>side+sp+hash,adresse:(hash='')=>location.origin+location.pathname+sp+hash,her:()=>location.pathname+sp,
  // Hele banen: terreng, flater og trær. Hullene legges på her, så de bare finnes ett sted
  async bane(v=0){const J=await hent(sti(GT.baner[v],'bane.json'));if(J.format&&J.format!='golftwin-bane/1')throw Error('ukjent format '+J.format);for(const k of['teebox','stream','power','field','road','build','tree','water','bunker','fair'])J[k]=J[k]||[];J.holes=GT.baner[v].holes;return J},
  async hoyder(v=0){if(GT.baner[v].hoyder===null)return null;try{return await hent(sti(GT.baner[v],GT.baner[v].hoyder||'hoyder.json'))}catch(e){return null}},
  /* Spilleren er den samme i alle klubber. Det som hører til spilleren, ligger under gt-felles-, resten under klubben */
  klubber:[],klubbKort:k=>{const x=GT.klubber.find(x=>x.id==k);return x?x.kort||x.navn:''},klubbNavn:k=>{const x=GT.klubber.find(x=>x.id==k);return x?x.navn:''},
  nk:(k,lager=GT.lager)=>(['profil','nokkel','nokkelvent','fulltnavn','blokk'].includes(k)?'gt-felles-spill-':lager+'spill-')+k,
  omland:()=>hent(`klubber/${id}/omland.json`),fil:f=>`klubber/${id}/${f}`};
const rekke=(a,n)=>Array.from({length:n},(_,i)=>a+i);
function klargjor(K,HL){
  GT.klubb=K;GT.navn=K.navn;GT.kort=K.kort||K.navn;GT.paa='på '+GT.kort;
  const B=GT.baner=K.baner.map((b,i)=>({...b,tee:HL[i].tee,holes:HL[i].holes}));
  /* Utslag: alle hull får like mange, så et valg av utslag virker på alle banene. Har et hull færre, brukes det siste */
  const nT=Math.max(...B.map(b=>b.tee.length));GT.nTee=nT;
  B.forEach(b=>{const u=b.tee.length;while(b.tee.length<nT)b.tee.push(b.tee[u-1]);const ni=b.holes.length<=9&&b.holes.every(h=>h.ix<=9);
    b.holes.forEach((h,i)=>{h.g=h.g||i+1;h.n=h.n||i+1;h.land=h.land||[];while(h.tee.length<nT){h.tee.push(h.tee[h.tee.length-1]);h.len.push(h.len[h.len.length-1])}if(ni){h.ixk=h.ix;h.ix=h.ix*2-1}})});
  GT.tee=B[0].tee.map((t,i)=>({...t,i,navn:t.navn,tekst:(/^\d/.test(t.navn)?t.navn:t.navn+' tee'),liten:(/^\d/.test(t.navn)?'tee '+t.navn:t.navn.toLowerCase()+' tee')}));
  GT.std=Math.max(0,K.standardtee?B[0].tee.findIndex(t=>t.id==K.standardtee):0);
  GT.teeValg=()=>GT.tee.map(t=>[t.i,GT.nTee>2?t.navn:t.tekst]);GT.teeOk=v=>Number.isInteger(v)&&v>=0&&v<nT;
  // Hullene ligger etter hverandre i én liste: først hovedbanen, så de andre
  const S=GT.start=[0];B.forEach(b=>S.push(S[S.length-1]+b.holes.length));GT.alle=S[B.length];
  const N=GT.N=B[0].holes.length;GT.par=B[0].holes.reduce((a,h)=>a+h.par,0);GT.mot=v=>S[v+1]-S[v];
  GT.verden=h=>{let v=0;while(v<B.length-1&&h>=S[v+1])v++;return v};
  B.forEach((b,i)=>b.b=b.b||String.fromCharCode(64+i));GT.nr=h=>{const v=GT.verden(h);return v?B[v].b+(h-S[v]+1):h+1};
  /* Rundene man kan spille. k er nøkkelen i lister og rekorder, med: hvilken bane de andre ni hullene er på */
  const L=GT.lister={},R=GT.runder=B.map(()=>[]),X=K.nokler||{},legg=(v,k,t,l,o={})=>{k=X[k]||k;L[k]=l;R[v].push({k,t,...o})};
  legg(0,'t3','3 hull',rekke(0,Math.min(3,N)),{kort:1});if(N>=18){legg(0,'9a','1–9',rekke(0,9));legg(0,'9b','10–18',rekke(9,9))}
  legg(0,N==18?'18':N==9?'9a':'hel','Alle '+N,rekke(0,N));GT.hel=R[0][R[0].length-1].k;
  for(let v=1;v<B.length;v++){const n=GT.mot(v);if(n>=18){legg(v,'b'+v+'x','1–9',rekke(S[v],9));legg(v,'b'+v+'y','10–18',rekke(S[v]+9,9))}legg(v,'b'+v,'Alle '+n,rekke(S[v],n));
    if(n==9){if(N>=18){legg(v,'b'+v+'a',GT.kort+' 1–9',[...L['9a'],...rekke(S[v],9)],{med:0});legg(v,'b'+v+'b',GT.kort+' 10–18',[...L['9b'],...rekke(S[v],9)],{med:0})}else if(N==9)legg(v,'b'+v+'a',GT.kort,[...rekke(0,9),...rekke(S[v],9)],{med:0});
      for(let w=v+1;w<B.length;w++)if(GT.mot(w)==9)legg(v,'c'+v+w,B[w].navn,[...rekke(S[v],9),...rekke(S[w],9)],{med:w})}}
  // Runden som to slike ni hull til sammen gir, skal også finnes under den andre banen
  for(let v=1;v<B.length;v++)for(const r of R[v].filter(r=>r.med>v))R[r.med].push({k:r.k,t:B[v].navn,med:v});
  GT.uke=n=>N>=18?rekke(n%2?0:9,9):rekke(0,Math.min(9,N));GT.sesong=K.sesong||null;
  /* Hvor de andre banene ligger, i meter fra hovedbanen */
  const g0=B[0].geo;B.forEach(b=>{if(!b.sted)b.sted=g0&&b.geo?[(b.geo.lon0-g0.lon0)*g0.kx,(b.geo.lat0-g0.lat0)*g0.ky,0]:[0,0,0]});
  window.GolfNye={baner:B.slice(1),holes:B.slice(1).flatMap((b,i)=>b.holes.map(h=>(h.ny=i+1,h))),nr:GT.nr};
  document.title=document.title.replace('{klubb}',GT.kort)}
/* Listen over klubbene vises når ingen er valgt */
async function velger(feil){const L=await hent('klubber/liste.json').catch(()=>[]),A_=document.getElementById('ark')||document.body,a=document.createElement('div'),el=(t,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e};A_.textContent='';A_.append(a);document.body.style.background='#174a2b';let P=null;try{P=JSON.parse(localStorage.getItem(GT.nk('profil')))}catch(e){}a.append(el('h1',P?'Hei, '+P.navn+'!':'Hvor vil du spille?'));if(P)a.append(el('p','Hvor vil du spille? Profilen din følger med på alle banene.'));if(feil)a.append(el('p',feil,'feil'));if(P&&P.hjem)L.sort((x,y)=>(y.id==P.hjem)-(x.id==P.hjem));
  L.forEach(k=>{const b=el('button',k.navn,'k to2'),s=el('small',(P&&P.hjem==k.id?'Hjemmeklubben din. ':'')+k.om);b.onclick=()=>location.href='?klubb='+k.id;if(O.husk)b.onclick=()=>{husk(k.id);location.reload()};b.append(s);a.append(b)});a.append(el('p',(O.miljo=='test'?'Testutgave. ':'')+'Kart: © OpenStreetMap-bidragsytere, © Kartverket og © NIBIO.','lite'))}
const last=f=>new Promise((r,n)=>{const s=document.createElement('script');s.src=f+'?v='+V;s.onload=r;s.onerror=()=>n(Error(f));document.body.append(s)});
// Lenker mellom sidene tar med klubben
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]'),h=a&&a.getAttribute('href'),m=h&&/^(index|guide|plan|flagg|kontroll)\.html(#.*)?$/.exec(h);if(m&&id)a.href=GT.url(m[1]+'.html',m[2]||'')},true);
/* Kalles nederst på hver side med skriptene siden trenger, i rekkefølge */
// Profiler fra før spilleren ble felles flyttes hit, med klubben de ble laget i som hjemmeklubb
const flyttProfil=()=>{try{const S=localStorage,f=GT.nk('profil'),P=JSON.parse(S.getItem(f)||'null'),g=JSON.parse(S.getItem(GT.lager+'spill-profil')||'null');if(!P&&g&&!S.getItem('gt-felles-tom')){for(const k of['nokkel','nokkelvent','fulltnavn','blokk']){const v=S.getItem(GT.lager+'spill-'+k);if(v)S.setItem(GT.nk(k),v)}S.setItem(f,JSON.stringify({...g,hjem:g.hjem??id}))}S.removeItem(GT.lager+'spill-profil')}catch(e){}};
// Rett til en side på en annen klubbs bane
GT.tilKlubb=(k,hash='')=>{if(O.husk){husk(k);location.hash=hash;location.reload()}else location.href='index.html?klubb='+k+hash};
GT.byttKlubb=()=>{if(O.husk)husk('');location.href='index.html'+(O.husk?'':'?klubb=')};
/* Når siden legges på adressen til en klubb som hadde sin egen løsning før (O.arv), ligger profilen og scorene allerede i nettleseren.
   De kopieres én gang. Det gamle blir stående urørt, så det går an å bytte tilbake */
const arv=()=>{const a=O.arv;if(!a)return;try{const S=localStorage;if(S.getItem('gt-arvet'))return;const lager='gt-'+a.klubb+'-',K=[];for(let i=0;i<S.length;i++)K.push(S.key(i));
  const P=JSON.parse(S.getItem(a.spill+'profil')||'null'),har=S.getItem(GT.nk('profil'));for(const k of K){const sp=k.startsWith(a.spill),n=k.slice((sp?a.spill:a.side).length);if(!sp&&!k.startsWith(a.side)||a.ikke.includes(n))continue;
    const til=sp?GT.nk(n,lager):lager+n;if(S.getItem(til)!==null||har&&til.startsWith('gt-felles-'))continue;S.setItem(til,sp&&n=='profil'?JSON.stringify({...P,hjem:a.klubb}):S.getItem(k))}
  S.setItem('gt-arvet',Date.now())}catch(e){console.error(e)}};
// Den som har en annen hjemmeklubb, kommer rett dit når adressen ikke sier noe
const hjemover=()=>{if(!O.klubb||O.husk||Q.has('klubb')||location.hash)return false;try{const h=JSON.parse(localStorage.getItem(GT.nk('profil'))||'{}').hjem;if(h&&h!=O.klubb&&ok.test(h)){location.replace('?klubb='+h);return true}}catch(e){}return false};
// Egen snarvei på hjemskjermen for hver klubb
const snarvei=()=>{const l=document.querySelector('link[rel=manifest]');if(l&&O.klubb&&id&&id!=O.klubb)l.href=GT.fil('manifest.webmanifest')};
/* Spillere som kommer fra den gamle siden til en klubb, har med seg profilen sin bak # i adressen (flytt/gammel-side).
   Kommer de rett fra den siden, tas alt imot uten spørsmål. Ellers må de si ja, så ingen kan sende noen en lenke med en annen profil */
const mottak=async()=>{const m=/^#flytt=([\w-]*)(?:&h=(.*))?$/.exec(location.hash);if(!m)return;try{history.replaceState(null,'',GT.her()+(m[2]?decodeURIComponent(m[2]):''))}catch(e){}if(!id||!m[1])return;
  try{const J=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))),S=localStorage,obj=o=>o&&typeof o=='object'?Object.entries(o).filter(([k,v])=>/^[\w-]{1,40}$/.test(k)&&typeof v=='string'):[],s=obj(J.s),g=obj(J.g),les=v=>{try{return JSON.parse(v)}catch(e){return null}},ny=les((s.find(x=>x[0]=='profil')||[])[1]),P=les(S.getItem(GT.nk('profil')));
    const skriv=over=>{for(const[k,v]of s)if(over||S.getItem(GT.nk(k))===null)S.setItem(GT.nk(k),k=='profil'?JSON.stringify({...ny,hjem:id}):v);for(const[k,v]of g)if(over||S.getItem(GT.lager+k)===null)S.setItem(GT.lager+k,v)};
    if(!ny||!/^[a-z0-9]{6,20}$/.test(ny.id||'')||typeof ny.navn!='string'){for(let i=s.length;i--;)if(['profil','nokkel','nokkelvent','admin'].includes(s[i][0]))s.splice(i,1);skriv(false);return}
    if(P&&P.id==ny.id){skriv(false);return}const fra=O.flyttFra&&document.referrer.startsWith(O.flyttFra+'/');if(!P&&fra){skriv(true);return}
    await new Promise(ok=>{const A_=document.getElementById('ark')||document.body,a=document.createElement('div'),el=(t,x,c)=>{const e=document.createElement(t);e.textContent=x;if(c)e.className=c;return e},b=(t,f,c)=>{const e=el('button',t,c);e.onclick=()=>{f&&f();a.remove();ok()};return e};A_.textContent='';a.append(el('h1',P?'Hvilken profil vil du bruke?':'Er dette deg?'),el('p',P?'Du har en profil her fra før, og en fra den gamle siden.':'Vi fant profilen «'+ny.navn.slice(0,14)+'» fra den gamle siden.'),b(P?ny.navn.slice(0,14)+', fra den gamle siden':'Ja, det er meg',()=>skriv(true),'k p'),b(P?String(P.navn).slice(0,14)+', som jeg har her':'Nei',null,'k'));A_.append(a)})}catch(e){console.error(e)}};
GT.kjor=async(skript,{velg}={})=>{arv();if(velg&&hjemover())return;snarvei();await mottak();if(!id){if(velg)return velger();location.replace('./');return}let K;flyttProfil();try{const[K_,KL]=await Promise.all([hent(`klubber/${id}/klubb.json`),hent('klubber/liste.json').catch(()=>[])]);K=K_;GT.klubber=KL;const HL=await Promise.all(K.baner.map(b=>hent(sti(b,'hull.json'))));klargjor(K,HL)}catch(e){console.error(e);return velger('Fant ikke klubben, eller banen er ikke klar.')}
  if(K.innhold)await last(GT.fil(K.innhold)).catch(()=>{});for(const f of skript)await last(f)};
}
