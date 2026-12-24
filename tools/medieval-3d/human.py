from kit import *
import json
from scipy.spatial import cKDTree
import scipy.sparse as sp
import os
MH=os.environ.get('MH','/home/claude/work/mh/makehuman/data/')# папка data из репозитория makehuman (CC0)
BONES=['hips','spine','chest','neck','head','uarmL','larmL','handL','uarmR','larmR','handR','ulegL','llegL','footL','ulegR','llegR','footR','cape1','cape2','cape3','xtra']
BI={b:i for i,b in enumerate(BONES)}
PAR=dict(hips=None,spine='hips',chest='spine',neck='chest',head='neck',uarmL='chest',larmL='uarmL',handL='larmL',uarmR='chest',larmR='uarmR',handR='larmR',ulegL='hips',llegL='ulegL',footL='llegL',ulegR='hips',llegR='ulegR',footR='llegR',cape1='chest',cape2='cape1',cape3='cape2',xtra='chest')
_V=[];_G={};_c=None
for l in open(MH+'3dobjs/base.obj'):
    if l[:2]=='v ':_V.append([float(x) for x in l.split()[1:4]])
    elif l[:2]=='g ':_c=l[2:].strip();_G.setdefault(_c,[])
    elif l[:2]=='f ':_G[_c].append([int(p.split('/')[0])-1 for p in l.split()[1:]])
_V=np.array(_V);_W=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
def tri(Q):return np.array([t for q in Q for t in((q[0],q[1],q[2]),)+(((q[0],q[2],q[3]),) if len(q)>3 else ())])
BF_=tri(_G['body']);EL,ER=tri(_G['helper-l-eye']),tri(_G['helper-r-eye']);_JF={k:sorted({i for f in v for i in f}) for k,v in _G.items() if k.startswith('joint')}
def _map(n):
    s=n[-1] if n[-2:] in('.L','.R') else '';b=n[:-2] if s else n
    if b in('root','pelvis','spine05'):return[('hips',1)]
    if b=='spine04':return[('hips',.4),('spine',.6)]
    if b=='spine03':return[('spine',1)]
    if b in('spine02',):return[('spine',.35),('chest',.65)]
    if b in('spine01','breast','clavicle'):return[('chest',1)]
    if b=='shoulder01':return[('chest',.35),('uarm'+s,.65)]
    if b.startswith('neck'):return[('neck',1)] if b!='neck03' else [('neck',.5),('head',.5)]
    if b.startswith('upperarm'):return[('uarm'+s,1)]
    if b.startswith('lowerarm'):return[('larm'+s,1)]
    if b.startswith(('wrist','metacarpal','finger')):return[('hand'+s,1)]
    if b.startswith('upperleg'):return[('uleg'+s,1)]
    if b.startswith('lowerleg'):return[('lleg'+s,1)]
    if b.startswith(('foot','toe')):return[('foot'+s,1)]
    return[('head',1)]
W0=np.zeros((len(_V),len(BONES)))
for n,L in _W.items():
    for b,k in _map(n):
        for i,w in L:W0[i,BI[b]]+=w*k
W0/=np.maximum(W0.sum(1,keepdims=True),1e-9)
def target(V,f,k):
    for l in open(MH+'targets/macrodetails/'+f+'.target'):
        if l[0]!='#' and l.strip():a=l.split();V[int(a[0])]+=np.array([float(x) for x in a[1:4]])*k
