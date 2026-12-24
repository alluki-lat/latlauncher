from gear import *
import sys
G={}
def base(b,skin=SK,hn=640):return [b.head(skin,hn)]
# 0 Воин
def h0():
    b=Body(mus='maxmuscle');r,rd=mat('#d23c2c',0,.75),mat('#8e2218',0,.8);P=base(b)+[b.eyes(),b.brows('#5a3216'),top(b,rd),pants(b,mat('#4d3a2c',0,.9)),boots(b,LED,LE),band(b,33,47.5,ST,1.5,('chest','spine'),420),panel(b,lambda y:11 if y>28 else 11+(28-y)*.14,[44,40,36,31,26,21,16,11],r,2.6,cut=lambda u:-3.4*(1-np.abs(u))),panel(b,10,[30,25,20,15,11],r,2.0,-1),belt(b),pauld(b,ST,GO,6.6),armw(b,'larm',ST,3.6,4.2,8,1,flare=.3),b.fist('L',LE),b.fist('R',LE)]
    z=surfz(b,np.array([0.]),np.array([38.]))[0];P.append(b.rig(join([cbox(2,9,1,.2,GO),cbox(6.4,2,1,.2,GO).mv(0,1.6,0)]).mv(0,38,z+3.2),'chest'))
    H=b.J['head'];he=join([lathe([(9.0,-3.5),(9.4,-2),(9.3,3),(8.0,7),(5,9.6),(0,10.6)],18,ST,(0,0),.62,2*math.pi-.62),lathe([(9.2,1.5),(9.25,3),(8.0,7),(5,9.6),(0,10.6)],18,ST,(0,0),-.62,.62),lathe([(9.7,.2),(9.9,1),(9.7,2.2)],20,GO,(0,0)),cbox(1.6,7,1.4,.3,GO).mv(0,-1.6,9.5),tube([[0,9.5,6],[0,11.4,0],[0,9.4,-6]],[.7,.9,.7],6,GO)]);he=he.sc(.98,1,1.06);he.sm=60;P.append(b.at(he,'head',0,10.2,.4))
    pl=join([tube([[0,20,5],[0,25,1],[0,25.5,-5],[0,21,-11],[0,14,-14]],[1.0,2.6,3.2,2.6,.6],7,r,flat=1.5)]);P.append(b.at(pl,'head',0,0,.2));P+=[hold(b,sword(31,2.5)),onarm(b,shield_heater(r,GO,ST,9,23))];return finish(b,P),b
# 1 Маг
def h1():
    b=Body();p,pd,l=mat('#7a35d0',0,.8),mat('#4a1c8c',0,.85),mat('#b98cff',0,.7);P=base(b)+[b.eyes(),b.brows('#d8d2e6'),beard(b,mat('#e8e4f0',0,.85),13),top(b,p),armw(b,'larm',p,5.4,3.6,9.5,0,flare=0),armw(b,'larm',GO,5.7,5.5,1.4,0),robe(b,p,trim=GO),panel(b,7,[45,40,35,30,25,19,13,7,3],pd,1.7),belt(b,GO,30.5,2.6,1.5,mat('#c9a8ff',0,.2,.8)),b.fist('L',SK),b.fist('R',SK),boots(b,pd,pd,9)]
    P.append(b.rig(lathe([(12.4,-3.6),(11.6,-1),(8.2,2.2),(6.2,3.6)],18,pd,(1,0),fold=lambda r,y,a:(r,y-abs(math.sin(a))*1.4)).sc(1,1,.8).mv(0,46.6,-.3),'chest'))
    P.append(cloth_hat(b,[(8.6,-.8),(16.6,-1.4),(17.2,-.4),(9.8,1.4),(9.0,5),(6.2,13),(3.4,21),(1.2,27),(0,28)],p,GO,3.0,.035,-.08,10.8));P.append(b.at(join([ext([(math.sin(a)*(2.4 if i%2==0 else 1),math.cos(a)*(2.4 if i%2==0 else 1)) for i,a in enumerate(np.linspace(0,2*math.pi,11)[:-1])],.8,GO)]).mv(0,18.4,8.4).rx(-.12),'head'))
    P.append(hold(b,staff(join([claws(GO,1.1),crystal('#d9c2ff',1.05,1)]),66,WO)));return finish(b,P),b
# 2 Лучник
def quiver():return join([lathe([(2.6,-8),(3.0,8),(3.4,8.6)],9,LE,(1,1))]+[join([tube([[0,0,0],[0,6,0]],.35,4,WO),ext([(-1.3,0),(1.3,0),(1.3,3),(0,4.2),(-1.3,3)],.3,c)]).mv(x,8,z) for x,z,c in((-1,.8,WHT),(1,-.6,mat('#d23c2c',0,.8)),(0,1.4,WHT),(1.2,1,WHT))])
def bow(L=27,m=WO,r=1.0):# плечи лука вдоль Z, стрела летит в −Y
    pts=[[0,(1-(t*t))*-5.4+2.0+(abs(t)**6)*-2.2,t*L] for t in np.linspace(-1,1,15)];return join([tube(pts,[r*(1.25-.75*abs(t)) for t in np.linspace(-1,1,15)],6,m),tube([[0,-3.4,-3],[0,-3.4,3]],r*1.45,7,LED),tube([[0,2.0-2.0,-L],[0,5.0,0],[0,0,L]],.18,3,WHT)]+[sph(1.1,6,GO,4).mv(0,-.1,s*L) for s in(-1,1)]).mv(0,3.4,0)
