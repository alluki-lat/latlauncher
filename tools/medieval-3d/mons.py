from gear import *
from heroes import dagger
import sys
def wpn_club(sp=1,s=1.):return join([tube([[0,0,-7*s],[0,0,6*s],[0,0,20*s],[0,0,25*s]],[1.4*s,1.8*s,4.6*s,3.4*s],8,WO),tube([[0,0,-5*s],[0,0,3*s]],2.0*s,7,LED),lathe([(4.5*s,-1.2*s),(4.6*s,1.2*s)],10,IRN,(0,0)).rx(math.pi/2).mv(0,0,17*s)]+([lathe([(1.4*s,0),(0,4.6*s)],5,BONE,(1,0)).rx(math.pi/2-.2).mv(0,0,3.2*s).ry(0).rx(-math.pi/2).rz(a).mv(0,0,z*s).cp() for a,z in((0,20),(1.57,20),(3.14,20),(4.71,20),(.8,14),(2.4,14),(3.9,14),(5.5,14))] if sp else []))
def spikes(R,z,n,m=BONE,L=4.6,r=1.3,o=0):# шипы вокруг оси Z
    return [lathe([(r,0),(0,L)],5,m,(1,0)).mv(0,R,0).rz(a+o).mv(0,0,z) for a in np.linspace(0,2*math.pi,n+1)[:-1]]
def club(s=1.):return join([tube([[0,0,-7*s],[0,0,6*s],[0,0,20*s],[0,0,26*s]],[1.4*s,1.9*s,4.8*s,3.4*s],9,WO),tube([[0,0,-5*s],[0,0,3*s]],2.1*s,7,LED),lathe([(4.7*s,-1.3*s),(4.8*s,1.3*s)],10,IRN,(0,0)).rx(math.pi/2).mv(0,0,16*s)]+spikes(4.2*s,21*s,5,BONE,4.6*s,1.4*s)+spikes(3.6*s,13*s,5,BONE,4*s,1.2*s,.6))
GJ=dict(hips=(0,20,0),spine=(0,24.5,0),chest=(0,30,.6),neck=(0,37,1.6),head=(0,39.5,3),uarmL=(9.0,35.5,0),larmL=(12.6,26.5,-.4),handL=(14,17.5,.6),ulegL=(4.8,19.6,0),llegL=(6.4,11.4,1.2),footL=(6.6,3.8,-.6))
def gobhead(b,g,gd):
    H=b.J['head'];P=[]
    for sg in(1,-1):
        e=ext([(0,-2.6),(7,-1.4),(17,4.4),(8,3.8),(0,3)],1.5,g,.4);i=ext([(1,-1.4),(6.6,-.4),(13.6,3.2),(7,2.6),(1,1.8)],1.7,gd,.1);q=join([e,i]).rz(.16).ry(.38)
        if sg<0:q.sc(-1,1,1)
        P.append(b.rig(q.mv(H[0]+sg*7.4,H[1]+4.6,H[2]-.6),'head'))
    P.append(b.at(join([lathe([(2.2,0),(1.6,3.6),(0,6)],7,gd,(1,0)).rx(math.pi/2+.35)]),'head',0,2.0,8.2));P+=[b.at(lathe([(.8,0),(0,3.4)],5,BONE,(1,0)).rz(-s*.14),'head',s*2.6,-2.4,7.8) for s in(1,-1)];return P
