# Осколки — силуэты фигур и треснувшее название для интерфейса: js/art.js
import json, sys, numpy as np, trimesh, os
from shapely.geometry import Polygon, LineString, MultiPolygon, box
from shapely.ops import unary_union, split
from shapely import affinity
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
OUT = sys.argv[1]; CACHE = os.environ.get('CACHE', '/tmp/oskolki-pieces')
# ── силуэты: проекция 3D-модели, конь — сбоку
sil = {}
for n in 'PNBRQK':
    z = np.load(f'{CACHE}/{n}.npz'); v = z['v'] / 16000.; f = z['i'].reshape(-1, 3); u = v[:, 2] if n == 'N' else v[:, 0]; y = v[:, 1]
    P = unary_union([Polygon([(u[a], y[a]), (u[b], y[b]), (u[c], y[c])]).buffer(1e-5) for a, b, c in f]).buffer(.004).buffer(-.004); P = max(P.geoms, key=lambda g: g.area) if P.geom_type == 'MultiPolygon' else P
    P = P.simplify(.0035); b = P.bounds; k = min(43 / (b[3] - b[1]), 40 / (b[2] - b[0])); mx = (b[0] + b[2]) / 2; pt = lambda q, k=k, mx=mx, y0=b[1]: f'{24 + (q[0] - mx) * k:.1f} {45.5 - (q[1] - y0) * k:.1f}'
    d = 'M' + 'L'.join(pt(q) for q in P.exterior.coords[:-1]) + 'Z'
    if n == 'B': d += 'M' + 'L'.join(pt(q) for q in [(.028, .79), (.135, .985), (.112, 1.012), (.0, .81)]) + 'Z'
    if n == 'N': d += 'M' + 'L'.join(pt(q) for q in [(.150, .835), (.196, .845), (.205, .812), (.165, .800)]) + 'Z'
    sil[n] = d
# ── название: буквы расколоты, швы залиты золотом
ft = TTFont('com900.ttf'); gs = ft.getGlyphSet(); cm = ft.getBestCmap(); upm = ft['head'].unitsPerEm
def outline(ch, dx):
    pen = DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(pen); C = []; cur = []
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            p0 = cur[-1]; off = list(a[:-1]); end = a[-1]
            for i, c in enumerate(off):
                e = end if i == len(off) - 1 else ((c[0] + off[i+1][0]) / 2, (c[1] + off[i+1][1]) / 2)
                for t in np.linspace(0, 1, 9)[1:]: cur.append(((1-t)**2*p0[0] + 2*(1-t)*t*c[0] + t*t*e[0], (1-t)**2*p0[1] + 2*(1-t)*t*c[1] + t*t*e[1]))
                p0 = e
        elif op == 'curveTo':
            p0 = cur[-1]; c1, c2, e = a
            for t in np.linspace(0, 1, 13)[1:]: cur.append(tuple((1-t)**3*p0[k] + 3*(1-t)**2*t*c1[k] + 3*(1-t)*t*t*c2[k] + t**3*e[k] for k in (0, 1)))
        elif op in ('closePath', 'endPath'): C.append(cur)
    P = None
    for c in C:
        q = Polygon([(x + dx, y) for x, y in c]).buffer(0); P = q if P is None else P.symmetric_difference(q)
    return P, gs[cm[ord(ch)]].width
rng = np.random.default_rng(11); x = 0; L = []
for ch in 'ОСКОЛКИ': P, w = outline(ch, x); L.append(P); x += w - 12
word = unary_union(L); bx = word.bounds; H = bx[3] - bx[1]
def crack(p0, p1, amp, n=7):
    a, b = np.array(p0, float), np.array(p1, float); d = b - a; nn = np.array([-d[1], d[0]]) / np.linalg.norm(d); pts = [a + d * t + nn * rng.normal() * amp * np.sin(t * np.pi) ** .5 for t in np.linspace(0, 1, n)]; return LineString(pts)
cuts = []
for i, P in enumerate(L):
    a = P.bounds; w = a[2] - a[0]; h = a[3] - a[1]; m = 60
    if i % 3 == 0: cuts += [(i, crack((a[0] - m, a[1] + h * .34), (a[2] + m, a[1] + h * .72), 22)), (i, crack((a[0] + w * .46, a[1] + h * .5), (a[0] + w * .74, a[1] - m), 14, 5))]
    elif i % 3 == 1: cuts += [(i, crack((a[0] - m, a[1] + h * .72), (a[2] + m, a[1] + h * .22), 20))]
    else: cuts += [(i, crack((a[0] + w * .15, a[3] + m), (a[2] + m * .4, a[1] + h * .12), 18)), (i, crack((a[0] - m, a[1] + h * .30), (a[0] + w * .52, a[1] + h * .52), 10, 5))]
shards = []; seams = []
for i, P in enumerate(L):
    G = [P]
    for j, c in cuts:
        if j != i: continue
        N = []
        for g in G:
            try: N += [q for q in split(g, c).geoms]
            except Exception: N.append(g)
        G = [q for g in N for q in (g.geoms if hasattr(g, 'geoms') else [g])]
    cx, cy = P.centroid.x, P.centroid.y; T = []
    for g in G:
        if g.area < 60: continue
        a = rng.normal() * .8; q = affinity.rotate(g, a, origin='centroid'); d = np.array([g.centroid.x - cx, g.centroid.y - cy]); d = d / (np.linalg.norm(d) + 1e-6); q = affinity.translate(q, d[0] * 9, d[1] * 9); q = q.buffer(-6.5, join_style=2); T.append(q)
    shards.append(T); full = unary_union([t.buffer(26, join_style=2) for t in T]).buffer(-23.5); body = unary_union([t for t in T]); seams.append(full.difference(body.buffer(.6)).buffer(-.8).buffer(1.6))
S = 1000 / (bx[2] - bx[0]); f2 = lambda q: f'{(q[0] - bx[0]) * S:.1f} {(bx[3] - q[1]) * S:.1f}'
def path(g):
    out = ''; gg = g.geoms if hasattr(g, 'geoms') else [g]
    for p in gg:
        if p.is_empty or p.geom_type != 'Polygon' or p.area < 40: continue
        p = p.simplify(.8)
        for r in [p.exterior, *p.interiors]: out += 'M' + 'L'.join(f2(q) for q in r.coords[:-1]) + 'Z'
    return out
art = {'sil': sil, 'title': {'w': 1000, 'h': round(H * S, 1), 'shards': [[path(t) for t in T] for T in shards], 'gold': [path(s) for s in seams]}}
open(OUT, 'w', encoding='utf-8').write('// Собрано tools/oskolki/svg.py: силуэты фигур и треснувшее название\nexport default ' + json.dumps(art, ensure_ascii=False, separators=(',', ':')) + ';\n'); print(len(json.dumps(art)), 'bytes', 'h', art['title']['h'])
