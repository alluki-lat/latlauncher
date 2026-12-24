# Рамки, кнопки и плашки меню Enhanced+: объёмные детали → рендер Cycles с прозрачным фоном → 9-slice картинки (ep/ui/*.webp)
# запуск: python3 ui.py <куда>   (1 единица сцены = 1 css-пиксель, картинки ×3)
import bpy,bmesh,math,sys,os,numpy as np
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/ui/';os.makedirs(OUT,exist_ok=True);K=3
ONLY=sys.argv[2].split(',') if len(sys.argv)>2 else None
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=72;s.cycles.use_denoising=False;s.cycles.max_bounces=5;s.render.film_transparent=True;s.view_settings.view_transform='Standard';s.render.threads_mode='FIXED';s.render.threads=2
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;n.clear();tc=n.new('ShaderNodeTexCoord');sp=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Generated'],sp.inputs[0])
    # небо для бликов: светлый верх (y+), тёплая полоса, тёмный низ
    r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.0;r.color_ramp.elements[0].color=(.02,.02,.035,1);r.color_ramp.elements[1].position=1;r.color_ramp.elements[1].color=(1.15,1.1,1.0,1)
    for p,c in((.34,(.05,.045,.07,1)),(.52,(.42,.34,.30,1)),(.62,(1.5,1.25,.95,1)),(.70,(.62,.60,.66,1))):e=r.color_ramp.elements.new(p);e.color=c
    m=n.new('ShaderNodeMath');m.operation='MULTIPLY_ADD';m.inputs[1].default_value=.5;m.inputs[2].default_value=.5;l.new(sp.outputs[1],m.inputs[0]);l.new(m.outputs[0],r.inputs[0]);b=n.new('ShaderNodeBackground');b.inputs[1].default_value=1.0;l.new(r.outputs[0],b.inputs[0]);o=n.new('ShaderNodeOutputWorld');l.new(b.outputs[0],o.inputs[0])
    d=bpy.data.lights.new('s','SUN');d.energy=2.6;d.angle=.25;d.color=(1,.93,.8);q=bpy.data.objects.new('s',d);s.collection.objects.link(q);q.rotation_euler=(-.75,-.5,0)
MT={}
def mat(n,c,met,ro,coat=0,em=0,bump=0,bs=.2):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];lin=[((v/255)/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in bytes.fromhex(c[1:])];b.inputs['Base Color'].default_value=(*lin,1);b.inputs['Metallic'].default_value=met;b.inputs['Roughness'].default_value=ro;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.08
    if em:b.inputs['Emission Color'].default_value=(*lin,1);b.inputs['Emission Strength'].default_value=em
    if bump:
        N=m.node_tree;t=N.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=bs;t.inputs['Detail'].default_value=4;g=N.nodes.new('ShaderNodeTexCoord');N.links.new(g.outputs['Object'],t.inputs['Vector']);p=N.nodes.new('ShaderNodeBump');p.inputs['Strength'].default_value=bump;p.inputs['Distance'].default_value=1;N.links.new(t.outputs['Fac'],p.inputs['Height']);N.links.new(p.outputs['Normal'],b.inputs['Normal'])
    return m
def mats():
    MT.update(gold=mat('gold','#e8a93c',1,.24),gold2=mat('gold2','#b87a26',1,.34),iron=mat('iron','#59586a',1,.42),dark=mat('dark','#23222c',.9,.46),black=mat('black','#0b0a0d',.2,.7),ruby=mat('ruby','#d8142c',0,.08,1,.35),saph=mat('saph','#1f6bff',0,.08,1,.35),
     green=mat('green','#2f9a24',.25,.30,.8),green2=mat('green2','#1c6a16',.3,.34,.6),oak=mat('oak','#3a2413',0,.55,.25),steel=mat('steel','#2b2a36',.75,.40,.3),brass=mat('brass','#f0b84a',1,.20),field=mat('field','#ffc95a',.45,.30,.5),red=mat('red','#9c1f1a',.25,.32,.7))
def obj(v,f,m,smooth=40):
    me=bpy.data.meshes.new('m');me.from_pydata([tuple(map(float,p)) for p in v],[],[tuple(map(int,q)) for q in f]);me.update();o=bpy.data.objects.new('o',me);bpy.context.scene.collection.objects.link(o);me.materials.append(MT[m]);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    if smooth:me.shade_smooth();
    if smooth:me.set_sharp_from_angle(angle=math.radians(smooth))
    return o
def loop(w,h,r,d,n=6,cut=False):# контур прямоугольника w×h со скруглением (или срезом) r, сдвинутый внутрь на d
    P=[];w2,h2=w/2-d,h/2-d;rr=max(.01,r-d if not cut else r-d*.586)
    for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1):
            if cut:a=math.radians(a0+(0 if i<=n/2 else 90));t=0 if i<=n/2 else 1;p0=(sx*w2,sy*(h2-rr)) if a0 in(0,180) else (sx*(w2-rr),sy*h2);p1=(sx*(w2-rr),sy*h2) if a0 in(0,180) else (sx*w2,sy*(h2-rr));u=i/n;P.append((p0[0]+(p1[0]-p0[0])*u,p0[1]+(p1[1]-p0[1])*u))
            else:a=math.radians(a0+90*i/n);P.append((sx*(w2-rr)+math.cos(a)*rr,sy*(h2-rr)+math.sin(a)*rr))
    return P