# целевые суставы (единицы карты); правая сторона — зеркально, персонаж смотрит на +Z
J0=dict(hips=(0,27,0),spine=(0,32.5,-.4),chest=(0,39,-.6),neck=(0,48.5,-.8),head=(0,51.2,.2),uarmL=(9.8,46,-.6),larmL=(12.6,36.4,-.9),handL=(13.6,27.4,.2),ulegL=(4.9,26.4,0),llegL=(5.7,15.2,.5),footL=(6.1,4.2,-.9))
SRC=dict(hips='pelvis',spine='spine-3',chest='spine-2',neck='neck',head='head',uarm='shoulder',larm='elbow',hand='hand',uleg='upper-leg',lleg='knee',foot='ankle')
def rotv(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b
    if c>.99999:return np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
class Body:
    def __init__(s,sex='male',mus='averagemuscle',wt='averageweight',J=None,hs=1.92,torso=(1.36,1.42),arm=1.62,leg=1.42,age='young',S=4.32,belly=0,foot=1.35,neck=1.6,head=(1,1,1)):
        V=_V.copy();target(V,'caucasian-%s-%s'%(sex,age),1);target(V,'universal-%s-%s-%s-%s'%(sex,age,mus,wt),1);j={}
        for b,n in SRC.items():
            for sd in(('L','R') if b in('uarm','larm','hand','uleg','lleg','foot') else ('',)):
                k='joint-'+({'L':'l-','R':'r-','':''}[sd])+n
                if k not in _JF:k='joint-spine-2'
                j[b+sd]=V[_JF[k]].mean(0)
        T={k:np.array(v,float) for k,v in {**J0,**(J or {})}.items()}
        for k in list(T):
            if k[-1]=='L':T[k[:-1]+'R']=T[k]*[-1,1,1]
        s.J=T;s.j=j;ch=dict(hips='spine',spine='chest',chest='neck',neck='head',uarmL='larmL',larmL='handL',uarmR='larmR',larmR='handR',ulegL='llegL',llegL='footL',ulegR='llegR',llegR='footR');out=np.zeros_like(V)
        for b in BONES[:17]:
            P=V-j[b]
            if b in ch:
                a=j[ch[b]]-j[b];t=T[ch[b]]-T[b]
                if b in('hips','spine','chest'):a=np.array([0,a[1],0]);t2=np.array([0,t[1],0]);R=np.eye(3);al=t2[1]/a[1];Q=P*np.array([S*torso[0],al,S*torso[1]])
                else:
                    R=rotv(a,t);u=a/np.linalg.norm(a);al=np.linalg.norm(t)/np.linalg.norm(a);ac=S*(arm if 'arm' in b else leg if 'leg' in b else neck);d=(P@u)[:,None]*u;Q=((P-d)*ac+d*al)@R.T
            elif b=='head':Q=P*S*hs*np.array(head)
            elif b.startswith('foot'):Q=P*S*foot
            else:Q=(P*S*1.5)@rotv(np.array([.45*(1 if b[-1]=='L' else -1),-.6,.3]),np.array([0,-1,0])).T
            out+=W0[:,BI[b]][:,None]*(Q+T[b])
        lo=out[np.unique(BF_)][:,1].min();out[:,1]-=lo*np.clip(1-(out[:,1]-lo)/6,0,1)
        if belly:c=np.array([0,33,2.]);d=out-c;k=np.exp(-((d[:,0]/11)**2+(d[:,1]/8)**2));k*=W0[:,[BI['hips'],BI['spine'],BI['chest']]].sum(1);out[:,2]+=k*belly*(d[:,2]>-2);out[:,0]*=1+k*belly*.05
        s.v=out;s.w=W0;s.dom=W0.argmax(1);s.f=BF_;s.kd=None
        n=np.zeros_like(out);fn=np.cross(out[BF_[:,1]]-out[BF_[:,0]],out[BF_[:,2]]-out[BF_[:,0]])
        for i in range(3):np.add.at(n,BF_[:,i],fn)
        s.n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);s.use=np.unique(BF_)
        s.bones=[(b,PAR[b],tuple(s.pos(b))) for b in BONES]
    def pos(s,b):
        if b in s.J:return s.J[b]
        return dict(cape1=s.J['chest']+[0,7,-6],cape2=s.J['chest']+[0,-5,-8],cape3=s.J['chest']+[0,-17,-9],xtra=s.J['chest'])[b]
    def wof(s,P,bones=None,k=4):# веса по ближайшим точкам тела
        U=s.use if bones is None else np.array([i for i in s.use if BONES[s.dom[i]] in bones]);t=cKDTree(s.v[U]);d,i=t.query(P,k=k);q=1/(d+.05)**2;return (s.w[U[i]]*q[...,None]).sum(1)/q.sum(1,keepdims=True)
    def shell(s,bones,m,off=.6,n=400,cond=None,smooth=2,thick=0,offn=None):# одежда: область тела, раздутая по нормали
        S_=set(BI[b] for b in bones);ok=np.array([d in S_ for d in s.dom])
        if cond is not None:ok&=cond(s.v)
        f=s.f[ok[s.f].all(1)];u,inv=np.unique(f,return_inverse=True);f=inv.reshape(-1,3);v=s.v[u].copy();nn=s.n[u].copy();N=len(u);E=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(N,N)).tocsr();A.data[:]=1;dg=np.maximum(np.asarray(A.sum(1)).ravel(),1)
        for _ in range(smooth):v=.5*v+.5*(A@v)/dg[:,None];nn=(A@nn)/dg[:,None]
        nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);v=v+nn*(off if offn is None else offn(v)[:,None]);q=M(v,f,m)
        if n and len(f)>n:q=deci(q,n/len(f))
        q.w=s.wof(q.v,None);q.sm=70;return q
    def head(s,skin,n=640,cond=None):
        q=s.shell(['head','neck'],skin,0,n,cond,0);q.sm=80;return q
    def eyes(s,iris='#3a2a18',white='#f6f2ea',k=1.42,glow=0):
        P=[]
        for F,sg in((EL,1),(ER,-1)):
            c=s.v[np.unique(F)].mean(0);r=np.ptp(s.v[np.unique(F)][:,1])/2*k
            if glow:P.append(sph(r*1.02,10,mat(iris,0,.4,glow)).mv(*c))
            else:P+=[sph(r,10,mat(white,0,.35)).mv(*c),sph(r*.62,9,mat(iris,0,.3)).sc(1,1.15,.6).mv(c[0]-sg*r*.10,c[1],c[2]+r*.62),sph(r*.2,5,mat('#ffffff',0,.3,.3),4).mv(c[0]+r*.16,c[1]+r*.3,c[2]+r*.98)]
        return s.rig(join(P),'head')
    def eyec(s):return s.v[np.unique(EL)].mean(0),s.v[np.unique(ER)].mean(0),np.ptp(s.v[np.unique(EL)][:,1])/2
    def brows(s,c,w=1,a=.12):
        P=[]
        for e,sg in((s.eyec()[0],1),(s.eyec()[1],-1)):r=s.eyec()[2];P.append(cbox(r*2.3*w,r*.55,r*.7,.12,mat(c,0,.9)).rz(-sg*a).mv(e[0]+sg*r*.12,e[1]+r*1.55,e[2]+r*.75))
        return s.rig(join(P),'head')
    def fist(s,side,skin,r=2.5):
        p=s.J['hand'+side];sg=1 if side=='L' else -1;q=join([cbox(4.0*r/2.5,4.4*r/2.5,4.6*r/2.5,1.1,skin).mv(0,-2.2,.3),cbox(1.6,2.6,2,.6,skin).mv(-sg*1.7,-1.2,2.0)]).mv(*p);q=subd(q,1);q.sm=70;return s.rig(q,'hand'+side)
    def rig(s,q,b,b2=None,f=None):# жёсткая привязка к кости, f(v) — доля второй кости
        w=np.zeros((len(q.v),len(BONES)));w[:,BI[b]]=1
        if b2:k=np.clip(f(q.v),0,1);w[:,BI[b]]=1-k;w[:,BI[b2]]=k
        q.w=w;return q
    def at(s,q,b,x=0,y=0,z=0):p=s.J[b] if b in s.J else s.pos(b);q.mv(p[0]+x,p[1]+y,p[2]+z);return s.rig(q,b)
    def skirtw(s,q,y0,y1,k=.75):# юбка: верх за тазом, низ — за ногами
        v=q.v;t=np.clip((y0-v[:,1])/(y0-y1),0,1)**1.1*k;sd=np.clip(v[:,0]/7*.5+.5,0,1);w=np.zeros((len(v),len(BONES)));w[:,BI['hips']]=1-t;lo=np.clip((s.J['llegL'][1]+3-v[:,1])/8,0,1)*.55
        for S_,q_ in(('L',sd),('R',1-sd)):w[:,BI['uleg'+S_]]+=t*q_*(1-lo);w[:,BI['lleg'+S_]]+=t*q_*lo
        q.w=w;return q
    def capew(s,q):
        v=q.v;y=v[:,1];w=np.zeros((len(v),len(BONES)));a,b,c=s.pos('cape1')[1]-3,s.pos('cape2')[1],s.pos('cape3')[1];t1=sst(a+3,a-5,y);t2=sst(b+3,b-6,y);t3=sst(c+3,c-6,y);w[:,BI['chest']]=1-t1;w[:,BI['cape1']]=t1*(1-t2);w[:,BI['cape2']]=t1*t2*(1-t3);w[:,BI['cape3']]=t1*t2*t3;q.w=w;return q
    def solid(s,bones,n=1500):# тело как препятствие для ткани
        return s.shell(bones,0,.5,n,None,1)
