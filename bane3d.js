// 3D-modellen av banen, brukt av golfspillet.
// lagBane(D, hts, renderer) gir en ferdig scene med terreng, vann, hus, trær og kraftlinje.
window.lagBane=(D,hts,ren,valg={})=>{
const H=D.holes,V=(x,h,y)=>new THREE.Vector3(x,h,-y),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const hAt=(x,y)=>{const u=Math.max(0,Math.min(D.nx-1.001,(x-D.X0)/2)),v=Math.max(0,Math.min(D.ny-1.001,(D.Y1-y)/2)),i=u|0,j=v|0,a=u-i,b=v-j,g=(m,n)=>hts[n*D.nx+m];return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b};
const pairs=f=>{const o=[];for(let i=0;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o};
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
function ground(){
  const S=valg.S||4,c=document.createElement('canvas'),W=D.X1-D.X0,L=D.Y1-D.Y0;c.width=W*S;c.height=L*S;
  const g=c.getContext('2d',{willReadFrequently:true});g.scale(S,S);g.translate(-D.X0,D.Y1);g.scale(1,-1);g.lineJoin=g.lineCap='round';
  const P=(f,k=0)=>{g.beginPath();for(let i=k;i<f.length;i+=2)g[i==k?'moveTo':'lineTo'](f[i],f[i+1]);};
  g.fillStyle='#6f9148';g.fillRect(D.X0,D.Y0,W,L);
  const fc=['#a9a75c','#83a050','#4c6a37','#7d9a56'];for(const f of D.field){P(f,1);g.closePath();g.fillStyle=fc[f[0]];g.fill()}
  for(let i=0;i<5200;i++){const r=1+rnd()*7;g.fillStyle=['#4f7434','#8ea655','#5f8540','#a3a860'][i&3];g.globalAlpha=.09;g.beginPath();g.ellipse(D.X0+rnd()*W,D.Y0+rnd()*L,r*1.8,r,rnd()*3,0,7);g.fill()}
  for(let i=0;i<26000;i++){g.globalAlpha=.16;g.fillStyle=i&1?'#3f6129':'#b0b565';g.fillRect(D.X0+rnd()*W,D.Y0+rnd()*L,.35,.8)}
  g.globalAlpha=1;
  for(let i=0;i<D.tree.length;i+=3){g.fillStyle='#2f4a2533';g.beginPath();g.arc(D.tree[i],D.tree[i+1],1.2+D.tree[i+2]*.2,0,7);g.fill()}
  for(const s of D.stream){P(s);g.strokeStyle='#4f7f8d';g.lineWidth=1.1;g.stroke()}
  D.fair.forEach(f=>{const n=f[0]-1;P(f,1);g.closePath();g.strokeStyle='#5f9143';g.lineWidth=5;g.stroke();g.fillStyle='#74a94f';g.fill();g.save();g.clip();
    const h=H[n],a=h.land[0]||h.tee[0],b=h.pin,ang=Math.atan2(b[1]-a[1],b[0]-a[0]);g.translate(b[0],b[1]);g.rotate(ang);g.fillStyle='#82b75b';for(let k=-14;k<14;k+=2)g.fillRect(-500,k*4.5,620,4.5);g.restore()});
  for(const r of D.road){P(r,2);if(r[0]>4){g.strokeStyle='#8c9a68';g.lineWidth=r[0]+2;g.stroke()}g.strokeStyle=r[1]?'#b9ab8c':'#85878a';g.lineWidth=r[0];g.stroke()}
  for(const f of D.green){P(f);g.closePath();g.strokeStyle='#7cba55';g.lineWidth=4.5;g.stroke();g.fillStyle='#a2dc72';g.fill();g.save();g.clip();g.fillStyle='#b1e582';for(let k=-400;k<500;k+=3)g.fillRect(-400,k*1.0-0,900,1.5);g.restore()}
  for(const f of D.bunker){P(f);g.closePath();g.strokeStyle='#567f38';g.lineWidth=1.8;g.stroke();g.fillStyle='#ecdcb0';g.fill();g.strokeStyle='#cdb67e';g.lineWidth=.4;g.stroke()}
  for(const f of D.water){P(f,1);g.closePath();g.strokeStyle='#6d7844';g.lineWidth=2.6;g.stroke();g.fillStyle='#2f6275';g.fill()}
  H.forEach((h,n)=>h.tee.forEach(t=>{const q=h.land[0]||h.pin;g.save();g.translate(t[0],t[1]);g.rotate(Math.atan2(q[1]-t[1],q[0]-t[0]));g.fillStyle='#5b9440';g.fillRect(-6,-4,9,8);g.fillStyle='#8ccb62';g.fillRect(-5.4,-3.4,7.8,6.8);g.restore()}));
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());return t}

// Gress med korn som bare vises tett på
function jord(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),d=g.createImageData(256,256);for(let i=0;i<65536;i++){const v=110+rnd()*145|0;d.data.set([v,v,v,255],i*4)}g.putImageData(d,0,0);const n=new THREE.CanvasTexture(c);n.wrapS=n.wrapT=THREE.RepeatWrapping;n.generateMipmaps=true;
  const m=new THREE.MeshLambertMaterial({map:ground()});m.onBeforeCompile=s=>{s.uniforms.korn={value:n};s.fragmentShader='uniform sampler2D korn;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  { float av=1./gl_FragCoord.w; float k1=texture2D(korn,vUv*vec2(${((D.X1-D.X0)/9).toFixed(1)},${((D.Y1-D.Y0)/9).toFixed(1)})).r, k2=texture2D(korn,vUv*vec2(${((D.X1-D.X0)/47).toFixed(1)},${((D.Y1-D.Y0)/47).toFixed(1)})).r; diffuseColor.rgb*=1.+(k1-.7)*.34*smoothstep(26.,3.,av)+(k2-.7)*.2*smoothstep(140.,20.,av); }`)};return m}
const lam=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:new THREE.Color(c).convertSRGBToLinear()},o));
function merge(list){const p=[],n=[],c=[];for(const [g0,col] of list){const g=g0.index?g0.toNonIndexed():g0,a=g.attributes.position.array,b=g.attributes.normal.array,k=new THREE.Color(col).convertSRGBToLinear();for(let i=0;i<a.length;i+=3){p.push(a[i],a[i+1],a[i+2]);n.push(b[i],b[i+1],b[i+2]);const s=.72+.4*a[i+1];c.push(k.r*s,k.g*s,k.b*s)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}
function trees(){
  const cone=(r,h,y)=>new THREE.ConeGeometry(r,h,8,1,true).translate(0,y,0),blob=(r,x,y,z)=>{const g=new THREE.IcosahedronGeometry(r,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const s=1+.12*Math.sin(a.getX(i)*41+a.getY(i)*57+a.getZ(i)*33);a.setXYZ(i,a.getX(i)*s,a.getY(i)*s*1.15,a.getZ(i)*s)}g.computeVertexNormals();return g.translate(x,y,z)};
  const tr=new THREE.CylinderGeometry(.012,.022,.4,5).translate(0,.2,0);
  const gran=merge([[tr,'#5a4530'],[cone(.2,.5,.38),'#2f5a33'],[cone(.155,.42,.6),'#356338'],[cone(.1,.32,.84),'#3d6d3d']]);
  const lauv=merge([[tr,'#cfc9ba'],[blob(.23,0,.6,0),'#5f8f3c'],[blob(.17,.13,.46,.06),'#578737'],[blob(.16,-.1,.5,-.1),'#669745'],[blob(.15,.02,.82,.03),'#6d9f49']]);
  const A=[[],[]];for(let i=0;i<D.tree.length;i+=3){const x=D.tree[i],y=D.tree[i+1],h=D.tree[i+2];const cl=Math.sin(x*.03+1)+Math.sin(y*.041)+rnd()*1.6-.5;A[h>13&&cl>0?0:1].push([x,y,h])}
  // skog utenfor det målte området, bare som bakgrunn
  const cx=(D.X0+D.X1)/2,cy=(D.Y0+D.Y1)/2,hw=(D.X1-D.X0)/2,hl=(D.Y1-D.Y0)/2;
  for(let i=0;i<9000&&A[0].length+A[1].length<4200;i++){const x=cx+(rnd()-.5)*1500,y=cy+(rnd()-.5)*2200,s=Math.max(Math.abs(x-cx)/hw,Math.abs(y-cy)/hl);if(s<1.03||s>2.6||Math.sin(x*.011+2)+Math.sin(y*.009+x*.004)+Math.sin(y*.021)*.6<.35)continue;
    const z=hAt(cx+(x-cx)/s,cy+(y-cy)/s),m=z*.6+28,g=s<1.35?z+(m-z)*(s-1)/.35:m+(72-m)*(s-1.35)/1.65;A[rnd()<.7?0:1].push([x,y,12+rnd()*9,g])}
  A.forEach((L,k)=>{const m=new THREE.InstancedMesh(k?lauv:gran,new THREE.MeshLambertMaterial({vertexColors:true}),L.length),o=new THREE.Object3D(),c=new THREE.Color();L.forEach(([x,y,h,g],i)=>{o.position.set(x,(g===undefined?hAt(x,y):g)-.2,-y);o.rotation.y=rnd()*6;const w=h*(k?(h<7?1.25:.85):.85)*(.9+rnd()*.3);o.scale.set(w,h*1.04,w);o.updateMatrix();m.setMatrixAt(i,o.matrix);const s=.8+rnd()*.4;c.setRGB(s*(.92+rnd()*.2),s,s*.9);m.setColorAt(i,c)});m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false;scene.add(m)})}


const scene=new THREE.Scene(),sky=new THREE.Color('#c3dcea').convertSRGBToLinear();scene.background=sky;scene.fog=new THREE.Fog(sky,500,2600);
scene.add(new THREE.HemisphereLight(0xdcecff,0x6b7a4a,.72));const sun=new THREE.DirectionalLight(0xfff0d2,1.02);sun.position.set(-520,470,330);sun.target.position.set(-150,70,80);scene.add(sun,sun.target);
sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-560;sc.right=560;sc.top=430;sc.bottom=-430;sc.near=50;sc.far=1500;const ms=Math.min(valg.skygge||4096,ren.capabilities.maxTextureSize);sun.shadow.mapSize.set(ms,ms);sun.shadow.bias=-.0012;sun.shadow.normalBias=.6;
{
  // terreng
  const n=D.nx*D.ny,pos=new Float32Array(n*3),uv=new Float32Array(n*2),ix=new Uint32Array((D.nx-1)*(D.ny-1)*6);let k=0;
  for(let j=0;j<D.ny;j++)for(let i=0;i<D.nx;i++){const o=j*D.nx+i;pos.set([D.X0+i*2,hts[o],-(D.Y1-j*2)],o*3);uv.set([i/(D.nx-1),1-j/(D.ny-1)],o*2);if(i<D.nx-1&&j<D.ny-1){ix.set([o,o+D.nx,o+1,o+1,o+D.nx,o+D.nx+1],k);k+=6}}
  let G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('uv',new THREE.BufferAttribute(uv,2));G.setIndex(new THREE.BufferAttribute(ix,1));G.computeVertexNormals();
  const T=new THREE.Mesh(G,jord());T.receiveShadow=true;T.castShadow=true;scene.add(T);
  // omland: kanten føres ut til en flate i det fjerne
  const ring=[];for(let i=0;i<D.nx;i++)ring.push([i,0]);for(let j=1;j<D.ny;j++)ring.push([D.nx-1,j]);for(let i=D.nx-2;i>=0;i--)ring.push([i,D.ny-1]);for(let j=D.ny-2;j>=0;j--)ring.push([0,j]);
  const rp=[],rc=[],ri=[],cx=(D.X0+D.X1)/2,cy=(D.Y0+D.Y1)/2,cA=new THREE.Color('#6f9148').convertSRGBToLinear(),cB=new THREE.Color('#5b7f55').convertSRGBToLinear();
  ring.forEach(([i,j],m)=>{const x=D.X0+i*2,y=D.Y1-j*2,z=hts[j*D.nx+i];[[1,z,0],[1.35,z*.6+70*.4,0],[3,72,.5],[9,74+30*Math.sin(m*.021)+22*Math.sin(m*.057),1]].forEach(([s,q,w])=>{rp.push(cx+(x-cx)*s,q,-(cy+(y-cy)*s));const c=cA.clone().lerp(cB,w);rc.push(c.r,c.g,c.b)});if(m)for(let s=0;s<3;s++){const a=(m-1)*4+s;ri.push(a,a+4,a+1,a+1,a+4,a+5)}});
  G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));G.setAttribute('color',new THREE.Float32BufferAttribute(rc,3));G.setIndex(ri);G.setAttribute('normal',new THREE.Float32BufferAttribute(rp.map((_,i)=>i%3==1?1:0),3));scene.add(new THREE.Mesh(G,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));
  // vann
  const wm=new THREE.MeshPhongMaterial({color:new THREE.Color('#3f8fb0').convertSRGBToLinear(),specular:0x99bbcc,shininess:90});
  for(const w of D.water){const s=new THREE.Shape(pairs(w.slice(1)).map(p=>new THREE.Vector2(p[0],p[1]))),m=new THREE.Mesh(new THREE.ShapeGeometry(s),wm);m.rotation.x=-Math.PI/2;m.position.y=w[0]+.22;m.receiveShadow=true;scene.add(m)}
  // hus
  const wc=['#9b3226','#e9e4d6','#b98a55','#d9d2bf','#8c5a36','#a33b2c'],roof=lam('#3b3f42');
  D.build.forEach((b,i)=>{const p=pairs(b.slice(3)),s=new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],q[1])));const hh=b[1]*.62,m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:hh+2,bevelEnabled:false}),[roof,lam(wc[i%6],{})]);m.rotation.x=-Math.PI/2;m.position.y=b[0]-2;m.castShadow=m.receiveShadow=true;scene.add(m);
    // saltak langs lengste side
    let bi=0,bl=0;p.forEach((q,j)=>{const l=dist(q,p[(j+1)%p.length]);if(l>bl){bl=l;bi=j}});const q=p[(bi+1)%p.length],a=Math.atan2(q[1]-p[bi][1],q[0]-p[bi][0]),c=Math.cos(a),d=Math.sin(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;p.forEach(([x,y])=>{const u=x*c+y*d,v=-x*d+y*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)});
    if((u1-u0)*(v1-v0)>1.5*Math.abs(THREE.ShapeUtils.area(s.getPoints())))return;u0-=.5;u1+=.5;v0-=.5;v1+=.5;const vm=(v0+v1)/2,B=b[0]+hh-.1,Tp=b[0]+b[1]+.4,w=(u,v,h)=>[u*c-v*d,h,-(u*d+v*c)],r=[w(u0,v0,B),w(u1,v0,B),w(u1,vm,Tp),w(u0,vm,Tp),w(u1,v1,B),w(u0,v1,B)],F=[0,1,2,0,2,3,3,2,4,3,4,5,0,3,5,1,4,2],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(F.flatMap(f=>r[f]),3));g.computeVertexNormals();const rm=new THREE.Mesh(g,lam(i%3?'#474b4e':'#7a4538',{side:THREE.DoubleSide}));rm.castShadow=true;scene.add(rm)});
  // kraftlinje
  for(const f of D.power){const q=pairs(f).filter(p=>p[0]>-420&&p[0]<60&&p[1]>-660&&p[1]<0),pt=[];q.forEach((p,i)=>{const z=hAt(...p),m=new THREE.Mesh(new THREE.CylinderGeometry(.18,.24,11,6),lam('#5d4a38'));m.position.copy(V(p[0],z+5.5,p[1]));m.castShadow=true;scene.add(m);if(i)for(let k=0;k<12;k++)for(const e of [k/12,(k+1)/12]){const a=q[i-1];pt.push([V(a[0]+(p[0]-a[0])*e,hAt(...a)*(1-e)+z*e+10.6-6*e*(1-e),a[1]+(p[1]-a[1])*e)])}});scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pt.flat()),new THREE.LineBasicMaterial({color:0x22282a})))}
}
trees();
return{scene,V,hAt};
};
