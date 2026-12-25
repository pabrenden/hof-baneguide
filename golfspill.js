'use strict';
{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const FARGE=['#ffffff','#ff5a4d','#4db2ff','#ffb000','#c98bff','#4fe0a0','#ff8fc7','#8d9bb0'],MAKSF=8,vent=ms=>new Promise(r=>setTimeout(r,ms));
const les=(k,d)=>{try{return JSON.parse(localStorage.getItem('hofspill-'+k))||d}catch(e){return d}},lagre=(k,v)=>{try{localStorage.setItem('hofspill-'+k,JSON.stringify(v))}catch(e){}};
/* ---------- køller: navn, lengde i lufta (m), utslagsvinkel, spinn ---------- */
const KO=[['Driver',200,13,.05],['3-wood',185,15,.08],['5-wood',170,18,.12],['Hybrid',158,20,.16],['5-jern',147,22,.2],['6-jern',137,25,.25],['7-jern',127,28,.3],['8-jern',117,31,.35],['9-jern',106,35,.42],['PW',94,40,.5],['SW',72,48,.55],['LW',52,55,.6],['Putter',0,0,0]],PUTT=12;
const G9=9.81,DT=1/200,KD=.0047,KL=.0030;
let D,H,hts,W,ren,cam,scene;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pairs=(f,k=0)=>{const o=[];for(let i=k;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o};
// Samme trekanter som i 3D-modellen, så ballen ligger på bakken
const bakke=(x,y)=>{const u=Math.max(0,Math.min(D.nx-1.001,(x-D.X0)/2)),v=Math.max(0,Math.min(D.ny-1.001,(D.Y1-y)/2)),i=u|0,j=v|0,a=u-i,b=v-j,o=j*D.nx+i,p=hts[o],q=hts[o+1],r=hts[o+D.nx],s=hts[o+D.nx+1];return a+b<1?p+a*(q-p)+b*(r-p):s+(1-a)*(r-s)+(1-b)*(q-s)};
const helling=(x,y,e=1.6)=>[(bakke(x+e,y)-bakke(x-e,y))/2/e,(bakke(x,y+e)-bakke(x,y-e))/2/e];
/* ---------- underlag ---------- */
let FL={},TRE=new Map();
const boks=(f,k=0)=>{const p=pairs(f,k),x=p.map(q=>q[0]),y=p.map(q=>q[1]);return{p,b:[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]}},inni=(o,x,y)=>{const b=o.b;if(x<b[0]||y<b[1]||x>b[2]||y>b[3])return false;let c=false;const p=o.p;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c},linje=(p,x,y)=>{let m=1e9;for(let i=0;i<p.length-1;i++){const dx=p[i+1][0]-p[i][0],dy=p[i+1][1]-p[i][1],l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-p[i][0])*dx+(y-p[i][1])*dy)/l));m=Math.min(m,Math.hypot(x-p[i][0]-dx*t,y-p[i][1]-dy*t))}return m};
function flater(){FL={w:D.water.map(f=>Object.assign(boks(f,1),{z:f[0]})),b:D.bunker.map(f=>boks(f)),g:D.green.map(f=>boks(f)),f:D.fair.map(f=>boks(f,1)),h:D.build.map(f=>Object.assign(boks(f,3),{z:f[0]+f[1]})),r:D.road.map(r=>{const o=boks(r,2),w=r[0]/2+.2;o.w=w;o.b=[o.b[0]-w,o.b[1]-w,o.b[2]+w,o.b[3]+w];return o}),spill:H.map(h=>[h.tee[0],...h.land,h.pin])};
  for(let i=0;i<D.tree.length;i+=3){const t=[D.tree[i],D.tree[i+1],D.tree[i+2]],k=(t[0]>>3)+','+(t[1]>>3);TRE.has(k)?TRE.get(k).push(t):TRE.set(k,[t])}}
const vann=(x,y)=>FL.w.find(o=>inni(o,x,y));
// Out of bounds er omtrentlig: mer enn 45 m fra nærmeste spillelinje
const ute=(x,y)=>x<D.X0+2||x>D.X1-2||y<D.Y0+2||y>D.Y1-2||Math.min(...FL.spill.map(p=>linje(p,x,y)))>45;
const GULV={green:{e:.3,t:.62,mu:.072},fairway:{e:.36,t:.72,mu:.125},tee:{e:.33,t:.7,mu:.12},rough:{e:.2,t:.5,mu:.36},bunker:{e:.04,t:.25,mu:.95},vei:{e:.55,t:.85,mu:.09}},NAVN={green:'Green',fairway:'Fairway',tee:'Utslag',rough:'Rough',bunker:'Bunker',vei:'Vei'};
function under(x,y){if(FL.b.some(o=>inni(o,x,y)))return'bunker';if(FL.g.some(o=>inni(o,x,y)))return'green';if(H.some(h=>h.tee.some(t=>Math.abs(t[0]-x)<4.5&&Math.abs(t[1]-y)<4.5)))return'tee';if(FL.r.some(o=>x>o.b[0]&&x<o.b[2]&&y>o.b[1]&&y<o.b[3]&&linje(o.p,x,y)<o.w))return'vei';if(FL.f.some(o=>inni(o,x,y)))return'fairway';return'rough'}
// Hvor mye av full lengde en kølle gir fra dette underlaget
const lie=(k,u)=>k==PUTT?1:u=='bunker'?(k>=9?.82:k>=6?.62:.42):u=='rough'?(k<3?.66:k<7?.8:.88):k==0&&u!='tee'?.88:1;
/* ---------- ballfysikk: hele slaget regnes ut først og spilles av etterpå ---------- */
let FART=[];
function flyFlat(v,vk){let x=0,z=0,vx=v*Math.cos(vk),vz=v*Math.sin(vk),n=0;while(n++<4000){const s=Math.hypot(vx,vz),lf=KL*s;const ax=-KD*s*vx-lf*vz,az=-G9-KD*s*vz+lf*vx;vx+=ax*DT;vz+=az*DT;x+=vx*DT;z+=vz*DT;if(z<0&&n>3)break}return x}
function lagFart(){FART=KO.map(k=>{if(!k[1])return null;const o=[];for(let i=1;i<=12;i++){const m=k[1]*i/10;let a=2,b=120;for(let n=0;n<26;n++){const c=(a+b)/2;flyFlat(c,k[2]*Math.PI/180)<m?a=c:b=c}o.push(b)}return[0,...o]})}
const fart=(k,p)=>{const t=Math.max(.02,Math.min(1.19,p))*10,i=t|0,f=t-i;const F=FART[k];if(i==0)return F[1]*Math.sqrt(f);return F[i]+(F[i+1]-F[i])*f};
const terning=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// s = {k kølle, p kraft 0-1.1, e treff -1..1, a retning, w [vx,vy], f startpunkt, m puttemåler i meter, r frø, pin}
function simuler(s,rask){const R=terning((s.r|0)%2147483646+1),pin=s.pin,u0=under(...s.f),pts=[];let x=s.f[0],y=s.f[1],z=bakke(x,y),vx,vy,vz=0,flyr=false,spinn=KO[s.k][3],n=0,ute1=[x,y],ro=0;const ds=new Set();
  const legg=()=>{if(!rask&&n%3==0)pts.push([x,y,z])};
  if(s.k==PUTT){const v=Math.sqrt(2*GULV[u0=='green'?'green':u0].mu*G9*Math.max(.05,s.p*s.m)),a=s.a-s.e*.045;vx=v*Math.cos(a);vy=v*Math.sin(a)}
  else{const v=fart(s.k,s.p*lie(s.k,u0)),l=KO[s.k][2]*Math.PI/180,a=s.a-s.e*.055+(u0=='rough'||u0=='bunker'?(R()-.5)*.05:0);vx=v*Math.cos(l)*Math.cos(a);vy=v*Math.cos(l)*Math.sin(a);vz=v*Math.sin(l);flyr=true;z+=.03}
  while(n++<12000){
    if(flyr){const ax0=vx-s.w[0],ay0=vy-s.w[1],sp=Math.hypot(ax0,ay0,vz),hs=Math.hypot(vx,vy)||1e-6,lf=KL*sp,kr=s.e*.0011*sp*sp*Math.min(1,s.p);
      const ax=-KD*sp*ax0-lf*vz*vx/hs+kr*vy/hs,ay=-KD*sp*ay0-lf*vz*vy/hs-kr*vx/hs,az=-G9-KD*sp*vz+lf*hs;vx+=ax*DT;vy+=ay*DT;vz+=az*DT;const ox=x,oy=y;x+=vx*DT;y+=vy*DT;z+=vz*DT;const b=bakke(x,y);
      // trær
      if(z-b<34&&n%2==0){const cx=x>>3,cy=y>>3;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of TRE.get((cx+i)+','+(cy+j))||[]){if(ds.has(t))continue;const d=Math.hypot(t[0]-x,t[1]-y),hh=z-b;if(d<t[2]*.17&&hh>t[2]*.22&&hh<t[2]*(1.02-d/t[2]*2)||d<.25&&hh<t[2]*.3){ds.add(t);const m=.22+R()*.33,v=(R()-.5)*2.2,c=Math.cos(v),q=Math.sin(v),nx=(vx*c-vy*q)*m;vy=(vx*q+vy*c)*m;vx=nx;vz=vz*m*.6}}}
      // hus
      if(z-b<13)for(const o of FL.h)if(z<o.z&&inni(o,x,y)){x=ox;y=oy;vx*=-.35;vy*=-.35}
      const w=z-b<2?vann(x,y):null;if(w&&z<w.z+.25){pts.push([x,y,w.z]);return{ut:'vann',pts,slutt:ute1,ned:[x,y]}}
      if(z<=b){z=b;const g=helling(x,y,1),l=Math.hypot(g[0],g[1],1),nx=-g[0]/l,ny=-g[1]/l,nz=1/l,vn=vx*nx+vy*ny+vz*nz,un=under(x,y),q=GULV[un];if(un=='bunker')spinn=0;const tx=vx-vn*nx,ty=vy-vn*ny,tz=vz-vn*nz,f=q.t*(1-spinn*(un=='green'?1:.6)),e=-vn*q.e;spinn*=.4;vx=tx*f+nx*e;vy=ty*f+ny*e;vz=tz*f+nz*e;if(!ute(x,y)&&!vann(x,y))ute1=[x,y];if(e<.75){flyr=false;vz=0}}}
    else{const un=under(x,y),q=GULV[un],g=helling(x,y),v=Math.hypot(vx,vy),d=dist([x,y],pin);
      if(d<.13&&v<2.1||d<.06&&v<3){pts.push([pin[0],pin[1],z],[pin[0],pin[1],z-.12]);return{ut:'hull',pts,slutt:[...pin]}}
      const sk=un=='green'?.5:.71,fx=-G9*g[0]*sk,fy=-G9*g[1]*sk;if(v<.12){if(Math.hypot(fx,fy)<=q.mu*G9*1.15||++ro>260)break}const br=q.mu*G9/(v||1);vx+=(fx-br*vx)*DT;vy+=(fy-br*vy)*DT;if(v<.05&&Math.hypot(vx,vy)<.05)break;
      x+=vx*DT;y+=vy*DT;const w=vann(x,y);if(w){pts.push([x,y,w.z]);return{ut:'vann',pts,slutt:ute1,ned:[x,y]}}if(n%8==0&&!ute(x,y)&&v<9)ute1=[x,y];z=bakke(x,y)}
    legg()}
  pts.push([x,y,bakke(x,y)]);return{ut:ute(x,y)?'ob':'ro',pts,slutt:[x,y],lie:under(x,y)}}
