import numpy as np, cairocffi as cairo, cv2
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
N=512
rng=np.random.default_rng(7)
def tnoise(n,oct=5,seed=0,per=4,p=.55):
    assert n%per==0,per
    r=np.random.default_rng(seed);out=np.zeros((n,n),np.float32);a=1;t=0
    for o in range(oct):
        k=per*2**o
        if k>n//2:break
        g=r.random((k,k)).astype(np.float32)
        g=np.pad(g,2,mode='wrap')
        s=n//k
        im=cv2.resize(g,((k+4)*s,(k+4)*s),interpolation=cv2.INTER_CUBIC)[2*s:2*s+n,2*s:2*s+n]
        # сдвиг на полпикселя сохраняет бесшовность
        out+=im*a;t+=a;a*=p
    out/=t;return (out-out.min())/(out.max()-out.min())
def lerp(a,b,t):return a+(b-a)*t
def C(h):h=h.lstrip('#');return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)/255
def grad(n,stops):
    xs=[s[0] for s in stops];cs=np.array([C(s[1]) for s in stops])
    return np.stack([np.interp(n,xs,cs[:,i]) for i in range(3)],-1).astype(np.float32)
def surf(img=None):
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,N,N);c=cairo.Context(s)
    if img is not None:
        a=np.frombuffer(s.get_data(),np.uint8).reshape(N,N,4);im=np.clip(img*255,0,255).astype(np.uint8)
        a[...,0]=im[...,2];a[...,1]=im[...,1];a[...,2]=im[...,0];a[...,3]=255;s.mark_dirty()
    return s,c
def arr(s):
    a=np.frombuffer(s.get_data(),np.uint8).reshape(N,N,4).astype(np.float32)/255;return a[...,[2,1,0]].copy()
def wrap(x,y,m,f):
    for ox in ((0,) if m<x<N-m else (0,N,-N)):
        for oy in ((0,) if m<y<N-m else (0,N,-N)):f(x+ox,y+oy)
def voro(k,seed,relax=2,jit=1):
    r=np.random.default_rng(seed);pts=r.random((k,2))*N
    yy,xx=np.mgrid[0:N,0:N];q=np.stack([xx.ravel(),yy.ravel()],1)+.5
    for it in range(relax+1):
        P=np.concatenate([pts+np.array([ox,oy]) for ox in (-N,0,N) for oy in (-N,0,N)]);t=cKDTree(P);d,i=t.query(q,k=3)
        id_=i[:,0]%k
        if it<relax:
            off=q-(P[i[:,0]]-pts[id_]);pts=np.stack([np.bincount(id_,off[:,0],k)/np.maximum(1,np.bincount(id_,minlength=k)),np.bincount(id_,off[:,1],k)/np.maximum(1,np.bincount(id_,minlength=k))],1)%N
    a=P[i[:,0]];b=P[i[:,1]];m=(a+b)/2;nrm=(b-a)/np.linalg.norm(b-a,axis=1,keepdims=True);e1=((m-q)*nrm).sum(1)
    b=P[i[:,2]];m=(a+b)/2;nrm=(b-a)/np.linalg.norm(b-a,axis=1,keepdims=True);e2=((m-q)*nrm).sum(1)
    rel=q-a
    return id_.reshape(N,N),np.minimum(e1,e2).reshape(N,N),rel.reshape(N,N,2)
def normal(h,s):
    h=h.astype(np.float32);gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
    l=np.sqrt(gx*gx+gy*gy+1);return np.stack([-gx/l*.5+.5,-gy/l*.5+.5],-1)
OUT=[]
def done(col,h,s,name):
    h=(h-h.min())/(h.max()-h.min());n=normal(gaussian_filter(h,.7,mode='wrap'),s)
    OUT.append((np.clip(col,0,1),np.dstack([n[...,0],n[...,1],h])));cv2.imwrite(name+'.jpg',(np.clip(col,0,1)[...,::-1]*255).astype(np.uint8),[1,92])
