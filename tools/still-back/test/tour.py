# Обход камер глазами игрока: снимки всех аномалий листами по шесть. python3 tools/still-back/test/tour.py [буквы групп] [качество 0..2]
from playwright.sync_api import sync_playwright
from PIL import Image
from run import *
Q=sys.argv[2] if len(sys.argv)>2 else '1'
# имя снимка: кто где стоит. me(комната, [x,y,z], поворот, наклон), fr(номер друга, комната, место, поворот, поля тела)
V={
'a':(0,'bridge,back,petl,torus',["fr(2,C('пропасть'),[-1.6,0,3.4],Math.PI);me(C('пропасть'),[1.7,0,2.2],Math.PI+.12,-.1)","me(C('зал перестройки'),[-1.2,0,21.4],0,0)","me(C('петля'),[-.3,0,9],Math.PI,0)","fr(2,C('кольцо'),[2,0,5],1.4);me(C('кольцо'),[-4.4,0,1.6],Math.PI+.75,0)"]),
'b':(1,'fake,gall,coil,split',["fr(2,C('ложные стены'),[1,0,3.4],Math.PI);me(C('ложные стены'),[-.2,0,1],Math.PI-.05,-.06)","me(C('галерея'),[.4,0,.9],Math.PI,0)","fr(2,C('виток',2),[4.85,0,4.85],0);me(C('виток',2),[4.3,0,.8],Math.PI-.05,-.08)","fr(2,C('гнилые плиты'),[-1,0,1.4],Math.PI);me(C('гнилые плиты'),[.6,0,1.2],Math.PI,-.25)"]),
'c':(2,'shy,rest,glass,dive',["me(C('стеснительный пол'),[0,0,5.2],Math.PI,.75)","fr(2,C('непоседа'),[2,0,8],-1.5);me(C('непоседа'),[-3,0,1.8],Math.PI-.35,.1)","fr(2,C('зеркальный зал'),[-8,0,3.2],Math.PI);me(C('зеркальный зал'),[-10.6,0,1.2],Math.PI-.75,0)","fr(2,C('бассейн'),[1.2,6.4,6.4],2,{u:3});me(C('бассейн'),[-2,0,1.2],Math.PI-.2,-.05)"]),
'd':(3,'guest,glow,penr,sonar',["fr(2,C('посторонний'),[-7,0,8],1.57);me(C('посторонний'),[2.2,0,2.6],Math.PI+.35,0)","fr(2,C('заряд'),[1,0,2.6],Math.PI);me(C('заряд'),[-.6,0,1.2],Math.PI,-.15)","fr(2,C('пролёт',1),[4.4,.6,1.4],Math.PI);me(C('пролёт',1),[5,1.5,5.2],.1,-.15)","fr(2,C('музыка'),[1.4,0,4],1.9);me(C('музыка'),[.3,0,1],Math.PI,0)"]),
'e':(4,'shade,deja,lag,echo',["me(C('тени'),[1.6,0,3.2],Math.PI,-.42)","fr(2,C('дежавю'),[2,0,5],2.6);me(C('дежавю'),[-1.4,0,1.6],Math.PI,0)","fr(2,C('по ту сторону'),[1,0,2.6],0);me(C('по эту сторону'),[-1.6,0,1.6],Math.PI-.15,0)","fr(2,C('эхо'),[2,0,3],2.4);me(C('эхо'),[-4.6,0,1.6],Math.PI-.6,0)"]),
'f':(0,'ceil,scale,norm,vise',["fr(2,C('атриум'),[-2,9,5],1,{u:3});fr(3,C('атриум'),[-6,5,4],1,{u:0});me(C('атриум'),[2.6,0,1.4],Math.PI+.35,.32)","fr(2,C('норка'),[2.8,0,5],.3,{s:.2});me(C('норка'),[.4,0,2.2],Math.PI-.2,-.25)","me(C('норма'),[0,0,1],Math.PI,0)","me(C('тиски'),[1.4,0,1.2],Math.PI+.1,0)"]),
'g':(1,'swap,well,push',["fr(2,C('пересадка'),[1,0,2],Math.PI);me(C('пересадка'),[-1,0,1.2],Math.PI,0)","me(C('колодец'),[0,9,.8],Math.PI,-.5)","fr(2,C('канал'),[.2,0,8],Math.PI);me(C('канал'),[1.2,0,2.4],Math.PI,-.1)","me(SB.W.hall.i,[-5.4,0,1.6],Math.PI-.55,.05)"])}
JS="""window.C=(n,i=0)=>SB.W.cells.filter(c=>c.name===n||c.n===n)[i].i;window.me=(c,p,y,q)=>tp(c,p,y,q);window.fr=(id,c,p,y,o={})=>{const q=SB.G.by(id);SB.G.free(q);Object.assign(q.b,{c,p:p.slice(),yaw:y,pit:0,u:2,s:1,vx:0,vy:0,vz:0,gr:1},o)};"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    for g in (sys.argv[1] if len(sys.argv)>1 else 'abcdefg'):
        t,k,S=V[g]; p=b.new_page(viewport={'width':960,'height':540}); watch(p,g); p.add_init_script(INI); p.goto(URL+f't=1&q={Q}&b=[8,24,3,2]&seed=7&k={k}'); ready(p); p.evaluate('()=>{'+JS+'}'); p.evaluate('()=>{SB.play()}'); p.wait_for_function("SB.mode==='game'&&!SB.busy&&SB.G",timeout=120000); p.evaluate(f"()=>{{SB.G.add({{nick:'Лёва',look:{{col:2,hat:'helm'}}}});SB.run.t={t};SB.nextTier({t})}}"); p.wait_for_function('SB.busy'); p.wait_for_function("SB.W.kind==='tier'&&!SB.busy&&SB.G",timeout=300000); p.evaluate("()=>{for(const q of [[2,'Лёва','helm'],[3,'Ося','boat']])if(!SB.G.by(q[0]))SB.G.add({id:q[0],nick:q[1],look:{col:q[0]+2,hat:q[2]}})}"); p.wait_for_timeout(4800); N=[]
        for i,s in enumerate(S):
            try: p.evaluate('()=>{'+s+'}')
            except Exception as e: print(g,i,'СБОЙ',str(e)[:200]); continue
            p.wait_for_timeout(1700); f=f'{OUT}/tour_{g}{i+1}.jpg'; p.screenshot(path=f,type='jpeg',quality=90); N.append(f); print(g,i+1,'рисований',p.evaluate('()=>SB.X.X.calls'))
        p.close(); I=[Image.open(f) for f in N]; s=Image.new('RGB',(1920,540*((len(I)+1)//2)))
        for i,m in enumerate(I): s.paste(m,((i%2)*960,(i//2)*540))
        s.save(f'{OUT}/tour_{g}.jpg',quality=88)
    b.close()