/* ---------- tilstand ---------- */
// G er runden på denne telefonen. På nett har hver telefon sin egen G med én spiller, og de andre ligger i andre.
let G=null,nett=null,andre=new Map(),opptatt=false,sikt=0,kolle=0,topp=false,sving=null,forslag=null,baller=[],spok=[],enkel=les('enkel',true),lyd=les('lyd',true);
const hu=()=>H[G.liste[G.i]],sp=()=>G.folk[G.tur],minTur=()=>G&&G.fase=='spill'&&!opptatt,MAKS=h=>h.par+5;
const renNavn=(n,d)=>String(n||'').replace(/[\u0000-\u001f]/g,'').trim().slice(0,14)||d,nySpiller=(id,navn,n)=>({id,navn:renNavn(navn,'Spiller '+(n+1)),n,s:{},pos:null,slag:0,ferdig:false,ute:false});
// Samme vind for alle på samme hull
const vindFor=(fro,hull)=>{let x=2166136261;for(const c of fro+':'+hull)x=Math.imul(x^c.charCodeAt(0),16777619)>>>0;const R=terning(x%2147483645+1);R();R();const f=R()*6.283,m=R()*5.5;return[Math.cos(f)*m,Math.sin(f)*m]};
function startHull(){const h=hu();G.vind=vindFor(G.start+'-'+(G.r||1),G.liste[G.i]);G.fase='spill';G.folk.forEach(p=>{p.pos=[...h.tee[G.tee]];p.slag=0;p.ferdig=false});G.slo=[];G.tur=neste();G.nr++}
function neste(){const h=hu(),a=G.folk.map((p,i)=>i).filter(i=>!G.folk[i].ferdig&&!G.folk[i].ute);if(!a.length)return-1;const ny=a.filter(i=>!G.folk[i].slag);if(ny.length){const f=G.i?G.liste[G.i-1]:null,v=i=>f===null?i:(G.folk[i].s[f]||99)+i*.01;return ny.sort((x,y)=>v(x)-v(y))[0]}return a.sort((x,y)=>dist(G.folk[y].pos,h.pin)-dist(G.folk[x].pos,h.pin))[0]}
function bokfor(i,r){const p=G.folk[i],h=hu();p.slag++;if(r.ut=='vann'||r.ut=='ob')p.slag++;if(r.ut!='ob')p.pos=[r.slutt[0],r.slutt[1]];if(r.ut=='hull'||p.slag>=MAKS(h)){p.ferdig=true;p.slag=Math.min(p.slag,MAKS(h));p.s[G.liste[G.i]]=p.slag;p.plukk=r.ut!='hull'}G.nr++;videre()}
function videre(){G.tur=neste();if(G.tur<0){G.fase=G.i+1<G.liste.length?'kort':'slutt';G.tur=0}}
const RES={'-4':'Condor','-3':'Albatross','-2':'Eagle','-1':'Birdie','0':'Par','1':'Bogey','2':'Dobbeltbogey','3':'Trippelbogey'};
/* ---------- scene ---------- */
let flagg,kopp,ring,pil,siktl,vet,last=0,skitten=true,kpos=null;
const V=(x,h,y)=>new THREE.Vector3(x,h,-y);
// Telefonen kan tømme grafikkminnet når du bytter app. Da blir bildet svart. Siden lastes på nytt med lavere kvalitet, og runden fortsetter der den var.
const mobil=matchMedia('(pointer:coarse)').matches,okt=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem('hofspill-'+k);sessionStorage.setItem('hofspill-'+k,v)}catch(e){return null}};
const lav=Math.min(2,+okt('lav')||0);let tapt=false;
function gjenopprett(){if(document.hidden||opptatt)return;const n=(okt('tapt')||'').split(',').map(Number).filter(t=>Date.now()-t<120000);if(n.length>3){ark(el('h1','','Telefonen har for lite grafikkminne'),el('p','','Lukk andre apper og prøv igjen. Runden er lagret.'),knapp('Prøv igjen',()=>{okt('tapt','');okt('auto','1');location.reload()},1));return}n.push(Date.now());okt('tapt',n.join(','));okt('lav',Math.min(2,lav+1));if(G)okt('auto','1');location.reload()}
// Er mesteparten av bildet helt svart, er noe galt. Ingenting på banen er helt svart.
let sjekk=false;function erSvart(){const g=ren.getContext();if(g.isContextLost())return true;const w=g.drawingBufferWidth,h=g.drawingBufferHeight,b=new Uint8Array(4);let n=0;for(const[x,y]of[[.2,.35],[.5,.35],[.8,.35],[.3,.5],[.7,.5],[.15,.62],[.85,.62],[.5,.75]]){g.readPixels(w*x|0,h*y|0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);if(b[0]+b[1]+b[2]<8)n++}return n>3}
const vaknet=()=>{if(document.hidden||!ren)return;if(tapt||ren.getContext().isContextLost()){gjenopprett();return}ren.shadowMap.needsUpdate=true;skitten=sjekk=true};
document.addEventListener('visibilitychange',vaknet);addEventListener('pageshow',vaknet);addEventListener('focus',vaknet);
function lagScene(){ren=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});ren.setPixelRatio(lav?1:Math.min(devicePixelRatio||1,mobil?1.6:2));ren.outputEncoding=THREE.sRGBEncoding;ren.shadowMap.enabled=lav<2;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;$('v').append(ren.domElement);
  {const c=ren.domElement;c.addEventListener('webglcontextlost',e=>{e.preventDefault();tapt=true;gjenopprett()})}
  W=lagBane(D,hts,ren,{S:lav?2.5:mobil?3:4,skygge:lav?1024:mobil?2048:4096});scene=W.scene;ren.shadowMap.needsUpdate=true;cam=new THREE.PerspectiveCamera(52,1,.15,4000);
  const bm=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).convertSRGBToLinear()});
  baller=FARGE.map(f=>{const g=new THREE.Group(),b=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshLambertMaterial({color:new THREE.Color(f).convertSRGBToLinear(),emissive:new THREE.Color(f).convertSRGBToLinear().multiplyScalar(.35)}));const s=new THREE.Mesh(new THREE.CircleGeometry(1,18),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));s.rotation.x=-Math.PI/2;g.add(b);scene.add(g,s);g.visible=s.visible=false;return{b:g,s}});
  flagg=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,2.3,8),bm('#ffffff'));st.position.y=1.15;const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute([0,2.28,0,0,1.72,0,.8,2,0],3));const fd=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({color:0xc01020,side:2}));flagg.add(st,fd);scene.add(flagg);
  kopp=new THREE.Mesh(new THREE.CircleGeometry(.13,28),new THREE.MeshBasicMaterial({color:0x0a0f0b,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));kopp.rotation.x=-Math.PI/2;scene.add(kopp);const kant=new THREE.Mesh(new THREE.RingGeometry(.13,.16,28),new THREE.MeshBasicMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));kopp.add(kant);
  ring=new THREE.Mesh(new THREE.RingGeometry(.8,1,40),new THREE.MeshBasicMaterial({color:0xffd21f,side:2,transparent:true,opacity:.95,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=5;scene.add(ring);
  pil=new THREE.Mesh(new THREE.ConeGeometry(.5,1.2,4),new THREE.MeshBasicMaterial({color:0xffd21f,depthTest:false}));pil.rotation.x=Math.PI;pil.renderOrder=6;scene.add(pil);
  siktl=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.85,depthTest:false}));siktl.renderOrder=4;siktl.frustumCulled=false;scene.add(siktl);
  vet=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.7}));vet.frustumCulled=false;scene.add(vet);
  const maal=()=>{const w=innerWidth,h=innerHeight;ren.setSize(w,h);cam.aspect=w/h;cam.fov=w<h?62:50;const o=w<h?Math.round(h*.135):Math.round(h*.12);cam.setViewOffset(w,h,0,o,w,h);if(G&&!opptatt)kamera(true);skitten=true};maal();addEventListener('resize',maal);requestAnimationFrame(tikk)}
