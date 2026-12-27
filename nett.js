'use strict';
/* Nettspill. Hof sin egen server går først, og to åpne tjenester er reserve.
   Hver spiller legger sin egen stilling på en åpen meldingstjeneste (MQTT over WebSocket). Siste stilling blir
   liggende der i ett døgn, så det gjør ingenting om noen bytter app eller mister nettet en stund.
   Alle brukes samtidig, i tilfelle en er nede. Alt er kryptert med spillkoden. */
{
const STD=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'],DOGN=86400,SERVER=window.HOF_SERVER??(window.HOF_TJENESTER?'':'https://hof-baneguide.patborje.workers.dev'),EGEN=SERVER?SERVER.replace(/^http/,'ws')+'/mqtt':'';
const enc=new TextEncoder(),dec=new TextDecoder(),str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]},len=n=>{const o=[];do{let b=n&127;n>>=7;if(n)b|=128;o.push(b)}while(n);return o};
const pakke=(t,b)=>new Uint8Array([t,...len(b.length),...b]);
class Linje{ // én tilkobling til én tjeneste, kobler til igjen av seg selv
  constructor(url,emne,ved){this.url=url;this.emne=emne;this.ved=ved;this.klar=false;this.v=0;this.slutt=false;this.koble()}
  koble(){if(this.slutt||this.ws)return;clearTimeout(this.om);let w;try{w=new WebSocket(this.url,'mqtt')}catch(e){this.igjen();return}this.ws=w;w.binaryType='arraybuffer';this.buf=new Uint8Array(0);this.sist=Date.now();
    this.frist=setTimeout(()=>{if(!this.klar)this.brutt(w)},9000);
    w.onopen=()=>{const a=this.url==EGEN&&window.HOF_MEG?window.HOF_MEG():null;w.send(pakke(0x10,[...str('MQTT'),5,a?0xC2:2,0,120,0,...str('hof'+Math.random().toString(36).slice(2,14)),...(a?[...str(a.id),...str(a.nokkel)]:[])]))};
    w.onmessage=e=>{if(this.ws!=w)return;this.sist=Date.now();const n=new Uint8Array(e.data),b=new Uint8Array(this.buf.length+n.length);b.set(this.buf);b.set(n,this.buf.length);this.buf=b;this.les()};
    w.onclose=w.onerror=()=>this.brutt(w)}
  les(){for(;;){const b=this.buf;if(b.length<2)return;let i=1,l=0,m=1,x;do{if(i>=b.length)return;x=b[i++];l+=(x&127)*m;m*=128}while(x&128);if(b.length<i+l)return;const t=b[0]>>4,d=b.slice(i,i+l);this.buf=b.slice(i+l);
      if(t==2){if(d[1]){this.brutt(this.ws);return}clearTimeout(this.frist);this.klar=this.var=true;this.v=0;this.ws.send(pakke(0x82,[0,1,0,...str(this.emne+'/#'),0]));clearInterval(this.puls);const w=this.ws;this.puls=setInterval(()=>{if(Date.now()-this.sist>(document.hidden?150000:50000))this.brutt(w);else try{w.send(new Uint8Array([0xC0,0]))}catch(e){this.brutt(w)}},20000);this.ved('klar',this)}
      else if(t==3){const q=(b[0]>>1)&3,n=d[0]<<8|d[1],em=dec.decode(d.slice(2,2+n));let p=2+n+(q?2:0),pl=0,k=1,y;do{y=d[p++];pl+=(y&127)*k;k*=128}while(y&128);this.ved('data',this,em.slice(this.emne.length+1),d.slice(p+pl))}}}
  send(sti,data,evig){if(!this.klar||!this.ws||this.ws.readyState!=1)return false;try{this.ws.send(pakke(0x31,[...str(this.emne+'/'+sti),...(evig?[0]:[5,2,DOGN>>>24,DOGN>>16&255,DOGN>>8&255,DOGN&255]),...data]));return true}catch(e){return false}}
  brutt(w){if(!w||this.ws!=w)return;clearTimeout(this.frist);clearInterval(this.puls);this.ws=null;const f=this.klar;this.klar=false;w.onopen=w.onclose=w.onerror=w.onmessage=null;try{w.close()}catch(e){}if(f)this.ved('brutt',this);this.igjen()}
  igjen(){if(this.slutt)return;clearTimeout(this.om);this.om=setTimeout(()=>this.koble(),Math.min(this.var||this.v<6?12000:120000,700*2**this.v++))}
  vekk(){if(this.slutt)return;if(this.ws&&this.klar&&this.ws.readyState==1&&Date.now()-this.sist<30000)return;this.v=0;if(this.ws)this.brutt(this.ws);clearTimeout(this.om);this.koble()}
  lukk(){this.slutt=true;clearTimeout(this.om);clearTimeout(this.frist);clearInterval(this.puls);const w=this.ws;this.ws=null;this.klar=false;if(w){w.onclose=w.onerror=w.onmessage=null;setTimeout(()=>{try{w.close()}catch(e){}},400)}}}
