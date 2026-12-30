# Осколки — партия пальцем: python3 ui.py. Каждая строка — одна проверка настоящего интерфейса
import time; from browser import Page
s=Page(420,760); g=s.g; ok=lambda n,v:print(('✓ ' if v else '✗ ')+n) or v
g.evaluate("()=>{const G=OSK.gfx;G.st.render=()=>{};G.speed=9;OSK.cfg.side=0;OSK.cfg.lvl=0}"); g.evaluate("async()=>{window.R=await import('./js/rules.js?v='+OSK.ver);window.MM=await import('./js/match.js?v='+OSK.ver)}")
def until(j,t=25):
    e=time.time()+t
    while time.time()<e:
        v=g.evaluate(j)
        if v: return v
        time.sleep(.08)
    print('   timeout',j[:100]); return None
def tap(sq): g.evaluate("n=>{const s='abcdefgh'.indexOf(n[0])+(+n[1]-1)*8,G=OSK.gfx;G.draw();const p=G.screen(s,.02),cv=document.getElementById('cv');const o={clientX:p.x,clientY:p.y,pointerId:1,bubbles:true,button:0,pointerType:'touch'};cv.dispatchEvent(new PointerEvent('pointerdown',o));cv.dispatchEvent(new PointerEvent('pointerup',o))}",sq); time.sleep(.05)
def tapfig(sq): g.evaluate("n=>{const s='abcdefgh'.indexOf(n[0])+(+n[1]-1)*8,G=OSK.gfx;G.draw();const p=G.screen(s,.35),cv=document.getElementById('cv');const o={clientX:p.x,clientY:p.y,pointerId:1,bubbles:true,button:0,pointerType:'touch'};cv.dispatchEvent(new PointerEvent('pointerdown',o));cv.dispatchEvent(new PointerEvent('pointerup',o))}",sq); time.sleep(.05)
def pos(fen,ups={},b0=0,b1=0,mode='hot',flip=0): 
    g.evaluate("""([fen,ups,b0,b1,mode,flip])=>{const g=new R.Game().fen(fen);for(const k in ups)for(const u of [].concat(ups[k]))g.b[R.sqOf(k)]=R.upCode(g.b[R.sqOf(k)],u);g.bank[0]=b0;g.bank[1]=b1;g.sync();const M=new MM.Match(OSK,{mode,me:0,lvl:0,flip,key:g.key(),names:['Б','Т'],sub:['','']});OSK.play(M,'put')}""",[fen,ups,b0,b1,mode,flip]); until("()=>OSK.match&&OSK.match.act()")