const vindkast=()=>kolle==PUTT?0:KO[kolle][1]*lie(kolle,under(...sp().pos));
const puttM=()=>Math.max(3,Math.ceil(dist(sp().pos,hu().pin)*1.6));
function settHull(){const h=hu(),z=bakke(...h.pin);flagg.position.copy(V(h.pin[0],z,h.pin[1]));kopp.position.copy(V(h.pin[0],z+.012,h.pin[1]));const g=helling(...h.pin,.8);kopp.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(-g[0],1,g[1]).normalize())}
function legBall(i,p,vis=true){const o=baller[i];if(!o)return;o.b.visible=vis;if(!vis){o.s.visible=false;return}const z=p.length>2?p[2]:bakke(...p),b=bakke(p[0],p[1]),q=V(p[0],z,p[1]),d=q.distanceTo(cam.position),r=Math.max(.035,Math.min(.9,d*.0042));o.b.scale.setScalar(r);o.b.position.copy(q);o.b.position.y+=r;o.s.visible=!vann(p[0],p[1]);o.s.scale.setScalar(r*1.25);o.s.position.copy(V(p[0],b+.02,p[1]));o.p=p;o.i=i}
function sikte(){const p=sp().pos,z=bakke(...p),l=kolle==PUTT?Math.min(puttM(),dist(p,hu().pin)*1.15):vindkast(),q=[],n=48;for(let i=0;i<=n;i++){const x=p[0]+Math.cos(sikt)*l*i/n,y=p[1]+Math.sin(sikt)*l*i/n;q.push(V(x,bakke(x,y)+.06,y))}siktl.geometry.dispose();siktl.geometry=new THREE.BufferGeometry().setFromPoints(q);const e=q[n];ring.position.copy(e);ring.position.y+=.15;ring.visible=kolle!=PUTT;siktl.visible=true;ring.userData.d=1;skitten=true}
/* ---------- kamera ---------- */
let kf=null;
function kameraMaal(){const p=sp().pos,h=hu(),c=Math.cos(sikt),s=Math.sin(sikt),z=bakke(...p),d=dist(p,h.pin);
  if(topp){const l=Math.max(kolle==PUTT?d*1.2:Math.max(vindkast(),Math.min(d,260)),12),m=[p[0]+c*l*.42,p[1]+s*l*.42],r=l*.78/Math.tan(cam.fov*Math.PI/360)*Math.max(1,.75/cam.aspect*.9)+6;return{p:V(m[0]-c*.5,bakke(...m)+r,m[1]-s*.5),t:V(m[0],bakke(...m),m[1]),u:new THREE.Vector3(c,0,-s)}}
  if(kolle==PUTT){const b=Math.min(4.2,2.1+d*.12),q=[p[0]-c*b,p[1]-s*b],l=Math.min(d,14)*.6;return{p:V(q[0],Math.max(bakke(...q),z)+.95+b*.36,q[1]),t:V(p[0]+c*l,bakke(p[0]+c*l,p[1]+s*l),p[1]+s*l)}}
  let b=6.4;for(;b>2.4;b-=.8){const x=p[0]-c*b,y=p[1]-s*b;let ok=true;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of TRE.get(((x>>3)+i)+','+((y>>3)+j))||[])if(Math.hypot(t[0]-x,t[1]-y)<t[2]*.19+.8)ok=false;if(ok)break}
  const q=[p[0]-c*b,p[1]-s*b],l=38,e=[p[0]+c*l,p[1]+s*l],k=Math.max(bakke(...q),z)+2.5;return{p:V(q[0],k,q[1]),t:V(e[0],Math.min(k-1.2,Math.max(z-9,bakke(...e)*.45+(z+.2)*.55)),e[1])}}
function settKam(o){cam.position.copy(o.p);cam.up.copy(o.u||new THREE.Vector3(0,1,0));cam.lookAt(o.t);kpos=o;skitten=true}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function kamera(naa){const m=kameraMaal();if(naa||calm||!kpos||topp||kpos.u){kf=null;settKam(m)}else kf={a:{p:cam.position.clone(),t:kpos.t.clone()},b:m,t:performance.now()}}
let avs=null;
let treg=0;
function tikk(t){const dt=Math.max(0,Math.min(1.5,(t-last)/1000));last=t;
  // Hakker det under slaget, tegnes bildet med lavere oppløsning
  if(avs&&ren.getPixelRatio()>1){treg=treg*.9+dt*.1;if(treg>.045){ren.setPixelRatio(1);skitten=true}}if(kf){const k=Math.min(1,(t-kf.t)/700),e=k*k*(3-2*k);settKam({p:kf.a.p.clone().lerp(kf.b.p,e),t:kf.a.t.clone().lerp(kf.b.t,e)});if(k==1)kf=null}
  if(avs)avspill(dt);if(spok.length)spokTikk(dt);if(sving)svingTikk(t);if(skitten||avs){skitten=false;tegn()}requestAnimationFrame(tikk)}
