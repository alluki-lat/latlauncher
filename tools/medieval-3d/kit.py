import bpy,numpy as np,struct,json,math
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
RN=np.random.default_rng(1)
def seed(s):
    global RN;RN=np.random.default_rng(s)
def rnd(a=0,b=1):return a+(b-a)*RN.random()
def hx(h):h=h.lstrip('#');return np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255
PAL={}
def mat(c,metal=0,rough=.85,em=0,team=0):# id материала
    k=(tuple(np.round(hx(c) if isinstance(c,str) else np.array(c),4)),metal,rough,em,team)
    if k not in PAL:PAL[k]=len(PAL)
    return PAL[k]
class M:# сетка: v вершины, f треугольники, m материал грани, t оттенок грани, w веса вершин по костям
    def __init__(s,v,f,m=0,t=None,w=None):
        s.v=np.asarray(v,np.float64).reshape(-1,3);s.f=np.asarray(f,np.int64).reshape(-1,3);n=len(s.f);s.m=np.full(n,m) if np.isscalar(m) else np.asarray(m);s.t=np.ones((n,3)) if t is None else t;s.w=w;s.sm=None;s.on=None
    def cp(s):r=M(s.v.copy(),s.f.copy(),s.m.copy(),s.t.copy(),None if s.w is None else s.w.copy());r.sm=s.sm;r.on=None if s.on is None else s.on.copy();return r
    def mv(s,x=0,y=0,z=0):s.v=s.v+np.array([x,y,z]);return s
    def sc(s,x=1,y=None,z=None):
        y=x if y is None else y;z=x if z is None else z;s.v=s.v*np.array([x,y,z])
        if x*y*z<0:s.f=s.f[:,::-1]
        return s
    def rx(s,a):c,q=math.cos(a),math.sin(a);s.v=s.v@np.array([[1,0,0],[0,c,q],[0,-q,c]]);return s
    def ry(s,a):c,q=math.cos(a),math.sin(a);s.v=s.v@np.array([[c,0,-q],[0,1,0],[q,0,c]]);return s
    def rz(s,a):c,q=math.cos(a),math.sin(a);s.v=s.v@np.array([[c,q,0],[-q,c,0],[0,0,1]]);return s
    def tint(s,j=.08,hue=.02):k=1+(RN.random()-.5)*2*j;s.t=s.t*(k*(1+(RN.random(3)-.5)*2*hue));return s
    def bone(s,b,nb=None):s.b=b;return s
    def fn(s,g):s.v=np.array(g(s.v));return s
def join(L):
    L=[a for a in L if a is not None and len(a.f)];o=0;V=[];F=[];Mm=[];T=[];W=[];hw=any(a.w is not None for a in L);S=[]
    for a in L:
        V.append(a.v);F.append(a.f+o);Mm.append(a.m);T.append(a.t);o+=len(a.v);S.append(np.full(len(a.f),a.sm if a.sm is not None else 40.))
        if hw:W.append(a.w)
    r=M(np.vstack(V),np.vstack(F),np.concatenate(Mm),np.vstack(T),np.vstack(W) if hw else None);r.sma=np.concatenate([a.sma if hasattr(a,'sma') else np.full(len(a.f),a.sm if a.sm is not None else 40.) for a in L]);
    if any(a.on is not None for a in L):r.on=np.vstack([a.on if a.on is not None else np.full((len(a.f),3,3),np.nan) for a in L])
    return r
def cbox(w,h,d,b=.0,m=0):# брусок со снятой фаской, центр в нуле
    if b<=0:
        x,y,z=w/2,h/2,d/2;v=[[sx*x,sy*y,sz*z] for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
        q=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];return M(v,[t for a,b_,c,e in q for t in((a,b_,c),(a,c,e))],m)
    X=np.array([w,h,d])/2;b=min(b,*(X*.95));v=[];ix={}
    for s in np.ndindex(2,2,2):
        sg=np.array(s)*2-1
        for a in range(3):
            p=sg*(X-b);p[a]=sg[a]*X[a];ix[(s,a)]=len(v);v.append(p)
    f=[];v=np.array(v)
    def poly(I):
        P=v[I];n=np.cross(P[1]-P[0],P[2]-P[0])
        if n@P.mean(0)<0:I=I[::-1]
        for k in range(1,len(I)-1):f.append((I[0],I[k],I[k+1]))
    for a in range(3):
        o=[i for i in range(3) if i!=a]
        for s in(0,1):
            I=[]
            for p,q in((0,0),(0,1),(1,1),(1,0)):
                c=[0]*3;c[a]=s;c[o[0]]=p;c[o[1]]=q;I.append(ix[(tuple(c),a)])
            poly(I)
        for p in(0,1):
            for q in(0,1):
                c0=[0]*3;c1=[0]*3;c0[a]=0;c1[a]=1
                for c in(c0,c1):c[o[0]]=p;c[o[1]]=q
                poly([ix[(tuple(c0),o[0])],ix[(tuple(c0),o[1])],ix[(tuple(c1),o[1])],ix[(tuple(c1),o[0])]])
    for s in np.ndindex(2,2,2):poly([ix[(s,a)] for a in range(3)])
    return M(v,f,m)
