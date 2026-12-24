from human import *
SK=mat('#e0a074',0,.65);SKD=mat('#b87650',0,.7);LE=mat('#6b4426',0,.75);LED=mat('#3c2616',0,.8);ST=mat('#c3ccd6',.85,.30);STD_=mat('#7d8793',.85,.38);GO=mat('#f0b93a',.95,.26);IRN=mat('#4a4f57',.8,.45);WO=mat('#7a4c28',0,.8);WOD=mat('#4a2c18',0,.85);BLK=mat('#17131a',0,.9);BONE=mat('#eadfc4',0,.7);WHT=mat('#f3efe6',0,.8);TEAM=mat('#dcdcdc',0,.8,0,1);TEAMD=mat('#8c8c8c',0,.85,0,1)
def ray(b,O,D,far=200):
    if b.kd is None:b.sc=rs.EmbreeScene();TriangleMesh(b.sc,b.v[b.f].astype(np.float32));b.kd=1
    t=b.sc.run(O.astype(np.float32).copy(),D.astype(np.float32).copy(),query='DISTANCE');return t
def surfz(b,x,y,s=1,df=0):# z поверхности тела (и надетых юбок) спереди (s=1) или сзади
    O=np.stack([x,y,np.full_like(x,60.*s)],-1);D=np.tile([0,0,-1.*s],(len(x),1));t=ray(b,O,D)
    for q in getattr(b,'over',[]):
        sc=rs.EmbreeScene();TriangleMesh(sc,q.v[q.f].astype(np.float32));t=np.minimum(t,sc.run(O.astype(np.float32).copy(),D.astype(np.float32).copy(),query='DISTANCE'))
    return np.where(t<119,60*s-s*t,df)
def panel(b,W,ys,m,off=1.2,s=1,nx=6,cut=None,th=.5,hang=20):# полотнище по телу: ширина W(y)
    ys=np.array(ys,float);g=np.zeros((len(ys),nx+1,3));lz=None
    for j,y in enumerate(ys):
        w=W(y) if callable(W) else W;x=np.linspace(-w/2,w/2,nx+1);z=surfz(b,x,np.full(nx+1,max(y,hang if not getattr(b,'over',None) else y)),s,5*s);z=z+s*off
        if lz is not None:z=np.maximum(z,lz-1.0) if s>0 else np.minimum(z,lz+1.0)
        lz=z;yy=np.full(nx+1,y)
        if cut and j==len(ys)-1:yy=yy+cut(np.linspace(-1,1,nx+1))
        g[j]=np.stack([x,yy,z],-1)
    if s<0:g=g[:,::-1]
    q=sheet(g[::-1] if 0 else g,m,0);q.f=q.f[:,::-1];q=bl(q,[('SOLIDIFY',dict(thickness=th,offset=1))]);q.sm=50
    q.w=b.wof(q.v,['chest','spine','hips']);lo=q.v[:,1]<26
    if lo.any():r=b.skirtw(q.cp(),27,8,.5);q.w[lo]=r.w[lo]
    return q
def band(b,y0,y1,m,off=1.5,bones=('hips','spine','chest'),n=160):return b.shell(list(bones),m,off,n,lambda v:(v[:,1]>y0)&(v[:,1]<y1),1)
def belt(b,m=LE,y=29.5,h=3.2,off=1.7,bk=GO):
    q=band(b,y-h/2-.8,y+h/2+.8,m,off);z=surfz(b,np.array([0.]),np.array([y]))[0]
    B=join([cbox(4.4,3.8,1.3,.5,bk),cbox(2.2,1.7,1.6,.2,LED)]).mv(0,y,z+off+.5);return join([q,b.rig(B,'hips')])
def pants(b,m,n=360,off=.45):return b.shell(['hips','ulegL','ulegR','llegL','llegR'],m,off,n)
def boots(b,m=LED,m2=None,cuff=11.5,k=1.):
    P=[]
    for s,sg in(('L',1),('R',-1)):
        p=b.J['foot'+s];f=join([cbox(5.6*k,4.2,10.4*k,1.4,m).mv(0,-1.7,2.2),cbox(5.2*k,5.5,5.4*k,1.3,m).mv(0,.6,-.6)]);f=subd(f,1);f.sm=60;so=cbox(6.0*k,1.2,10.8*k,.4,BLK).mv(0,-3.7,2.2);P.append(b.rig(join([f,so]).ry(sg*.12).mv(*p),'foot'+s))
        P.append(b.shell(['lleg'+s,'foot'+s],m,.9,90,lambda v:(v[:,1]>4)&(v[:,1]<cuff+1)));l=b.J['lleg'+s];c=p+(l-p)*((cuff-p[1])/(l[1]-p[1]));P.append(b.rig(lathe([(3.5,-1.1),(4.4,-.9),(4.6,.8),(3.6,1.2)],10,m2 or m,(0,1)).mv(*c),'lleg'+s))
    return join(P)
