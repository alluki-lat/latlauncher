# Осколки — фарфоровые фигуры и их черепки. Форма считается полем расстояний (SDF), наружу — лёгкие сетки в a/pieces.bin
# python3 pieces.py <папка a/ игры> [только эти фигуры, например NB]
import sys, json, os, numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates, gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification, trimesh

OUT = sys.argv[1] if len(sys.argv) > 1 else 'a'
ONLY = sys.argv[2] if len(sys.argv) > 2 else 'PNBRQK'
STEP = float(os.environ.get('STEP', '0.0085'))
SHARDS = 14

def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r): q = [(p[i] - c[i]) / r[i] for i in range(3)]; n = np.sqrt(q[0]**2 + q[1]**2 + q[2]**2); return (n - 1) * min(r)
def ball(p, c, r): return np.sqrt((p[0]-c[0])**2 + (p[1]-c[1])**2 + (p[2]-c[2])**2) - r
def box(p, c, h, rd=.01):
    q = [np.abs(p[i] - c[i]) - (h[i] - rd) for i in range(3)]
    o = np.sqrt(sum(np.maximum(v, 0)**2 for v in q)); return o + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - rd
def cap(p, a, b, ra, rb):
    a = np.array(a, float); b = np.array(b, float); d = b - a; L = d @ d
    t = np.clip(((p[0]-a[0])*d[0] + (p[1]-a[1])*d[1] + (p[2]-a[2])*d[2]) / L, 0, 1)
    return np.sqrt((p[0]-a[0]-t*d[0])**2 + (p[1]-a[1]-t*d[1])**2 + (p[2]-a[2]-t*d[2])**2) - (ra + (rb - ra) * t)

def polydist(P, X, Y):  # знаковое расстояние до многоугольника
    d = np.full(X.shape, 1e9); s = np.zeros(X.shape, bool); n = len(P)
    for i in range(n):
        x0, y0 = P[i]; x1, y1 = P[(i + 1) % n]; ex, ey = x1 - x0, y1 - y0; L = ex*ex + ey*ey
        if L < 1e-14: continue
        t = np.clip(((X - x0) * ex + (Y - y0) * ey) / L, 0, 1); d = np.minimum(d, (X - x0 - t*ex)**2 + (Y - y0 - t*ey)**2)
        c = ((y0 > Y) != (y1 > Y)); s ^= c & (X < (x1 - x0) * (Y - y0) / (y1 - y0 + 1e-15) + x0)
    d = np.sqrt(d); return np.where(s, -d, d)

class Grid2:
    def __init__(s, P, x0, x1, y0, y1, st=.004): s.x0, s.y0, s.st = x0, y0, st; X, Y = np.meshgrid(np.arange(x0, x1, st), np.arange(y0, y1, st), indexing='ij'); s.d = polydist(P, X, Y).astype(np.float32)
    def __call__(s, X, Y): return map_coordinates(s.d, [(X - s.x0) / s.st, (Y - s.y0) / s.st], order=1, mode='nearest')

