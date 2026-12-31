'use strict';
/* Pynt på banen: sponsorskilt og Jens i traktoren. Bare til å se på. Ingenting her påvirker ballen eller scoren. */
// Hvilken sponsor som står på hvilket hull: {hull: bildefil} i klubb.json
const SPONSORER=GT.klubb.sponsorer||{};
window.GolfPynt=({scene,V,bakke,under,vann,hus,traer,tegn,jord,rolig})=>{
const lin=c=>new THREE.Color(c).convertSRGBToLinear(),lam=(c,o)=>new THREE.MeshLambertMaterial({color:lin(c),...o}),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const fritt=(x,y,r)=>!vann(x,y)&&!hus(x,y)&&!traer(x,y).some(t=>Math.hypot(t[0]-x,t[1]-y)<r+t[2]*.12);
/* ---------- sponsorskilt: ett ved utslaget og ett bak greenen ---------- */
const bilder={};let skilt=null;
function lagSkilt(){const mk=(b)=>{const c=document.createElement('canvas');c.width=1024;c.height=576;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;const g=new THREE.Group(),h=b*c.height/c.width,st=lam('#6b4a2e');for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.1,h+1.5,.1),st);m.position.set(s*b*.4,(h+1.5)/2-.6,-.07);g.add(m)}
    const p=new THREE.Mesh(new THREE.BoxGeometry(b+.08,h+.08,.05),lam('#174a2b'));p.position.y=.65+h/2;const f=new THREE.Mesh(new THREE.PlaneGeometry(b,h),new THREE.MeshBasicMaterial({map:t,color:0xf0f0f0}));f.position.set(0,.65+h/2,.028);g.add(p,f);g.c=c;g.t=t;g.visible=false;scene.add(g);return g};skilt=[mk(2.3),mk(4)]}
function mal(g,i){const x=g.c.getContext('2d'),W=1024,H=486;x.fillStyle='#fff';x.fillRect(0,0,W,576);const p=document.createElement('canvas');p.width=p.height=1;const q=p.getContext('2d');q.drawImage(i,2,2,1,1,0,0,1,1);const f=q.getImageData(0,0,1,1).data;x.fillStyle=`rgb(${f[0]},${f[1]},${f[2]})`;x.fillRect(0,0,W,H);const k=Math.min((W-50)/i.naturalWidth,(H-36)/i.naturalHeight);x.imageSmoothingQuality='high';x.drawImage(i,(W-i.naturalWidth*k)/2,(H-i.naturalHeight*k)/2,i.naturalWidth*k,i.naturalHeight*k);x.fillStyle='#174a2b';x.fillRect(0,H,W,90);x.fillStyle='#fff';x.textAlign='center';x.font="600 54px 'Familjen Grotesk',sans-serif";x.fillText('Hullsponsor',W/2,H+63);g.t.needsUpdate=true;tegn()}
let naa=null;
function sponsor(h,tee,mot){if(!skilt)lagSkilt();skilt.forEach(g=>g.visible=false);const n=SPONSORER[h.g];naa=n;if(!n)return;
  const T=h.tee[tee],l=dist(T,mot),d=[(mot[0]-T[0])/l,(mot[1]-T[1])/l],fra=h.land[h.land.length-1]||T,m=dist(fra,h.pin),c=[(h.pin[0]-fra[0])/m,(h.pin[1]-fra[1])/m];
  // første ledige plass fra en liste med ønsker
  const sett=(g,L,r,ok,o,se)=>{for(const streng of[true,false])for(const[a,b]of L){const x=o[0]+r[0]*a+r[1]*b,y=o[1]+r[1]*a-r[0]*b;if(fritt(x,y,1.6)&&ok(under(x,y))&&(!streng||[.4,.55,.7,.85,.93].every(t=>fritt(se[0]+(x-se[0])*t,se[1]+(y-se[1])*t,3.2)||vann(se[0]+(x-se[0])*t,se[1]+(y-se[1])*t)))&&[.35,.6,.85].every(t=>fritt(o[0]+(x-o[0])*t,o[1]+(y-o[1])*t,1.8)||vann(o[0]+(x-o[0])*t,o[1]+(y-o[1])*t))){const z=Math.max(bakke(x,y),bakke(x-r[1]*.9,y+r[0]*.9),bakke(x+r[1]*.9,y-r[0]*.9));g.position.copy(V(x,z-.05,y));g.rotation.y=Math.atan2(-r[0],r[1])-(b>1?.22:b<-1?-.22:0);g.visible=true;return}}};
  const L1=[],L2=[];for(const b of[3.5,4,-5.2,4.8])for(const a of[12,14,16,10,18,20,23])L1.push([a,b]);for(const a of[24,21,18,28,15])for(const b of[-4,4,-6,6,-2.5,2.5])L2.push([a,b]);for(const a of[24,32,37])for(const b of[-8,8,-12,12])L2.push([a,b]);
  sett(skilt[0],L1,d,u=>u=='rough'||u=='fairway',T,T);sett(skilt[1],L2,c,u=>u=='rough',h.pin,[h.pin[0]-c[0]*Math.min(28,m),h.pin[1]-c[1]*Math.min(28,m)]);
  if(bilder[n]&&bilder[n].naturalWidth){skilt.forEach(g=>mal(g,bilder[n]));return}const i=bilder[n]=new Image();i.onload=()=>{if(naa==n)skilt.forEach(g=>mal(g,i))};i.onerror=()=>{delete bilder[n];if(naa==n)skilt.forEach(g=>g.visible=false)};i.src=GT.fil('sponsorer/'+n)}