def top(b,m,sleeve='long',n=620,neck=50.2,off=.6,ms=None,low=24):# рубаха
    P=[b.shell(['chest','spine','hips','neck','uarmL','uarmR'],m,off,n,lambda v:(v[:,1]<neck)&(v[:,1]>low)&(np.abs(v[:,0])<11.2))];sm=ms if ms is not None else m
    if sleeve!='none':P.append(b.shell(['uarmL','uarmR','chest'],sm,off+.15,220,lambda v:(np.abs(v[:,0])>6.6)&(v[:,1]>34)))
    if sleeve=='long':P.append(b.shell(['larmL','larmR','uarmL','uarmR'],sm,off,220,lambda v:v[:,1]<40))
    else:P.append(b.shell(['larmL','larmR','uarmL','uarmR'],SK,.05,200,lambda v:v[:,1]<41,0))
    return join(P)
def armw(b,bones,m,r0,r1,h,y=0,n=10,sides='LR',flare=0):# наруч/рукав вокруг кости
    P=[]
    for s in sides:
        a=b.J[bones+s];c=b.J[{'uarm':'larm','larm':'hand','lleg':'foot','uleg':'lleg'}[bones]+s];d=c-a;L=np.linalg.norm(d);q=lathe([(r0,0),(r0+flare,.6),(r1+flare,h-.6),(r1,h)],n,m,(1,1)).mv(0,y,0);R_=rotv(np.array([0,1.,0]),-d/L);q.v=q.v@R_.T+c;P.append(b.rig(q,bones+s))
    return join(P)
def pauld(b,m,trim=None,r=6.2,lay=2,spike=0,sides='LR'):# наплечники
    P=[]
    for s in sides:
        sg=1 if s=='L' else -1;Q=[]
        for l in range(lay):q=lathe([(r*(1-.10*l),0),(r*(.98-.10*l),r*.34),(r*(.74-.08*l),r*.66),(r*.36,r*.84),(0,r*.88)],12,m,(1,0)).sc(1,1,1.06);q.sm=45;Q.append(q.rz(-sg*(.42+.36*l)).mv(sg*(.8+l*1.5),1.0-l*2.7,0))
        if trim is not None:Q.append(tube([[math.cos(a)*r*1.02,.2,math.sin(a)*r*1.08] for a in np.linspace(0,2*math.pi,13)],.55,5,trim,(0,0)).rz(-sg*.42).mv(sg*.8,1.0,0))
        for k in range(spike):Q.append(lathe([(1.4,0),(0,5.5)],6,BONE,(1,0)).rz(-sg*(.3+.5*k)).mv(sg*(1+2.6*k),5.0-1.4*k,0))
        q=join(Q);p=b.J['uarm'+s]+[sg*.6,.8,.3];P.append(b.rig(q.mv(*p),'uarm'+s,'chest',lambda v:np.full(len(v),.45)))
    return join(P)
def cape(b,m,w0=17,w1=30,y0=48,y1=5,lin=None,sd=0,fr=42,trim=None):# плащ — настоящая симуляция ткани
    nx,ny=12,14;g=np.zeros((ny,nx+1,3))
    for j in range(ny):
        t=j/(ny-1);w=w0+(w1-w0)*t**.8
        for i in range(nx+1):u=i/nx*2-1;g[j,i]=[u*w/2,y0-t*(y0-y1)*.99+ (1-abs(u))*0,-(7.4+t*10-abs(u)**2*(5.2-3*t))]
    q=sheet(g,m,0);q.f=q.f[:,::-1];pin=np.zeros(len(q.v));pin[:nx+1]=1;pin[nx+1:2*(nx+1)]=.6;r=cloth(q,pin,b.solid(['chest','spine','hips','neck','ulegL','ulegR','llegL','llegR','uarmL','uarmR'],1200),fr)
    if trim is not None:r.m=r.m.copy();ii=np.arange(len(r.f))//2;row=ii//nx;col=ii%nx;r.m[(row>=ny-2)|(col==0)|(col==nx-1)]=trim
    r=bl(r,[('SOLIDIFY',dict(thickness=.55,offset=0))]);r.sm=75
    if lin is not None:# подкладка — грани, смотрящие вперёд
        fn=np.cross(r.v[r.f[:,1]]-r.v[r.f[:,0]],r.v[r.f[:,2]]-r.v[r.f[:,0]]);ok=(fn[:,2]>0);r.m=np.where(ok&(r.m==m),lin,r.m)
    return b.capew(r)
