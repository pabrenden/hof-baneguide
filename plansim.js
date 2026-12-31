'use strict';
/* Shot Lab: simulerer ekte golfslag med spillerens egen spredning på kartet over banen. Ingen skjerm her, så den kan testes i node. */
(rot=>{
const ROUGH=0,FAIRWAY=1,GREEN=2,BUNKER=3,VANN=4,VEI=5,HUS=6,SKOG=7,LIE=['Rough','Fairway','Green','Bunker','Vann','Vei','Hus','Trær'];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pairs=(f,k=0)=>{const o=[];for(let i=k;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o};
/* ---------- banen som rutenett, én rute per meter ---------- */
function lagBane(D,hts,z){const W=D.X1-D.X0,L=D.Y1-D.Y0,G=new Uint8Array(W*L),sett=(x,y,v)=>{const i=Math.floor(x-D.X0),j=Math.floor(y-D.Y0);if(i>=0&&j>=0&&i<W&&j<L)G[j*W+i]=v};
  const fyll=(p,v)=>{let a=1e9,b=-1e9;p.forEach(q=>{a=Math.min(a,q[1]);b=Math.max(b,q[1])});for(let j=Math.max(0,Math.floor(a-D.Y0));j<=Math.min(L-1,Math.ceil(b-D.Y0));j++){const y=D.Y0+j+.5,X=[];for(let i=0,k=p.length-1;i<p.length;k=i++)if((p[i][1]>y)!=(p[k][1]>y))X.push((p[k][0]-p[i][0])*(y-p[i][1])/(p[k][1]-p[i][1])+p[i][0]);X.sort((m,n)=>m-n);for(let q=0;q+1<X.length;q+=2)for(let i=Math.max(0,Math.ceil(X[q]-D.X0-.5));i<=Math.min(W-1,Math.floor(X[q+1]-D.X0-.5));i++)G[j*W+i]=v}};
  const T=D.tree;for(let i=0;i<T.length;i+=3)if(T[i+2]>4){const r=Math.max(1.6,T[i+2]*.17);for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++)if(x*x+y*y<=r*r)sett(T[i]+x,T[i+1]+y,SKOG)}
  D.fair.forEach(f=>fyll(pairs(f,1),FAIRWAY));D.road.forEach(r=>{const p=pairs(r,2),w=r[0]/2;for(let i=0;i<p.length-1;i++){const l=dist(p[i],p[i+1]);for(let t=0;t<=l;t+=.7)for(let a=-w;a<=w;a+=.7){const c=(p[i+1][0]-p[i][0])/l,s=(p[i+1][1]-p[i][1])/l;sett(p[i][0]+c*t-s*a,p[i][1]+s*t+c*a,VEI)}}});
  D.build.forEach(b=>fyll(pairs(b,3),HUS));D.green.forEach(f=>fyll(pairs(f),GREEN));D.water.forEach(f=>fyll(pairs(f,1),VANN));D.bunker.forEach(f=>fyll(pairs(f),BUNKER));
  const lie=(x,y)=>{const i=Math.floor(x-D.X0),j=Math.floor(y-D.Y0);return i<0||j<0||i>=W||j>=L?ROUGH:G[j*W+i]};
  const hoyde=z||rot.GolfHoyde.lag(D,hts,null),FX=new Float32Array(D.nx*D.ny),FY=new Float32Array(D.nx*D.ny);for(let j=1;j<D.ny-1;j++)for(let i=1;i<D.nx-1;i++){const o=j*D.nx+i;FX[o]=(hts[o+1]-hts[o-1])/4;FY[o]=(hts[o-D.nx]-hts[o+D.nx])/4}
  // fall i terrenget, [mot x, mot y]
  const fall=(x,y)=>{const i=Math.max(0,Math.min(D.nx-1,Math.round((x-D.X0)/2))),j=Math.max(0,Math.min(D.ny-1,Math.round((D.Y1-y)/2))),o=j*D.nx+i;return[FX[o],FY[o]]};
  return{D,lie,hoyde,fall,G,W,L}}
// Skrått underlag der ballen ligger: [oppover i slagretningen, oppover mot venstre]
const leie=(B,f,A)=>{const g=[(B.hoyde(f[0]+1,f[1])-B.hoyde(f[0]-1,f[1]))/2,(B.hoyde(f[0],f[1]+1)-B.hoyde(f[0],f[1]-1))/2],c=Math.cos(A),s=Math.sin(A),m=v=>Math.max(-.2,Math.min(.2,v));return[m(g[0]*c+g[1]*s),m(-g[0]*s+g[1]*c)]};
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
/* ---------- putting med fall ----------
   Fra hver meter på greenen: spilleren leser linja, bommer litt på retning, fart og lesing, og ballen ruller etter det målte fallet.
   Svaret er hvor mange flere eller færre putter det gir enn samme lengde på flat green. */
const MU=.066,G9=9.81,RU=5/7,PZ=[];for(let i=0;i<22;i++){const u=(i+.5)/22,a=Math.sqrt(-2*Math.log(1-u*.995)),b=6.2831853*((i*.61803)%1),t=(i*.7549+.37)%1;PZ.push([a*Math.cos(b),a*Math.sin(b),Math.sqrt(2)*(t<.5?-Math.sqrt(-Math.log(1-(1-2*t)*.99)):Math.sqrt(-Math.log(1-(2*t-1)*.99)))*.75])}
function rull(gx,gy,x,y,vx,vy,pin,hull){let mx=0,md=1e9;const dt=.05;for(let n=0;n<400;n++){const v=Math.hypot(vx,vy),dx=pin[0]-x,dy=pin[1]-y,d=Math.hypot(dx,dy);if(d<md){md=d;mx=(vx*dy-vy*dx)/(v||1)}
    if(hull&&v>.02){const t=(dx*vx+dy*vy)/(v*v);if(t>=0&&t<=dt&&Math.abs(vx*dy-vy*dx)/v<.054*Math.max(.25,1-v*v/2.9))return[0,0,1,0]}
    const a=gx(x,y),b=gy(x,y),br=MU*G9/(v||1),ax=-G9*RU*a,ay=-G9*RU*b;if(v<.06&&Math.hypot(ax,ay)<=MU*G9*1.1)break;const nx=vx+(ax-br*vx)*dt,ny=vy+(ay-br*vy)*dt;x+=(vx+nx)/2*dt;y+=(vy+ny)/2*dt;if(nx*vx+ny*vy<=0&&Math.hypot(ax,ay)<=MU*G9*1.1)break;vx=nx;vy=ny}return[x,y,0,mx]}
function puttVerdi(gx,gy,dz,x,y,pin,h){const d=dist([x,y],pin),A=Math.atan2(pin[1]-y,pin[0]-x),g=Math.max(0,h),v0=Math.sqrt(Math.max(.12,2*G9*(MU*(d+.3)+RU*dz)));let a=A;for(let n=0;n<5;n++){const r=rull(gx,gy,x,y,v0*Math.cos(a),v0*Math.sin(a),pin,false);if(Math.abs(r[3])<.015)break;a+=Math.max(-.5,Math.min(.5,Math.atan2(r[3],d)*.85))}
  const kurve=a-A,sa=.0225+.0006*g,sv=.05+.0016*g,sl=.2+.006*g,vf=Math.sqrt(2*G9*MU*(d+.3)),sf=Math.hypot(sv*vf,G9*RU*dz*(.27+.005*g)/v0);let e=0; // farten bommer etter avstanden og etter hvor godt høydeforskjellen leses. Det slår hardest ut nedover
  for(const z of PZ){const b=a+z[0]*sa+z[2]*sl*kurve,v=Math.max(.3,v0+z[1]*sf),r=rull(gx,gy,x,y,v*Math.cos(b),v*Math.sin(b),pin,true);if(r[2])e+=1;else{const q=Math.hypot(r[0]-pin[0],r[1]-pin[1]);e+=1+putt(q,h)}}return{e:e/PZ.length,kurve}}
const GL=new Map();function green(B,pin,h){const n=pin.join()+'|'+Math.round(h);if(!GL.has(n)){if(GL.size>40)GL.clear();GL.set(n,lagGreen(B,pin,h))}return GL.get(n)}
function lagGreen(B,pin,h){const R=26,N=R*2+1,x0=pin[0]-R,y0=pin[1]-R,M=(R+4)*4+1,X=pin[0]-R-4,Y=pin[1]-R-4,Z=new Float32Array(M*M),GX=new Float32Array(M*M),GY=new Float32Array(M*M);for(let j=0;j<M;j++)for(let i=0;i<M;i++)Z[j*M+i]=B.hoyde(X+i/2,Y+j/2);for(let j=0;j<M;j++)for(let i=0;i<M;i++){const o=j*M+i;GX[o]=Z[j*M+Math.min(M-1,i+1)]-Z[j*M+Math.max(0,i-1)];GY[o]=Z[Math.min(M-1,j+1)*M+i]-Z[Math.max(0,j-1)*M+i]}
  const at=T=>(x,y)=>{const i=Math.max(0,Math.min(M-1,Math.round((x-X)*2))),j=Math.max(0,Math.min(M-1,Math.round((y-Y)*2)));return T[j*M+i]},gx=at(GX),gy=at(GY),nul=()=>0,F=[];const flat=d=>{const k=Math.max(1,Math.round(d*2));return F[k]??(F[k]=puttVerdi(nul,nul,0,-k/2,0,[0,0],h).e)},zp=B.hoyde(...pin),E=new Float32Array(N*N).fill(NaN);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=x0+i,y=y0+j;let paa=false;for(const[a,b]of[[0,0],[.9,0],[-.9,0],[0,.9],[0,-.9]])if(B.lie(x+a,y+b)==GREEN)paa=true;if(!paa)continue;const d=Math.hypot(x-pin[0],y-pin[1]);E[j*N+i]=d<.6?0:Math.max(-.2,Math.min(1.3,puttVerdi(gx,gy,zp-B.hoyde(x,y),x,y,pin,h).e-flat(d)))}
  const ekstra=(x,y)=>{const u=x-x0,v=y-y0;if(u<0||v<0||u>=N-1||v>=N-1)return 0;const i=u|0,j=v|0,a=u-i,b=v-j;let s=0,w=0;for(const[p,q,k]of[[i,j,(1-a)*(1-b)],[i+1,j,a*(1-b)],[i,j+1,(1-a)*b],[i+1,j+1,a*b]]){const e=E[q*N+p];if(e==e){s+=e*k;w+=k}}return w?s/w:0};
  // Lite green å spille på: ligger ballen utenfor greenen på samme side som flagget, er innspillet vanskeligere
  const KA=[];for(let i=0;i<48;i++){let d=0;while(d<30&&B.lie(pin[0]+Math.cos(i*.1309)*d,pin[1]+Math.sin(i*.1309)*d)==GREEN)d+=.5;KA.push(d)}
  const kort=(x,y)=>{const k=(Math.round(Math.atan2(y-pin[1],x-pin[0])/.1309)+48)%48,z=B.hoyde(x,y)-zp;return Math.max(-.12,Math.min(.4,(8-KA[k])*.035+Math.max(-1.5,Math.min(1.5,z))*.05))};
  return{ekstra,kort,gx,gy,pin,snitt:(x,y)=>putt(dist([x,y],pin),h)+ekstra(x,y)}}
/* ---------- selve slaget ---------- */
const terning=s=>()=>((s=(s*16807)%2147483647)-1)/2147483646;
let NORM=null;function normal(n){if(NORM&&NORM.length>=n*4)return NORM;const r=terning(48271),o=new Float32Array(Math.max(n,1000)*4);for(let i=0;i<o.length;i+=4){const a=Math.sqrt(-2*Math.log(1-r()*.99999)),b=6.2831853*r();o[i]=a*Math.cos(b);o[i+1]=a*Math.sin(b);o[i+2]=r();o[i+3]=r()}return NORM=o}
/* o: {bane,S,E,fra,mot,k (kølle),pin,vaer:{v:[vx,vy] m/s, t: grader},n, skala}. mot er punktet spilleren sikter på. Returnerer endepunkter og snitt. */
function slag(o){const{bane,S,E,fra,k,pin}=o,n=o.n||1000,Z=normal(n),B=bane,u=B.lie(...fra),tee=o.tee,rg=!tee&&(u==ROUGH||u==SKOG),bu=!tee&&u==BUNKER,V=o.vaer&&o.vaer.v||[0,0],T=o.vaer&&o.vaer.t!==undefined?o.vaer.t:18,A=Math.atan2(o.mot[1]-fra[1],o.mot[0]-fra[0]),sk=o.skala||1;
  const base=k.len*sk*(rg?k.len>150?.8:.92:bu?k.len>120?.72:.85:1)*(1-.0015*(18-T)),sdD0=k.sdD*(rg||bu?1.5:1)*(sk<1?1.15:1),sdA0=k.sdA*(rg||bu?1.2:1),mis=S.mis*(rg||bu?1.5:1),h0=B.hoyde(...fra),LE=tee||u==GREEN?[0,0]:leie(B,fra,A),loft=(12+60*Math.max(0,1-k.len/S.koller[0].len))*Math.PI/180,LL=1-.8*LE[0],LA=-Math.tan(loft)*LE[1]*.8,LS=1+2.5*Math.hypot(...LE),GR=o.green,ut=new Float32Array(n*2),L=new Uint8Array(n),tel=new Array(8).fill(0);let sum=0,sumd=0,straff=0;
  const sdD=sdD0*LS,sdA=sdA0*LS,basis=base*LL,TR=o.traer||traer(bane,fra,A,base*1.25),ap=k.apex*(sk<1?1:1);
  for(let i=0;i<n;i++){const z1=Z[i*4],z2=Z[i*4+1],r1=Z[i*4+2],r2=Z[i*4+3],bom=r1<mis;let d=basis*(bom?.35+r2*.5:Math.max(.5,1+z1*sdD)),a=A+LA+k.bias+z2*sdA*(bom?1.3:1);const c=Math.cos(a),s=Math.sin(a),g=.75+r2*.5,med=(V[0]*c+V[1]*s)*g,side=(-V[0]*s+V[1]*c)*g,w=bom?.4:1;d*=1+(med>0?.011:.022)*med*w;let carry=d*(1-k.rull*(bom?2.5:1));const av=side*.0155*carry*w;
    let x=fra[0]+c*carry-s*av,y=fra[1]+s*carry+c*av;const dh=B.hoyde(x,y)-h0;carry=Math.max(3,carry-dh*(k.apex>.2?.75:1));x=fra[0]+c*carry-s*av;y=fra[1]+s*carry+c*av;
    // trær: ballen stopper oftest, men slipper gjennom av og til
    const top=(bom?.25:1)*ap*carry;let truffet=false;for(let q=0;q<TR.length;q+=3){const tx=TR[q]-fra[0],ty=TR[q+1]-fra[1],l=tx*c+ty*s;if(l<4||l>carry)continue;const f=l/carry,p=ty*c-tx*s-av*f*f,H=TR[q+2],rad=H*.17;if(p>rad||p<-rad)continue;const hh=4*top*f*(1-f)+(dh*f);if(hh<H*(1.02-Math.abs(p)/H*2)&&hh>H*.12&&((z1*7.3+q*.37+r2)%1+1)%1<.72){const e=l+r2*9;x=fra[0]+c*e-s*(p+av*f*f+(r1-.5)*7);y=fra[1]+s*e+c*(p+av*f*f+(r1-.5)*7);truffet=true;break}}
    let l=B.lie(x,y),str=0;
    if(!truffet&&l!=VANN&&l!=BUNKER&&l!=HUS){const rull=d*k.rull*(bom?2:1)*(l==FAIRWAY||l==VEI?1:l==GREEN?.75:.4)*(.6+r1*.8),MR=l==GREEN?.1:l==FAIRWAY||l==VEI?.17:.4;let igjen=rull,cx=c,cy=s;for(let j=0;j<45&&igjen>.4;j++){const st=Math.min(2,igjen),f=B.fall(x,y),op=f[0]*cx+f[1]*cy,si=-f[0]*cy+f[1]*cx,dr=Math.max(-.35,Math.min(.35,-.357*si/MR*st/Math.max(1.5,igjen)));igjen-=st*Math.max(.3,1+op*RU/MR);const q=Math.cos(dr),w=Math.sin(dr),nc=cx*q-cy*w;cy=cx*w+cy*q;cx=nc;x+=cx*st;y+=cy*st;l=B.lie(x,y);if(l==VANN||l==BUNKER)break}}
    if(l==VANN){str=1;straff++;tel[VANN]++;let e=0;const dx=x-fra[0],dy=y-fra[1],D=Math.hypot(dx,dy)||1;while(e<D&&B.lie(x-dx/D*e,y-dy/D*e)==VANN)e+=2;e+=3;ut[i*2]=x;ut[i*2+1]=y;L[i]=VANN;const qx=x-dx/D*e,qy=y-dy/D*e,q=Math.hypot(pin[0]-qx,pin[1]-qy);sum+=2+E(q,ROUGH);sumd+=q;continue}
    tel[l]++;ut[i*2]=x;ut[i*2+1]=y;L[i]=l;const q=Math.hypot(pin[0]-x,pin[1]-y);sum+=1+E(q,l)+(GR?l==GREEN&&q<25?GR.ekstra(x,y):l!=GREEN&&q<32?GR.kort(x,y):0:0);sumd+=q}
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
rot.PlanSim={LIE,ROUGH,FAIRWAY,GREEN,BUNKER,VANN,VEI,HUS,SKOG,lagBane,leie,green,nullstill:()=>GL.clear(),spiller,tabell,slag,beste,typisk,plan,putt,dist};
})(typeof window=='undefined'?globalThis:window);