def h2():
    b=Body();g,gd=mat('#2c9a50',0,.85),mat('#1b6236',0,.88);P=base(b)+[b.eyes(iris='#2a5a34'),b.brows('#8a5a2a'),hair(b,mat('#c0813c',0,.8),1.7,54,3.6),top(b,mat('#d8c9a4',0,.9)),b.shell(['chest','spine','hips'],g,1.2,420,lambda v:(v[:,1]<47)&(v[:,1]>24)&(np.abs(v[:,0])<11)),robe(b,g,29,14,12.4,gd,24,0,22),pants(b,mat('#5a4630',0,.9)),boots(b,LE,LED,13),belt(b),armw(b,'larm',LE,3.5,3.9,7,1.2),b.fist('L',LE),b.fist('R',SK),hood(b,g,gd,9,.92,1.0),cape(b,gd,15,24,47,14,g)]
    z=surfz(b,np.array([0.]),np.array([40.]))[0];P.append(b.rig(tube([[-8,47,3],[-3,41,z+1.8],[4,34,z+2],[9.5,29,3]],1.0,5,LED,flat=2.2),'chest'));P.append(b.rig(quiver().rz(-.45).rx(-.12).mv(-4.5,43,-11.4),'chest'));P.append(hold(b,bow(),'L'));return finish(b,P),b
# 3 Кастелян
def h3():
    b=Body(wt='maxweight',belly=2.2);o,cr,rd=mat('#d08a34',0,.85),mat('#eadcb6',0,.9),mat('#9a2a22',0,.85);P=base(b)+[b.eyes(),b.brows('#4a2a16'),beard(b,mat('#5a3420',0,.85),6,.95),top(b,o),robe(b,o,29,9,14.4,rd,28,0,24),panel(b,lambda y:10.5,[44,40,36,32,27,22,17,12],cr,2.0),pants(b,mat('#5a3a26',0,.9)),boots(b,LED,LE),belt(b,LE,28.8,3.4,2.4),armw(b,'larm',ST,3.7,4.3,8,1,flare=.3),b.fist('L',LE),b.fist('R',LE),pauld(b,ST,GO,5.8,1)]
    z=surfz(b,np.array([0.]),np.array([37.5]))[0];e=mat('#a02a20',0,.8);P.append(b.rig(join([cbox(6,4,1,.2,e)]+[cbox(1.5,1.8,1,.1,e).mv(x,2.8,0) for x in(-2.2,0,2.2)]+[cbox(1.6,2,1.4,.2,cr).mv(0,-1,0)]).mv(0,37.5,z+2.7),'chest'))
    P+=[hood(b,rd,rd,2,1.02,.98)];P.append(b.at(tube([[0,20,-3],[-3,23,-7],[-8,20,-10],[-11,11,-9],[-11,3,-7]],[5,4.4,3.4,2.4,1.2],8,rd),'head',0,0,0));P.append(b.rig(join([tube([[math.cos(a)*2.4,math.sin(a)*2.4,0] for a in np.linspace(0,2*math.pi,11)],.45,5,GO,(0,0))]+[join([tube([[0,0,0],[0,-6,0]],.5,5,GO),cbox(2,1.4,.8,.1,GO).mv(1,-5.4,0)]).rz(a).mv(0,-2.2,0) for a in(-.3,.1,.5)]).mv(9,25,8.5),'hips'))
    mc=join([tube([[0,0,-7],[0,0,22]],1.1,7,WO),lathe([(1.6,0),(1.6,4)],8,GO).rx(math.pi/2).mv(0,0,18),sph(5.0,12,IRN,8).mv(0,0,26)]+[lathe([(1.3,0),(0,3.8)],5,ST,(1,0)).rx(a).ry(c).mv(0,0,0).mv(*(np.array([math.sin(a)*math.sin(c),math.cos(a),math.sin(a)*math.cos(c)])*4.5+[0,0,26])) for a,c in((0,0),(math.pi,0),(1.57,0),(1.57,1.05),(1.57,2.1),(1.57,3.14),(1.57,4.19),(1.57,5.24),(.8,.5),(.8,2.6),(.8,4.7),(2.35,1.5),(2.35,3.6),(2.35,5.7))]);P.append(hold(b,mc));return finish(b,P),b
# 4 Изобретатель
def gear_(r,m,n=8,t=2):return join([lathe([(r*.8,-t/2),(r*.8,t/2)],14,m),lathe([(r*.32,-t*.7),(r*.32,t*.7)],8,LED)]+[cbox(r*.32,t*.9,r*.5,.2,m).mv(0,0,r*.92).ry(a) for a in np.linspace(0,2*math.pi,n+1)[:-1]])
def xbow(m=WO,s=1.):# ствол вдоль −Y
    return join([cbox(2.6*s,22*s,3.2*s,.6,m).mv(0,-5*s,0),tube([[-11*s,-9*s,0],[-6*s,-13.4*s,0],[0,-14.6*s,0],[6*s,-13.4*s,0],[11*s,-9*s,0]],[.6*s,1.2*s,1.4*s,1.2*s,.6*s],6,IRN),tube([[-11*s,-9*s,0],[0,-4*s,1.4*s],[11*s,-9*s,0]],.2,3,WHT),tube([[0,-3*s,1.9*s],[0,-20*s,1.9*s]],.4,4,WO),lathe([(1*s,0),(0,3.2*s)],5,ST,(1,0)).rx(math.pi).mv(0,-19.6*s,1.9*s),cbox(1.6*s,3*s,5*s,.4,LED).mv(0,2*s,-3*s)])
