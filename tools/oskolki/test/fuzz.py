# Осколки — выходы и отмены посреди анимаций: python3 fuzz.py [раз]. Потом доска на экране обязана совпасть с правилами
import sys; from browser import Page
N = int(sys.argv[1]) if len(sys.argv) > 1 else 40; s = Page(420, 760); g = s.g; g.set_default_timeout(0)
g.evaluate("async()=>{window.R=await import('./js/rules.js?v='+OSK.ver);window.MM=await import('./js/match.js?v='+OSK.ver);const G=OSK.gfx;G.st.render=()=>{};G.speed=1.7;OSK.cfg.lvl=0;OSK.cfg.side=0}")
JS = """async seed=>{ let q=seed*7919|1; const rnd=n=>{q^=q<<13;q^=q>>>17;q^=q<<5;return (q>>>0)%n}, sl=ms=>new Promise(r=>setTimeout(r,ms)), log=[], F=['6k1/5ppp/8/8/8/8/8/R6K w - - 0 1','r1bqk2r/pp2bppp/2n1pn2/3p4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w kq - 0 1','7k/8/6p1/5n2/4B3/8/8/7K w - - 0 1','7k/P7/8/3p4/4P3/8/8/7K w - - 0 1'];
 const start=()=>{const g=new R.Game().fen(F[rnd(4)]);const k=g.ks[1];if(rnd(2))g.b[k]=R.upCode(g.b[k],3);if((g.b[28]&7)===3)g.b[28]=R.upCode(g.b[28],2);g.bank[0]=g.bank[1]=9;g.sync();const M=new MM.Match(OSK,{mode:rnd(3)?'bot':'hot',me:0,lvl:rnd(2),taste:seed,flip:rnd(2),key:g.key(),names:['A','Б'],sub:['','']});OSK.play(M,rnd(2)?'put':'drop')};
 start(); for(let n=0;n<14;n++){ await sl(rnd(5)?rnd(700):rnd(2200)); const M=OSK.match, a=rnd(12);
   if(!M){ if(a<6)start(); else if(a<8){OSK.A.lab();await sl(rnd(500));OSK.lab.tab(1+rnd(6));OSK.lab.choose([0,2,3,4][rnd(4)])} else if(a<9)OSK.A.tut(); else OSK.gfx.poke([28,35,21][rnd(3)]); log.push('m'+a); continue }
   log.push(a); if(a===0)OSK.menu(); else if(a===1&&M.canUndo())M.undo(); else if(a===2)M.end(rnd(3)/2,'resign'); else if(a===3)OSK.A.tip(); else if(a===4)start(); else if(a===5&&M.res)OSK.A.again(); else if(M.act&&M.act()&&!M.chain){ const L=M.g.legal(); if(L.length){const m=L[rnd(L.length)]; if(rnd(3)===0){for(let i=0;i<64;i++)for(let k=0;k<5;k++)if(rnd(6)===0&&M.act()&&M.g.why(i,k)===''){M.pickup(i);M.choose(k);M.buy(k)}} else M.commit(m)} } else if(M.chain)M.fin() }
 await sl(4200); const M=OSK.match, G=OSK.gfx, B=M?M.g.b:OSK.scr==='menu'?G.mpos:null, bad=[]; if(B&&!(M&&M.res))for(let i=0;i<64;i++){const a=G.at[i];if((a?a.code:0)!==B[i])bad.push(R.sqName(i)+':'+(a?a.code:0)+'≠'+B[i])} if(M&&!M.res&&M.busy&&!M.mine())0; if(M&&!M.res&&M.mine()&&M.busy&&!M.chain)bad.push('партия зависла'); if(!M&&document.querySelector('.res'))bad.push('итог в меню'); const r={bad,log:log.join(' '),scr:OSK.scr}; OSK.menu(); return r }"""
bad = 0
for n in range(N):
    o = g.evaluate(JS, n + 1)
    if o['bad']: bad += 1; print(n + 1, o['scr'], o['log'], o['bad'][:6], flush=True)
print('заходов', N, '| разошлось', bad, '| ошибок в консоли', len(s.err), *s.err[:4]); s.close()
