from kit import *
G={}
SB=['#a9a69c','#9b9a95','#b4ad9d','#8f9197'];SD=['#7f7d78','#75767a','#8a8478']
def bmats(L,**k):return [mat(c,0,.92,**k) for c in L]
STB=bmats(SB);STD=bmats(SD);MOR=mat('#5d5a52',0,1);MOSS=mat('#5f8138',0,1)
WD=mat('#7a5230',0,.85);WL=mat('#a4754a',0,.85);WK=mat('#4c3220',0,.9);IR=mat('#50555c',.8,.42);GO=mat('#e6b446',.95,.3);TM=mat('#e8e8e8',0,.8,0,1);TMD=mat('#a0a0a0',0,.8,0,1);TML=mat('#ffffff',0,.75,0,1)
WIN=mat('#ffc766',0,.5,.75);DK=mat('#1a130e',0,1);PLA=mat('#e8dabb',0,.95);PLB=mat('#d8c6a0',0,.95);CR=mat('#efe3c6',0,.9);THA=[mat(c,0,1) for c in('#c49a4a','#b58a3e','#d3ab5a')]
def pick(L):return L[int(RN.integers(len(L)))]
def brick(w,h,d,b,m):# лицевой камень без задней стенки
    x,y=w/2,h/2;v=[[-x,-y,0],[x,-y,0],[x,y,0],[-x,y,0],[-x+b,-y+b,d],[x-b,-y+b,d],[x-b,y-b,d],[-x+b,y-b,d]];f=[(4,5,6),(4,6,7)]
    for i in range(4):j=(i+1)%4;f+=[(i,j,j+4),(i,j+4,i+4)]
    r=M(v,f,m);r.sm=50;return r
def rwall(r0,r1,h,rows,L,d=2.2,y0=0,skip=None,core=True,seg=24):# круглая кладка
    P=[lathe([(r0,y0-2),(r1,y0+h)],seg,MOR,(0,1))] if core else [];rh=h/rows
    for j in range(rows):
        y=y0+(j+.5)*rh;r=r0+(r1-r0)*(j+.5)/rows;n=max(6,int(round(2*math.pi*r/(rh*1.75))));of=(j%2)*.5+rnd(-.1,.1)
        for i in range(n):
            a=(i+of)*2*math.pi/n
            if skip and skip(a%(2*math.pi),y):continue
            P.append(brick(2*math.pi*r/n*rnd(.90,.97),rh*rnd(.88,.95),d*rnd(.7,1.25),1.1,pick(L)).tint(.09).mv(0,0,r*math.cos(math.pi/n)-.1).ry(a).mv(0,y,0))
    return join(P)
def fwall(w,h,rows,L,d=1.8,bw=None,skip=None):# плоская кладка в плоскости z=0
    P=[];rh=h/rows
    for j in range(rows):
        bw_=bw or rh*1.8;n=max(1,int(round(w/bw_)));x=-w/2;o=(j%2)*.5
        ed=[0]+[(i+o+rnd(-.08,.08))/n for i in range(1 if o==0 else 0,n)]+[1]
        for a,b in zip(ed[:-1],ed[1:]):
            c=(a+b)/2*w-w/2;y=(j+.5)*rh
            if (b-a)*w<2 or (skip and skip(c,y)):continue
            P.append(brick((b-a)*w-.7,rh*.93,d*rnd(.6,1.3),.9,pick(L)).tint(.09).mv(c,y,0))
    return join(P)
def sbox(w,h,d,rows,L,skip=None,dd=1.6):# каменный дом: 4 стены
    P=[cbox(w,h+2,d,0,MOR).mv(0,h/2-1,0)]
    for i,(ww,off) in enumerate(((w,d/2),(d,w/2),(w,d/2),(d,w/2))):P.append(fwall(ww,h,rows,L,dd,None,(lambda x,y,i=i:skip(i,x,y)) if skip else None).mv(0,0,off).ry(i*math.pi/2))
    return join(P)
def cshin(r,h,rows,y0,mm,n=None,ov=.32,tw=1.):# коническая черепица
    P=[lathe([(r*.93,y0+.5),(0,y0+h)],20,mm[0],(1,0))]
    for j in range(rows):
        t0,t1=j/rows,(j+1)/rows;ra,rb=r*(1-t0)+.8,r*(1-t1)+.8;k=n or 18;k=max(6,int(k*(1-t0*.62)));ya,yb=y0+h*t0-1.2,y0+h*(t1+ov*(1/rows))
        for i in range(k):
            a=(i+(j%2)*.5)*2*math.pi/k;wa=2*math.pi*ra/k*.5*tw;wb=2*math.pi*rb/k*.5*tw;l=rnd(-.9,.9);q=M([[-wa*.94,ya+l,ra+1.1],[wa*.94,ya+l,ra+1.1],[wb,yb,rb+.1],[-wb,yb,rb+.1],[-wa*.94,ya+l-1.3,ra-.4],[wa*.94,ya+l-1.3,ra-.4],[0,ya+l-1.7,ra+1.5]],[(0,1,2),(0,2,3),(6,1,0),(4,6,0),(5,1,6)],pick(mm)).tint(.13);q.sm=25;P.append(q.ry(a))
    P.append(lathe([(1.9,y0+h-3.5),(2.3,y0+h-2),(1,y0+h+1.5),(1.8,y0+h+3.2),(0,y0+h+6)],8,GO));return join(P)
def groof(w,d,h,rows,mm,over=5,y0=0,gab=PLA,n=None,th=False):# двускатная крыша, конёк вдоль x; w по x, d по z
    P=[];D=d/2+over;L=w+over*1.6;sl=math.hypot(D,h);an=math.atan2(h,D)
    for s in(1,-1):
        Q=[cbox(L,1.6,sl,0,mm[0]).mv(0,-1.2,0)]
        for j in range(rows):
            k=n or int(L/7);
            for i in range(k):
                ww=L/k;of=(j%2)*.5;x=-L/2+(i+.5)*ww+(of-.25)*ww*.5;zz=sl/2-(j+.5)*sl/rows;q=brick(ww*.96,sl/rows*1.22,1.7 if not th else 2.6,.5,pick(mm)).tint(.13).rx(-math.pi/2+.10);Q.append(q.mv(x,0,zz))
        q=join(Q).rx(an);q.mv(0,h/2,D/2)
        if s<0:q.ry(math.pi)
        P.append(q.mv(0,y0,0))
    P.append(tube([[-L/2-1,y0+h+.6,0],[L/2+1,y0+h+.6,0]],2.5,7,WK if not th else mm[1]))
    if gab is not None:
        for s in(1,-1):P.append(ext([(-d/2,y0),(d/2,y0),(0,y0+h*d/(2*D))],1.5,gab).ry(math.pi/2).mv(s*(w/2-.6),0,0))
    return join(P)