def h4():
    b=Body(age='old');bl_,br,cu=mat('#6f92b4',0,.85),mat('#7a5030',0,.8),mat('#c98a3c',.8,.35);P=base(b)+[b.eyes(),b.brows('#efeae0',1.2),beard(b,WHT,14,1.1),hair(b,WHT,1.0,53,1.0),top(b,bl_),robe(b,bl_,29,12,12.6,mat('#4a6684',0,.85),24,0,22),panel(b,lambda y:13 if y>28 else 14,[42,38,34,30,25,20,15,13],br,1.6),pants(b,mat('#4a4038',0,.9)),boots(b,LED,cu),belt(b,LED,29.5,3,2.6,cu),armw(b,'larm',br,3.8,4.6,8,.8),b.fist('L',br),b.fist('R',br)]
    nb=mat('#35508c',0,.85);P.append(b.at(join([lathe([(9.2,-1),(10.0,.6),(12.4,2.6),(12.0,5),(8.4,7.4),(3,8.6),(0,8.7)],18,nb,(1,0),fold=lambda r,y,a:(r*(1+.05*math.cos(a*5)),y)),lathe([(9.6,-1.4),(9.9,.4)],18,GO,(0,0)),feather(WHT,17).rz(-.35).mv(8.6,4,-1)]).rz(.10),'head',0,13.6,-.6))
    e=b.eyec()[1];P.append(b.rig(join([lathe([(3.0,0),(3.3,1.8),(2.4,2.2)],12,cu,(1,0)).rx(math.pi/2),lathe([(2.3,1.6),(0,1.9)],12,mat('#9fe6ff',0,.1,.7),(0,0)).rx(math.pi/2)]).mv(e[0],e[1],e[2]+1.0),'head'));P.append(b.rig(join([gear_(6,cu),gear_(4,STD_).mv(5.4,.6,5.2),cbox(12,3,15,1,LE).mv(0,-2.6,0),lathe([(1.5,0),(1.7,9),(1.2,10)],8,cu).rx(-math.pi/2).mv(-5,-3,-6)]).rx(-math.pi/2).mv(0,40,-9.4),'chest'));P.append(hold(b,xbow(WO,1.05),'R',-2.4,1));return finish(b,P),b
# 5 Друид
def leafp(L,w,m):return ext([(0,0),(w*.7,L*.25),(w,L*.5),(w*.55,L*.8),(0,L),(-w*.55,L*.8),(-w,L*.5),(-w*.7,L*.25)],.6,m,.1)
def h5():
    seed(5);b=Body();g,gd,gl=mat('#5f9a34',0,.85),mat('#3d6a22',0,.88),mat('#8cc64a',0,.8);br=mat('#6e4526',0,.85);P=base(b)+[b.eyes(iris='#3a6a1a'),b.brows('#4a3218',1.1),beard(b,mat('#7a5630',0,.9),9),top(b,mat('#7a6238',0,.9)),b.shell(['chest','spine','hips'],g,1.2,420,lambda v:(v[:,1]<47)&(v[:,1]>24)&(np.abs(v[:,0])<11)),robe(b,g,29,8,13.6,gd,28,0,24),pants(b,mat('#5a4630',0,.9)),boots(b,br,g,12),belt(b,br,29.5,3,2.0,gl),armw(b,'larm',br,3.6,4.2,8,1),b.fist('L',SK),b.fist('R',SK),hood(b,gd,gd,4,.98,1.0,0)]
    for sg in(1,-1):
        for i in range(5):P.append(b.rig(leafp(rnd(9,12),3.6,[g,gl,gd][i%3]).rx(math.pi*.5+.75).ry(sg*(.5+i*.42)).mv(sg*(3.5+i*1.5),48.6-i*.7,1.5-i*1.6),'chest','uarm'+('L' if sg>0 else 'R'),lambda v:np.clip((np.abs(v[:,0])-9)/8,0,.7)))
        a=[[sg*4,16,-1],[sg*7,22,-3],[sg*10,28,-4],[sg*10.5,35,-2]];P.append(b.at(join([tube(a,[1.7,1.5,1.2,.4],6,br),tube([[sg*7,22,-3],[sg*12,25,0],[sg*15,29,1]],[1.2,.9,.3],5,br),tube([[sg*10,28,-4],[sg*14.5,32,-5],[sg*16,36,-4]],[1.0,.8,.3],5,br),tube([[sg*5.5,19,-2],[sg*4,24,2],[sg*3.6,27,3]],[1.1,.7,.3],5,br)]),'head'))
    st=join([tube([[0,0,-4],[3,1,1],[3.6,1,6],[0,0,9]],[1.2,1.3,1,.4],6,br),tube([[0,0,-4],[-3,-1,1],[-3.4,-1,5]],[1.2,1.2,.4],6,br),crystal('#8dff6a',1.0,1).mv(0,0,2.6),leafp(7,2.2,gl).rx(math.pi/2).ry(.7).mv(3,1,3),leafp(6,2,g).rx(math.pi/2).ry(-.8).mv(-3,-1,2)]);P.append(hold(b,staff(st,64,br,1.3,3)));return finish(b,P),b