def gb(sh=0):
    b=Body(mus='maxmuscle',J=GJ,hs=2.05,torso=(1.35,1.4),arm=1.7,leg=1.5,neck=1.7,foot=1.5);g,gd=mat('#74ad38',0,.7),mat('#4c7c26',0,.75);P=[b.head(g,560),b.eyes(iris='#ffb400',white='#ffe24a',k=1.6),b.shell(['larmL','larmR','uarmL','uarmR','chest','spine','hips','neck'],g,.05,620,lambda v:v[:,1]<39.5,0),b.shell(['ulegL','ulegR','llegL','llegR','footL','footR'],g,.05,420,None,0),b.fist('L',g,2.7),b.fist('R',g,2.7)]+gobhead(b,g,gd)
    if sh:
        p,pd=mat('#6a35b0',0,.85),mat('#432072',0,.88);P+=[b.shell(['chest','spine','hips'],p,1.0,260,lambda v:(v[:,1]<37)&(np.abs(v[:,0])<10)),robe(b,p,22,3.5,13,pd,28,0,22,8.6,7.6),belt(b,LE,21.6,2.6,1.4,mat('#7dff6a',0,.3,.7)),cloth_hat(b,[(8.4,-.6),(14.5,-1.2),(15,-.2),(9.2,1.2),(8.2,5),(5.0,12),(2.0,19),(0,23)],p,GO,2.4,.05,-.1,10.6,n=14)]
        P+=[b.at(sph(1.4,7,mat(c,0,.3,.5),4),'head',x,14.4,8.8-abs(x)*.12) for x,c in((-3.4,'#ff5a4a'),(0,'#ffd24a'),(3.4,'#5ad0ff'))];P.append(hold(b,staff(join([claws(WO,1.1,3),sph(3,10,mat('#8dff5a',0,.2,1),7)]),54,WO,1.2,2.4)));P.append(b.rig(join([sph(1.5,7,BONE,4).mv(math.sin(a)*7.6,34+abs(a)*2.2,math.cos(a)*6+3) for a in np.linspace(-1.1,1.1,7)]),'chest'))
    else:
        l,ld=mat('#8a5a30',0,.85),mat('#5a3819',0,.88);P+=[robe(b,l,21.5,11,11.6,ld,22,0,20,8.8,7.8),belt(b,ld,21.4,2.8,1.4,IRN),armw(b,'larm',ld,3.4,3.9,5.6,.8),pauld(b,IRN,None,4.8,1,2,'L'),b.rig(tube([[-7,37,2],[-2,31,8.6],[4,25,8.8],[8.4,21,4]],.9,5,ld,flat=2.2),'chest'),hold(b,club(.86))]
    return finish(b,P),b
OJ=dict(hips=(0,27,-1),spine=(0,33,-1),chest=(0,41,-1.6),neck=(0,51.5,1.4),head=(0,53.6,4),uarmL=(16.4,49,-1.6),larmL=(21.4,36.6,-1.6),handL=(23.6,23.6,1),ulegL=(8.4,25.4,-.4),llegL=(9.8,14.6,1),footL=(10,4.6,-1))
def og():
    b=Body(mus='maxmuscle',wt='maxweight',J=OJ,hs=1.62,torso=(2.05,2.0),arm=2.35,leg=2.2,neck=2.4,foot=1.9,belly=10);g,gd=mat('#8fa070',0,.75),mat('#5f7048',0,.8);l,ld=mat('#7a4c28',0,.85),mat('#4a2c16',0,.88)
    P=[b.head(g,560),b.eyes(iris='#d03018',white='#ffe6a0',k=1.35),b.brows('#3a2a18',1.2,.4),b.shell(['larmL','larmR','uarmL','uarmR','chest','spine','hips','neck'],g,.05,900,lambda v:v[:,1]<55,1),b.shell(['ulegL','ulegR','llegL','llegR','footL','footR'],g,.05,420,None,0),b.fist('L',g,4.2),b.fist('R',g,4.2)]
    P+=[robe(b,l,29.5,14,19,ld,24,0,24,15.6,14.6),band(b,25.5,31,ld,2.0),armw(b,'larm',ld,5.6,6.4,8.6,1.4),pauld(b,IRN,mat('#6a6f78',.8,.4),8.6,1,3,'R'),b.rig(tube([[-13,53,4],[-4,45,15.4],[6,36,18.4],[15,29,10]],1.6,5,ld,flat=2.4),'chest','hips',lambda v:np.clip((42-v[:,1])/14,0,1))]
    z=surfz(b,np.array([0.]),np.array([28.]))[0];P.append(b.rig(join([lathe([(5.6,0),(6,1.4),(4.6,2.2)],16,IRN,(1,0)).rx(math.pi/2),sph(2.8,10,BONE,6).mv(0,.6,1.8)]+[sph(.8,5,BLK,3).mv(s*1.2,.9,4.2) for s in(-1,1)]).mv(0,28,z+1.6),'hips'))
    P+=[b.at(lathe([(1.4,0),(.9,3.4),(0,6)],6,BONE,(1,0)).rz(-s*.18).rx(.1),'head',s*3.0,-3.4,7.6) for s in(1,-1)];P+=[b.at(lathe([(1.8,0),(1.4,3),(0,7.4)],7,BONE,(1,0)).rz(-s*.9),'head',s*5.6,7.6,-1) for s in(1,-1)];P+=[b.at(ext([(0,-1.8),(5,-.4),(8,2.6),(4,2.8),(0,2)],1.4,g,.3).sc(s,1,1),'head',s*6.6,4.4,-.6) for s in(1,-1)]
    P+=[b.at(sph(rnd(1.4,2.4),7,gd,4).sc(1,1,.4),'chest',x,y,-9.6) for x,y in((5,4),(-6,7),(-2,-1),(8,-4))];P.append(b.at(tube([[0,9.6,-1.5],[0,14,-4],[0,12.4,-9.6],[0,4,-12]],[1.4,2.4,2,.4],6,mat('#2a1a10',0,.9)),'head'));P.append(hold(b,club(1.55),'R',-3.6,.6));return finish(b,P,.14),b