def win(w,h,arch=1,m=WIN,fr=WK):
    P=[cbox(w,h,1,0,m)]
    if arch:P.append(lathe([(w/2,0),(w/2,1)],10,m,(1,1)).rx(math.pi/2).mv(0,h/2,-.5))
    P+=[cbox(w+2,1.4,2.2,.3,fr).mv(0,-h/2-.6,.4),cbox(.8,h+(w/2 if arch else 0),1.4,0,fr).mv(0,w/4 if arch else 0,.3),cbox(w,.8,1.4,0,fr).mv(0,h*.1,.3)]
    for s in(-1,1):P.append(cbox(1.3,h,2,.3,fr).mv(s*(w/2+.4),0,.3))
    if arch:P.append(tube([[math.cos(a)*(w/2+.5),h/2+math.sin(a)*(w/2+.5),.6] for a in np.linspace(0,math.pi,8)],.9,5,fr))
    return join(P)
def door(w,h,m=WD,fr=None,arch=1):
    P=[];n=5;hh=lambda x:h-(w/2)+math.sqrt(max(0,(w/2)**2-x*x)) if arch else h
    for i in range(n):x=-w/2+(i+.5)*w/n;P.append(cbox(w/n*.94,hh(x),1.4,.2,m).tint(.1).mv(x,hh(x)/2,0))
    for y in(h*.25,h*.6):P.append(cbox(w*.95,1.3,.9,.2,IR).mv(0,y,.9))
    P.append(sph(.9,6,GO,4).mv(w*.28,h*.42,1.4))
    if arch:
        for a in np.linspace(0,math.pi,8):P.append(cbox(2.6,3.4,3,.5,fr or pick(STB)).tint(.08).rz(a-math.pi/2).mv(math.cos(a)*(w/2+1.4),h-w/2+math.sin(a)*(w/2+1.4),.4))
    for s in(-1,1):
        for j in range(3):P.append(cbox(3,(h-w/2)/3*.94,3,.5,fr or pick(STB)).tint(.08).mv(s*(w/2+1.4),(j+.5)*(h-w/2)/3,.4))
    return join(P)
def merlons(w,m=None,s=5.6,h=6,d=4):n=max(2,int(w/(s*1.75)));return join([cbox(s,h,d,.8,pick(m or STB)).tint(.08).mv(-w/2+(i+.5)*w/n,h/2,0) for i in range(n)])
def banner(w,h,m=TM,g=GO):
    P=[[-w/2,0],[w/2,0],[w/2,-h*.8],[0,-h],[-w/2,-h*.8]];q=ext(P,.7,m);return join([q,ext([(-w*.16,-h*.22),(w*.16,-h*.22),(w*.16,-h*.36),(0,-h*.52),(-w*.16,-h*.36)],.9,g).mv(0,0,.2),tube([[-w/2-1.4,.4,0],[w/2+1.4,.4,0]],.7,5,g),cbox(w,.9,.9,0,g).mv(0,-1.6,.1)])
def barrel(s=1):return join([lathe([(3.4*s,0),(4.4*s,3*s),(4.4*s,6*s),(3.4*s,9*s)],10,WL,(1,1)),lathe([(4.15*s,1.6*s),(4.35*s,2.6*s)],10,IR,(0,0)).sc(1.03,1,1.03),lathe([(4.35*s,6.4*s),(4.15*s,7.4*s)],10,IR,(0,0)).sc(1.03,1,1.03)])
def crate(s=7):return join([cbox(s,s,s,.4,WL)]+[cbox(s+.8,1.2,s+.8,.2,WD).mv(0,y,0) for y in(-s/2+.6,s/2-.6)]+[cbox(1.2,s,s+.8,.2,WD).mv(x,0,0) for x in(-s/2+.6,s/2-.6)]).mv(0,s/2,0).tint(.06)
def torch(y=0):return join([tube([[0,y,0],[0,y+7,2.5]],[.7,1],5,WK),lathe([(1.2,0),(2,1.6),(1.7,2.4)],7,IR,(1,0)).mv(0,y+6.6,2.4),sph(1.4,6,mat('#ffb040',0,.5,1),4).mv(0,y+9.2,2.4)])
def lantern(s=1):return join([cbox(3.2*s,4*s,3.2*s,.3,mat('#ffd27a',0,.4,1)),lathe([(2.9*s,2*s),(0,4.4*s)],4,WK,(1,0),math.pi/4,math.pi/4+2*math.pi),cbox(4*s,.8*s,4*s,.2,WK).mv(0,-2.2*s,0)]+[cbox(.6*s,4*s,.6*s,0,WK).mv(a*1.6*s,0,b*1.6*s) for a in(-1,1) for b in(-1,1)])
RF=[TM,TMD,TML]
# ---- сторожевая башня
def tower(rows=10):
    seed(101);P=[lathe([(31,-2),(30,2.5),(27,4)],20,pick(STD)),rwall(25,18.4,84,rows,STB,2.4,3,lambda a,y:(min(a,2*math.pi-a)<.30 and y<27))];P.append(lathe([(27.5,3),(27,8),(25.5,9)],20,STD[0],(0,0)))
    P.append(door(12,22).mv(0,3,24.6))
    for a,y in((-1.25,48),(1.35,40),(.12,58),(2.6,52),(-2.5,36)):P.append(win(4.6,8).mv(0,0,19.6+(84-y)/84*6).ry(a).mv(0,y,0))
    P.append(torch().mv(0,24,25).ry(.55));P.append(torch().mv(0,24,25).ry(-.55))
    for i in range(10):a=i*math.pi/5;P.append(tube([[0,72,19],[0,86,29]],1.5,5,WD).ry(a))
    P.append(lathe([(20,84),(31,86.5),(31.5,90),(0,90)],20,WD,(1,0)))
    for i in range(20):a=i*math.pi/10;P.append(cbox(9.6,2.2,3,.4,WL).tint(.12).mv(0,90.4,30.4).ry(a))
    for i in range(10):
        a=(i+.5)*math.pi/5;P.append(cbox(2.6,30 if i%2==0 else 13,2.6,.4,WD).tint(.08).mv(0,105 if i%2==0 else 97,28.4).ry(a))
        P.append(cbox(17,2,1.6,.3,WL).tint(.1).mv(0,102,28.4).ry(a+math.pi/10));P.append(cbox(17,1.4,1.4,.3,WD).mv(0,96.5,28.4).ry(a+math.pi/10))
    P.append(banner(11,24).mv(0,86,33).ry(0));P.append(lathe([(33,118),(33,121),(30,121)],10,WD,(0,0)));P.append(cshin(37,46,6,119,RF));return join(P)
