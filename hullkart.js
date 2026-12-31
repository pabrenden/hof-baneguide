'use strict';
/* Lite kart over hullet nede i hjørnet. Utslaget er nederst og flagget øverst.
   Bunnen tegnes én gang per hull og utsnitt, og ball og sikte legges oppå når noe endrer seg. */
window.GolfHullkart=el=>{
const c=el.querySelector('canvas'),g=c.getContext('2d'),bunn=document.createElement('canvas');let bn='',sist='';
const omriss=(f,n)=>{const o=[];for(let i=n;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o};
// Utsnittet: alt i P skal være med, dreid slik at retningen fra a til b peker opp
function utsnitt(P,a,b,m,w,h){const v=Math.atan2(b[1]-a[1],b[0]-a[0]),u=[Math.cos(v),Math.sin(v)],t=P.map(p=>[p[0]*u[1]-p[1]*u[0],p[0]*u[0]+p[1]*u[1]]),X=t.map(p=>p[0]),Y=t.map(p=>p[1]),x0=Math.min(...X)-m,x1=Math.max(...X)+m,y0=Math.min(...Y)-m,y1=Math.max(...Y)+m,k=Math.min(w/(x1-x0),(h-16)/(y1-y0));return{u,k,x:(x0+x1)/2,y:(y0+y1)/2,w,h}}
const til=(s,p)=>[s.w/2+(p[0]*s.u[1]-p[1]*s.u[0]-s.x)*s.k,s.h/2+7-(p[0]*s.u[0]+p[1]*s.u[1]-s.y)*s.k];
function tegnBunn(s,D,h,nr,q,stor){bunn.width=s.w*q;bunn.height=s.h*q;const b=bunn.getContext('2d'),R=(Math.hypot(s.w,s.h)/2+8)/s.k,M=[s.x*s.u[1]+s.y*s.u[0],-s.x*s.u[0]+s.y*s.u[1]];b.scale(q,q);b.lineJoin=b.lineCap='round';
  const sti=(f,n)=>{b.beginPath();for(let i=n;i<f.length;i+=2)b[i==n?'moveTo':'lineTo'](...til(s,[f[i],f[i+1]]))},naer=(f,n)=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=n;i<f.length;i+=2){x0=Math.min(x0,f[i]);x1=Math.max(x1,f[i]);y0=Math.min(y0,f[i+1]);y1=Math.max(y1,f[i+1])}return x1>M[0]-R&&x0<M[0]+R&&y1>M[1]-R&&y0<M[1]+R},
    fyll=(L,n,f,kant,t)=>L.forEach(o=>{if(!naer(o,n))return;sti(o,n);b.closePath();if(kant){b.strokeStyle=kant;b.lineWidth=t;b.stroke()}b.fillStyle=typeof f=='function'?f(o):f;b.fill()});
  b.fillStyle='#55803f';b.fillRect(0,0,s.w,s.h);D.road.forEach(r=>{if(!naer(r,2))return;sti(r,2);b.strokeStyle=r[1]?'#c4b592':'#9a9d9f';b.lineWidth=Math.max(1.5,r[0]*s.k);b.stroke()});
  fyll(D.fair,1,o=>o[0]==nr?'#93cf66':'#67954b');fyll(D.water,1,'#3d93c9','#1d5c84',1);
  for(let i=0;i<D.tree.length;i+=3){const x=D.tree[i],y=D.tree[i+1];if(Math.abs(x-M[0])>R||Math.abs(y-M[1])>R)continue;b.fillStyle=i&1?'#2c5226':'#366030';b.beginPath();b.arc(...til(s,[x,y]),Math.max(1.1,(1.4+D.tree[i+2]*.15)*s.k),0,7);b.fill()}
  fyll(D.build,3,'#5b5550');fyll(D.green,0,o=>o==D.green[h.gi]?'#d6ffa8':'#86b565','#4f8a35',1);fyll(D.bunker,0,'#f6e7ba','#a98d50',.8);
  h.tee.forEach((t,i)=>{const p=til(s,t),r=Math.max(2.2,3*s.k);b.fillStyle=i?'#e2483d':'#ffd21f';b.strokeStyle='#0f1c14';b.lineWidth=1;b.beginPath();b.rect(p[0]-r,p[1]-r,2*r,2*r);b.fill();b.stroke()});
  // På det store kartet: avstand igjen til flagget
  if(stor&&!s.naer){b.font="600 12px 'Familjen Grotesk',sans-serif";b.textAlign='center';b.textBaseline='middle';const f=til(s,h.pin),t=h.land.length?h.land[h.land.length-1]:h.tee[0],a=til(s,t),v=Math.atan2(a[1]-f[1],a[0]-f[0]),L=Math.hypot(h.pin[0]-h.tee[0][0],h.pin[1]-h.tee[0][1]);for(const m of[50,100,150,200,250]){if(m>L-25)break;const r=m*s.k;b.strokeStyle='#ffffff8c';b.lineWidth=1;b.beginPath();b.arc(...f,r,v-.35,v+.35);b.stroke();const x=f[0]+Math.cos(v-.2)*r,y=f[1]+Math.sin(v-.2)*r;b.lineWidth=3;b.strokeStyle='#0f1c14';b.strokeText(m,x,y);b.fillStyle='#fff';b.fillText(m,x,y)}}}