# 6 Плут
def dagger(L=13):return join([ext([(-1.2,0),(1.2,0),(0.9,L*.7),(0,L),(-.9,L*.7)],.8,ST,.25).rx(math.pi/2).mv(0,0,2),cbox(5,1.3,1.3,.3,IRN).mv(0,0,1.6),tube([[0,0,-3.6],[0,0,1.4]],.75,6,LED)])
def h6():
    b=Body(torso=(1.26,1.34));k,kd,rd=mat('#3d3450',0,.85),mat('#231d30',0,.9),mat('#b0242c',0,.8);P=base(b)+[b.eyes(iris='#c03030'),b.brows('#1a1218',1.1,.3),hair(b,BLK,1.0,53,2.4),top(b,k),b.shell(['chest','spine'],LED,1.2,360,lambda v:(v[:,1]<46.5)&(np.abs(v[:,0])<10)),robe(b,kd,29,12,12.6,None,24,.5,22),pants(b,kd),boots(b,BLK,LED,13),belt(b,LE,29.5,3,2.0,ST),armw(b,'larm',LED,3.5,4.0,8,1),b.fist('L',LED),b.fist('R',LED),hood(b,kd,BLK,7,.88,1.03),cape(b,kd,17,28,47.5,6,mat('#4a2440',0,.9))]
    H=b.J['head'];P.append(b.rig(b.shell(['head','neck'],rd,1.0,200,lambda v:(v[:,1]<H[1]+4.6)&(v[:,1]>48.5)&(v[:,2]>-1),2),'head'));P.append(b.at(tube([[7,3,-3],[12,1,-6],[17,2,-8],[21,-2,-9]],[1.5,2.4,2.2,.8],6,rd,flat=.4),'head'));z=surfz(b,np.array([0.]),np.array([40.]))[0];P.append(b.rig(tube([[8,47,3],[3,41,z+2.6],[-4,34,z+2.6],[-9.5,29,3]],1.0,5,LE,flat=2.2),'chest'));P+=[b.rig(dagger(10).rx(1.35).mv(x,30,6.5),'hips') for x in(-8.5,8.5)];P+=[hold(b,xbow(LED,.9),'R',-2.4,1),hold(b,dagger(15),'L')];return finish(b,P),b
# 7 Ведьма
def h7():
    b=Body(sex='female');g,gd,hr=mat('#2f5a44',0,.85),mat('#1a3428',0,.88),mat('#e8622a',0,.75);bk=mat('#211a2a',0,.85);lm=mat('#7de04a',0,.4,.35);P=base(b)+[b.eyes(iris='#2f8a3a',k=1.5),b.brows('#a8401a',.9,-.05),hair(b,hr,1.5,50.5,1.6,360),top(b,g,ms=gd),robe(b,g,30,2,15,gd,34),panel(b,6.5,[44,40,36,31,26,20,14,8],bk,1.6),belt(b,LE,30,3,1.6,lm),b.fist('L',SK,2.2),b.fist('R',SK,2.2),boots(b,bk,bk,9),armw(b,'larm',gd,5.2,3.4,8.6,.2)]
    for sg in(1,-1):P.append(b.rig(tube([[sg*7,60,2],[sg*9.6,54,3.4],[sg*10,47,5],[sg*8.4,40,6.2],[sg*7.6,35,7]],[2.6,3.4,3.2,2.4,.7],8,hr),'head','chest',lambda v:np.clip((54-v[:,1])/10,0,.9)))
    P.append(b.rig(tube([[0,62,-7],[0,54,-10.4],[0,45,-11],[0,38,-10]],[6,7,5.4,1.4],9,hr),'head','chest',lambda v:np.clip((54-v[:,1])/10,0,.9)));P.append(cloth_hat(b,[(9,-.6),(19,-2.0),(20,-1),(10,1.6),(9.0,6),(6.2,14),(3.6,21),(1.4,27),(0,28)],bk,lm,3.4,.05,-.08,10.4))
    for i,c in enumerate(('#5fd06a','#5a9cff','#ff6a5a','#ffd24a')):P.append(b.rig(join([sph(1.9,8,mat(c,0,.15,.4),5),cyl(.7,.7,1.6,6,WHT).mv(0,1.6,0)]).mv(-6+i*3.6,27.4,9.6-abs(i-1.5)*.9),'hips'))
    fl=join([sph(4.6,12,mat('#9cff5a',0,.1,.85),8),cyl(1.5,1.3,4,8,mat('#d8f0e0',0,.15)).mv(0,3.8,0),cyl(1.7,1.7,1.6,8,LE).mv(0,7.6,0)]).rx(math.pi/2).mv(0,0,5);P.append(hold(b,fl));return finish(b,P),b
# 8 Некромант
def scythe(em='#7dffb0'):
    bl_=ext([(0,0),(4,3.4),(11,5.4),(19,4.4),(26,-1.4),(18,1.0),(10,1.2),(3,-1.6)],1.1,ST,.35);ed=tube([[1.5,-.2,0],[10,2.4,0],[18,2.3,0],[25,-1.2,0]],.5,4,mat(em,0,.2,1));return join([tube([[0,0,-30],[.6,.5,-10],[0,-.4,12],[0,0,38]],[1.1,1.1,1.1,1.2],7,WOD),join([bl_,ed]).ry(math.pi/2).rx(0).mv(0,0,0).ry(math.pi/2*0).mv(0,0,38),join([sph(3.0,9,BONE,6).sc(1,1,1.1)]+[sph(.8,5,mat(em,0,.2,1),4).mv(x*1.2,.4,2.8) for x in(-1,1)]).mv(0,0,37)])