function tegn(){if(G){const f=V(hu().pin[0],0,hu().pin[1]);const d=Math.hypot(f.x-cam.position.x,f.z-cam.position.z,cam.position.y-flagg.position.y);const s=Math.max(1,Math.min(6,d/42));flagg.scale.set(s,Math.max(1,s*.8),s);kopp.scale.setScalar(Math.max(1,Math.min(2.6,d/5)));flagg.rotation.y=Math.atan2(cam.position.x-f.x,cam.position.z-f.z);baller.forEach(o=>o.b.visible&&legBall(o.i,o.p));if(ring.visible){const q=ring.position.distanceTo(cam.position);ring.scale.setScalar(topp?Math.max(3,q*.022):Math.max(2.2,q*.016))}const vp=ring.visible&&!topp;pil.visible=vp;if(vp){const q=ring.position.distanceTo(cam.position)*.022;pil.scale.setScalar(q);pil.position.copy(ring.position);pil.position.y+=q*1.1}}else pil.visible=false;ren.render(scene,cam);if(sjekk){sjekk=false;if(erSvart()){tapt=true;gjenopprett()}}}
/* ---------- avspilling av slag ---------- */
function avspill(dt){const a=avs,P=a.r.pts;a.i=Math.min(P.length-1,a.i+dt*66.7*a.x);const j=a.i|0,f=a.i-j,p=P[j],q=P[Math.min(P.length-1,j+1)],n=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,p[2]+(q[2]-p[2])*f];legBall(a.n,n);
  if(!a.putt){vet.geometry.dispose();vet.geometry=new THREE.BufferGeometry().setFromPoints(P.slice(0,j+1).filter((_,i)=>i%2==0||i==j).map(o=>V(o[0],o[2]+.05,o[1])));vet.visible=true;
    if(!topp){const e=P[P.length-1],o=[e[0]-a.f[0],e[1]-a.f[1]],l=Math.hypot(...o)||1,c=[o[0]/l,o[1]/l],h=n[2]-bakke(n[0],n[1]),rest=dist(n,e),bk=8+Math.min(14,h*.55)+Math.min(6,rest*.06),m=V(n[0]-c[0]*bk,Math.max(n[2]+2.4+h*.12,bakke(n[0]-c[0]*bk,n[1]-c[1]*bk)+1.8),n[1]-c[1]*bk),k=1-Math.exp(-dt*(j<12?1.2:3.4));cam.position.lerp(m,k);a.t.lerp(V(n[0]+c[0]*3,n[2],n[1]+c[1]*3),1-Math.exp(-dt*7));cam.up.set(0,1,0);cam.lookAt(a.t);kpos={p:cam.position.clone(),t:a.t.clone()}}}
  if(a.i>=P.length-1){const d=a.ferdig;avs=null;d()}}
// Skjult fane eller annen app: animasjonen står stille, så slaget fullføres uten den
setInterval(()=>{if(avs&&performance.now()-last>1200){avs.i=avs.r.pts.length-1;avspill(0);skitten=true}},500);
const spillAv=(n,s,r)=>new Promise(ok=>{siktl.visible=ring.visible=false;vet.visible=false;avs={n,r,i:0,x:1,f:s.f,putt:s.k==PUTT,t:(kpos?kpos.t:V(...s.f,0)).clone(),ferdig:ok};pling(s.k==PUTT?'putt':'slag',s.p)});
/* ---------- lyd ---------- */
let ac=null;function pling(t,p=1){if(!lyd)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state=='suspended')ac.resume();const n=ac.currentTime,g=ac.createGain();g.connect(ac.destination);const tone=(f,a,l,ty='sine',d=0,f2)=>{const o=ac.createOscillator(),q=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,n+d);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+d+l);q.gain.setValueAtTime(a,n+d);q.gain.exponentialRampToValueAtTime(.0008,n+d+l);o.connect(q).connect(g);o.start(n+d);o.stop(n+d+l)};
  if(t=='slag'){tone(1500,.22*p+.05,.05,'square',0,300);tone(180,.3,.09,'sine',0,70)}if(t=='putt')tone(900,.12,.05,'triangle',0,500);if(t=='hull'){tone(620,.2,.12,'triangle');tone(410,.2,.12,'triangle',.09);tone(523,.12,.25,'sine',.3);tone(784,.12,.4,'sine',.45)}if(t=='vann'){tone(500,.2,.35,'sine',0,90);tone(900,.06,.2,'triangle',.05,200)}}catch(e){}}
/* ---------- slag ---------- */
async function utfor(s){if(opptatt)return;opptatt=true;const i=G.tur,p=G.folk[i],full={...s,f:[...p.pos],w:G.vind,pin:hu().pin},r=simuler(full);hud();$('info').textContent=p.navn+': '+KO[s.k][0];
    if(nett)meld({...s,f:full.f});await spillAv(fnr(p,i),full,r);bokfor(i,r);lagreRunde();if(nett)meld();const pp=G.folk[i];
    if(r.ut=='hull'){pling('hull');stor(navnPaa(pp.slag,hu().par),pp.navn+', '+pp.slag+' slag');await vent(1900)}
    else if(r.ut=='vann'){pling('vann');stor('Vann','Ett straffeslag');await vent(1500)}else if(r.ut=='ob'){stor('Out of bounds','Slå om igjen med ett straffeslag');await vent(1700)}
    else{const d=dist(r.slutt,hu().pin);stor(s.k==PUTT?(d<10?d.toFixed(1).replace('.',','):Math.round(d))+' m igjen':Math.round(dist(full.f,r.slutt))+' m',s.k==PUTT?'':NAVN[r.lie]);await vent(s.k==PUTT?800:1200)}
    if(pp.ferdig&&pp.plukk){stor('Plukket opp','Maks '+MAKS(hu())+' slag');await vent(1500)}
    opptatt=false;vet.visible=false;if(tapt){gjenopprett();return}visAlt()}
const navnPaa=(slag,par)=>slag==1?'Hole in one!':RES[slag-par]||(slag>par?'+'+(slag-par):''+(slag-par));
function stor(a,b){const e=$('stor');e.textContent=a;if(b)e.append(el('small','',b));e.classList.add('paa');clearTimeout(stor.t);stor.t=setTimeout(()=>e.classList.remove('paa'),1500)}
const lagreRunde=()=>{if(nett)lagreNett();else lagre('runde',G&&G.fase!='slutt'?G:null)};
/* ---------- sving ---------- */
const OPP=1250,NED=1050;
function trykk(){if(!minTur()||topp&&false)return;if(!sving){if(kf){settKam(kf.b);kf=null}sving={f:0,t:performance.now(),p:0};pling.x;hud();return}
  if(sving.f==0){if(sving.p<.02)return;if(enkel){const e=(Math.random()+Math.random()-1)*.45;slag(sving.p,e)}else{sving.f=1;sving.t=performance.now();sving.maks=sving.p;$('slaa').textContent='Treff!'}}
  else slag(sving.maks,Math.max(-1,Math.min(1,-sving.n/.16)))}
