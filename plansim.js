'use strict';
/* Shot Lab: simulerer ekte golfslag med spillerens egen spredning på kartet over banen. Ingen skjerm her, så den kan testes i node. */
(rot=>{
const ROUGH=0,FAIRWAY=1,GREEN=2,BUNKER=3,VANN=4,VEI=5,HUS=6,SKOG=7,LIE=['Rough','Fairway','Green','Bunker','Vann','Vei','Hus','Trær'];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pairs=(f,k=0)=>{const o=[];for(let i=k;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o};
/* ---------- banen som rutenett, én rute per meter ---------- */
function lagBane(D,hts){const W=D.X1-D.X0,L=D.Y1-D.Y0,G=new Uint8Array(W*L),sett=(x,y,v)=>{const i=Math.floor(x-D.X0),j=Math.floor(y-D.Y0);if(i>=0&&j>=0&&i<W&&j<L)G[j*W+i]=v};
  const fyll=(p,v)=>{let a=1e9,b=-1e9;p.forEach(q=>{a=Math.min(a,q[1]);b=Math.max(b,q[1])});for(let j=Math.max(0,Math.floor(a-D.Y0));j<=Math.min(L-1,Math.ceil(b-D.Y0));j++){const y=D.Y0+j+.5,X=[];for(let i=0,k=p.length-1;i<p.length;k=i++)if((p[i][1]>y)!=(p[k][1]>y))X.push((p[k][0]-p[i][0])*(y-p[i][1])/(p[k][1]-p[i][1])+p[i][0]);X.sort((m,n)=>m-n);for(let q=0;q+1<X.length;q+=2)for(let i=Math.max(0,Math.ceil(X[q]-D.X0-.5));i<=Math.min(W-1,Math.floor(X[q+1]-D.X0-.5));i++)G[j*W+i]=v}};
  const T=D.tree;for(let i=0;i<T.length;i+=3)if(T[i+2]>4){const r=Math.max(1.6,T[i+2]*.17);for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++)if(x*x+y*y<=r*r)sett(T[i]+x,T[i+1]+y,SKOG)}
  D.fair.forEach(f=>fyll(pairs(f,1),FAIRWAY));D.road.forEach(r=>{const p=pairs(r,2),w=r[0]/2;for(let i=0;i<p.length-1;i++){const l=dist(p[i],p[i+1]);for(let t=0;t<=l;t+=.7)for(let a=-w;a<=w;a+=.7){const c=(p[i+1][0]-p[i][0])/l,s=(p[i+1][1]-p[i][1])/l;sett(p[i][0]+c*t-s*a,p[i][1]+s*t+c*a,VEI)}}});
  D.build.forEach(b=>fyll(pairs(b,3),HUS));D.green.forEach(f=>fyll(pairs(f),GREEN));D.water.forEach(f=>fyll(pairs(f,1),VANN));D.bunker.forEach(f=>fyll(pairs(f),BUNKER));
  const lie=(x,y)=>{const i=Math.floor(x-D.X0),j=Math.floor(y-D.Y0);return i<0||j<0||i>=W||j>=L?ROUGH:G[j*W+i]};
  const hoyde=(x,y)=>{const u=Math.max(0,Math.min(D.nx-1.001,(x-D.X0)/2)),v=Math.max(0,Math.min(D.ny-1.001,(D.Y1-y)/2)),i=u|0,j=v|0,a=u-i,b=v-j,o=j*D.nx+i;return(hts[o]*(1-a)+hts[o+1]*a)*(1-b)+(hts[o+D.nx]*(1-a)+hts[o+D.nx+1]*a)*b};
  return{D,lie,hoyde,G,W,L}}
/* ---------- spilleren ---------- */
// Rull og høyde på ballbanen per kølletype. Lengden spilleren oppgir, er hele slaget med rull på fairway.
const TYPE=n=>{const s=n.toLowerCase();if(/driver/.test(s))return{rull:.1,apex:.115,v:1.06};if(/wood|tre/.test(s))return{rull:.085,apex:.12,v:1.02};if(/hyb/.test(s))return{rull:.065,apex:.14,v:.98};const m=/(\d)/.exec(s);if(m){const i=+m[1];return{rull:Math.max(.02,.1-i*.0095),apex:.1+i*.016,v:.95}}return{rull:.012,apex:/lw|lob/.test(s)?.34:/sw|sand/.test(s)?.3:.26,v:.92}};
/* Utgangspunkt ut fra hcp. Kalibrert mot tall fra Arccos om hvor langt unna amatører treffer greenen halvparten av gangene, og hvor ofte de redder par rundt greenen.
   Egne målte slag tar gradvis over: ti slag med en kølle teller like mye som utgangspunktet. */
function spiller({hcp=20,koller,slag=[],skjev=0}){const h=Math.max(-4,Math.min(45,hcp)),sdA=(4.3+.15*h)*Math.PI/180,sdD=.056+.0017*h,mis=Math.max(.02,.04+.0052*h);
  return{hcp:h,mis,koller:koller.filter(k=>k[1]>0).map(k=>{const t=TYPE(k[0]),S=slag.filter(s=>s.k==k[0]&&s.l>k[1]*.3&&s.l<k[1]*1.5),n=S.length,v=n/(n+10);let len=k[1],a=sdA*t.v,d=sdD,b=skjev*sdA*.55;
    if(n>=3){const g=S.filter(s=>s.l>k[1]*.78),m=g.length?g.reduce((x,s)=>x+s.l,0)/g.length:len,vin=S.map(s=>Math.atan2(s.s,s.l)),mv=vin.reduce((x,y)=>x+y,0)/n,sv=Math.sqrt(vin.reduce((x,y)=>x+(y-mv)**2,0)/Math.max(1,n-1)),sl=g.length>1?Math.sqrt(g.reduce((x,s)=>x+(s.l/m-1)**2,0)/(g.length-1)):d;len=len*(1-v)+m*v;a=Math.sqrt(a*a*(1-v)+sv*sv*v);d=Math.sqrt(d*d*(1-v)+sl*sl*v);b=b*(1-v)-mv*v}
    return{n:k[0],driver:/driver/i.test(k[0]),len,sdA:a,sdD:d,bias:b,rull:t.rull,apex:t.apex,maalt:n}}).sort((x,y)=>y.len-x.len)}}
/* ---------- forventet antall slag fra et sted ---------- */
const putt=(d,h)=>{const d50=2.6-.042*Math.max(0,h),p1=1/(1+(Math.max(.15,d)/d50)**1.75),p3=Math.min(.55,Math.max(0,d-2.5)*.0105*(1+Math.max(0,h)/14));return 2-p1+p3};
const reddet=h=>Math.max(.12,.535-.0125*h),sand=h=>Math.max(.05,.275-.0098*h);
function naerspill(d,l,h){const f=Math.min(1,d/45),g=Math.max(0,h);if(l==BUNKER)return 3-sand(g)+.12+.011*g+.25*f;return 3-reddet(g)+.04+.006*g+(f-.3)*.28*(1+g/30)+(l==SKOG?.45:l==ROUGH?.07:l==VEI?.12:0)}
// Tabell E[underlag][avstand/5], regnet bakfra: beste kølle, snitt over spredningen
function tabell(S){const N=125,F=new Float64Array(N),R=new Float64Array(N),h=S.hcp,Z=[];for(let i=0;i<48;i++){const u=(i+.5)/48,a=Math.sqrt(-2*Math.log(1-u*.999)),b=2*Math.PI*((i*.61803)%1);Z.push([a*Math.cos(b),a*Math.sin(b),(i*.7549)%1])}
  const slaa=(E,d)=>{const x=Math.max(0,Math.min(N-1.001,d/5)),i=x|0;return E[i]+(E[i+1]-E[i])*(x-i)};
  for(let i=0;i<N;i++){const d=i*5;if(d<=40){F[i]=d<10?putt(Math.max(1,d*.8),h)+.2:naerspill(d,FAIRWAY,h);R[i]=d<10?F[i]+.15:naerspill(d,ROUGH,h);continue}
    for(const[E,r]of[[F,false],[R,true]]){let best=99;for(const k of S.koller){if(k.driver&&S.koller.length>1)continue;let L=k.len*(r?k.len>150?.8:.92:1);if(L>d+6){if(d<L*(k.len>105?.84:.4))continue;L=d}if(L<d*.3&&k!=S.koller[S.koller[0].driver&&S.koller[1]?1:0])continue;let s=0;for(const z of Z){const m=z[2]<S.mis*(r?1.5:1)?.35+z[2]*7%.5:1+z[0]*k.sdD*(r?1.5:1),a=z[1]*k.sdA*(r?1.2:1),x=L*m*Math.cos(a),y=L*m*Math.sin(a),q=Math.hypot(d-x,y);s+=q<11.5?putt(q,h):q<=40?naerspill(q,Math.abs(y)<13?FAIRWAY:ROUGH,h):Math.min(slaa(Math.abs(y)<16?F:R,Math.min(q,d-5)),99)}best=Math.min(best,1+s/Z.length)}E[i]=best+(r?.03:0)}}
  return(d,l)=>l==GREEN&&d<45?putt(d,h):d<=40&&(d>=10||l==BUNKER||l==SKOG)?naerspill(d,l,h):l==FAIRWAY||l==VEI?slaa(F,d)+(l==VEI?.1:0):slaa(R,d)+(l==BUNKER?.22+.004*Math.max(0,h):l==SKOG?.42:l==HUS?.5:0)}
/* ---------- selve slaget ---------- */
const terning=s=>()=>((s=(s*16807)%2147483647)-1)/2147483646;
let NORM=null;function normal(n){if(NORM&&NORM.length>=n*4)return NORM;const r=terning(48271),o=new Float32Array(Math.max(n,1000)*4);for(let i=0;i<o.length;i+=4){const a=Math.sqrt(-2*Math.log(1-r()*.99999)),b=6.2831853*r();o[i]=a*Math.cos(b);o[i+1]=a*Math.sin(b);o[i+2]=r();o[i+3]=r()}return NORM=o}
/* o: {bane,S,E,fra,mot,k (kølle),pin,vaer:{v:[vx,vy] m/s, t: grader},n, skala}. mot er punktet spilleren sikter på. Returnerer endepunkter og snitt. */
function slag(o){const{bane,S,E,fra,k,pin}=o,n=o.n||1000,Z=normal(n),B=bane,u=B.lie(...fra),tee=o.tee,rg=!tee&&(u==ROUGH||u==SKOG),bu=!tee&&u==BUNKER,V=o.vaer&&o.vaer.v||[0,0],T=o.vaer&&o.vaer.t!==undefined?o.vaer.t:18,A=Math.atan2(o.mot[1]-fra[1],o.mot[0]-fra[0]),sk=o.skala||1;
  const base=k.len*sk*(rg?k.len>150?.8:.92:bu?k.len>120?.72:.85:1)*(1-.0015*(18-T)),sdD=k.sdD*(rg||bu?1.5:1)*(sk<1?1.15:1),sdA=k.sdA*(rg||bu?1.2:1),mis=S.mis*(rg||bu?1.5:1),h0=B.hoyde(...fra),ut=new Float32Array(n*2),L=new Uint8Array(n),tel=new Array(8).fill(0);let sum=0,sumd=0,straff=0;
  const TR=o.traer||traer(bane,fra,A,base*1.25),ap=k.apex*(sk<1?1:1);
  for(let i=0;i<n;i++){const z1=Z[i*4],z2=Z[i*4+1],r1=Z[i*4+2],r2=Z[i*4+3],bom=r1<mis;let d=base*(bom?.35+r2*.5:Math.max(.5,1+z1*sdD)),a=A+k.bias+z2*sdA*(bom?1.3:1);const c=Math.cos(a),s=Math.sin(a),g=.75+r2*.5,med=(V[0]*c+V[1]*s)*g,side=(-V[0]*s+V[1]*c)*g,w=bom?.4:1;d*=1+(med>0?.011:.022)*med*w;let carry=d*(1-k.rull*(bom?2.5:1));const av=side*.0155*carry*w;
    let x=fra[0]+c*carry-s*av,y=fra[1]+s*carry+c*av;const dh=B.hoyde(x,y)-h0;carry=Math.max(3,carry-dh*(k.apex>.2?.75:1));x=fra[0]+c*carry-s*av;y=fra[1]+s*carry+c*av;
    // trær: ballen stopper oftest, men slipper gjennom av og til
    const top=(bom?.25:1)*ap*carry;let truffet=false;for(let q=0;q<TR.length;q+=3){const tx=TR[q]-fra[0],ty=TR[q+1]-fra[1],l=tx*c+ty*s;if(l<4||l>carry)continue;const f=l/carry,p=ty*c-tx*s-av*f*f,H=TR[q+2],rad=H*.17;if(p>rad||p<-rad)continue;const hh=4*top*f*(1-f)+(dh*f);if(hh<H*(1.02-Math.abs(p)/H*2)&&hh>H*.12&&((z1*7.3+q*.37+r2)%1+1)%1<.72){const e=l+r2*9;x=fra[0]+c*e-s*(p+av*f*f+(r1-.5)*7);y=fra[1]+s*e+c*(p+av*f*f+(r1-.5)*7);truffet=true;break}}
    let l=B.lie(x,y),str=0;
    if(!truffet&&l!=VANN&&l!=BUNKER&&l!=HUS){const rull=d*k.rull*(bom?2:1)*(l==FAIRWAY||l==VEI?1:l==GREEN?.75:.4)*(.6+r1*.8),m=Math.ceil(rull/2);for(let j=1;j<=m;j++){const nx=x+c*rull/m,ny=y+s*rull/m,e=B.lie(nx,ny);x=nx;y=ny;l=e;if(e==VANN||e==BUNKER)break}}
    if(l==VANN){str=1;straff++;tel[VANN]++;let e=0;const dx=x-fra[0],dy=y-fra[1],D=Math.hypot(dx,dy)||1;while(e<D&&B.lie(x-dx/D*e,y-dy/D*e)==VANN)e+=2;e+=3;ut[i*2]=x;ut[i*2+1]=y;L[i]=VANN;const qx=x-dx/D*e,qy=y-dy/D*e,q=Math.hypot(pin[0]-qx,pin[1]-qy);sum+=2+E(q,ROUGH);sumd+=q;continue}
    tel[l]++;ut[i*2]=x;ut[i*2+1]=y;L[i]=l;const q=Math.hypot(pin[0]-x,pin[1]-y);sum+=1+E(q,l);sumd+=q}
  return{ut,L,n,e:sum/n,tel:tel.map(t=>t/n),rest:sumd/n}}
function traer(bane,fra,A,R){const T=bane.D.tree,c=Math.cos(A),s=Math.sin(A),o=[];for(let i=0;i<T.length;i+=3){if(T[i+2]<3)continue;const x=T[i]-fra[0],y=T[i+1]-fra[1],l=x*c+y*s;if(l<3||l>R)continue;if(Math.abs(y*c-x*s)<12+l*.45)o.push(T[i],T[i+1],T[i+2])}return o}
/* Beste valg: prøver alle køller i mange retninger, og regner grundigere på de beste */
function beste(o){const{S,fra,pin}=o,d=dist(fra,pin),A=Math.atan2(pin[1]-fra[1],pin[0]-fra[0]),K=[],lengst=S.koller[0].len;for(const k of S.koller){if(k.driver&&!o.tee&&S.koller.length>1)continue;if(d<k.len*(k.len<=105?.4:.84))continue;if(k.len<=d*1.12||d>lengst*1.4){if(k.len>=Math.min(d,lengst)*.45||k==S.koller[0]||k==S.koller[1])K.push([k,1])}if(d<k.len*.97&&d>k.len*(k.len<=105?.4:.84))K.push([k,d/k.len])}
  if(!K.length)K.push([S.koller[S.koller.length-1],Math.min(1,d/S.koller[S.koller.length-1].len)]);const TR=traer(o.bane,fra,A,lengst*1.3),bred=d>lengst*1.05?.62:.24,steg=d>lengst*1.05?.035:.02,C=[];
  for(const[k,sk]of K)for(let a=-bred;a<=bred+1e-6;a+=steg){const m=k.len*sk,mot=[fra[0]+Math.cos(A+a)*m,fra[1]+Math.sin(A+a)*m];if(o.linje&&Math.abs(a)>.03&&naer(o.linje,mot)>27)continue;C.push({k,skala:sk,a,mot,e:slag({...o,k,skala:sk,mot,n:90,traer:TR}).e})}
  C.sort((x,y)=>x.e-y.e);const per=new Map();for(const c of C){const l=per.get(c.k.n)||[];if(l.length<3){l.push(c);per.set(c.k.n,l)}}const F=[];for(const l of per.values()){let b=null;for(const c of l)for(const da of[-steg/2,0,steg/2]){const m=c.k.len*c.skala,a=c.a+da,mot=[fra[0]+Math.cos(A+a)*m,fra[1]+Math.sin(A+a)*m],r=slag({...o,k:c.k,skala:c.skala,mot,n:400,traer:TR});if(!b||r.e<b.e)b={k:c.k,skala:c.skala,a,mot,e:r.e,tel:r.tel,rest:r.rest}}F.push(b)}
  // er to valg omtrent like gode, foretrekkes det som sjeldnest havner i trøbbel
  F.sort((x,y)=>x.e-y.e);const fare=x=>x.tel[VANN]*2+x.tel[BUNKER]+x.tel[SKOG],l=F.filter(x=>x.e<F[0].e+.035).sort((x,y)=>fare(x)-fare(y))[0];return[l,...F.filter(x=>x!=l)]}
const naer=(P,q)=>{let b=1e9;for(let i=0;i<P.length-1;i++){const dx=P[i+1][0]-P[i][0],dy=P[i+1][1]-P[i][1],t=Math.max(0,Math.min(1,((q[0]-P[i][0])*dx+(q[1]-P[i][1])*dy)/(dx*dx+dy*dy||1)));b=Math.min(b,Math.hypot(q[0]-P[i][0]-dx*t,q[1]-P[i][1]-dy*t))}return b};
// Et vanlig sted å havne: punktet nærmest midten av slagene som ikke gikk i vann eller trær
function typisk(r){const X=[],Y=[];for(let i=0;i<r.n;i++)if(r.L[i]!=VANN&&r.L[i]!=SKOG&&r.L[i]!=HUS){X.push(r.ut[i*2]);Y.push(r.ut[i*2+1])}if(!X.length)return[r.ut[0],r.ut[1]];const m=a=>[...a].sort((p,q)=>p-q)[a.length>>1],x=m(X),y=m(Y);let b=0,bd=1e9;X.forEach((v,i)=>{const d=Math.hypot(v-x,Y[i]-y);if(d<bd){bd=d;b=i}});return[X[b],Y[b]]}
function plan(o){const P=[];let fra=o.fra;for(let i=0;i<6;i++){const d=dist(fra,o.pin),l=o.bane.lie(...fra);if(i&&(l==GREEN&&d<45||d<28))break;const L=beste({...o,fra,tee:i==0}),b=L[0],r=slag({...o,fra,tee:i==0,k:b.k,skala:b.skala,mot:b.mot,n:1000});P.push({fra,...b,e:r.e,tel:r.tel,alle:L.slice(0,4)});fra=typisk(r)}return P}
rot.PlanSim={LIE,ROUGH,FAIRWAY,GREEN,BUNKER,VANN,VEI,HUS,SKOG,lagBane,spiller,tabell,slag,beste,typisk,plan,putt,dist};
})(typeof window=='undefined'?globalThis:window);
