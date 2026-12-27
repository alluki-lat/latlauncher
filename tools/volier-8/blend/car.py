# Вольер 8 — ржавый седан без марки. Местные оси: X вперёд, Y влево, Z вверх
from lib import *
ST = np.array([(-2.10, .70, .48, .78, .80), (-2.06, .76, .42, .83, .855), (-1.95, .80, .38, .87, .895), (-1.55, .835, .33, .895, .93), (-1.05, .85, .30, .905, .945), (-.4, .86, .29, .905, .945), (.3, .86, .29, .90, .94), (.78, .855, .30, .895, .935), (1.25, .84, .32, .865, .905), (1.75, .81, .36, .825, .86), (1.98, .77, .42, .79, .815), (2.06, .70, .47, .745, .765)])
at = lambda x: [np.interp(x, ST[:, 0], ST[:, i]) for i in range(1, 5)]
def half(x):
    w, b, m, t = at(x); return [(w * .88, b), (w * .965, b + .05), (w, b + .20), (w * 1.005, (b + m) / 2 + .05), (w * .99, m - .11), (w * .962, m - .035), (w * .905, m), (w * .62, t - .006), (w * .31, t + .010), (0, t + .015)]
def ztop(x, y):
    H = half(x); a = abs(y); P = H[5:][::-1]; return np.interp(a, [p[0] for p in P], [p[1] for p in P])