q=tower();G['tower']=build(q,.16,True,40)
seed(102);P=[lathe([(31,-2),(30,2.5),(27,4)],20,STD[0]),rwall(25,23.5,24,3,STB,2.4,3,lambda a,y:(min(a,2*math.pi-a)<.30) or (y>12 and 1.4<a<3.4) or (y>20 and 4<a<5.2)),lathe([(23.5,3),(22,10),(0,12)],16,MOR,(0,0))]
for i in range(26):a,r=rnd(0,6.28),rnd(8,46);P.append(rock(rnd(3,7),i,pick(STB),0,.5,(1.2,.8,1)).tint(.08).mv(math.sin(a)*r,2 if r>24 else 11,math.cos(a)*r))
for i in range(6):a=rnd(0,6.28);P.append(cbox(3,3,rnd(20,34),.4,WK).rx(rnd(-.3,.3)).ry(a).mv(math.sin(a)*22,rnd(4,14),math.cos(a)*22))
P.append(cshin(20,24,4,0,[TMD,TM]).rz(1.9).mv(24,10,16));G['tower_ruin']=build(join(P),.2,True,40)
# ---- главный замок
def turret(r,h,rows,roof,rh,y=0,n=16):
    P=[rwall(r*1.12,r,h,rows,STB,2,y,seg=16),lathe([(r+.4,y+h-3),(r+3.6,y+h+2),(r+3.6,y+h+5),(r*.6,y+h+5)],16,STD[1],(0,1))]
    for i in range(8):P.append(cbox(5,6,3,.7,pick(STB)).tint(.08).mv(0,y+h+8,r+2).ry(i*math.pi/4))
    P.append(cshin(r+3.4,rh,5,y+h+9,RF,n));return join(P)
def keep():
    seed(110);P=[cbox(124,8,86,2.5,STD[0]).mv(0,2,0),cbox(116,6,78,2,STD[2]).mv(0,7,0)];P.append(sbox(94,64,56,8,STB,lambda i,x,y:i==0 and abs(x)<13 and y<30).mv(0,8,0))
    for i,(w,o) in enumerate(((94,28),(56,47),(94,28),(56,47))):P.append(join([cbox(w+5,4,5,1,STD[1]),merlons(w+4,None,6.5,7,5).mv(0,2,0)]).mv(0,73,o+.5).ry(i*math.pi/2))
    P.append(cbox(88,2,50,0,STD[2]).mv(0,71,0))
    P.append(sbox(44,54,34,6,STB).mv(0,70,-6))
    for i,(w,o) in enumerate(((44,17),(34,22),(44,17),(34,22))):P.append(join([cbox(w+5,4,5,1,STD[1]),merlons(w+4,None,6,7,5).mv(0,2,0)]).mv(0,125,o+.5).ry(i*math.pi/2).mv(0,0,-6))
    P.append(groof(30,24,24,5,RF,3,127,TMD).mv(0,0,-6))
    P+=[turret(13,84,9,1,34).mv(-54,2,24),turret(13,84,9,1,34).mv(54,2,24),turret(11.5,98,11,1,34).mv(-50,2,-24),turret(11.5,98,11,1,34).mv(50,2,-24),turret(9,132,14,1,36,0,14).mv(27,2,-22)]
    P.append(door(21,31,WD).mv(0,9,29.6))
    for k in range(4):P.append(cbox(30-k*1,2.4,6,.6,pick(STB)).mv(0,8-k*2.3,33+k*5))
    for x in(-26,26):P.append(banner(15,38).mv(x,66,31));
    for x in(-17,17):P.append(torch().mv(x,28,30))
    for x in(-36,-13,13,36):P.append(win(6,11).mv(x,53,29.8))
    for x in(-13,0,13):P.append(win(5.5,12).mv(x,102,12.8))
    for s in(-1,1):
        for z in(-12,8):P.append(win(5.5,11).ry(s*math.pi/2).mv(s*48.8,46,z))
    P.append(join([lathe([(9,0),(9.6,4),(8.4,4),(8,1)],8,GO,(0,0),fold=lambda r,y,a:(r,y+(3.4 if y>2 and int(round(a/(math.pi/4)))%2==0 else 0))),sph(4.2,10,mat('#ffffff',0,.3,.3,1)).mv(0,3,0)]).mv(0,152,-6));return join(P)
