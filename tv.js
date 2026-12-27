'use strict';
/* Storskjermen (index.html#storskjerm): følger spillerne på banen av seg selv, og viser lister, klokke, sponsorer og QR-kode.
   Bare til å se på. Den melder ikke fra til andre, og påvirker ingen runder. */
window.HofTV=c=>{
const{THREE,cam,V,bakke,L_,H,dist}=c,el=(t,k,x)=>{const e=document.createElement(t);if(k)e.className=k;if(x!==undefined)e.textContent=x;return e},vent=ms=>new Promise(r=>setTimeout(r,ms));
const R=el('div');R.id='tv';const H1=el('div','tvtopp'),B=el('div','tvliste'),F=el('div','tvbunn'),kl=el('time'),L0=el('img');L0.src='ikoner/logo.png';L0.alt='Hof Golfklubb';H1.append(L0,kl);
const Q=el('div','tvqr'),q=c.qrcode(0,'M');q.addData(c.adresse);q.make();{const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;Q.innerHTML=`<svg viewBox="-1 -1 ${n+2} ${n+2}" role="img" aria-label="QR-kode til spillet"><path d="${d}"/></svg>`;const t=el('div');t.append(el('b','','Skann og spill'),el('span','','Gratis, rett på mobilen'));Q.append(t)}
const SP=el('div','tvspons'),sp=el('img');SP.append(el('span','','Takk til'),sp);F.append(SP,Q);R.append(H1,B,F);
const N=el('div','tvnavn'),N1=el('b'),N2=el('span');N.append(N1,N2);const S=el('div','tvstor');S.setAttribute('aria-live','polite');const K=el('div','tvknapper'),kn=(t,f)=>{const b=el('button','',t);b.onclick=f;K.append(b);return b};
if(document.documentElement.requestFullscreen)kn('Fullskjerm',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{}));kn('Lukk',()=>{location.hash='';location.reload()});
document.body.append(R,N,S,K);document.body.classList.add('tv');document.getElementById('v').style.cursor='none';
let kT;const visKn=()=>{K.classList.add('paa');document.body.style.cursor='';clearTimeout(kT);kT=setTimeout(()=>{K.classList.remove('paa');document.body.style.cursor='none'},5000)};addEventListener('pointermove',visKn);addEventListener('pointerdown',visKn);addEventListener('keydown',visKn);
let lås=null;const vaken=()=>{if(document.hidden||!navigator.wakeLock)return;navigator.wakeLock.request('screen').then(l=>lås=l).catch(()=>{})};document.addEventListener('visibilitychange',vaken);
/* ---------- listene ---------- */
const rad=(a,b,d,k)=>{const r=el('div','tvr'+(k?' '+k:''));r.append(el('i','',a),el('b','',b),el('span','',d));return r};
const sider=[
  ()=>{const L=c.liveListe().filter(p=>!p.T);return L.length?['På banen nå',L.sort((a,b)=>a.d-b.d||b.n-a.n).slice(0,8).map(p=>rad('',p.navn,p.K&&p.K[0]=='d'?'Dagens slag':(p.n?c.motTxt(p.d)+', ':'')+(p.n&&p.n==p.N?'i mål':'hull '+(p.h+1)),p.id==ser?'na':''))]:null},
  ()=>{const L=c.liveListe().filter(p=>p.T);return L.length?['På treningsfeltet',L.slice(0,8).map(p=>rad('',p.navn,c.TSTED[p.T.s],p.id==ser?'na':''))]:null},
  ...[0,1,2].map(n=>()=>{const t=c.vinter(n);return t?[t[0],t[1].map((r,i)=>rad(i+1,r[0],r[1]))]:null}),
  ()=>{const L=c.dagRader();return['Dagens slag',L.length?L.slice(0,8).map((x,i)=>rad(i+1,x.navn,c.cmTxt(x.v))):[el('p','','Ett forsøk hver. Hvem kommer nærmest flagget i dag?')]]},
  ()=>{const L=c.vinnere();return L.length?[L.length>1?'Siste vinnere':'Siste vinner',L.slice(0,6).map(d=>rad('',d.navn,d.hva.replace(', prøverunde','')))]:null},
  ()=>{const L=c.fame();return L&&['Flest banerekorder',L.slice(0,8).map((x,i)=>rad(i+1,x[0],x[1]))]},
  ()=>{const L=c.ukeRader();return['Ukens turnering',L.length?L.slice(0,8).map((x,i)=>rad(i+1,x.navn,c.motTxt(x.v[1]))):[el('p','','Nye flagg hver uke. Ingen har levert ennå.')]]},
  ...[0,1,2].map(n=>()=>{const t=c.turneringer()[n];return t?[t.navn,t.rader.length?t.rader.slice(0,8).map((r,i)=>rad(i+1,r[0],r[1])):[el('p','','Turneringen er i gang. Hvem tar ledelsen?')]]:null}),
  ()=>{const m=c.maaned(),L=c.kmRader(m,0,'v',0);return L.length?['Klubbmesterskapet, '+c.mndTxt(m).split(' ')[0],L.slice(0,8).map((x,i)=>rad(i+1,x.navn,c.motTxt(x.v[1])))]:null},
  ()=>c.info()?['Beskjed',[el('p','stort',c.info())]]:null];
