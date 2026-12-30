# Осколки — итоги партий из sim.mjs eco: python3 eco.py файл.jsonl. «Сверх ожид.» — на сколько процентов покупка оказалась лучше, чем думал бот
import json,sys,math,numpy as np
N=['','Пешка','Конь','Слон','Ладья','Ферзь','Король']; K=['раз1','раз2','вечн','прокл','перефр']
UP={1:['Рывок','На проходе','Бочком','Двойной ход','Наискосок'],2:['Дв.прыжок','','Шаг рядом','Гордец','Дальний'],3:['Смена цвета','','Второй удар','Рикошет','Через головы'],4:['Перелёт','','Косой удар','Броня','Перекос'],5:['Подмена','','Дорогу ферзю','Амазонка','Хватка'],6:['Побег','','Длинная рука','Вторая жизнь','Верхом']}
def load(f): return [json.loads(l) for l in open(f) if l.strip()]
def rep(f):
    G=load(f); v=np.array([g['v'] for g in G]); n=np.array([g['n'] for g in G]); print(f, 'партий',len(G),'| белые %.1f%% ±%.1f | ничьих %.0f%% | ходов %.0f'%(v.mean()*100,v.std()/len(v)**.5*100,(v==.5).mean()*100,n.mean()/2)); e={}
    for g in G: e[g['end']]=e.get(g['end'],0)+1
    print('  концовки',{k:round(x/len(G)*100) for k,x in e.items()})
    B=[(s,t,k,p,sc,g['v'] if s==0 else 1-g['v'],g['n']) for g in G for s,t,k,p,sc,*_ in g["B"]]
    # перевес на 30-м полуходе и чем кончилось
    for pl in (16,30,44):
        X=[];Y=[]
        for g in G:
            for T in g['T']:
                if T[0]==pl and T[1]: X.append(T[1]);Y.append(g['v'])
        X=np.array(X);Y=np.array(Y); r=[]
        for lo,hi in ((1,1),(2,3),(4,6),(7,20)):
            m=(abs(X)>=lo)&(abs(X)<=hi)
            if m.sum()>15: r.append('+%d..%d: %.0f%% (%d)'%(lo,hi,np.where(X[m]>0,Y[m],1-Y[m]).mean()*100,m.sum()))
        print('  перевес на ходу',pl//2,' → '.join(r))
    if not B: return
    sc=np.clip(np.array([b[4] for b in B],float),-1500,1500); y=np.array([b[5] for b in B]); a=.004
    for _ in range(60): p=1/(1+np.exp(-a*sc)); a+=((y-p)*sc).sum()/((p*(1-p)*sc*sc).sum()+1e-9)
    p=1/(1+np.exp(-a*sc)); nn=len(G)*2; print('  покупок на сторону %.1f, первая на ходу %.1f, масштаб %.4f, остаток банка %.1f'%(len(B)/nn,np.mean([min(b[3] for b in g['B']) for g in G if g['B']])/2,a,np.mean([sum(g['bank'])/2 for g in G])))
    print('  %-14s %6s %6s %7s %8s'%('прокачка','на 100','ход','итог%','сверх ожид.'))
    for t in range(1,7):
        for k in range(5):
            m=np.array([b[1]==t and b[2]==k for b in B]); c=m.sum()
            if not UP[t][k]: continue
            if c<8: print('  %-14s %6.1f'%(UP[t][k],c/nn*100)); continue
            d=(y-p)[m]; print('  %-14s %6.1f %6.0f %6.0f%% %+7.1f ±%.1f'%(UP[t][k],c/nn*100,np.mean([b[3] for b,q in zip(B,m) if q])/2,y[m].mean()*100,d.mean()*100,d.std()/c**.5*100))
for f in sys.argv[1:]: rep(f)
