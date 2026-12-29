#!/usr/bin/env python3
"""Lager testsiden som én fil. Fysikken klippes ut av spillet (golfspill.js), så begge versjonene slår helt like slag."""
import re,base64,json,sys,os
A=sys.argv[1] if len(sys.argv)>1 else '../app';H=os.path.dirname(os.path.abspath(__file__));les=lambda f:open(f,encoding='utf-8').read()
g=les(f'{A}/golfspill.js').split('\n')
def linjer(fra,til):
    i=next(n for n,l in enumerate(g) if l.startswith(fra));j=next(n for n,l in enumerate(g) if n>=i and l.startswith(til));return g[i:j]
F=linjer('const KO=','const BAN=')+linjer('const dist=','/* ---------- tilstand')
F=[l for l in F if not l.startswith(('/* Verdener','   D, hts, FL')) and 'HofNye' not in l]
fys="window.HofFysikk=(D0,h0)=>{\n"+'\n'.join(F).replace('let D,H,hts,W,ren,cam,scene;','let D,H,hts;')+"\nD=D0;H=D.holes;hts=h0.hts;BK=h0.BK;{const q=flater(D);FL=q.FL;TRE=q.TRE}lagFart();return{simuler,KO,PUTT,bakke,under,dist,FL,fart}};\n"
b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
s=les(f'{H}/demo.html')
js=lambda t:'<script>\n'+t.replace('</script','<\\/script')+'\n</script>\n'
J=lambda f:json.dumps(json.load(open(f)),separators=(',',':'))
data=js('window.BANE='+J(f'{A}/bane.json')+';window.HOYDER='+J(f'{A}/hoyder.json')+';window.OMLAND='+J(f'{A}/omland.json')+f";window.LOGO='data:image/png;base64,{b64(A+'/ikoner/logo.png')}';")
kode=''.join(js(les(f)) for f in[f'{A}/vendor/three.min.js',f'{A}/hoyde.js',f'{A}/bane3d.js',f'{A}/naboer.js'])+js(fys)+''.join(js(les(f'{H}/{f}')) for f in['tekstur.js','tre.js','bane2.js','demo.js'])
s=s.replace('/*FONT*/',f"@font-face{{font-family:'Familjen Grotesk';font-weight:400 700;src:url(data:font/woff2;base64,{b64(A+'/vendor/familjen.woff2')}) format('woff2')}}").replace('<!--KODE-->',data+kode)
os.makedirs(f'{H}/ut',exist_ok=True);open(f'{H}/ut/index.html','w',encoding='utf-8').write(s);print('ut/index.html',len(s)//1024,'KB')