G['keep']=build(keep(),.12,True,40)
seed(111);P=[cbox(124,8,86,2.5,STD[0]).mv(0,2,0),sbox(94,18,56,2,STB,lambda i,x,y:y>9 and rnd()<.5).mv(0,6,0)]
for i in range(70):a=rnd(0,6.28);r=rnd(0,1)**.6;P.append(rock(rnd(4,10),i,pick(STB),0,.5,(1.2,.8,1)).tint(.08).mv(math.sin(a)*r*66,rnd(3,8)+(1-r)*22,math.cos(a)*r*44))
for i in range(9):a=rnd(0,6.28);P.append(cbox(3.6,3.6,rnd(26,44),.5,WK).rx(rnd(-.5,.5)).ry(a).mv(rnd(-40,40),rnd(14,28),rnd(-24,24)))
P.append(cshin(17,30,5,0,RF).rz(2).mv(-34,20,26));P.append(rwall(13,12,30,4,STB,2,0,lambda a,y:y>18 and a<3).mv(54,2,24));G['keep_ruin']=build(join(P),.14,True,32)
# ---- малая крепость героев
seed(112);P=[cbox(74,6,52,2,STD[0]).mv(0,1,0),sbox(52,34,34,5,STB,lambda i,x,y:i==0 and abs(x)<9 and y<20).mv(0,3,0),door(14,20).mv(0,4,18.4),cbox(50,2,32,0,STD[2]).mv(0,37,0)]
for i,(w,o) in enumerate(((52,17),(34,26),(52,17),(34,26))):P.append(merlons(w+4,None,6,6,4.5).mv(0,37,o).ry(i*math.pi/2))
P+=[turret(8.5,46,6,1,24,0,12).mv(x,1,z) for x,z in((-29,16),(29,16))]+[banner(9,17).mv(0,37,19.6)]+[win(4.4,8).mv(x,26,18.8) for x in(-17,17)];G['fort']=build(join(P),.16)
# ---- таверна
def timber(w,h,d,y=0,st=11):
    P=[cbox(w,h,d,0,PLA).mv(0,y+h/2,0)]
    for i,(ww,o) in enumerate(((w,d/2),(d,w/2),(w,d/2),(d,w/2))):
        Q=[cbox(ww+2,3,2.4,.4,WK).mv(0,1.4,0),cbox(ww+2,3,2.4,.4,WK).mv(0,h-1.4,0)];n=max(2,int(round(ww/st)))
        for k in range(n+1):Q.append(cbox(2.8,h,2.4,.4,WK).tint(.08).mv(-ww/2+k*ww/n,h/2,0))
        for k in(0,n-1):Q.append(cbox(2.2,math.hypot(ww/n,h)*.92,1.8,.3,WD).rz((1 if k==0 else -1)*math.atan2(ww/n,h)).mv(-ww/2+(k+.5)*ww/n,h/2,0))
        P.append(join(Q).mv(0,y,o+.3).ry(i*math.pi/2))
    return join(P)
RD=[mat(c,0,.85) for c in('#a8452f','#93392a','#ba5638')];GR=[mat(c,0,.95) for c in('#4f7a36','#406a2e','#658f42')]
seed(120);P=[cbox(80,6,52,1.5,STD[0]).mv(0,1,0),sbox(72,20,44,3,STB,lambda i,x,y:i==0 and abs(x+12)<10).mv(0,4,0),timber(74,22,46,24),groof(74,46,32,7,RD,7,46,PLA),door(14,20).mv(-12,4,23.6)]
for x in(10,26):P.append(win(9,8,0).mv(x,15,23.4))
for x in(-24,-5,14,30):P.append(win(7,9,0).mv(x-2,36,24))
for s in(-1,1):P.append(win(7,9,0).ry(s*math.pi/2).mv(s*38,36,2));P.append(win(6,8).ry(s*math.pi/2).mv(s*38,58,0))
P.append(sbox(11,58,11,9,STD,None,1.2).mv(24,36,-8));P.append(cbox(14,3,14,.7,STB[0]).mv(24,95,-8))
P.append(join([groof(16,15,10,3,RD,3,0,PLA),cbox(16,10,15,0,PLA).mv(0,-4,0),win(7,7).mv(0,-1,0).ry(math.pi/2).mv(8.4,0,0)]).ry(-math.pi/2).mv(-14,60,18))
P+=[tube([[-37,34,24],[-37,34,37]],1.1,5,WK),cbox(1.4,10,12,.4,WL).mv(-37,26,33),sph(2.4,7,GO,5).sc(1,1.2,.8).mv(-36,26,33),tube([[-37,33,29],[-37,31,29]],.3,4,IR),tube([[-37,33,36],[-37,31,36]],.3,4,IR)]
P+=[barrel().mv(36,2,30),barrel().mv(27,2,32),barrel(.9).mv(32,2,38),crate(9).ry(.4).mv(46,1,24),lantern().mv(-22,22,27),lantern().mv(-1,22,27),cbox(20,2,6,.5,WL).mv(10,8,36),cbox(2,8,5,.3,WD).mv(3,4,36),cbox(2,8,5,.3,WD).mv(17,4,36)];G['tavern']=build(join(P),.16)
# ---- казарма
seed(121);P=[cbox(76,6,50,1.5,STD[0]).mv(0,1,0),sbox(66,26,40,4,STB,lambda i,x,y:i==0 and abs(x)<11).mv(0,4,0),timber(68,12,42,30,13),groof(68,42,30,7,RF,7,42,PLB),door(16,23).mv(0,4,21.6)]
for x in(-24,24):P.append(win(7,10).mv(x,18,21.6));P.append(banner(10,20).mv(x*.62,42,27))
for s in(-1,1):P.append(torch().mv(s*13,22,21.6));P.append(win(7,9).ry(s*math.pi/2).mv(s*34.6,20,0));P.append(tube([[s*41,42+30*.0+2,0],[s*41,42+34,0]],1.2,5,WK))
def shieldp(r=5,m=TM):return join([lathe([(0,1.6),(r*.6,1.2),(r*.9,.3),(r,0)],12,m,(0,0)).cp(),lathe([(r*.86,.4),(r,.9),(r*1.06,0)],12,IR,(0,0)),sph(r*.24,6,GO,4).mv(0,1.6,0)])
def fixw(q):q.f=q.f[:,::-1];return q
def rack():P=[tube([[-10,0,0],[-10,14,0]],1,5,WD),tube([[10,0,0],[10,14,0]],1,5,WD),cbox(24,1.6,1.6,.3,WL).mv(0,11,0),cbox(24,1.6,1.6,.3,WL).mv(0,4,0)]+[join([tube([[x,1,2.4],[x,20,.4]],.55,5,WK),lathe([(1.3,0),(0,5)],5,IR,(1,0)).mv(x,20,.4)]) for x in(-7,-3.5,0,3.5,7)];return join(P)
P.append(rack().ry(.25).mv(-40,0,32))
def dummy():return join([tube([[0,0,0],[0,20,0]],1.2,6,WD),tube([[-9,15,0],[9,15,0]],1.1,6,WD),lathe([(3.4,8),(4.6,11),(4.4,17),(2.4,19)],9,THA[0]),sph(3.6,9,THA[2],6).mv(0,23,0),tube([[-3.4,18.4,3],[3.4,10,4]],.5,4,mat('#b03a2a'))])
P+=[dummy().ry(-.3).mv(38,0,34),shieldp(5.4).rx(math.pi/2).mv(-13.5,34,27.6).mv(0,0,0),crate(8).ry(.3).mv(46,0,16),barrel(.9).mv(-46,0,14)];G['barracks']=build(join(P),.16)
# ---- стена, угловая башня, ворота
seed(130);P=[cbox(44,34,13,0,MOR).mv(0,17,0),fwall(44,34,5,STB,1.7,12).mv(0,0,6.4),fwall(44,34,5,STB,1.7,12).ry(math.pi).mv(0,0,-6.4),cbox(44,3.4,18,.8,STD[1]).mv(0,35,0)]+[merlons(44,None,6.2,7,4).mv(0,36.4,z) for z in(7,-7)]+[cbox(44,5,17,1,STD[0]).mv(0,1.5,0)];G['wall']=build(join(P),.3,True,40)
seed(131);G['turret']=build(join([lathe([(24,-2),(23,4),(20,6)],16,STD[0]),turret(16.5,48,6,1,34,3,16),banner(10,20).mv(0,50,21.5)]+[win(4.4,8).mv(0,30,18).ry(a) for a in(.9,-.9,3)]),.2)
seed(132);G['turret2']=build(join([lathe([(19,-2),(18,4),(15.5,6)],16,STD[0]),turret(12,46,6,1,28,3,13),torch().mv(0,26,13)]),.2)
def gate(open_=0):
    seed(133);P=[]
    for i,x in enumerate((-1,1)):
        Q=[cbox(4,36,3.4,.4,WD).tint(.12).mv(x*(3+k*5.4),18,0) for k in range(6)]+[cbox(33,2.6,1.4,.3,IR).mv(x*16.5,y,2.2) for y in(8,28)]+[sph(1.3,5,GO,3).mv(x*(5+k*8),y,3.2) for k in range(4) for y in(8,28)]+[tube([[x*5+math.cos(a)*2.4,17+math.sin(a)*2.4,2.6] for a in np.linspace(0,2*math.pi,9)],.6,4,IR,(0,0))]
        P.append(join(Q))
    P+=[cbox(76,8,12,1.4,STD[1]).mv(0,41,0),merlons(76,None,6.4,7,5).mv(0,45,3.6),merlons(76,None,6.4,7,5).mv(0,45,-3.6),banner(13,15).mv(0,44,7)];return join(P)