# трава / лесная подстилка — мазки кистью
def blades(base,pal,cnt,ln,seed,hbase,wd=1.5):
    r=np.random.default_rng(seed);s,c=surf(base);hs,hc=surf(np.repeat(hbase[...,None],3,2));zone=tnoise(N,3,seed+5,4);c.set_line_cap(1);hc.set_line_cap(1)
    for i in range(cnt):
        x,y=r.random(2)*N;z=zone[int(y),int(x)];k=i/cnt;col=C(pal[min(len(pal)-1,int((z*.7+r.random()*.3)*len(pal)))])*(.62+.5*k+r.random()*.1)
        L=ln*(.6+r.random()*.8);a=-np.pi/2+r.normal()*.75;bx=(r.random()-.5)*L*.8;ex,ey=np.cos(a)*L,np.sin(a)*L;w=wd*(.7+r.random()*.9)
        def f(X,Y):
            for cc,clr in ((c,col),(hc,np.full(3,.25+.7*k))):
                cc.set_source_rgb(*np.clip(clr,0,1));cc.move_to(X-w*.5,Y);cc.curve_to(X-w*.4+bx*.4,Y+ey*.5,X+bx*.6,Y+ey*.8,X+ex,Y+ey);cc.curve_to(X+w+bx*.6,Y+ey*.8,X+w*.8+bx*.4,Y+ey*.5,X+w*.5,Y);cc.fill()
        wrap(x,y,30,f)
    return arr(s),arr(hs)[...,0]
n=tnoise(N,5,1,4)
g,h=blades(grad(n,[(0,'#2f5a1e'),(.5,'#3f7527'),(1,'#5a9233')]),['#3a6f22','#4a8529','#5b9a30','#74ae3a','#8fbf47'],15000,17,2,n*.2)
g=g*(.86+.28*tnoise(N,4,31,2)[...,None]);done(g,h,3.2,'grass')
# тропа
n=tnoise(N,6,3,4);n2=tnoise(N,6,4,8);b=grad(n,[(0,'#7f5c36'),(.45,'#a27a49'),(.75,'#b98f58'),(1,'#caa36a')])*(.88+.24*n2[...,None]);h=n*.45+n2*.3
s,c=surf(b);hs,hc=surf(np.repeat(h[...,None],3,2));r=np.random.default_rng(5)
for i in range(420):
    x,y=r.random(2)*N;R=2+r.random()**3*8;an=r.random()*3;col=C(['#8d7a62','#a8957a','#7b6a55','#c0ab8a'][r.integers(4)])
    def f(X,Y):
        for cc,m in ((c,0),(hc,1)):
            for dx,dy,rr,cl in ((1.4,1.8,1.05,np.array([.25,.17,.1])if not m else np.full(3,.2)),(0,0,1,col*.8 if not m else np.full(3,.7)),(-.18*R,-.22*R,.62,np.minimum(1,col*1.18)if not m else np.full(3,.95))):
                cc.save();cc.translate(X+dx,Y+dy);cc.rotate(an);cc.scale(1,.72);cc.arc(0,0,max(.6,R*rr),0,6.3);cc.restore();cc.set_source_rgba(*cl,.95 if rr==1 else .7);cc.fill()
    wrap(x,y,16,f)
for i in range(120):
    x,y=r.random(2)*N;L=20+r.random()*50;a=r.random()*6.3
    pts=[(0,0)]
    for k in range(6):a+=r.normal()*.5;pts.append((pts[-1][0]+np.cos(a)*L/6,pts[-1][1]+np.sin(a)*L/6))
    def f(X,Y):
        for cc in (c,hc):
            cc.set_source_rgba(.24,.15,.08,.35);cc.set_line_width(1.2);cc.move_to(X,Y);[cc.line_to(X+p,Y+q) for p,q in pts[1:]];cc.stroke()
    wrap(x,y,60,f)
done(arr(s),gaussian_filter(arr(hs)[...,0],.8,mode='wrap'),3.4,'dirt')
# лесная подстилка: мох, хвоя, листья
n=tnoise(N,5,6,4);g,h=blades(grad(n,[(0,'#1d3216'),(.5,'#2c4a1d'),(1,'#4a4a22')]),['#27461b','#335a22','#3f6b28','#5a5a2a','#6b5228'],9000,12,8,n*.3,1.2)
s,c=surf(g);hs,hc=surf(np.repeat(h[...,None],3,2));r=np.random.default_rng(9)
for i in range(520):
    x,y=r.random(2)*N;a=r.random()*6.3;R=2.5+r.random()*3.5;col=C(['#8a5a26','#a56f2c','#6d4a22','#7a7a30','#4f7d2c'][r.integers(5)])*(.75+r.random()*.4)
    def f(X,Y):
        for cc,m in ((c,0),(hc,1)):
            cc.save();cc.translate(X+1,Y+1.4);cc.rotate(a);cc.scale(1,.5);cc.arc(0,0,R,0,6.3);cc.restore();cc.set_source_rgba(0,0,0,.45);cc.fill()
            cc.save();cc.translate(X,Y);cc.rotate(a);cc.scale(1,.5);cc.arc(0,0,R,0,6.3);cc.restore();cc.set_source_rgb(*(np.full(3,.85) if m else np.minimum(1,col)));cc.fill()
    wrap(x,y,10,f)