def sk():
    b=Body();b2=mat('#efe6cc',0,.7);bd=mat('#c9bb94',0,.8);J=b.J;P=[]
    def bone(p,q,r,k):# кость с головками
        p,q=np.array(p,float),np.array(q,float);d=q-p;return b.rig(join([tube([p,p+d*.12,p+d*.5,p+d*.88,q],[r*1.7,r*1.1,r*.85,r*1.1,r*1.7],7,b2),sph(r*1.8,7,b2,4).mv(*p),sph(r*1.7,7,b2,4).mv(*q)]),k)
    for s,sg in(('L',1),('R',-1)):
        P+=[bone(J['uarm'+s],J['larm'+s],1.25,'uarm'+s),bone(J['larm'+s]+[sg*.9,0,0],J['hand'+s]+[sg*.7,0,0],.8,'larm'+s),bone(J['larm'+s]-[sg*.9,0,0],J['hand'+s]-[sg*.7,0,0],.8,'larm'+s),bone(J['uleg'+s],J['lleg'+s],1.45,'uleg'+s),bone(J['lleg'+s],J['foot'+s],1.2,'lleg'+s),b.at(subd(join([cbox(4.6,2.4,10,.8,b2).mv(0,-2.8,2.4),cbox(3,4,3.4,.8,b2).mv(0,-.8,-.6)])),'foot'+s),b.fist(s,b2,2.0)]
        P.append(b.rig(tube([[0,46.4,4.6],[sg*5,47.4,3.6],[sg*9.6,47,.4]],[1.0,1.0,1.2],6,b2),'chest'));P.append(b.rig(ext([(sg*2.4,-3),(sg*6.4,-1.5),(sg*7,4),(sg*3,4.6)],1.2,bd,.3).mv(0,42,-6),'chest'))
    P.append(b.rig(join([cbox(2.4,1.9,2.4,.6,b2).mv(0,29+i*2.5,-3.4) for i in range(9)]),'spine'));P[-1].w=b.wof(P[-1].v,['hips','spine','chest'])
    for i in range(5):
        y=45-i*2.9;w=8.2-abs(i-1.6)*.9;a=np.linspace(.25,math.pi-.1,8)
        for sg in(1,-1):P.append(b.rig(tube([[sg*math.sin(t)*w,y-1.8*math.sin(t*.5)**2+(.6 if t<.4 else 0),math.cos(t)*w*.74-.4] for t in a],[.75]*8,5,b2),'chest'))
    P.append(b.rig(cbox(1.8,12,1.3,.4,b2).mv(0,40,5.6),'chest'));P.append(b.rig(join([lathe([(3,-3),(6.8,0),(7.4,2),(5.2,2.6),(4.2,.4)],14,b2,(0,0)).sc(1,1.3,.72)]).mv(0,27,-.4),'hips'))
    H=J['head'];sk_=[sph(8.6,16,b2,11).sc(.98,1.0,1.06).mv(0,10,-.6),subd(cbox(9.4,6,7,1.6,b2)).mv(0,3.2,4.2)]+[sph(2.75,10,BLK,6).sc(1,1.1,.7).mv(s*3.4,7.8,6.6) for s in(1,-1)]+[sph(1.15,7,mat('#6ae0ff',0,.2,1),4).mv(s*3.4,7.8,8.4) for s in(1,-1)]+[ext([(-1.2,0),(1.2,0),(0,2.6)],1,BLK).mv(0,3.6,8.0)]+[cbox(1.25,1.9,.8,.2,WHT).mv(-3.1+i*1.55,.6,7.9) for i in range(5)]
    P.append(b.at(join(sk_),'head',0,1.4,0));P.append(b.at(subd(cbox(7.6,2.6,6.4,1,b2)),'head',0,.4,3.6))
    rg=mat('#5a4a58',0,.95);P+=[robe(b,rg,29,15,11,mat('#3e3240',0,.95),20,0,20,8.4,7),b.rig(tube([[8,48,2],[2,42,8],[-4,36,7.6],[-8,30,3]],1.1,5,rg,flat=2.6),'chest'),hold(b,sword(23,2.2,4.4,mat('#9a8a78',.6,.6),IRN))];sh=shield_round(8.4,WOD,IRN,IRN);P.append(onarm(b,sh));return finish(b,P),b