G['gate']=build(gate(),.25)
seed(134);G['gate_ruin']=build(join([rock(rnd(3,7),i,pick(STB),0,.5,(1.2,.8,1)).tint(.08).mv(rnd(-32,32),2,rnd(-9,9)) for i in range(16)]+[cbox(4,3,rnd(16,28),.4,WK).rx(rnd(-.2,.2)).ry(rnd(0,6)).mv(rnd(-26,26),rnd(3,7),rnd(-6,6)) for i in range(7)]),.25)
# ---- лавка свитков
def shop():
    seed(140);pu,cr=mat('#ececec',0,.85,0,1),CR;P=[]
    for x in(-36,36):
        for z,h in((-14,58),(20,48)):P.append(tube([[x,0,z],[x,h,z]],1.7,6,WD))
    n=9
    for i in range(n):
        x0=-41+i*82/n;x1=x0+82/n;m=pu if i%2==0 else cr;pts=[(-19,60),(0,59),(18,52),(29,45)];V=[];F=[]
        for z,y in pts:
            for x in(x0,x1):V.append([x,y,z])
        for x in(x0,(x0+x1)/2,x1):V.append([x,38.5 if x!=(x0+x1)/2 else 35.5,29.6])
        for j in range(3):a=j*2;F+=[(a,a+2,a+3),(a,a+3,a+1)]
        F+=[(6,8,9),(6,9,7),(7,9,10)];q=M(V,F,m);q.sm=50;b=q.cp();b.f=b.f[:,::-1];b.v=b.v-np.array([0,.7,0]);b.t*=.7;P+=[q,b]
    P+=[cbox(74,3,16,.6,WL).mv(0,20,16),cbox(70,18,12,.4,WD).mv(0,10,16)]+[cbox(3,18,13,.4,WK).mv(x,10,16) for x in(-34,-12,12,34)]+[cbox(74,2,2,.3,GO).mv(0,18.6,24)]
    for i,(x,c) in enumerate(((-28,'#7fd0ff'),(-20,'#ffd25e'),(-12,'#e07070'),(12,'#9be26a'),(20,'#c79bff'),(29,'#ffb06a'))):P.append(join([tube([[-5,0,0],[5,0,0]],1.9,7,CR),tube([[-1,0,0],[1,0,0]],2.2,7,mat(c,0,.6,.15))]).ry(rnd(-.5,.5)).mv(x,23.6,rnd(13,19)))
    P+=[cbox(70,46,2,.5,WD).mv(0,24,-15)]+[cbox(66,1.6,7,.3,WL).mv(0,y,-11) for y in(18,30,42)]
    for i in range(20):y=(19,31,43)[i%3];P.append(tube([[0,0,-3],[0,0,3]],1.8,6,pick([CR,PLB])).mv(-31+i*3.2,y+1.8,-11))
    for s in(-1,1):P.append(lantern(1.2).mv(s*36,34,27));P.append(tube([[s*36,46,22],[s*36,46,27],[s*36,40,27]],.6,4,IR))
    R_=mat('#4a3b6b',0,.9);H_=mat('#3a2d55',0,.9)# торговец
    P+=[lathe([(9,0),(8,14),(6.4,24),(4,30)],12,R_),sph(6,12,mat('#e8c39e',0,.8)).mv(0,34,2),lathe([(7.4,26),(8,32),(7,38),(3.4,42.6),(0,44)],12,H_,(0,0),.75,2*math.pi-.75),lathe([(3.4,0),(3,-4),(0,-9)],8,mat('#e6e2da'),(0,0)).sc(1,1,.6).mv(0,32,6.6),tube([[-7,24,2],[-10,20,8],[-5,21.6,12]],[2.6,2.4,2],6,R_),tube([[7,24,2],[10,20,8],[5,21.6,12]],[2.6,2.4,2],6,R_),sph(2,6,mat('#e8c39e'),4).mv(-4.6,22,12.6),sph(2,6,mat('#e8c39e'),4).mv(4.6,22,12.6)]
    P+=[crate(10).ry(.3).mv(-48,0,8),barrel(1.1).mv(48,0,6),barrel(.9).mv(50,0,17)];return join(P)