def shell():
    V = []; F = []; m = 0
    for x in ST[:, 0]:
        H = half(x); R = [(-a, z) for a, z in H] + [(a, z) for a, z in H[-2::-1]] + [(H[0][0] * .5, H[0][1] - .01), (-H[0][0] * .5, H[0][1] - .01)]; m = len(R); V += [(x, y, z) for y, z in R]
    n = len(ST)
    for i in range(n - 1):
        for j in range(m): a, b = i * m + j, i * m + (j + 1) % m; F.append((a, b, b + m, a + m))
    F.append(tuple(range(m))[::-1]); F.append(tuple((n - 1) * m + j for j in range(m))); o = mk('car', V, F, None, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def split(o, inside):
    """делит грани на наружные и внутренние"""
    c = copy(o); 
    for q, keep in ((o, False), (c, True)):
        bm = bmesh.new(); bm.from_mesh(q.data); D = [f for f in bm.faces if bool(inside(f.calc_center_median(), f.normal)) != keep]; bmesh.ops.delete(bm, geom=D, context='FACES'); bm.to_mesh(q.data); bm.free()
    return o, c
def car(K, x, z, ry=0, tint=(.45, .62, .66), y=-.10, miss=(), hood=0, lean=0., bump=0, side=1):
    P = []; add = lambda o, k, t: P.append((o, k, t)); dk = (.10, .10, .11); ch = (1.05, 1.05, 1.02); seat = (.62, .40, .28); G = lambda s, l, k, t, r=(0, 0, 0), b=.004: add(box(s, l, None, b, 1, r), k, t)
    o = shell(); boolean(o, box((1.65, 1.44, .9), (-.125, 0, .87), None, 0)); W = [(sx * 1.29, sy) for sx in (1, -1) for sy in (1, -1)]
    for wx, sy in W: boolean(o, cyl(.395, .5, (wx, sy * .80, .33), (pi / 2, 0, 0), None, 22, 0))
    if hood: boolean(o, box((1.02, 1.20, .5), (1.38, 0, .88), None, 0))
    cab = lambda c: (-.951 < c.x < .701 and abs(c.y) < .7205 and c.z > .415); arc = lambda c: any(math.hypot(c.x - wx, c.z - .33) < .398 and abs(c.y) > .54 and c.y * sy > 0 and c.z > .2 for wx, sy in W); eng = lambda c: hood and .865 < c.x < 1.895 and abs(c.y) < .6005 and c.z > .625
    inn = lambda c, n: (cab(c) and not (n.z > .5 and c.z > .8)) or (arc(c) and (abs(n.y) < .3 or abs(c.y) < .62)) or (eng(c) and not (n.z > .5 and c.z > .74))
    o, i = split(o, inn); smoothA(o, 38); add(o, 'metal', tint); add(i, 'rust', (.30, .28, .27))
    # стойки и крыша
    for s in (1, -1):
        for a, b, w in (((.71, s * .755, .90), (.20, s * .60, 1.342), .032), ((-.96, s * .765, .905), (-.56, s * .60, 1.340), .055), ((-.13, s * .795, .90), (-.15, s * .622, 1.355), .034)): add(sweep([a, tuple((np.array(a) + b) / 2 + np.array((0, s * .018, .008))), b], [(-w, -.02), (w, -.02), (w, .02), (-w, .02)], up=(1, 0, 0)), 'metal', tint)
        add(tube([(.74, s * .80, .905), (.3, s * .815, .912), (-.4, s * .815, .916), (-1.0, s * .80, .912)], .014, None, 6), 'metal', ch); add(tube([(.22, s * .635, 1.372), (-.15, s * .652, 1.385), (-.58, s * .635, 1.372)], .012, None, 6), 'metal', tint)
        add(tube([(-1.95, s * .808, .60), (-1.70, s * .835, .60)], .010, None, 5), 'metal', ch); add(tube([(-.88, s * .866, .60), (.3, s * .872, .60), (.88, s * .866, .60)], .010, None, 5), 'metal', ch)
        # швы дверей
        for dx in (.66, -.13, -.86): H = half(dx); add(tube([(dx, s * (a + .0015), h) for a, h in H[1:7]], .0055, None, 5), 'rust', dk)
        for dx in (.02, -.76): G((.12, .022, .022), (dx, s * .872, .80), 'metal', ch, b=.008)
        if not hood: add(tube([(q, s * .66 * at(q)[0] / .85, ztop(q, .66 * at(q)[0] / .85) + .001) for q in (.80, 1.1, 1.4, 1.7, 1.97)], .0055, None, 5), 'rust', dk)
        add(tube([(q, s * .64 * at(q)[0] / .85, ztop(q, .64 * at(q)[0] / .85) + .001) for q in (-1.12, -1.4, -1.7, -2.03)], .0055, None, 5), 'rust', dk)
    rf = rbox((1.02, 1.30, .055), .026, 1, 4, (0, 0, .045), loc=(-.18, 0, 1.385), taper=lambda p: np.array([p[0], p[1] * (1 - .05 * abs(p[0])), p[2] - .03 * (p[0] / .5) ** 2 - .020 * (p[1] / .65) ** 2])); add(rf, 'metal', tint)
    if not hood: add(tube([(.795, a, ztop(.795, a) + .001) for a in np.linspace(-.66, .66, 7)], .0055, None, 5), 'rust', dk)
    add(tube([(-1.12, a, ztop(-1.12, a) + .001) for a in np.linspace(-.64, .64, 7)], .0055, None, 5), 'rust', dk)
    # стёкла
    add(mk('ws', [(-.965, -.73, .93), (-.965, .73, .93), (-.575, .585, 1.355), (-.575, -.585, 1.355)], [(0, 1, 2, 3)], None, 0), 'glass', (.55, .62, .60))
    if side: add(mk('ws', [(.70, -.72, .93), (.70, .1, .93), (.40, -.18, 1.18), (.225, -.40, 1.35), (.225, -.585, 1.355)], [(4, 3, 2, 1, 0)], None, 0), 'glass', (.65, .72, .70))
    # салон
    for s in (.36, -.36): add(rbox((.50, .52, .16), .05, 1, 1, .02, loc=(.05, s, .50)), 'rust', seat); add(rbox((.13, .50, .58), .05, 1, 1, .02, loc=(-.27, s, .82), rot=(0, -.20, 0)), 'rust', seat)
    add(rbox((.45, 1.36, .16), .05, 1, 1, .02, loc=(-.70, 0, .50)), 'rust', seat); G((.22, 1.40, .15), (.60, 0, .84), 'rust', (.25, .23, .22), b=.03); add(tube([(.36 + .085 * math.sin(a) * .5, .36 + .175 * math.cos(a), .90 + .175 * math.sin(a) * .85) for a in np.linspace(0, 2 * pi, 17)[:-1]], .011, None, 6, True), 'rust', (.2, .2, .2)); add(tube([(.37, .36, .90), (.56, .36, .80)], .014, None, 5), 'rust', (.2, .2, .2))
    # морда и корма
    G((.03, 1.00, .20), (2.052, 0, .612), 'rust', dk); [G((.022, .98, .011), (2.072, 0, .535 + j * .031), 'metal', ch, b=.003) for j in range(6)]; G((.024, .03, .19), (2.074, 0, .612), 'metal', ch)
    for s in (1, -1):
        add(lathe([(.075, -.03), (.100, -.03), (.112, -.005), (.108, .022), (.092, .026), (.084, .008), (.075, .004)], 20, (2.058, s * .612, .612), (0, pi / 2, 0), None, False), 'metal', ch); ok = not (s > 0 and miss); add(lathe([(0, .020), (.04, .017), (.082, .004)], 18, (2.058, s * .612, .612), (0, pi / 2, 0), None, False), 'lamp' if ok else 'rust', (.42, .42, .38) if ok else dk)
        add(rbox((.05, .27, .13), .018, 1, 1, .006, loc=(-2.085, s * .555, .685)), 'plast', (.85, .10, .07)); add(rbox((.05, .08, .13), .018, 1, 1, .006, loc=(-2.083, s * .375, .685)), 'plast', (1.2, .75, .30))
    G((.012, .40, .10), (-2.108, 0, .62), 'metal', (1.1, 1.1, 1.05), b=.003); pr = rrect(.055, .115, .022, 2)
    for e, tilt in ((1, 0), (-1, bump)):
        L = [(e * 1.80, -.865, .43), (e * 2.03, -.835, .43), (e * 2.15, -.70, .43), (e * 2.185, -.3, .43), (e * 2.19, 0, .43), (e * 2.185, .3, .43), (e * 2.15, .70, .43), (e * 2.03, .835, .43), (e * 1.80, .865, .43)]; q = sweep(L, [(b, a) for a, b in pr], up=(0, 0, 1)); 
        if tilt: q.data.transform(Matrix.Translation((e * 2.1, -.8, .43)) @ Matrix.Rotation(-tilt, 4, 'X') @ Matrix.Translation((-e * 2.1, .8, -.43)))
        add(q, 'metal', ch)
    # открытый капот и мотор
    if hood:
        X = np.linspace(.86, 1.90, 6); Y = np.linspace(-.60, .60, 7); V = [(a, b, ztop(a, b)) for a in X for b in Y] + [(a, b, ztop(a, b) - .022) for a in X for b in Y]; n = 7; k = 42; F = []
        for i in range(5):
            for j in range(6): a = i * n + j; F += [(a, a + n, a + n + 1, a + 1), (a + k, a + k + 1, a + k + n + 1, a + k + n)]
        E_ = [(0, j) for j in range(7)] + [(i, 6) for i in range(1, 6)] + [(5, j) for j in range(5, -1, -1)] + [(i, 0) for i in range(4, 0, -1)]
        for a, b in zip(E_, E_[1:] + E_[:1]): a, b = a[0] * n + a[1], b[0] * n + b[1]; F.append((a, b, b + k, a + k))
        q = mk('hood', V, F, None, 40); bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(q.data); bm.free(); q.data.transform(Matrix.Translation((.86, 0, .92)) @ Matrix.Rotation(-.95, 4, 'Y') @ Matrix.Translation((-.86, 0, -.92))); add(q, 'metal', tint)
        G((.62, .34, .20), (1.36, 0, .72), 'rust', (.75, .72, .70), b=.02); G((.55, .16, .07), (1.36, .02, .84), 'metal', (.45, .20, .12), b=.02); add(cyl(.13, .09, (1.30, .30, .82), seg=16, bev=.01), 'metal', dk); add(tube([(1.30, .30, .86), (1.2, .18, .90), (1.15, .06, .88)], .035, None, 8, res=4), 'rust', dk); G((.20, .17, .16), (1.72, -.42, .72), 'plast', (.2, .2, .22), b=.01); add(tube([(1.70, 0, .80), (1.55, -.10, .86), (1.5, -.22, .80)], .022, None, 7, res=4), 'rust', dk); G((.05, .78, .30), (1.84, 0, .70), 'rust', (.4, .38, .36)); add(tube([(1.84, -.55, .84), (1.35, -.57, 1.22)], .007, None, 5), 'metal', ch)
    # колёса
    for n_, (wx, sy) in enumerate(W):
        if n_ in miss:
            for q in range(3): G((.24, .115, .068), (wx + (.03 if q % 2 else -.02), sy * .66, .15 + q * .07), 'plast', (.75, .32, .22), (0, 0, .2 * q), .006)
            add(cyl(.10, .07, (wx, sy * .72, .33), (pi / 2, 0, 0), None, 14, .008), 'rust', (.8, .6, .5)); continue
        r = (0, 0, 0) if n_ > 1 else (0, 0, .28 if side else -.22); T = [lathe([(.205, -.088), (.285, -.098), (.312, -.080), (.323, -.045), (.323, .045), (.312, .080), (.285, .098), (.205, .088)], 18, cap=False), lathe([(0, .050), (.045, .050), (.055, .036), (.12, .012), (.160, .030), (.190, .075), (.212, .088), (.212, -.02)], 16, cap=False)]
        for t_, (k, c) in zip(T, (('rust', (.36, .34, .33)), ('metal', (.9, .9, .88)))): t_.data.transform(Matrix.Translation((wx, sy * .735, .325)) @ Euler(r).to_matrix().to_4x4() @ Matrix.Rotation(-sy * pi / 2, 4, 'X')); add(t_, k, c)
    M = Matrix.Translation((x, -z, y)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(lean, 4, 'X'); 
    for o, k, t in P: o.data.transform(M); K.add(o, k, t)
    c, q = math.cos(ry), math.sin(ry); L = lambda a, b: (x + a * c + b * q, z - a * q + b * c); K.col(x, z, 4.25, 1.72, -.2, y + .95, ry, 0); p = L(-.18, 0); K.col(p[0], p[1], 1.5, 1.4, y + .95, y + 1.42, ry, 0); return sum(tris(o) for o, *_ in P)
def loft(R):
    """оболочка по кольцам одинаковой длины: [(x, [(y, z), ...]), ...]"""
    V = [(x, y, z) for x, P in R for y, z in P]; m = len(R[0][1]); n = len(R); F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)] + [tuple(range(m))[::-1], tuple((n - 1) * m + j for j in range(m))]
    o = mk('loft', V, F, None, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return smoothA(o, 42)
def wheel(R, W, y0, s, x, z, seg=20):
    k = R / .323; T = [lathe([(.205 * k, -W * .45), (.285 * k, -W * .5), (.312 * k, -W * .41), (R, -W * .23), (R, W * .23), (.312 * k, W * .41), (.285 * k, W * .5), (.205 * k, W * .45)], seg, cap=False), lathe([(0, W * .30), (.05 * k, W * .30), (.062 * k, W * .20), (.13 * k, W * .05), (.165 * k, W * .16), (.19 * k, W * .40), (.212 * k, W * .45), (.212 * k, -.02)], max(12, seg - 4), cap=False)]
    for o in T: o.data.transform(Matrix.Translation((x, s * y0, z)) @ Matrix.Rotation(-s * pi / 2, 4, 'X'))
    return T
def truck(K, x, z, ry=0, tint=(.30, .42, .30), y=.04):
    P = []; add = lambda o, k, t: P.append((o, k, t)); dk = (.10, .10, .11); ch = (.95, .95, .92); wd = (.72, .82, .72); G = lambda s, l, k, t, r=(0, 0, 0), b=.004: add(box(s, l, None, b, 1, r), k, t)
    for s in (1, -1): G((6.1, .09, .20), (-.05, s * .42, .74), 'rust', (.55, .5, .47))
    for a in (-2.9, -1.4, .1, 1.5, 2.9): G((.09, .8, .16), (a, 0, .74), 'rust', (.55, .5, .47))
    # кабина
    c = rbox((1.14, 1.96, .82), .09, 2, 2, (0, .02, 0), loc=(1.50, 0, 1.22)); boolean(c, box((1.00, 1.80, .9), (1.50, 0, 1.40), None, 0)); ci = lambda q, n: abs(q.x - 1.50) < .502 and abs(q.y) < .902 and q.z > .94 and not (n.z > .5 and q.z > 1.5); c, i = split(c, ci); smoothA(c, 40); add(c, 'metal', tint); add(i, 'rust', (.34, .33, .30))
    for s in (1, -1):
        for a, b, w in (((2.03, s * .93, 1.60), (1.90, s * .90, 2.34), .035), ((.97, s * .93, 1.60), (.97, s * .90, 2.34), .05)): add(sweep([a, b], [(-w, -.025), (w, -.025), (w, .025), (-w, .025)], up=(1, 0, 0)), 'metal', tint)
        add(tube([(2.04, s * .985, 1.0), (2.03, s * 1.002, 1.3), (2.03, s * .97, 1.60)], .006, None, 5), 'rust', dk); add(tube([(1.02, s * .985, .95), (1.02, s * 1.002, 1.3), (1.02, s * .97, 1.60)], .006, None, 5), 'rust', dk); G((.13, .03, .025), (1.18, s * 1.004, 1.44), 'metal', ch, b=.008)
        G((.95, .30, .035), (1.42, s * .93, .70), 'metal', tint, b=.01); add(tube([(1.95, s * .97, 2.2), (2.02, s * 1.18, 2.18), (2.02, s * 1.2, 1.95)], .010, None, 5), 'rust', dk); G((.03, .17, .26), (2.03, s * 1.22, 1.92), 'rust', (.3, .3, .3), b=.01)
    add(rbox((1.16, 1.94, .11), .05, 1, 3, (0, 0, .05), loc=(1.45, 0, 2.38)), 'metal', tint); G((.05, 1.84, .16), (.96, 0, 1.68), 'metal', tint); G((.05, 1.84, .14), (.96, 0, 2.26), 'metal', tint); [G((.05, .56, .44), (.96, s * .64, 1.97), 'metal', tint) for s in (1, -1)]
    for s in (1, -1):
        if s > 0: add(mk('ws', [(2.03, .03, 1.62), (2.03, .90, 1.62), (1.905, .87, 2.32), (1.905, .03, 2.32)], [(0, 1, 2, 3)], None, 0), 'glass', (.5, .58, .54))
    add(sweep([(2.035, 0, 1.60), (1.905, 0, 2.34)], [(-.02, -.02), (.02, -.02), (.02, .02), (-.02, .02)], up=(1, 0, 0)), 'metal', tint); add(rbox((.46, 1.66, .16), .05, 1, 1, .02, loc=(1.28, 0, 1.18)), 'rust', (.6, .42, .3)); add(rbox((.12, 1.66, .5), .05, 1, 1, .02, loc=(1.06, 0, 1.48)), 'rust', (.6, .42, .3)); G((.16, 1.76, .18), (1.90, 0, 1.50), 'rust', (.3, .32, .3), b=.03)
    add(tube([(1.66 + .08 * math.sin(a), .42 + .22 * math.cos(a), 1.62 + .20 * math.sin(a)) for a in np.linspace(0, 2 * pi, 17)[:-1]], .013, None, 6, True), 'rust', (.2, .2, .2)); add(tube([(1.66, .42, 1.62), (1.86, .42, 1.42)], .016, None, 5), 'rust', (.2, .2, .2))
    # капот
    def ring(w, zb, zt, r): A = [(-w, zb), (-w, zt - r)] + [(-w + r - r * math.cos(a), zt - r + r * math.sin(a)) for a in np.linspace(.35, pi / 2, 4)]; return A + [(0, zt + .02)] + [(-q, h) for q, h in A[::-1]]
    add(loft([(2.04, ring(.66, .84, 1.58, .18)), (2.35, ring(.62, .84, 1.56, .18)), (2.75, ring(.56, .84, 1.48, .17)), (2.98, ring(.51, .84, 1.38, .15)), (3.04, ring(.47, .88, 1.30, .12))]), 'metal', tint); add(tube([(2.05, 0, 1.605), (2.4, 0, 1.585), (2.8, 0, 1.49), (3.0, 0, 1.40)], .014, None, 6), 'metal', ch)
    G((.02, .82, .40), (3.04, 0, 1.08), 'rust', dk); [G((.03, .022, .40), (3.055, -.36 + j * .09, 1.08), 'metal', tint, b=.005) for j in range(9)]; add(tube([(3.05, a, 1.08 + b) for a, b in rrect(.86, .44, .08, 3)], .016, None, 6, True), 'metal', tint)
    for s in (1, -1):
        for j in range(5): G((.18, .012, .02), (2.45, s * (.612 - .0), 1.12 + j * .055), 'rust', dk)
        A = [math.radians(q) for q in np.linspace(-12, 196, 14)]; add(sweep([(2.32 + .60 * math.cos(a), s * .84, .50 + .60 * math.sin(a)) for a in A], [(-.014, -.21), (.014, -.21), (.014, .21), (-.014, .21)], up=lambda i: (math.cos(A[i]), 0, math.sin(A[i]))), 'metal', tint)
        add(lathe([(.085, -.05), (.115, -.05), (.128, -.01), (.122, .025), (.105, .030), (.095, .008), (.085, .004)], 18, (2.86, s * .80, 1.12), (0, pi / 2, 0), None, False), 'metal', ch); add(lathe([(0, .022), (.05, .018), (.094, .004)], 16, (2.86, s * .80, 1.12), (0, pi / 2, 0), None, False), 'lamp' if s > 0 else 'rust', (.42, .42, .38) if s > 0 else dk); add(cyl(.10, .10, (2.80, s * .80, 1.12), (0, pi / 2, 0), None, 14, .02), 'metal', tint)
        add(cyl(.23, .80, (.40, s * .80, .60), (0, pi / 2, 0), None, 18, .03), 'metal', (.45, .47, .42) if s > 0 else tint)
        [add(tube([(.40 + e, s * .80 + .236 * math.cos(a), .60 + .236 * math.sin(a)) for a in np.linspace(0, 2 * pi, 15)[:-1]], .010, None, 4, True), 'rust', (.5, .45, .4)) for e in (-.22, .22)]
        G((.04, .30, .34), (-2.72, s * .82, .52), 'rust', (.18, .18, .19)); G((.05, .16, .09), (-3.10, s * .72, .78), 'plast', (.85, .1, .07), b=.01)
    add(rbox((.13, 2.12, .22), .035, 1, 1, .0, loc=(3.17, 0, .60)), 'metal', ch); [G((.10, .05, .16), (3.06, s * .42, .66), 'rust', dk) for s in (1, -1)]
    # кузов: доски, стойки, откинутый задний борт
    [G((3.86, .262, .05), (-1.16, -.96 + j * .275, 1.0), 'wood', (.85 + .08 * (j % 3), .8 + .06 * (j % 2), .74), b=.006) for j in range(8)]; [G((.10, 2.16, .10), (a, 0, .92), 'rust', (.5, .45, .42)) for a in (-2.8, -1.9, -1.0, -.1, .6)]
    for s in (1, -1): [G((3.86, .035, .165), (-1.16, s * 1.09, 1.12 + j * .185), 'wood', wd, b=.006) for j in range(3)]; [G((.07, .05, .66), (a, s * 1.125, 1.27), 'rust', (.5, .48, .45)) for a in (-3.0, -2.1, -1.2, -.3, .6)]
    [G((.035, 2.14, .165), (.76, 0, 1.12 + j * .185), 'wood', wd, b=.006) for j in range(3)]; [G((.165, 2.10, .035), (-3.115 - .03 * j, 0, .93 - j * .178), 'wood', wd, (0, pi / 2 - .16, 0), .006) for j in range(3)]
    for a in (-2.7, -1.2, .3): add(tube([(a, -1.08, 1.60), (a, -1.06, 2.15), (a, -.72, 2.62), (a, 0, 2.76), (a, .72, 2.62), (a, 1.06, 2.15), (a, 1.08, 1.60)], .022, None, 6, res=3), 'rust', (1.2, 1.1, 1.0))
    for w in (2.32, -.70, -2.05):
        for s in (1, -1):
            for o, (k, t) in zip(wheel(.46, .27, .86, s, w, .46), (('rust', (.36, .34, .33)), ('metal', (.62, .66, .58)))): add(o, k, t)
        add(cyl(.06, 1.5, (w, 0, .46), (pi / 2, 0, 0), None, 8, .01), 'rust', (.5, .45, .42))
    M = Matrix.Translation((x, -z, y)) @ Matrix.Rotation(ry, 4, 'Z')
    for o, k, t in P: o.data.transform(M); K.add(o, k, t)
    return sum(tris(o) for o, *_ in P)
if __name__ == '__main__':
    from kit import Kit
    a = sys.argv[1] if len(sys.argv) > 1 else 'car'; reset(20); K = Kit()
    if a == 'truck': print('треугольников', truck(K, 0, 0)); O = K.join_all(); shot('truck0', (0, 0, 1.0), 9.5, 35, 14, (1300, 800), 20, 38, floor=True, sun=4, ss=.6); shot('truck1', (0, 0, 1.0), 9.5, 215, 18, (1300, 800), 20, 38, floor=True, sun=4, ss=.6)
    else: print('треугольников', car(K, 0, 0, 0, (.45, .62, .66), 0, (0,), 0, .02, .10), car(K, 0, 3.4, 0, (.66, .22, .15), 0, (), 1, 0, 0, 0)); O = K.join_all(); shot('car0', (0, -1.2, .6), 8.2, 35, 14, (1300, 800), 20, 38, floor=True, sun=4, ss=.6); shot('car1', (0, 0, .7), 6.5, 205, 16, (1300, 800), 20, 38, floor=True, sun=4, ss=.6)
