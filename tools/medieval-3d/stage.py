# реквизит 3D-меню: постамент, жаровня, знамя, горы
from gear import *
import importlib.util,sys
G={}
seed(300);S1=[mat(c,0,.9) for c in('#8f8a84','#807c7a','#9c958a')];S2=[mat(c,0,.92) for c in('#5f5c60','#6a666a')];RU=mat('#ffd98a',0,.35,.9);TR=mat('#e6b446',.95,.28)
def pick(L):return L[int(RN.integers(len(L)))]
def ring(r0,r1,y0,y1,n,L,gap=.5):# кольцо из отдельных блоков
    P=[]
    for i in range(n):
        a0,a1=i*2*math.pi/n+gap/r1/2,(i+1)*2*math.pi/n-gap/r1/2;v=[]
        for y,ins in((y0,0),(y1-1.2,0),(y1,1.2)):
            for r,k in((r0,-1),(r1,1)):
                for a in(a0+(ins/r1),a1-(ins/r1)):v.append([math.sin(a)*(r-k*ins),y,math.cos(a)*(r-k*ins)])
        f=[]
        for j in(0,1):
            b=j*4;t=b+4;f+=[(b+2,b+3,t+3),(b+2,t+3,t+2),(b+1,b+0,t+0),(b+1,t+0,t+1),(b+0,b+2,t+2),(b+0,t+2,t+0),(b+3,b+1,t+1),(b+3,t+1,t+3)]
        f+=[(8,10,11),(8,11,9)];q=M(v,f,pick(L));q.sm=30;P.append(q.tint(.08))
    return join(P)
P=[lathe([(76,-4),(75,3)],48,S2[0],(0,1)),ring(44,75,0,6,18,S1),ring(28,60,5,12.5,14,S1),lathe([(47,12),(46,18),(44.6,19),(0,19)],40,S2[1],(0,0)),ring(24,46,12,19.6,12,S1),lathe([(25,19.4),(24.6,20.4),(0,20.4)],36,S2[0],(0,0)),
 lathe([(46.6,16.6),(47.6,17.4),(46.6,18.2)],48,TR,(0,0)),lathe([(60.6,9.6),(61.6,10.4),(60.6,11.2)],56,TR,(0,0)),lathe([(23.4,20.3),(24.4,21.2),(25.6,20.3)],44,TR,(0,0)),lathe([(18.6,20.3),(19,20.9),(19.4,20.3)],40,RU,(0,0))]
for i in range(12):a=i*math.pi/6;P.append(join([cbox(1.3,.8,6.4,.2,RU),cbox(3.4,.8,1.3,.2,RU).mv(0,0,1.4 if i%2 else -1.4),cbox(1.2,.8,2.6,.2,RU).ry(.7).mv(1.4,0,2.6 if i%3 else -2.6)]).mv(0,20.7,35).ry(a))
for i in range(8):a=i*math.pi/4+math.pi/8;P.append(join([sph(1.5,8,TR,5).mv(0,14.6,46.6),cbox(5,5.6,1.4,.5,S2[0]).mv(0,14.6,45.8)]).ry(a))
G['pedestal']=build(join(P),.10,True,48)
P=[lathe([(9,0),(8.4,2),(4,3.4),(2.4,6),(2,22),(3.2,25)],10,IRN,(1,0)),lathe([(3.2,25),(9,28),(12,34),(11,34.6),(9,31),(0,29.6)],14,IRN,(0,0))]+[tube([[math.sin(a)*11,33,math.cos(a)*11],[math.sin(a)*13.5,37,math.cos(a)*13.5],[math.sin(a)*12.5,41,math.cos(a)*12.5]],[1.1,.9,.2],5,TR) for a in np.linspace(0,2*math.pi,7)[:-1]]+[rock(3,i,mat('#ff7a22',0,.8,.9),0,.4).mv(math.sin(i*1.3)*5,32,math.cos(i*1.3)*5) for i in range(5)]+[lathe([(9.4,28.6),(10.2,29.4),(9.8,30.4)],14,TR,(0,0))];G['brazier']=build(join(P),.2)
P=[tube([[0,0,0],[0,118,0]],[2,1.5],8,WOD),sph(3,9,TR,6).mv(0,120,0),lathe([(2.4,0),(0,9)],6,TR,(1,0)).mv(0,121,0),tube([[-17,108,0],[17,108,0]],1.4,7,WOD),sph(2,7,TR,4).mv(-18,108,0),sph(2,7,TR,4).mv(18,108,0),lathe([(8,0),(7,3),(2.6,5)],10,S2[0],(1,0))]
g=[]
for j in range(9):
    y=106-j*7.6;g.append([[x,y-(abs(x)<.1)*(j==8)*-0-(j==8)*(9 if abs(x)<4 else 0),2.2+math.sin(x*.35+j*.5)*1.1*(j/8)] for x in np.linspace(-15,15,9)])
q=sheet(np.array(g),TEAM,0);q.f=q.f[:,::-1];q=bl(q,[('SOLIDIFY',dict(thickness=.6,offset=0))]);q.sm=80;P.append(q);P+=[cbox(30,1.6,1,.2,TR).mv(0,104,3),join([cbox(3,20,1,.2,TR),cbox(14,3,1,.2,TR).mv(0,4,0)]).mv(0,78,3.8)];G['banner']=build(join(P),.2)
def mount(sd,w=700,h=260):# гряда гор: шумовой рельеф с ледником
    n=46;m=12;V=[];F=[];mm=[];sn,rk,rd=mat('#dfe6f2',0,.8),mat('#5a5468',0,.95),mat('#453f55',0,.95);X=np.linspace(-w/2,w/2,n);Z=np.linspace(0,h*.9,m);H_=np.zeros((m,n))
    for j,z in enumerate(Z):
        for i,x in enumerate(X):
            k=1-abs(j/(m-1)*2-1)**1.3;e=max(0,1-(abs(x)/(w/2))**3);r=nz([[x*.011,z*.013,sd]],1.,5,sd)[0];r2=nz([[x*.03,z*.03,sd+5]],1.,4,sd)[0];H_[j,i]=h*k*e*(.52+.62*(1-abs(r)*1.5)*.7+.16*r2);V.append([x+r2*6,max(-6,H_[j,i]-14),-z+h*.45])
    for j in range(m-1):
        for i in range(n-1):a=j*n+i;F+=[(a,a+1,a+n+1),(a,a+n+1,a+n)]
    q=M(V,F,rk);c=q.v[q.f].mean(1);fn=np.cross(q.v[q.f[:,1]]-q.v[q.f[:,0]],q.v[q.f[:,2]]-q.v[q.f[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
    if fn[:,1].mean()<0:q.f=q.f[:,::-1];fn=-fn
    q.m=np.where((c[:,1]>h*.46+nz(c,.02,2,sd)*30)&(fn[:,1]>.34),sn,np.where(nz(c,.015,2,sd+3)>0,rk,rd));q.sm=18;q.tint(0);return build(q,.12,False,24)
G['mount1']=mount(3);G['mount2']=mount(8,620,300);G['mount3']=mount(14,820,220)
write_glb(OUT+'stage.glb',G)