def robe(b,m,y0=31,y1=1.2,r1=15.5,trim=None,fr=34,open_=0,n=26,rx=9.6,rz=8.2,fold=1.0,hem=None):# подол — симуляция ткани на ногах
    ny=12;V=[];F=[];Mm=[]
    for j in range(ny):
        t=j/(ny-1)
        for i in range(n):a=i*2*math.pi/n;k=1+fold*.10*math.cos(a*7+1)*t;x=lerp_(rx,r1*1.02,t**.85)*k;z=lerp_(rz,r1*.95,t**.85)*k;V.append([math.sin(a)*x,y0-(y0-y1)*t,math.cos(a)*z+.4])
    for j in range(ny-1):
        for i in range(n):
            a=i*2*math.pi/n
            if open_ and abs((a+math.pi)%(2*math.pi)-math.pi)<open_:continue
            p,q_=j*n+i,j*n+(i+1)%n;F+=[(p,p+n,q_+n),(p,q_+n,q_)];mm=m
            if trim is not None and j>=ny-2:mm=trim
            Mm+=[mm,mm]
    q=M(V,F,np.array(Mm));pin=np.zeros(len(V));pin[:n]=1;pin[n:2*n]=.5;r=cloth(q,pin,b.solid(['hips','ulegL','ulegR','llegL','llegR','footL','footR'],900),fr,stiff=14)
    r.v[:,1]=np.maximum(r.v[:,1],.6);r=bl(r,[('SOLIDIFY',dict(thickness=.5,offset=0))]);r.sm=75;b.over=getattr(b,'over',[])+[r];return b.skirtw(r,y0-1,y1+4,.62)
def lerp_(a,b,t):return a+(b-a)*t
def hood(b,m,inn=BLK,pt=5,op=.95,k=1.0,mant=1,dark=0):# капюшон с мантией: проём сужается к макушке
    c=b.J['head']+[0,7.4,.2];R0=9.8*k;P=[];n=18;pr=[(R0*.66,-12),(R0*.86,-8.5),(R0*.98,-5),(R0*1.03,-1.5),(R0*1.03,2),(R0*.97,5),(R0*.86,7.6),(R0*.66,10),(R0*.38,11.6),(R0*.06,12.4)]
    V=[];F=[];edge=[]
    for r,y in pr:
        o=op*math.sqrt(max(0,1-((y+4.2)/10.2)**2)) if y<5.9 else 0
        for i in range(n+1):
            a=o+(2*math.pi-2*o)*i/n;rr=r*(1+.10*(-math.cos(a))*(y>0));z=math.cos(a)*rr*1.04-max(0,y-3)*pt*.10
            if y>4:z+=max(0,math.cos(a))*1.2
            V.append([math.sin(a)*rr,y-(max(0,-math.cos(a))*max(0,y-6)*pt*.05),z])
        if o>0:edge.append(len(V)-n-1)
    for j in range(len(pr)-1):
        for i in range(n):a=j*(n+1)+i;F+=[(a,a+1,a+n+2),(a,a+n+2,a+n+1)]
    e=edge[-1];F+=[(e,e+n+1,e+n)]
    q=bl(weld(M(V,F,m),2e-3),[('SOLIDIFY',dict(thickness=1.0,offset=1))]);q.sm=75;P.append(b.rig(q.mv(*c),'head'));V=np.array(V)
    L=[V[e] for e in edge];Rr=[V[e+n] for e in edge];top_=(L[-1]+Rr[-1])/2+[0,1.6,.4];P.append(b.rig(tube(np.array(L+[top_]+Rr[::-1])+c,.95,6,m),'head'))
    if dark:P.append(b.rig(sph(R0*.93,12,inn,8).sc(.95,1.02,.92).mv(*(c+[0,-.6,-1.0])),'head'))
    if mant:q=lathe([(13.0,-4.2),(12.2,-1.5),(9.2,1.8),(6.4,4.6)],18,m,(0,0),fold=lambda r,y,a:(r*(1+.05*math.cos(a*6)*(y<0)),y-abs(math.sin(a))*1.6*(y<1)));q.v[:,2]*=.80;q=bl(weld(q),[('SOLIDIFY',dict(thickness=.8,offset=1))]);q.sm=70;q.mv(0,46.2,-.3);P.append(b.rig(q,'chest'))
    return join(P)
def beard(b,m,L=12,w=1.):
    c=b.J['head']+[0,-3.2,7.4];q=lathe([(0,-L),(2.2*w,-L*.72),(4.4*w,-L*.36),(5.4*w,-1),(4.6*w,1.8),(2.8*w,2.6)],10,m,(0,1),fold=lambda r,y,a:(r*(1+.10*math.cos(a*5)),y)).sc(1,1,.66).rx(-.34);ms=[sph(1.7,7,m,4).sc(1.9,.75,.9).rz(-sg*.35).mv(sg*2.3,2.6,1.9) for sg in(1,-1)];return b.rig(join([q]+ms).mv(*c),'head')
