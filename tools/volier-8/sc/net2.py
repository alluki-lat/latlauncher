def st(p): return p.evaluate("()=>{const G=V8.G,p=G.by(V8.me);return {ph:G.ph,pt:+G.pt.toFixed(1),me:V8.me,st:p&&p.st,x:p&&+p.x.toFixed(2),y:p&&+p.y.toFixed(2),z:p&&+p.z.toFixed(2),n:G.P.length,C:G.C.length,D:G.D.length,M:G.M.map(m=>m.st+' '+m.x.toFixed(1)+','+m.z.toFixed(1)).join(';')}}")
def both(t=''): print(t, 'ХОСТ', json.dumps(st(h), ensure_ascii=False)); print(t, 'ГОСТЬ', json.dumps(st(g), ensure_ascii=False))
h.evaluate("()=>V8.play()"); time.sleep(1.5); both('лаб')
# гость покупает, ходит
g.evaluate("()=>{V8.act('buy',{id:'flash'});V8.act('up',{id:'cn'});V8.key.KeyW=1}"); time.sleep(1.2); g.evaluate("()=>{V8.key.KeyW=0}"); time.sleep(.5); both('ходит'); print('инвентарь гостя', g.evaluate("()=>{const p=V8.G.by(V8.me);return [p.inv,p.money,p.ups]}"), 'у хоста', h.evaluate("()=>{const p=V8.G.P.find(p=>!p.bot&&p.id!==V8.me);return [p.inv,p.money,p.ups,+p.x.toFixed(2),+p.z.toFixed(2)]}"))
g.evaluate("()=>V8.act('ready',{v:1})"); h.evaluate("()=>V8.act('ready',{v:1})"); time.sleep(2.2); both('готовы')
time.sleep(5); both('клешня'); print('клешня', h.evaluate("()=>JSON.stringify(V8.G.claw)")[:200], g.evaluate("()=>JSON.stringify(V8.G.claw)")[:200])
for i in range(70):
    time.sleep(1); a = st(h)
    if a['ph'] not in ('pad',): break
both('после крыши'); g.evaluate("()=>V8.act('ready',{v:1})"); h.evaluate("()=>V8.act('ready',{v:1})")
for i in range(20):
    time.sleep(1); a = st(h)
    if a['ph'] == 'prep': break
time.sleep(1.5); both('вольер'); 
g.evaluate("()=>{const p=V8.G.by(V8.me);V8.act('place',{ty:'clone',x:p.x+1.2,z:p.z+.5,yaw:0})}"); time.sleep(.8); both('клон гостя'); c = g.evaluate("()=>{const c=V8.G.C.find(c=>c.own===V8.me);return c&&c.id}"); print('id клона', c)
if c: g.evaluate(f"()=>V8.act('prog',{{id:{c},prog:[{{c:'go',x:4,z:6}},{{c:'wait',s:3}},{{c:'noise'}}],loop:1}})"); time.sleep(.6); print('программа', h.evaluate(f"()=>JSON.stringify(V8.G.cl({c}))")[:300])
g.evaluate("()=>{V8.act('ready',{v:1})}"); h.evaluate("()=>{V8.act('ready',{v:1})}"); time.sleep(3); both('охота')
for i in range(8): time.sleep(2); print(' клон у гостя', g.evaluate(f"()=>{{const c=V8.G.cl({c or 0});return c&&[+c.x.toFixed(1),+c.z.toFixed(1),c.st,c.pc,+c.batt.toFixed(0)]}}"))
both('середина')
# гость погибает
h.evaluate("()=>{const G=V8.G,p=G.P.find(p=>!p.bot&&p.id!==V8.me);G.hurt(p,999,p.x+1,p.z)}"); time.sleep(6); both('гость погиб')
h.evaluate("()=>{V8.G.setPh('evac')}"); time.sleep(5); both('эвакуация'); print('верёвка', g.evaluate("()=>JSON.stringify(V8.G.rope)")[:220])
h.evaluate("()=>{V8.G.setPh('sum')}"); time.sleep(3); both('итоги'); print('ведомость у гостя', g.evaluate("()=>document.getElementById('wins').innerText.slice(0,300)"))
g.evaluate("()=>{V8.act('next')}"); h.evaluate("()=>{V8.act('next')}"); time.sleep(2.5); both('новый день')
# хост закрыл
h.evaluate("()=>{V8.UI.cb.win('quit')}"); time.sleep(3); print('гость после ухода хоста', g.evaluate("()=>[V8.mode,V8.host,V8.G.host,document.getElementById('toasts').innerText]"))