let side=-1;function visSide(neste){if(neste||side<0)for(let n=0;n<sider.length;n++){side=(side+1)%sider.length;if(sider[side]())break}const s=sider[side]()||sider[5]();B.textContent='';B.append(el('h2','',s[0]),...s[1])}
const SPL=['wike','nordseth','dekkservice','alt','vestskogen','vestviken','sjekkpunkt'];let si=0;const spons=()=>{sp.src='sponsorer/'+SPL[si]+'.webp';sp.alt='Sponsor: '+SPL[si];si=(si+1)%SPL.length};
const klokke=()=>kl.textContent=new Date().toLocaleTimeString('nb-NO',{hour:'2-digit',minute:'2-digit'});
let sT;function stor(a,b,ms=3200){S.textContent=a;if(b)S.append(el('small','',b));S.classList.add('paa');clearTimeout(sT);sT=setTimeout(()=>S.classList.remove('paa'),ms)}
const navn=(a,b)=>{N1.textContent=a;N2.textContent=b||''};
/* ---------- kamera ---------- */
let kam=null,naa={p:new THREE.Vector3(-330,210,330),t:new THREE.Vector3(-150,66,-40)},myk=2.2;
cam.position.copy(naa.p);cam.lookAt(naa.t);
const over=(x,y,h)=>V(x,Math.max(bakke(x,y)+h,bakke(x,y)+1.2),y);
// Står et tre for nær kameraet, flyttes det til en ledig side
const fritt=(x,y)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of c.TRE.get(((x>>3)+i)+','+((y>>3)+j))||[])if(Math.hypot(t[0]-x,t[1]-y)<t[2]*.2+1)return false;return true};
function bak(p,mot,b,h){const a=Math.atan2(mot[1]-p[1],mot[0]-p[0]);for(const[w,k]of[[.28,1],[-.28,1],[0,1],[.6,.8],[-.6,.8],[0,.6],[0,.35]]){const x=p[0]-Math.cos(a+w)*b*k,y=p[1]-Math.sin(a+w)*b*k;if(fritt(x,y))return{p:V(x,Math.max(bakke(x,y),bakke(...p))+h,y),t:V(p[0]+Math.cos(a)*b*1.6,bakke(...p)+h*.35,p[1]+Math.sin(a)*b*1.6)}}return{p:V(p[0]-Math.cos(a)*2,bakke(...p)+h+1,p[1]-Math.sin(a)*2),t:V(p[0]+Math.cos(a)*20,bakke(...p)+1,p[1]+Math.sin(a)*20)}}
const klipp=()=>{const k=kam();naa={p:k.p.clone(),t:k.t.clone()};cam.position.copy(naa.p);cam.lookAt(naa.t)};
function trent(T){const h=c.trHull(T.s,T.m);c.settG({liste:[0],i:0,tr:T.s,maal:T.m,tee:0,fase:'tv',folk:[{navn:'',pos:[...h.tee[0]],s:{},slag:0}],tur:0,vind:[0,0],form:'tr',start:0,r:1,ts:{},tb:[]});return h}
function hull(i,K0){const h=c.hullMed(i,K0);c.settG({liste:[i],i:0,K:K0||undefined,tee:0,fase:'tv',folk:[{navn:'',pos:[...h.tee[0]],s:{},slag:0}],tur:0,vind:c.vindFor(K0||'tv',i),form:'tv',start:0,r:1});return h}
/* ---------- regi: slag går foran alt annet, så bytter den mellom spillerne, og ellers flyr den over banen ---------- */
const kø=[],hend=[];let ser=null,tur=0,ledig=true,ekstra=null;
function figurer(){if(!L_)return;try{const L=c.liveListe().map(p=>({id:p.id,navn:p.navn,tekst:p.n?c.motTxt(p.d):'',pos:p.p,pin:p.T?c.trHull(p.T.s,p.T.m).pin:c.hullMed(p.h,p.K).pin,ball:!p.f&&p.sl>0}));if(ekstra)L.unshift(ekstra);L_.sett(L,null)}catch(e){console.error(e)}}
function inn(id,p,g){const L=p.L,f=g&&g.L;if(L&&f&&!L.T&&!f.T&&L.si&&L.n>f.n){const d=L.si[1]-H[L.si[0]].par;hend.push([L.n==L.N&&L.N>1?p.navn+' er i mål':p.navn+': '+c.navnPaa(L.si[1],H[L.si[0]].par),L.n==L.N&&L.N>1?c.motTxt(L.d)+' på '+L.N+' hull':'på hull '+(L.si[0]+1),d])}
  if(L&&L.S&&(!f||!f.S||f.S.c!=L.S.c)&&Date.now()-p.t<25000){const i=kø.findIndex(x=>x.id==id);if(i>=0)kø.splice(i,1);if(L.T&&kø.some(x=>!x.T))return figurer();if(!L.T)for(let j=kø.length-1;j>=0;j--)if(kø[j].T)kø.splice(j,1);kø.push({id,navn:p.navn,h:L.h,K:L.K,T:L.T,S:L.S,t:Date.now(),d:L.n?c.motTxt(L.d):''});if(kø.length>6)kø.shift()}figurer();if(side<2)visSide()}
