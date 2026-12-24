from kit import *
import sys
G={}
def pine(sd,H=150,R=40,L=6,cols=('#1f4a2c','#2c6a3a','#3f8a48'),trunk='#5a3c24'):
    seed(sd);tk=mat(trunk,0,.95);P=[tube([[0,-4,0],[rnd(-1,1),H*.25,rnd(-1,1)],[0,H*.9,0]],[5.2,3.8,.8],8,tk)]
    for i in range(5):a=i*1.26+rnd();P.append(tube([[math.sin(a)*2,3,math.cos(a)*2],[math.sin(a)*7,-1,math.cos(a)*7],[math.sin(a)*10,-4,math.cos(a)*10]],[2.4,1.5,.4],5,tk))
    ms=[mat(c,0,.9) for c in cols]
    for l in range(L):
        k=l/(L-1);r=R*(1.02-.80*k**.9)*rnd(.95,1.05);y=H*(.17+.66*k**.93);h=H*(.24-.05*k);n=int(11-4*k);off=rnd(0,6);v=[];f=[];mm=[];A=[]
        # кольца: верх, середина, край (ветви), низ
        rows=[]
        for q in range(n*2):
            a=off+q*math.pi/n;tip=q%2==0;w=rnd(.88,1.12) if tip else 1
            rt=r*(1. if tip else .66)*w;dr=h*(.20 if tip else .02)*rnd(.8,1.3)
            rows.append([(r*.06,y+h,a),(r*.40,y+h*.46,a),(rt*.80,y+h*(.10 if tip else .13),a),(rt,y-dr,a+rnd(-.05,.05)),(r*.38,y-h*.03,a)])
        m=len(rows[0]);v=[[math.sin(a)*rr,yy,math.cos(a)*rr] for row in rows for rr,yy,a in row]
        for q in range(n*2):
            p=(q+1)%(n*2)
            for j in range(m-1):
                a,b,c,d=q*m+j,p*m+j,q*m+j+1,p*m+j+1;f+=[(a,c,d),(a,d,b)];mm+=[ms[[1,1,2,0][j]]]*2
        q=M(v,f,np.array(mm));q.t*=(.86+.2*k)*rnd(.95,1.05);q.sm=62;P.append(q)
    P.append(lathe([(R*.10,H*.86),(R*.05,H*.95),(0,H*1.0)],7,ms[2],(0,0)))
    q=join(P);rr=lambda p:np.hypot(p[:,0],p[:,2])
    return build(q,.22,True,40,lambda p:np.clip(.80+.34*rr(p)/(R*np.clip(1.08-.85*np.clip((p[:,1]/H-.1)/.8,0,1),.15,1)),.7,1.16))
def leaves(blobs,n,sz,ms,sd,hc=.0):# листья по поверхности шаров
    seed(sd);V=[];F=[];Mm=[];Nn=[];T=[];C=np.array([b[:3] for b in blobs],float);Rr=np.array([b[3] for b in blobs],float);pr=Rr**2/np.sum(Rr**2);c0=C.mean(0)
    k=0;tr=0
    while k<n and tr<n*12:
        tr+=1;i=RN.choice(len(C),p=pr);d=RN.normal(size=3);d/=np.linalg.norm(d)
        if d[1]<-.55:continue
        p=C[i]+d*Rr[i]*rnd(.93,1.08)
        if any(np.linalg.norm(p-C[j])<Rr[j]*.88 for j in range(len(C)) if j!=i):continue
        s=sz*rnd(.7,1.3);t=RN.normal(size=3)+np.array([0,-.7,0]);t-=d*(t@d)*.72;t/=np.linalg.norm(t);b=np.cross(d,t);b/=np.linalg.norm(b)+1e-9;o=len(V);V+=[p-t*s*.6,p+b*s*.42+d*s*.18,p+t*s,p-b*s*.42+d*s*.18];F+=[(o,o+1,o+2),(o,o+2,o+3)]
        nn=d*.75+(p-c0)/np.linalg.norm(p-c0)*.45;nn/=np.linalg.norm(nn);
        if np.cross(V[o+1]-V[o],V[o+2]-V[o])@nn<0:F[-2:]=[(o,o+2,o+1),(o,o+3,o+2)]
        Nn+=[[nn]*3]*2;Mm+=[ms[int(min(len(ms)-1,max(0,(d[1]*.5+.5)*len(ms)+rnd(-.9,.7))))]]*2;q=rnd(.88,1.12);T+=[[q,q,q*.95]]*2;k+=1
    r=M(V,F,np.array(Mm),np.array(T));r.on=np.array(Nn,float);return r