def h8():
    b=Body(torso=(1.22,1.3));p,pd,gr=mat('#46335e',0,.85),mat('#261a38',0,.9),mat('#7dffb0',0,.3,1);pal=mat('#c9d4c4',0,.7);P=base(b,pal)+[b.eyes(iris='#7dffa8',glow=1,k=1.25),b.brows('#8a9a8a',1,.35),top(b,p),robe(b,p,30,1.2,15.4,pd,34),panel(b,7,[45,40,35,30,24,18,12,6],pd,1.7),belt(b,LED,30,2.8,1.6,BONE),armw(b,'larm',p,5.6,3.6,9.4,0),b.fist('L',pal),b.fist('R',pal),boots(b,BLK,BLK,9),hood(b,pd,BLK,8,.90,1.04),cape(b,pd,17,29,47,3,mat('#3a5a48',0,.9))]
    z=surfz(b,np.array([0.]),np.array([40.]))[0];P.append(b.rig(join([sph(3.4,10,BONE,7).sc(1,1,.85),cbox(3.4,2.2,2.4,.5,BONE).mv(0,-3,.6)]+[sph(1.0,6,gr,4).mv(x*1.4,0,2.5) for x in(-1,1)]).mv(0,40,z+3),'chest'));P.append(pauld(b,BONE,None,5.4,1,2));P.append(hold(b,scythe()));return finish(b,P),b
# 9 Веспер — призрак
def h9():
    b=Body(torso=(1.2,1.25));i,il,w=mat('#8fd2ee',0,.45,.30),mat('#c8f2ff',0,.35,.45),mat('#eafcff',0,.25,.9);dk=mat('#0b1a2a',0,.6);seed(9);n=26;V=[]
    pr=[(9,64),(10.5,58),(10,51),(12.5,45),(11.5,37),(12,29),(13,21),(13.4,13)]
    q=lathe(pr[::-1],n,i,(0,0),fold=lambda r,y,a:(r*(1+.07*math.cos(a*6)*(y<44)),y+(6*math.cos(a*4.5+.6) if y<14 else 0)));q.v[:,2]*=.86;q=bl(weld(q),[('SOLIDIFY',dict(thickness=.7,offset=0))]);q.sm=80;P=[b.skirtw(q.cp(),30,10,.35)];up=q.v[:,1]>30;w0=b.wof(q.v,['chest','spine','hips','head','neck']);P[0].w[up]=w0[up]
    P.append(b.rig(sph(9,16,i,9).mv(0,64,0).sc(1,1,.86),'head'));P.append(b.rig(sph(6.4,14,dk,9).sc(.92,1.22,.6).mv(0,58.5,6.6),'head'));P+=[b.rig(sph(1.7,8,w,5).sc(1,1.25,.6).mv(s*2.7,59.6,10.2),'head') for s in(-1,1)]
    for s,sg in(('L',1),('R',-1)):
        P.append(b.rig(tube([b.J['uarm'+s]+[-sg*2,0,0],b.J['larm'+s],b.J['hand'+s]+[0,-1,0]],[3.8,3.0,3.8],9,i),'larm'+s,'uarm'+s,lambda v,p=b.J['larm'+s][1]:np.clip((v[:,1]-p+2)/4,0,1)));P.append(b.at(join([sph(2.4,8,il,5)]+[tube([[x*1.5,-1,1],[x*2.1,-3.5,4],[x*1.6,-3.6,9]],[.9,.8,.15],5,w) for x in(-1.2,-.3,.5,1.3)]),'hand'+s,0,-2,0))
    P.append(b.rig(join([lathe([(12.8,-4.4),(11.6,-1),(7.4,3)],20,il,(0,0),fold=lambda r,y,a:(r*(1+.07*math.cos(a*8)),y-(1.6*abs(math.cos(a*4)) if y<-3 else 0))).sc(1,1,.82)]).mv(0,47,0),'chest'));P+=[b.rig(tube([[x,16,z],[x*1.2,8,z*1.3-2],[x*.9,2,z-6]],[3.0,1.9,.2],6,i),'hips','llegL' if x>0 else 'llegR',lambda v:np.clip((16-v[:,1])/14,0,1)) for x,z in((6,2),(-6,2),(0,-5),(3,5),(-4,-3))];return finish(b,P),b
