'use strict';
/* Ny grafikk (versjon 39). Samme bane, høyder, trær, bunkere og vann som i bane3d.js, og samme grensesnitt mot spillet.
   Alt her er bare til å se på. Ballen følger fysikken i golfspill.js, som ikke er endret.
   KJERNE er felles for alle banene og lages én gang: teksturer, trær, himmel og materialer. Hver bane har sitt eget terreng.
   Rundt hullet som spilles, lages det et fint kart over underlaget, gress og skygger. Det skjer i hull(). */
window.GolfNy3d=(()=>{
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),V=(x,z,y)=>new THREE.Vector3(x,z,-y),lin=c=>new THREE.Color(c).convertSRGBToLinear(),pairs=(f,k=0)=>{const q=[];for(let i=k;i<f.length;i+=2)q.push([f[i],f[i+1]]);return q},jevn=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
let KJ=null;
// Hvilket tre som tegnes når skogtypen er kjent (1 gran, 2 furu, 3 løv). Skogtypen er det vanligste treslaget på stedet, så noen få andre blandes inn
const artAv=(s,v,r,h)=>s==1?(v<.8?(r<.55?'gran':'gran2'):v<.9?'furu':'bjork'):s==2?(v<.8?'furu':v<.9?(r<.5?'gran':'gran2'):'bjork'):h<5?'busk':v<.1?'gran':v<.5?(r<.5?'bjork':'bjork2'):r<.5?'lauv':'lauv2';
// Flagg, siktelinje og skilt skal ha rene farger. De går utenom den filmiske fargekurven
function start(ren){ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.02;if(THREE.gtRen)return;THREE.gtRen=true;for(const n of['MeshBasicMaterial','SpriteMaterial','LineBasicMaterial','PointsMaterial']){const K=THREE[n],F=function(p){const m=new K(p);m.toneMapped=false;return m};F.prototype=K.prototype;THREE[n]=F}}
/* ================= felles for alle banene ================= */
function kjerne(ren,mobil){
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,T=GolfTekstur(ren,rnd,mobil?2:8);
/* ---------- lys og luft. Kveldssol fra vest-nordvest ---------- */
const solR=new THREE.Vector3(-.82,.55,-.23).normalize(),felles={uTid:{value:0},uVind:{value:1},uSol:{value:solR},uSolF:{value:new THREE.Color(1,.72,.42)},uTop:{value:new THREE.Color(.085,.215,.52)},uMid:{value:new THREE.Color(.30,.48,.72)},uHor:{value:new THREE.Color(.62,.71,.78)},uDis:{value:1/2700},uStoy:{value:T.stoy()}};
const LUFT=`uniform float uTid,uVind,uDis;uniform vec3 uSol,uSolF,uTop,uMid,uHor;uniform highp sampler2D uStoy;
vec3 himmelF(vec3 d){float y=max(d.y,0.),s=max(dot(d,uSol),0.);vec3 c=mix(uHor,uMid,1.-exp(-y*7.5));c=mix(c,uTop,1.-exp(-y*2.1));c+=uSolF*(pow(s,5.)*.2+pow(s,48.)*.3)*(1.-.5*y);return c;}
vec3 metn(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));return max(mix(vec3(l),c,1.05),0.);}
vec3 disig(vec3 c,vec3 w){vec3 v=w-cameraPosition;float l=length(v);vec3 d=v/l;float f=1.-exp(-pow(l*uDis,1.25)*exp(-max(w.y-70.,0.)*.004));return mix(c,himmelF(normalize(vec3(d.x,.035+max(d.y,0.),d.z))),min(f,.96));}
`;
/* Lett utgave for mobil: ett sollys med enkel skygge, og himmellyset som to farger. Tunge deler av lysberegningen i three.js tas ut */
const LETTLYS=`IncidentLight directLight;vec3 lN_=inverseTransformDirection(normal,viewMatrix);{float sk_=1.;
 #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
 vec4 c_=vDirectionalShadowCoord[0];c_.xyz/=c_.w;c_.z+=directionalLightShadows[0].shadowBias;if(receiveShadow&&c_.x>0.&&c_.x<1.&&c_.y>0.&&c_.y<1.&&c_.z<1.){vec2 t_=1./directionalLightShadows[0].shadowMapSize;vec2 f_=fract(c_.xy/t_+.5);vec2 b_=c_.xy-(f_-.5)*t_;vec4 k_=vec4(texture2DCompare(directionalShadowMap[0],b_-t_*.5,c_.z),texture2DCompare(directionalShadowMap[0],b_+vec2(.5,-.5)*t_,c_.z),texture2DCompare(directionalShadowMap[0],b_+vec2(-.5,.5)*t_,c_.z),texture2DCompare(directionalShadowMap[0],b_+t_*.5,c_.z));sk_=mix(mix(k_.x,k_.y,f_.x),mix(k_.z,k_.w,f_.x),f_.y);}
 #endif
 directLight.color=directionalLights[0].color*sk_;directLight.direction=directionalLights[0].direction;reflectedLight.directDiffuse+=directLight.color*max(dot(normal,directLight.direction),0.)*material.diffuseColor;reflectedLight.indirectDiffuse+=mix(vec3(.15,.168,.08),vec3(.42,.53,.70),lN_.y*.5+.5)*material.diffuseColor;}`;
const fx=(m,q={})=>{let id=5381;for(const c of[q.vh,q.v,q.fh,q.lys,q.ao,q.sp,q.begge,q.etter&&(q.id||q.etter.toString())].join('|'))id=(id*33^c.charCodeAt(0))>>>0;id='ny3d-'+id;if(mobil)m.defines={...m.defines,LETT:1};m.customProgramCacheKey=()=>id;m.onBeforeCompile=s=>{Object.assign(s.uniforms,felles,q.u||{});
  s.vertexShader='varying vec3 vW;\nuniform float uTid,uVind;\n'+(q.vh||'')+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(q.v||'')).replace('#include <fog_vertex>','{vec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw_=instanceMatrix*w_;\n#endif\nvW=(modelMatrix*w_).xyz;}');
  s.fragmentShader='varying vec3 vW;\n'+LUFT+(q.fh||'')+s.fragmentShader.replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>','gl_FragColor.rgb=metn(disig(gl_FragColor.rgb,vW));\n#include <tonemapping_fragment>').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(q.lys||'')).replace('#include <aomap_fragment>',q.ao?`{float ao_=${q.ao};reflectedLight.indirectDiffuse*=ao_*1.42;reflectedLight.indirectSpecular*=ao_*ao_*${q.sp||'.5'};}`:'');s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',mobil?LETTLYS:THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_HEMI_LIGHTS/g,'0'));if(mobil)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>','').replace('#include <lights_fragment_end>','');if(q.etter)q.etter(s);if(q.begge)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);geometryNormal=normal;')};return m};
const MATT={lys:'reflectedLight.directSpecular*=.15;'};const std=(c,x={})=>fx(new THREE.MeshStandardMaterial({color:lin(c),roughness:.85,metalness:0,...x}));
const HIM=(skyer,sol)=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:felles,vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:LUFT+`varying vec3 r;
 float tett(vec2 u){float a=texture2D(uStoy,u*.041+uTid*.00022).r,b=texture2D(uStoy,u*.115-uTid*.0003).a,c=texture2D(uStoy,u*.47).g;return a*.6+b*.29+c*.11;}
 void main(){vec3 d=normalize(r);vec3 c=himmelF(d);${sol?'float s=max(dot(d,uSol),0.);c+=vec3(1.,.86,.6)*(smoothstep(.99965,.9999,s)*14.+pow(s,900.)*2.5);':''}
 ${skyer?`if(d.y>.012){vec2 u=d.xz/(d.y+.085)*1.55;vec2 l=normalize(uSol.xz);float n=tett(u),k=smoothstep(.41,.55,n);float sk=0.;for(int i=1;i<4;i++)sk+=max(0.,tett(u+l*float(i)*.42)-.40);float lys=exp(-sk*5.2),kant=pow(1.-k,2.);
 vec3 hv=mix(vec3(.36,.43,.55),vec3(1.28,1.12,.93),lys);hv+=uSolF*kant*pow(max(dot(d,uSol),0.),6.)*1.6;hv=mix(hv,uHor*1.05,exp(-d.y*9.));float ci=smoothstep(.45,.9,texture2D(uStoy,vec2(u.x*.05+u.y*.012,u.y*.16)+3.7).a)*.28;c=mix(c,vec3(.95,.93,.92),ci*smoothstep(.05,.35,d.y));c=mix(c,hv,k*smoothstep(.012,.09,d.y)*.94);}`:''}
 gl_FragColor=vec4(metn(c),1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 }`});
// Mobil: skyene tegnes én gang til et bilde (stereografisk, hele himmelen), så himmelen koster ett oppslag per punkt
function himmelBilde(){const n=1024,M=new THREE.WebGLRenderTarget(n,n,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),m=HIM(true,false),s=new THREE.Scene(),k=new THREE.OrthographicCamera(-1,1,1,-1,0,1),g=ren.getRenderTarget();m.side=THREE.DoubleSide;m.toneMapped=false;m.vertexShader='varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}';m.fragmentShader=m.fragmentShader.replace('varying vec3 r;','varying vec2 q;').replace('vec3 d=normalize(r);','float l_=min(dot(q,q),1.);vec3 d=normalize(vec3(2.*q.x,1.-l_,2.*q.y));').replace('gl_FragColor=vec4(metn(c),1.);','gl_FragColor=vec4(sqrt(clamp(c/4.,0.,1.)),1.);').replace('#include <tonemapping_fragment>','').replace('#include <encodings_fragment>','');const f=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);f.frustumCulled=false;s.add(f);ren.setRenderTarget(M);ren.render(s,k);ren.setRenderTarget(g);m.dispose();
  return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{...felles,uB:{value:M.texture}},vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:LUFT+`varying vec3 r;uniform sampler2D uB;void main(){vec3 d=normalize(r);d.y=max(d.y,0.);vec3 c=texture2D(uB,d.xz/(1.+d.y)*.499+.5).rgb;c*=c*4.;float s=max(dot(d,uSol),0.);c+=vec3(1.,.86,.6)*(smoothstep(.99965,.9999,s)*14.+pow(s,900.)*2.5);gl_FragColor=vec4(metn(c),1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 }`})}