def sweep(w,h,r,prof,m,cap=False,cut=False,smooth=40,n=6):# prof=[(сдвиг внутрь, высота)]
    R=[loop(w,h,r,d,n,cut) for d,_ in prof];N=len(R[0]);v=[(x,y,z) for q,(d,z) in zip(R,prof) for x,y in q];f=[]
    for j in range(len(prof)-1):
        for i in range(N):a=j*N+i;b=j*N+(i+1)%N;f.append((a,b,b+N,a+N))
    if cap:f.append(tuple(range((len(prof)-1)*N,len(prof)*N)))
    return obj(v,f,m,smooth)
def bead(d,z,r,k=8):return [(d-math.cos(i*math.pi/k)*r,z+math.sin(i*math.pi/k)*r) for i in range(k+1)]
def dome(x,y,r,m,z=0,h=None,seg=24,k=7,rot=0):
    h=h or r;v=[];f=[]
    for j in range(k):
        a=j/(k-1)*math.pi/2*.98
        for i in range(seg):b=i*2*math.pi/seg+rot;v.append((x+math.cos(b)*r*math.cos(a),y+math.sin(b)*r*math.cos(a),z+math.sin(a)*h))
    for j in range(k-1):
        for i in range(seg):a=j*seg+i;b=j*seg+(i+1)%seg;f.append((a,b,b+seg,a+seg))
    f.append(tuple(range((k-1)*seg,k*seg)));return obj(v,f,m,50)
def prism(pts,z0,z1,bv,m):# плоская фигура с фаской
    P=np.array(pts,float);c=P.mean(0);n=len(P);Q=[]
    for i in range(n):
        a,b,d=P[i-1],P[i],P[(i+1)%n];e1=(b-a)/np.linalg.norm(b-a);e2=(d-b)/np.linalg.norm(d-b);n1=np.array([-e1[1],e1[0]]);n2=np.array([-e2[1],e2[0]]);k=n1+n2;k/=max(.35,1+n1@n2);Q.append(b+k*bv)
    ar=sum(P[i-1][0]*P[i][1]-P[i][0]*P[i-1][1] for i in range(n))
    if ar<0:return prism(pts[::-1],z0,z1,bv,m)
    v=[(*p,z0) for p in P]+[(*p,z1-bv) for p in P]+[(*q,z1) for q in Q];f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in(0,1) for i in range(n)]+[tuple(range(2*n,3*n))];return obj(v,f,m,30)
def scroll(ox,oy,ang,fl,s,m,z=0):# завиток: сужающаяся трубка по спирали
    ca,sa=math.cos(ang),math.sin(ang);pts=[]
    for i in range(34):
        u=i/33;L=16*s
        if u<.5:x=u*2*L;y=math.sin(u*2*math.pi*.5)*2.2*s
        else:
            q=(u-.5)*2;a=-math.pi/2+q*math.pi*1.7;rr=3.6*s*(1-q*.62);x=L+math.cos(a)*rr;y=2.2*s+3.6*s+math.sin(a)*rr-2.2*s*(1-q)*0
        pts.append((x,y*fl))
    P=[(ox+x*ca-y*sa,oy+x*sa+y*ca) for x,y in pts];v=[];f=[];k=8
    for i,(x,y) in enumerate(P):
        u=i/33;r=(1.9*(1-u)**.7+.55)*s;a=P[max(0,i-1)];b=P[min(33,i+1)];tx,ty=b[0]-a[0],b[1]-a[1];l=math.hypot(tx,ty) or 1;nx,ny=-ty/l,tx/l
        for j in range(k):q=j*2*math.pi/k;v.append((x+nx*math.cos(q)*r,y+ny*math.cos(q)*r,z+r*.6+math.sin(q)*r))
    for i in range(33):
        for j in range(k):a=i*k+j;b=i*k+(j+1)%k;f.append((a,b,b+k,a+k))
    f+=[tuple(range(k)),tuple(range(33*k,34*k))];return obj(v,f,m,60)