# 10 Паладин
def sun_(r,m=GO,n=8):return join([lathe([(r*.52,-.5),(r*.52,.5),(0,.9)],14,m)]+[ext([(-r*.13,r*.58),(r*.13,r*.58),(0,r)],.8,m).rz(a) .rx(-math.pi/2) for a in np.linspace(0,2*math.pi,n+1)[:-1]]).rx(math.pi/2)
def hammer():return join([tube([[0,0,-9],[0,0,26]],1.15,7,LE),sph(1.8,7,GO,4).mv(0,0,-9.6),cbox(7.4,17,8.4,1.5,ST).mv(0,0,28),cbox(8.2,3,9.2,.8,GO).mv(0,6.4,28),cbox(8.2,3,9.2,.8,GO).mv(0,-6.4,28),lathe([(2,0),(0,5)],6,GO,(1,0)).rx(math.pi/2).mv(0,0,32.4),sun_(3.2).ry(math.pi/2).mv(3.9,0,28),sun_(3.2).ry(-math.pi/2).mv(-3.9,0,28)])
def h10():
    b=Body(mus='maxmuscle');w,bl_,bd=mat('#f6f1e2',0,.8),mat('#2f62c4',0,.8),mat('#1c3f8c',0,.85);P=base(b)+[b.eyes(),b.brows('#d8a850'),hair(b,mat('#f0cf70',0,.7),1.3,52,2.0,340),top(b,STD_),pants(b,STD_),boots(b,ST,GO,13,1.06),band(b,32,47.5,ST,1.6,('chest','spine'),420),panel(b,lambda y:12,[43.5,40,36,31,26,21,16,10],w,2.8,cut=lambda u:-3*(1-np.abs(u))),belt(b,GO,29,2.8,2.4,bl_),pauld(b,ST,GO,7.4,2),armw(b,'larm',ST,3.8,4.6,8.4,.8,flare=.4),armw(b,'lleg',ST,3.6,4.8,8,1.5,flare=.2),b.fist('L',STD_),b.fist('R',STD_),cape(b,bl_,18,30,48,5,bd,trim=GO)]
    z=surfz(b,np.array([0.]),np.array([38.]))[0];P.append(b.rig(sun_(5.4).mv(0,38,z+3.4),'chest'));P.append(b.at(join([lathe([(9.6,-1),(10,0),(9.8,1.6)],20,GO,(0,0)),ext([(-2,0),(2,0),(1.4,5),(0,7.6),(-1.4,5)],1,GO,.2).mv(0,0,9.8)]+[ext([(-.9,0),(.9,0),(0,3.6)],.8,GO).mv(0,.8,9.6).ry(a) for a in(.6,-.6,1.2,-1.2)]).sc(1,1,1.06),'head',0,12.4,-.2))
    P+=[hold(b,hammer()),onarm(b,join([shield_heater(bl_,None,GO,9.2,23),sun_(6).mv(0,1,1.4)]))];return finish(b,P),b
# 11 Волшебник теней
def h11():
    b=Body(torso=(1.24,1.3));k,kd,v=mat('#2c2046',0,.85),mat('#171026',0,.9),mat('#9a6aff',0,.35,.8);w=mat('#efe4ff',0,.2,1);P=[b.rig(sph(7.6,14,mat('#08050f',0,.9),9).mv(0,59.4,.6),'head'),top(b,k),robe(b,k,30,1.2,15.6,v,34),panel(b,3.4,[45,40,35,30,24,18,12,6],v,1.7),belt(b,kd,30,2.6,1.6,v),armw(b,'larm',k,6.0,3.6,9.6,0),armw(b,'larm',v,6.2,6.0,1.2,0),b.fist('L',kd),b.fist('R',kd),boots(b,BLK,BLK,9),hood(b,k,BLK,11,.92,1.08,1,0),cape(b,kd,18,32,47.5,2,mat('#4a2a8c',0,.8),trim=v),pauld(b,kd,v,6,1)]
    P+=[b.rig(sph(1.5,8,w,5).sc(1.25,.85,.6).mv(s*2.9,60,7.6),'head') for s in(-1,1)];mo=[(math.cos(a)*9,math.sin(a)*9) for a in np.linspace(.6,2*math.pi-.6,16)]+[(math.cos(a)*7.4+2.6,math.sin(a)*7.4) for a in np.linspace(2*math.pi-.62,.62,14)];P.append(b.rig(ext(mo,1.2,mat('#d8c8ff',0,.25,.9),.2).rz(math.pi/2+.35).mv(0,75,-6),'head'))
    orb=join([sph(3.2,12,mat('#b48cff',0,.15,1),8)]+[tube([[math.cos(a+t*2)*4.6,math.sin(a+t*2)*4.6,(t-.5)*6] for t in np.linspace(0,1,6)],[.2,.5,.6,.5,.4,.1],5,v) for a in(0,2.1,4.2)]).mv(0,0,5);P+=[hold(b,orb),hold(b,orb.cp().sc(.8),'L')];return finish(b,P),b
# 12 Фокусник
def h12():
    b=Body();r,y,w=mat('#c2283a',0,.75),mat('#f0b52e',0,.75),WHT;seed(12);P=base(b)+[b.eyes(),b.brows('#2a1a12',1,.3),hair(b,mat('#2a1a14',0,.6),.9,53,1.0)];t=top(b,r);c=t.v[t.f].mean(1);dm=((np.floor((c[:,0]+c[:,1]*.72+100)/5.2)+np.floor((c[:,0]-c[:,1]*.72+100)/5.2)).astype(int)%2==0);t.m=np.where(dm,y,t.m);P.append(t);pt=pants(b,r);c=pt.v[pt.f].mean(1);pt.m=np.where(c[:,0]>0,y,r);P+=[pt,boots(b,LED,GO,9),belt(b,LED,29.5,2.8,1.4),b.fist('L',w),b.fist('R',w),cape(b,mat('#7a1422',0,.85),15,24,47,16,y),robe(b,r,29.5,20,12,y,20,0,22)]
    P.append(b.rig(lathe([(6,-1.6),(9.6,-.6),(10,.6),(6,1.6)],24,w,(0,0),fold=lambda q,yy,a:(q,yy+(1.1*math.cos(a*12) if q>8 else 0))).mv(0,48.6,0),'chest'));H=b.eyec()[0];P.append(b.rig(join([tube([[sg*.4,0,0],[sg*2.6,-.5,-.2],[sg*4.6,.8,-1],[sg*5,2.2,-1.4]],[.7,.7,.45,.15],5,mat('#2a1a14',0,.6)) for sg in(1,-1)]).mv(0,H[1]-5.0,H[2]+4.4),'head'))
    P.append(b.at(join([lathe([(9.0,-1),(9.8,.4),(12.6,2.4),(11.6,5),(7,7.4),(0,8.2)],18,r,(1,0)),lathe([(9.4,-1.4),(9.7,.4)],18,y,(0,0)),feather(WHT,18).rz(-.4).mv(8.4,4,-2)]).rz(.14),'head',0,13.4,-.6))
    card=lambda c:join([cbox(5,7,.5,.2,w),ext([(0,-1.8),(1.6,0),(0,1.8),(-1.6,0)],.8,mat(c,0,.6))]);P.append(hold(b,join([tube([[0,0,-26],[0,0,16]],.95,7,LED),sph(2.2,8,GO,5).mv(0,0,17),cyl(1.1,1.1,2,7,GO).rx(math.pi/2).mv(0,0,-27)])));P.append(hold(b,join([card(c).mv(0,4,0).rz(a).mv(0,0,i*.5) for i,(a,c) in enumerate(((.5,'#c2283a'),(0,'#1a1620'),(-.5,'#c2283a')))]).rx(math.pi/2).ry(.3).mv(0,-1,3),'L'));return finish(b,P),b