def oak(sd,H=128,R=38,cols=('#2f6a26','#46892c','#64a836','#86c044'),trunk='#6b4a2c',birch=0,nl=620):
    seed(sd);tk=mat(trunk,0,.95);bl_=[];P=[];top=H*.5
    P.append(tube([[0,-4,0],[rnd(-2,2),H*.2,rnd(-2,2)],[rnd(-3,3),top,rnd(-3,3)]],[7 if not birch else 4,4.6 if not birch else 3.1,3],8,tk))
    for i in range(5):a=i*1.26+rnd();P.append(tube([[math.sin(a)*3,4,math.cos(a)*3],[math.sin(a)*9,-1,math.cos(a)*9],[math.sin(a)*13,-4,math.cos(a)*13]],[3,1.8,.4],5,tk))
    n=6
    for i in range(n):
        a=i*2*math.pi/n+rnd(-.3,.3);r=R*rnd(.50,.66);y=H*rnd(.50,.66);br=R*rnd(.44,.56);bl_.append((math.sin(a)*r,y,math.cos(a)*r,br));P.append(tube([[0,H*.32,0],[math.sin(a)*r*.5,H*.42,math.cos(a)*r*.5],[math.sin(a)*r,y,math.cos(a)*r]],[3,2.2,1.2],5,tk))
    bl_+=[(rnd(-4,4),H*.82,rnd(-4,4),R*.60),(rnd(-10,10),H*.68,rnd(-10,10),R*.62)]
    if birch:
        dk=mat('#2a2622',0,.9)
        for i in range(9):y=rnd(6,H*.45);a=rnd(0,6.28);P.append(cbox(3.4,1.1,1.2,0,dk).mv(0,0,3.3).ry(a).mv(0,y,0))
    ms=[mat(c,0,.9) for c in cols];
    for x,y,z,r in bl_:
        q=rock(r*.94,int(RN.integers(1e6)),ms[1],1,.5,(1,.86,1));q.sm=80;q.t*=.90;P.append(q.mv(x,y,z))
    P.append(leaves(bl_,nl,R*.172,ms,sd+1));q=join(P);lo=H*.42
    return build(q,.25,True,40,lambda p:np.where(p[:,1]>lo,np.clip(.74+.42*(p[:,1]-lo)/(H-lo),.7,1.14),1.))
G['pine1']=pine(3);G['pine2']=pine(8,168,37,7);G['pine3']=pine(15,132,43,5,('#234f2a','#357338','#4f9446'));G['fir']=pine(21,176,42,7,('#173a2a','#205238','#2f6e48'),'#4a3222')
G['oak1']=oak(4);G['oak2']=oak(9,118,41,('#356e22','#50902a','#74ad36','#9cc84a'));G['birch']=oak(12,136,30,('#5a7f22','#7ca02c','#a4bf3a','#c9d452'),'#e6e0d2',1,520)
def bush(sd,cols,fl=None):
    seed(sd);B=[(0,8,0,10),(9,6,3,7.5),(-8,6,2,8),(2,6,-8,7),(-2,5,8,7)];ms=[mat(c,0,.9) for c in cols];P=[]
    for x,y,z,r in B:q=rock(r*.92,int(RN.integers(1e6)),ms[1],0,.5,(1,.86,1));q.sm=80;q.t*=.88;P.append(q.mv(x,y,z))
    P.append(leaves(B,190,5.4,ms,sd+1))
    if fl:
        f=mat(fl,0,.7)
        for i in range(16):b=B[RN.integers(5)];d=RN.normal(size=3);d[1]=abs(d[1])+.3;d/=np.linalg.norm(d);P.append(sph(1.5,5,f,3).mv(*(np.array(b[:3])+d*b[3]*1.05)))
    return build(join(P),.35,True,40,lambda p:np.clip(.74+p[:,1]/40,.7,1.12))
