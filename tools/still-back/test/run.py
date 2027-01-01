# общее для проверок в браузере: сервер, страница, команды внутри игры
import functools, http.server, json, os, sys, threading, time
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..')); PORT=int(os.environ.get('PORT','8137')); OUT=os.environ.get('OUT','/tmp/sb'); os.makedirs(OUT,exist_ok=True)
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(H,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{PORT}/games/still-back/index.html?'
# tp — поставить человечка, face — встать перед предметом и смотреть на него
INI="""window.tp=(c,p,yaw,pit,id)=>{const P=SB.G.by(id||SB.me),b=P.b;if(P.st!=='ok'&&SB.G.host)SB.G.free(P);Object.assign(b,{c,p:p.slice(),yaw:yaw||0,pit:pit||0,u:2,s:1,vx:0,vy:0,vz:0,gd:null,ig:null})};
window.face=(e,d)=>{const q=e.spots?{p:e.spots[e.v[3]][0],n:e.spots[e.v[3]][1]}:e,n=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]][q.n],C=SB.W.cells[e.c];tp(e.c,[q.p[0]+n[0]*d,C.b[1]+.02,q.p[2]+n[2]*d],Math.atan2(n[0],n[2]),Math.atan2(q.p[1]-C.b[1]-1.56,d))};"""
def watch(p,name=''):
    seen=set(); p.errs=[]
    def con(m):
        t=m.text
        if m.type in('error','warning') and not any(k in t for k in('GPU stall','404','Driver Message','AudioContext','Failed to load resource','peerjs.com')):
            p.errs.append(t[:300])
            if t[:160] not in seen and len(seen)<12: seen.add(t[:160]); print(f'  [{name} {m.type}]',t[:500])
    p.on('console',con); p.on('pageerror',lambda e:(p.errs.append(str(e)[:300]),print(f'  [ERR {name}]',str(e)[:500],(e.stack or '')[:600])))
def ready(p,t=120): p.wait_for_function("window.SB&&SB.mode==='menu'&&!SB.busy&&!document.getElementById('load')",timeout=t*1000)
def wait(f,t=15,s=.2):
    a=time.time()
    while time.time()-a<t:
        r=f()
        if r: return r
        time.sleep(s)
    return None