def z():
    b=Body(mus='minmuscle',hs=1.9,torso=(1.22,1.24),arm=1.4,leg=1.25);g=mat('#8aa06a',0,.8);t,td=mat('#5a4a3c',0,.95),mat('#6a3028',0,.9);P=[b.head(g,560),b.eyes(iris='#ffe04a',glow=.9,k=1.2),b.shell(['larmL','larmR','uarmL','uarmR','chest','spine','hips','neck'],g,.05,600,lambda v:v[:,1]<51,0),b.shell(['chest','spine','hips','uarmL'],t,.9,360,lambda v:(v[:,1]<46.5+np.sin(v[:,0]*1.3)*1.4)&(v[:,1]>27)&(np.abs(v[:,0])<13)),pants(b,mat('#3e3a34',0,.95)),robe(b,t,29,19,11.6,td,18,0,20),b.shell(['footL','footR','llegL','llegR'],g,.1,240,lambda v:v[:,1]<9,0),b.fist('L',g),b.fist('R',g),hair(b,mat('#3a3428',0,.95),.8,57,-.4),b.rig(join([cbox(4,.9,.8,.2,BONE).mv(x,y,7.6) for x,y in((3,38),(3.4,35.6))]),'chest')];return finish(b,P),b
def sq():
    b=Body(hs=2.2);g,gd=mat('#3f8a3a',0,.85),mat('#28602a',0,.88);P=[b.head(SK,560),b.eyes(iris='#2a5a9a',k=1.7),b.brows('#7a4a20'),hair(b,mat('#a8662c',0,.8),1.8,54,3.0),top(b,g,ms=mat('#d8c9a4',0,.9)),robe(b,g,29,14,12.4,GO,22,0,20),pants(b,mat('#5a4630',0,.9)),boots(b,LE,LED),belt(b),b.fist('L',SK),b.fist('R',SK),cape(b,gd,14,22,47,16),cloth_hat(b,[(9.4,-1),(10.4,.6),(9.6,3.4),(6,6.6),(0,8)],g,GO,.4,.02,-.1,13.6,n=16),b.at(feather(mat('#d8402c',0,.8),12).rz(-.3),'head',8,15,-2),hold(b,sword(22,2.0,4)),onarm(b,shield_round(8.6,WO,IRN))];return finish(b,P),b
