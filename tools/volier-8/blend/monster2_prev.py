# быстрый просмотр форм: python3 monster2_prev.py [шаг]
import os, subprocess, sys
from lib import *
from skimage import measure
Q = 2.
GR = {'b': (-.72, -1.72, -.62, 1.44, 4.24, 1.42, .008), 's': (-.24, -1.70, .16, .48, .52, .80, .0032), 'u': (-.01, -1.92, .38, .25, .30, .56, .0030), 'd': (-.01, -1.90, .19, .23, .29, .36, .0030), 'a': (-.12, -.30, -.09, 2.44, .42, .24, .0036), 'l': (-.15, -.16, -.16, 4.02, .33, .34, .0061)}
def grid(k, q=1.):
    if not os.path.exists('/tmp/mon2_sdf'): subprocess.run('gcc -O3 -march=native -ffast-math -fopenmp -o /tmp/mon2_sdf mon2_sdf.c -lm', shell=True, check=True, cwd=os.path.dirname(os.path.abspath(__file__)))
    x, y, z, X, Y, Z, h = GR[k]; h *= q; n = [int(a / h) + 1 for a in (X, Y, Z)]; subprocess.run(['/tmp/mon2_sdf', k, *map(str, (x, y, z)), *map(str, n), str(h), f'/tmp/p_{k}.raw'], check=True); g = np.fromfile(f'/tmp/p_{k}.raw', np.float32).reshape(n); v, f, _, _ = measure.marching_cubes(g, 0); return v * h + np.array([x, y, z]), f[:, ::-1]
if __name__ == "__main__":
    Q = float(sys.argv[1]) if len(sys.argv) > 1 else 2.
    from monster import tomesh
    reset(24); fl = material('fl', flat((.62, .56, .48), .5)); dk = material('dk', flat((.10, .07, .06), .4)); red = material('rd', flat((.35, .04, .03), .3)); OB = {}
    for k in 'bsuda': v, f = grid(k, Q); OB[k] = tomesh(k, v, f, {'b': dk, 's': red, 'a': dk}.get(k, fl)); print(k, len(f))
    for k in 'ud': o = copy(OB[k]); xf(o, sc=(-1, 1, 1))
    xf(OB['a'], (.235, -.90, -.02), (0, .9, -1.2)); o = copy(OB['a']); xf(o, sc=(-1, 1, 1))
    eym = material('ey', lambda n: dict(col=(1, .8, .5), rough=.1, emit=((1, .75, .4), 8)))
    for s in (-1, 1): xf(lathe([(math.sin(t), math.cos(t)) for t in np.linspace(0, pi, 9)], 14, mat=dk, smooth=80), (s * .083, -1.795, .632), sc=.046); xf(lathe([(math.sin(t), math.cos(t)) for t in np.linspace(0, pi, 7)], 10, mat=eym, smooth=80), (s * .083, -1.832, .632), sc=.012)
    shot('mm0', (0, -1.72, .54), 1.5, 0, 0, (700, 800), 24, 28, floor=False, sun=3, ss=.5, bgc=(.02, .025, .03)); shot('mm1', (0, -1.6, .54), 1.7, 42, 8, (700, 800), 24, 28, floor=False, sun=3, ss=.5, bgc=(.02, .025, .03)); shot('mm2', (0, .1, .2), 7, 60, 16, (1300, 800), 24, 38, floor=False, sun=3, ss=.5, bgc=(.02, .025, .03))