def hair(b,m,off=1.1,yb=53,zf=2.2,n=300):return b.rig(b.shell(['head'],m,off,n,lambda v:(v[:,1]>60.5)|((v[:,1]>yb)&(v[:,2]<zf)),2),'head')
# ---- оружие: рукоять в нуле, лезвие вдоль +Z
def sword(L=30,w=2.3,gd=5.2,bm=ST,g=GO):return join([ext([(-w,0),(w,0),(w*.86,L*.82),(0,L),(-w*.86,L*.82)],1.2,bm,.45).rx(math.pi/2).ry(0).mv(0,0,2.6),cbox(.8,1.5,L*.72,.2,STD_).mv(0,0,2.6+L*.40),cbox(gd*2,1.9,1.9,.6,g).mv(0,0,2.0),sph(1.4,7,g,4).mv(gd,0,2.0),sph(1.4,7,g,4).mv(-gd,0,2.0),tube([[0,0,-5],[0,0,1.6]],.95,7,LED),sph(1.7,8,g,5).mv(0,0,-5.8)])
def shield_heater(m,em=None,rim=ST,w=8.6,h=21,bd=None):
    p=[(-w,h*.42),(0,h*.50),(w,h*.42),(w*.98,-h*.05),(w*.66,-h*.32),(0,-h*.55),(-w*.66,-h*.32),(-w*.98,-h*.05)];q=ext(p,1.5,rim,.5);i=[(x*.86,y*.88) for x,y in p];P=[q,ext(i,2.0,m,.3)];
    if em is not None:P+=[cbox(2.2,h*.72,2.7,.2,em).mv(0,0,0),cbox(w*1.5,2.4,2.7,.2,em).mv(0,h*.12,0)]
    return join(P)
def shield_round(r,m,em=GO,rim=STD_):return join([lathe([(r*.94,-.6),(r,0),(r,.9),(r*.90,1.2)],18,rim,(1,0)),lathe([(r*.90,1.0),(r*.5,1.9),(0,2.3)],18,m,(0,0)),lathe([(r*.28,1.9),(r*.22,3),(0,3.6)],10,em,(0,0))]).rx(math.pi/2)
def onarm(b,q,x=2.6,y=-5.5,z=1.0):# щит на левом предплечье, лицом наружу (+X)
    return b.at(q.ry(math.pi/2),'larmL',x,y,z)
def staff(top_,L=66,m=WO,r=1.1,bend=1.2):
    P=[tube([[math.sin(t*6)*bend*.5,math.cos(t*5)*bend*.4,-L*.42+t*L] for t in np.linspace(0,1,9)],[r*1.05]*8+[r*.9],7,m),tube([[0,0,-3],[0,0,3]],r*1.35,7,LED)];return join(P+[top_.mv(0,0,L*.58)])
def crystal(c,s=1,em=1):q=lathe([(0,-4*s),(2.2*s,-.6*s),(2.0*s,1.2*s),(0,5.4*s)],6,mat(c,0,.12,em),(0,0)).rx(math.pi/2);q.sm=5;return q
def claws(m,s=1,n=4):return join([tube([[math.cos(a)*1*s,math.sin(a)*1*s,-5*s],[math.cos(a)*3.4*s,math.sin(a)*3.4*s,-1*s],[math.cos(a)*2.9*s,math.sin(a)*2.9*s,3.6*s]],[1.0*s,.9*s,.3*s],5,m) for a in np.linspace(0,2*math.pi,n+1)[:-1]])
def feather(m,L=13,c=1):return tube([[0,0,0],[.6,L*.45,-1.6*c],[0,L*.85,-5*c],[0,L,-8.6*c]],[.5,1.7,1.5,.2],6,m,flat=.35)
def hold(b,q,side='R',y=-2.4,z=.4):return b.at(q,'hand'+side,0,y,z)
def finish(b,L,ao=.17):q=join(L);return build(q,ao,True,44)
def cloth_hat(b,prof,m,band_=None,by=0,bend=0,tilt=0,y=14.6,z=-.6,n=18,brim=None):# шляпа: профиль от полей к верху
    q=lathe(prof,n,m,(1,0))
    if bend:q.v[:,2]-=np.clip(q.v[:,1]-4,0,99)**1.45*bend;q.v[:,0]+=np.clip(q.v[:,1]-8,0,99)**1.3*bend*.35
    P=[q]
    if band_ is not None:r=np.interp(by,[p[1] for p in prof if 1],[p[0] for p in prof]);P.append(lathe([(r+.5,by-1.5),(r+.45,by+1.4)],n,band_,(0,0)))
    q=join(P).rx(tilt);q.sm=60;return b.at(q,'head',0,y,z)