def bear():
    J=dict(hips=(0,31,-17),spine=(0,33,-6),chest=(0,33,8),neck=(0,37,19),head=(0,39,25),uarmL=(9.6,29,11),larmL=(10.6,16.5,10),handL=(10.6,5.4,12),ulegL=(9.4,27,-18),llegL=(10.4,15.5,-15.5),footL=(10.4,4.6,-18));f,fd,fl=mat('#6b4426',0,.95),mat('#4a2c18',0,.95),mat('#a87a4c',0,.9)
    B_=[(0,33,-17,15,14,16),(0,35,-5,14.4,14.4,15),(0,36,8,15.6,15,15),(0,38,19,11.6,11.6,11),(0,41,27,10.4,9.8,10)];Q=[sph(1,14,f,9).sc(a,b_,c).mv(x,y,z) for x,y,z,a,b_,c in B_]
    for s in(1,-1):Q+=[tube([[s*8,34,11],[s*10.4,20,10],[s*10.6,8,11.5]],[8.4,6.6,5.6],10,f),sph(1,10,fd,6).sc(6.4,4.2,8).mv(s*10.6,4.2,14.4),tube([[s*8,32,-18],[s*11,19,-14.6],[s*10.4,8,-18.4]],[9.8,7.2,5.4],10,f),sph(1,10,fd,6).sc(6.2,4.0,8.2).mv(s*10.4,4,-14.8),sph(1,10,f,6).sc(3.8,4,2.2).mv(s*7.6,50,23.4)]
    q=remesh(join(Q),1.5,3);q=deci(q,min(1,2600/len(q.f)));q.v+=(nz(q.v,.22,2,3)*.7)[:,None]*(q.v-[0,30,0])/np.linalg.norm(q.v-[0,30,0],axis=1,keepdims=True)
    c=q.v[q.f].mean(1);q.m=np.where(c[:,1]<9,fd,np.where((c[:,1]>44)&(c[:,2]<20),fd,f));q.sm=70
    class X:pass
    b=X();b.J={k:np.array(v,float) for k,v in J.items()}
    for k in list(b.J):
        if k[-1]=='L':b.J[k[:-1]+'R']=b.J[k]*[-1,1,1]
    pos={**b.J,'cape1':b.J['chest'],'cape2':b.J['chest'],'cape3':b.J['chest'],'xtra':b.J['chest']};b.bones=[(n,PAR[n],tuple(pos[n])) for n in BONES]
    sg=[('hips',b.J['hips'],b.J['spine']),('spine',b.J['spine'],b.J['chest']),('chest',b.J['chest'],b.J['neck']),('neck',b.J['neck'],b.J['head']),('head',b.J['head'],b.J['head']+[0,2,8])]
    for s in'LR':sg+=[('uarm'+s,b.J['uarm'+s],b.J['larm'+s]),('larm'+s,b.J['larm'+s],b.J['hand'+s]),('hand'+s,b.J['hand'+s],b.J['hand'+s]+[0,-1,4]),('uleg'+s,b.J['uleg'+s],b.J['lleg'+s]),('lleg'+s,b.J['lleg'+s],b.J['foot'+s]),('foot'+s,b.J['foot'+s],b.J['foot'+s]+[0,-1,4])]
    def wt(v):
        w=np.zeros((len(v),len(BONES)));rr=dict(hips=13,spine=13,chest=13,neck=10,head=9)
        for n,a,e in sg:d=e-a;t=np.clip(((v-a)@d)/(d@d),0,1);k=np.linalg.norm(v-(a+t[:,None]*d),axis=1)/rr.get(n,6.4);w[:,BI[n]]=1/(k+.12)**7
        return w/w.sum(1,keepdims=True)
    q.w=wt(q.v)
    def rg(m,n):w=np.zeros((len(m.v),len(BONES)));w[:,BI[n]]=1;m.w=w;return m
    P=[q,rg(join([sph(1,12,fl,7).sc(5.4,4.8,6.4).mv(0,38,35.4),sph(1,9,BLK,5).sc(2.5,1.8,1.7).mv(0,41.4,40.6),cbox(5.6,1,2,.3,BLK).mv(0,35.6,39.6)]+[sph(1.5,8,mat('#ffcf4a',0,.3,.5),5).mv(s*4.4,44.6,34.4) for s in(1,-1)]+[lathe([(.7,0),(0,-2.4)],5,WHT,(1,0)).mv(s*2.2,35.4,40) for s in(1,-1)]),'head')]
    for s,x in(('L',1),('R',-1)):
        for k,z0 in(('hand',21.4),('foot',-7.4)):P.append(rg(join([lathe([(1.1,0),(0,4.4)],5,BONE,(1,0)).rx(math.pi/2+.35).mv(x*10.5+(i-1.5)*2.5,3.2,z0) for i in range(4)]),k+s))
    gl=mat('#7dff8a',0,.3,.9);P.append(rg(join([tube([[math.sin(a)*6*k,51.4-abs(k)*1.2,8+math.cos(a)*6] for a in np.linspace(0,2*math.pi,12)],.7,4,gl,(0,0)) for k in(1,)]),'chest'));r=join(P);return build(r,.12,True,44),b
if __name__=='__main__':
    for n,f in dict(gb=lambda:gb(0),gs=lambda:gb(1),og=og,sk=sk,z=z,sq=sq,bear=bear).items():
        if sys.argv[1:] and n not in sys.argv[1:]:continue
        seed(78);g,b=f();write_glb(OUT+n+'.glb',{n:g},b.bones)