/* ---------- Jens ---------- */
const en=l=>l[Math.random()*l.length|0];
const NV=GT.klubb.greenkeepernavn||'greenkeeperen',STOR=t=>t[0].toUpperCase()+t.slice(1);
const SIER={green:[['Ops, vent på '+NV+'!','Oi, der kom '+NV+'!','Hold an, her kommer '+NV+'!'],[NV+' skal bare …',NV+' skal bare snu litt',NV+' skal bare lufte greenen',NV+' skal bare sjekke noe'],['Sånn! Helt fin nå','Det gror fort igjen','Det var sånn da '+NV+' kom',NV+' er straks tilbake']],
  vei:[['Vent litt, '+NV+' skal bare over','Ops, vent på '+NV+'!',NV+' har visst forkjørsrett'],[NV+' skal bare hente noe',NV+' skal bare …',NV+' skal bare en tur på greenen'],['Der dro '+NV,'Fritt fram!',NV+' er straks tilbake']]};
let T=null,spor=null,J=null;
function lagTraktor(){T=new THREE.Group();const rod='#c23a24',mork='#26282a',B=(b,h,l,f,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(b,h,l),lam(f));m.position.set(x,y,z);T.add(m);return m},S=(r,b,x,y,z)=>{const g=new THREE.Group(),d=new THREE.Mesh(new THREE.CylinderGeometry(r,r,b,18),lam(mork)),n=new THREE.Mesh(new THREE.CylinderGeometry(r*.5,r*.5,b+.04,10),lam('#e8d9a0'));d.rotation.z=n.rotation.z=Math.PI/2;g.add(d,n);for(let i=0;i<8;i++){const k=new THREE.Mesh(new THREE.BoxGeometry(b+.02,.12,.1),lam('#1b1d1e')),a=i/8*6.283;k.position.set(0,Math.cos(a)*r,Math.sin(a)*r);k.rotation.x=a;g.add(k)}g.position.set(x,y,z);g.r=r;T.add(g);return g};
  // z er framover
  B(.95,.75,1.75,rod,0,1.12,.95);B(.8,.5,.06,mork,0,1.1,1.85);B(1.1,.3,1.5,mork,0,.72,-.35);B(1.75,.12,1.05,rod,0,1.5,-.75);B(.55,.14,.5,mork,0,1.32,-.55);B(.55,.6,.12,mork,0,1.62,-.86);const e=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.8,8),lam('#555a5e'));e.position.set(.3,1.85,1.35);T.add(e);
  for(const x of[-.78,.78])for(const z of[.05,-1.25])B(.07,1.35,.07,mork,x,2.2,z);B(1.75,.1,1.6,rod,0,2.9,-.6);for(const x of[-.3,.3]){const l=new THREE.Mesh(new THREE.BoxGeometry(.2,.16,.05),new THREE.MeshBasicMaterial({color:0xfff2b0}));l.position.set(x,1.3,1.86);T.add(l)}
  // klipperen bak
  B(2.3,.28,.9,'#e0a312',0,.5,-1.95);B(.1,.1,.6,mork,0,.7,-1.4);
  T.hjul=[S(.82,.42,-.82,.82,-.75),S(.82,.42,.82,.82,-.75),S(.48,.28,-.66,.48,1.35),S(.48,.28,.66,.48,1.35)];
  // Jens
  const j=T.jens=new THREE.Group(),del=(g,f,x,y,z,p=j)=>{const m=new THREE.Mesh(g,lam(f));m.position.set(x,y,z);p.add(m);return m};del(new THREE.BoxGeometry(.5,.62,.32),'#2f5f8f',0,.32,0);del(new THREE.SphereGeometry(.19,14,10),'#e6b48f',0,.83,.02);del(new THREE.CylinderGeometry(.2,.21,.13,14),'#e9b200',0,.97,.01);del(new THREE.BoxGeometry(.3,.04,.2),'#e9b200',0,.92,.23);del(new THREE.BoxGeometry(.16,.08,.05),'#8a5a35',0,.76,.2);del(new THREE.BoxGeometry(.13,.13,.55),'#2f5f8f',-.28,.42,.28);const arm=T.arm=new THREE.Group();arm.position.set(.3,.55,0);del(new THREE.BoxGeometry(.13,.6,.13),'#2f5f8f',0,.3,0,arm);del(new THREE.SphereGeometry(.09,8,6),'#e6b48f',0,.65,0,arm);j.add(arm);j.position.set(0,1.38,-.55);T.add(j);
  const sk=new THREE.Mesh(new THREE.PlaneGeometry(2.7,4.6),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));sk.rotation.x=-Math.PI/2;sk.position.set(-.35,.05,-.2);T.add(sk);T.visible=false;scene.add(T);
  spor=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:lin('#4a3018'),transparent:true,opacity:.78,side:2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}));spor.frustumCulled=false;spor.renderOrder=3;spor.visible=false;scene.add(spor)}