const himmelM=mobil?himmelBilde():HIM(true,true);let ENV=null;
if(!mobil){// Lyset fra himmelen og bakken rundt
  const s=new THREE.Scene(),b=new THREE.Mesh(new THREE.SphereGeometry(50,32,20),HIM(true,false));b.material.toneMapped=false;const g=new THREE.Mesh(new THREE.CircleGeometry(49,32),new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.115,.135,.05,1.);\n#include <encodings_fragment>\n}'}));g.rotation.x=-Math.PI/2;g.position.y=-1.5;s.add(b,g);const P=new THREE.PMREMGenerator(ren);ENV=P.fromScene(s,.03,.1,100).texture;P.dispose()}
/* ---------- kart over underlaget. M1 = fairway, green, bunker, utslag. M2 = vei, vann, åker, trekroner over ---------- */
function kart(D,andre,x0,y0,x1,y1,S,sl){const W=Math.round((x1-x0)*S),L=Math.round((y1-y0)*S),mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=L;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,W,L);g.scale(S,S);g.translate(-x0,-y0);g.lineJoin=g.lineCap='round';g.globalCompositeOperation='lighten';return g},A=mk(),B=mk(),C=mk(),P=(g,f,k=0)=>{g.beginPath();for(let i=k;i<f.length;i+=2)g[i==k?'moveTo':'lineTo'](f[i],f[i+1])},F=(g,f,k,c)=>{P(g,f,k);g.closePath();g.fillStyle=c;g.fill()},ST=(g,f,k,c,w,l=true)=>{P(g,f,k);if(l)g.closePath();g.strokeStyle=c;g.lineWidth=w;g.stroke()};
  // Åkrene males først. Rundt hullene er det klippet, så der tas de bort
  D.field.forEach(f=>{const c=['#0000ff','#000050','#000090','#000040'][f[0]];F(B,f,1,c)});B.globalCompositeOperation='source-over';D.holes.forEach(q=>ST(B,[...q.tee[0],...q.land.flat(),...q.pin],0,'#000',52,false));if(D.tr){F(B,D.tr.range,0,'#000');ST(B,D.tr.range,0,'#000',14)}B.globalCompositeOperation='lighten';
  for(const X of andre||[]){X.fair.forEach(f=>{ST(A,f,1,'#7c0000',5);F(A,f,1,'#ff0000')});X.green.forEach(f=>{ST(A,f,0,'#007c00',4.6);F(A,f,0,'#00ff00')});X.bunker.forEach(f=>F(A,f,0,'#0000ff'));X.water.forEach(f=>F(B,f,1,'#00ff00'))}
  if(D.tr){for(const f of[D.tr.range,D.tr.klipp]){ST(A,f,0,'#7c0000',4);F(A,f,0,'#ff0000')}const m=D.tr.matter,e=m[m.length-1];B.lineCap='butt';ST(B,[m[0][0]-3,m[0][1]-2,e[0]+3,e[1]+2],0,'#7c0000',5,false);B.lineCap='round'}
  D.fair.forEach(f=>{ST(A,f,1,'#7c0000',5);F(A,f,1,'#ff0000')});D.green.forEach(f=>{ST(A,f,0,'#007c00',4.6);F(A,f,0,'#00ff00')});D.bunker.forEach(f=>F(A,f,0,'#0000ff'));
  D.road.forEach(r=>{ST(B,r,2,r[1]?'#7c0000':'#ff0000',r[0],false)});D.water.forEach(f=>F(B,f,1,'#00ff00'));
  if(D.teebox&&D.teebox.length)D.teebox.forEach(f=>{ST(C,f,0,'#7c0000',2.4);F(C,f,0,'#ff0000')});else D.holes.forEach(q=>q.tee.forEach(t=>{const m=q.land[0]||q.pin;C.save();C.translate(t[0],t[1]);C.rotate(Math.atan2(m[1]-t[1],m[0]-t[0]));C.fillStyle='#7c0000';C.fillRect(-7,-4.8,11,9.6);C.fillStyle='#ff0000';C.fillRect(-5.6,-3.5,8.2,7);C.restore()}));
  C.globalCompositeOperation='lighter';for(let i=0;i<D.tree.length;i+=3){const x=D.tree[i],y=D.tree[i+1],r=1.2+D.tree[i+2]*.3;if(x<x0-9||x>x1+9||y<y0-9||y>y1+9)continue;const g=C.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#00a000');g.addColorStop(.5,'#006800');g.addColorStop(1,'#000000');C.fillStyle=g;C.beginPath();C.arc(x,y,r,0,7);C.fill()}
  const a=A.getImageData(0,0,W,L).data,b=B.getImageData(0,0,W,L).data,c=C.getImageData(0,0,W,L).data,U=new Uint8Array(W*L*4),X=new Uint8Array(W*L*4);for(let i=0;i<W*L*4;i+=4){U[i]=a[i];U[i+1]=a[i+1];U[i+2]=a[i+2];U[i+3]=c[i];X[i]=b[i];X[i+1]=b[i+1];X[i+2]=b[i+2];X[i+3]=c[i+1]}
  const ut=q=>{const r=Math.round(sl*S);if(r>0)for(let n=0;n<2;n++){const s=q.slice(),N=2*r+1;for(let k=0;k<4;k++){for(let y=0;y<L;y++){let u=0;const e=y*W;for(let x=-r;x<=r;x++)u+=s[(e+Math.max(0,Math.min(W-1,x)))*4+k];for(let x=0;x<W;x++){q[(e+x)*4+k]=u/N;u+=s[(e+Math.min(W-1,x+r+1))*4+k]-s[(e+Math.max(0,x-r))*4+k]}}}s.set(q);for(let k=0;k<4;k++)for(let x=0;x<W;x++){let u=0;for(let y=-r;y<=r;y++)u+=s[(Math.max(0,Math.min(L-1,y))*W+x)*4+k];for(let y=0;y<L;y++){q[(y*W+x)*4+k]=u/N;u+=s[(Math.min(L-1,y+r+1)*W+x)*4+k]-s[(Math.max(0,y-r)*W+x)*4+k]}}}return T.pot(q,W,L,{kant:true,an:mobil?2:8})};
  return[ut(U),ut(X),new THREE.Vector4(x0,y0,1/(x1-x0),1/(y1-y0))]}
