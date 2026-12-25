# Лепит кота из гладких форм (SDF) и сохраняет лёгкие сетки в cats.bin
import numpy as np, json, struct, sys
from skimage import measure
import fast_simplification as fs

def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

class G:
    def __init__(s, lo, hi, step):
        s.lo = np.array(lo, float); s.st = step
        ax = [np.arange(l, h + step, step) for l, h in zip(lo, hi)]
        s.x, s.y, s.z = np.meshgrid(*ax, indexing='ij')
        s.x = s.x.astype(np.float32); s.y = s.y.astype(np.float32); s.z = s.z.astype(np.float32)
    def ell(s, c, r, rx=0, rz=0):
        x, y, z = s.x - c[0], s.y - c[1], s.z - c[2]
        if rx: ca, sa = np.cos(rx), np.sin(rx); y, z = y * ca + z * sa, -y * sa + z * ca
        if rz: ca, sa = np.cos(rz), np.sin(rz); x, y = x * ca + y * sa, -x * sa + y * ca
        k0 = np.sqrt((x / r[0])**2 + (y / r[1])**2 + (z / r[2])**2)
        k1 = np.sqrt((x / r[0]**2)**2 + (y / r[1]**2)**2 + (z / r[2]**2)**2)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    def cap(s, a, b, ra, rb):
        a, b = np.array(a, float), np.array(b, float); d = b - a
        t = np.clip(((s.x - a[0]) * d[0] + (s.y - a[1]) * d[1] + (s.z - a[2]) * d[2]) / (d @ d), 0, 1)
        return np.sqrt((s.x - a[0] - d[0] * t)**2 + (s.y - a[1] - d[1] * t)**2 + (s.z - a[2] - d[2] * t)**2) - (ra + (rb - ra) * t)
    def mesh(s, f, tris):
        v, t, _, _ = measure.marching_cubes(f, 0, spacing=(s.st,) * 3)
        v = v + s.lo
        t = t[:, ::-1]
        v, t = fs.simplify(v.astype(np.float32), t.astype(np.int32), target_reduction=max(0, 1 - tris / len(t)))
        # нормали
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
        n = np.zeros_like(v)
        for i in range(3): np.add.at(n, t[:, i], fn)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        c = v.mean(0)
        if ((v - c) * n).sum() < 0: t = t[:, ::-1]; n = -n
        return v, n, t

P = {}
S = .028
# ---- тело: сидит, лапы вперёд. Перед = +z, верх = +y
g = G((-.95, -.12, -.95), (.95, 1.45, .95), S)
f = g.ell((0, .52, -.12), (.52, .56, .50))                       # попа и живот
f = smin(f, g.ell((0, .92, .02), (.37, .48, .34)), .22)          # грудь
f = smin(f, g.ell((0, .80, .20), (.27, .34, .22)), .14)          # манишка
f = smin(f, g.ell((0, 1.22, .03), (.27, .22, .25)), .12)         # шея
for q in (-1, 1):
    f = smin(f, g.ell((.40 * q, .34, .03), (.24, .33, .38), rx=-.15), .10)   # бедро
    f = smin(f, g.ell((.44 * q, .085, .40), (.155, .10, .22)), .07)          # задняя лапа
    leg = g.cap((.20 * q, .86, .18), (.175 * q, .14, .36), .150, .105)       # передняя лапа
    leg = smin(leg, g.ell((.175 * q, .095, .42), (.135, .105, .165)), .06)
    for d in (-.055, .055):
        leg = smax(leg, -g.cap((.175 * q + d, .10, .60), (.175 * q + d, .20, .545), .012, .010), .03)
    f = smin(f, leg, .06)
f = np.maximum(f, -g.y - .005)
P['body'] = g.mesh(f, 5200)

# ---- голова, центр в нуле
g = G((-.80, -.62, -.62), (.80, .66, .74), S * .92)
f = g.ell((0, .02, 0), (.56, .47, .46))
f = smin(f, g.ell((0, .16, -.02), (.46, .38, .42)), .16)
for q in (-1, 1):
    f = smin(f, g.ell((.30 * q, -.14, .14), (.27, .235, .27)), .13)          # щёки
    f = smin(f, g.ell((.105 * q, -.165, .44), (.135, .105, .115)), .045)     # подушечки усов
    f = smax(f, -g.ell((.225 * q, .055, .50), (.155, .165, .13)), .07)       # глазницы
f = smin(f, g.ell((0, -.06, .42), (.095, .12, .14)), .08)                   # переносица
f = smin(f, g.ell((0, -.27, .30), (.17, .11, .19)), .07)                     # подбородок
P['head'] = g.mesh(f, 5200)

# ---- ухо, основание в нуле, смотрит вверх, раковина вперёд
g = G((-.30, -.12, -.20), (.30, .52, .22), .018)
t = np.clip((g.y + .05) / .50, 0, 1)
w = .235 * (1 - t)**.72 + .012; d = .105 * (1 - t)**.6 + .012
f = (np.sqrt((g.x / w)**2 + (g.z / d)**2) - 1) * np.minimum(w, d)
f = np.maximum(f, g.y - .44); f = np.maximum(f, -g.y - .09)
t2 = np.clip((g.y - .02) / .37, 0, 1); w2 = .165 * (1 - t2)**.8 + .004
f = smax(f, -((np.sqrt((g.x / w2)**2 + ((g.z - .10) / .115)**2) - 1) * np.minimum(w2, .1)), .02)
P['ear'] = g.mesh(f, 900)

# ---- хвост: дугой вбок и вверх, основание в нуле
pts = [(0, 0, 0), (.0, -.10, -.28), (.16, -.14, -.52), (.42, -.06, -.62), (.62, .14, -.58), (.68, .38, -.50), (.60, .58, -.46)]
from scipy.interpolate import CubicSpline
cs = CubicSpline(np.arange(len(pts)), np.array(pts)); q = cs(np.linspace(0, len(pts) - 1, 22))
g = G((-.25, -.40, -.92), (.95, .85, .22), .03)
f = None
for i in range(len(q) - 1):
    r = lambda k: .115 + .03 * np.sin(np.pi * min(1, k / 20)) - (.03 if k > 19 else 0)
    c = g.cap(q[i], q[i + 1], r(i), r(i + 1)); f = c if f is None else smin(f, c, .03)
P['tail'] = g.mesh(f, 1300)

out = b''; idx = {}
for k, (v, n, t) in P.items():
    lo, hi = v.min(0), v.max(0)
    q = np.round((v - lo) / (hi - lo) * 65535).astype('<u2'); nn = np.round(n * 127).astype('i1')
    e = {'nv': len(v), 'nt': len(t), 'lo': lo.round(5).tolist(), 'hi': hi.round(5).tolist(), 'o': len(out)}
    b = q.tobytes() + t.astype('<u2').tobytes() + nn.tobytes(); b += b'\0' * (-len(b) % 4)
    out += b; idx[k] = e; print(k, len(v), len(t), lo.round(2), hi.round(2))
open('src/cats.bin', 'wb').write(out); json.dump(idx, open('src/cats.json', 'w')); print(len(out))