window.HOF_SRV=SERVER;
/* HofNett(kode, {data(sti, verdi eller null), status(antall tilkoblinger)}) → {sett(sti, verdi, evig), fjern(sti), vekk(), lukk(), antall} */
window.HofNett=async(kode,{data,status})=>{
  const sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))),em='hofgolf2/'+[...(await sha('emne:'+kode)).slice(0,10)].map(b=>b.toString(16).padStart(2,'0')).join(''),nokkel=await crypto.subtle.importKey('raw',await sha('nokkel:'+kode),'AES-GCM',false,['encrypt','decrypt']);
  const mine=new Map();let lukket=false,ko=Promise.resolve();
  const lin=[...(EGEN?[EGEN]:[]),...(window.HOF_TJENESTER||STD)].map(u=>new Linje(u,em,(hva,l,sti,d)=>{if(lukket)return;if(hva=='klar'){status(lin.filter(x=>x.klar).length);setTimeout(()=>mine.forEach((v,s)=>l.send(s,v[0],v[1])),900)}else if(hva=='brutt')status(lin.filter(x=>x.klar).length);
    else ko=ko.then(async()=>{if(lukket)return;let v=null;if(d.length){if(d.length>6000||d.length<28)return;try{v=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},nokkel,d.slice(12))))}catch(e){return}if(!v||typeof v!='object')return}data(sti,v)}).catch(e=>console.error(e))}));
  let ut=Promise.resolve();
  const vekk=()=>{if(!lukket)lin.forEach(l=>l.vekk())},syn=()=>{if(!document.hidden)vekk()};addEventListener('online',vekk);addEventListener('pageshow',vekk);document.addEventListener('visibilitychange',syn);
  return{get antall(){return lin.filter(x=>x.klar).length},vekk,
    // ny nøkkel: koble til egen server på nytt, så den vet hvem vi er
    nyNokkel(){lin.filter(l=>l.url==EGEN).forEach(l=>{l.v=0;if(l.ws)l.brutt(l.ws)})},
    sett(sti,v,evig=false){ut=ut.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},nokkel,enc.encode(JSON.stringify(v)))),d=new Uint8Array(12+c.length);d.set(iv);d.set(c,12);if(lukket)return;mine.set(sti,[d,evig]);lin.forEach(l=>l.send(sti,d,evig))}).catch(e=>console.error(e));return ut},
    slipp(sti){mine.delete(sti)},
    fjern(sti){ut=ut.then(()=>{mine.delete(sti);lin.forEach(l=>l.send(sti,[]))});return ut},
    lukk(){return ut.then(()=>{lukket=true;removeEventListener('online',vekk);removeEventListener('pageshow',vekk);document.removeEventListener('visibilitychange',syn);lin.forEach(l=>l.lukk())})}}};
}
