'use strict';
/* Vintersesongen: kalender, poeng og tabeller. Samme fil brukes av spillet (app/vinter.js) og serveren (server/src/vinter.js).
   Datoer er alltid norsk tid. Alt regnes ut på nytt fra rundene hver gang, så tabellene kan ikke komme i utakt. */
(rot=>{
rot.lagSesong=(Z,B)=>{
const O=[15,12,10,8,6,5,4,3,2,1],SERIER={
  d:{n:'Damegolf',dag:0,f:'stable',p:O,u:'For damene'},
  s:{n:'Seniorgolf',dag:1,f:'stable',p:[25,20,15,12,10,8,6,5,4,3,2,1],u:'For deg over 50'},
  o:{n:'Onsdagsgolf',dag:2,f:'stable',p:O,u:'For alle'},
  h:{n:'Herregolf',dag:3,f:'slag',p:[12,10,8,7,6,5,4,3,2,1],u:'For alle, også damer'}};
if(!Z)for(const k in SERIER)delete SERIER[k];
// Klubbens egen åpne turnering, én gang i uka, for spillere fra alle klubber. Klubben velger dag
if(Z&&Z.aapen)SERIER.a={n:Z.aapen.navn,dag:Z.aapen.dag,f:'stable',p:[25,20,15,12,10,8,6,5,4,3,2,1],u:'For alle klubber',aapen:true};
const PROVE=Z?Z.prove||Z.fra:'',FRA=Z?Z.fra:'',TIL=Z?Z.til:'',TELLER=Z&&Z.teller||10,DAGER=['mandag','tirsdag','onsdag','torsdag','fredag','lørdag','søndag'];
const PAR=B.map(h=>h.par),IX=B.map(h=>h.ix),NI=PAR.length>=18;
const DF=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo',year:'numeric',month:'2-digit',day:'2-digit'}),TF=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Oslo',hour:'2-digit',hour12:false});
const dato=(t=Date.now())=>DF.format(t),time=(t=Date.now())=>+TF.format(t)%24,pluss=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*864e5).toISOString().slice(0,10),mellom=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5),ukedag=d=>(new Date(d+'T12:00Z').getUTCDay()+6)%7;
// Alle rundene i en serie, med prøverunden først. Annenhver uke hull 1–9 og 10–18, som om sommeren
const kalender=k=>{const L=[];for(let d=pluss(PROVE,SERIER[k].dag);d<=TIL;d=pluss(d,7)){const u=Math.floor(mellom(FRA,d)/7)+1;L.push({d,u,prove:d<FRA,dobbel:mellom(d,TIL)<7,liste:Array.from({length:Math.min(9,PAR.length)},(_,i)=>i+(u%2||!NI?0:9))})}return L};
const rundeFor=(k,d)=>Object.hasOwn(SERIER,k)&&kalender(k).find(r=>r.d==d)||null,neste=(k,d=dato())=>kalender(k).find(r=>r.d>=d)||null,serieI=(d=dato())=>Object.keys(SERIER).find(k=>rundeFor(k,d))||null;
const tildelt=(p,ix)=>p<0?(ix>18+p?-1:0):Math.floor(p/18)+(ix<=p%18?1:0);
// s: {hull: slag}. Gir verdien som teller (poeng eller slag) og resultatet mot par
const regn=(k,s,liste,hc)=>{let a=0,d=0,v=0;for(const h of liste){a+=s[h];d+=s[h]-PAR[h];v+=Math.max(0,2+PAR[h]-(s[h]-tildelt(hc,IX[h])))}return{slag:a,d,v:SERIER[k].f=='stable'?v:a}};
// Spillhcp for ni hull, oppgitt som for 18: snittet mot par i de tre siste vinterrundene. Første gang brukes beste runde i spillet
const hcp=(siste,best)=>{const L=siste.slice(-3),n=L.length?L.reduce((a,b)=>a+b,0)/L.length:Number.isFinite(best)?best+2:4;return Math.max(-18,Math.min(36,Math.round(n*2)))};
// R: [{pid,v,d,t}] fra én dag. Like resultat: best mot par, så den som leverte først
const plasser=(k,R)=>{const st=SERIER[k].f=='stable';return[...R].sort((a,b)=>(st?b.v-a.v:a.v-b.v)||a.d-b.d||a.t-b.t)};
/* Runder: [{serie,dato,pid,v,d,t}] som er fullført. sommer: {pid: poeng fra sommeren i serien}.
   Vinter: de 10 beste rundene teller. Sammenlagt: sommerpoeng + vinterpoeng. */
const tabell=(k,runder,sommer={},idag=dato())=>{const P=new Map(),hent=i=>{let p=P.get(i);if(!p)P.set(i,p={pid:i,rp:[],n:0,sommer:sommer[i]||0});return p};Object.keys(sommer).forEach(hent);
  for(const r of kalender(k)){if(r.prove||r.d>=idag)continue;plasser(k,runder.filter(x=>x.serie==k&&x.dato==r.d)).forEach((x,i)=>{const p=hent(x.pid);p.n++;p.rp.push((SERIER[k].p[i]||0)*(r.dobbel?2:1))})}
  const L=[...P.values()].map(p=>({pid:p.pid,n:p.n,sommer:p.sommer,vinter:[...p.rp].sort((a,b)=>b-a).slice(0,TELLER).reduce((a,b)=>a+b,0),siste:p.rp[p.rp.length-1]||0}));L.forEach(p=>p.sum=p.sommer+p.vinter);
  return{vinter:L.filter(p=>p.n).sort((a,b)=>b.vinter-a.vinter||b.n-a.n),sammen:L.filter(p=>p.sum||p.n).sort((a,b)=>b.sum-a.sum||b.vinter-a.vinter)}};
// Klubbkampen i den åpne turneringen: de tre beste plasseringene til hver klubb teller i hver runde, så små klubber har en sjanse
const klubbkamp=(k,runder,hjem,idag=dato())=>{const K={};for(const r of kalender(k)){if(r.prove||r.d>=idag)continue;const n={};plasser(k,runder.filter(x=>x.serie==k&&x.dato==r.d)).forEach((x,i)=>{const h=hjem(x.pid);if(!h||(n[h]=(n[h]||0)+1)>3)return;K[h]=(K[h]||0)+(SERIER[k].p[i]||0)*(r.dobbel?2:1)})}return K};
const NF=n=>String(n||'').normalize('NFC').toLowerCase().replace(/[^\p{L}]+/gu,' ').trim();
return{SERIER,PROVE,FRA,TIL,TELLER,DAGER,PAR,IX,dato,time,pluss,mellom,ukedag,kalender,rundeFor,neste,serieI,tildelt,regn,hcp,plasser,tabell,klubbkamp,navn:NF}};
if(rot.GT&&GT.klubb)rot.GolfVinter=rot.lagSesong(GT.sesong,GT.baner[0].holes);
})(globalThis);
