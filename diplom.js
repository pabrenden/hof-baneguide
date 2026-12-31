'use strict';
/* Tegner diplomet som et bilde, så det kan lagres og deles. d: {navn, hva, res, naar, av} */
window.GolfDiplom=async d=>{const W=1080,H=1350,k=document.createElement('canvas');k.width=W;k.height=H;const g=k.getContext('2d'),F='"Familjen Grotesk",system-ui,sans-serif',M='#174a2b',G='#f7c600';try{await document.fonts.load('700 80px "Familjen Grotesk"')}catch(e){}
g.fillStyle='#fbf8ec';g.fillRect(0,0,W,H);g.strokeStyle=M;g.lineWidth=22;g.strokeRect(41,41,W-82,H-82);g.strokeStyle=G;g.lineWidth=5;g.strokeRect(72,72,W-144,H-144);
// bakke og flagg nederst
g.save();g.beginPath();g.rect(75,75,W-150,H-150);g.clip();g.fillStyle='#cfe3bf';g.beginPath();g.ellipse(250,H-20,760,250,0,0,7);g.fill();g.fillStyle='#8fbf6c';g.beginPath();g.ellipse(820,H-10,720,235,0,0,7);g.fill();g.restore();
g.fillStyle='#12331f';g.beginPath();g.ellipse(862,1172,34,10,0,0,7);g.fill();g.fillStyle='#fff';g.strokeStyle=M;g.lineWidth=3;g.fillRect(858,920,8,252);g.strokeRect(858,920,8,252);g.fillStyle='#d6283a';g.beginPath();g.moveTo(866,924);g.lineTo(984,962);g.lineTo(866,1002);g.fill();
const t=(s,y,px,f,v=700,maks=860)=>{g.fillStyle=f;do{g.font=v+' '+px+'px '+F;px-=2}while(g.measureText(s).width>maks&&px>20);g.textAlign='center';g.fillText(s,W/2,y)};
if('letterSpacing'in g)g.letterSpacing='18px';t('DIPLOM',262,132,M);if('letterSpacing'in g)g.letterSpacing='0px';t('tildeles',352,42,'#46554b',500);t(d.navn,498,136,'#12331f');g.fillStyle=G;g.fillRect(W/2-110,540,220,8);t('for seier i',628,42,'#46554b',500);t(d.hva,726,82,M);t(d.res,812,54,'#12331f',600);t(d.naar[0].toUpperCase()+d.naar.slice(1),880,40,'#46554b',500);
// medalje
g.save();g.translate(270,1066);for(const[x,f]of[[-34,'#d6283a'],[34,'#1f4f8f']]){g.fillStyle=f;g.beginPath();g.moveTo(x-34,0);g.lineTo(x+34,0);g.lineTo(x*1.7+30,190);g.lineTo(x*1.7,160);g.lineTo(x*1.7-30,190);g.fill()}g.fillStyle='#c99a00';g.beginPath();for(let i=0;i<48;i++){const r=i%2?112:124,a=i/48*Math.PI*2;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.fillStyle=G;g.beginPath();g.arc(0,0,98,0,7);g.fill();g.fillStyle='#12331f';g.font='700 120px '+F;g.textAlign='center';g.textBaseline='middle';g.fillText('1',0,8);g.restore();
g.textBaseline='alphabetic';g.fillStyle='#12331f';g.font='600 32px '+F;g.textAlign='center';g.fillText('Golfspillet '+GT.paa,W/2,1246);return k};
