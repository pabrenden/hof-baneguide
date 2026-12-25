'use strict';
/* Reglene for spillformene. Ingen skjerm eller nett her, så de kan testes for seg (node). */
(rot=>{
const FORMER={
  slag:{n:'Slagspill',u:'Færrest slag vinner'},
  stable:{n:'Stableford',u:'Poeng på hvert hull: par gir 2, birdie 3, bogey 1'},
  match:{n:'Matchspill',u:'Vinn flest hull',flere:true},
  best:{n:'Best ball',u:'To lag. Den beste ballen på laget teller på hvert hull',flere:true,lag:true},
  enk:{n:'Én kølle',u:'Velg én kølle og bruk den på alle slag, også putting'},
  km:{n:'Klubbmesterskap',u:'18 hull. Beste runde denne måneden teller på lista'}};
// Course rating og slope fra klubben, par 66. Samme tall som i baneguiden.
const CR={h:[[65.0,122],[64.3,120]],d:[[69.7,125],[68.5,122]]};
const lesHcp=t=>{t=String(t??'').trim().replace(',','.');if(!t)return null;const v=/^\+\d/.test(t)?-parseFloat(t.slice(1)):/^-?\d+(\.\d+)?$/.test(t)?parseFloat(t):NaN;return v>=-10&&v<=54?Math.round(v*10)/10:undefined};
const visHcp=v=>v===null||v===undefined?'':(v<0?'+':'')+String(Math.abs(v)).replace('.',',');
const spillehcp=(v,tee,kjonn)=>{if(v===null||v===undefined)return null;const[c,s]=CR[kjonn=='d'?'d':'h'][tee];return Math.round(v*s/113+c-66)};
// Ekstra slag på ett hull ut fra spillehandicap (18 hull) og hullets index
const tildelt=(p,ix)=>p===null||p===undefined?0:p<0?(ix>18+p?-1:0):Math.floor(p/18)+(ix<=p%18?1:0);
const motTxt=d=>d?(d>0?'+':'−')+Math.abs(d):'par';
/* P: [{id,navn,s:{hull:slag},hc,lag,ute}] → {kol,rader:[{id,ider,navn,celler,verdi,n,kort}],leder:[navn]}. Høyest verdi er best. */
function regn(form,P,liste,H,hcp){
  const net=(p,h)=>p.s[h]-(hcp?tildelt(p.hc,H[h].ix):0),spilt=p=>liste.filter(h=>p.s[h]),sum=(a,f)=>a.reduce((x,y)=>x+f(y),0);let rader,kol;
  const vis=hcp||form=='km';
  if(form=='stable'){kol=['Spiller','Hull','Slag','Poeng'];rader=P.map(p=>{const S=spilt(p),v=sum(S,h=>Math.max(0,2+H[h].par-net(p,h)));return{id:p.id,navn:p.navn,n:S.length,verdi:v,celler:[S.length,sum(S,h=>p.s[h])||'–',v],kort:v+' poeng'}})}
  else if(form=='match'){const W=new Map(P.map(p=>[p.id,0]));let k=0;
    for(const h of liste){const A=P.filter(p=>p.s[h]);if(A.length<2||P.some(p=>!p.s[h]&&!p.ute))continue;k++;const m=Math.min(...A.map(p=>net(p,h))),v=A.filter(p=>net(p,h)==m);if(v.length==1)W.set(v[0].id,W.get(v[0].id)+1)}
    kol=['Spiller','Hull','Slag','Vunnet'];rader=P.map(p=>{const S=spilt(p),v=W.get(p.id);return{id:p.id,navn:p.navn,n:S.length,verdi:v,celler:[S.length,sum(S,h=>p.s[h])||'–',v],kort:v+' vunnet'}});rader.avgjort=k}
  else if(form=='best'){kol=['Lag','Hull',hcp?'Netto':'Slag','Mot par'];rader=[1,2].map(l=>{const L=P.filter(p=>(p.lag||1)==l),S=liste.filter(h=>L.some(p=>p.s[h])),b=h=>Math.min(...L.filter(p=>p.s[h]).map(p=>net(p,h))),a=sum(S,b),d=a-sum(S,h=>H[h].par);return{id:'lag'+l,ider:L.map(p=>p.id),navn:'Lag '+l,under:L.map(p=>p.navn).join(', '),n:S.length,verdi:-d,celler:[S.length,S.length?a:'–',S.length?motTxt(d):'–'],kort:S.length?motTxt(d):''}}).filter(r=>r.ider.length)}
  else{kol=vis?['Spiller','Hull','Slag','Mot par','Netto']:['Spiller','Hull','Slag','Mot par'];rader=P.map(p=>{const S=spilt(p),a=sum(S,h=>p.s[h]),par=sum(S,h=>H[h].par),d=a-par,nd=d-sum(S,h=>tildelt(p.hc,H[h].ix)),c=[S.length,a||'–',S.length?motTxt(d):'–'];if(vis)c.push(S.length&&p.hc!==null&&p.hc!==undefined?motTxt(nd):'–');return{id:p.id,navn:p.navn,n:S.length,verdi:-(hcp?nd:d),celler:c,kort:S.length?motTxt(hcp?nd:d)+(hcp?' netto':''):''}})}
  rader.sort((a,b)=>b.verdi-a.verdi||b.n-a.n);
  // Den som gikk av banen etter to gode hull, vinner ikke over dem som fullførte
  const hele=form=='stable'||form=='match'?[]:rader.filter(r=>r.n==liste.length),med=hele.length?hele:rader,topp=med.length?med[0].verdi:0;
  return{kol,rader,avgjort:rader.avgjort,leder:med.filter(r=>r.verdi==topp).map(r=>r.navn)}}
rot.HofRegler={FORMER,CR,lesHcp,visHcp,spillehcp,tildelt,regn,motTxt};
})(typeof window=='undefined'?globalThis:window);
