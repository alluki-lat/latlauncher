# Вольер 8 — лаборатория (со светом, запечённым целиком) и вертолётная площадка на крыше
from kit import *
P = pi / 2
def lab(K):
    A, B, C, D, T = K.b, K.cy, K.col, K.dec, K.t; X, Z, H = 8.6, 6.4, 4.5; mint = (.62, .88, .78); wh = (1.02, 1.0, .94); st = (.55, .66, .62); dk = (.16, .18, .18)
    A('tile', 0, -.2, 0, 2 * X + .6, .2, 2 * Z + .6, (1.0, 1.0, .95)); C(0, 0, 40, 40, -1, 0, 0, 1)
    # стены: мятный низ, белый верх, планка
    for ax, c, a, b, ops in (('x', -Z - .15, -X, X, [(-5.2, 5.2, 1.0, 3.5)]), ('x', Z + .15, -X, X, [(-1.9, 1.9, 0, 3.1)]), ('z', -X - .15, -Z, Z, []), ('z', X + .15, -Z, Z, [])):
        n = K.noc; lo = [(p, q, l, min(u, 1.5)) for p, q, l, u in ops]; up = [(p, q, 1.5, u) for p, q, l, u in ops]; K.wall('wall', ax, c, a, b, 1.5, .3, lo, mint); K.wall('wall', ax, c, a, b, H, .3, up, wh, 1.5)
        s = 1 if c < 0 else -1; 
        for p, q in ([(a, b)] if not ops else [(a, ops[0][0]), (ops[0][1], b)]):
            m = (p + q) / 2; pos = (m, c + s * .17) if ax == 'x' else (c + s * .17, m); w = (q - p, .05) if ax == 'x' else (.05, q - p); A('wood', pos[0], 1.46, pos[1], w[0], .09, w[1], (.55, .42, .32), bev=.01); A('rust', pos[0], 0, pos[1], w[0], .14, w[1], (.5, .45, .42), bev=.01)
    A('wall', 0, H, 0, 2 * X + .6, .3, 2 * Z + .6, (1.05, 1.05, 1.0)); C(0, 0, 2 * X, 2 * Z, H, H + .3)
    # окно в пустыню
    for i in range(5): A('metal', -5.2 + i * 2.6, 1.0, -Z - .12, .14, 2.5, .3, st, bev=.02)
    A('metal', 0, .94, -Z - .08, 10.6, .1, .5, st, bev=.02); A('metal', 0, 3.46, -Z - .1, 10.6, .12, .4, st, bev=.02); A('glass', 0, 1.0, -Z - .2, 10.4, 2.5, .03, (.8, .95, .92)); C(0, -Z - .15, 11, .3, 0, H, 0, 1)
    for i in range(7): A('metal', 0, 3.42 - i * .085, -Z + .10, 10.3, .012, .11, (.85, .85, .8), rx=.45)
    # пульт под окном
    for i in range(4):
        x = -3.9 + i * 2.6; A('metal', x, 0, -Z + .52, 2.5, .8, .75, st, bev=.03); A('metal', x, .80, -Z + .58, 2.5, .05, .9, dk, bev=.015, rx=.13); [A('lamp', x - 1.0 + j * .26, .865 + .01 * (j % 2), -Z + .62 + .08 * (j % 2), .07, .02, .07, [(1, .1, .05), (.1, 1, .3), (1, .7, .1), (.2, .8, 1)][(i * 3 + j) % 4], rx=.13) for j in range(8)]; A('metal', x + .3, .84, -Z + .34, .52, .42, .34, (.8, .78, .7), bev=.05, seg=2); A('glass', x + .3, .90, -Z + .515, .40, .30, .02, (.05, .35, .28))
    C(0, -Z + .5, 10.6, .95, 0, 1.0)
    # отсек клонов: 4 капсулы у западной стены
    A('metal', -X + 1.0, 0, 0, 2.0, .22, 9.6, st, bev=.04); D('haz', -X + 1.98, .23, 0, .01, .01); C(-X + 1.0, 0, 2.0, 9.6, 0, .22, 0, 1); [D('haz', -X + 2.012, .11, -3.2 + i * 3.2, 3.2, .2, (1, 0, 0)) for i in range(3)]
    for i in range(4):
        z = -3.6 + i * 2.4; x = -X + .95; B('metal', x, .22, z, .72, .22, dk, 28, .03); B('metal', x, 2.32, z, .74, .36, dk, 28, .05); B('lamp', x, .44, z, .55, .02, (.35, 1, .75), 24, 0); B('lamp', x, 2.30, z, .5, .02, (.7, 1, .9), 24, 0); o = lathe([(.64, .44), (.64, 2.32)], 32, cap=False); xf(o, (x, -z, 0)); K.add(o, 'glass', (.6, 1, .88)); C(x, z, 1.4, 1.4, 0, 2.7)
        for s in (-1, 1): T('rust', [(x - .3, 2.6, z + s * .3), (x - .3, 3.2, z + s * .3), (x - .62, 3.6, z + s * .3), (x - .85, 3.6, z + s * .3)], .055, (.3, .32, .32), 8, 5)
        A('metal', x + .78, .22, z + .95, .22, 1.05, .3, (.7, .68, .6), .3, .03); A('lamp', x + .885, 1.05, z + .98, .02, .14, .2, (.2, 1, .6), .3)
    T('rust', [(-X + .25, 3.6, -5.8), (-X + .25, 3.6, 5.8)], .12, (.8, 1.1, 1.0), 10); T('rust', [(-X + .25, 3.9, -5.8), (-X + .25, 3.9, 5.8)], .07, (1.6, .8, .5), 8)
    # склад: прилавок и стеллажи у восточной стены
    A('wood', X - 1.55, 0, .2, .75, 1.02, 6.6, (.8, .66, .5), bev=.02); A('metal', X - 1.62, 1.02, .2, 1.0, .06, 6.8, st, bev=.015); C(X - 1.55, .2, .95, 6.8, 0, 1.08); 
    for z in (-2.6, .2, 3.0): A('metal', X - .35, 0, z, .06, 3.3, .06, st); [A('metal', X - .32, .5 + j * .85, z, .5, .04, 2.7, st) for j in range(4)]; [A('metal', X - .55, 0, z + s * 1.36, .05, 3.3, .05, st) for s in (-1, 1)]
    for i in range(46): z = -3.8 + K.rng.random() * 8; j = int(K.rng.integers(0, 4)); w = K.rng.uniform(.16, .4); A(['wood', 'metal', 'plast'][i % 3], X - .32, .54 + j * .85, z, .3, K.rng.uniform(.14, .5), w, [(1, .95, .85), (.3, .45, .5), (.75, .3, .2), (.8, .65, .25)][K.rng.integers(4)], K.rng.uniform(-.1, .1), .01)
    C(X - .35, .2, .6, 8.2, 0, 3.4); A('metal', X - 1.7, 3.1, .2, .1, .7, 5.2, (.16, .42, .38), bev=.02); [T('rust', [(X - 1.7, 3.8, z), (X - 1.7, H, z)], .02, (.4, .4, .4), 5) for z in (-2, 2.4)]
    A('metal', X - 1.6, 1.08, -2.4, .5, .5, .55, (.8, .78, .7), -P, .05, seg=2); A('glass', X - 1.865, 1.14, -2.4, .02, .36, .42, (.05, .35, .28)); A('metal', X - 1.62, 1.08, 2.7, .36, .3, .5, (.6, .2, .14), 0, .04); 
    # стол с картой
    o = lathe([(0, 0), (.62, 0), (.66, .05), (.5, .12), (.42, .5), (.6, .72), (1.34, .78), (1.42, .82), (1.42, .92), (1.34, .95), (0, .95)], 8, rot=(0, 0, pi / 8), cap=False, smooth=25); K.add(o, 'metal', st); B('lamp', 0, .95, 0, 1.12, .015, (.25, .95, 1), 8, 0, ry=pi / 8); o = frame(2.52, 2.52, 1.04, [(0, 0), (.08, 0), (.08, .05), (0, .05)], seg=2); bpy.data.objects.remove(o); C(0, 0, 2.5, 2.5, 0, .95, 0, 4); D('haz', 0, .5, 0, .01, .01)
    # дверь на крышу
    for s in (-1, 1): A('metal', s * .96, 0, Z + .2, 1.88, 3.1, .14, (.62, .5, .16), bev=.03); [A('rust', s * .96, .3 + j * .95, Z + .11, 1.6, .1, .06, (.6, .55, .5), bev=.01) for j in range(3)]; A('metal', s * 2.0, 0, Z + .05, .26, 3.3, .4, dk, bev=.03); B('lamp', s * 2.35, 3.15, Z - .05, .09, .12, (1, .12, .06), 12, .02)
    A('metal', 0, 3.1, Z + .05, 4.3, .3, .4, dk, bev=.03); D('haz', 0, 2.62, Z + .125, 3.7, .35, (0, 0, -1)); D('arrow', 0, 3.75, Z - .012, 1.0, .5, (0, 0, -1), roll=P); C(0, Z + .15, 4, .3, 0, 3.4); A('metal', 2.75, 1.0, Z - .05, .34, .5, .16, (.75, .7, .6), bev=.03); B('lamp', 2.75, 1.22, Z - .15, .085, .05, (.15, 1, .35), 14, .01, rx=P)
    D('nii', -5.4, 3.45, Z - .012, 4.2, .88, (0, 0, -1), tint=(.35, .5, .45)); D('days', 5.6, 2.9, Z - .012, 2.5, 1.25, (0, 0, -1)); D('note', 4.1, 1.95, Z - .012, 1.0, .68, (0, 0, -1)); D('quiet', -6.9, 2.0, Z - .012, .85, 1.28, (0, 0, -1)); D('smile', -5.7, 2.0, Z - .012, .85, 1.06, (0, 0, -1)); D('spider', -7.0, 2.9, -Z + .012, 1.2, 1.2, (0, 0, 1)); D('oil', 3.2, .006, 2.6, 1.4, 1.4, (0, 1, 0), (0, 0, -1)); [D('line', 0 + s * 2.1, .005, 4.1, 4.4, .12, (0, 1, 0), (1, 0, 0)) for s in (-1, 1)]; D('eight', 0, .006, 4.1, 1.7, 2.1, (0, 1, 0), (0, 0, -1), tint=(.9, .75, .3))
    # диван, кулер с маслом, кактус, доска
    c0 = (.50, .24, .14); A('rust', -4.6, .08, Z - .72, 2.3, .36, .85, c0, bev=.08, seg=2); A('rust', -4.6, .40, Z - .30, 2.3, .6, .24, c0, bev=.09, seg=2); [A('rust', -4.6 + s * 1.2, .08, Z - .72, .24, .62, .9, c0, bev=.09, seg=2) for s in (-1, 1)]; [A('rust', -4.6 + s * .52, .42, Z - .74, 1.02, .16, .78, tuple(q * 1.25 for q in c0), bev=.06, seg=2) for s in (-1, 1)]; C(-4.6, Z - .65, 2.6, 1.0, 0, .56, 0, 4)
    A('metal', 6.9, 0, Z - .5, .42, 1.0, .42, (.85, .84, .78), bev=.04); B('glass', 6.9, 1.0, Z - .5, .17, .46, (.55, .32, .08), 18, .05); C(6.9, Z - .5, .5, .5, 0, 1.4); B('rust', -7.6, .0, -5.4, .26, .42, (1.5, .7, .45), 16, .03, r2=.32); 
    g = (.16, .42, .20); o = lathe([(0, .3), (.13, .32), (.17, .5), (.18, .9), (.16, 1.2), (.09, 1.33), (0, 1.36)], 12, cap=False, smooth=70); xf(o, (-7.6, 5.4, 0)); K.add(o, 'plast', g); [K.add(tube([(-7.6 + s * .14, 5.4, .75), (-7.6 + s * .34, 5.4, .80), (-7.6 + s * .36, 5.4, 1.05 + .1 * s)], .07, None, 8, res=4), 'plast', g) for s in (-1, 1)]; C(-7.6, -5.4, .7, .7, 0, 1.4)
    A('wood', 5.9, 1.25, -Z + .06, 2.3, 1.5, .06, (.5, .4, .3), bev=.015); A('metal', 5.9, 1.31, -Z + .095, 2.16, 1.38, .02, (.10, .22, .18)); D('spider', 5.45, 2.1, -Z + .11, .85, .85, (0, 0, 1)); D('run', 6.45, 1.75, -Z + .11, 1.0, .5, (0, 0, 1), tint=(1.2, 1.1, 1)); D('arrow', 6.3, 2.35, -Z + .11, .7, .35, (0, 0, 1), roll=.5)
    # потолок: лампы, лотки, трубы, вентилятор
    LA = [(-5, -2.6), (0, -2.6), (5, -2.6), (-5, 2.4), (0, 2.4), (5, 2.4)]
    for x, z in LA: A('metal', x, H - .18, z, 2.3, .1, .5, (.8, .8, .76), bev=.02); [A('lamp', x, H - .21, z + s * .12, 2.1, .04, .07, (.92, 1, .95)) for s in (-1, 1)]; [T('rust', [(x + s * .9, H, z), (x + s * .9, H - .1, z)], .012, (.4, .4, .4), 4) for s in (-1, 1)]
    for z, r, t in ((-.4, .11, (.8, 1.1, 1.0)), (0, .06, (1.6, .8, .5)), (.3, .08, (.7, .7, .72))): T('rust', [(-X, H - .22, z), (X, H - .22, z)], r, t, 9)
    [A('rust', x, H - .36, 0, .06, .36, 1.0, (.5, .5, .5)) for x in (-6, -2.5, 2.5, 6)]; A('metal', 3, H - .5, 5.0, .9, .5, 2.6, (.75, .78, .75), bev=.04); [A('metal', 3, H - .52, 4.1 + j * .22, .8, .03, .06, dk) for j in range(9)]
    for i in range(4): T('rust', [(X, H - .3, -4 + i * .18), (X - 1.2, H - .35 - .1 * i, -4 + i * .2), (X - 2.4, H - .05, -4.2 + i * .25)], .018, [(.2, .2, .2), (1.2, .3, .2), (.2, .4, 1), (.9, .8, .2)][i], 5, 5)
    return LA