def shot(name,w,h,z=60):
    s=bpy.context.scene;s.render.resolution_x=int(w*K);s.render.resolution_y=int(h*K);c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(w,h);o=bpy.data.objects.new('c',c);s.collection.objects.link(o);o.location=(0,0,z);s.camera=o;s.render.filepath=OUT+name+'.png';s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True);print(name)
S={}
def corners(f,w,h,c):
    for sx,sy in((1,1),(-1,1),(-1,-1),(1,-1)):f(sx*(w/2-c),sy*(h/2-c),sx,sy)
def panel():
    w=h=96;sweep(w,h,5,[(1.5,0),(1.5,2),(2.6,3.2),(4,3.2),(4.6,2.4)],'dark');sweep(w,h,5,bead(6,2.2,1.7),'gold');sweep(w,h,4,[(7.6,2.2),(8.2,1.4),(13.6,1.4),(14.2,2.4)],'iron');sweep(w,h,4,bead(15.2,2.0,1.1),'gold2');sweep(w,h,4,[(16.2,2),(17.2,0),(17.6,-1)],'dark')
    def cr(x,y,sx,sy):
        prism([(x+math.cos(math.radians(22.5+45*i))*11.4,y+math.sin(math.radians(22.5+45*i))*11.4) for i in range(8)],0,4.6,1.4,'dark');prism([(x+math.cos(math.radians(45*i))*9.2,y+math.sin(math.radians(45*i))*9.2) for i in range(8)],4,6.2,1.1,'gold');dome(x,y,6.0,'black',5.6,1.2);dome(x,y,4.7,'ruby',6,3.2,30)
        a=0 if sx<0 else math.pi;scroll(x-sx*8.6,y+sy*.8,a,(sy if sx>0 else -sy),.78,'gold',2);b=-math.pi/2 if sy>0 else math.pi/2;scroll(x+sx*.8,y-sy*8.6,b,(-sx if sy>0 else sx)*-1*-1,.78,'gold',2)
    corners(cr,w,h,12.5);shot('panel',w,h)
S['panel']=panel
def thin():
    w=h=48;sweep(w,h,2.5,[(.4,0),(.4,1.6),(1.2,2.4),(1.8,2.4)],'dark');sweep(w,h,2.5,bead(2.9,1.8,1.05),'gold2');sweep(w,h,2,[(4,1.6),(4.6,.9),(5.6,.2),(5.9,-.4)],'dark')
    def cr(x,y,sx,sy):prism([(x-sx*6.6,y),(x,y-sy*6.6),(x+sx*4.2,y-sy*6.6),(x+sx*4.2,y+sy*4.2),(x-sx*6.6,y+sy*4.2)][::1],0,2.9,.7,'iron');prism([(x+3.3,y),(x,y+3.3),(x-3.3,y),(x,y-3.3)],2.6,4.2,.9,'gold')
    corners(cr,w,h,5);shot('thin',w,h)
S['thin']=thin
def slot():
    w=h=48;sweep(w,h,5,[(.3,0),(.3,1.8),(1.3,3)],'dark');sweep(w,h,5,bead(2.8,2.6,1.6),'gold');sweep(w,h,4,[(4.4,2.6),(6.2,.4),(6.6,-1)],'dark');corners(lambda x,y,sx,sy:dome(x,y,2.6,'gold',2.4,2.2,18),w,h,3.6);shot('slot',w,h)
S['slot']=slot
def btn(name,body,rim,field):
    def f():
        w,h=96,48;sweep(w,h,8,[(.4,0),(.4,1.6),(1.4,2.6)],'dark',cut=True);sweep(w,h,8,bead(3.0,2.2,1.6,6),rim,cut=True,smooth=50);sweep(w,h,8,[(4.6,1.6),(5.4,1.2),(7.4,3.4),(10,4.2),(14,4.7),(19,4.9),(23,4.95)],body,cap=True,cut=True,smooth=70)
        for sx in(1,-1):prism([(sx*(w/2-9.5)+2.6,0),(sx*(w/2-9.5),3.6),(sx*(w/2-9.5)-2.6,0),(sx*(w/2-9.5),-3.6)],3,5.8,1,field)
        shot(name,w,h)
    return f
