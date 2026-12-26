// 3D-modellen av banen, brukt av golfspillet.
// lagBane(D, hts, renderer) gir en ferdig scene med terreng, vann, hus, trær og kraftlinje.
window.lagBane=(D,hts,ren,valg={})=>{
const H=D.holes,V=(x,h,y)=>new THREE.Vector3(x,h,-y),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const hAt=valg.hoyde;
const pairs=f=>{const o=[];for(let i=0;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o};
const fin=!!valg.fin,TID={value:0},lin=c=>new THREE.Color(c).convertSRGBToLinear();
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
function ground(){
  const S=Math.min(valg.S||4,ren.capabilities.maxTextureSize/(D.Y1-D.Y0)),c=document.createElement('canvas'),W=D.X1-D.X0,L=D.Y1-D.Y0;c.width=W*S;c.height=L*S;
  const g=c.getContext('2d',{willReadFrequently:true});g.scale(S,S);g.translate(-D.X0,D.Y1);g.scale(1,-1);g.lineJoin=g.lineCap='round';
  const P=(f,k=0)=>{g.beginPath();for(let i=k;i<f.length;i+=2)g[i==k?'moveTo':'lineTo'](f[i],f[i+1]);};
  g.fillStyle='#6f9148';g.fillRect(D.X0,D.Y0,W,L);
  const fc=['#a9a75c','#83a050','#4c6a37','#7d9a56'];for(const f of D.field){P(f,1);g.closePath();g.fillStyle=fc[f[0]];g.fill()}
  for(let i=0;i<5200;i++){const r=1+rnd()*7;g.fillStyle=['#466b2c','#8ea655','#567d38','#a9ab5c'][i&3];g.globalAlpha=.12;g.beginPath();g.ellipse(D.X0+rnd()*W,D.Y0+rnd()*L,r*1.8,r,rnd()*3,0,7);g.fill()}
  for(let i=0;i<26000;i++){g.globalAlpha=.16;g.fillStyle=i&1?'#3f6129':'#b0b565';g.fillRect(D.X0+rnd()*W,D.Y0+rnd()*L,.35,.8)}
  g.globalAlpha=1;
  for(let i=0;i<D.tree.length;i+=3){g.fillStyle='#2f4a2533';g.beginPath();g.arc(D.tree[i],D.tree[i+1],1.2+D.tree[i+2]*.2,0,7);g.fill()}
  for(const s of D.stream){P(s);g.strokeStyle='#4f7f8d';g.lineWidth=1.1;g.stroke()}
  D.fair.forEach(f=>{const n=f[0]-1;P(f,1);g.closePath();g.strokeStyle='#5f9143';g.lineWidth=5;g.stroke();g.fillStyle='#74a94f';g.fill();g.save();g.clip();
    const h=H[n],a=h.land[0]||h.tee[0],b=h.pin,ang=Math.atan2(b[1]-a[1],b[0]-a[0]);g.translate(b[0],b[1]);g.rotate(ang);g.fillStyle='#82b75b';for(let k=-14;k<14;k+=2)g.fillRect(-500,k*4.5,620,4.5);g.restore()});
  // treningsområdet: klippet gress, grus ved mattene og ringer rundt målene
  if(D.tr){for(const[f,a,b]of[[D.tr.range,'#74a550','#7eae58'],[D.tr.klipp,'#6fa64b','#7ab154']]){P(f);g.closePath();g.strokeStyle='#64934a';g.lineWidth=4;g.stroke();g.fillStyle=a;g.fill();g.save();g.clip();g.translate(D.tr.matter[0][0],D.tr.matter[0][1]);g.rotate(D.tr.ret);g.fillStyle=b;for(let k=-20;k<30;k+=2)g.fillRect(-200,k*5,480,5);g.restore()}
    const m=D.tr.matter,e=m[m.length-1];g.strokeStyle='#b9ae97';g.lineWidth=5;g.lineCap='butt';g.beginPath();g.moveTo(m[0][0]-3,m[0][1]-2);g.lineTo(e[0]+3,e[1]+2);g.stroke();g.lineCap='round';D.tr.maal.forEach((p,i)=>{for(const[q,w]of[[9+i*2,.7],[4.5+i,.5]]){g.strokeStyle='#ffffffd0';g.lineWidth=w;g.beginPath();g.arc(p[0],p[1],q,0,7);g.stroke()}})}
  for(const r of D.road){P(r,2);if(r[0]>4){g.strokeStyle='#8c9a68';g.lineWidth=r[0]+2;g.stroke()}g.strokeStyle=r[1]?'#b9ab8c':'#85878a';g.lineWidth=r[0];g.stroke()}
  for(const f of D.green){P(f);g.closePath();g.strokeStyle='#7cba55';g.lineWidth=4.5;g.stroke();g.fillStyle='#93c767';g.fill();g.save();g.clip();g.fillStyle='#9fd074';for(let k=-400;k<500;k+=3)g.fillRect(-400,k*1.0-0,900,1.5);g.restore()}
  for(const f of D.bunker){P(f);g.closePath();g.strokeStyle='#567f38';g.lineWidth=1.8;g.stroke();g.fillStyle='#ecdcb0';g.fill();g.strokeStyle='#cdb67e';g.lineWidth=.4;g.stroke()}
  for(const f of D.water){P(f,1);g.closePath();g.strokeStyle='#6d7844';g.lineWidth=2.6;g.stroke();g.fillStyle='#2f6275';g.fill()}
  H.forEach((h,n)=>h.tee.forEach(t=>{const q=h.land[0]||h.pin;g.save();g.translate(t[0],t[1]);g.rotate(Math.atan2(q[1]-t[1],q[0]-t[0]));g.fillStyle='#5b9440';g.fillRect(-6,-4,9,8);g.fillStyle='#8ccb62';g.fillRect(-5.4,-3.4,7.8,6.8);g.restore()}));
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());return t}

// Gress med korn som bare vises tett på
// Myk støy, brukt i skyer, vann og gress
function stoy(n=128){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n),v=new Float32Array(n*n);for(const[k,a]of[[8,.5],[16,.27],[32,.15],[64,.08]]){const q=[...Array(k*k)].map(rnd),f=t=>t*t*(3-2*t);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x*k/n,w=y*k/n,i=u|0,j=w|0,s=f(u-i),t=f(w-j),z=(a,b)=>q[(b%k)*k+a%k];v[y*n+x]+=a*((z(i,j)*(1-s)+z(i+1,j)*s)*(1-t)+(z(i,j+1)*(1-s)+z(i+1,j+1)*s)*t)}}for(let i=0;i<n*n;i++){const b=v[i]*255;d.data.set([b,b,b,255],i*4)}g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const STOY=stoy();
function jord(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),d=g.createImageData(256,256);for(let i=0;i<65536;i++){const v=110+rnd()*145|0;d.data.set([v,v,v,255],i*4)}g.putImageData(d,0,0);const n=new THREE.CanvasTexture(c);n.wrapS=n.wrapT=THREE.RepeatWrapping;n.generateMipmaps=true;
  const m=new THREE.MeshLambertMaterial({map:ground()});m.onBeforeCompile=s=>{s.uniforms.korn={value:n};s.uniforms.myk={value:STOY};s.fragmentShader='uniform sampler2D korn,myk;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  { float av=1./gl_FragCoord.w; float k1=texture2D(korn,vUv*vec2(${((D.X1-D.X0)/9).toFixed(1)},${((D.Y1-D.Y0)/9).toFixed(1)})).r, k2=texture2D(korn,vUv*vec2(${((D.X1-D.X0)/47).toFixed(1)},${((D.Y1-D.Y0)/47).toFixed(1)})).r; float k3=texture2D(myk,vUv*vec2(${((D.X1-D.X0)/70).toFixed(1)},${((D.Y1-D.Y0)/70).toFixed(1)})).r,k4=texture2D(myk,vUv*vec2(${((D.X1-D.X0)/5).toFixed(1)},${((D.Y1-D.Y0)/5).toFixed(1)})).r;diffuseColor.rgb*=vec3(.8,.84,.78)+vec3(.42,.32,.36)*k3;diffuseColor.rgb*=1.+(k4-.5)*.22*smoothstep(60.,6.,av);diffuseColor.rgb*=1.+(k1-.7)*.34*smoothstep(26.,3.,av)+(k2-.7)*.2*smoothstep(140.,20.,av); }`)};return m}
const lam=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:new THREE.Color(c).convertSRGBToLinear()},o));
function merge(list){const p=[],n=[],c=[];for(const [g0,col] of list){const g=g0.index?g0.toNonIndexed():g0,a=g.attributes.position.array,b=g.attributes.normal.array,k=new THREE.Color(col).convertSRGBToLinear();for(let i=0;i<a.length;i+=3){p.push(a[i],a[i+1],a[i+2]);n.push(b[i],b[i+1],b[i+2]);const s=.72+.4*a[i+1];c.push(k.r*s,k.g*s,k.b*s)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}
function trees(){
  const cone=(r,h,y)=>new THREE.ConeGeometry(r,h,8,1,true).translate(0,y,0),blob=(r,x,y,z)=>{const g=new THREE.IcosahedronGeometry(r,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const s=1+.12*Math.sin(a.getX(i)*41+a.getY(i)*57+a.getZ(i)*33);a.setXYZ(i,a.getX(i)*s,a.getY(i)*s*1.15,a.getZ(i)*s)}g.computeVertexNormals();return g.translate(x,y,z)};
  const tr=new THREE.CylinderGeometry(.012,.022,.4,5).translate(0,.2,0);
  const gran=merge([[tr,'#5a4530'],[cone(.2,.5,.38),'#2f5a33'],[cone(.155,.42,.6),'#356338'],[cone(.1,.32,.84),'#3d6d3d']]);
  const lauv=merge([[tr,'#cfc9ba'],[blob(.23,0,.6,0),'#5f8f3c'],[blob(.17,.13,.46,.06),'#578737'],[blob(.16,-.1,.5,-.1),'#669745'],[blob(.15,.02,.82,.03),'#6d9f49']]);
  const granF=merge([[cone(.2,.55,.4),'#2f5a33'],[cone(.12,.5,.74),'#3a6a3b']].map(([g,c],i)=>[new THREE.ConeGeometry(i?.12:.2,.55,5,1,true).translate(0,i?.74:.4,0),c]));
  const lauvF=merge([[.25,0,.58,0,'#5f8f3c'],[.18,.1,.78,.03,'#6d9f49']].map(([q,x,y,z,c])=>[new THREE.IcosahedronGeometry(q,0).scale(1,1.15,1).translate(x,y,z),c]));
  const A=[[],[],[],[]];for(let i=0;i<D.tree.length;i+=3){const x=D.tree[i],y=D.tree[i+1],h=D.tree[i+2];const cl=Math.sin(x*.03+1)+Math.sin(y*.041)+rnd()*1.6-.5;A[h>13&&cl>0?0:1].push([x,y,h])}
  // skog utenfor det målte området, bare som bakgrunn
  const cx=(D.X0+D.X1)/2,cy=(D.Y0+D.Y1)/2,hw=(D.X1-D.X0)/2,hl=(D.Y1-D.Y0)/2;
  for(let i=0;i<9000&&A[2].length+A[3].length<(valg.lav?900:2600);i++){const x=cx+(rnd()-.5)*1500,y=cy+(rnd()-.5)*2200,s=Math.max(Math.abs(x-cx)/hw,Math.abs(y-cy)/hl);if(s<1.03||s>2.6||Math.sin(x*.011+2)+Math.sin(y*.009+x*.004)+Math.sin(y*.021)*.6<.35)continue;
    const z=hAt(cx+(x-cx)/s,cy+(y-cy)/s),m=z*.6+28,g=s<1.35?z+(m-z)*(s-1)/.35:m+(72-m)*(s-1.35)/1.65;A[rnd()<.7?2:3].push([x,y,12+rnd()*9,g])}
  A.forEach((L,k)=>{const m=new THREE.InstancedMesh([gran,lauv,granF,lauvF][k],new THREE.MeshLambertMaterial({vertexColors:true}),L.length),o=new THREE.Object3D(),c=new THREE.Color();L.forEach(([x,y,h,g],i)=>{o.position.set(x,(g===undefined?hAt(x,y):g)-.2,-y);o.rotation.y=rnd()*6;const w=h*(k&1?(h<7?1.25:.85):.85)*(.9+rnd()*.3);o.scale.set(w,h*1.04,w);o.updateMatrix();m.setMatrixAt(i,o.matrix);const s=.8+rnd()*.4;c.setRGB(s*(.92+rnd()*.2),s,s*.9);m.setColorAt(i,c)});m.castShadow=k<2;m.receiveShadow=false;m.frustumCulled=false;scene.add(m);if(k<2)TRAER[k]={m,L}})}
const TRAER=[];


const scene=new THREE.Scene(),dis=lin('#cfe0e6');scene.background=dis;scene.fog=new THREE.Fog(dis,260,2300);
scene.add(new THREE.HemisphereLight(0xcfe4ff,0x6b7a4a,.66));const sun=new THREE.DirectionalLight(0xffecc8,1.12);sun.position.set(-520,430,330);sun.target.position.set(-150,70,80);scene.add(sun,sun.target);
const solR=sun.position.clone().sub(sun.target.position).normalize();
const himmel=new THREE.Mesh(new THREE.SphereGeometry(3000,24,14),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{myk:{value:STOY},tid:TID,sol:{value:solR},topp:{value:lin('#3f86c9')},midt:{value:lin('#9cc7e6')},bunn:{value:dis}},vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D myk;uniform float tid;uniform vec3 sol,topp,midt,bunn;varying vec3 r;void main(){vec3 d=normalize(r);float h=max(d.y,0.);vec3 c=mix(bunn,midt,smoothstep(0.,.16,h));c=mix(c,topp,smoothstep(.1,.75,h));
 float s=max(dot(d,sol),0.);c+=vec3(1.,.82,.5)*(pow(s,8.)*.16+pow(s,350.)*1.5);
 vec2 u=d.xz/(d.y+.12);float a=texture2D(myk,u*.11+tid*.0011).r*.62+texture2D(myk,u*.31-tid*.0017).r*.38;float k=smoothstep(.5,.72,a)*smoothstep(.02,.2,h);float l=texture2D(myk,u*.11+sol.xz*.03+tid*.0011).r;
 c=mix(c,mix(vec3(.98),vec3(.62,.69,.78),smoothstep(.45,.8,l)),k*.88);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 }`}));himmel.renderOrder=-10;himmel.frustumCulled=false;scene.add(himmel);
sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-560;sc.right=560;sc.top=430;sc.bottom=-430;sc.near=50;sc.far=1500;const ms=Math.min(valg.skygge||4096,ren.capabilities.maxTextureSize);sun.shadow.mapSize.set(ms,ms);sun.shadow.bias=-.0012;sun.shadow.normalBias=.6;
{
  // terreng
  const n=D.nx*D.ny,pos=new Float32Array(n*3),uv=new Float32Array(n*2),ix=new Uint32Array((D.nx-1)*(D.ny-1)*6);let k=0;
  for(let j=0;j<D.ny;j++)for(let i=0;i<D.nx;i++){const o=j*D.nx+i;pos.set([D.X0+i*2,hts[o],-(D.Y1-j*2)],o*3);uv.set([i/(D.nx-1),1-j/(D.ny-1)],o*2);if(i<D.nx-1&&j<D.ny-1){ix.set([o,o+D.nx,o+1,o+1,o+D.nx,o+D.nx+1],k);k+=6}}
  let G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('uv',new THREE.BufferAttribute(uv,2));G.setIndex(new THREE.BufferAttribute(ix,1));G.computeVertexNormals();
  const JM=jord(),T=new THREE.Mesh(G,JM);T.receiveShadow=true;T.castShadow=true;scene.add(T);
  // Greenene har finere trekanter. Rutene de dekker, tas ut av det grove terrenget, og lyset jevnes ut mot kanten så skjøten ikke synes
  if(D.finR&&D.fin.length){const N=G.attributes.normal,ny=new Uint32Array(ix.length);let m=0;for(let j=0,q=0;j<D.ny-1;j++)for(let i=0;i<D.nx-1;i++,q+=6)if(!D.finR[j*D.nx+i]){ny.set(ix.subarray(q,q+6),m);m+=6}
    for(const p of D.fin){const c=p.nx*p.ny,po=new Float32Array(c*3),no=new Float32Array(c*3),u=new Float32Array(c*2),f=new Uint32Array((p.nx-1)*(p.ny-1)*6);let t=0;for(let j=0;j<p.ny;j++)for(let i=0;i<p.nx;i++){const o=j*p.nx+i,z=(a,b)=>p.z[Math.max(0,Math.min(p.ny-1,b))*p.nx+Math.max(0,Math.min(p.nx-1,a))],gx=(z(i+1,j)-z(i-1,j)),gz=(z(i,j+1)-z(i,j-1)),l=Math.hypot(gx,gz,1),e=Math.min(1,Math.min(i,j,p.nx-1-i,p.ny-1-j)/5),I=p.i+(i>>2),J=p.j+(j>>2),a=(i&3)/4,b=(j&3)/4,I2=Math.min(D.nx-1,I+1),J2=Math.min(D.ny-1,J+1);
        const g=k=>{const w=(x,y)=>N.array[(y*D.nx+x)*3+k];return(w(I,J)*(1-a)+w(I2,J)*a)*(1-b)+(w(I,J2)*(1-a)+w(I2,J2)*a)*b},n=[-gx/l,1/l,-gz/l].map((v,k)=>v*e+g(k)*(1-e)),L=Math.hypot(...n);po.set([D.X0+p.i*2+i/2,p.z[o],-(D.Y1-p.j*2-j/2)],o*3);no.set(n.map(v=>v/L),o*3);u.set([(p.i+i/4)/(D.nx-1),1-(p.j+j/4)/(D.ny-1)],o*2);if(i<p.nx-1&&j<p.ny-1){f.set([o,o+p.nx,o+1,o+1,o+p.nx,o+p.nx+1],t);t+=6}}
      const F=new THREE.BufferGeometry();F.setAttribute('position',new THREE.BufferAttribute(po,3));F.setAttribute('normal',new THREE.BufferAttribute(no,3));F.setAttribute('uv',new THREE.BufferAttribute(u,2));F.setIndex(new THREE.BufferAttribute(f,1));const M=new THREE.Mesh(F,JM);M.receiveShadow=true;scene.add(M)}
    G.setIndex(new THREE.BufferAttribute(ny.slice(0,m),1))}
  // omland: kanten føres ut til en flate i det fjerne
  const ring=[];for(let i=0;i<D.nx;i++)ring.push([i,0]);for(let j=1;j<D.ny;j++)ring.push([D.nx-1,j]);for(let i=D.nx-2;i>=0;i--)ring.push([i,D.ny-1]);for(let j=D.ny-2;j>=0;j--)ring.push([0,j]);
  const rp=[],rc=[],ri=[],cx=(D.X0+D.X1)/2,cy=(D.Y0+D.Y1)/2,cA=new THREE.Color('#6f9148').convertSRGBToLinear(),cB=new THREE.Color('#5b7f55').convertSRGBToLinear();
  ring.forEach(([i,j],m)=>{const x=D.X0+i*2,y=D.Y1-j*2,z=hts[j*D.nx+i];[[1,z,0],[1.35,z*.6+70*.4,0],[3,72,.5],[9,74+30*Math.sin(m*.021)+22*Math.sin(m*.057),1]].forEach(([s,q,w])=>{rp.push(cx+(x-cx)*s,q,-(cy+(y-cy)*s));const c=cA.clone().lerp(cB,w);rc.push(c.r,c.g,c.b)});if(m)for(let s=0;s<3;s++){const a=(m-1)*4+s;ri.push(a,a+4,a+1,a+1,a+4,a+5)}});
  G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));G.setAttribute('color',new THREE.Float32BufferAttribute(rc,3));G.setIndex(ri);G.setAttribute('normal',new THREE.Float32BufferAttribute(rp.map((_,i)=>i%3==1?1:0),3));scene.add(new THREE.Mesh(G,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));
  // vann
  const wm=new THREE.MeshPhongMaterial({color:lin('#2c6f86'),specular:0x141210,shininess:180});wm.onBeforeCompile=q=>{q.uniforms.myk={value:STOY};q.uniforms.tid=TID;q.uniforms.him={value:lin('#a9cfe6')};q.vertexShader='varying vec3 vW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    q.fragmentShader='varying vec3 vW;uniform sampler2D myk;uniform float tid;uniform vec3 him;\n'+q.fragmentShader.replace('#include <normal_fragment_maps>',`vec2 a=vW.xz*.16+vec2(tid*.021,tid*.013),b=vW.xz*.41-vec2(tid*.03,tid*.017);float e=.02;float n0=texture2D(myk,a).r+texture2D(myk,b).r*.5;vec2 gr=vec2(texture2D(myk,a+vec2(e,0.)).r+texture2D(myk,b+vec2(e,0.)).r*.5-n0,texture2D(myk,a+vec2(0.,e)).r+texture2D(myk,b+vec2(0.,e)).r*.5-n0);normal=normalize((viewMatrix*vec4(-gr.x*.8,1.,-gr.y*.8,0.)).xyz);`)
     .replace('#include <tonemapping_fragment>','float fr=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.6);gl_FragColor.rgb=mix(gl_FragColor.rgb,him,fr*.8);\n#include <tonemapping_fragment>')};
  for(const w of D.water){const s=new THREE.Shape(pairs(w.slice(1)).map(p=>new THREE.Vector2(p[0],p[1]))),m=new THREE.Mesh(new THREE.ShapeGeometry(s),wm);m.rotation.x=-Math.PI/2;m.position.y=w[0]+.22;m.receiveShadow=true;scene.add(m)}
  // hus
  const wc=['#9b3226','#e9e4d6','#b98a55','#d9d2bf','#8c5a36','#a33b2c'],roof=lam('#3b3f42'),vegg=wc.map(f=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=f;g.fillRect(0,0,128,128);for(let i=0;i<16;i++){g.fillStyle=i&1?'#00000018':'#ffffff10';g.fillRect(i*8,0,1.6,128)}g.fillStyle='#f4f1e8';g.fillRect(40,38,48,54);g.fillStyle='#33475a';g.fillRect(45,43,17,44);g.fillRect(66,43,17,44);g.fillStyle='#8fb0c455';g.fillRect(45,43,17,14);g.fillRect(66,43,17,14);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/3.4,1/3);t.offset.y=1/3;t.anisotropy=4;return new THREE.MeshLambertMaterial({map:t})});
  D.build.forEach((b,i)=>{const p=pairs(b.slice(3)),s=new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],q[1])));const hh=b[1]*.62,m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:hh+2,bevelEnabled:false}),[roof,vegg[i%6]]);m.rotation.x=-Math.PI/2;m.position.y=b[0]-2;m.castShadow=m.receiveShadow=true;scene.add(m);
    // saltak langs lengste side
    let bi=0,bl=0;p.forEach((q,j)=>{const l=dist(q,p[(j+1)%p.length]);if(l>bl){bl=l;bi=j}});const q=p[(bi+1)%p.length],a=Math.atan2(q[1]-p[bi][1],q[0]-p[bi][0]),c=Math.cos(a),d=Math.sin(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;p.forEach(([x,y])=>{const u=x*c+y*d,v=-x*d+y*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)});
    if((u1-u0)*(v1-v0)>1.5*Math.abs(THREE.ShapeUtils.area(s.getPoints())))return;u0-=.5;u1+=.5;v0-=.5;v1+=.5;const vm=(v0+v1)/2,B=b[0]+hh-.1,Tp=b[0]+b[1]+.4,w=(u,v,h)=>[u*c-v*d,h,-(u*d+v*c)],r=[w(u0,v0,B),w(u1,v0,B),w(u1,vm,Tp),w(u0,vm,Tp),w(u1,v1,B),w(u0,v1,B)],F=[0,1,2,0,2,3,3,2,4,3,4,5,0,3,5,1,4,2],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(F.flatMap(f=>r[f]),3));g.computeVertexNormals();const rm=new THREE.Mesh(g,lam(i%3?'#474b4e':'#7a4538',{side:THREE.DoubleSide}));rm.castShadow=true;scene.add(rm)});
  // kraftlinje
  for(const f of D.power){const q=pairs(f).filter(p=>p[0]>-420&&p[0]<60&&p[1]>-660&&p[1]<0),pt=[];q.forEach((p,i)=>{const z=hAt(...p),m=new THREE.Mesh(new THREE.CylinderGeometry(.18,.24,11,6),lam('#5d4a38'));m.position.copy(V(p[0],z+5.5,p[1]));m.castShadow=true;scene.add(m);if(i)for(let k=0;k<12;k++)for(const e of [k/12,(k+1)/12]){const a=q[i-1];pt.push([V(a[0]+(p[0]-a[0])*e,hAt(...a)*(1-e)+z*e+10.6-6*e*(1-e),a[1]+(p[1]-a[1])*e)])}});scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pt.flat()),new THREE.LineBasicMaterial({color:0x22282a})))}
}
trees();
/* ---------- fine trær langs hullet: kvister med gjennomsiktig løv rundt en mørk kjerne ---------- */
const sveiv='float sv=sin(tid*1.3+instanceMatrix[3].x*.4+instanceMatrix[3].z*.3)+.5*sin(tid*2.9+position.x*9.);transformed.x+=sv*.006*position.y;transformed.z+=sv*.004*position.y;';
const levende=(m,ekstra)=>{m.onBeforeCompile=q=>{q.uniforms.tid=TID;q.vertexShader='uniform float tid;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(ekstra||sveiv));q.fragmentShader=q.fragmentShader.replace(/gl_FrontFacing/g,'true')};return m};
let naer=null;
function lagNaer(){const tegn=nal=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);if(nal){for(let i=0;i<9;i++){const x=(i-4)*22,L=205-Math.abs(i-4)*24;for(let k=0;k<26;k++){const y=-118+k*L/26,w=17*(1-k/30);g.strokeStyle=['#2d5a34','#3b7042','#1f4427','#4a8250'][(i*7+k*3)&3];g.lineWidth=3.4;g.beginPath();g.moveTo(x-w,y+11);g.lineTo(x,y);g.lineTo(x+w,y+11);g.stroke()}}}
    else for(let i=0;i<250;i++){const a=rnd()*6.283,q=Math.sqrt(rnd())*112;g.save();g.translate(Math.cos(a)*q,Math.sin(a)*q);g.rotate(rnd()*6.3);g.fillStyle=['#5c8d38','#76a94a','#4a7730','#8cba58','#3f6a2b'][i%5];g.beginPath();g.ellipse(0,0,12+rnd()*5,6.5+rnd()*2,0,0,7);g.fill();g.restore()}
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t};
  const kort=(liste)=>{const p=[],n=[],u=[],c=[];for(const[P,X,Y,N,l]of liste)for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){p.push(P.x+X.x*a+Y.x*b,P.y+X.y*a+Y.y*b,P.z+X.z*a+Y.z*b);n.push(N.x,N.y,N.z);u.push((a+1)/2,(b+1)/2);c.push(l,l,l)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g};
  const v3=(x,y,z)=>new THREE.Vector3(x,y,z),lk=[],gk=[],st=new THREE.CylinderGeometry(.012,.024,.5,6).translate(0,.25,0),kule=(q,x,y,z)=>new THREE.IcosahedronGeometry(q,1).scale(1,1.15,1).translate(x,y,z);
  const B=[[.23,0,.6,0,30],[.17,.13,.46,.06,20],[.16,-.1,.5,-.1,18],[.15,.02,.82,.03,18],[.13,-.12,.7,.08,13],[.12,.1,.7,-.1,12]];
  for(const[q,x,y,z,a]of B)for(let i=0;i<a;i++){const t=i*2.39996,h=1-2*(i+.5)/a,w=Math.sqrt(1-h*h),N=v3(Math.cos(t)*w,h,Math.sin(t)*w),P=v3(x+N.x*q*.93,y+N.y*q*1.08,z+N.z*q*.93),k=v3(rnd()-.5,rnd()-.5,rnd()-.5).add(N.clone().multiplyScalar(.6)).normalize(),X=v3(0,1,0).cross(k).normalize(),Y=k.clone().cross(X),sz=.075+rnd()*.03;lk.push([P,X.multiplyScalar(sz),Y.multiplyScalar(sz),N.clone().add(v3(0,.35,0)).normalize(),.62+.5*Math.min(1,P.y)+rnd()*.12])}
  for(let e=0;e<9;e++){const y=.14+e*.095,q=.215*(1-e/9.6),a=Math.max(5,10-e);for(let i=0;i<a;i++){const t=(i+.5*(e&1)+rnd()*.3)/a*6.283,D_=v3(Math.cos(t),-.42,Math.sin(t)).normalize(),X=v3(-Math.sin(t),0,Math.cos(t)).multiplyScalar(q*.46);gk.push([v3(Math.cos(t)*q*.56,y+.055,Math.sin(t)*q*.56),X,D_.multiplyScalar(-q*.58),v3(Math.cos(t)*.75,.65,Math.sin(t)*.75).normalize(),.6+.45*y+rnd()*.1])}}
  const mk=(kj,kr,t)=>[new THREE.InstancedMesh(merge(kj),levende(new THREE.MeshLambertMaterial({vertexColors:true})),260),new THREE.InstancedMesh(kort(kr),levende(new THREE.MeshLambertMaterial({map:t,alphaTest:.42,side:THREE.DoubleSide,vertexColors:true})),260)];
  const kjegle=(q,h,y)=>new THREE.ConeGeometry(q,h,7,1,true).translate(0,y,0);
  naer=[mk([[st,'#5a4530'],[kjegle(.13,.5,.38),'#1c3a22'],[kjegle(.1,.42,.6),'#21432a'],[kjegle(.06,.3,.84),'#295231']],gk,tegn(1)),mk([[st,'#d6d1c4'],...B.map(([q,x,y,z])=>[kule(q*.84,x,y,z),'#3a5f27'])],lk,tegn(0))];
  naer.flat().forEach(m=>{m.setColorAt(0,new THREE.Color(1,1,1));m.count=0;m.frustumCulled=false;scene.add(m)})}
const O=new THREE.Object3D(),NUL=new THREE.Matrix4().makeScale(0,0,0),MT=new THREE.Matrix4(),FC=new THREE.Color();let skjult=[];
const tilLinje=(p,P)=>{let m=1e9;for(let i=0;i<P.length-1;i++){const dx=P[i+1][0]-P[i][0],dy=P[i+1][1]-P[i][1],t=Math.max(0,Math.min(1,((p[0]-P[i][0])*dx+(p[1]-P[i][1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(p[0]-P[i][0]-dx*t,p[1]-P[i][1]-dy*t))}return m};
function hull(P){for(const[k,i,m]of skjult)TRAER[k].m.setMatrixAt(i,m);skjult=[];if(!fin){TRAER.forEach(t=>t.m.instanceMatrix.needsUpdate=true);return}if(!naer)lagNaer();
  TRAER.forEach((T,k)=>{const v=T.L.map((t,i)=>[tilLinje(t,P),i]).filter(q=>q[0]<75).sort((a,b)=>a[0]-b[0]).slice(0,valg.mobil?130:260);v.forEach(([,i],j)=>{const m=new THREE.Matrix4();T.m.getMatrixAt(i,m);T.m.getColorAt(i,FC);skjult.push([k,i,m]);T.m.setMatrixAt(i,NUL);naer[k].forEach(q=>{q.setMatrixAt(j,m);q.setColorAt(j,FC)})});naer[k].forEach(q=>{q.count=v.length;q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true});T.m.instanceMatrix.needsUpdate=true})}
/* ---------- strå i roughen rundt ballen ---------- */
let gr=null;function gress(p,r,under){if(!fin)return;const N=valg.mobil?2600:5200;if(!gr){const v=[],c=[],n=[];for(let i=0;i<6;i++){const a=i*1.05+rnd()*.5,x=(rnd()-.5)*.16,z=(rnd()-.5)*.16,h=.6+rnd()*.4,b=.012+rnd()*.006,l=(rnd()-.5)*.14;v.push(x-Math.cos(a)*b,0,z-Math.sin(a)*b,x+Math.cos(a)*b,0,z+Math.sin(a)*b,x+l,h,z+l*.6);c.push(.5,.5,.5,.5,.5,.5,1.25,1.25,1.1);for(let k=0;k<3;k++)n.push(0,1,0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
    gr=new THREE.InstancedMesh(g,levende(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),'float sv=sin(tid*2.1+instanceMatrix[3].x*.7+instanceMatrix[3].z*.5);transformed.x+=sv*.07*position.y*position.y;'),N);gr.frustumCulled=false;gr.receiveShadow=true;scene.add(gr)}
  let j=0;for(let i=0;i<N*2&&j<N;i++){const t=rnd()*6.283,d=Math.pow(rnd(),.62)*30,x=p[0]+r[0]*7+Math.cos(t)*d,y=p[1]+r[1]*7+Math.sin(t)*d,e=Math.hypot(x-p[0],y-p[1]);if(e<.3||under(x,y)!='rough')continue;O.position.set(x,hAt(x,y)-.01,-y);O.rotation.set(0,rnd()*6,0);const h=(e<2.5?.07:.11)+rnd()*.12;O.scale.set(1+rnd()*.8,h,1+rnd()*.8);O.updateMatrix();gr.setMatrixAt(j,O.matrix);const q=.75+rnd()*.5;FC.setRGB(.17*q+.03*rnd(),.33*q,.075*q);gr.setColorAt(j,FC);j++}
  gr.count=j;gr.instanceMatrix.needsUpdate=true;if(gr.instanceColor)gr.instanceColor.needsUpdate=true}
/* ---------- skilt på utslaget ---------- */
let sk=null;const logo=new Image();function skilt(h,nr,tee,mot){if(!sk){const c=document.createElement('canvas');c.width=640;c.height=560;sk=new THREE.Group();sk.c=c;sk.t=new THREE.CanvasTexture(c);sk.t.encoding=THREE.sRGBEncoding;sk.t.anisotropy=8;const tre=lam('#6b4a2e');for(const x of[-.62,.62]){const m=new THREE.Mesh(new THREE.BoxGeometry(.09,1.9,.09),tre);m.position.set(x,.95,-.06);sk.add(m)}const pl=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.3,.05),lam('#f7f7f2'));pl.position.set(0,1.3,0);const b=new THREE.Mesh(new THREE.PlaneGeometry(1.46,1.27),new THREE.MeshLambertMaterial({map:sk.t}));b.position.set(0,1.3,.028);sk.add(pl,b);scene.add(sk)}
  const T=h.tee[tee],l=dist(T,mot),d=[(mot[0]-T[0])/l,(mot[1]-T[1])/l],x=T[0]+d[0]*8-d[1]*3.1,y=T[1]+d[1]*8+d[0]*3.1;sk.position.copy(V(x,hAt(x,y),y));sk.rotation.y=Math.atan2(-d[0],d[1])+.32;
  const tegn=()=>{const g=sk.c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,640,560);if(logo.complete&&logo.naturalWidth)g.drawImage(logo,75,18,490,490*logo.naturalHeight/logo.naturalWidth);g.fillStyle='#174a2b';g.fillRect(0,360,640,200);g.fillStyle='#fff';g.textAlign='center';g.font="700 104px 'Familjen Grotesk',sans-serif";g.fillText('Hull '+nr,320,462);g.font="600 52px 'Familjen Grotesk',sans-serif";g.fillText('Par '+h.par+'   '+h.len[tee]+' m',320,530);sk.t.needsUpdate=true};tegn();if(!logo.src){logo.onload=()=>{tegn();valg.tegn&&valg.tegn()};logo.src='ikoner/logo.png'}}
return{scene,V,hAt,hull,gress,skilt,tid:(t,cam)=>{TID.value=t;himmel.position.copy(cam.position)}};
};