def pad(K):
    A, B, C, D, T = K.b, K.cy, K.col, K.dec, K.t; R = 13.; wt = (1.0, .97, .9); st = (.55, .66, .62)
    A('conc', 0, -.4, 0, 2 * R + 1.2, .4, 2 * R + 1.2, (.92, .9, .86)); C(0, 0, 60, 60, -3, 0, 0, 1); D('H', 0, .012, 0, 13, 13, (0, 1, 0), (0, 0, -1)); 
    for s in (-1, 1): A('conc', s * (R + .3), 0, 0, .4, .95, 2 * R + 1.2, wt, bev=.04); A('conc', 0, 0, s * (R + .3), 2 * R + 1.2, .95, .4, wt, bev=.04); C(s * (R + .4), 0, .8, 2 * R + 2, 0, 9, 0, 1); C(0, s * (R + .4), 2 * R + 2, .8, 0, 9, 0, 1); [D('haz', s * (R + .095), .5, -9 + i * 6, 4.8, .3, (-s, 0, 0)) for i in range(4)]; [D('haz', -9 + i * 6, .5, s * (R + .095), 4.8, .3, (0, 0, -s)) for i in range(4)]
    for i in range(14):
        a = 2 * pi * i / 14; x, z = 8.3 * math.cos(a), 8.3 * math.sin(a); B('metal', x, 0, z, .13, .07, (.3, .32, .32), 10, .01); B('lamp', x, .07, z, .08, .05, (1, .62, .15) if i % 2 else (.2, 1, .5), 10, .01)
    # выход с лестницы
    A('plast', -9.5, 0, 11.2, 5.2, 3.0, 3.4, (.72, .92, .84), bev=.03, c=0); A('conc', -9.5, 3.0, 11.2, 5.7, .22, 3.9, wt, bev=.03); A('metal', -9.5, .05, 9.47, 1.9, 2.3, .12, (.62, .5, .16), bev=.03); D('haz', -9.5, 2.0, 9.40, 1.8, .22, (0, 0, -1)); D('exit', -9.5, 2.62, 9.49, 1.3, .43, (0, 0, -1)); A('lamp', -9.5, 2.84, 9.40, .7, .06, .12, (1, .9, .7))
    # вентиляция, баки, ящики, мачта, колдун
    for x, z, r in ((9.6, 9.8, 0), (11.2, 6.6, P), (-11, -9.8, .0)): A('metal', x, .12, z, 2.0, 1.25, 1.5, (.8, .8, .76), r, .05, 0); [B('metal', x + math.cos(r) * s * .5, 1.37, z - math.sin(r) * s * .5, .38, .06, (.25, .27, .27), 18, .01) for s in (-1, 1)]; [A('metal', x + math.sin(r) * .76, .3 + j * .16, z + math.cos(r) * .76, 1.7, .05, .04, (.3, .32, .32), r) for j in range(6)]
    B('metal', 10.6, .3, -10.6, 1.35, 2.3, (.75, .8, .78), 24, .08, 0); [T('rust', [(10.6 + 1.38 * math.cos(a), h, -10.6 + 1.38 * math.sin(a)) for a in np.linspace(0, 2 * pi, 21)], .03, (1.2, 1.1, 1), 5) for h in (.9, 1.9)]; T('rust', [(9.3, .6, -10.6), (8.3, .6, -10.6), (8.0, .4, -11.6), (8, .1, -12.6)], .08, (1.2, 1.1, 1), 8, 4)
    for x, z, y, a, r in ((-4.6, 11.7, 0, 1, .1), (-3.4, 11.8, 0, .9, -.15), (-4.1, 11.75, 1, .8, .3), (11.6, -4.2, 0, 1, .2)): K.crate(x, z, y, a, r)
    K.barrel(2.4, 12.2, 0, (.6, .2, .12)); K.barrel(3.1, 12.0, 0, (.2, .35, .4)); 
    mx, mz = -11.4, -4.0; [T('rust', [(mx + a, 0, mz + b), (mx + a * .4, 7.5, mz + b * .4)], .05, (1.8, .5, .3), 6) for a in (-.5, .5) for b in (-.5, .5)]; [T('rust', [(mx - .5 * k, h, mz - .5 * k), (mx + .5 * k, h, mz - .5 * k), (mx + .5 * k, h, mz + .5 * k), (mx - .5 * k, h, mz + .5 * k), (mx - .5 * k, h, mz - .5 * k)], .025, (1.6, 1.5, 1.4), 4) for h, k in ((1.5, .88), (3, .76), (4.5, .64), (6, .52), (7.4, .42))]; B('lamp', mx, 7.6, mz, .12, .22, (1, .08, .04), 10, .03); C(mx, mz, 1.2, 1.2, 0, 7); o = lathe([(.0, 0), (.5, .08), (.95, .36), (1.2, .75), (1.17, .77), (.92, .42), (.48, .13), (0, .05)], 24, cap=False, smooth=70); o.data.transform(Matrix.Translation((mx + .3, -mz + .55, 5.2)) @ Matrix.Rotation(-1.1, 4, 'X')); K.add(o, 'metal', wt)
    T('rust', [(12.6, 0, 12.6), (12.6, 4.4, 12.6)], .05, (1.6, 1.5, 1.4), 8)
    # большая вывеска над краем, соседние корпуса внизу
    for i in range(5): T('rust', [(-8 + i * 4, .9, -R - .5), (-8 + i * 4, 4.4, -R - .5)], .07, (.9, .85, .8), 6); T('rust', [(-8 + i * 4, .9, -R + .2), (-8 + i * 4, 3.6, -R - .45)], .045, (.9, .85, .8), 5)
    A('metal', 0, 2.2, -R - .55, 17.4, 2.5, .14, (.13, .36, .32), bev=.03); D('nii', 0, 3.45, -R - .47, 11.2, 2.33, (0, 0, 1))
    A('plast', 0, -14, 0, 2 * R + .4, 13.6, 2 * R + .4, (.72, .92, .84)); 
    for s in (-1, 1):
        for f in range(4):
            for i in range(6): A('glass', -10 + i * 4, -12.6 + f * 3.3, s * (R + .22), 2.4, 1.6, .06, (.25, .4, .42)); A('glass', s * (R + .22), -12.6 + f * 3.3, -10 + i * 4, .06, 1.6, 2.4, (.25, .4, .42))
    for x, z, w, d, h in ((-30, 4, 22, 16, 8), (28, -8, 20, 24, 6), (4, 34, 34, 18, 5.2), (-26, -26, 14, 12, 11)): A('plast', x, -14, z, w, h, d, (.95, .9, .8), bev=.05); A('conc', x, -14 + h, z, w + .8, .4, d + .8, wt, bev=.05); [A('metal', x + (i - 1) * w * .28, -14 + h + .4, z + (i % 2 - .5) * d * .4, 2.4, 1.2, 1.8, (.8, .8, .76), i * .2, .05) for i in range(3)]
    for x, z in ((-46, -14), (-46, 2)): B('metal', x, -14, z, 6, 9, (.8, .82, .8), 28, .3); o = lathe([(6, 0), (5.2, 1.4), (3, 2.5), (0, 2.9)], 28, cap=False, smooth=70); xf(o, (x, -z, -5)); K.add(o, 'metal', (.8, .82, .8))
    o = lathe([(7, 0), (6.8, 2.2), (5.6, 4.6), (3.4, 6.2), (0, 6.9)], 24, cap=False, smooth=60); xf(o, (26, 34, -14)); K.add(o, 'corr', (.8, .85, .82))
    for i in range(5):
        for j in range(3): A('glass', 40 + j * 5.4, -12.4, 14 + i * 4.2, 4.6, .1, 2.6, (.05, .10, .22), rx=-.5); B('rust', 40 + j * 5.4, -14, 14 + i * 4.2, .09, 1.8, (1.4, 1.4, 1.4), 6, 0)