const KART={uM1:{value:null},uM2:{value:null},uMB:{value:new THREE.Vector4(0,0,1,1)},uL1:{value:null},uL2:{value:null},uLB:{value:new THREE.Vector4(0,0,1,1)}},uAk={value:new THREE.Vector4(1,0,0,0)};
const GRUNN=`uniform sampler2D uM1,uM2,uL1,uL2;uniform vec4 uMB,uLB;
void maske(vec2 p,out vec4 a,out vec4 b){vec2 q=(p-uMB.xy)*uMB.zw,r=(p-uLB.xy)*uLB.zw;vec2 k=step(vec2(.002),q)*step(q,vec2(.998));float i=k.x*k.y;
#ifdef LETT
if(i>.5){a=texture2D(uM1,q);b=texture2D(uM2,q);}else{a=texture2D(uL1,r);b=texture2D(uL2,r);}
#else
a=mix(texture2D(uL1,r),texture2D(uM1,q),i);b=mix(texture2D(uL2,r),texture2D(uM2,q),i);
#endif
}
vec3 fRq(float a,float b,float c){vec3 g=mix(vec3(.047,.080,.022),vec3(.080,.108,.030),a);g=mix(g,vec3(.155,.138,.058),smoothstep(.55,.9,b*.6+c*.4)*.42);return g*(.78+.44*c);}
vec3 fFq(float a,float c){return mix(vec3(.078,.142,.034),vec3(.099,.166,.041),a)*(.9+.2*c);}
vec3 fGq(float a){return mix(vec3(.120,.205,.055),vec3(.138,.222,.062),a);}
vec3 fRough(vec2 p){float a=texture2D(uStoy,p/97.).r,b=texture2D(uStoy,p/23.).g,c=texture2D(uStoy,p/6.1).a;return fRq(a,b,c);}
vec3 fFair(vec2 p){return fFq(texture2D(uStoy,p/47.).r,texture2D(uStoy,p/4.3).a);}
vec3 fGreen(vec2 p){return fGq(texture2D(uStoy,p/21.).r);}
`;
const BAKKE=fx(new THREE.MeshStandardMaterial({roughness:.9,metalness:0,envMapIntensity:1}),{u:{...KART,uGr:{value:T.gress(512,mobil?5200:7000,16,44,2.4,2.4)},uKo:{value:T.gress(512,9000,8,20,1.9,1.5)},uSa:{value:T.sand(512)},uAk,uNaer:{value:1}},fh:GRUNN+'uniform sampler2D uGr,uKo,uSa;uniform vec4 uAk;uniform float uNaer;\n',
    etter:q=>{q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',`
 vec2 p=vec2(vW.x,-vW.z);vec3 tilK=cameraPosition-vW;float av=length(tilK);vec4 ma,mb;maske(p,ma,mb);
 vec4 s2=texture2D(uStoy,p/1.7),s7=texture2D(uStoy,p/8.3);float j=(s2.b-.5)*.35+(s2.g-.5)*.25;vec3 N0=inverseTransformDirection(normalize(vNormal),viewMatrix);
 float fw=smoothstep(.68,.80,ma.r+j*.22),semi=smoothstep(.16,.34,ma.r+j*.3),gr=smoothstep(.72,.80,ma.g+j*.1),fri=smoothstep(.18,.32,ma.g+j*.2),tee=smoothstep(.66,.78,ma.a+j*.18),bratt=1.-smoothstep(.62,.86,N0.y),sa=smoothstep(.42,.58,ma.b+j*.35)*(1.-bratt),vei=smoothstep(.30,.42,mb.r+j*.12),asf=smoothstep(.72,.8,mb.r+j*.05),va=mb.g,skog=mb.a;
 semi=max(semi,smoothstep(.2,.4,ma.a));float kort=max(max(fw,fri),tee);
 // klippestriper: lyse når stråene ligger fra deg, mørke når de ligger mot deg
 vec2 r=p-uAk.zw;float la=dot(r,uAk.xy),tv=dot(r,vec2(-uAk.y,uAk.x));vec2 dg=vec2(la+tv,la-tv)*.7071;vec2 sg=smoothstep(-.12,.12,sin(dg*3.14159/5.2))*2.-1.;vec2 vh=normalize(tilK.xz*vec2(1.,-1.)+1e-4);float st=sg.x*.72+sg.y*.28;
 float gs=smoothstep(-.18,.18,sin(tv*3.14159/1.25))*2.-1.,ts=smoothstep(-.18,.18,sin(tv*3.14159/1.1))*2.-1.;float lang=smoothstep(.98,.55,abs(N0.y))*0.+1.;
 
 #ifdef LETT
 vec4 qA=texture2D(uStoy,p/71.),qB=texture2D(uStoy,p/23.);qB=mix(vec4(.5),qB,smoothstep(900.,200.,av));qA=mix(texture2D(uStoy,p/907.),qA,smoothstep(1100.,300.,av));vec3 rF=fRq(qA.r,qB.g,s7.a),fF=fFq(qA.b*.4+qB.r*.6,s7.a),gF=fGq(qB.r);vec4 g1=texture2D(uGr,p/1.9),g2=vec4(.25+.5*s2.g,s2.b*.4+.3,s2.g*.4+.3,.5),k1=texture2D(uKo,p/.85),k2=g2,z1=texture2D(uSa,p/2.4),z2=vec4(.5);
 #else
 vec3 rF=fRough(p),fF=fFair(p),gF=fGreen(p);vec4 g1=texture2D(uGr,p/1.45),g2=texture2D(uGr,vec2(p.y,-p.x)/3.7+.31),k1=texture2D(uKo,p/.62),k2=texture2D(uKo,vec2(p.y,-p.x)/2.9+.17),z1=texture2D(uSa,p/2.1),z2=texture2D(uSa,vec2(p.y,-p.x)/6.7);
 #endif

 s2=mix(vec4(.5),s2,smoothstep(420.,60.,av));s7=mix(vec4(.5),s7,smoothstep(700.,150.,av));float n1=smoothstep(22.,3.,av),n2=smoothstep(110.,14.,av),dypG=mix(1.,.80,uNaer*smoothstep(26.,7.,av));
 vec3 cR=rF;cR*=mix(1.,(.30+1.4*g1.r),n1*.85)*mix(1.,(.45+1.1*g2.r),.35+.45*n2)*dypG;
 cR=mix(cR,vec3(.052,.043,.024)*(.6+.8*g1.r),smoothstep(.35,.95,skog)*.55*smoothstep(.35,.7,s7.g+.15));
 float fe=mb.b;vec3 korn=vec3(.27,.195,.072)*(.72+.5*s7.a)*(.82+.36*g2.r);cR=mix(cR,korn,smoothstep(.75,.9,fe));
 vec3 cF=fF*(1.+st*(.09+.09*abs(dot(vh,uAk.xy))))*mix(1.,.62+.76*k1.r,n1*.6)*mix(1.,.7+.6*k2.r,.3+.4*n2);
 vec3 cT=gF*.93*(1.+ts*.05)*mix(1.,.62+.76*k1.r,n1*.6);
 vec3 cG=gF*(1.+gs*(.04+.08*abs(dot(vh,uAk.xy))))*mix(1.,.8+.4*k1.r,n1*.5)*mix(1.,.86+.28*k2.r,.5);
 vec3 alb=mix(cR,mix(cR,cF,.55)*.94,semi);alb=mix(alb,cF,fw);alb=mix(alb,fF*mix(1.,.62+.76*k1.r,n1*.6)*1.02,fri*(1.-fw));alb=mix(alb,cT,tee);alb=mix(alb,cG,gr);
 vec3 cS=mix(vec3(.60,.485,.315),vec3(.74,.615,.42),s7.r)*(.80+.40*z1.r)*(.9+.2*z2.r);cS*=mix(.72,1.,smoothstep(.55,.95,ma.b));alb=mix(alb,cS,sa);
 alb=mix(alb,mix(vec3(.075,.052,.03),cR*.8,smoothstep(.35,.65,s2.g+.1))*(.65+.6*s2.b),bratt*smoothstep(.1,.35,ma.b));
 vec3 cV=mix(vec3(.30,.255,.19)*(.7+.6*s2.b)*(.85+.3*s7.a),vec3(.105,.105,.108)*(.93+.14*s2.b)*(.9+.2*s7.r),asf);cV=mix(cV,cR,(1.-asf)*smoothstep(.5,.75,s7.g*.6+s2.g*.4)*.4);alb=mix(alb,cV,vei*(1.-kort));
 float vaat=smoothstep(.03,.5,va);alb*=1.-.5*vaat;
 diffuseColor.rgb=alb;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(mix(.93,.80,kort),.74,gr),.97,max(sa,vei));roughnessFactor=mix(roughnessFactor,.45,vaat*.6);').replace('#include <normal_fragment_maps>',`{vec2 a_=(g1.yz-.5)*n1*1.5+(g2.yz-.5)*(.25+.35*n2);a_=mix(a_,(k1.yz-.5)*n1*.9+(k2.yz-.5)*n2*.5,kort);a_=mix(a_,(k1.yz-.5)*n1*.4+(k2.yz-.5)*n2*.16,gr);a_=mix(a_,(z1.yz-.5)*smoothstep(45.,4.,av)*1.5+(z2.yz-.5)*.8,sa);a_=mix(a_,(s2.gb-.5)*n2*mix(.5,.1,asf),vei);
  normal=normalize((viewMatrix*vec4(N0+vec3(a_.x,0.,-a_.y),0.)).xyz);}`)},
    lys:'{vec3 vd_=-tilK/av;float b_=pow(max(dot(vd_,uSol),0.),2.5);reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*vec3(1.2,1.15,.4)*(.05+.55*b_)*(1.-max(sa,vei))*(.45+.55*(1.-kort));reflectedLight.directSpecular*=mix(.10,.5,max(vei,vaat));reflectedLight.indirectSpecular*=mix(.35,1.,max(vei,vaat));}',ao:'(1.-.62*smoothstep(.08,.9,skog))*mix(1.,.55+.6*g1.a,n1*(1.-kort)*(1.-sa))*(1.-.35*bratt)*mix(1.,smoothstep(.3,.95,ma.b)*.35+.65,sa)'});
/* ---------- gress: strå som følger kameraet og lages i grafikkbrikken ---------- */
const HU={uH:{value:null},uHB:{value:new THREE.Vector4()},uHN:{value:new THREE.Vector2(1,1)},uCam:{value:new THREE.Vector2()},uSyn:{value:new THREE.Vector3(1,0,-1)},uBall:{value:new THREE.Vector2(1e5,1e5)}};
function tust(K,spre,seg,blom){const p=[],bd=[],ix=[];for(let i=0;i<K;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*spre,x=Math.cos(a)*r,z=Math.sin(a)*r,w=rnd()*6.283,l=rnd()*6.283,lm=.18+rnd()*.5,hh=.62+rnd()*.38,b0=p.length/3;for(let s=0;s<=seg;s++){const t=s/seg;for(const e of s==seg?[0]:[-1,1]){p.push(x,t*hh,z);bd.push(Math.cos(w)*e*(1-t*.45),Math.sin(w)*e*(1-t*.45),Math.cos(l)*lm*hh,Math.sin(l)*lm*hh)}if(s<seg){const e=b0+s*2;if(s<seg-1)ix.push(e,e+1,e+2,e+2,e+1,e+3);else ix.push(e,e+1,e+2)}}}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));g.setAttribute('bd',new THREE.Float32BufferAttribute(bd,4));g.setIndex(ix);return g}
function hode(){const p=[],bd=[],ix=[];for(let i=0;i<6;i++){const a=i/6*6.283,b0=p.length/3;for(const[r,w]of[[0,0],[1,-.42],[1.25,0],[1,.42]]){p.push(Math.cos(a+w)*r*.011,1,Math.sin(a+w)*r*.011);bd.push(0,0,.12,.1)}ix.push(b0,b0+1,b0+2,b0,b0+2,b0+3)}const b0=p.length/3;for(const[x,t]of[[-1,0],[1,0],[0,1]]){p.push(x*.0012,t,0);bd.push(0,0,.12,.1)}ix.push(b0,b0+1,b0+2);const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));g.setAttribute('bd',new THREE.Float32BufferAttribute(bd,4));g.setIndex(ix);return g}
function felt(g,N,S,fra,til,br,slag){const R=new Float32Array(N*4);for(let i=0;i<N;i++)R.set([rnd(),rnd(),rnd(),rnd()],i*4);return lagFelt(g,R,N,{uS:{value:S},uFra:{value:fra},uTil:{value:til},uBr:{value:br}},slag)}
function lagFelt(g,R,N,U,slag){g.setAttribute('iR',new THREE.InstancedBufferAttribute(R,4));g.instanceCount=N;const m=new THREE.MeshStandardMaterial({roughness:.72,metalness:0,side:THREE.DoubleSide});m.defines={...m.defines,SLAG:slag};
  fx(m,{u:{...KART,...HU,...U},vh:'uniform highp sampler2D uStoy;'+GRUNN+`uniform highp sampler2D uH;uniform vec4 uHB;uniform vec2 uHN,uCam;uniform float uS,uFra,uTil,uBr;uniform vec3 uSyn;uniform vec2 uBall;attribute vec4 iR,bd;varying vec3 vC;varying float vAO,vTi;
   float hv(vec2 i){return texture2D(uH,(i+.5)/uHN).r;}
`,
   etter:q=>{q.vertexShader=q.vertexShader.replace('#include <beginnormal_vertex>',`
   #if SLAG==2
   vec2 p=iR.xy;
   #else
   vec2 p=uCam+mod(iR.xy*uS-uCam+uS*.5,uS)-uS*.5;
   #endif
   float d=distance(vec3(p.x,cameraPosition.y,-p.y),cameraPosition);vec3 objectNormal=vec3(0.,1.,0.),pos=vec3(p.x,-900.,-p.y);float bh=-900.;vTi=vAO=1.;vC=vec3(0.);vec2 se_=vec2(p.x-cameraPosition.x,-p.y-cameraPosition.z);
   if(d<2.5||d<uTil&&dot(se_,uSyn.xy)>uSyn.z*d){
   vec2 t_=clamp((p-uHB.xy)/uHB.z,vec2(1.),uHN-3.),i_=floor(t_),f_=t_-i_;float a0=hv(i_),a1=hv(i_+vec2(1.,0.)),a2=hv(i_+vec2(0.,1.)),a3=hv(i_+vec2(1.));bh=mix(mix(a0,a1,f_.x),mix(a2,a3,f_.x),f_.y);vec3 Nt=normalize(vec3(-(a1-a0+a3-a2),2.*uHB.z,(a2-a0+a3-a1)));
   vec4 ma,mb;maske(p,ma,mb);float ns=texture2D(uStoy,p/23.).g,n3=texture2D(uStoy,p/6.1).a,n4=texture2D(uStoy,p/2.3).g;float inne=step(uHB.x+2.,p.x)*step(uHB.y+2.,p.y)*step(p.x,uHB.x+uHN.x*uHB.z-3.)*step(p.y,uHB.y+uHN.y*uHB.z-3.);
   float fw=smoothstep(.55,.72,ma.r),semi=smoothstep(.1,.34,ma.r),gr=smoothstep(.15,.3,ma.g),tee=smoothstep(.5,.7,ma.a),st=smoothstep(.15,.34,ma.a);float hh=mix(.045+.055*n3+.045*n4,.028,max(semi,st));
   #if SLAG==0
   float hoyt=smoothstep(.55,.72,ns*.65+n3*.35)*(1.-smoothstep(.0,.12,ma.r+ma.a+ma.g));hh*=1.+1.6*hoyt;hh=mix(hh,.017,max(fw,tee)*step(d,11.));hh*=1.-max(fw,tee)*step(11.,d);hh*=1.-gr;hh*=1.-.45*smoothstep(.3,.8,mb.a);hh=mix(hh,.13,smoothstep(.02,.2,ma.b)*(1.-gr)*.8);hh*=1.-smoothstep(.30,.44,ma.b);float ko=smoothstep(.75,.9,mb.b);hh=mix(hh,.5,ko);hh*=1.-smoothstep(.18,.34,mb.r);hh*=1.-smoothstep(.3,.5,mb.g);
   vec3 c=mix(fRough(p),fFair(p)*1.05,max(max(fw,tee),semi*.6));c=mix(c,vec3(.27,.225,.095),hoyt*.55);c=mix(c,vec3(.34,.25,.09),ko);
   #elif SLAG==1
   float ko=0.,hoyt=0.;hh=(.11+.09*iR.w)*step(.60,texture2D(uStoy,p/31.+.4).a+.2*n4-.1)*(1.-smoothstep(.0,.1,ma.r+ma.a+ma.g+ma.b))*(1.-smoothstep(.02,.1,mb.r+mb.g))*(1.-smoothstep(.75,.9,mb.b));vec3 c=iR.z<.5?vec3(.80,.78,.72):iR.z<.8?vec3(.85,.55,.03):vec3(.33,.17,.52);
   #else
   float ko=0.,hoyt=0.;hh=iR.w;vec3 c=mix(vec3(.075,.12,.026),vec3(.21,.18,.07),fract(iR.z*7.3)*.7);
   #endif
   #if SLAG!=2
   hh*=inne*smoothstep(uTil,uTil*.72,d)*smoothstep(uFra*.55,uFra+.01,d);
   #endif
   hh*=mix(.2,1.,smoothstep(.2,1.4,distance(p,uBall))); // gresset er lavt rundt ballen, så den synes
   float k_=cos(iR.z*6.283),s_=sin(iR.z*6.283);mat2 R_=mat2(k_,s_,-s_,k_);hh*=.75+.5*iR.w*float(SLAG!=2)+.25*float(SLAG==2);float t=position.y;vec2 rot=R_*position.xz,br=R_*bd.xy,ln=R_*bd.zw;
   float vf=uTid*1.7+p.x*.33+p.y*.27,vv=(sin(vf)+.5*sin(vf*2.7+iR.w*6.)+.7)*uVind*(.10+.25*smoothstep(.12,.5,hh));
   pos=vec3(p.x,bh-.012,-p.y);float tyn=1.;
   #if SLAG==1
   pos+=vec3(rot.x,0.,rot.y)*(1.+d*.05);
   #else
   pos+=vec3(rot.x,0.,rot.y)*(ko>.5?2.:1.)+vec3(br.x,0.,br.y)*uBr*(1.+d*.075)*(ko>.5?1.8:1.);
   #endif
   pos+=vec3(ln.x+vv,0.,ln.y+vv*.5)*hh*t*t;pos.y+=hh*t;if(hh<.006)pos=vec3(p.x,bh-3.,-p.y);
   objectNormal=normalize(Nt+vec3(br.y,0.,-br.x)*.16+vec3(ln.x,0.,ln.y)*.2*t);vTi=t;vAO=mix(hh<.03?.85:.42,1.,t)*(1.-.62*smoothstep(.08,.9,mb.a));vC=c*mix(vec3(hh<.03?.9:.60),vec3(1.75,1.62,1.2),t);
   #if SLAG==1
   vC=t>.95?c:vec3(.06,.10,.02);vAO=1.;
   #endif
      }
   `).replace('#include <begin_vertex>','vec3 transformed=pos;').replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(vec3(p.x,bh+.12,-p.y)+uSol*.4,1.);').replace('uniform float uTid,uVind;','uniform float uTid,uVind;uniform vec3 uSol;');q.fragmentShader=q.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vC;')},begge:true,
   fh:'varying vec3 vC;varying float vAO,vTi;\n',lys:'{vec3 vd_=normalize(vW-cameraPosition);float b_=pow(max(dot(vd_,uSol),0.),2.5);reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*vec3(1.3,1.25,.4)*(.08+.6*b_)*vTi;reflectedLight.directSpecular*=.2;}',ao:'vAO'});
  return{g,m,N}}
const GRESS=[felt(tust(9,.11,2),mobil?12000:46000,mobil?17:26,0,mobil?10:15,.0034,0),felt(tust(9,.34,1),mobil?9000:30000,mobil?52:84,mobil?7:11,mobil?26:42,.0085,0),felt(hode(),mobil?500:1600,mobil?36:60,0,mobil?17:29,.001,1)],SIVN=mobil?2600:7000,SIV=lagFelt(tust(6,.16,3),new Float32Array(SIVN*4),SIVN,{uS:{value:1},uFra:{value:0},uTil:{value:mobil?70:1e4},uBr:{value:.0065}},2);
/* ---------- vann ---------- */
const SP={rt:null,cam:new THREE.PerspectiveCamera(),mat:new THREE.Matrix4(),paa:{value:0}},spU={uSp:{value:null},uSpM:{value:SP.mat},uPaa:SP.paa,uSolS:{value:1}};
const vMat=()=>new THREE.ShaderMaterial({uniforms:{...felles,...spU,uM2:KART.uM2,uMB:KART.uMB},defines:{},vertexShader:'varying vec3 vW;varying vec4 vS;uniform mat4 uSpM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vS=uSpM*w;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:LUFT+`varying vec3 vW;varying vec4 vS;uniform sampler2D uSp,uM2;uniform vec4 uMB;uniform float uPaa;
 float bo(vec2 p){float t=uTid;return texture2D(uStoy,p*.09+vec2(t*.011,t*.007)).r*1.6+texture2D(uStoy,p*.27-vec2(t*.019,-t*.013)).g*.7+texture2D(uStoy,p*.71+vec2(-t*.033,t*.041)).g*.26;}
 void main(){vec3 vd=vW-cameraPosition;float av=length(vd);vd/=av;vec2 p=vW.xz;float e=.09+av*.0016,b0=bo(p);vec2 g=vec2(bo(p+vec2(e,0.))-b0,bo(p+vec2(0.,e))-b0)/e*.062/(1.+av*.012);vec3 N=normalize(vec3(-g.x,1.,-g.y));
 float cs=max(dot(-vd,N),0.02),fr=.02+.98*pow(1.-cs,5.);vec3 R=reflect(vd,N);R.y=abs(R.y);vec3 sp=himmelF(R);sp=mix(sp,vec3(.95,.92,.88),smoothstep(.45,.75,texture2D(uStoy,R.xz/(R.y+.12)*.05).r)*.5);
 if(uPaa>.5){vec2 u=vS.xy/vS.w+N.xz*vec2(.55,.9)*.16;vec3 c=texture2D(uSp,clamp(u,.001,.999)).rgb;sp=c*.62/max(1.09-c,.07);}
 vec2 q=(vec2(vW.x,-vW.z)-uMB.xy)*uMB.zw;float inn=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.),dyp=mix(1.,smoothstep(.52,1.,texture2D(uM2,q).g),inn);
 vec3 bunn=mix(vec3(.055,.047,.022),vec3(.010,.021,.018),dyp)*(1.+.8*max(dot(N,uSol),0.));vec3 c=mix(bunn,sp,fr);float s=max(dot(R,uSol),0.);c+=vec3(1.,.8,.5)*(pow(s,900.)*14.+pow(s,120.)*.5);
 gl_FragColor=vec4(metn(disig(c,vW)),1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 }`});
const VSPEIL=vMat(),VANN=vMat();VANN.uniforms.uPaa={value:0};
const TR=GolfTre(ren,T,rnd,fx,felles,mobil),ART=Object.fromEntries(TR.ART.map((a,i)=>[a.navn,i]));
const wc=['#8f3024','#e4dfd0','#b08a58','#cfc8b4','#7d5233','#96392a'],vg=wc.map(f=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=f;g.fillRect(0,0,256,256);for(let i=0;i<20;i++){g.fillStyle='#00000030';g.fillRect(i*12.8,0,1.6,256);g.fillStyle=i&1?'#ffffff0c':'#0000000c';g.fillRect(i*12.8+1.6,0,11,256)}g.fillStyle='#f0ede2';g.fillRect(78,70,100,116);g.fillStyle='#1d2932';g.fillRect(87,79,38,98);g.fillRect(131,79,38,98);const q=g.createLinearGradient(87,79,170,177);q.addColorStop(0,'#9fb6c6aa');q.addColorStop(.5,'#5d778a22');q.addColorStop(1,'#c9d6dc55');g.fillStyle=q;g.fillRect(87,79,38,98);g.fillRect(131,79,38,98);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/3.4,1/3);t.offset.y=1/3;t.anisotropy=8;return fx(new THREE.MeshStandardMaterial({map:t,roughness:.75}))}),tk=['#393d40','#454a4e','#74443a'].map(c=>std(c,{roughness:.7,side:THREE.DoubleSide}));

/* ---------- landskapet rundt (naboer.js): samme former, nye materialer ---------- */
const delt=m=>(m.delt=true,m),flekk={...MATT,etter:q=>{q.fragmentShader=q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float n_=smoothstep(900.,120.,length(vW-cameraPosition));diffuseColor.rgb*=(.8+.4*texture2D(uStoy,vW.xz/811.).r)*mix(1.,(.7+.6*texture2D(uStoy,vW.xz/37.).r)*(.85+.3*texture2D(uStoy,vW.xz/7.).g),n_);}')}};
const NABO={land:map=>fx(new THREE.MeshStandardMaterial({map,color:new THREE.Color(.47,.40,.46),roughness:.95}),flekk),hus:delt(fx(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide}),MATT)),aas:delt(fx(new THREE.MeshStandardMaterial({vertexColors:true,color:new THREE.Color(.42,.36,.42),roughness:1,side:THREE.DoubleSide}),flekk)),
  // L: [x,y,høyde,bakke,gran]
  skog:L=>{const m=TR.bilder(L.length+1);m.sett(L.map(([x,y,h,z,g])=>{const r=rnd();return{x,y,z:z-.1,h:h*1.04,b:.92+rnd()*.32,art:ART[g>9?artAv(g-10,rnd(),r,h):g?(r<.45?'gran':r<.86?'gran2':'furu'):h<5?'busk':r<.3?'bjork':r<.45?'bjork2':r<.75?'lauv':'lauv2'],v:rnd()*6.283,l:.84+rnd()*.3}}));return m}};
return{T,rnd,felles,solR,fx,std,himmelM,ENV,kart,KART,uAk,BAKKE,HU,GRESS,SIV,SIVN,SP,spU,VSPEIL,VANN,TR,ART,vg,tk,NABO}}
/* ================= en bane ================= */
function lag(D,hts,ren,o){const mobil=!!o.mobil,hAt=o.hoyde,K=KJ=KJ||kjerne(ren,mobil),{T,felles,solR,std,KART,uAk,HU,SP,spU,TR,ART,vg,tk}=K;let sd=23;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,scene=new THREE.Scene(),EGNE=[],legg=m=>{EGNE.push(m);scene.add(m);return m};
let LINJE=[[0,0],[1,1]];const tilLinje=(x,y)=>{let m=1e9;for(let i=0;i<LINJE.length-1;i++){const a=LINJE[i],b=LINJE[i+1],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t))}return m};
// Tåken gjelder bare det spillet legger inn selv (spillere, skilt). Banen har sin egen dis
const dis=new THREE.Color(.62,.71,.78);scene.background=dis;scene.fog=new THREE.Fog(dis,260,2300);if(K.ENV)scene.environment=K.ENV;scene.add(new THREE.HemisphereLight(0xc6deff,0x7a8a55,1.15));
const himmel=new THREE.Mesh(new THREE.SphereGeometry(4500,32,20),K.himmelM);himmel.frustumCulled=false;himmel.renderOrder=5;legg(himmel);
const sol=new THREE.DirectionalLight(new THREE.Color(1,.85,.63),4.1);sol.castShadow=true;scene.add(sol,sol.target);{const s=Math.min(ren.capabilities.maxTextureSize,mobil?2048:4096);sol.shadow.mapSize.set(s,s);sol.shadow.bias=-.0006;sol.shadow.normalBias=.12}
/* ---------- bunkere: sanden ligger lavere enn kanten. Bare til å se på, ballen senkes like mye (senk) ---------- */
const BU=D.bunker.map(f=>pairs(f)).map(p=>({p,b:[Math.min(...p.map(q=>q[0]))-1.6,Math.min(...p.map(q=>q[1]))-1.6,Math.max(...p.map(q=>q[0]))+1.6,Math.max(...p.map(q=>q[1]))+1.6]})),jevn=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
function senk(x,y){for(const{p,b}of BU){if(x<b[0]||y<b[1]||x>b[2]||y>b[3])continue;let c=false,m=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const A=p[i],B=p[j],dx=B[0]-A[0],dy=B[1]-A[1],t=Math.max(0,Math.min(1,((x-A[0])*dx+(y-A[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-A[0]-dx*t,y-A[1]-dy*t));if((A[1]>y)!=(B[1]>y)&&x<(B[0]-A[0])*(y-A[1])/(B[1]-A[1])+A[0])c=!c}if(!c)return m<1.5?.13*jevn(1-m/1.5):0;return .13-.47*jevn(m/.5)+.08*jevn((m-.5)/2.2)}return 0}
const hV=(x,y)=>hAt(x,y)+senk(x,y);
/* ---------- terreng i ruter på 40 meter. Hver rute finnes fin og grov, og hullet bestemmer hvilken som vises ---------- */
const RUTER=[];
{const nx=D.nx,ny=D.ny,hg=(i,j)=>hts[Math.max(0,Math.min(ny-1,j))*nx+Math.max(0,Math.min(nx-1,i))];
  const helG=(x,y)=>{const u=(x-D.X0)/2,v=(D.Y1-y)/2,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,g=(I,J)=>[(hg(I+1,J)-hg(I-1,J))/4,(hg(I,J-1)-hg(I,J+1))/4],A=g(i,j),B=g(i+1,j),C=g(i,j+1),E=g(i+1,j+1);return[0,1].map(k=>(A[k]*(1-a)+B[k]*a)*(1-b)+(C[k]*(1-a)+E[k]*a)*b)};
  const fin=(x,y)=>{const e=.75;return[(hAt(x+e,y)-hAt(x-e,y))/2/e,(hAt(x,y+e)-hAt(x,y-e))/2/e]},iFin=(i,j)=>D.finR&&i>=0&&j>=0&&i<nx&&j<ny?D.finR[j*nx+i]:0;
  const nrm=(x,y,L,f)=>{let g=helG(x,y);if(f){const q=fin(x,y),p=D.fin[f-1],u=(x-D.X0)/2-p.i,v=(D.Y1-y)/2-p.j,w=Math.min(1,Math.min(u,v,(p.nx-1)/4-u,(p.ny-1)/4-v)/1.4);g=[g[0]*(1-w)+q[0]*w,g[1]*(1-w)+q[1]*w]}if(L>=8){const e=.12;g=[g[0]+(senk(x+e,y)-senk(x-e,y))/2/e,g[1]+(senk(x,y+e)-senk(x,y-e))/2/e]}const l=Math.hypot(g[0],g[1],1);return[-g[0]/l,1/l,g[1]/l]};
  const C=20,mat=K.BAKKE,niv=(i,j)=>{const x=D.X0+i*2+1,y=D.Y1-j*2-1;for(const{b}of BU)if(x>b[0]-1.1&&x<b[2]+1.1&&y>b[1]-1.1&&y<b[3]+1.1)return 12;return iFin(i,j)?4:1};
  const G=()=>({p:[],n:[],ix:[]}),lukk=(q,kast)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q.n,3));g.setIndex(q.ix);g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=kast;m.renderOrder=3;m.visible=false;m.matrixAutoUpdate=false;return legg(m)};
  for(let cj=0;cj<ny-1;cj+=C)for(let ci=0;ci<nx-1;ci+=C){const ei=Math.min(nx-1,ci+C),ej=Math.min(ny-1,cj+C),R={x:D.X0+ci+ei,y:D.Y1-cj-ej};RUTER.push(R);
    {const q=G(),s=5,I=[],J=[];for(let i=ci;i<ei;i+=s)I.push(i);I.push(ei);for(let j=cj;j<ej;j+=s)J.push(j);J.push(ej);const kj=[J[0],...J,J[J.length-1]],ki=[I[0],...I,I[I.length-1]];kj.forEach((j,b)=>ki.forEach((i,a)=>{const k=!a||!b||a==ki.length-1||b==kj.length-1;q.p.push(D.X0+i*2,hg(i,j)-(k?5:.05),-(D.Y1-j*2));q.n.push(...nrm(D.X0+i*2,D.Y1-j*2,1,0))}));const w=ki.length;for(let b=0;b<kj.length-1;b++)for(let a=0;a<w-1;a++){const e=b*w+a;q.ix.push(e,e+w,e+1,e+1,e+w,e+w+1)}R.g=lukk(q,false)}
    // Den fine lages først når ruta trengs
    R.fin=()=>{const q=G(),N=new Map(),pkt=(i,j)=>{const k=j*nx+i;if(!N.has(k)){N.set(k,q.p.length/3);const x=D.X0+i*2,y=D.Y1-j*2;q.p.push(x,hg(i,j),-y);q.n.push(...nrm(x,y,1,iFin(i,j)))}return N.get(k)};
    for(let j=cj;j<ej;j++)for(let i=ci;i<ei;i++){const L=niv(i,j);if(L==1){const a=pkt(i,j),b=pkt(i,j+1),c=pkt(i+1,j),e=pkt(i+1,j+1);q.ix.push(a,b,c,c,b,e);continue}const f=iFin(i,j),b0=q.p.length/3;for(let b=0;b<=L;b++)for(let a=0;a<=L;a++){const x=D.X0+(i+a/L)*2,y=D.Y1-(j+b/L)*2;q.p.push(x,hAt(Math.min(x,D.X0+i*2+1.9999),Math.max(y,D.Y1-j*2-1.9999))+(L>=8?senk(x,y):0),-y);q.n.push(...nrm(x,y,L,f))}for(let b=0;b<L;b++)for(let a=0;a<L;a++){const e=b0+b*(L+1)+a;q.ix.push(e,e+L+1,e+1,e+1,e+L+1,e+L+2)}}
    return R.f=lukk(q,true)}}}
/* ---------- gress, siv og vann ---------- */
const GR=[...K.GRESS,K.SIV].map(({g,m,N},i)=>{const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.receiveShadow=true;M.N=N;scene.add(M);return M}),VA=[],SIVP=[];
D.water.forEach(w=>{const P=pairs(w,1),c=P.reduce((a,q)=>[a[0]+q[0]/P.length,a[1]+q[1]/P.length],[0,0]),s=new THREE.Shape(P.map(p=>new THREE.Vector2(...p))),g=new THREE.ShapeGeometry(s),m=new THREE.Mesh(g,K.VANN);m.rotation.x=-Math.PI/2;m.position.y=w[0]+.22;legg(m);g.computeBoundingSphere();VA.push({c,z:w[0]+.22,P,g,m,a:Math.abs(THREE.ShapeUtils.area(s.getPoints()))});
  P.forEach((p,i)=>{const q=P[(i+1)%P.length],l=dist(p,q);for(let k=0;k<l*(mobil?3:7);k++){const t=rnd(),x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t;if(Math.sin(x*.55+1)+Math.sin(y*.43+x*.2)<-.1)continue;const e=(rnd()-.42)*1.1,L=dist([x,y],c)||1;SIVP.push([x+(x-c[0])/L*e,y+(y-c[1])/L*e,rnd(),.5+rnd()*.95])}})});
let naerV=null;const VM=VA.map(v=>v.m);
/* ---------- trær ---------- */
let SK=[];
for(let i=0;i<D.tree.length;i+=3){const x=D.tree[i],y=D.tree[i+1],H=D.tree[i+2],cl=Math.sin(x*.03+1)+Math.sin(y*.041)+rnd()*1.6-.5,v=Math.abs(Math.sin(x*12.9+y*78.2)*437.5)%1,r=rnd();const a=D.slag&&+D.slag[i/3]?artAv(+D.slag[i/3],v,r,H):H>13&&cl>0?(v<.24?'furu':r<.6?'gran':'gran2'):H>5.5&&v<.42?(r<.5?'bjork':'bjork2'):H<5.2?'busk':(r<.55?'lauv':'lauv2');SK.push({x,y,z:hAt(x,y)-.05,h:H*(a=='busk'?.95:1.04),b:.9+rnd()*.28,art:ART[a],v:rnd()*6.283,l:.86+rnd()*.28,d:0})}
const EK=TR.ekte(150),BI=legg(TR.bilder(SK.length+10));scene.add(EK);
/* ---------- husene på banen ---------- */
 D.build.forEach((b,i)=>{const p=pairs(b,3);const s=new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),hh=b[1]*.62,m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:hh+2,bevelEnabled:false}),[tk[0],vg[i%6]]);m.rotation.x=-Math.PI/2;m.position.y=b[0]-2;m.castShadow=m.receiveShadow=true;legg(m);let bi=0,bl=0;p.forEach((q,j)=>{const l=dist(q,p[(j+1)%p.length]);if(l>bl){bl=l;bi=j}});const q=p[(bi+1)%p.length],a=Math.atan2(q[1]-p[bi][1],q[0]-p[bi][0]),c=Math.cos(a),d=Math.sin(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;p.forEach(([x,y])=>{const u=x*c+y*d,v=-x*d+y*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)});if((u1-u0)*(v1-v0)>1.5*Math.abs(THREE.ShapeUtils.area(s.getPoints())))return;u0-=.5;u1+=.5;v0-=.5;v1+=.5;const vm=(v0+v1)/2,B=b[0]+hh-.1,Tp=b[0]+b[1]+.4,w=(u,v,z)=>[u*c-v*d,z,-(u*d+v*c)],r=[w(u0,v0,B),w(u1,v0,B),w(u1,vm,Tp),w(u0,vm,Tp),w(u1,v1,B),w(u0,v1,B)],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,1,2,0,2,3,3,2,4,3,4,5,0,3,5,1,4,2].flatMap(f=>r[f]),3));g.computeVertexNormals();const R=new THREE.Mesh(g,tk[1+i%2]);R.castShadow=R.receiveShadow=true;legg(R)})
// Kraftlinjer
for(const f of D.power){const q=pairs(f).filter(p=>p[0]>D.X0-50&&p[0]<D.X1+50&&p[1]>D.Y0-50&&p[1]<D.Y1+50),pt=[],tre=std('#5d4a38');q.forEach((p,i)=>{const z=hAt(...p),m=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,11,7),tre),t=new THREE.Mesh(new THREE.BoxGeometry(2.6,.16,.16),tre);m.position.copy(V(p[0],z+5.5,p[1]));t.position.copy(V(p[0],z+10.5,p[1]));const n=q[i+1]||q[i-1];if(n)t.rotation.y=Math.atan2(n[1]-p[1],n[0]-p[0])+Math.PI/2;m.castShadow=t.castShadow=true;legg(m);legg(t);if(i){const a=q[i-1],l=dist(a,p),nx=-(p[1]-a[1])/l,ny=(p[0]-a[0])/l;for(const s of[-1.15,0,1.15])for(let k=0;k<12;k++)for(const e of[k/12,(k+1)/12])pt.push(V(a[0]+(p[0]-a[0])*e+nx*s,hAt(...a)*(1-e)+z*e+10.62-6*e*(1-e),a[1]+(p[1]-a[1])*e+ny*s))}});if(pt.length)legg(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pt),new THREE.LineBasicMaterial({color:0x20262a})))}
// Ringene rundt målene på treningsområdet, lagt oppå bakken
if(D.tr){const p=[],ix=[];D.tr.maal.forEach((c,i)=>{for(const[r,w]of[[9+i*2,.32],[4.5+i,.24]]){const b=p.length/3;for(let k=0;k<=64;k++){const a=k/64*6.2832;for(const s of[-w,w]){const x=c[0]+Math.cos(a)*(r+s),y=c[1]+Math.sin(a)*(r+s);p.push(x,hAt(x,y)+.03,-y)}if(k)ix.push(b+k*2-2,b+k*2-1,b+k*2,b+k*2,b+k*2-1,b+k*2+1)}}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const m=std('#e9efe2',{side:THREE.DoubleSide});m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-3;const M=new THREE.Mesh(g,m);M.receiveShadow=true;M.renderOrder=4;legg(M)}
/* ---------- til landskapet rundt er hentet: kanten føres ut til åser i det fjerne ---------- */
const OML=new THREE.Group();scene.add(OML);{const nx=D.nx,ny=D.ny,k=[],p=[],q=[],c=[],A=lin('#5f8046'),F=lin('#50734c'),cx=(D.X0+D.X1)/2,cy=(D.Y0+D.Y1)/2;for(let i=0;i<nx;i+=5)k.push([i,0]);for(let j=1;j<ny;j+=5)k.push([nx-1,j]);for(let i=nx-2;i>=0;i-=5)k.push([i,ny-1]);for(let j=ny-2;j>=0;j-=5)k.push([0,j]);k.push(k[0]);k.forEach(([i,j],m)=>{const x=D.X0+i*2,y=D.Y1-j*2,z=hts[j*nx+i];[[1,z,0],[1.35,z*.6+28,0],[3,72,.5],[8,150+50*Math.sin(m*.1)+30*Math.sin(m*.28),1]].forEach(([s,h,w])=>{p.push(cx+(x-cx)*s,h,-(cy+(y-cy)*s));const f=A.clone().lerp(F,w);c.push(f.r,f.g,f.b)});if(m)for(let s=0;s<3;s++){const a=(m-1)*4+s;q.push(a,a+4,a+1,a+1,a+4,a+5)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));g.setIndex(q);const M=new THREE.Mesh(g,K.NABO.aas);EGNE.push(M);OML.add(M)}
/* ---------- kart over underlaget: grovt for hele banen, fint rundt hullet ---------- */
let ANDRE=null,GROV=null,NAER=null,boks=null;const slipp=q=>q&&q.forEach(t=>t.dispose&&t.dispose());
function grovt(){slipp(GROV);GROV=K.kart(D,ANDRE,D.X0,D.Y0,D.X1,D.Y1,mobil?1.5:2.4,.4)}
function fint(){const[x0,y0,x1,y1]=boks,S=Math.min(mobil?4:6.5,Math.sqrt((mobil?1.5e6:4.6e6)/((x1-x0)*(y1-y0))));slipp(NAER);NAER=K.kart(D,ANDRE,x0,y0,x1,y1,S,.2);const HS=mobil?1:.5,n=Math.round((x1-x0)/HS)+1,m=Math.round((y1-y0)/HS)+1,H=new Float32Array(n*m);for(let j=0;j<m;j++)for(let i=0;i<n;i++)H[j*n+i]=hV(x0+i*HS,y0+j*HS);const t=new THREE.DataTexture(H,n,m,THREE.RedFormat,THREE.FloatType);t.needsUpdate=true;NAER.push(t);NAER.hb=[x0,y0,HS,n,m]}
// Materialene er felles, så banen som vises, må legge inn sine kart
function ibruk(){[KART.uM1.value,KART.uM2.value]=NAER;KART.uMB.value.copy(NAER[2]);[KART.uL1.value,KART.uL2.value]=GROV;KART.uLB.value.copy(GROV[2]);HU.uH.value=NAER[3];HU.uHB.value.set(NAER.hb[0],NAER.hb[1],NAER.hb[2],0);HU.uHN.value.set(NAER.hb[3],NAER.hb[4])}
function skygge(){const P=LINJE,m=95,x0=Math.min(...P.map(p=>p[0]))-m,x1=Math.max(...P.map(p=>p[0]))+m*.8,y0=Math.min(...P.map(p=>p[1]))-m*.6,y1=Math.max(...P.map(p=>p[1]))+m*.7,mx=(x0+x1)/2,my=(y0+y1)/2,z=hAt(mx,my);sol.target.position.copy(V(mx,z,my));sol.position.copy(sol.target.position).addScaledVector(solR,500);sol.updateMatrixWorld();sol.target.updateMatrixWorld();const M=new THREE.Matrix4().lookAt(sol.position,sol.target.position,new THREE.Vector3(0,1,0)).setPosition(sol.position).invert(),b=new THREE.Box3();for(const x of[x0,x1])for(const y of[y0,y1])for(const q of[z-14,z+24])b.expandByPoint(V(x,q,y).applyMatrix4(M));const c=sol.shadow.camera;c.left=b.min.x;c.right=b.max.x;c.bottom=b.min.y;c.top=b.max.y;c.near=Math.max(5,-b.max.z-60);c.far=-b.min.z+60;c.updateProjectionMatrix()}
/* Nytt hull. P er utslaget, landingspunktene og flagget */
function hull(P){LINJE=P.length>1?P.map(p=>[...p]):[P[0],[P[0][0]+1,P[0][1]]];const n=LINJE.length,a=n>2?LINJE[n-2]:LINJE[0],b=LINJE[n-1],l=dist(a,b)||1;uAk.value.set((b[0]-a[0])/l,(b[1]-a[1])/l,b[0],b[1]);const X=LINJE.map(p=>p[0]),Y=LINJE.map(p=>p[1]);
  boks=[Math.max(D.X0,Math.min(...X)-80),Math.max(D.Y0,Math.min(...Y)-80),Math.min(D.X1,Math.max(...X)+80),Math.min(D.Y1,Math.max(...Y)+80)];if(!GROV)grovt();fint();
  for(const R of RUTER){R.d=tilLinje(R.x,R.y);const f=R.d<170;if(f&&!R.f)R.fin();if(R.f)R.f.visible=f;R.g.visible=!f}
  for(const t of SK)t.d=tilLinje(t.x,t.y);let best=0;naerV=null;for(const v of VA){v.m.material=K.VANN;const d=Math.min(...v.P.map(p=>tilLinje(...p))),w=v.a/(1+Math.max(0,d-15)/12);if(d<70&&v.a>120&&w>best){best=w;naerV=v}}if(naerV)naerV.m.material=K.VSPEIL;SP.paa.value=0;
  const A=K.SIV.g.attributes.iR;let k=0;for(const q of SIVP){if(k>=K.SIVN)break;if(q[0]<boks[0]+2||q[1]<boks[1]+2||q[0]>boks[2]-2||q[1]>boks[3]-2||tilLinje(q[0],q[1])>70)continue;A.setXYZW(k++,...q)}A.needsUpdate=true;GR[3].N=k;K.SIV.g.instanceCount=k;
  ibruk();sett({});skygge();ren.shadowMap.needsUpdate=true}
// Skyggene regnes ut én gang per hull, med alle trærne i nærheten
const skK=new THREE.PerspectiveCamera(1,1,.1,.2);skK.position.set(0,-900,0);let skM=null;
function skygger(){EK.sett(SK.filter(t=>t.d<125));ren.shadowMap.needsUpdate=true;skM=skM||new THREE.WebGLRenderTarget(4,4);const g=ren.getRenderTarget();ren.setRenderTarget(skM);ren.render(scene,skK);ren.setRenderTarget(g);sist=null}
/* ---------- kvalitet og oppdatering ---------- */
let sist=null,bildeNr=0;const KV=KJ.KV=KJ.KV||{gress:1,tre:mobil?34:62,speil:mobil?.4:.6};const sett=q=>{Object.assign(KV,q);GR.forEach((m,i)=>{if(i<3)m.geometry.instanceCount=Math.round(m.N*KV.gress);m.visible=KV.gress>0&&m.N>0});sist=null};
const plan=new THREE.Plane(),q4=new THREE.Vector4(),cp=new THREE.Vector4(),up=new THREE.Vector3(0,1,0),rm=new THREE.Matrix4(),fr=new THREE.Frustum(),pm=new THREE.Matrix4();
function speil(cam){SP.paa.value=0;if(!naerV||!KV.speil||cam.position.y<naerV.z+.05)return;naerV.m.updateMatrixWorld();if(!naerV.g.boundingSphere)naerV.g.computeBoundingSphere();fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));if(!fr.intersectsObject(naerV.m)||dist([cam.position.x,-cam.position.z],naerV.c)>330)return;
  const s=ren.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar(KV.speil).floor();if(!SP.rt||SP.rt.width!=s.x||SP.rt.height!=s.y){if(SP.rt)SP.rt.dispose();SP.rt=new THREE.WebGLRenderTarget(s.x,s.y,{encoding:THREE.sRGBEncoding,format:THREE.RGBAFormat});spU.uSp.value=SP.rt.texture;VM.forEach(m=>{if(m==naerV.m)m.material.uniforms.uSp.value=SP.rt.texture})}
  const P=new THREE.Vector3(naerV.c[0],naerV.z,-naerV.c[1]),c=SP.cam,pos=cam.position.clone();pos.y=2*P.y-pos.y;rm.extractRotation(cam.matrixWorld);const L=new THREE.Vector3(0,0,-1).applyMatrix4(rm).add(cam.position);L.y=2*P.y-L.y;c.position.copy(pos);c.up.set(0,1,0).applyMatrix4(rm);c.up.y*=-1;c.up.negate();c.up.set(0,1,0).applyMatrix4(rm).reflect(up);c.lookAt(L);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.copy(cam.projectionMatrix);
  SP.mat.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);SP.mat.multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  plan.setFromNormalAndCoplanarPoint(up,P).applyMatrix4(c.matrixWorldInverse);cp.set(plan.normal.x,plan.normal.y,plan.normal.z,plan.constant);const e=c.projectionMatrix.elements;q4.x=(Math.sign(cp.x)+e[8])/e[0];q4.y=(Math.sign(cp.y)+e[9])/e[5];q4.z=-1;q4.w=(1+e[10])/e[14];cp.multiplyScalar(2/cp.dot(q4));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1-.003;e[14]=cp.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const g=GR.map(m=>m.visible);GR.forEach(m=>m.visible=false);VM.forEach(m=>m.visible=false);EK.visible=!mobil;const r=ren.getRenderTarget();if(mobil)BI.sett(SK);ren.setRenderTarget(SP.rt);ren.clear();ren.render(scene,c);ren.setRenderTarget(r);if(mobil){EK.visible=true;BI.sett(BI.L||SK)}GR.forEach((m,i)=>m.visible=g[i]);VM.forEach(m=>m.visible=true);SP.paa.value=1}
function oppdater(cam,t){if(KART.uL1.value!=GROV[0]||KART.uM1.value!=NAER[0])ibruk();if(ren.shadowMap.needsUpdate){ren.shadowMap.needsUpdate=false;skygger()}felles.uTid.value=t;felles.uDis.value=1/2700*Math.min(1,2300/scene.fog.far)/(1+Math.max(0,cam.position.y-280)/350);himmel.position.copy(cam.position);const d=new THREE.Vector3();cam.getWorldDirection(d);const x=cam.position.x,y=-cam.position.z,l=Math.hypot(d.x,d.z)||1;const el=Math.asin(Math.max(-1,Math.min(1,d.y))),ty=Math.tan(cam.fov*Math.PI/360)*1.25,hv_=Math.atan(ty*cam.aspect/Math.max(.2,Math.cos(Math.min(1.4,Math.abs(el)+Math.atan(ty)))))+.12;HU.uSyn.value.set(d.x/l,d.z/l,Math.abs(el)>1?-2:Math.cos(Math.min(3.1,hv_)));HU.uCam.value.set(x+d.x/l*(mobil?6:9),y-d.z/l*(mobil?6:9));
  // Høyt oppe trengs verken gress eller nære trær
  const o=cam.position.y-hAt(x,y);for(let i=0;i<4;i++)GR[i].visible=KV.gress>0&&GR[i].N>0&&o<60;const r=o>90?0:KV.tre;
  if(!sist||Math.hypot(sist[0]-x,sist[1]-y)>3||sist[2]!=r){sist=[x,y,r];const N=[],F=[];for(const q of SK)(Math.hypot(q.x-x,q.y-y)<r?N:F).push(q);EK.sett(N);BI.L=F;BI.sett(F)}
  if(!mobil||++bildeNr%2||!SP.paa.value)speil(cam)}
/* Landskapet rundt er på plass. Hullene på de andre banene males på der de går inn på denne, og trærne som står i veien for dem, tas bort */
function nabo(mal,iVeien,andre){OML.visible=false;ANDRE=andre;SK=SK.filter(t=>!iVeien([t.x,t.y,t.h]));grovt();if(boks){fint();ibruk()}ren.shadowMap.needsUpdate=true;sist=null}
/* ---------- skilt på utslaget ---------- */
let sk=null;const logo=new Image();function skilt(h,nr,tee,mot,rek){if(!sk){const c=document.createElement('canvas');c.width=640;c.height=720;sk=new THREE.Group();sk.c=c;sk.t=new THREE.CanvasTexture(c);sk.t.encoding=THREE.sRGBEncoding;sk.t.anisotropy=8;const tre=std('#6b4a2e');for(const x of[-.62,.62]){const m=new THREE.Mesh(new THREE.BoxGeometry(.09,2.2,.09),tre);m.position.set(x,1.1,-.06);m.castShadow=true;sk.add(m)}const pl=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.68,.05),std('#f7f7f2'));pl.position.set(0,1.42,0);pl.castShadow=true;const b=new THREE.Mesh(new THREE.PlaneGeometry(1.46,1.6425),std('#ffffff',{map:sk.t,roughness:.6}));b.position.set(0,1.42,.028);b.receiveShadow=true;sk.add(pl,b);scene.add(sk)}
  const T_=h.tee[tee],l=dist(T_,mot),d=[(mot[0]-T_[0])/l,(mot[1]-T_[1])/l],x=T_[0]+d[0]*8-d[1]*3.1,y=T_[1]+d[1]*8+d[0]*3.1;sk.position.copy(V(x,hAt(x,y),y));sk.rotation.y=Math.atan2(-d[0],d[1])+.32;
  const tegn=()=>{const g=sk.c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,640,720);if(h.ny){g.fillStyle='#174a2b';g.textAlign='center';g.font="700 88px 'Familjen Grotesk',sans-serif";g.fillText(GolfNye.baner[h.ny-1].navn,320,150,600);g.font="600 64px 'Familjen Grotesk',sans-serif";g.fillText(h.navn,320,262,600)}else if(logo.complete&&logo.naturalWidth){const k=Math.min(490/logo.naturalWidth,320/logo.naturalHeight);g.drawImage(logo,320-logo.naturalWidth*k/2,18,logo.naturalWidth*k,logo.naturalHeight*k)}else{g.fillStyle='#174a2b';g.textAlign='center';g.font="700 84px 'Familjen Grotesk',sans-serif";g.fillText(GT.kort,320,215,600)}g.fillStyle='#174a2b';g.fillRect(0,360,640,200);g.fillStyle='#fff';g.textAlign='center';g.font="700 104px 'Familjen Grotesk',sans-serif";g.fillText('Hull '+nr,320,462);g.font="600 52px 'Familjen Grotesk',sans-serif";g.fillText('Par '+h.par+'   '+h.len[tee]+' m',320,530);
    // Banerekorden på gul plate nederst
    g.fillStyle='#f7c600';g.fillRect(0,560,640,160);g.fillStyle='#12331f';const F_="'Familjen Grotesk',sans-serif";g.font='600 44px '+F_;g.fillText(rek?'Banerekord, '+rek.slag+' slag':'Banerekord',320,612);let px=80;const t=rek?rek.navn:'Ledig. Ta den!';do{g.font='700 '+px+'px '+F_;px-=3}while(g.measureText(t).width>600&&px>30);g.fillText(t,320,690);sk.t.needsUpdate=true};sk.tegn=tegn;tegn();if(!logo.src){logo.onload=()=>{sk.tegn();o.tegn&&o.tegn()};logo.src=GT.klubb.logo?GT.fil(GT.klubb.logo):'data:,'}}
// Rydder grafikkminnet når en annen bane skal vises. Det som er felles, beholdes
function rydd(){for(const m of EGNE){m.geometry.dispose()}EK.children.forEach(m=>m.dispose&&m.dispose());slipp(GROV);slipp(NAER);GROV=NAER=null;if(sk){sk.t.dispose();sk.children.forEach(m=>m.geometry.dispose())}if(skM)skM.dispose();if(sol.shadow.map){sol.shadow.map.dispose();sol.shadow.map=null}KART.uL1.value=KART.uM1.value=null}
return{ny:true,scene,V,hAt,hull,gress(){},skilt,rydd,nabo,lett(){},sett,senk,ball:p=>HU.uBall.value.set(p[0],p[1]),NABO:K.NABO,sol,KV,tid:(t,cam)=>{if(!NAER)hull([D.holes[0].tee[0],D.holes[0].pin]);oppdater(cam,t)}}}
return Object.assign(lag,{start})})();