function rute(P){const k=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[0],p[1],0)),false,'centripetal'),n=Math.ceil(k.getLength()/.35);return k.getSpacedPoints(n).map(p=>[p.x,p.y])}
/* type 'green': en sving på greenen bak flagget. 'vei': tvers over foran spilleren. Gir false hvis det ikke er plass. */
function start(type,ball,pin,sikt){if(rolig)return false;const l=dist(ball,pin)||1,c=type=='green'?[(pin[0]-ball[0])/l,(pin[1]-ball[1])/l]:[Math.cos(sikt),Math.sin(sikt)],n=[-c[1],c[0]],ok=R=>R.every((p,i)=>i%3||fritt(p[0],p[1],.9)&&under(...p)!='bunker');let R=null;
  const s0=Math.random()<.5?1:-1;
  if(type=='green'){for(const s of[s0,-s0])for(const v of[0,.4,-.4,.8,-.8,1.2])for(const u of[0,.5,-.5,.9]){if(R)break;const m=[pin[0]+c[0]*4.6,pin[1]+c[1]*4.6],P=(a,b)=>[m[0]+n[0]*a*s+c[0]*b,m[1]+n[1]*a*s+c[1]*b],r=2.7,L=[P(-24*Math.cos(v),24*Math.sin(v)),P(-12*Math.cos(v),12*Math.sin(v)+.5),P(-4,-r*.6)];for(let i=0;i<=9;i++){const a=-1.57+i/9*6.9;L.push(P(Math.cos(a)*r,Math.sin(a)*r))}L.push(P(9*Math.cos(u),2+9*Math.sin(u)),P(24*Math.cos(u),2+24*Math.sin(u)));const Q=rute(L);if(ok(Q)&&Q.every(p=>dist(p,ball)>2.4&&dist(p,pin)>1.3))R=Q}}
  else for(const a of[34,42,50,28,60,72])for(const s of[s0,-s0]){if(R)break;const P=(b,q)=>[ball[0]+c[0]*(a+q)+n[0]*b*s,ball[1]+c[1]*(a+q)+n[1]*b*s],Q=rute([P(-a*.42-6,3),P(-8,-1),P(0,2),P(8,-1.5),P(a*.42+6,2)]);if(ok(Q))R=Q}
  if(!R)return false;if(!T)lagTraktor();
  // hjulspor
  const v=[],H=.72,b=.2;for(let i=1;i<R.length;i++){const q=(i,o)=>{const a=R[Math.max(0,i-1)],e=R[Math.min(R.length-1,i+1)],d=dist(a,e)||1,x=R[i][0]-(e[1]-a[1])/d*o,y=R[i][1]+(e[0]-a[0])/d*o;return V(x,bakke(x,y)+.028,y)};for(const o of[-H,H]){const A=q(i-1,o-b),B=q(i-1,o+b),C=q(i,o-b),D=q(i,o+b);for(const t of[A,B,C,C,B,D])v.push(t.x,t.y,t.z)}}
  spor.geometry.dispose();spor.geometry=new THREE.BufferGeometry();spor.geometry.setAttribute('position',new THREE.Float32BufferAttribute(v,3));spor.geometry.setDrawRange(0,0);spor.visible=true;T.visible=true;const S=SIER[type];J={type,R,i:0,t:0,sier:[en(S[0]),en(S[1]),en(S[2])].map(STOR)};return true}