def spot(x, y, z, d, e, ang=2.6, r=.3, col=(1, 1, 1)): l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SPOT')); link(l); l.location = (x, -z, y); l.rotation_euler = Vector((d[0], -d[2], d[1])).to_track_quat('-Z', 'Y').to_euler(); l.data.energy = e; l.data.spot_size = ang; l.data.spot_blend = .7; l.data.shadow_soft_size = r; l.data.color = col; return l
def area(x, y, z, w, h, e, col, d=(0, -1, 0)): l = bpy.data.objects.new('a', bpy.data.lights.new('a', 'AREA')); link(l); l.location = (x, -z, y); l.rotation_euler = Vector((d[0], -d[2], d[1])).to_track_quat('-Z', 'Y').to_euler(); l.data.shape = 'RECTANGLE'; l.data.size = w; l.data.size_y = h; l.data.energy = e; l.data.color = col; return l
if __name__ == '__main__':
    a = sys.argv[1:]; which = 'pad' if 'pad' in a else 'lab'; reset(16); K = Kit(); r = (pad if which == 'pad' else lab)(K); O = K.join_all(); print(which, sum(tris(o) for o in O.values()), len(K.C)); json.dump(dict(C=K.C), open(OUT + which + '.json', 'w'), separators=(',', ':')); S = bpy.context.scene; S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 5; W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']; st = [O[k] for k in O if k not in ('decal', 'glass')]
    def lights():
        for x, z in r: area(x, 4.24, z, 2.1, .4, 62, (.90, 1, .95))
        for i in range(4): spot(-7.65, 2.26, -3.6 + i * 2.4, (0, -1, 0), 46, 1.7, .3, (.35, 1, .75)); area(-7.0, .9, -3.6 + i * 2.4, .4, .9, 3.5, (.3, 1, .7), (1, 0, 0))
        area(0, 1.0, 0, 1.6, 1.6, 22, (.25, .9, 1), (0, 1, 0)); [spot(6.6, 3.7, z, (.1, -1, 0), 85, 1.9, .1, (1, .66, .32)) for z in (-2.4, .2, 2.8)]; [spot(s * 2.3, 3.0, 5.9, (0, -1, -.4), 16, 2.6, .1, (1, .12, .06)) for s in (-1, 1)]
        s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); link(s); s.rotation_euler = Vector((.42, -.80, -.62)).to_track_quat('-Z', 'Y').to_euler(); s.data.energy = 9; s.data.color = (1, .72, .42); s.data.angle = .02; bg.inputs[0].default_value = (.62, .60, .58, 1); bg.inputs[1].default_value = .9
    if 'look' in a:
        if which == 'lab':
            lights(); 
            for k in ('glass',): O[k].hide_render = True
            c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(c); S.camera = c; c.data.angle = 1.35; S.render.resolution_x, S.render.resolution_y = 1200, 720; S.cycles.samples = 48
            for i, (p, t) in enumerate((((6.0, -5.2, 2.4), (-6, 3, 1.1)), ((-5.8, 5.0, 2.6), (6, -3, 1.0)))): c.location = p; c.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = SHOT + f'lab{i}.png'; bpy.ops.render.render(write_still=True)
        else: shot('pad0', (0, 0, 0), 46, 30, 24, (1200, 760), 24, 45, floor=False, sun=4, ss=.6)
    if 'fast' in a:
        lightmap_uv(st, 2048); from PIL import Image; [Image.new('RGB', (64, 64), (150, 0 if which == 'pad' else 150, 90 if which == 'pad' else 140)).save(OUT + which + f'_l{q}.webp') for q in ('', 's')]; Image.new('RGB', (64, 32), (120, 125, 120)).save(OUT + 'lab_env.webp'); pk = Pack(); [pk.mesh(o, k, uv1=k not in ('decal', 'glass'), color=True, tang=False) for k, o in O.items()]; pk.write(which)
    if 'export' in a:
        RES = 2048; lightmap_uv(st, RES); [setattr(O[k], 'hide_render', True) for k in ('decal', 'glass') if k in O]; en = lambda c, s: np.sqrt(np.clip(np.dstack([nlm(c[..., i], 5) for i in range(3)]) / s, 0, 1))
        if which == 'lab':
            lights(); lm = bake_light(st, RES, 72, {'DIRECT', 'INDIRECT'}); np.save('/tmp/lab_l.npy', lm.astype(np.float16)); print('p99', np.percentile(lm, [50, 90, 99, 99.8])); save('lab_l', en(lm, 4.0), 90, None, (1, 2))
            # панорама для отражений
            for k in O: O[k].hide_render = False
            c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(c); S.camera = c; c.data.type = 'PANO'; c.data.panorama_type = 'EQUIRECTANGULAR'; c.location = (0, -2.2, 1.7); c.rotation_euler = (P, 0, 0); S.render.resolution_x, S.render.resolution_y = 1024, 512; S.cycles.samples = 64; S.view_settings.view_transform = 'Standard'; S.render.filepath = '/tmp/lab_env.png'; S.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); from PIL import Image; Image.open('/tmp/lab_env.png').convert('RGB').save(OUT + 'lab_env.webp', quality=88)
        else:
            bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1; c0 = bake_light(st, RES, 64, {'DIRECT', 'INDIRECT'}); bg.inputs[1].default_value = 0; s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); link(s); s.rotation_euler = Vector((-.62, .55, -.56)).to_track_quat('-Z', 'Y').to_euler(); s.data.energy = 3.14; s.data.angle = .02; c2 = bake_light(st, RES, 48, {'INDIRECT'}); save('pad_l', np.dstack([en(c0, 1)[..., 0], np.zeros((RES, RES)), en(c2, .5)[..., 0]]), 86, None, (1, 2))
        pk = Pack(); [pk.mesh(o, k, uv1=k not in ('decal', 'glass'), color=True, tang=False) for k, o in O.items()]; pk.write(which)