def curve(pts, n=14):  # гладкая ломаная через точки (сентростремительный Катмулл — Ром)
    P = np.array(pts, float); out = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i-1, 0)], P[i], P[i+1], P[min(i+2, len(P)-1)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * ((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t*t + (-p0+3*p1-3*p2+p3)*t**3))
    out.append(P[-1]); return np.array(out)

def lathe(p, pts):  # тело вращения: профиль (радиус, высота) снизу вверх
    c = curve(pts); c[:, 0] = np.maximum(c[:, 0], 0); L = np.vstack([c, c[::-1] * [-1, 1]])
    top = max(q[1] for q in pts); g = Grid2(L, -.02, .62, -.12, top + .14); return g(np.sqrt(p[0]**2 + p[2]**2), p[1])

# ───────── фигуры: клетка доски = 1, y вверх, фигура смотрит в +z ─────────
def pawn(p):
    d = lathe(p, [(0, 0), (.27, 0), (.300, .022), (.305, .062), (.285, .105), (.225, .150), (.158, .235), (.122, .335), (.116, .40), (.135, .435), (.187, .462), (.196, .487), (.176, .512), (.120, .530), (.09, .55), (0, .56)])
    return smin(d, ball(p, (0, .665, 0), .172), .028)

def rook(p):
    d = lathe(p, [(0, 0), (.305, 0), (.336, .024), (.342, .070), (.322, .118), (.262, .168), (.214, .262), (.196, .390), (.198, .490), (.222, .555), (.268, .598), (.292, .628), (.300, .670), (.304, .78), (.306, .885), (.292, .902), (0, .905)])
    r = np.sqrt(p[0]**2 + p[2]**2); cup = np.maximum(r - .205, .755 - p[1]); d = smax(d, -cup, .022)
    a = np.arctan2(p[2], p[0]) + np.pi / 6; k = np.pi / 3; a = (a + k/2) % k - k/2; sl = np.maximum(np.abs(a) * np.maximum(r, .05) - .052, .800 - p[1]); return smax(d, -sl, .020)

def bishop(p):
    d = lathe(p, [(0, 0), (.295, 0), (.326, .024), (.332, .068), (.310, .114), (.245, .164), (.176, .255), (.132, .385), (.118, .520), (.122, .575), (.150, .605), (.205, .630), (.214, .655), (.192, .680), (.130, .698), (.105, .715), (.128, .745), (.172, .805), (.186, .865), (.172, .930), (.132, 1.000), (.082, 1.056), (.046, 1.086), (0, 1.095)])
    d = smin(d, ball(p, (0, 1.122, 0), .054), .012)
    n = np.array([0, np.sin(.62), np.cos(.62)]); q = (p[1] - .985) * n[1] + (p[2] - .07) * n[2]; s = np.maximum(np.abs((p[1]-.985)*n[2] - (p[2]-.07)*n[1]) - .019, -(p[2] - .010)); s = np.maximum(s, -(p[1] - .84)); return smax(d, -s, .014)

def queen(p):
    d = lathe(p, [(0, 0), (.325, 0), (.358, .026), (.364, .074), (.342, .124), (.272, .178), (.198, .280), (.152, .430), (.134, .590), (.132, .690), (.150, .735), (.212, .766), (.232, .792), (.216, .820), (.160, .842), (.138, .868), (.150, .930), (.188, 1.020), (.236, 1.110), (.252, 1.160), (.236, 1.176), (0, 1.18)])
    r = np.sqrt(p[0]**2 + p[2]**2); cup = ell(p, (0, 1.215, 0), (.195, .135, .195)); d = smax(d, -cup, .02)
    a = np.arctan2(p[2], p[0]); k = np.pi / 4; b = (a + k/2) % k - k/2; q = np.sqrt((np.sin(b) * r)**2 + (p[1] - 1.196)**2) - .064; q = np.maximum(q, .12 - r); d = smax(d, -q, .022)
    d = smin(d, lathe(p, [(0, 1.02), (.150, 1.03), (.158, 1.07), (.128, 1.150), (.070, 1.205), (0, 1.222)]), .015); return smin(d, ball(p, (0, 1.262, 0), .066), .016)

def king(p):
    d = lathe(p, [(0, 0), (.335, 0), (.370, .026), (.376, .076), (.352, .128), (.282, .184), (.208, .290), (.164, .440), (.146, .610), (.144, .720), (.162, .768), (.228, .800), (.248, .828), (.230, .857), (.170, .880), (.148, .908), (.158, .970), (.190, 1.060), (.222, 1.125), (.232, 1.160), (.220, 1.186), (.182, 1.208), (.110, 1.236), (.060, 1.256), (0, 1.262)])
    a = np.arctan2(p[2], p[0]); r = np.sqrt(p[0]**2 + p[2]**2); d = d + .008 * (np.cos(a * 8) * .5 + .5) * np.clip((p[1] - .92) / .07, 0, 1) * np.clip((1.15 - p[1]) / .05, 0, 1)
    # крест крупный и чуть откинут назад: сверху видно его лицо
    ca, sa = np.cos(.38), np.sin(.38); y0 = 1.255; Yr = (p[1] - y0) * ca - p[2] * sa; Zr = (p[1] - y0) * sa + p[2] * ca
    X, Y = np.abs(p[0]), Yr - .190; v = np.maximum(X - (.040 + .034 * np.clip(np.abs(Y) / .16, 0, 1)**2), np.abs(Y + .025) - .185); h = np.maximum(np.abs(Y - .012) - (.040 + .032 * np.clip(X / .14, 0, 1)**2), X - .142)
    c = smax(smin(v, h, .025), np.abs(Zr) - .036, .024) - .008; return smin(d, c, .030)

def knight(p):
    d = lathe(p, [(0, 0), (.302, 0), (.334, .024), (.340, .070), (.320, .118), (.268, .160), (.244, .196), (.250, .226), (.236, .256), (0, .27)])
    # силуэт сбоку: голова смотрит в +z, координаты (z, y)
    S = curve([(.218, .200), (.238, .300), (.240, .390), (.205, .470), (.148, .540), (.122, .600), (.140, .640), (.196, .632), (.262, .596), (.318, .574), (.362, .592), (.384, .640), (.376, .694), (.338, .742), (.286, .796), (.240, .862), (.196, .930), (.150, .982), (.112, 1.004), (.060, 1.006), (-.010, .996), (-.092, .960), (-.170, .890), (-.226, .790), (-.256, .670), (-.262, .540), (-.250, .420), (-.240, .310), (-.235, .200)], 10)
    g = Grid2(np.vstack([S, [[-.235, .12], [.218, .12]]]), -.5, .62, .05, 1.3); z, y, x = p[2], p[1], np.abs(p[0]); s = g(z, y)
    neck = np.interp(y, [.2, .32, .45, .60, .75, .9, 1.02], [.200, .176, .150, .128, .112, .095, .070]); head = np.interp(z, [-.3, .05, .14, .22, .30, .39], [1, 1, .98, .86, .72, .60]); w = neck * head
    h = smax(s, x - w, .085); q = (x, y, z)
    h = smin(h, ell(q, (.052, .742, .118), (.078, .098, .104)), .05)                 # скула
    h = smin(h, ell(q, (.034, .640, .318), (.046, .052, .058)), .035)                # храп
    h = smin(h, ell(q, (.070, .846, .168), (.036, .026, .050)), .022)                # надбровье
    h = smax(h, -ell(q, (.112, .812, .176), (.026, .021, .030)), .012)               # глазница
    h = smin(h, ball(q, (.0905, .812, .176), .0195), .004)                           # глаз
    h = smax(h, -ell(q, (.078, .654, .352), (.019, .014, .020)), .012)               # ноздря
    h = smax(h, -cap(q, (.03, .606, .372), (.085, .628, .268), .008, .010), .010)    # рот
    h = smax(h, -cap(q, (.128, .60, .150), (.108, .70, .215), .010, .006), .020)     # край челюсти
    ear = cap(q, (.052, .985, .062), (.068, 1.108, .030), .040, .008); ear = smax(ear, -cap(q, (.066, 1.005, .092), (.074, 1.085, .054), .017, .006), .01); h = smin(h, ear, .018)
    # грива: пряди накладываются друг на друга вдоль гребня и ложатся на шею
    M = curve([(.075, 1.004), (-.025, .998), (-.115, .950), (-.190, .868), (-.240, .764), (-.262, .644), (-.262, .520), (-.248, .410), (-.236, .330)], 12)
    for i, k in enumerate(np.linspace(.0, .97, 11)):
        j = int(k * (len(M) - 1)); a = M[j]; tn = M[min(j + 3, len(M) - 1)] - M[max(j - 3, 0)]; tn = tn / np.linalg.norm(tn); nn = np.array([-tn[1], tn[0]]); nn = nn if nn @ (np.array([.02, .6]) - a) > 0 else -nn
        e = a + tn * .085 + nn * (.120 + .012 * (i % 2)); f = a + tn * .030 + nn * .060; we = lambda y: float(np.interp(y, [.2, .32, .45, .60, .75, .9, 1.02], [.200, .176, .150, .128, .112, .095, .070]))
        m = smin(cap(q, (.016, a[1], a[0]), (we(f[1]) * .74, f[1], f[0]), .046, .040), cap(q, (we(f[1]) * .74, f[1], f[0]), (we(e[1]) * .97, e[1], e[0]), .036, .010), .02); h = smin(h, m, .010)
    h = smin(h, cap(q, (.0, 1.02, .095), (.0, .930, .212), .030, .010), .014)         # чёлка
    return smin(d, h, .042)

SHAPE = dict(P=(pawn, .345, .88, 2300, 11), N=(knight, .43, 1.16, 5200, 12), B=(bishop, .37, 1.22, 3300, 12), R=(rook, .38, .95, 3600, 12), Q=(queen, .40, 1.37, 4400, 13), K=(king, .41, 1.68, 4000, 14))

def warp(p):  # трещины не прямые: та же формула стоит в шейдере js/piece.js
    x, y, z = p; return (x + .022*np.sin(17*y + 2.1) + .012*np.sin(31*z + .7), y + .022*np.sin(15*z + 1.3) + .012*np.sin(29*x + 4.1), z + .022*np.sin(16*x + 3.7) + .012*np.sin(33*y + 5.2))

def march(F, org, st, lvl=0.):
    F = np.pad(F, 1, constant_values=1.); v, f, _, _ = marching_cubes(F, lvl, spacing=(st, st, st)); v = v + org - st; f = f[:, ::-1] if trimesh.Trimesh(v, f, process=False).volume < 0 else f; return v, f

def simplify(v, f, n):
    if len(f) <= n: return v.astype(np.float32), f
    a, b = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=n, agg=4); return a, b