def lathe(P,n=16,m=0,cap=(1,1),a0=0,a1=2*math.pi,fold=None):# P: [(r,y)] снизу вверх
    P=np.array(P,float);full=abs(a1-a0-2*math.pi)<1e-6;k=n if full else n+1;v=[];f=[]
    for j,(r,y) in enumerate(P):
        for i in range(k):
            a=a0+(a1-a0)*i/n;rr,yy=(r,y) if fold is None else fold(r,y,a);v.append([math.sin(a)*rr,yy,math.cos(a)*rr])
    for j in range(len(P)-1):
        for i in range(n):
            a=j*k+i;b=j*k+(i+1)%k;c=a+k;d=b+k;f+=[(a,b,d),(a,d,c)]
    if full:
        for e,j in((0,0),(1,len(P)-1)):
            if cap[e] and P[j,0]>1e-6:
                o=len(v);v.append(np.mean([v[j*k+i] for i in range(k)],0))
                for i in range(n):f.append((j*k+(i+1)%k,j*k+i,o) if e==0 else (j*k+i,j*k+(i+1)%k,o))
    return M(v,f,m)
def cyl(r0,r1,h,n=12,m=0,b=0):
    P=[(r0,0),(r1,h)] if b<=0 else [(r0-b,0),(r0,b),(r1,h-b),(r1-b,h)];return lathe(P,n,m)
def sph(r,n=12,m=0,k=None):
    k=k or max(4,n//2);return lathe([(r*math.sin(math.pi*j/k),-r*math.cos(math.pi*j/k)) for j in range(k+1)],n,m,(0,0))
def tube(P,R,n=8,m=0,cap=(1,1),flat=1,up=None):# труба по точкам
    P=np.array(P,float);R=np.full(len(P),R) if np.isscalar(R) else np.array(R,float);v=[];f=[];T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9;u=np.array([0,1.,0]) if up is None else np.array(up,float)
    if abs(T[0]@u)>.9 and up is None:u=np.array([0,0,1.])
    for j in range(len(P)):
        x=np.cross(u,T[j]);x/=np.linalg.norm(x)+1e-9;y=np.cross(T[j],x);u=y
        for i in range(n):a=2*math.pi*i/n;v.append(P[j]+(x*math.cos(a)+y*math.sin(a)*flat)*R[j])
    for j in range(len(P)-1):
        for i in range(n):a=j*n+i;b=j*n+(i+1)%n;f+=[(a,b,b+n),(a,b+n,a+n)]
    for e,j in((0,0),(1,len(P)-1)):
        if cap[e]:
            o=len(v);v.append(P[j])
            for i in range(n):f.append((j*n+(i+1)%n,j*n+i,o) if e==0 else (j*n+i,j*n+(i+1)%n,o))
    return M(v,f,m)
def ext(poly,d,m=0,b=0):# выдавливание контура (x,y) по z, b — фаска
    P=np.array(poly,float);ar=.5*np.sum(P[:,0]*np.roll(P[:,1],-1)-np.roll(P[:,0],-1)*P[:,1])
    if ar<0:P=P[::-1]
    n=len(P);A=np.roll(P,1,0);B=np.roll(P,-1,0);e1=P-A;e2=B-P;n1=np.stack([e1[:,1],-e1[:,0]],1);n2=np.stack([e2[:,1],-e2[:,0]],1);n1/=np.linalg.norm(n1,axis=1,keepdims=True)+1e-9;n2/=np.linalg.norm(n2,axis=1,keepdims=True)+1e-9
    N_=n1+n2;N_/=np.maximum(.35,(N_*n1).sum(1,keepdims=True));Q=P-N_*b
    L=[(Q,d/2),(P,d/2-b),(P,-d/2+b),(Q,-d/2)] if b>0 else [(P,d/2),(P,-d/2)];v=np.vstack([np.c_[q,np.full(n,z)] for q,z in L]);f=[]
    for j in range(len(L)-1):
        for i in range(n):a=j*n+i;c=j*n+(i+1)%n;f+=[(a,a+n,c+n),(a,c+n,c)]
    tr=earclip(L[0][0]);o=(len(L)-1)*n
    f+=[(a,b_,c) for a,b_,c in tr]+[(c+o,b_+o,a+o) for a,b_,c in tr];return M(v,f,m)
def earclip(P):
    I=list(range(len(P)));T=[];cr=lambda a,b,c:(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);g=0
    while len(I)>3 and g<5000:
        g+=1;ok=False
        for k in range(len(I)):
            a,b,c=I[k-1],I[k],I[(k+1)%len(I)]
            if cr(P[a],P[b],P[c])<=1e-12:continue
            if any(cr(P[a],P[b],P[p])>=-1e-12 and cr(P[b],P[c],P[p])>=-1e-12 and cr(P[c],P[a],P[p])>=-1e-12 for p in I if p not in(a,b,c)):continue
            T.append((a,b,c));I.pop(k);ok=True;break
        if not ok:I.pop(0)
    if len(I)==3:T.append(tuple(I))
    return T
def sheet(g,m=0,th=0):# сетка точек (n,k,3) → двусторонняя ткань толщиной th
    g=np.array(g,float);n,k,_=g.shape;v=g.reshape(-1,3);f=[]
    for j in range(n-1):
        for i in range(k-1):a=j*k+i;f+=[(a,a+1,a+k+1),(a,a+k+1,a+k)]
    r=M(v,f,m)
    if th>0:
        r=bl(r,[('SOLIDIFY',dict(thickness=th,offset=0))])
    return r
# ---- Blender
def tobl(q,name='o'):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(p) for p in q.v],[],[tuple(int(i) for i in t) for t in q.f]);me.update();ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob)
    a=me.attributes.new('mid','INT','FACE');a.data.foreach_set('value',q.m.astype(np.int32))
    for i in range(3):a=me.attributes.new('t%d'%i,'FLOAT','FACE');a.data.foreach_set('value',q.t[:,i].astype(np.float32))
    return ob