G['shop']=build(shop(),.2)
# ---- лесная база
def hut(sd):
    seed(sd);P=[cbox(66,5,54,1.4,STD[0]).mv(0,.5,0)]
    for i in range(6):
        y=5+i*5.4
        for s in(-1,1):P.append(tube([[-31,y,s*23],[31,y,s*23]],3,8,pick([WD,WL])).tint(.1) if not(s==1 and i<5) else join([tube([[-31,y,23],[-10,y,23]],3,8,WD),tube([[10,y,23],[31,y,23]],3,8,WD)]).tint(.1));P.append(tube([[s*28,y+2.6,-26],[s*28,y+2.6,26]],3,8,pick([WD,WL])).tint(.1))
    P+=[cbox(54,34,44,0,WK).mv(0,18,0),door(17,26,WL,WK).mv(0,2,23.6),groof(58,48,32,6,GR,8,35,WD)]
    for s in(-1,1):P.append(win(7,8,0).mv(s*20,20,25.4))
    for i in range(7):P.append(sph(rnd(3,5.5),7,MOSS,4).sc(1.4,.35,1).rx(.55).mv(rnd(-28,28),56,rnd(8,14)))
    P+=[barrel(.9).mv(34,0,30),tube([[27,54,-8],[27,82,-8]],1,5,WK),lathe([(3,34),(6,40),(3.4,46)],8,mat('#d9b36a'),(1,1)).mv(-34,-34,30)];return join(P)
G['hut']=build(hut(150),.18)
seed(151);P=[]
for i in range(5):h=rnd(38,46);x=-17.6+i*8.8;P.append(join([cyl(4.6,4.2,h,8,pick([WD,WL])),lathe([(4.2,0),(0,8)],8,WL,(0,0)).mv(0,h,0)]).tint(.12).mv(x,0,rnd(-.6,.6)))
P+=[tube([[-22,30,4.4],[22,30,4.4]],1.7,6,WK),tube([[-22,14,4.4],[22,14,4.4]],1.7,6,WK)];G['palisade']=build(join(P),.3)
# ---- церковь
seed(160);P=[cbox(76,6,66,1.6,STD[0]).mv(0,.5,0),sbox(54,34,42,5,[STB[0],STB[2],mat('#c4baa4',0,.95)],lambda i,x,y:i==0 and abs(x+4)<9).mv(-6,3,0),groof(54,42,34,7,RD,6,37,mat('#d2c7ae',0,.95)).mv(-6,0,0),door(14,22).mv(-10,3,22.6)]
gls=[mat('#ff8a6a',0,.3,.8),mat('#7fd0ff',0,.3,.8),mat('#ffd76a',0,.3,.8)]
for x,g in((-27,0),(8,1)):P.append(win(6.5,14,1,gls[g],STD[1]).mv(x,20,22.8))
for s in(-1,1):P.append(win(7,14,1,gls[2],STD[1]).ry(s*math.pi/2).mv(-6+s*28.6,22,0))
P+=[sbox(24,84,24,12,STB).mv(28,2,4),cbox(29,4,29,1,STD[1]).mv(28,87,4)]+[cbox(4,18,4,.6,pick(STB)).mv(28+a*10,98,4+b*10) for a in(-1,1) for b in(-1,1)]+[cbox(28,3,28,.8,STD[1]).mv(28,108,4),lathe([(1,14),(3,12.6),(5,6),(7,1),(7.4,0)],12,GO,(0,0)).sc(1,1,1).mv(28,92,4)]
r=cshin(20,38,6,109,RD,14).mv(28,0,4);P+=[r,cbox(2.6,22,2.6,.4,GO).mv(28,160,4),cbox(13,2.6,2.6,.4,GO).mv(28,163,4),win(6,12).mv(28,62,17),win(6,12).ry(math.pi/2).mv(41,62,4)]
q=lathe([(7.4,0),(7,1),(5,6),(3,12.6),(0,14)],12,GO,(0,0)).mv(28,92,4);P.append(q)
for i,(x,z) in enumerate(((-52,20),(-60,2),(-50,-16),(54,34),(66,18))):P.append(join([cbox(9,13,3,1,pick(STD)).mv(0,6,0),lathe([(4.5,0),(4.5,3)],10,pick(STD),(1,1)).rx(math.pi/2).mv(0,12.4,-1.5)] if i%2 else [cbox(3,15,3,.6,STD[0]).mv(0,7,0),cbox(9,3,3,.6,STD[0]).mv(0,10,0)]).rz(rnd(-.14,.14)).ry(rnd(-.3,.3)).mv(x,0,z))
G['church']=build(join(P),.16)
# ---- алтарь
def ngon(r,h,n,m,b=1.2):return lathe([(r-b*.3,0),(r,b),(r,h-b),(r-b,h)],n,m)
seed(170);ru=mat('#8fd8ff',0,.4,.7);P=[ngon(40,6,8,STD[0]).mv(0,-1,0),ngon(31,7,8,STB[1]).mv(0,5,0),ngon(21,8,8,STB[0]).mv(0,12,0)]+[join([cbox(8,34,8,1.6,pick(STB)),cbox(11,5,11,1.2,STD[1]).mv(0,18,0),lathe([(5,0),(0,9)],4,STB[2],(1,0),math.pi/4,math.pi/4+2*math.pi).mv(0,20,0),cbox(2.4,14,.8,.2,ru).mv(0,2,4)]).ry(-a).mv(math.sin(a)*0,17,0).mv(math.sin(a)*37,0,math.cos(a)*37) for a in(math.pi/4,3*math.pi/4,5*math.pi/4,7*math.pi/4)]
P.append(lathe([(8,20),(10,24),(13,26),(13,28),(0,26.4)],8,GO,(0,0)))
for i in range(8):a=i*math.pi/4+math.pi/8;P.append(cbox(5,1,2,.2,ru).mv(0,12.2,25).ry(a))
G['altar']=build(join(P),.2)
cr=mat('#ffffff',0,.12,.55,1);q=lathe([(0,-20),(8,-5),(9,3),(0,22)],6,cr,(0,0));q.sm=5;s=[lathe([(0,-7),(2.6,0),(0,8)],5,cr,(0,0)).mv(0,0,16).ry(a) for a in(0,2.1,4.2)]
for x in s:x.sm=5
G['crystal']=build(join([q]+s),.01,False,8)
# ---- форпост
seed(180);P=[ngon(33,5,10,STD[0]).mv(0,-1,0),rwall(24,21,28,4,STB,2,3,lambda a,y:min(a,2*math.pi-a)<.32 and y<20),lathe([(21,30),(24,32),(24,35),(0,35)],16,STD[1],(0,0)),door(11,17).mv(0,3,23.6)]+[cbox(6,6.4,4,.8,pick(STB)).tint(.08).mv(0,38,22).ry(i*math.pi/5) for i in range(10)]+[tube([[0,34,0],[0,96,0]],[1.9,1.3],7,WD),sph(2.6,8,GO,5).mv(0,97,0),torch().mv(0,20,22.8).ry(.6),torch().mv(0,20,22.8).ry(-.6),cbox(26,2,2,.3,WL).mv(0,64,0)]
P+=[tube([[x*18,2,30],[x*18,18,30]],1.3,5,WD) for x in(-1,1)];G['outpost']=build(join(P),.2)
# ---- лагеря
bn=mat('#e6dcc0',0,.8)
def skull(s=1):return join([sph(4*s,9,bn,6).sc(1,.95,1.15).mv(0,4.4*s,0),cbox(4.4*s,2.8*s,3*s,.6*s,bn).mv(0,1.6*s,3.2*s)]+[sph(1.15*s,6,DK,4).mv(x*1.7*s,4.4*s,3.9*s) for x in(-1,1)])
def fire(r=9):return join([rock(rnd(2.6,3.6),i,pick(STD),0,.4,(1.1,.8,1)).mv(math.sin(a)*r,1.4,math.cos(a)*r) for i,a in enumerate(np.linspace(0,2*math.pi,10)[:-1])]+[tube([[math.sin(a)*r*.8,1,math.cos(a)*r*.8],[-math.sin(a)*1,8,-math.cos(a)*1]],1.5,5,WK) for a in np.linspace(0,2*math.pi,6)[:-1]]+[lathe([(r*.7,.6),(0,1.6)],9,mat('#ff7a22',0,.8,.9),(0,0))])
def tot(h=40,c='#b8402e'):return join([cyl(4,3.4,h,8,WD),sph(5.6,9,WL,6).mv(0,h*.62,0),cbox(14,5,2.6,.8,mat(c)).mv(0,h*.82,1),skull(1.05).mv(0,h-1,0)]+[lathe([(1,0),(0,8)],5,bn,(1,0)).rz(-s*1.0).mv(s*4,h+4,0) for s in(-1,1)]+[sph(1,5,mat('#ffcf40',0,.5,.9),4).mv(s*2,h*.65,5) for s in(-1,1)])
def tent(s=1,c='#8a6a42'):
    a,b=mat(c,0,.95),mat('#6a4e2e',0,.95);q=lathe([(18*s,0),(11*s,11*s),(1.5*s,30*s)],9,a,(0,0),.42,2*math.pi-.42,lambda r,y,t:(r*(1+.05*math.cos(t*9)),y));d=q.cp();d.f=d.f[:,::-1];d.m[:]=b;d.v*=.97;return join([q,d]+[tube([[math.sin(t)*3*s,26*s,math.cos(t)*3*s],[-math.sin(t)*5*s,38*s,-math.cos(t)*5*s]],.9*s,5,WD) for t in(0,2.1,4.2)])