function tikk(dt){if(!J)return null;J.t+=dt;const R=J.R,n=R.length-1,k=J.i/n,paa=under(...R[Math.min(n,J.i|0)])=='green',fart=paa?5.2:9.5;J.i=Math.min(n,J.i+fart*dt/.35);const i=Math.min(n-1,J.i|0),f=J.i-i,p=[R[i][0]+(R[i+1][0]-R[i][0])*f,R[i][1]+(R[i+1][1]-R[i][1])*f],a=R[Math.max(0,i-3)],b=R[Math.min(n,i+4)],d=dist(a,b)||1,r=[(b[0]-a[0])/d,(b[1]-a[1])/d];
  const zf=bakke(p[0]+r[0]*1.3,p[1]+r[1]*1.3),zb=bakke(p[0]-r[0]*.8,p[1]-r[1]*.8);T.position.copy(V(p[0],(zf*.8+zb*1.3)/2.1+Math.abs(Math.sin(J.t*17))*.025,p[1]));T.rotation.set(0,Math.atan2(r[0],-r[1]),0);T.rotateX(-Math.atan2(zf-zb,2.1));T.rotateZ(Math.sin(J.t*11)*.012);T.hjul.forEach(h=>h.rotation.x+=fart*dt/h.r);T.arm.rotation.z=-.35+Math.sin(J.t*9)*.4;
  spor.geometry.setDrawRange(0,Math.max(0,(J.i|0)-3)*12);if(paa)jord([p[0]-r[0]*1.4,p[1]-r[1]*1.4,bakke(...p)]);
  const ut={p:V(p[0],bakke(...p)+3.5,p[1]),tekst:J.sier[k<.3?0:k<.72?1:2],slutt:false};if(J.i>=n){J=null;T.visible=false;ut.slutt=true}return ut}
function stopp(){J=null;if(T){T.visible=false;spor.visible=false}}
return{sponsor,start,tikk,stopp,get kjorer(){return!!J}}};