function svingTikk(t){const e=t-sving.t;if(sving.f==0){const k=e/OPP;sving.p=k<1?k:Math.max(0,2-k);if(k>=2){sving=null;maler();hud();return}}else{sving.n=sving.maks-e/NED*(.55+sving.maks*.5);if(sving.n<-.2){slag(sving.maks,1);return}}maler()}
// Målestreken: 0 ligger 18 % inn når treff skal treffes, ellers helt til venstre
function maler(){const b=enkel?0:18,X=v=>b+v*(100-b),p=sving?(sving.f?sving.maks:sving.p):0;$('fyll').style.left=b+'%';$('fyll').style.width=p*(100-b)+'%';$('treff').hidden=enkel;$('treff').style.left=X(-.045)+'%';$('treff').style.width=.09*(100-b)+'%';$('naal').hidden=!(sving&&sving.f);if(sving&&sving.f)$('naal').style.left=X(sving.n)+'%';$('maal').style.setProperty('left',forslag?`calc(${X(forslag)}% - 2px)`:'-9px','important');const L=G&&G.fase=='spill'?(kolle==PUTT?puttM():vindkast()):0;$('mt').textContent=L?(p?Math.round(p*L*(L<20?10:1))/(L<20?10:1)+' av ':'')+Math.round(L)+' m':''}
function slag(p,e){sving=null;const s={k:kolle,p:+p.toFixed(4),e:+e.toFixed(4),a:+sikt.toFixed(6),m:puttM(),r:1+Math.random()*2e9|0};maler();utfor(s)}
/* Finner kraften som stopper ballen nærmest hullet når du sikter dit du sikter. Uten vind. */
function regnForslag(){forslag=null;if(!minTur())return;const p=sp().pos,h=hu(),d=dist(p,h.pin),L=kolle==PUTT?puttM():vindkast();if(L<d*.72&&kolle!=PUTT){maler();return}const c=Math.cos(sikt),s=Math.sin(sikt),pr=(h.pin[0]-p[0])*c+(h.pin[1]-p[1])*s;if(pr<d*.8){maler();return}const maal=kolle==PUTT?pr+.25:pr;let a=.03,b=1.02;for(let n=0;n<9;n++){const m=(a+b)/2,r=simuler({k:kolle,p:m,e:0,a:sikt,m:puttM(),r:1,f:[...p],w:[0,0],pin:[1e5,1e5]},true),e=r.ned||r.slutt,q=(e[0]-p[0])*c+(e[1]-p[1])*s;q<maal?a=m:b=m}forslag=b>1.015?null:(a+b)/2;maler()}
let ft;const planlegg=()=>{clearTimeout(ft);forslag=null;maler();ft=setTimeout(regnForslag,140)};
function velgKolle(){const p=sp().pos,u=under(...p),d=dist(p,hu().pin);if(u=='green')return PUTT;if(u=='bunker')return d>95?9:10;let b=11;for(let k=11;k>=(u=='tee'?0:1);k--){b=k;if(KO[k][1]*lie(k,u)>=d*.93)break}return b}
/* ---------- skjerm ---------- */
function visAlt(){if(!G){$('hud').hidden=true;return}$('hud').hidden=false;settHull();baller.forEach(b=>b.b.visible=b.s.visible=false);G.folk.forEach((p,i)=>legBall(fnr(p,i),p.pos,!!p.pos&&!p.ute&&!p.ferdig&&G.fase=='spill'&&(p.slag>0||i==G.tur)));sjekk=true;visAndre();
  if(G.fase=='spill'){$('ark').textContent='';const p=sp(),h=hu();sving=null;topp=false;$('ovenfra').setAttribute('aria-pressed',false);kolle=velgKolle();const q=p.pos,l=!p.slag&&h.land.length?h.land.filter(z=>dist(z,h.tee[G.tee])>40):[],maal=l.length&&dist(q,h.pin)>205?l[0]:h.land.length>1&&dist(q,h.pin)>210&&dist(q,h.land[1])>70?h.land[1]:h.pin;sikt=Math.atan2(maal[1]-q[1],maal[0]-q[0]);sikte();kamera();planlegg()}
  else{siktl.visible=ring.visible=false;visKort()}hud()}
function hud(){if(!G)return;const h=hu(),p=sp(),m=minTur(),L=G.liste[G.i];$('hn').textContent='Hull '+(L+1);$('hp').textContent='Par '+h.par+', '+h.len[G.tee]+' m';const d=dist(p.pos,h.pin);$('fd').textContent=(d<20?d.toFixed(1).replace('.',','):Math.round(d))+' m';
  const v=Math.hypot(...G.vind);$('vt').textContent=v<.5?'Stille':v.toFixed(0)+' m/s';$('vp').style.visibility=v<.5?'hidden':'';$('vp').style.transform=`rotate(${(sikt-Math.atan2(G.vind[1],G.vind[0]))*57.2958}deg)`;
  visFolk();
  const u=under(...p.pos);$('kolle').children[0].textContent=KO[kolle][0];$('kolle').children[1].textContent=kolle==PUTT?'inntil '+puttM()+' m':Math.round(vindkast())+' m, '+NAVN[u].toLowerCase();
  if(!opptatt)$('info').textContent=m?(kolle==PUTT?puttInfo():p.slag?'Slag '+(p.slag+1)+'. Dra sidelengs for å sikte.':p.navn+' slår ut. Dra sidelengs for å sikte.'):'';
  const b=$('slaa');b.disabled=!m;b.textContent=sving?(sving.f?'Treff!':'Stopp kraften'):m?(G.folk.length>1?p.navn+': slå':'Slå'):'Ballen er i spill';$('bund').hidden=G.fase!='spill';$('rad1').style.visibility=$('maler').style.visibility=m?'':'hidden'}
function puttInfo(){const p=sp().pos,h=hu().pin,d=dist(p,h),dz=Math.round((bakke(...h)-bakke(...p))*100),m=[(p[0]+h[0])/2,(p[1]+h[1])/2],g=helling(...m),t=(-g[0]*-(h[1]-p[1])+-g[1]*(h[0]-p[0]))/(d||1);return(Math.abs(dz)<3?'Flat putt':Math.abs(dz)+' cm '+(dz>0?'opp':'ned'))+(Math.abs(t)<.008?', rett':', faller mot '+(t>0?'venstre':'høyre'))}
const mot=q=>{let d=0,n=0,a=0;for(const k in q.s){d+=q.s[k]-H[k].par;a+=q.s[k];n++}return{d,n,a}},motTxt=d=>d?(d>0?'+':'−')+Math.abs(d):'par';
let arkType='';
function ark(...x){const a=$('ark'),d=el('div');arkType='';a.textContent='';d.append(...x.filter(Boolean));a.append(d);a.scrollTop=0;return d}
const knapp=(t,f,p)=>{const b=el('button','k'+(p?' p':''),t);b.onclick=f;return b};
/* ---------- hvem er med ---------- */
const meg=()=>G.folk[0],borte=p=>!p.meg&&Date.now()-p.sett>100000;
const alle=()=>[...(G?[{id:nett.id,navn:meg().navn,u:nett.u,r:G.r,h:G.i,pos:meg().pos,slag:meg().slag,f:meg().ferdig,s:meg().s,meg:true}]:[]),...andre.values()].sort((a,b)=>a.u-b.u||(a.id<b.id?-1:1));
const iRunden=()=>alle().filter(p=>p.r==G.r),fnrId=id=>Math.max(0,alle().findIndex(p=>p.id==id))%MAKSF,fnr=(p,i)=>nett?fnrId(nett.id):i,ferdigAlt=p=>mot(p).n>=G.liste.length;
let nytt=null;function hendelse(t){nytt={t,til:Date.now()+4500};if(G)visFolk();setTimeout(()=>{if(G)visFolk()},4600)}
function visFolk(){const F=$('folk');F.textContent='';const rad=(f,k,navn,tekst)=>{const e=el('div',k),b=el('i');b.style.background=FARGE[f];e.append(b,el('span','',navn),el('span','',tekst));F.append(e)};
  if(!nett)G.folk.forEach((q,i)=>{const t=mot(q);rad(i,i==G.tur&&G.fase=='spill'?'tur':'',q.navn,(t.n?motTxt(t.d)+', ':'')+(q.ferdig?'i hull':q.slag+' slag'))});
  else{const L=iRunden().sort((a,b)=>mot(a).d-mot(b).d);let v=L.slice(0,5);if(!v.some(p=>p.meg))v[4]=L.find(p=>p.meg);v.forEach(q=>{const t=mot(q);rad(fnrId(q.id),(q.meg?'tur ':'')+(borte(q)?'ute':''),q.navn,(t.n?motTxt(t.d)+', ':'')+(ferdigAlt(q)?'ferdig':q.h!=G.i?'hull '+(G.liste[q.h]+1):q.f?'i hull':q.slag+' slag'))});
    if(!nett.kontakt&&Date.now()-nett.siden>6000)F.append(el('div','','Uten nett. Du kan spille videre.'))}
  if(nytt&&nytt.til>Date.now())F.append(el('div','nytt',nytt.t))}