def ring(R,n,sd):return [rock(rnd(4,6.6),sd+i,pick(STD),0,.45,(1.1,.9,1)).tint(.08).mv(math.sin(a)*R,1.6,math.cos(a)*R) for i,a in enumerate(np.linspace(0,2*math.pi,n+1)[:-1]) if rnd()<.86]
seed(190);G['camp0']=build(join(ring(68,17,900)+[fire(11).mv(0,0,0),tot(46).mv(-46,0,-34),tot(46).mv(46,0,-34),tent(1.25).ry(.5).mv(-54,0,2).mv(8,0,-14),skull(1.3).ry(.4).mv(26,0,26),skull().ry(-1).mv(33,0,20)]+[tube([[a,1.4,b],[a+9,2,b+4]],1,5,bn) for a,b in((18,30),(-30,28),(-22,34))]),.12)
seed(191);G['camp1']=build(join(ring(54,14,930)+[fire(9),tot(40,'#d9a13a').mv(0,0,-46),tent(1).ry(-.6).mv(38,0,-24),skull(1.2).ry(-.5).mv(-24,0,24),skull(.9).ry(.9).mv(-33,0,18)]+[tube([[a,1.4,b],[a+8,2,b-4]],1,5,bn) for a,b in((20,26),(-16,32))]),.14)
seed(192);G['camp2']=build(join(ring(42,12,960)+[fire(8),tot(34,'#4f8a3a').mv(-30,0,-24),tent(.8,'#6e7a3e').ry(-.4).mv(28,0,-20),crate(7).ry(.5).mv(-34,0,8),barrel(.8).mv(-30,0,17)]),.16)
# ---- родник: каменный круг и росток
seed(195);P=[ngon(44,3.5,14,STD[2]).mv(0,-1,0)]+[join([cbox(9,rnd(26,38),7,1.6,pick(STB)).tint(.06).mv(0,14,0),sph(5,7,MOSS,4).sc(1.1,.35,.9).mv(0,rnd(28,31),0)]).rz(rnd(-.1,.1)).mv(0,0,-48).ry(a) for a in np.linspace(-1.9,1.9,7)]+[lathe([(20,2),(21,6),(18,6.6),(16.5,3.4),(0,3)],14,STB[0],(0,0)),lathe([(16.6,4.4),(0,4.6)],14,mat('#57c8b0',0,.15,.25),(0,0))];G['spring']=build(join(P),.2)
def leaf(L,w,m,an,lift):
    V=[];F=[]
    for j in range(6):t=j/5;y=6+lift*math.sin(t*2.2)*L*.6;r=t*L;ww=w*math.sin(math.pi*min(1,t*.92+.08))**.8;V+=[[-ww,y+1,r],[0,y-.6,r],[ww,y+1,r]]
    for j in range(5):
        for k in(0,1):a=j*3+k;F+=[(a,a+1,a+4),(a,a+4,a+3)]
    q=M(V,F,m);b=q.cp();b.f=b.f[:,::-1];return join([q,b]).ry(an)
