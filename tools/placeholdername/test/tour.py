# Целый контракт: бот играет за тебя, каждый день — снимок с земли и с карты. Потом итог.
start("PH.cfg.size=0;"); go("PH.auto=1;const b=new PH.Bot(G,p,'any',.1);PH.setBots([b]);PH.setBrain(new PH.Brain(G,[b]))")
for day in range(1, 11):
    adv(148, .05); s = go("return {день:G.day,зелень:+(G.pc*100).toFixed(1),построек:G.B.length,ракета:G.rk,фаза:G.ph,жизнь:p.hp|0,воздух:p.air|0}"); print(s)
    go("K.f=p.f.slice();K.r=0;K.eo=null;K.orb=0"); snap(f'day{day}')
    if s['фаза'] != 'play': break
    go("PH.mapT()"); adv(2); snap(f'map{day}'); go("PH.mapT()"); adv(1.6)
adv(12); time.sleep(3); snap('end'); print(go("return [G.ph,G.sum&&G.sum.win,G.sum&&G.sum.T]"))
