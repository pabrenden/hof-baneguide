'use strict';
/* Flaggplasseringene greenkeeperen deler. De er signert, så bare den som har greenkeeper-lenken, kan legge dem ut.
   Emner: p = det spillerne ser, g/0.. = hele arkivet, så flere greenkeepere har det samme. */
{
const GK={x:'di1kCMv3p7sdzPZz8gzZefhDraVFzBMMTS20RZp13JE',y:'tHoaIQMjzpAmSOWwtYFXvJEeaF8WyPWE4d0mGVYQ6LY'},EC={name:'ECDSA',namedCurve:'P-256'},SIG={name:'ECDSA',hash:'SHA-256'},ROM='flagg-1',DEL=2600;
const les=(k,d)=>{try{const v=JSON.parse(localStorage.getItem('hof-'+k));return v===null?d:v}catch(e){return d}},lagre=(k,v)=>{try{localStorage.setItem('hof-'+k,JSON.stringify(v))}catch(e){}},b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),fra64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let pub=null;const sjekk=async v=>{if(!v||typeof v.d!='string'||typeof v.s!='string'||v.d.length>5500)return null;try{pub=pub||await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',...GK},EC,false,['verify']);return await crypto.subtle.verify(SIG,pub,fra64(v.s),new TextEncoder().encode(v.d))?JSON.parse(v.d):null}catch(e){return null}};
const signer=async o=>{const d=les('gkn',null),k=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',...GK,d},EC,false,['sign']),t=JSON.stringify(o);return{d:t,s:b64(await crypto.subtle.sign(SIG,k,new TextEncoder().encode(t)))}};
const iso=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),dager=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const gyldig=u=>u&&Number.isFinite(u.n)&&Array.isArray(u.s)&&u.s.length<40&&u.s.every(s=>Array.isArray(s)&&/^\d{4}-\d\d-\d\d$/.test(s[0])&&typeof s[1]=='string'&&s[2]&&typeof s[2]=='object'&&Object.values(s[2]).every(p=>Array.isArray(p)&&p.length==2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<9000)))&&(!u.k||Object.values(u.k).every(k=>Array.isArray(k)&&k.length<90&&k.every(v=>Number.isFinite(v)&&Math.abs(v)<9000)));
const lagret=()=>{const u=les('flaggut',null);return gyldig(u)?u:null};
// Siste flagg som gjelder for datoen. Eldre enn 14 dager regnes som ukjent.
function forDato(u,gi,dato=iso()){let b=null;if(u)for(const s of u.s)if(s[2][gi]&&s[0]<=dato&&dager(s[0],dato)<=14&&(!b||s[0]>b.d))b={p:s[2][gi].map(v=>v/10),d:s[0],n:s[1].slice(0,40)};return b}
// Henter det nyeste, og kaller ny(u) hvis det er noe nytt. Kobler fra med en gang.
function hent(ny){if(!window.HofNett)return;let n=null,ferdig=false;const slutt=()=>{if(!ferdig){ferdig=true;setTimeout(()=>n&&n.lukk(),50)}};HofNett(ROM,{status(){},async data(sti,v){if(sti!='p'||!v)return;const u=await sjekk(v),g=lagret();if(gyldig(u)&&(!g||u.n>g.n)){lagre('flaggut',u);ny(u)}setTimeout(slutt,1500)}}).then(x=>{n=x;if(ferdig)x.lukk()});setTimeout(slutt,12000)}
// For greenkeeperen: hele arkivet inn og ut
async function arkiv({inn,status}){const del=new Map();const n=await HofNett(ROM,{status,async data(sti,v){const m=/^g\/(\d)$/.exec(sti);if(!m||!v)return;const o=await sjekk(v);if(!o||!Number.isFinite(o.n)||o.k>9)return;const a=del.get(o.n)||[];a[o.i]=o.t;del.set(o.n,a);if(a.filter(x=>typeof x=='string').length==o.k){del.delete(o.n);try{inn(JSON.parse(a.join('')))}catch(e){}}}});
  return{get antall(){return n.antall},async del(alt,ut){const t=JSON.stringify(alt),k=Math.ceil(t.length/DEL),N=Date.now();if(k>9)throw Error('stor');for(let i=0;i<k;i++)await n.sett('g/'+i,await signer({n:N,i,k,t:t.slice(i*DEL,i*DEL+DEL)}),true);await n.sett('p',await signer({n:N,...ut}),true);return n.antall}}}
{const m=/^#gk-([\w-]{43})\.([\w-]{43})\.([\w-]{43})$/.exec(location.hash);if(m){if(m[2]==GK.x&&m[3]==GK.y)lagre('gkn',m[1]);try{history.replaceState(null,'',location.pathname)}catch(e){}}}
window.HofFlagg={hent,lagret,forDato,arkiv,iso,dager,gyldig,erGK:()=>!!les('gkn',null),les,lagre};
}