/* ---------- tabeller ---------- */
const lagTabell=(hode,rader)=>{const w=el('div','sc'),t=el('table'),r=(c,x,k)=>{const e=el('tr',k||'');x.forEach(v=>e.append(el(c,'',v)));t.append(e)};r('th',hode);rader.forEach(([x,k])=>r('td',x,k));w.append(t);return w};
function tabell(){return lagTabell(['Hull','Par',...G.folk.map(p=>p.navn)],[...G.liste.slice(0,G.i+1).map((h,j)=>[[h+1,H[h].par,...G.folk.map(p=>p.s[h]||'–')],j==G.i?'na':'']),[['Sum',G.liste.slice(0,G.i+1).reduce((s,h)=>s+H[h].par,0),...G.folk.map(p=>mot(p).a||'–')],'sum']])}
function stilling(){return lagTabell(['Spiller','Hull','Slag','Mot par'],iRunden().sort((a,b)=>mot(a).d-mot(b).d||mot(b).n-mot(a).n).map(p=>{const t=mot(p);return[[p.navn+(borte(p)&&!ferdigAlt(p)?' (borte)':''),t.n,t.a||'–',t.n?motTxt(t.d):'–'],p.meg?'na':'']}))}
function nesteHull(){G.i++;startHull();lagreRunde();if(nett)meld();visAlt()}
function nyRunde(){if(nett){if(nett.cfg.r<=G.r){nett.cfg={...nett.cfg,r:G.r+1};nett.klient&&nett.klient.sett('c',nett.cfg)}G.r=nett.cfg.r}else G.start=Date.now();G.i=0;G.folk.forEach(p=>p.s={});startHull();lagreRunde();if(nett)meld();visAlt()}
function visKort(){const s=G.fase=='slutt',hull='Hull '+(G.liste[G.i]+1)+' er ferdig',spillere=nett?iRunden():G.folk,r=[...spillere].sort((a,b)=>mot(a).d-mot(b).d),igjen=nett?spillere.filter(p=>!ferdigAlt(p)&&!borte(p)):[],best=r.filter(p=>!nett||ferdigAlt(p)),lik=best.length>1&&mot(best[0]).d==mot(best[1]).d;
  const t=!s?hull:igjen.length?'Du er i mål!':best.length<2?'Ferdig!':lik?'Uavgjort!':best[0].navn+' vinner!',u=!s?null:igjen.length?'Fortsatt ute: '+igjen.map(p=>p.navn+' (hull '+(G.liste[p.h]+1)+')').join(', '):best.length<2?'Resultat: '+motTxt(mot(meg()).d)+'.':null;
  ark(el('h1','',t),u?el('p','',u):null,nett?stilling():null,nett&&iRunden().length>1?el('h2','','Kortet ditt'):null,tabell(),s?knapp(nett&&nett.cfg.r>G.r?'Bli med på ny runde':'Spill en ny runde',nyRunde,1):knapp('Neste hull',nesteHull,1),s?knapp('Til menyen',avslutt):null);arkType='kort'}
function meny(){if(!G)return;const lukk=()=>{$('ark').textContent='';arkType='';if(G.fase!='spill')visKort()};
  ark(el('h1','','Meny'),knapp('Spill videre',lukk,1),nett?knapp('Inviter flere',visInviter):null,nett?stilling():null,tabell(),knapp('Sving: '+(enkel?'enkel':'vanlig'),e=>{enkel=!enkel;lagre('enkel',enkel);e.target.textContent='Sving: '+(enkel?'enkel':'vanlig');maler()}),knapp('Lyd: '+(lyd?'på':'av'),e=>{lyd=!lyd;lagre('lyd',lyd);e.target.textContent='Lyd: '+(lyd?'på':'av')}),knapp('Avslutt runden',()=>ark(el('h1','','Avslutte?'),el('p','',nett?'De andre spiller videre uten deg.':'Runden slettes.'),knapp('Avslutt',avslutt,1),knapp('Tilbake',meny))))}
function avslutt(){if(nett){const n=nett;if(n.klient){n.klient.fjern('p/'+n.id);n.klient.lukk()}clearInterval(n.puls);lagre('nett',null)}else lagre('runde',null);nett=null;andre.clear();spok=[];avs=null;opptatt=false;G=null;sving=null;try{history.replaceState(null,'',location.pathname)}catch(e){}$('hud').hidden=true;$('stor').classList.remove('paa');siktl.visible=ring.visible=vet.visible=false;baller.forEach(b=>b.b.visible=b.s.visible=false);start()}
/* ---------- startmeny ---------- */
const opp=Object.assign({jeg:'',navn:['Spiller 1','Spiller 2'],tee:0,runde:'9a',hull:0},les('oppsett2',{})),lagreOpp=()=>lagre('oppsett2',opp);
function valg(liste,na,sett){const d=el('div','valg');liste.forEach(([v,t])=>{const b=el('button','',t);b.setAttribute('aria-pressed',na===v);b.onclick=()=>{na=v;[...d.children].forEach(c=>c.setAttribute('aria-pressed',c==b));sett(v)};d.append(b)});return d}
const lister=()=>({'9a':[0,1,2,3,4,5,6,7,8],'9b':[9,10,11,12,13,14,15,16,17],'18':[...Array(18).keys()],en:[+opp.hull]})[opp.runde],nyG=folk=>({start:Date.now(),r:1,nr:0,folk,liste:lister(),i:0,tee:opp.tee,fase:'spill',tur:0,vind:[0,0]});
const felt=(id,v,hint,label,inn)=>{const f=el('input');f.id=id;f.value=v;f.placeholder=hint;f.maxLength=14;f.autocomplete='off';f.setAttribute('aria-label',label);f.oninput=()=>inn(f.value);return f};
const navnefelt=()=>felt('navn',opp.jeg,'Navnet ditt','Navnet ditt',v=>{opp.jeg=v;lagreOpp()}),harNavn=()=>{if(renNavn(opp.jeg,''))return true;const f=$('navn');f.placeholder='Skriv navnet ditt først';f.classList.add('mangler');f.focus();return false};
const ferskNett=()=>{const n=les('nett',null);return n&&n.G&&n.kode&&n.cfg&&Date.now()-n.t<12*3600e3?n:null},ferskRunde=()=>{const g=les('runde',null);return g&&g.folk&&g.liste&&g.folk[0].pos?g:null};
function start(feil){if(!nett)oversikt();const gn=ferskNett(),gr=ferskRunde();
  const ett=el('select');ett.id='etthull';ett.setAttribute('aria-label','Hvilket hull');H.forEach((h,i)=>{const o=el('option','','Hull '+(i+1)+', par '+h.par+', '+h.len[opp.tee]+' m');o.value=i;ett.append(o)});ett.value=opp.hull;ett.hidden=opp.runde!='en';ett.onchange=()=>{opp.hull=+ett.value;lagreOpp()};
  const inst=el('details'),su=el('summary','','Utslag og sving');inst.append(su,valg([[0,'Gul tee'],[1,'Rød tee']],opp.tee,v=>{opp.tee=v;lagreOpp()}),el('p','lite','Enkel sving er to trykk. Vanlig sving er tre, og du må treffe riktig.'),valg([[true,'Enkel sving'],[false,'Vanlig sving']],enkel,v=>{enkel=v;lagre('enkel',v)}));
  const l=el('a','t','‹ Tilbake til baneguiden');l.href='index.html';
  ark(el('h1','','Golf på Hof'),feil?el('p','feil',feil):null,gn?knapp('Fortsett med '+(andreNavn(gn)||'venner')+' på hull '+(gn.G.liste[gn.G.i]+1),()=>fortsettNett(gn),1):null,gr?knapp('Fortsett runden på hull '+(gr.liste[gr.i]+1),()=>{G=gr;visAlt()},1):null,
    navnefelt(),valg([['9a','Hull 1–9'],['9b','10–18'],['18','Alle 18'],['en','Ett hull']],opp.runde,v=>{opp.runde=v;ett.hidden=v!='en';lagreOpp()}),ett,
    knapp('Spill med venner',()=>harNavn()&&lagSpill(),!gn&&!gr),knapp('Spill alene',()=>{G=nyG([nySpiller('l0',opp.jeg,0)]);startHull();lagreRunde();visAlt()}),knapp('Flere på samme telefon',visLokal),knapp('Jeg har fått en kode',visKode),inst,l)}