S['bgold']=btn('bgold','field','gold2','ruby');S['bdark']=btn('bdark','steel','gold2','gold');S['bgreen']=btn('bgreen','green','gold','gold');S['bred']=btn('bred','red','gold2','gold')
def ring():
    w=h=48
    def tor(r,pr,m,z):
        v=[];f=[];n=64;q=[(r+a,b+z) for a,b in pr];k=len(q)
        for i in range(n):
            a=i*2*math.pi/n
            for rr,zz in q:v.append((math.cos(a)*rr,math.sin(a)*rr,zz))
        for i in range(n):
            for j in range(k-1):a=i*k+j;b=((i+1)%n)*k+j;f.append((a,b,b+1,a+1))
        obj(v,f,m,60)
    tor(23,[(.4,0),(.4,1.6),(-.8,2.6),(-1.2,2.6)],'dark',0);tor(20.6,[(math.cos(i*math.pi/8)*1.9,math.sin(i*math.pi/8)*1.9) for i in range(9)],'gold',2);tor(17.6,[(1.1,1.6),(0,.6),(-.6,-.2)],'dark',1);dome(0,0,17.6,'steel',-.6,3.4,48);shot('ring',w,h)
S['ring']=ring
def beam():# верхняя балка: дуб в железе, повтор каждые 192 px
    w,h=192,60;a=w/2+4
    def ext(prof,m,sm=40):
        v=[(x,y,z) for x in(-a,a) for y,z in prof];n=len(prof);obj(v,[(i,i+1,n+i+1,n+i) for i in range(n-1)],m,sm)
    ext([(30,0),(30,2.4),(28.6,3.4),(26,3.4),(25,2.2)],'dark');ext([(25+0,2.2),(-15,2.2)],'oak');ext([(-15,2.2),(-15.6,3.6),(-24.6,3.6),(-25.2,2.6)],'iron');ext([(-25.2-(1-math.cos(i*math.pi/8))*1.7,2.6+math.sin(i*math.pi/8)*1.9) for i in range(9)],'gold');ext([(-28.6,2.6),(-29.8,1),(-30,0)],'dark');ext([(-14.6+math.cos(i*math.pi/6)*.8,3+math.sin(i*math.pi/6)*.8) for i in range(7)],'gold2')
    for x in(-48,48):dome(x,-20,2.7,'gold',3.4,2.2,18);
    for x in(0,-96,96):prism([(x+6,-20),(x,-16.6),(x-6,-20),(x,-23.4)],3.4,5.4,1,'gold')
    shot('beam',w,h)
S['beam']=beam
def orn():# разделитель под заголовком
    w,h=192,24;prism([(8,0),(0,7),(-8,0),(0,-7)],0,4,1.8,'gold');dome(0,0,2.9,'ruby',3.6,2,20)
    for sx in(1,-1):
        scroll(sx*9,0,0 if sx>0 else math.pi,1 if sx>0 else -1,.9,'gold',0);v=[(sx*30,1.1,.4),(sx*30,-1.1,.4),(sx*94,0,.2),(sx*30,0,1.6),(sx*94,0,.4)];obj(v,[(0,3,4,2),(1,2,4,3)],'gold2',0)
    shot('orn',w,h)
S['orn']=orn
def round_():# рамка портрета
    w=h=96;sweep(w,h,12,[(1,0),(1,2.4),(2.4,4)],'dark');sweep(w,h,12,bead(4.6,3.2,2.1),'gold');sweep(w,h,10,[(6.6,3),(7.2,2),(10.4,2),(11,3)],'iron');sweep(w,h,9,bead(12,2.7,1.2),'gold2');sweep(w,h,8,[(13,2.4),(14.4,0),(14.8,-1)],'dark')
    def cr(x,y,sx,sy):prism([(x+math.cos(math.radians(45*i))*7,y+math.sin(math.radians(45*i))*7) for i in range(8)],0,5.6,1.2,'gold');dome(x,y,3.7,'saph',5.2,2.6,26)
    corners(cr,w,h,9);shot('port',w,h)
S['port']=round_
for n,f in S.items():
    if ONLY and n not in ONLY:continue
    reset();MT.clear();mats();f()
