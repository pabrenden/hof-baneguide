'use strict';
/* Høyder på banen. Hele banen har ett punkt annenhver meter (bane.json). Greenene har i tillegg ett punkt hver halvmeter (hoyder.json),
   snitt av Kartverkets laserskanninger fra 2016 og 2021. Flettene går i ett med terrenget rundt. */
(rot=>{
const tri=(A,nx,ny,u,v)=>{u=Math.max(0,Math.min(nx-1.001,u));v=Math.max(0,Math.min(ny-1.001,v));const i=u|0,j=v|0,a=u-i,b=v-j,o=j*nx+i,p=A[o],q=A[o+1],r=A[o+nx],s=A[o+nx+1];return a+b<1?p+a*(q-p)+b*(r-p):s+(1-a)*(r-s)+(1-b)*(q-s)};
function lag(D,hts,J){const grov=(x,y)=>tri(hts,D.nx,D.ny,(x-D.X0)/2,(D.Y1-y)/2);D.fin=[];D.finR=null;
  if(J&&J.v==1){const R=new Uint8Array(D.nx*D.ny);const ny0=(D.Y1-430)/2;J.p.forEach((p0,n)=>{const p={...p0,j:p0.j+ny0};const b=atob(p.z),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const d=new Int16Array(u.buffer),z=new Float32Array(d.length);for(let j=0;j<p.ny;j++)for(let i=0;i<p.nx;i++)z[j*p.nx+i]=grov(D.X0+p.i*2+i/2,D.Y1-p.j*2-j/2)+d[j*p.nx+i]/1000;
    for(let j=0;j<(p.ny-1)/4;j++)for(let i=0;i<(p.nx-1)/4;i++)R[(p.j+j)*D.nx+p.i+i]=n+1;D.fin.push({i:p.i,j:p.j,nx:p.nx,ny:p.ny,z})});D.finR=R}
  return(x,y)=>{const u=(x-D.X0)/2,v=(D.Y1-y)/2;if(D.finR&&u>=0&&v>=0&&u<D.nx&&v<D.ny){const n=D.finR[(v|0)*D.nx+(u|0)];if(n){const p=D.fin[n-1];return tri(p.z,p.nx,p.ny,(u-p.i)*4,(v-p.j)*4)}}return tri(hts,D.nx,D.ny,u,v)}}
/* Flaggplass på greenen: f = -1 foran, 0 midt, 1 bak. Ingen setter hullet i en bratt kant, så flates mulig plass i nærheten brukes. */
function flagg(h,poly,z,f=0){const P=[];for(let i=0;i<poly.length;i+=2)P.push([poly[i],poly[i+1]]);const kant=(x,y)=>{let c=false,m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t));if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c?m:-m};
  const fall=(x,y)=>{let m=0;for(const[a,b]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]])m=Math.max(m,Math.hypot(z(x+a+.5,y+b)-z(x+a-.5,y+b),z(x+a,y+b+.5)-z(x+a,y+b-.5)));return m},c=h.midt||h.pin;if(!f&&fall(...c)<.052)return[...c];
  const v=h.land[h.land.length-1]||h.tee[0],l=Math.hypot(c[0]-v[0],c[1]-v[1]),u=[(c[0]-v[0])/l,(c[1]-v[1])/l];let k=0;if(f)while(k<30&&kant(c[0]+u[0]*f*(k+.5),c[1]+u[1]*f*(k+.5))>3.2)k+=.5;const m=[c[0]+u[0]*f*k,c[1]+u[1]*f*k];let b=null,bs=1e9;
  for(let x=-14;x<=14;x+=.5)for(let y=-14;y<=14;y+=.5){const e=kant(m[0]+x,m[1]+y);if(e<3)continue;const q=fall(m[0]+x,m[1]+y),s=Math.hypot(x,y)+Math.max(0,q-.032)*900;if(s<bs){bs=s;b=[m[0]+x,m[1]+y]}}return b?b.map(q=>+q.toFixed(1)):[...c]}
/* Nytt flagg for en dag eller uke. Alle får samme plass, fordi den bare avhenger av navnet på dagen eller uka (k) og greenen.
   Hver mulig plass får et tall, og den høyeste vinner. Da spiller små regneforskjeller mellom telefoner ingen rolle. */
function flaggFor(h,poly,z,k,kast,del){const P=[];for(let i=0;i<poly.length;i+=2)P.push([poly[i],poly[i+1]]);const kant=(x,y)=>{let c=false,m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t));if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c?m:-m},X=P.map(p=>p[0]),Y=P.map(p=>p[1]);
  const fall=(x,y)=>{let m=0;for(const[a,b]of[[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]])m=Math.max(m,Math.hypot(z(x+a+.4,y+b)-z(x+a-.4,y+b),z(x+a,y+b+.4)-z(x+a,y+b-.4))/.8);return m};
  // Annenhver gang i hver sin halvdel av greenen, delt på tvers av den lengste retningen, så flagget alltid flyttes
  let A=[1,0],mx=0;for(const a of[[1,0],[.7071,.7071],[0,1],[-.7071,.7071]]){const q=P.map(p=>p[0]*a[0]+p[1]*a[1]),l=Math.max(...q)-Math.min(...q);if(l>mx+.5){mx=l;A=a}}const q0=P.map(p=>p[0]*A[0]+p[1]*A[1]),mid=(Math.max(...q0)+Math.min(...q0))/2;
  for(const[e,f,u]of[[3.2,.036,2],[2.6,.045,1.5],[2,.06,1.5],[2,.08,0]]){let b=null,s=-1;for(let x=Math.ceil(Math.min(...X));x<=Math.max(...X);x++)for(let y=Math.ceil(Math.min(...Y));y<=Math.max(...Y);y++){const v=kast(k+':'+h.gi+':'+x+':'+y);if(v<=s||u&&((x*A[0]+y*A[1]-mid)*(del?1:-1)<u)||kant(x,y)<e||fall(x,y)>f)continue;s=v;b=[x,y]}if(b)return b}return[...h.pin]}
// Finner man ikke de fine høydene, virker alt som før med de grove
const hent=async()=>{try{const r=await fetch('hoyder.json');return r.ok?await r.json():null}catch(e){return null}};
rot.HofHoyde={lag,hent,flagg,flaggFor};
})(typeof window=='undefined'?globalThis:window);