# 13 Рыцарь
def h13():
    b=Body(mus='maxmuscle');r,rd=mat('#c42a26',0,.78),mat('#7a1416',0,.85);P=[top(b,STD_),pants(b,STD_),boots(b,ST,STD_,13,1.08),band(b,31,48,ST,1.7,('chest','spine'),420),panel(b,lambda y:12.5,[44,40,36,31,26,21,16,10],r,2.9,cut=lambda u:-3.4*(1-np.abs(u))),panel(b,11,[30,25,20,15,10],r,2.2,-1),belt(b,LE,29,3.2,2.5),pauld(b,ST,GO,7.4,3),armw(b,'larm',ST,3.9,4.7,8.4,.8,flare=.4),armw(b,'lleg',ST,3.7,4.9,8,1.5,flare=.2),b.fist('L',STD_,2.7),b.fist('R',STD_,2.7),cape(b,r,18,31,48,4,rd,trim=GO)]
    z=surfz(b,np.array([0.]),np.array([37.5]))[0];P.append(b.rig(join([cbox(2.2,10.5,1,.2,GO),cbox(7.4,2.2,1,.2,GO).mv(0,2,0)]).mv(0,37,z+3.5),'chest'))
    he=join([lathe([(7.4,-11),(9.2,-9),(9.7,-2),(9.6,4),(8.9,8),(7.2,9.4),(0,10.2)],20,ST,(1,0)).sc(1,1,1.08),cbox(15.4,1.7,2.2,.3,BLK).mv(0,.8,9.6),cbox(2.2,19,1.6,.4,GO).mv(0,-1.4,10.4),cbox(17,2.0,1.6,.4,GO).mv(0,3.4,9.2)]+[sph(.7,5,BLK,3).mv(sg*(2.8+1.9*i),-3.4-1.9*j,9.9-i*.5) for sg in(1,-1) for i in(0,1) for j in(0,1,2)]);he.sm=50;P.append(b.at(he,'head',0,10.4,0));P.append(b.at(tube([[0,20,4],[0,26,0],[0,27,-6],[0,22,-13],[0,14,-16]],[1.2,3.0,3.6,3,.6],8,r,flat=1.5),'head'))
    P+=[hold(b,sword(34,2.8,6)),onarm(b,shield_heater(r,GO,GO,9.8,25))];return finish(b,P),b
# 14 Стрелок
def rifle():return join([cbox(2.6,14,3.4,.7,WO).mv(0,5,-.6),cbox(2.2,18,2.6,.5,WO).mv(0,-10,-.4),tube([[0,-2,1],[0,-32,1]],1.0,8,STD_),lathe([(1.5,0),(1.6,3)],8,GO,(1,1)).mv(0,-34,1),cbox(3.0,3,4.2,.5,GO).mv(0,-2,0),tube([[0,1,-2],[0,-1,-4],[0,-3.4,-2]],.4,4,GO),cbox(1,2.6,2,.2,IRN).mv(1.4,0,2)])
def h14():
    b=Body(torso=(1.28,1.34));br,bd,rd=mat('#7a4e2c',0,.82),mat('#4c2e1a',0,.88),mat('#b03028',0,.8);P=base(b,mat('#cf8d62',0,.7))+[b.eyes(),b.brows('#2a1a10',1.1,.2),beard(b,mat('#5a3a22',0,.9),3.4,.98),hair(b,mat('#3a2416',0,.8),1.0,51,1.0),top(b,mat('#d9c8a4',0,.9)),b.shell(['chest','spine','hips'],bd,1.2,420,lambda v:(v[:,1]<47)&(v[:,1]>25)&(np.abs(v[:,0])<11)&~((np.abs(v[:,0])<2.4)&(v[:,2]>0))),robe(b,br,30,4,15,bd,30,.62,26),b.shell(['uarmL','uarmR','larmL','larmR','chest'],br,1.4,420,lambda v:(np.abs(v[:,0])>7.5)&(v[:,1]>29)),pants(b,mat('#3c3430',0,.9)),boots(b,LED,LE,13),belt(b,LE,29.5,3,1.9),b.fist('L',LE),b.fist('R',LE)]
    P.append(b.rig(lathe([(6,-2.4),(8.8,-1),(8.6,1.6),(6,3)],16,rd,(0,0)).mv(0,48.8,.4),'chest'));P.append(b.rig(tube([[-6,48,-4],[-10,45,-8],[-13,41,-10],[-17,40,-11]],[1.6,2.4,2.2,.5],6,rd,flat=.4),'chest','cape1',lambda v:np.clip((48-v[:,1])/8,0,1)));P.append(cloth_hat(b,[(8.8,-.4),(15,-.9),(18.4,.8),(18.2,1.6),(14.4,.4),(9.4,1.0),(8.8,5),(8.2,9),(6.0,11),(3,9.8),(0,9.4)],br,rd,3.0,0,-.06,10.8,n=20))
    z=surfz(b,np.array([0.]),np.array([40.]))[0];P.append(b.rig(join([tube([[-8,47,3],[-3,41,z+2.4],[4,34,z+2.4],[9.5,29,3]],1.0,5,LED,flat=2.4)]+[cyl(.7,.7,2.6,6,GO).mv(-6+i*2.4,44.6-i*2.6,z+3.0-abs(i-2.4)*.5) for i in range(6)]),'chest'));P.append(hold(b,rifle(),'R',-2.4,1));return finish(b,P),b