def sst(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def cloth(q,pin,col=None,fr=45,k=40.,stiff=8,mass=.25,wind=None,thick=.012,selfc=False):# симуляция ткани в Blender: pin — вес закрепления 0..1
    sc=bpy.context.scene;sc.gravity=(0,-9.81,0);a=q.cp();a.v=a.v/k;ob=tobl(a,'cl');vg=ob.vertex_groups.new(name='pin')
    for i,p in enumerate(pin):
        if p>0:vg.add([i],float(p),'REPLACE')
    md=ob.modifiers.new('c','CLOTH');st=md.settings;st.quality=6;st.mass=mass;st.tension_stiffness=stiff*4;st.compression_stiffness=stiff*4;st.shear_stiffness=stiff;st.bending_stiffness=.35;st.air_damping=2;st.vertex_group_mass='pin';md.collision_settings.use_collision=col is not None;md.collision_settings.distance_min=thick;md.collision_settings.use_self_collision=selfc
    cb=None
    if col is not None:
        c=col.cp();c.v=c.v/k;cb=tobl(c,'co');cm=cb.modifiers.new('k','COLLISION');cb.collision.thickness_outer=thick;cb.collision.cloth_friction=8
    md.point_cache.frame_start=1;md.point_cache.frame_end=fr+1
    for f in range(1,fr+1):sc.frame_set(f)
    r=frombl(ob);r.v=r.v*k;rm(ob)
    if cb:rm(cb)
    sc.frame_set(1)
    if not np.isfinite(r.v).all() or np.abs(r.v-q.v).max()>120:print('  ткань разлетелась — беру исходную форму');return q
    r.sm=75;return r