lg,ll=mat('#4fc46a',0,.5,.12),mat('#8dff9a',0,.4,.6);G['sprout']=build(join([leaf(22,5.4,lg,a,.9) for a in(.5,2.6,4.6)]+[leaf(15,4,mat('#7be084',0,.5,.25),a,1.5) for a in(1.5,3.6,5.7)]+[tube([[0,4,0],[1,20,0],[0,34,0]],[2.4,1.7,1.2],7,lg),lathe([(0,32),(4.4,37),(5,42),(2.4,48),(0,52)],9,ll,(0,0))]),.3)
# ---- мост: локально x — поперёк реки (220), z — вдоль (200)
def bridge():
    seed(200);P=[];hy=lambda x:5.5+9*math.cos(max(-1,min(1,x/110))*math.pi/2);n=21
    for i in range(n):
        x=-110+(i+.5)*220/n
        for z0,z1 in((-92,-31),(-31,30),(30,92)):
            o=rnd(-3,3);P.append(cbox(220/n*.93,3.4,z1-z0-.8,.7,pick([WL,WL,WD])).tint(.13,.04).rz(math.atan((hy(x+1)-hy(x-1))/2)).mv(x,hy(x)-1.7+rnd(-.3,.3),(z0+z1)/2))
    for z in(-88,-30,30,88):P.append(tube([[x,hy(x)-6,z] for x in np.linspace(-112,112,9)],[4]*9,6,WK))
    for s in(-1,1):
        for i in range(7):x=-108+i*36;P.append(join([cbox(6.4,25,6.4,1,WD).mv(0,8,0),cbox(8.4,2.4,8.4,.7,WL).mv(0,21,0),lathe([(4,22),(0,27)],4,WK,(0,0),math.pi/4,math.pi/4+2*math.pi)]).tint(.08).mv(x,hy(x),s*96))
        for dy in(10,17):P.append(tube([[x,hy(x)+dy,s*96] for x in np.linspace(-108,108,13)],1.9,6,WL).tint(.05))
        P.append(tube([[x,hy(x)-3.2,s*98.5] for x in np.linspace(-112,112,9)],[3.4]*9,6,WK))
        for x in(-108,108):P.append(lantern(1.7).mv(x,hy(x)+30,s*96))
    for x in(-62,62):
        for z in(-82,-28,28,82):P.append(rwall(12,10,24,3,STD,2,-24,seg=12).mv(x,0,z))
    for x in(-112,112):P.append(join([cbox(9,10,13,1.6,pick(STB)).tint(.1).mv(x,1,-92+i*14.2) for i in range(14)]))
    return join(P)
G['bridge']=build(bridge(),.06,False,40)
# ---- мелочи
seed(210);G['lamp']=build(join([tube([[0,0,0],[0,36,0]],[1.8,1.3],6,WD),tube([[0,34,0],[7,35,0]],1,5,WD),lantern(1.35).mv(7,28.6,0),rock(4,1,STD[0],0,.4,(1.2,.6,1.2))]),.3)
def wheel(r):return join([tube([[math.cos(a)*r,math.sin(a)*r,0] for a in np.linspace(0,2*math.pi,15)],1.2,5,WD,(0,0))]+[tube([[0,0,0],[math.cos(a)*r,math.sin(a)*r,0]],.7,4,WL) for a in np.linspace(0,2*math.pi,9)[:-1]]+[sph(1.8,6,IR,4)])
G['cart']=build(join([cbox(34,2,18,.4,WL).mv(0,10,0),cbox(34,7,1.6,.4,WD).mv(0,14,9),cbox(34,7,1.6,.4,WD).mv(0,14,-9),cbox(1.6,7,18,.4,WD).mv(-17,14,0),wheel(9).mv(-4,9,11.4),wheel(9).mv(-4,9,-11.4),tube([[17,10,6],[38,3,5]],1,5,WD),tube([[17,10,-6],[38,3,-5]],1,5,WD),crate(9).ry(.3).mv(-8,11,2),barrel(.9).mv(5,11,-3)]+[sph(5,8,THA[i%3],5).sc(1.3,.7,1).mv(8+i*3,13,3-i*3) for i in range(3)]),.3)
G['sign']=build(join([tube([[0,0,0],[0,30,0]],1.5,6,WD),ext([(-3,20),(17,20),(21,23.5),(17,27),(-3,27)],1.8,WL,.3).mv(0,0,1.8),ext([(3,11),(-16,11),(-20,14.5),(-16,18),(3,18)],1.8,WL,.3).mv(0,0,1.8)]),.3)
G['fence']=build(join([tube([[x,0,0],[x,14,0]],1.5,6,WD) for x in(-18,0,18)]+[tube([[-22,y,1],[22,y+rnd(-1,1),1]],1.1,5,WL) for y in(6,11)]),.3)
G['well']=build(join([rwall(13,12.4,14,3,STB,1.8,0,seg=14),lathe([(12.6,14),(9.6,14),(9.6,5),(0,5)],14,mat('#2a4a5a',0,.2),(0,0)),tube([[-12,8,0],[-12,38,0]],1.6,6,WD),tube([[12,8,0],[12,38,0]],1.6,6,WD),tube([[-12,29,0],[12,29,0]],1.4,6,WL),groof(24,14,10,3,RD,4,37,None),tube([[0,29,0],[0,20,0]],.4,4,CR),lathe([(2.4,0),(3,5)],8,WD,(1,0)).mv(0,15,0)]),.25)
G['hay']=build(join([lathe([(15,0),(15.6,6),(12,16),(5,23),(0,25)],14,THA[0],(0,0),fold=lambda r,y,a:(r*(1+.05*math.cos(a*7+y)),y)),tube([[8,14,8],[14,30,16]],.8,5,WD)]),.35)
write_glb(OUT+'build.glb',G)