async function visSlag(x,fast){const h=x.T?trent(x.T):hull(x.h,x.K),rg=x.T&&x.T.s=='range',s={...x.S,pin:rg?[1e5,1e5]:h.pin},r=c.simuler(s),putt=s.k==c.puttK,P=r.pts,m=[s.f[0]+Math.cos(s.a)*50,s.f[1]+Math.sin(s.a)*50];ser=x.id;c.hell(dist(s.f,h.pin)<40);navn(x.navn+(x.d?'  '+x.d:''),x.under||(x.T?c.TSTED[x.T.s]:'Hull '+(x.h+1))+', '+(c.KO[s.k][0].length>2?c.KO[s.k][0].toLowerCase():c.KO[s.k][0])+', '+(rg?'sikter på '+c.TMAAL[x.T.m]+' m':(dist(s.f,h.pin)<20?dist(s.f,h.pin).toFixed(1).replace('.',','):Math.round(dist(s.f,h.pin)))+' m til flagget'));
  if(!fast)figurer();const st=bak(s.f,m,putt?5.4:5.6,putt?2:2.2);kam=()=>st;myk=3;klipp();await vent(900);if(L_)L_.slag(x.id,P,s.k);await vent(300);
  // Kameraet følger ballen, og stiller seg ved greenen når den lander
  const e=P[P.length-1],l=dist(s.f,e)||1,d=[(e[0]-s.f[0])/l,(e[1]-s.f[1])/l],iF=()=>L_?L_.fly(x.id):-1,nå=()=>{const i=iF();return i<0?e:P[Math.min(P.length-1,i)]};
  if(putt)kam=()=>{const b=nå();return{p:st.p,t:V(b[0]+d[0]*1.5,b[2],b[1]+d[1]*1.5)}};
  else kam=()=>{const i=iF();if(i>=0&&i<9)return st;const b=nå(),z=Math.max(b[2]+3+Math.min(6,(b[2]-bakke(b[0],b[1]))*.12),bakke(b[0]-d[0]*13,b[1]-d[1]*13)+2.4);return{p:V(b[0]-d[0]*13,z,b[1]-d[1]*13),t:V(b[0]+d[0]*4,b[2],b[1]+d[1]*4)}};
  for(let n=0;n<300&&L_&&L_.fly(x.id)>=0;n++)await vent(100);await vent(400);const til=dist(r.slutt,h.pin);if(rg)stor(Math.round(dist(s.f,r.slutt))+' m',x.navn);else if(r.ut=='hull')stor('I hull!',x.navn);else if(r.ut=='vann')stor('Vann',x.navn);else if(r.ut=='ob'&&!x.T)stor('Out of bounds',x.navn);else if(!putt||til>.6)stor((til<20?til.toFixed(1).replace('.',','):Math.round(til))+' m',putt?'igjen':'fra flagget');await vent(2600)}
