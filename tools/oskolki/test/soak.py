# Осколки — целые партии через настоящий интерфейс: python3 soak.py [партий]. Ходы выбирает бот, нажимает их проверка; после каждого хода доска на экране сверяется с правилами
import sys, time; from browser import Page
N = int(sys.argv[1]) if len(sys.argv) > 1 else 6; s = Page(420, 760); g = s.g; g.set_default_timeout(0)
g.evaluate("async()=>{window.R=await import('./js/rules.js?v='+OSK.ver);window.MM=await import('./js/match.js?v='+OSK.ver);window.UP=(await import('./js/cards.js?v='+OSK.ver)).UPS;const G=OSK.gfx;G.st.render=()=>{};G.speed=14;OSK.cfg.risk=1}")
JS = """async n=>{ const sl=ms=>new Promise(r=>setTimeout(r,ms)), out={bad:[],buys:{},kinds:{},end:'',n:0}, M=new MM.Match(OSK,{mode:'hot',me:0,flip:n%2,names:['Белые','Тёмные'],sub:['','']}); OSK.play(M,'put'); const g=M.g,t0=performance.now();
 const wait=async f=>{const t=performance.now();while(!f()){if(performance.now()-t>20000)throw new Error('завис: '+f);await sl(8)}};
 try{ while(!M.res){ await wait(()=>M.res||M.act()); if(M.res)break; const L0=M.log.length, r=await OSK.bot.think(g,{depth:2,noise:70,buys:5,taste:n*7919+g.s+1,amp:110}); if(!r){out.bad.push('бот молчит');break} if(!M.act())continue;
   if(r.buy){ M.pickup(r.buy[0]); M.choose(r.buy[1]); const u=UP[g.b[r.buy[0]]&7][r.buy[1]].n; await M.buy(r.buy[1]); await wait(()=>!M.busy); if(!M.bought)out.bad.push('не купилось '+u); out.buys[u]=(out.buys[u]||0)+1 }
   const m=r.move,f=m&63,t=R.mTo(m),t2=R.mTo2(m),k=R.mKind(m),pr=R.mPromo(m); out.kinds[k]=(out.kinds[k]||0)+1; if(k===6){ await wait(()=>M.log.length>L0||M.res) } else { M.pickup(f); if(k===4&&(g.b[f]&7)===5)OSK.A.swap(); if(!M.tg.has(t)){out.bad.push('нет клетки '+R.sqName(t)+' у '+R.sqName(f)+' вид '+k+' '+g.key());M.commit(m)} else { M.tap(t,-1); await sl(1); document.querySelector('[data-w="'+(k===4?1:0)+'"]')?.click(); if(pr&&k!==5){ await wait(()=>document.querySelector('[data-pr]')||M.log.length>L0); document.querySelector('[data-pr="'+pr+'"]')?.click() } if(k===5){ await wait(()=>M.chain&&!M.busy); M.tap(t2,-1); if(pr){ await wait(()=>document.querySelector('[data-pr]')||M.log.length>L0); document.querySelector('[data-pr="'+pr+'"]')?.click() } } else { await sl(4); await wait(()=>M.chain&&!M.busy||M.log.length>L0||M.res); if(M.chain)M.fin() } } }
   await wait(()=>M.log.length>L0||M.res); await wait(()=>!M.busy||M.res); const l=M.log[L0]; if(l&&l.m!==m&&!out.bad.length)out.bad.push('другой ход: '+l.m+' вместо '+m+' '+g.key());
   for(let i=0;i<64;i++){const a=OSK.gfx.at[i];if((a?a.code:0)!==g.b[i]&&!M.res){out.bad.push('доска разошлась на '+R.sqName(i));break}} if(M.log.length>L0+0&&(M.shown[0]<0||M.shown[1]<0))out.bad.push('банк меньше нуля'); if(M.log.length>240)break; if(out.bad.length>3)break } }catch(e){out.bad.push(String(e&&e.stack||e).slice(0,400))}
 out.n=M.log.length; await wait(()=>!M.res||document.querySelector('.res')).catch(()=>out.bad.push('нет окна итога')); out.end=document.querySelector('.res p')?.innerText||'предел ходов'; out.sec=Math.round((performance.now()-t0)/1000); return out }"""
B = {}; K = {}; bad = 0
for n in range(N):
    o = g.evaluate(JS, n + 1); bad += len(o['bad']); print(f"партия {n + 1}: ходов {o['n'] / 2:.0f}, {o['end']}, {o['sec']} с", *o['bad'], sep='\n   ' if o['bad'] else ' ', flush=True)
    for d, q in ((B, o['buys']), (K, o['kinds'])):
        for k, v in q.items(): d[k] = d.get(k, 0) + v
print('прокачки:', ', '.join(f'{k} {v}' for k, v in sorted(B.items(), key=lambda x: -x[1]))); print('виды ходов:', K); print('ошибок игры:', bad, '| в консоли:', len(s.err), *s.err[:5]); s.close()