const andreNavn=n=>(n.andre||[]).slice(0,2).join(' og ');
function visLokal(){const box=el('div'),tegnNavn=()=>{box.textContent='';opp.navn.forEach((n,i)=>{const r=el('div','navn'),b=el('i');b.style.background=FARGE[i];r.append(b,felt('navn'+i,n,'Spiller '+(i+1),'Navn på spiller '+(i+1),v=>{opp.navn[i]=v;lagreOpp()}));if(opp.navn.length>2){const q=el('button','','×');q.setAttribute('aria-label','Fjern spiller '+(i+1));q.onclick=()=>{opp.navn.splice(i,1);lagreOpp();tegnNavn()};r.append(q)}box.append(r)});if(opp.navn.length<4)box.append(knapp('Legg til spiller',()=>{opp.navn.push('');lagreOpp();tegnNavn()}))};tegnNavn();
  ark(el('h1','','Samme telefon'),el('p','','Dere slår etter tur og sender telefonen videre.'),box,knapp('Start',()=>{G=nyG(opp.navn.map((n,i)=>nySpiller('l'+i,n,i)));startHull();lagreRunde();visAlt()},1),knapp('Tilbake',()=>start()))}
function visKode(){const k=felt('kodefelt','','Fire tegn','Kode',()=>{});k.maxLength=4;k.autocapitalize='characters';k.style.textTransform='uppercase';const g=()=>{const c=k.value.trim().toUpperCase();if(/^[A-Z0-9]{4}$/.test(c))visBliMed(c);else k.focus()};k.onkeydown=e=>{if(e.key=='Enter')g()};ark(el('h1','','Skriv inn koden'),k,knapp('Gå videre',g,1),knapp('Tilbake',()=>start()));k.focus()}
function oversikt(){settKam({p:V(-330,210,-330),t:V(-150,66,40)})}
/* ---------- nett: hver telefon legger ut sin egen stilling, og leser de andres ---------- */
const adresse=k=>location.origin+location.pathname+'#spill-'+k,settHash=k=>{try{history.replaceState(null,'',location.pathname+'#spill-'+k)}catch(e){}},nyId=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>b.toString(36).padStart(2,'0')).join('');
const lagreNett=()=>{if(nett&&G)lagre('nett',{kode:nett.kode,id:nett.id,u:nett.u,n:nett.n,cfg:nett.cfg,G,t:Date.now(),andre:[...andre.values()].map(p=>p.navn).slice(0,3)})};
function meld(sl){if(!nett||!G)return;const p=meg(),o={navn:p.navn,u:nett.u,n:++nett.n,r:G.r,h:G.i,pos:p.pos.map(v=>+v.toFixed(3)),slag:p.slag,f:p.ferdig,s:p.s,t:Date.now()};if(sl)o.sl=sl;if(nett.klient)nett.klient.sett('p/'+nett.id,o);lagreNett()}
const tall=(v,a,b)=>typeof v=='number'&&isFinite(v)&&v>=a&&v<=b,punkt=p=>Array.isArray(p)&&tall(p[0],-2000,2000)&&tall(p[1],-2000,2000);
function gyldig(v){if(typeof v.navn!='string'||!tall(v.u,0,1e14)||!tall(v.n,0,1e9)||!tall(v.r,1,999)||!Number.isInteger(v.h)||!tall(v.h,0,17)||!punkt(v.pos)||!tall(v.slag,0,30)||!v.s||typeof v.s!='object')return null;const s={};for(const k in v.s)if(H[k]&&/^\d+$/.test(k)&&tall(v.s[k],1,30))s[k]=v.s[k];const l=v.sl;return{navn:renNavn(v.navn,'Spiller'),u:v.u,n:v.n,r:v.r,h:v.h,pos:[v.pos[0],v.pos[1]],slag:v.slag,f:!!v.f,s,t:tall(v.t,0,1e14)?v.t:0,sl:l&&Number.isInteger(l.k)&&KO[l.k]&&tall(l.p,0,1.1)&&tall(l.e,-1,1)&&tall(l.a,-20,20)&&tall(l.m,1,400)&&tall(l.r,0,3e9)&&punkt(l.f)?l:null}}
const gyldigCfg=v=>v&&tall(v.r,1,999)&&Array.isArray(v.liste)&&v.liste.length>0&&v.liste.length<19&&v.liste.every(h=>Number.isInteger(h)&&H[h])&&(v.tee===0||v.tee===1)&&tall(v.u,0,1e14)?{r:v.r,liste:v.liste,tee:v.tee,u:v.u,navn:renNavn(v.navn,'En venn')}:null;
function mottatt(sti,v){if(!nett)return;if(sti=='c'){const c=gyldigCfg(v);if(!c)return;if(!nett.cfg||c.r>nett.cfg.r){if(nett.cfg&&nett.klient)nett.klient.slipp('c');nett.cfg=c;oppfrisk();if(nett.vent)nett.vent()}return}
  if(!sti.startsWith('p/'))return;const id=sti.slice(2);if(id==nett.id||!/^[a-z0-9]{6,20}$/.test(id))return;if(v===null){const g=andre.get(id);if(g){andre.delete(id);if(G)hendelse(g.navn+' gikk')}oppfrisk();return}
  const p=gyldig(v),g=andre.get(id);if(!p||g&&p.n<=g.n||!g&&andre.size>=20)return;p.id=id;p.sett=Math.abs(Date.now()-p.t)<30000?Date.now():Math.min(Date.now(),p.t);if(Date.now()-p.t>86400e3)return;andre.set(id,p);
  if(G){if(!g&&!borte(p))hendelse(p.navn+' er med');if(g&&g.r==p.r&&p.r==G.r)for(const k in p.s)if(!g.s[k])hendelse(p.navn+': '+navnPaa(p.s[k],H[k].par)+' på hull '+(+k+1));
    if(p.sl&&p.r==G.r&&p.h==G.i&&G.fase=='spill'){const r=simuler({...p.sl,w:G.vind,pin:hu().pin});spok=spok.filter(q=>q.id!=id);spok.push({id,pts:r.pts,i:0})}}
  oppfrisk()}
function oppfrisk(){if(arkType=='inviter')visMedListe();if(arkType=='blimed')bliMedTekst();if(!G)return;visAndre();visFolk();if(arkType=='kort'&&nett){const t=$('ark').scrollTop;visKort();$('ark').scrollTop=t}skitten=true}
function visAndre(){if(!nett||!G)return;for(const p of andre.values()){if(spok.some(q=>q.id==p.id))continue;legBall(fnrId(p.id),p.pos,G.fase=='spill'&&p.r==G.r&&p.h==G.i&&!p.f&&p.slag>0&&!borte(p))}}
function spokTikk(dt){let slutt=false;for(const q of spok){q.i+=dt*66.7;const j=Math.min(q.pts.length-1,q.i|0);legBall(fnrId(q.id),q.pts[j]);if(j>=q.pts.length-1){q.ferdig=slutt=true}}if(slutt){spok=spok.filter(q=>!q.ferdig);visAndre()}skitten=true}
async function kobleTil(){const n=nett;n.kontakt=0;n.siden=Date.now();try{const k=await HofNett(n.kode,{data:(s,v)=>{if(nett==n)mottatt(s,v)},status:a=>{if(nett!=n)return;if(!a!=!n.kontakt)n.siden=Date.now();n.kontakt=a;oppfrisk();setTimeout(()=>{if(nett==n)oppfrisk()},6200)}});if(nett!=n){k.lukk();return}n.klient=k}catch(e){console.error(e);return}
  if(G){n.klient.sett('c',n.cfg);meld()}n.puls=setInterval(()=>{if(nett==n&&G&&!opptatt&&!document.hidden){meld();visFolk()}},25000);setTimeout(()=>{if(nett==n)oppfrisk()},6200)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&nett&&G&&!opptatt)setTimeout(()=>meld(),1200)});
