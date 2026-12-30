# Осколки — сколько стоит каждая прокачка на доске, в сотых пешки.
# Боты играют между собой и часть покупок делают наугад. Потом по исходам партий считается, на сколько оценка бота ошибалась после каждой покупки.
# python3 learn.py [проходов] [партий за проход]. Итог — worth.json: числа для WORTH в games/oskolki/js/ai.js. Две очереди по 1600 партий — минут семь
import json, os, pathlib, re, subprocess, sys, tempfile
import numpy as np
HERE = pathlib.Path(__file__).resolve().parent; SRC = HERE / '../../games/oskolki/js'
NAME = {1: ['Рывок', 'На проходе', 'Бочком', 'Двойной ход', 'Наискосок'], 2: ['Двойной прыжок', '', 'Шаг рядом', 'Гордец', 'Дальний прыжок'], 3: ['Смена цвета', '', 'Второй удар', 'Рикошет', 'Через головы'], 4: ['Перелёт', '', 'Косой удар', 'Броня', 'Перекос'], 5: ['Подмена', '', 'Дорогу ферзю', 'Амазонка', 'Новая хватка'], 6: ['Побег', '', 'Длинная рука', 'Вторая жизнь', 'Верхом']}
ai, ru = (SRC / 'ai.js').read_text(encoding='utf-8'), (SRC / 'rules.js').read_text(encoding='utf-8')
W = {i: v for i, v in enumerate(json.loads(re.search(r'WORTH = (\[null.*?\]\])', ai)[1])) if v}; PRICE = json.loads(re.search(r'PRICE = (\[null.*?\]\])', ru)[1]); BANK = float(re.search(r'BANK = \{ v: ([\d.]+)', ai)[1])
passes, games = int(sys.argv[1]) if len(sys.argv) > 1 else 2, int(sys.argv[2]) if len(sys.argv) > 2 else 1600; S = {}
for it in range(passes):
    d = pathlib.Path(tempfile.mkdtemp()); (d / 'w.json').write_text(json.dumps({'worth': W, 'bank': BANK}))
    subprocess.run(['node', 'sim.mjs', 'eco', str(games), '2000', '1', str(d / 'g.jsonl')], cwd=HERE, env={**os.environ, 'WORTH': str(d / 'w.json'), 'FORCE': '.3', 'BANK0': '6'}, stdout=subprocess.DEVNULL, check=True)
    G = [json.loads(l) for l in open(d / 'g.jsonl') if l.strip()]; Z = np.array([(sc, g['v'] if s == 0 else 1 - g['v']) for g in G for s, sc in g['Z']], float); s = np.clip(Z[:, 0], -1500, 1500); a = .003
    for _ in range(60): p = 1 / (1 + np.exp(-a * s)); a += ((Z[:, 1] - p) * s).sum() / (p * (1 - p) * s * s).sum()
    print(f'проход {it + 1}: партий {len(G)}, белые набрали {np.mean([g["v"] for g in G]) * 100:.1f}%', flush=True)
    for t in NAME:
        for k, n in enumerate(NAME[t]):
            q = np.array([(b[4], g['v'] if b[0] == 0 else 1 - g['v']) for g in G for b in g['B'] if b[1] == t and b[2] == k and b[5]], float)
            if not n or len(q) < 20: continue
            x = np.clip(q[:, 0], -1200, 1200); c = 0.
            for _ in range(40): p = 1 / (1 + np.exp(-a * (x + c))); inf = (a * a * p * (1 - p)).sum() + 1e-9; c += (a * (q[:, 1] - p)).sum() / inf
            S.setdefault((t, k), []).append((W[t][k] + c, inf)); m = sum(v * w for v, w in S[t, k]) / sum(w for _, w in S[t, k])
            W[t][k] = max(round(m), 6 if k < 2 else -80)  # разовой нельзя быть в минусе, иначе бот торопится её сжечь
for t in NAME:
    for k, n in enumerate(NAME[t]):
        if n and (t, k) in S: print(f'{n:15s} цена {PRICE[t][k]} = {PRICE[t][k] * BANK:3.0f}   сила {W[t][k]:+4d} ±{sum(w for _, w in S[t, k]) ** -.5:3.0f}   выгода {W[t][k] - PRICE[t][k] * BANK:+4.0f}')
(HERE / 'worth.json').write_text(json.dumps(W)); print('worth.json:', [None] + [W[t] for t in NAME])