async function visSpiller(p){const h=p.T?trent(p.T):hull(p.h,p.K);ser=p.id;c.hell(dist(p.p,h.pin)<40);navn(p.navn+(p.n?'  '+c.motTxt(p.d):''),p.T?'Trener: '+c.TSTED[p.T.s].toLowerCase():'Hull '+(p.h+1)+', '+(p.f?'i hull':(p.sl?p.sl+' slag, ':'')+Math.round(dist(p.p,h.pin))+' m til flagget'));figurer();const t0=performance.now(),a0=bak(p.p,h.pin,9,3.4);kam=()=>{const k=(performance.now()-t0)/1000*.05,x=a0.p.x-V(...[p.p[0],0,p.p[1]]).x,z=a0.p.z+p.p[1];return{p:new THREE.Vector3(p.p[0]+x*Math.cos(k)-z*Math.sin(k),a0.p.y,-p.p[1]+x*Math.sin(k)+z*Math.cos(k)),t:a0.t}};myk=2;klipp();for(let n=0;n<24&&!kø.length;n++){visHend();await vent(500)}}
async function flyover(i){const K0=null,h=hull(i,K0);ser=null;c.hell(false);figurer();navn('Hull '+(i+1),'Par '+h.par+', '+h.len[0]+' m'+(r=>r?'. Rekord: '+r.slag+' slag, '+r.navn:'')(c.rek(i,0)));const pk=[h.tee[0],...h.land,h.pin].map(p=>new THREE.Vector3(p[0],p[1],0)),k=new THREE.CatmullRomCurve3(pk,false,'centripetal'),L=k.getLength(),T=Math.max(9,Math.min(17,L/22)),t0=performance.now();
  kam=()=>{const u=Math.min(1,(performance.now()-t0)/1000/T),e=u*u*(3-2*u),a=k.getPointAt(Math.min(1,e*.93)),b=k.getPointAt(Math.min(1,e*.93+Math.min(.5,45/L))),d=dist([a.x,a.y],[b.x,b.y])||1,x=a.x-(b.x-a.x)/d*16,y=a.y-(b.y-a.y)/d*16;return{p:V(x,Math.max(bakke(x,y),bakke(a.x,a.y))+13-e*4,y),t:V(b.x,bakke(b.x,b.y)+1,b.y)}};myk=1.6;klipp();for(let n=0;n<T*2+5&&!kø.length&&!c.liveListe().length;n++){visHend();await vent(500)}}
async function dagRepriser(){const K0=c.dagN(),L=c.dagRader().slice(0,3).filter(x=>x.sl);for(let n=L.length-1;n>=0;n--){const x=L[n],v=c.dagSted(K0),id='dag-'+n,h=c.hullMed(v.i,K0);ekstra={id,navn:x.navn,tekst:'',pos:v.fra,pin:h.pin,ball:false};figurer();await visSlag({id,navn:x.navn,h:v.i,K:K0,S:{...x.sl,f:[...v.fra],w:c.vindFor(K0,v.i)},under:'Dagens slag, nummer '+(n+1)+': '+c.cmTxt(x.v)},1);ekstra=null;figurer();if(kø.length||c.liveListe().length)return}}
function visHend(){const h=hend.shift();if(h&&!S.classList.contains('paa'))stor(h[0],h[1]);else if(h&&hend.length<3)hend.unshift(h)}
let runde=0,start0=Date.now();async function regi(){for(;;){try{ledig=false;while(kø.length&&Date.now()-kø[0].t>20000)kø.shift();const L=c.liveListe();if(kø.length){await visSlag(kø.shift());visHend()}else if(L.length){const B=L.filter(p=>!p.T),U=B.length&&tur%3<2?B:L;await visSpiller(U[tur++%U.length])}else{ledig=true;if(Date.now()-start0>6*36e5&&navigator.onLine){location.reload();return}if(runde%4==2)await dagRepriser();if(!kø.length)await flyover((runde*5)%18);runde++}}catch(e){console.error(e);await vent(1500)}await vent(60)}}
return{inn,get ledig(){return ledig},get ser(){return ser},kø,utsnitt(w,h){const b=R.getBoundingClientRect(),hoy=b.height>h*.8;cam.fov=w<h?60:46;if(hoy)cam.setViewOffset(w,h,b.width/2,0,w,h);else cam.setViewOffset(w,h,0,b.height/2,w,h);cam.updateProjectionMatrix()},
  tikk(dt){if(!kam)return false;const m=kam(),k=1-Math.exp(-dt*myk*1.6);naa.p.lerp(m.p,k);naa.t.lerp(m.t,1-Math.exp(-dt*myk*2.4));cam.position.copy(naa.p);const g=bakke(naa.p.x,-naa.p.z)+1;if(cam.position.y<g)cam.position.y=g;cam.up.set(0,1,0);cam.lookAt(naa.t);return true},
  start(){document.title='Hof storskjerm';klokke();visSide(true);spons();vaken();visKn();setInterval(klokke,5000);setInterval(()=>visSide(true),11000);setInterval(spons,9000);setInterval(figurer,8000);regi()}}};