# ---- сборка webp: внутренняя тень рамок, дерево балки, тиснёная кожа подложки
import cv2,math
def rd(n):return cv2.imread(OUT+n+'.png',-1).astype(np.float32)
def pn(w,h,f,sd):# периодический шум
    r=np.random.default_rng(sd);g=r.random((f*h//w if h>w else f,f)).astype(np.float32);gy=g.shape[0];X=np.arange(w)*f/w;Y=np.arange(h)*gy/h;xi=X.astype(int);yi=Y.astype(int);u=X-xi;v=Y-yi;u=u*u*(3-2*u);v=v*v*(3-2*v);a=g[yi%gy][:,xi%f];b=g[yi%gy][:,(xi+1)%f];c=g[(yi+1)%gy][:,xi%f];d=g[(yi+1)%gy][:,(xi+1)%f];v=v[:,None];return(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v
fb=lambda w,h,f,sd,o=4:sum(pn(w,h,f*2**i,sd+i)*.5**i for i in range(o))/sum(.5**i for i in range(o))
def sv(n,a,q=90):cv2.imwrite(OUT+n+'.webp',np.clip(a,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def inner(a,t,d,k):# тень рамки на полотно окна
    h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w];e=np.minimum(np.minimum(x,w-1-x)-t,np.minimum(y,h-1-y)-t).astype(np.float32);s=np.where(e>=0,np.clip(1-e/d,0,1)**2*k,0);al=a[...,3]/255;o=al+(1-al)*s;a[...,:3]*=(al/np.maximum(o,1e-4))[...,None];a[...,3]=o*255;return a
if not ONLY:
    sv('panel',inner(rd('panel'),17*K,14*K,.75));sv('port',inner(rd('port'),14*K,8*K,.6));sv('thin',inner(rd('thin'),5*K,7*K,.55));sv('slot',inner(rd('slot'),6*K,4*K,.6))
    for n in('bgold','bdark','bgreen','bred','ring','orn'):sv(n,rd(n))
    a=rd('beam');h,w=a.shape[:2];wd=fb(w,h,4,5,3);gr=fb(w,h*1,3,21,2);yy=np.arange(h)[:,None]/h;ln=np.sin((yy*46+gr*5.5+wd*1.6)*6.28)*.5+.5;ln2=np.sin((yy*140+gr*16)*6.28)*.5+.5;pl=np.abs(((yy*60-5)/20)%1-.5)>.485;c=np.stack([18+ln*9+ln2*4,30+ln*15+ln2*6,48+ln*24+ln2*9],2)*(.8+wd[...,None]*.5);c*=np.where(pl,.35,1)[...,None];z=np.clip((yy*60-5)/2,0,1)*np.clip((45-yy*60)/2,0,1);sh=.55+.45*np.sin(np.clip((yy*60-4)/42,0,1)*math.pi)**.6;m=(z>0)&(yy*60>5.4)&(yy*60<44.2);m=np.repeat(m,w,1);a[...,:3][m]=(c*sh[...,None])[m];sv('beam',a[...,:3],86)
    # кожа с тиснёным узором
    n=384;y,x=np.mgrid[0:n,0:n]/n;h=np.zeros((n,n));P=lambda cx,cy:((x-cx+.5)%1-.5,(y-cy+.5)%1-.5)
    for cx,cy in((0,0),(.5,.5)):
        X,Y=P(cx,cy);R=np.hypot(X,Y);A=np.arctan2(Y,X);ro=.155*(1+.34*np.cos(4*A));h+=.9*np.exp(-((R-ro)/.011)**2)+.7*np.exp(-((R-ro*.62)/.009)**2)+1.0*np.clip(1-R/.028,0,1)**.5;h+=.8*np.exp(-((np.abs(X)+np.abs(Y)-.462)/.008)**2)
    for cx,cy in((.5,0),(0,.5)):
        X,Y=P(cx,cy);R=np.hypot(X,Y);A=np.arctan2(Y,X);ro=.075*(1+.5*np.cos(4*A+math.pi));h+=.8*np.exp(-((R-ro)/.010)**2)
    gr=fb(n,n,24,3,3);sp=fb(n,n,6,9,3);h=h*1.5+gr*1.6;dx=(np.roll(h,-1,1)-np.roll(h,1,1));dy=(np.roll(h,-1,0)-np.roll(h,1,0));l=np.clip(1-(dx*.62+dy*.9)*-1.1,0,3);l=1+(dx*.55+dy*.95)*1.5;c=np.stack([22*l,25*l,31*l],2)*(.72+.5*sp[...,None]);sv('leather',c,80)
    os.system('ls -la '+OUT+'*.webp')