st=lambda j:g.evaluate("()=>{const M=OSK.match,g=M.g;return "+j+"}"); ready=lambda n:until(f"()=>OSK.match.log.length==={n}&&!OSK.match.busy")
# 1. второй удар слона через интерфейс
pos('7k/8/6p1/5n2/4B3/8/8/7K w - - 0 1',{'e4':2}); tapfig('e4'); ok('слон выбран',st("M.sel===28")); tapfig('f5'); ok('цепочка ждёт второй цели',until("()=>OSK.match.chain&&!OSK.match.busy")); print('  панель:',g.evaluate("()=>document.getElementById('pan').innerText.replace(/\\n+/g,' | ')")); tapfig('g6'); ready(1); ok('срублены две',st("g.bank[0]")==4 and st("g.b[46]&7")==3); print('  запись:',st("M.log[0].txt"))
pos('7k/8/6p1/5n2/4B3/8/8/7K w - - 0 1',{'e4':2}); tapfig('e4'); tapfig('f5'); until("()=>OSK.match.chain&&!OSK.match.busy"); g.click('[data-a=fin]'); ready(1); ok('можно остановиться после первого',st("g.bank[0]")==3 and st("g.b[37]&7")==3)
# 2. двойной ход пешки с превращением
pos('7k/8/P7/8/8/8/8/7K w - - 0 1',{'a6':3}); tapfig('a6'); tap('a7'); until("()=>OSK.match.chain&&!OSK.match.busy"); tap('a8'); ok('спросили, кем стать',until("()=>document.querySelectorAll('[data-pr]').length===4")); g.click('[data-pr="2"]'); ready(1); ok('стала конём',st("g.b[56]&7")==2)
# 3. подмена ферзя
pos('7k/8/8/5R2/8/8/8/Q6K w - - 0 1',{'a1':0}); tapfig('a1'); g.click('[data-a=swap]'); ok('показаны свои фигуры',st("M.tg.size")==1); tapfig('f5'); ready(1); ok('поменялись',st("[g.b[0]&7,g.b[37]&7]")==[4,5])
# 4. вторая жизнь
pos('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1',{'g8':3},0,0); tapfig('a1'); tap('a8'); ok('король воскрес сам',ready(2)); print('  запись:',st("M.log.map(x=>x.txt)"),'король на',st("R.sqName(g.ks[1])"))
# 5. мат и итог
pos('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1'); tapfig('a1'); tap('a8'); ok('мат и окно итога',until("()=>document.querySelector('.res')")); print('  ',g.evaluate("()=>document.getElementById('dlg').innerText.replace(/\\n+/g,' | ')"))
# 6. рокировка, взятие на проходе, рикошет
pos('r3k2r/8/8/3pP3/8/8/8/R3K2R w KQkq d6 0 1'); tapfig('e1'); tap('g1'); ready(1); ok('рокировка',st("[g.b[5]&7,g.b[6]&7]")==[4,6]); pos('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1'); tapfig('e5'); tap('d6'); ready(1); ok('на проходе',st("[g.b[35],g.bank[0]]")==[0,1])
pos('4q2k/8/8/8/8/8/4B3/7K w - - 0 1',{'e2':3}); tapfig('e2'); tapfig('e8'); ready(1); ok('рикошет берёт ферзя',st("g.bank[0]")==9)
# 7. покупка: не хватает, сохнет, вторая нельзя
pos('4k3/8/8/8/8/8/PP6/R3K3 w - - 0 1',{},4,0); tapfig('a1'); g.locator('.card').nth(1).tap(); ok('кнопка покупки',g.locator('[data-buy]').count()==1); g.click('[data-buy]'); until("()=>OSK.match.g.dry>=0&&!OSK.match.busy"); ok('куплено',st("[g.bank[0],g.dry]")==[0,0]); tapfig('a1'); print('  панель сохнущей:',g.evaluate("()=>document.querySelector('#pan .rule').innerText")); tapfig('b2'); g.locator('.card').nth(0).tap(); print('  вторая:',g.evaluate("()=>document.querySelector('.nobuy')?.innerText")); tap('b3'); ready(1); ok('ход сделан после покупки',st("M.log[0].buy")==[0,2])
# 8. бот отвечает, отмена, сохранение
pos('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',{},0,0,'bot'); tapfig('e2'); tap('e4'); ok('бот ответил',ready(2)); until("()=>OSK.match.act()"); ok('партия сохранена',g.evaluate("()=>!!localStorage.getItem('osk.save')")); g.evaluate("()=>OSK.match.undo()"); ok('ход возвращён',until("()=>OSK.match.log.length===0&&OSK.match.act()")); tapfig('d2'); tap('d4'); ready(2); g.evaluate("()=>OSK.menu()"); ok('в меню есть «Продолжить»',g.locator('[data-a=cont]').count()==1); g.click('[data-a=cont]'); ok('партия продолжилась',until("()=>OSK.match&&OSK.match.log.length===2&&OSK.match.act()"))
# 9. вдвоём с поворотом доски
pos('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',{},0,0,'hot',1); tapfig('e2'); tap('e4'); ready(1); ok('доска повернулась',until("()=>OSK.gfx.view===1")); until("()=>OSK.match.act()"); time.sleep(.5); tapfig('e7'); tap('e5'); ok('тёмные сходили',ready(2))
print('ошибок в консоли:',len(s.err)); s.close()