def frombl(ob):
    dg=bpy.context.evaluated_depsgraph_get();dg.update();e=ob.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();n=len(me.vertices);v=np.empty(n*3,np.float32);me.vertices.foreach_get('co',v);k=len(me.loop_triangles);f=np.empty(k*3,np.int32);me.loop_triangles.foreach_get('vertices',f);p=np.empty(k,np.int32);me.loop_triangles.foreach_get('polygon_index',p)
    np_=len(me.polygons)
    def ga(nm,ty,df):
        a=me.attributes.get(nm)
        if a is None or a.domain!='FACE':return np.full(np_,df)
        r=np.empty(np_,ty);a.data.foreach_get('value',r);return r
    mid=ga('mid',np.int32,0);t=np.stack([ga('t%d'%i,np.float32,1.) for i in range(3)],1);r=M(v.reshape(-1,3),f.reshape(-1,3),mid[p],t[p]);e.to_mesh_clear();return r
def rm(ob):me=ob.data;bpy.data.objects.remove(ob);bpy.data.meshes.remove(me)
def bl(q,mods):
    ob=tobl(q)
    for i,(ty,kw) in enumerate(mods):
        md=ob.modifiers.new('m%d'%i,ty)
        for k,x in kw.items():setattr(md,k,x)
    r=frombl(ob);rm(ob);r.sm=q.sm;return r
def weld(q,d=1e-4):
    k=np.round(q.v/d).astype(np.int64);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();r=q.cp();r.v=q.v[i];r.w=None if q.w is None else q.w[i];r.f=inv[q.f];ok=(r.f[:,0]!=r.f[:,1])&(r.f[:,1]!=r.f[:,2])&(r.f[:,0]!=r.f[:,2]);r.f=r.f[ok];r.m=r.m[ok];r.t=r.t[ok];return r
def subd(q,l=1):return bl(weld(q),[('SUBSURF',dict(levels=l,render_levels=l))])
def bev(q,w,s=1,ang=35):return bl(weld(q),[('BEVEL',dict(width=w,segments=s,limit_method='ANGLE',angle_limit=math.radians(ang)))])
def deci(q,ratio):return bl(weld(q),[('DECIMATE',dict(ratio=ratio))])
def remesh(q,vox,smooth=0,keepmat=True):
    from scipy.spatial import cKDTree
    r=bl(weld(q),[('REMESH',dict(mode='VOXEL',voxel_size=vox))]+([('SMOOTH',dict(factor=.5,iterations=smooth))] if smooth else []))
    if keepmat:t=cKDTree(q.v[q.f].mean(1));i=t.query(r.v[r.f].mean(1))[1];r.m=q.m[i];r.t=q.t[i]
    return r