G['bush1']=bush(5,('#2f6a26','#4a8c2e','#6fae3a'));G['bush2']=bush(6,('#2c5f2a','#3f7f35','#5c9c3e'),'#d8334a');G['bush3']=bush(7,('#24482a','#335f34','#47793c'))
st=('#8d8a84','#7d7f82','#99917f')
for i in range(3):
    seed(30+i);m=mat(st[i],0,.95);mo=mat('#5a7d34',0,1);q=join([rock(16,40+i,m,2,.4,(1.1,.8,.95),.5).mv(0,7,0),rock(9,50+i,m,1,.4,(1,.75,1),.6).mv(15,3,6),rock(6,60+i,m,1,.4,(1,.7,1),.6).mv(-13,2,9)])
    fn=np.cross(q.v[q.f[:,1]]-q.v[q.f[:,0]],q.v[q.f[:,2]]-q.v[q.f[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9;c=q.v[q.f].mean(1);q.m=np.where((fn[:,1]>.72)&(nz(c,.09,2,i)>-.05),mo,q.m);q.tint(.0);q.t*=(1+(RN.random((len(q.f),1))-.5)*.14);G['rock%d'%(i+1)]=build(q,.35)
seed(70);G['pebble']=build(join([rock(rnd(2,4.4),i,mat(st[i%3],0,.95),0,.4,(1,.65,1)).mv(rnd(-11,11),.6,rnd(-11,11)) for i in range(6)]),.4)
bk,rg=mat('#6a4a2c',0,.95),mat('#c99a5c',0,.8)
q=lathe([(9,-3),(7.4,3),(6.8,10),(6.4,10.6)],11,bk,(0,0));G['stump']=build(join([q,lathe([(6.4,10.6),(4.4,10.7),(4.2,10.3),(2.2,10.4),(2,10.7),(0,10.7)],11,rg,(0,0))]+[tube([[math.sin(a)*6,3,math.cos(a)*6],[math.sin(a)*13,-2,math.cos(a)*13]],[2.6,.6],5,bk) for a in(0,1.4,2.7,4,5.1)]+[sph(2.4,7,mat('#c9552e'),4).sc(1,.6,1).mv(7.5,7,2),sph(1.8,7,mat('#d8703e'),4).sc(1,.6,1).mv(7,4,-2.4)]),.4)
seed(71);G['log']=build(join([tube([[-26,6,0],[0,6.6,1],[25,6,0]],[6.4,6,5.6],10,bk),cyl(5.4,5.2,.8,10,rg).rz(math.pi/2).mv(-25.8,6,0),cyl(4.6,4.7,.8,10,rg).rz(-math.pi/2).mv(24.6,6,0),tube([[6,10,0],[9,18,3],[8,22,4]],[2.2,1.4,.8],6,bk)]+[sph(rnd(3,5),7,mat('#5a8034'),4).sc(1.5,.4,1).mv(rnd(-18,18),11.6,rnd(-2,2)) for i in range(5)]),.35)
def fern(sd):
    seed(sd);V=[];F=[];mm=[];N_=[];a0=mat('#3f7a30',0,.9);a1=mat('#62a03c',0,.9)
    for i in range(9):
        a=i*.698+rnd(-.2,.2);L=rnd(13,19);d=np.array([math.sin(a),0,math.cos(a)]);s=np.array([d[2],0,-d[0]])
        for j in range(5):
            t0,t1=j/5,(j+1)/5;p=lambda t:d*L*t+np.array([0,(t*1.5-1.25*t*t)*L*.8,0]);w=3.6*(1-t0)**.7+.4;o=len(V);q0=p(t0);q1=p(t1);V+=[q0,q1,q0+s*w+d*2+[0,-.8,0],q0-s*w+d*2+[0,-.8,0]];F+=[(o,o+1,o+2),(o,o+3,o+1)];mm+=[a1 if j>2 else a0]*2;N_+=[[[0,1,0]]*3]*2
    r=M(V,F,np.array(mm));r.on=np.array(N_,float);return build(r,.4,True,32,lambda p:np.clip(.6+np.hypot(p[:,0],p[:,2])/22,.6,1.2))
G['fern']=fern(80)
def mush(c,sd):
    seed(sd);w=mat('#efe4cc',0,.8);r=mat(c,0,.5);d=mat('#fff6e0',0,.7);P=[]
    for i in range(4):
        x,z,s=[(0,0,1),(7,3,.7),(-5,5,.6),(3,-6,.5)][i];P+=[cyl(1.7*s,1.2*s,7*s,7,w).mv(x,0,z),lathe([(4.8*s,5.6*s),(5.2*s,6.4*s),(4.2*s,8.8*s),(2*s,10.2*s),(0,10.5*s)],9 if i<2 else 7,r).mv(x,0,z)]
        for k in range(4 if i<2 else 0):a=k*1.6+i;P.append(sph(.85*s,4,d,2).mv(x+math.sin(a)*3.3*s,9*s,z+math.cos(a)*3.3*s))
    return build(join(P),.4)
G['mush1']=mush('#d23a2a',81);G['mush2']=mush('#7a4fc0',82)
def flower(c,ce,sd):
    seed(sd);g=mat('#4f8a30',0,.9);p=mat(c,0,.7);y=mat(ce,0,.7);P=[]
    for i in range(6):
        x,z=rnd(-8,8),rnd(-8,8);h=rnd(5,9);P.append(tube([[x,0,z],[x+.4,h,z]],.35,3,g,(0,0)));o=[];F=[];V=[]
        for k in range(5):a=k*1.257;V+=[[x,h,z],[x+math.sin(a-.45)*2.1,h+.9,z+math.cos(a-.45)*2.1],[x+math.sin(a)*2.9,h+.5,z+math.cos(a)*2.9],[x+math.sin(a+.45)*2.1,h+.9,z+math.cos(a+.45)*2.1]];b=k*4;F+=[(b,b+1,b+2),(b,b+2,b+3)]
        P.append(M(V,F,p));P.append(sph(.9,5,y,3).mv(x,h+.7,z))
    return build(join(P),.3,True,24)
G['flower1']=flower('#f4f0ff','#ffd23a',83);G['flower2']=flower('#ff5d73','#ffe27a',84);G['flower3']=flower('#6f8dff','#fff0a0',85);G['flower4']=flower('#ffd034','#e07a1a',86)
def grass(sd,n,h0,h1,w0,c0,c1,sp=7):
    seed(sd);V=[];F=[];mm=[];N_=[];a,b=mat(c0,0,.95),mat(c1,0,.95)
    for i in range(n):
        x,z=rnd(-sp,sp),rnd(-sp,sp);h=rnd(h0,h1);an=rnd(0,6.28);d=np.array([math.sin(an),0,math.cos(an)]);s=np.array([d[2],0,-d[0]]);s=s*.35+np.array([.8,0,0])*(1 if rnd()<.5 else -1);s/=np.linalg.norm(s);be=rnd(.15,.55)*h;w=w0*rnd(.8,1.2);o=len(V);p0=np.array([x,-1,z]);p1=p0+d*be*.3+[0,h*.55,0];p2=p0+d*be+[0,h,0]
        V+=[p0-s*w,p0+s*w,p1-s*w*.75,p1+s*w*.75,p2];F+=[(o,o+1,o+3),(o,o+3,o+2),(o+2,o+3,o+4)];mm+=[a,a,b];N_+=[[[0,1,0]]*3]*3
    r=M(V,F,np.array(mm));r.on=np.array(N_,float);return build(r,.01,False,8,lambda p:np.clip(.55+.75*p[:,1]/h1,.5,1.25))
G['grass1']=grass(90,11,7,13,.95,'#4f8a2c','#83b83e');G['grass2']=grass(91,9,9,17,.9,'#5a902e','#a2c64a',6);G['grass3']=grass(92,10,6,11,1.05,'#2f5f28','#4f8434')
q=[]
seed(93)
for i in range(7):x,z,h=rnd(-7,7),rnd(-7,7),rnd(18,30);q+=[tube([[x,-6,z],[x+1,h*.6,z],[x+2,h,z+.6]],[.6,.5,.35],4,mat('#6a8a3a'),(0,0))]+([tube([[x+1.6,h*.72,z+.3],[x+2,h*.98,z+.6]],[1.35,1.35],6,mat('#6b4423'))] if i%2 else [])
G['reed']=build(join(q),.3,True,24)
seed(94);q=[]
for i in range(4):
    x,z,r=[(0,0,8),(13,6,6),(-9,11,5.4),(5,-12,5)][i];q.append(lathe([(0,.5),(r*.7,.55),(r,.9)],12,mat('#4c8f3e',0,.6),(0,0),.3+i,.3+i+5.7).cp())
q.append(join([lathe([(0,1),(1.6,1.4),(3.2,4.4)],8,mat('#ffc6dc',0,.6),(0,0),fold=lambda r,y,a:(r*(1+.25*math.cos(a*4)),y)),sph(1.1,6,mat('#ffd84a'),4).mv(0,2.6,0)]).mv(1,0,1));l=join(q);l.f=np.vstack([l.f,l.f[:,::-1]]);l.m=np.r_[l.m,l.m];l.t=np.vstack([l.t,l.t]);l.sma=np.r_[l.sma,l.sma];G['lily']=build(l,.3,False,16)
write_glb(OUT+'nature.glb',G)