done(arr(s),arr(hs)[...,0],3,'forest')
# камни: мостовая
def stones(k,seed,gap,pal,mort,soft,var=.16,flat=.5):
    id_,e,rel=voro(k,seed,3);r=np.random.default_rng(seed+1);w=tnoise(N,4,seed+2,8);e=e+(w-.5)*5
    prof=np.clip((e-gap)/soft,0,1);prof=1-(1-prof)**2;fine=tnoise(N,6,seed+3,16)
    base=np.array([C(p) for p in pal])[r.integers(len(pal),size=k)]*(1-var+2*var*r.random((k,1)));tilt=r.normal(size=(k,2))*.012
    col=base[id_]*(.84+.32*fine[...,None]);t=(rel*tilt[id_]).sum(-1);h=prof*(.8+.2*r.random(k)[id_])+t*prof*flat+fine*.12*prof
    gx=(np.roll(h,-2,1)-np.roll(h,2,1));gy=(np.roll(h,-2,0)-np.roll(h,2,0));lit=np.clip((gx+gy)*.9,-.35,.4)
    col=col*(1+lit[...,None])*(1+t[...,None]*.5);m=grad(tnoise(N,5,seed+4,8),mort);a=np.clip((e-gap+1.5)/3,0,1)[...,None]
    col=lerp(m*(.7+.6*fine[...,None]),col,a)*(.62+.38*np.clip(prof*1.5,0,1)[...,None]);return col,h
c1,h1=stones(120,11,2.2,['#9a968c','#8b8d92','#a89f8e','#7f858e','#b0a897'],[(0,'#3a4a24'),(1,'#5a5238')],9);done(c1,h1,3.6,'cobble')
# дно реки: песок с галькой
c2,h2=stones(420,17,2.6,['#b9a477','#a89a7c','#8f8c80','#c9b78c','#7f8a86'],[(0,'#b89a62'),(1,'#d0b57c')],5,.12);n=tnoise(N,5,18,4)
m=np.clip((n-.42)*5,0,1)[...,None];sand=grad(tnoise(N,6,19,8),[(0,'#b8995f'),(1,'#dcc48d')]);c2=lerp(sand,c2,m);h2=lerp(tnoise(N,5,20,16)*.25+.2,h2,m[...,0]);done(c2,h2,2.6,'sand')
# скала
id_,e,rel=voro(46,23,1);r=np.random.default_rng(24);w1=tnoise(N,6,25,4);w2=tnoise(N,6,26,8)
til=r.normal(size=(46,2))*.02;pl=(rel*til[id_]).sum(-1)+r.random(46)[id_]*.6;h=pl+np.clip((e+(w1-.5)*14)/10,0,1)*.5+w2*.35
gx=(np.roll(h,-2,1)-np.roll(h,2,1));gy=(np.roll(h,-2,0)-np.roll(h,2,0));lit=np.clip((gx+gy)*.7,-.4,.45)
col=grad(np.clip(w1*.6+w2*.4,0,1),[(0,'#5a554f'),(.5,'#7d766c'),(1,'#a49b8c')])*(.85+.3*r.random((46,1))[id_])*(1+lit[...,None]);crack=np.clip((e+(w1-.5)*14)/5,0,1);col*=(.5+.5*crack)[...,None]
mo=np.clip((tnoise(N,5,27,4)-.62)*6,0,1)[...,None];col=lerp(col,grad(w2,[(0,'#3d5a22'),(1,'#6d8a38')]),mo*.7);done(col,h,3.2,'rock')
A=np.vstack([o[0] for o in OUT]);B=np.vstack([o[1] for o in OUT])
cv2.imwrite('ta.webp',(A[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86]);cv2.imwrite('tn.webp',(B[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
# волны
w=tnoise(N,5,41,4);n=normal(gaussian_filter(w,2,mode='wrap'),18);f=tnoise(N,6,43,8);id_,e,rel=voro(90,44,2);foam=np.clip(1-(e+(f-.5)*10)/7,0,1)
W=np.dstack([n[...,0],n[...,1],foam]);cv2.imwrite('tw.webp',(W[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
S=np.vstack([np.hstack([o[0] for o in OUT[:3]]),np.hstack([o[0] for o in OUT[3:]])]);cv2.imwrite('sheet.jpg',(S[...,::-1]*255).astype(np.uint8),[1,88])