def nz(p,s=1.,o=3,sd=0):# гладкий шум по точкам
    from mathutils import noise,Vector
    return np.array([noise.fractal(Vector((float(a)*s+sd*7.3,float(b)*s,float(c)*s)),1.,2.,o) for a,b,c in p])
def rock(r=1,sd=0,m=0,sub=2,am=.35,sq=(1,.75,1),dec=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub+1,radius=1);ob=bpy.context.object;q=frombl(ob);rm(ob);n=q.v/np.linalg.norm(q.v,axis=1,keepdims=True);g=np.random.default_rng(sd)
    d=np.ones(len(n))
    for i in range(16):# рубленые плоскости
        a=g.normal(size=3);a/=np.linalg.norm(a);h=.62+g.random()*.3;p=n@a;k=p*d>h;d[k]=h/p[k]
    q.v=n*(d*(1+nz(n,1.6,3,sd)*am*.5))[:,None]*r*np.array(sq);q.m[:]=m;q.sm=28
    return deci(q,dec) if dec else q
# ---- нормали, затенение, экспорт
def corner_normals(q):
    P=q.v[q.f];fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);ar=np.linalg.norm(fn,axis=1,keepdims=True);nn=fn/np.maximum(ar,1e-12);_,inv=np.unique(np.round(q.v,4),axis=0,return_inverse=True);inv=inv.ravel();nf=len(q.f);cv=inv[q.f].ravel();cf=np.repeat(np.arange(nf),3);sma=getattr(q,'sma',None)
    ca=np.cos(np.radians(sma if sma is not None else np.full(nf,q.sm if q.sm is not None else 40.)));od=np.argsort(cv,kind='stable');st=np.searchsorted(cv[od],np.arange(cv.max()+2));out=np.empty((nf*3,3))
    for g in range(len(st)-1):
        I=od[st[g]:st[g+1]]
        if len(I)==0:continue
        F=cf[I];D=nn[F]@nn[F].T;W=(D>=ca[F][:,None]-1e-6);out[I]=W@fn[F]
    out/=np.maximum(np.linalg.norm(out,axis=1,keepdims=True),1e-12);
    out=out.reshape(nf,3,3)
    if q.on is not None:ok=np.isfinite(q.on);out=np.where(ok,q.on,out)
    return out
def hemi(n=64):
    i=np.arange(n)+.5;ph=np.arccos(np.sqrt(1-i/n));th=np.pi*(1+5**.5)*i;return np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
def bake_ao(V,Nn,tri,dist,ground=True,n=64,gy=0):
    T=tri.astype(np.float32)
    if ground:
        s=float(np.abs(T).max()*6+10);T=np.concatenate([T,np.array([[[-s,gy,-s],[s,gy,s],[s,gy,-s]],[[-s,gy,-s],[-s,gy,s],[s,gy,s]]],np.float32)])
    sc=rs.EmbreeScene();TriangleMesh(sc,T);H=hemi(n);up=np.where(np.abs(Nn[:,1:2])>.9,[[1.,0,0]],[[0,1.,0]]);a=np.cross(up,Nn);a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9;b=np.cross(Nn,a);acc=np.zeros(len(V));O=(V+Nn*dist*.012).astype(np.float32)
    for h in H:
        D=(a*h[0]+b*h[1]+Nn*h[2]).astype(np.float32);t=sc.run(O.copy(),D.copy(),query='DISTANCE');acc+=np.where(t<dist,(t/dist)**.6,1.)
    return acc/n
def build(q,ao=.3,ground=True,aon=48,grad=None,aomul=1.,gy=0):# → готовые массивы вершин
    keys=np.array([list(k[0])+[k[1],k[2],k[3],k[4]] for k in PAL.keys()],np.float64);cn=corner_normals(q);nf=len(q.f);P=q.v[q.f].reshape(-1,3);Nn=cn.reshape(-1,3);mm=keys[np.repeat(q.m.astype(int),3)];C=np.clip(mm[:,:3]*np.repeat(q.t,3,0),0,1);E=mm[:,3:]
    W=None if q.w is None else q.w[q.f].reshape(nf*3,-1)
    K=np.concatenate([np.round(P*2000),np.round(Nn*60),np.round(C*255),np.round(E*255)],1).astype(np.int64);_,i,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();P,Nn,C,E=P[i],Nn[i],C[i],E[i]
    ext_=np.ptp(q.v,axis=0).max();A=bake_ao(P,Nn,q.v[q.f],ext_*ao,ground,aon,gy);A=np.clip(1-(1-A)*1.25*aomul,0,1)
    if grad is not None:C=np.clip(C*grad(P)[:,None] if grad(P).ndim==1 else C*grad(P),0,1)
    C=np.clip(C*(.72+.28*A[:,None]),0,1)
    return dict(p=P,n=Nn,c=np.c_[C,A],e=E,i=inv.reshape(-1,3),w=None if W is None else W[i])