function lagSpill(){const A='ABCDEFGHJKLMNPRSTUVWXYZ23456789',kode=Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>A[b%A.length]).join(''),u=Date.now();andre.clear();nett={kode,id:nyId(),u,n:0,cfg:{r:1,liste:lister(),tee:opp.tee,u,navn:renNavn(opp.jeg,'Spiller')}};begynn();visInviter();kobleTil()}
function begynn(){const c=nett.cfg;G={...nyG([nySpiller(nett.id,opp.jeg,0)]),start:c.u,r:c.r,liste:c.liste,tee:c.tee};startHull();settHash(nett.kode);lagreNett();visAlt()}
function fortsettNett(n){andre.clear();nett={kode:n.kode,id:n.id,u:n.u,n:n.n+5,cfg:n.cfg};G=n.G;settHash(n.kode);visAlt();kobleTil()}
function qr(t){const q=qrcode(0,'M');q.addData(t);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;const s=el('div');s.id='qr';s.innerHTML=`<svg viewBox="-2 -2 ${n+4} ${n+4}" role="img" aria-label="QR-kode til spillet"><path d="${d}"/></svg>`;return s}
function visInviter(){const k=el('div','',nett.kode);k.id='kode';const med=el('div');med.id='med';const url=adresse(nett.kode),ny=!meg().slag&&!G.i;
  ark(el('h1','','Inviter venner'),el('p','','Send lenken, eller la dem skanne koden.'),knapp('Send lenke',async e=>{try{if(navigator.share)await navigator.share({title:'Golf på Hof',text:renNavn(opp.jeg,'En venn')+' vil spille golf med deg på Hof.',url});else{await navigator.clipboard.writeText(url);e.target.textContent='Lenken er kopiert'}}catch(x){if(x.name!='AbortError')e.target.textContent=url}},1),qr(url),k,med,knapp(ny?'Begynn å spille':'Spill videre',()=>{$('ark').textContent='';arkType='';if(G.fase!='spill')visKort()}),el('p','lite','Du trenger ikke vente. De andre kan bli med når som helst, og alle spiller i sitt eget tempo.'));arkType='inviter';visMedListe()}
function visMedListe(){const m=$('med');if(!m)return;m.textContent='';alle().filter(p=>p.meg||!borte(p)).forEach(p=>{const r=el('div','navn'),b=el('i');b.style.background=FARGE[fnrId(p.id)];r.append(b,el('b','',p.navn+(p.meg?' (deg)':'')));m.append(r)});if(!nett.kontakt)m.append(el('p','lite',Date.now()-nett.siden>6000?'Får ikke kontakt med nettet ennå. Prøver igjen.':'Kobler til …'))}
function visBliMed(kode){const gn=ferskNett();if(gn&&gn.kode==kode){fortsettNett(gn);return}andre.clear();if(nett&&nett.klient)nett.klient.lukk();nett={kode,id:nyId(),u:Date.now(),n:0,cfg:null};settHash(kode);oversikt();
  const t=el('h1','','Bli med på golf'),p=el('p');t.id='bt';p.id='bp';const b=knapp('Bli med',()=>{if(!harNavn())return;if(nett.cfg){inn();return}b.disabled=true;b.textContent='Finner spillet …';nett.vent=()=>{if(G)return;inn()};const n=nett;setTimeout(()=>{if(nett==n&&!n.cfg&&!G){n.vent=null;b.disabled=false;b.textContent='Prøv igjen';$('bp').textContent=n.kontakt?'Fant ikke noe spill med koden '+kode+'. Sjekk at den er riktig.':'Får ikke kontakt. Sjekk at telefonen har nett.';n.klient&&n.klient.vekk()}},12000)},1);
  const inn=()=>{if(andre.size>=MAKSF){$('bp').textContent='Spillet er fullt.';return}nett.vent=null;nett.u=Date.now();begynn();meld()};
  ark(t,p,navnefelt(),b,knapp('Avbryt',()=>{const n=nett;nett=null;andre.clear();n&&n.klient&&n.klient.lukk();try{history.replaceState(null,'',location.pathname)}catch(e){}start()}));arkType='blimed';kobleTil()}
function bliMedTekst(){const c=nett.cfg;if(!c||!$('bt'))return;$('bt').textContent=c.navn+' vil spille golf';const n=[...andre.values()].filter(p=>!borte(p)).map(p=>p.navn);$('bp').textContent=(c.liste.length>1?'Hull '+(c.liste[0]+1)+'–'+(c.liste[c.liste.length-1]+1):'Hull '+(c.liste[0]+1))+' fra '+(c.tee?'rød':'gul')+' tee.'+(n.length?' Med: '+n.join(', ')+'.':'')}
function aapne(){const m=/^#spill-([a-z0-9]{4})$/i.exec(location.hash),kode=m&&m[1].toUpperCase(),auto=okt('auto')=='1',gn=ferskNett(),gr=ferskRunde();okt('auto','');addEventListener('hashchange',()=>{if(/^#spill-/.test(location.hash))location.reload()});if(kode)visBliMed(kode);else if(auto&&gr){G=gr;visAlt()}else start()}
/* ---------- styring ---------- */
function vri(d){if(!minTur()||sving)return;sikt+=d;sikte();kf=null;settKam(kameraMaal());hud();planlegg()}
function bytt(d){if(!minTur()||sving)return;const n=Math.max(0,Math.min(PUTT,kolle+d));if(n==kolle)return;kolle=n;sikte();kamera();hud();planlegg()}
function kobl(){const c=ren.domElement;let d=null;$('slaa').onclick=trykk;$('k0').onclick=()=>bytt(-1);$('k1').onclick=()=>bytt(1);$('meny').onclick=meny;$('ovenfra').onclick=()=>{if(!minTur())return;topp=!topp;$('ovenfra').setAttribute('aria-pressed',topp);kamera(true)};
  c.onpointerdown=e=>{if(avs){avs.x=avs.x>1?1:4;return}d=[e.clientX,e.clientY,false];try{c.setPointerCapture(e.pointerId)}catch(x){}};
  c.onpointermove=e=>{if(!d||!minTur()||sving)return;const dx=e.clientX-d[0];if(!d[2]&&Math.abs(dx)<4)return;d[2]=true;d[0]=e.clientX;vri(-dx*(kolle==PUTT?.0011:.0019))};
  c.onpointerup=e=>{if(d&&!d[2]&&topp&&minTur()&&!sving){const q=new THREE.Vector3(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize(),z=bakke(...sp().pos),k=(z-cam.position.y)/q.y,x=cam.position.x+q.x*k,y=-(cam.position.z+q.z*k),p=sp().pos;sikt=Math.atan2(y-p[1],x-p[0]);sikte();hud();planlegg()}d=null};c.onpointercancel=()=>d=null;
  addEventListener('keydown',e=>{if($('ark').firstChild||e.target.tagName=='INPUT')return;const k={ArrowLeft:()=>vri(e.shiftKey?.002:.012),ArrowRight:()=>vri(e.shiftKey?-.002:-.012),ArrowUp:()=>bytt(-1),ArrowDown:()=>bytt(1),' ':()=>e.repeat||trykk()}[e.key];if(k){e.preventDefault();if(e.key==' '&&document.activeElement)document.activeElement.blur();k()}})}
(async()=>{ark(el('h1','','Henter banen …'));await new Promise(r=>{requestAnimationFrame(()=>setTimeout(r,20));setTimeout(r,600)});try{const r=await fetch('bane.json');if(!r.ok)throw Error(r.status);D=await r.json();H=D.holes;const b=atob(D.z),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);hts=Float32Array.from(new Uint16Array(u.buffer),v=>v/100+D.zmin);flater();lagFart();lagScene();kobl();maler();
  aapne();if('serviceWorker'in navigator&&(location.protocol=='https:'||location.hostname=='127.0.0.1'))navigator.serviceWorker.register('sw.js').catch(()=>{});window.__g={simuler,under,ute,vann,H,KO,flyFlat,fart,get G(){return G},get minTur(){return minTur()},get st(){return{kolle,sikt,forslag,opptatt,sving:!!sving}},slag:(p,e)=>slag(p,e),sett:(k,a)=>{if(k!=null)kolle=k;if(a!=null)sikt=a;sikte();kamera(true);hud();regnForslag()},fart4:()=>avs&&(avs.x=30),regnForslag,startHull,visAlt,bakke}}
 catch(e){console.error(e);ark(el('h1','','Spillet kunne ikke starte'),el('p','','Last siden på nytt, eller prøv en annen nettleser.'))}})();
}