/* o: D, h (hullet), nr (hull 1–9 på banen), id, p (ballen som er i tur), sikt, l (slaglengde), putt, vis (skal siktet vises),
   folk [{p,f,tur}], spor (punktene i slaget som går), stor */
return{tegn(o){const w=c.clientWidth,hh=c.clientHeight;if(!w||!hh)return;const q=Math.min(3,window.devicePixelRatio||1),pin=o.h.pin,naer=Math.hypot(o.p[0]-pin[0],o.p[1]-pin[1])<45,G_=omriss(o.D.green[o.h.gi],0),s=naer?utsnitt([...G_,o.p,pin],o.p[0]==pin[0]&&o.p[1]==pin[1]?o.h.tee[0]:o.p,pin,5,w,hh):utsnitt([...o.h.tee,...o.h.land,...G_,o.p],o.h.tee[0],pin,16,w,hh);s.naer=naer;
  const a=[o.id,w,hh,q,o.stor,...s.u,s.k,s.x,s.y,...pin].join(),n=a+[o.sikt,o.l,o.vis,o.spor?o.spor.length:0,...o.folk.map(f=>[f.p,f.f,f.tur])].join();if(n==sist)return;sist=n;if(a!=bn){bn=a;tegnBunn(s,o.D,o.h,o.nr,q,o.stor)}
  c.width=w*q;c.height=hh*q;g.drawImage(bunn,0,0);g.scale(q,q);g.lineJoin=g.lineCap='round';
  const strek=(L,f,t,d=[])=>{g.setLineDash(d);g.beginPath();L.forEach((p,i)=>g[i?'lineTo':'moveTo'](...til(s,p)));g.strokeStyle=f;g.lineWidth=t;g.stroke();g.setLineDash([])};
  if(o.vis){const e=[o.p[0]+Math.cos(o.sikt)*o.l,o.p[1]+Math.sin(o.sikt)*o.l];strek([o.p,e],'#0f1c1499',3.4);strek([o.p,e],'#fff',1.6);if(!o.putt){g.beginPath();g.arc(...til(s,e),4.5,0,7);g.strokeStyle='#0f1c1499';g.lineWidth=3.4;g.stroke();g.strokeStyle='#fff';g.lineWidth=1.8;g.stroke()}}
  if(o.spor&&o.spor.length>1){strek(o.spor,'#0f1c1499',3.4);strek(o.spor,'#f7c600',1.8)}
  const f=til(s,pin);g.strokeStyle='#0f1c14';g.lineWidth=1.6;g.beginPath();g.moveTo(...f);g.lineTo(f[0],f[1]-14);g.stroke();g.fillStyle='#d9202c';g.strokeStyle='#fff';g.lineWidth=.8;g.beginPath();g.moveTo(f[0],f[1]-14.5);g.lineTo(f[0]+10,f[1]-10.7);g.lineTo(f[0],f[1]-7);g.closePath();g.fill();g.stroke();
  [...o.folk].sort((x,y)=>x.tur-y.tur).forEach(b=>{const p=til(s,b.p),x=Math.max(5,Math.min(w-5,p[0])),y=Math.max(5,Math.min(hh-5,p[1]));g.beginPath();g.arc(x,y,b.tur?4.2:3.2,0,7);g.fillStyle=b.f;g.fill();g.strokeStyle='#0f1c14';g.lineWidth=1.6;g.stroke()})}}};