def write_glb(path,meshes,bones=None):# meshes: {имя: build()}, bones: [(имя, родитель, (x,y,z))]
    J=dict(asset=dict(version='2.0',generator='lat-kit'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[]);B=bytearray()
    def view(b,target=None,stride=None):
        while len(B)%4:B.append(0)
        d=dict(buffer=0,byteOffset=len(B),byteLength=len(b))
        if target:d['target']=target
        if stride:d['byteStride']=stride
        B.extend(b);J['bufferViews'].append(d);return len(J['bufferViews'])-1
    def acc(**k):J['accessors'].append(k);return len(J['accessors'])-1
    skin=None;QS=320. if bones else None
    if bones:
        ch={};ix={b[0]:k for k,b in enumerate(bones)}
        for k,(nm,pr,p) in enumerate(bones):
            pp=np.array(bones[ix[pr]][2]) if pr else np.zeros(3);J['nodes'].append(dict(name=nm,translation=[float(x) for x in np.array(p)-pp]))
            if pr:J['nodes'][ix[pr]].setdefault('children',[]).append(k)
            else:J['scenes'][0]['nodes'].append(k)
        ib=np.zeros((len(bones),16),np.float32)
        for k,(nm,pr,p) in enumerate(bones):m=np.eye(4)/QS;m[3,3]=1;m[:3,3]=-np.array(p);ib[k]=m.T.ravel()
        J['skins']=[dict(joints=list(range(len(bones))),inverseBindMatrices=acc(bufferView=view(ib.tobytes()),componentType=5126,count=len(bones),type='MAT4'),skeleton=0)];skin=0
    for nm,a in meshes.items():
        n=len(a['p']);q=QS or 32000/max(1e-6,np.abs(a['p']).max());ps=np.round(a['p']*q).astype(np.int16);nr=np.round(a['n']*127).astype(np.int8);col=np.round(a['c']*255).astype(np.uint8);ex=np.round(a['e']*255).astype(np.uint8);dt=[('p','<i2',4),('n','i1',4),('c','u1',4),('e','u1',4)]
        if bones:dt+=[('j','u1',4),('w','u1',4)]
        R=np.zeros(n,np.dtype(dt));R['p'][:,:3]=ps;R['n'][:,:3]=nr;R['c']=col;R['e']=ex
        if bones:
            w=a['w'];o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww=ww/np.maximum(ww.sum(1,keepdims=True),1e-9);wi=np.round(ww*255).astype(int);wi[:,0]+=255-wi.sum(1);R['j']=np.where(wi>0,o,0);R['w']=wi
        st=R.dtype.itemsize;v=view(R.tobytes(),34962,st);at=dict(POSITION=acc(bufferView=v,byteOffset=0,componentType=5122,count=n,type='VEC3',min=[int(x) for x in ps.min(0)],max=[int(x) for x in ps.max(0)]),NORMAL=acc(bufferView=v,byteOffset=8,componentType=5120,normalized=True,count=n,type='VEC3'),COLOR_0=acc(bufferView=v,byteOffset=12,componentType=5121,normalized=True,count=n,type='VEC4'),_EX=acc(bufferView=v,byteOffset=16,componentType=5121,normalized=True,count=n,type='VEC4'))
        if bones:at['JOINTS_0']=acc(bufferView=v,byteOffset=20,componentType=5121,count=n,type='VEC4');at['WEIGHTS_0']=acc(bufferView=v,byteOffset=24,componentType=5121,normalized=True,count=n,type='VEC4')
        I=a['i'];ty,ct=(np.uint16,5123) if n<65536 else (np.uint32,5125);ai=acc(bufferView=view(I.astype(ty).tobytes(),34963),componentType=ct,count=I.size,type='SCALAR');J['meshes'].append(dict(name=nm,primitives=[dict(attributes=at,indices=ai)]));nd=dict(name=nm,mesh=len(J['meshes'])-1)
        if bones:nd['skin']=0
        else:nd['scale']=[1/q]*3
        J['nodes'].append(nd);J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    while len(B)%4:B.append(0)
    J['buffers']=[dict(byteLength=len(B))];js=json.dumps(J,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open(path,'wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(B))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B))
    print(path.split('/')[-1],round((len(js)+len(B))/1024),'КБ',{k:len(a['i']) for k,a in meshes.items()})
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../games/medieval/models/')