def grad(fn, v, e=.004):
    p = v.T.astype(np.float64); g = np.stack([fn((p[0]+e, p[1], p[2])) - fn((p[0]-e, p[1], p[2])), fn((p[0], p[1]+e, p[2])) - fn((p[0], p[1]-e, p[2])), fn((p[0], p[1], p[2]+e)) - fn((p[0], p[1], p[2]-e))], 1); return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)

def curv(fn, v, e=.014): p = v.T.astype(np.float64); c = fn((p[0], p[1], p[2])); s = 0
def curvature(fn, v, e=.016):
    p = v.T.astype(np.float64); c = fn(tuple(p)); s = -6 * c
    for i in range(3):
        for k in (e, -e): q = [p[0], p[1], p[2]]; q[i] = q[i] + k; s = s + fn(tuple(q))
    return s / e  # > 0 — ребро наружу, < 0 — складка

rng = np.random.default_rng(5); HEM = []
while len(HEM) < 128:
    d = rng.normal(size=3); n = np.linalg.norm(d)
    if n > .1: HEM.append(d / n)
HEM = np.array(HEM)
def ao(mesh, v, n):
    acc = np.zeros(len(v)); wt = np.zeros(len(v)); o = v + n * .006
    for d in HEM:
        c = n @ d; k = c > .02
        if not k.any(): continue
        dd = np.repeat(d[None], k.sum(), 0); hit = mesh.ray.intersects_any(o[k], dd); vis = np.where(hit, 0., 1.)
        if d[1] < 0: t = o[k][:, 1] / -d[1]; vis = np.where(hit, 0., np.clip(t / 1.2, 0, 1) * .75)
        acc[k] += vis * c[k]; wt[k] += c[k]
    return acc / np.maximum(wt, 1e-6)