# 15 Колдун
def h15():
    b=Body(torso=(1.2,1.28));p,pd,pk=mat('#5a2a9c',0,.82),mat('#2c1450',0,.88),mat('#ff6ad0',0,.3,.9);P=[b.rig(sph(7.4,14,mat('#0c0414',0,.9),9).mv(0,59.4,.4),'head'),top(b,p),robe(b,p,30.5,.8,16,GO,34,0,28),panel(b,7,[45,40,35,30,24,18,12,5],pd,1.7),panel(b,1.3,[45,40,35,30,24,18,12,6],mat('#e4b8ff',0,.4,.5),2.5),belt(b,GO,30,2.6,1.8,pk),armw(b,'larm',p,6.2,3.6,9.8,0),armw(b,'larm',GO,6.4,6.2,1.2,0),b.fist('L',pd),b.fist('R',pd),boots(b,BLK,BLK,9),hood(b,pd,BLK,13,.86,1.08,1,0),cape(b,pd,18,31,47.5,2,mat('#8a3ac0',0,.8)),pauld(b,GO,None,5.6,1)]
    P+=[b.rig(sph(1.4,8,pk,5).sc(1.3,.75,.6).rz(-s*.3).mv(s*2.9,60,7.4),'head') for s in(-1,1)];P.append(hold(b,staff(join([claws(GO,1.15,3),sph(3.1,12,mat('#ff8ae0',0,.12,1),8)]),68,WOD)));return finish(b,P),b
def soldier(kind):
    b=Body()
    if kind=='w':
        P=base(b,hn=420)+[b.eyes(),b.brows('#4a2a16'),top(b,STD_,n=360),pants(b,mat('#4d3a2c',0,.9),220),boots(b,LED,LE),b.shell(['chest','spine','hips'],TEAM,1.2,260,lambda v:(v[:,1]<46.5)&(v[:,1]>24)&(np.abs(v[:,0])<10.5)),robe(b,TEAM,28.5,15,12.4,TEAMD,20,0,18),belt(b),armw(b,'larm',LE,3.5,4.0,7,1,8),b.fist('L',LE),b.fist('R',LE),pauld(b,ST,None,5.4,1)]
        he=join([lathe([(9.0,-3.4),(9.3,-1),(9.0,4),(6.6,8),(0,10)],14,ST,(0,0)),lathe([(9.3,-1.4),(11.6,-2.6),(11.4,-1.8),(9.3,0)],16,STD_,(0,0)),cbox(1.6,5,1.2,.3,STD_).mv(0,-3.4,9.4),lathe([(1.2,9.6),(1.5,11),(0,12.5)],7,GO,(0,0))]);he.sm=55;P.append(b.at(he,'head',0,11.6,.2));P.append(b.at(tube([[0,23,0],[0,26,-3],[0,24,-9],[0,18,-12]],[.8,2.2,2.2,.4],6,TEAM,flat=1.4),'head'));P+=[hold(b,sword(25,2.2,4.4)),onarm(b,shield_round(9.4,TEAM))]
    else:
        P=base(b,hn=420)+[b.eyes(),b.brows('#e0dcd0'),top(b,TEAM,n=320),robe(b,TEAM,30,1.4,14.6,GO,30,0,20),panel(b,6.5,[44,38,32,25,17,9],TEAMD,1.6,nx=4),belt(b,GO,30.4,2.4,1.5,mat('#7ff0d8',0,.2,.8)),armw(b,'larm',TEAM,5.4,3.6,9,0,9),b.fist('L',SK),b.fist('R',SK),boots(b,LED,LED,9)]
        P.append(cloth_hat(b,[(8.6,-.6),(14.6,-1.2),(15,-.4),(9.6,1.2),(8.6,5),(5.6,12),(2.8,19),(0,24)],TEAM,GO,2.8,.03,-.08,10.8,n=14));P.append(hold(b,staff(join([claws(GO,1),crystal('#7ff5e0',1.0,1)]),60)))
    return finish(b,P),b
if __name__=='__main__':
    import time;A=sys.argv[1:];L={'h%d'%i:globals()['h%d'%i] for i in range(16)};L['w']=lambda:soldier('w');L['m']=lambda:soldier('m')
    for n,f in L.items():
        if A and n not in A:continue
        t=time.time();seed(77);g,b=f();write_glb(OUT+n+'.glb',{n:g},b.bones);print('  ',round(time.time()-t,1),'с')