CACHE = os.environ.get('CACHE', '/tmp/oskolki-pieces'); os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True); chunks = []; off = 0; meta = {'step': STEP, 'p': {}}
def push(a):
    global off; b = a.tobytes(); pad = (4 - len(b) % 4) % 4; chunks.append(b + b'\0' * pad); r = [off, len(a.ravel())]; off += len(b) + pad; return r
Q16 = 16000.
for name in 'PNBRQK':  # каждая фигура считается отдельно и кладётся в кэш; файл собирается из всех
    if name not in ONLY: continue
    fn, R, H, tris, nsh = SHAPE[name]; ax = np.arange(-R, R + STEP, STEP); ay = np.arange(-.02, H + STEP, STEP); X, Y, Z = np.meshgrid(ax, ay, ax, indexing='ij'); p = (X, Y, Z); F = fn(p).astype(np.float32)
    hv, hf = march(F, np.array([-R, -.02, -R]), STEP); hi = trimesh.Trimesh(hv, hf, process=False); v, f = simplify(hv, hf, tris); n = grad(fn, v); a = ao(hi, v, n); c = np.clip(curvature(fn, v) * 2.2 * .5 + .5, 0, 1)
    # семена трещин: равномерно по поверхности
    sr = np.random.default_rng(100 + 'PNBRQK'.index(name)); pts, _ = trimesh.sample.sample_surface(hi, 4000, seed=100 + 'PNBRQK'.index(name)); S = [pts[sr.integers(len(pts))]]
    while len(S) < nsh: dd = np.min([np.linalg.norm(pts - s, axis=1) for s in S], 0) * (.75 + .5 * sr.random(len(pts))); S.append(pts[np.argmax(dd)])
    S = np.array(S) * [.8, 1, .8]
    # черепки: полая скорлупа, рассечённая по ячейкам Вороного
    st2 = .0135; ax2 = np.arange(-R, R + st2, st2); ay2 = np.arange(-.02, H + st2, st2); X2, Y2, Z2 = np.meshgrid(ax2, ay2, ax2, indexing='ij'); p2 = (X2, Y2, Z2); F2 = fn(p2).astype(np.float32); shell = np.maximum(F2, -(F2 + .050)); W = np.stack(warp(p2)); D = np.stack([((W - s[:, None, None, None])**2).sum(0) for s in S]); SH = []
    for i in range(nsh):
        cell = np.full(F2.shape, -1e9)
        for j in range(nsh):
            if j != i: cell = np.maximum(cell, (D[i] - D[j]) / (2 * np.linalg.norm(S[i] - S[j])))
        G = np.maximum(shell, cell + .002)
        if (G < 0).sum() < 12: continue
        idx = np.argwhere(G < .03); lo = np.maximum(idx.min(0) - 1, 0); hi2 = idx.max(0) + 2; sub = G[lo[0]:hi2[0], lo[1]:hi2[1], lo[2]:hi2[2]]; sv, sf = march(sub, np.array([ax2[lo[0]], ay2[lo[1]], ax2[lo[2]]]), st2); sv, sf = simplify(sv, sf, 230); tm = trimesh.Trimesh(sv, sf, process=False); sn = np.array(tm.vertex_normals); cen = (sv.min(0) + sv.max(0)) / 2; glaze = np.clip(1 - np.abs(fn(tuple(sv.T.astype(np.float64)))) / .012, 0, 1) * (np.einsum('ij,ij->i', sn, grad(fn, sv)) > .35); SH.append((sv - cen, sn, sf, cen, glaze))
    sv = np.concatenate([s[0] for s in SH]); ids = np.concatenate([np.full(len(s[0]), k) for k, s in enumerate(SH)]); base = np.cumsum([0] + [len(s[0]) for s in SH]); si = np.concatenate([s[2] + base[k] for k, s in enumerate(SH)])
    np.savez(f'{CACHE}/{name}.npz', v=np.round(v * Q16).astype(np.int16), n=np.round(np.c_[n, np.zeros(len(n))] * 127).astype(np.int8), a=np.round(np.c_[np.clip(a, 0, 1), c] * 255).astype(np.uint8), i=f.astype(np.uint16), seeds=np.round(S, 4), box=np.array([v[:, 1].max(), np.abs(v[:, 0]).max()]), sv=np.round(np.c_[sv * Q16, ids]).astype(np.int16), sn=np.round(np.c_[np.concatenate([s[1] for s in SH]), np.concatenate([s[4] for s in SH])] * 127).astype(np.int8), si=si.astype(np.uint16), sc=np.round([s[3] for s in SH], 4)); print(name, 'verts', len(v), 'tris', len(f), 'shards', len(SH), 'tris', len(si), 'ao', round(float(a.min()), 2), round(float(a.mean()), 2))
for name in 'PNBRQK':
    z = np.load(f'{CACHE}/{name}.npz'); meta['p'][name] = {'v': push(z['v']), 'n': push(z['n']), 'a': push(z['a']), 'i': push(z['i']), 'seeds': z['seeds'].round(4).tolist(), 'h': round(float(z['box'][0]), 3), 'r': round(float(z['box'][1]), 3), 'sh': {'v': push(z['sv']), 'n': push(z['sn']), 'i': push(z['si']), 'c': z['sc'].round(4).tolist()}}
open(OUT + '/pieces.bin', 'wb').write(b''.join(chunks)); json.dump(meta, open(OUT + '/pieces.json', 'w'), separators=(',', ':')); print('bytes', off)
