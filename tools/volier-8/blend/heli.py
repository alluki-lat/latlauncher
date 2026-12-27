# Вольер 8 — вертолёт «Стрекоза», винты, лебёдка, клешня. Нос смотрит в -Y
from lib import *
# сечения фюзеляжа: y, центр z, полуширина, верх, низ, степень суперэллипса
ST = [(-2.62, -.30, .05, .05, .05, 2.), (-2.56, -.30, .34, .26, .24, 2.1), (-2.38, -.27, .60, .46, .40, 2.2), (-2.05, -.18, .81, .70, .56, 2.35), (-1.6, -.05, .93, .92, .72, 2.6), (-1.0, .02, .98, 1.02, .82, 2.9), (-.3, .03, 1.0, 1.05, .85, 3.0), (.5, .04, 1.0, 1.04, .85, 3.0), (1.1, .08, .95, .98, .80, 2.8), (1.7, .20, .76, .78, .62, 2.5), (2.3, .36, .50, .52, .40, 2.3), (3.0, .48, .33, .33, .27, 2.1), (4.2, .60, .24, .24, .20, 2.), (5.4, .72, .18, .18, .16, 2.), (6.35, .80, .14, .15, .13, 2.), (6.55, .82, .05, .06, .05, 2.)]
Y = np.array([s[0] for s in ST]); from scipy.interpolate import PchipInterpolator as PI
FN = [PI(Y, np.array([s[k] for s in ST])) for k in range(1, 6)]
def L(y, th, off=0):
    """точка на борту: y — вдоль, th — угол от верха (0) к левому борту (+X)"""
    y = min(max(y, Y[0]), Y[-1]); cz, w, t, b, e = [float(f(y)) for f in FN]; c, s = math.cos(th), math.sin(th); h = t if c > 0 else b; x = math.copysign(abs(s) ** (2 / e), s) * w; z = math.copysign(abs(c) ** (2 / e), c) * h; p = Vector((x, y, cz + z))
    if off:
        d = 1e-3; a = L(y + .02, th) - L(y - .02, th); q = L(y, th + d * 20) - L(y, th - d * 20); n = q.cross(a); n.normalize(); n = n if n.x * x + n.z * z > 0 else -n; p += n * off
    return p
def loft(ys, m, mat):
    v = [L(y, 2 * pi * j / m) for y in ys for j in range(m)]; f = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(ys) - 1) for j in range(m)]; f += [tuple(range(m)), tuple((len(ys) - 1) * m + j for j in range(m))[::-1]]
    o = mk('fus', v, f, mat, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return smoothA(o, 60)
def patch(y0, y1, t0, t1, r, off, mat, seg=4, rings=(1, .66, .33), edge=0., shape=None, up=0.):
    """накладка на борт: скруглённый прямоугольник в координатах (y, угол)"""
    w, h = y1 - y0, t1 - t0; P = rrect(w, h * 1.0, min(r, w * .49, h * .49), seg); P = [shape(*p) for p in P] if shape else P; n = len(P); v = []; f = []; cy, ct = (y0 + y1) / 2, (t0 + t1) / 2; lay = [(1 + .0, 0.0)] + [(k, off) for k in rings]
    if edge: lay = [(1, 0), (1, off + edge), (1 - .10, off + edge), (1 - .10, off - .002)]
    for k, o_ in lay: v += [L(cy + a * k, ct + b * k, o_ + up) for a, b in P]
    for i in range(len(lay) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    if not edge: v.append(L(cy, ct, off + up)); f += [((len(lay) - 1) * n + j, (len(lay) - 1) * n + (j + 1) % n, len(v) - 1) for j in range(n)]
    o = mk('patch', v, f, mat, 0); me = o.data; c = Vector((0, cy, .1)); 
    bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); s = sum(((q.calc_center_median() - c).dot(q.normal) * q.calc_area()) for q in bm.faces); 
    if s < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); return smoothA(o, 50)
def build():
    INK = (22, 22, 24, 255); CR = (236, 228, 206, 255)
    def T(n, w, h, L_, bg=None): return image(n, w, h, lambda d, F, k: ([d.rounded_rectangle((0, 0, w * k, h * k), 8 * k, fill=bg)] if bg else []) + [d.text((x * k, y * k), s, font=F(z, 'c'), fill=c, anchor='mm') for s, x, y, z, c in L_])
    nii = T('nii', 512, 96, [('НИИ «ПЕСОК»', 256, 48, 80, (12, 74, 68, 255))]); num = T('num', 256, 128, [('СТ-08', 128, 64, 96, CR)]); pal = T('pal', 256, 80, [('ПАЛЫЧ', 128, 40, 66, (12, 74, 68, 255))]); hz = image('hz2', 512, 48, lambda d, F, k: [d.rectangle((0, 0, 512 * k, 48 * k), fill=(236, 186, 28, 255))] + [d.polygon([(x * k, 48 * k), ((x + 24) * k, 48 * k), ((x + 48) * k, 0), ((x + 24) * k, 0)], fill=INK) for x in range(-48, 512, 48)])
    def grin(d, F, k):
        d.polygon([(6 * k, 20 * k), (128 * k, 52 * k), (250 * k, 20 * k), (232 * k, 84 * k), (128 * k, 122 * k), (24 * k, 84 * k)], fill=(120, 20, 18, 255))
        for i in range(9): x = 14 + i * 25.6; y = 20 + 32 * (1 - abs(x + 13 - 128) / 122); d.polygon([(x * k, y * k), ((x + 25) * k, (20 + 32 * (1 - abs(min(x + 25, 250) - 128) / 122)) * k), ((x + 12.5) * k, (y + 24) * k)], fill=(240, 234, 214, 255))
        for i in range(8): x = 32 + i * 24.4; y = 84 + 38 * (1 - abs(x + 12 - 128) / 104); d.polygon([(x * k, (84 + 38 * (1 - abs(x - 128) / 104)) * k), ((x + 24) * k, (84 + 38 * (1 - abs(x + 24 - 128) / 104)) * k), ((x + 12) * k, (y - 22) * k)], fill=(240, 234, 214, 255))
    gr = image('grin', 256, 128, grin)
    def livery(n, c):
        """низ — кремовый, верх — бирюза, полоса — рыжая"""
        x, y, z = n.sep(); line = n.add(-.10, n.mul(n.ss(y, 1., 5.), .62)); up = n.ss(n.sub(z, line), -.004, .004); st = n.mul(n.ss(n.sub(z, line), -.115, -.107), n.m('SUBTRACT', 1, n.ss(n.sub(z, line), -.035, -.027))); wear = n.ss(n.noise(9, 5, .65), .3, .72); teal = n.mix((.045, .23, .215), (.075, .30, .275), wear); crm = n.mix((.62, .57, .46), (.72, .68, .58), wear); org = (.62, .17, .035)
        c = n.mix(crm, teal, up); c = n.mix(c, org, st); F = 0.
        for im, M, sz, dp in [(nii, facing((1, 0, 0), at=(1.0, .55, -.50)), (1.55, .28), .5), (nii, facing((-1, 0, 0), at=(-1.0, .55, -.50)), (1.55, .28), .5), (num, facing((1, 0, 0), at=(.3, 3.6, .56)), (.62, .3), .4), (num, facing((-1, 0, 0), at=(-.3, 3.6, .56)), (.62, .3), .4), (pal, facing((1, -.15, 0), at=(.95, -1.12, -.46)), (.56, .17), .3), (pal, facing((-1, -.15, 0), at=(-.95, -1.12, -.46)), (.56, .17), .3), (gr, facing((0, -1, -.35), at=(0, -2.45, -.50)), (1.04, .44), .5)]: c, f = n.decal(c, im, M, sz, dp, mask=True); F = n.m('MAXIMUM', F, f)
        soot = n.mul(n.ss(y, .9, 2.4), n.mul(n.ss(n.noise(4, 5, .6, .4, n.map((3, .5, 3))), .42, .62), n.ss(z, .3, .8))); c = n.mix(c, (.03, .028, .025), n.mul(soot, .7)); return c, F
    P = material('hpaint', paint((.6, .55, .45), wear=1.5, dirt=.9, rough=.36, er=.016, sc=.55, dust=.28, decals=livery, seams=[(1, -1.52, -2, 3, .006), (1, -.42, -2, 3, .006), (1, 1.32, -2, 3, .006), (1, 2.62, -2, 3, .006)])); Tl = material('hteal', paint((.05, .24, .22), wear=1.3, er=.014, sc=.6, rough=.4)); Yl = material('hyel', paint((.66, .40, .035), wear=1.9, dirt=1.1, rough=.42, er=.01, sc=.8, decals=lambda n, c: n.decal(c, hz, facing((0, -1, 0), at=(0, 0, 0)), (.01, .01), .01, mask=True))); D = material('hdark', paint((.035, .036, .04), wear=.9, er=.01, sc=.6, rough=.55)); S = material('hsteel', metal(rust=.35, sc=.6, er=.01)); R = material('hrub', rubber(er=.01)); G = material('hglass', flat((.02, .035, .04), .06)); Lm = material('hlamp', lambda n: dict(col=(1, .86, .6), rough=.2, mask=1., emit=((1, .85, .6), 6))); Rd = material('hred', lambda n: dict(col=(1, .06, .03), rough=.2, mask=1., emit=((1, .06, .03), 6)))
    ys = sorted(set([round(y, 3) for y in list(np.linspace(-2.62, -1.6, 9)) + list(np.linspace(-1.6, 1.7, 9)) + list(np.linspace(1.7, 6.55, 12))])); H = []; W = []; A = lambda o: (H.append(o), o)[1]; g = lambda o: (W.append(o), o)[1]
    A(loft(ys, 28, P))
    # остекление: лобовые, боковые, нижние у ног пилота
    def win(y0, y1, t0, t1, r, sh=None):
        for s in (1, -1): a, b = (t0, t1) if s > 0 else (-t1, -t0); shp = (lambda p, q, s=s: sh(p, q * s)[0:1] + (sh(p, q * s)[1] * s,)) if sh else None; g(patch(y0, y1, a, b, r, .026, G, 4, rings=(1, .8, .6, .4, .2), shape=shp)); A(patch(y0 - .035, y1 + .035, a - .045, b + .045, r, .010, R, 4, edge=.024, shape=shp))
    win(-2.30, -1.50, .07, .78, .16, lambda p, q: (p + .10 * q, q)); win(-2.02, -1.20, .92, 1.50, .13, lambda p, q: (p + .22 * q, q)); win(-1.02, -.50, .98, 1.50, .12); win(.55, 1.02, 1.0, 1.48, .12)
    for s in (1, -1): a, b = (1.98, 2.42) if s > 0 else (-2.42, -1.98); g(patch(-2.33, -1.98, a, b, .10, .022, G, 4, rings=(1, .75, .5, .25))); A(patch(-2.36, -1.95, a - .04, b + .04, .10, .010, R, 4, edge=.02))
    for s in (1, -1):  # сдвижная дверь с рельсом и ручкой
        a, b = (.86, 2.12) if s > 0 else (-2.12, -.86); A(patch(-.36, 1.22, a, b, .12, .002, R, 4, edge=.010)); A(tube([L(-.5, s * .80, .035), L(.4, s * .80, .035), L(2.0, s * .82, .04)], .016, S, 6, res=4)); A(box((.02, .16, .035), L(-.2, s * 1.62, .03), D, .008, 1))
    # фары-глаза с козырьками, ухмылка — в окраске; номер на хвосте
    for s in (1, -1):
        d = Vector((s * .30, -1, -.02)).normalized(); c = Vector((s * .46, -2.40, -.10)); q = Vector((0, 0, 1)).rotation_difference(d).to_euler(); A(lathe([(0, -.05), (.155, -.05), (.17, .0), (.17, .085), (.155, .10), (.14, .10), (.13, .07), (0, .06)], 20, c, q, D, False)); A(lathe([(0, .072), (.128, .072), (.09, .092), (0, .10)], 20, c, q, Lm, False)); lid = lathe([(.176, .03), (.182, .06), (.176, .15), (.168, .15), (.170, .06)], 20, mat=Tl, cap=False); bm = bmesh.new(); bm.from_mesh(lid.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < .03], context='FACES'); bm.to_mesh(lid.data); bm.free(); lid.data.transform(Matrix.Translation(c) @ q.to_matrix().to_4x4() @ Matrix.Rotation(s * -.25, 4, 'Z')); A(lid)
    A(lathe([(0, 0), (.05, 0), (.04, .05), (0, .06)], 10, (0, 6.45, .98), mat=Rd, cap=False)); A(lathe([(0, 0), (.06, 0), (.05, -.05), (0, -.06)], 10, (0, 1.2, -.72), mat=Rd, cap=False))
    # двигатель, воздухозаборники, выхлоп, втулка
    A(rbox((1.02, 2.5, .62), .2, 3, 2, (.03, .05, .04), (0, .62, 1.22), mat=P, taper=lambda p: np.array([p[0] * (1 - .16 * (p[1] / 1.25)), p[1], p[2] * (1 - .14 * (p[1] / 1.25))])))
    for s in (1, -1):
        A(lathe([(0, .06), (.13, .06), (.15, 0), (.175, -.02), (.19, .02), (.19, .4), (0, .4)], 18, (s * .27, -.62, 1.26), (-pi / 2, 0, 0), D, False)); A(tube([(s * .42, 1.35, 1.27), (s * .56, 1.6, 1.33), (s * .72, 1.72, 1.42)], .135, S, 14, res=4)); A(tube([(s * .72, 1.72, 1.42), (s * .74, 1.735, 1.43)], .108, D, 14))
        for i in range(5): A(box((.03, .05, .16), (s * .515, .1 + i * .11, 1.23), D, .008, 1, (.35, 0, 0)))
    A(lathe([(0, 0), (.34, 0), (.30, .10), (.19, .16), (.17, .30), (.085, .34), (.085, .62), (0, .62)], 20, (0, .30, 1.48), mat=D, cap=False))
    # хвост: киль, стабилизатор, лыжи, лебёдка
    A(rbox((.075, .62, 1.12), .034, 2, 2, .01, (0, 6.28, 1.42), (-.42, 0, 0), Tl)); A(rbox((1.75, .40, .055), .026, 2, 2, .006, (0, 5.35, .74), mat=Tl)); A(rbox((.05, .34, .5), .023, 2, 1, .004, (0, 6.33, .44), (.3, 0, 0), D))
    for s in (1, -1):
        A(rbox((.045, .46, .42), .02, 2, 1, .004, (s * .87, 5.38, .78), mat=Tl)); A(tube([(s * .98, -2.3, -1.42), (s * .98, -2.15, -1.55), (s * .98, -1.9, -1.60), (s * .98, 0, -1.60), (s * .98, 1.6, -1.60), (s * .98, 1.75, -1.59)], .052, S, 9, res=4))
        for y in (-1.15, .85): A(tube([(s * .35, y, -.74), (s * .75, y, -.98), (s * .93, y, -1.35), (s * .98, y, -1.60)], .042, D, 8, res=3)); A(cyl(.075, .10, (s * .98, y, -1.60), (pi / 2, 0, 0), D, 12, .015))
    A(box((.62, .10, .30), (0, -.33, -.93), Yl, .02)); A(box((.62, .10, .30), (0, .33, -.93), Yl, .02)); A(cyl(.16, .54, (0, 0, -.97), (pi / 2, 0, 0), S, 20, .02)); A(cyl(.21, .05, (0, -.24, -.97), (pi / 2, 0, 0), D, 20, .01)); A(cyl(.21, .05, (0, .24, -.97), (pi / 2, 0, 0), D, 20, .01)); A(box((.2, .3, .22), (.38, 0, -.93), D, .03)); A(tube([(.35, -1.0, 1.02), (.35, -1.15, 1.2), (.35, -1.4, 1.62)], .011, D, 5, res=3))
    he = join(H, 'heli'); gl = join(W, 'hglass')
    # несущий винт: 4 лопасти; рулевой: 3
    B = [lathe([(0, -.02), (.17, -.02), (.19, .03), (.19, .12), (.12, .17), (.05, .24), (0, .25)], 18, mat=D, cap=False)]
    for i in range(4):
        pts = [(0, .26 + t * 4.95) for t in np.linspace(0, 1, 9)]; v = []; f = []; pr = [(-.11, 0), (-.085, .022), (.0, .030), (.13, .004), (.13, -.004), (.0, -.014), (-.085, -.012)]
        for k, (_, x) in enumerate(pts): t = k / 8; c = .75 if k == 0 else 1.35 if k < 8 else 1.05; tw = .22 - .16 * t; dr = -.18 * t * t; v += [(x, a * c * math.cos(tw) - b * math.sin(tw), .08 + a * c * math.sin(tw) + b + dr) for a, b in pr]
        for k in range(8): f += [(k * 7 + j, k * 7 + (j + 1) % 7, (k + 1) * 7 + (j + 1) % 7, (k + 1) * 7 + j) for j in range(7)]
        f += [tuple(range(7))[::-1], tuple(56 + j for j in range(7))]; b = mk('bl', v, f, D, 50); bm = bmesh.new(); bm.from_mesh(b.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(b.data); bm.free(); q = join([b, box((.34, .13, .07), (.27, 0, .08), S, .015, 1), cyl(.05, .14, (.36, 0, .08), mat=S, seg=10)], 'bl'); xf(q, rot=(0, 0, i * pi / 2)); B.append(q)
    rot = join(B, 'rotor'); B = [cyl(.07, .13, rot=(0, pi / 2, 0), mat=S, seg=12, bev=.012)]
    for i in range(3): b = box((.024, .11, .66), (0, 0, .38), D, .01, 1); xf(b, rot=(i * 2 * pi / 3, 0, 0)); B.append(b)
    tro = join(B, 'trotor')
    # клешня: ступица (начало координат — точка подвеса), палец — отдельно (ось вращения в нуле)
    C = [sweep([(.07 * math.cos(a), 0, .07 * math.sin(a) - .02) for a in np.linspace(0, 2 * pi, 17)[:-1]], circ(.02, 7), True, S), cyl(.055, .14, (0, 0, -.13), mat=S, seg=14, bev=.012), lathe([(0, 0), (.10, 0), (.24, -.07), (.30, -.13), (.30, -.27), (.25, -.33), (0, -.33)], 24, (0, 0, -.18), mat=Yl, cap=False), cyl(.315, .035, (0, 0, -.38), mat=D, seg=24, bev=.008), cyl(.12, .12, (0, 0, -.56), mat=S, seg=16, bev=.02), cyl(.08, .16, (0, 0, -.62), mat=D, seg=14, bev=.02)]
    for i in range(4): a = i * pi / 2 + pi / 4; C.append(box((.14, .12, .13), (.285 * math.cos(a), .285 * math.sin(a), -.44), S, .015, 1, (0, 0, a))); C.append(cyl(.03, .19, (.31 * math.cos(a), .31 * math.sin(a), -.47), (pi / 2, 0, a), D, 10, .006))
    for i in range(8): a = i * pi / 4; C.append(screw((.302 * math.cos(a), .302 * math.sin(a), -.375), (math.cos(a), math.sin(a), 0), .018, S, .012))
    cl = join(C, 'claw')
    fp = spline([(0, 0, 0), (.20, 0, -.10), (.40, 0, -.33), (.46, 0, -.62), (.36, 0, -.90), (.14, 0, -1.06)], 4); m = len(fp); F = [sweep(fp, [(-.055, -.028), (.055, -.028), (.055, .028), (-.055, .028)], False, Yl, up=(0, 1, 0), scale=lambda t: 1.15 - .72 * t ** 1.6, smooth=35), cyl(.05, .13, (0, 0, 0), (pi / 2, 0, 0), S, 14, .01), cyl(.034, .15, fp[10], (pi / 2, 0, 0), S, 12, .008), box((.02, .15, .05), (.0, 0, 0), S, .004, 1)]
    F.append(tube([(.06, 0, .06), (.22, 0, .02), (.38, 0, -.20)], .020, S, 7, res=3)); t0 = Vector(fp[-1]); F.append(cone_(t0, Vector(fp[-1]) - Vector(fp[-3]), .03, .10, S))
    fi = join(F, 'finger'); wt = join([lathe([(0, 0), (.02, 0), (.022, -.05), (.06, -.10), (.075, -.17), (.06, -.23), (0, -.25)], 14, mat=Yl, cap=False), sweep([(.045 * math.cos(a), 0, .045 * math.sin(a) + .02) for a in np.linspace(0, 2 * pi, 13)[:-1]], circ(.012, 6), True, S)], 'weight')
    return dict(heli=he, hglass=gl, rotor=rot, trotor=tro, claw=cl, finger=fi, weight=wt)
def cone_(p, d, r, h, mat): d = d.normalized(); o = lathe([(r, 0), (r * .5, h * .6), (0, h)], 8, mat=mat, cap=True); q = Vector((0, 0, 1)).rotation_difference(d); o.data.transform(Matrix.Translation(p) @ q.to_matrix().to_4x4()); return o
def place(O):
    """собрать для картинки"""
    O['rotor'].location = (0, .30, 2.02); O['trotor'].location = (.16, 6.42, 1.62); O['claw'].location = (0, 0, -2.3); L_ = []
    for i in range(4): a = i * pi / 2 + pi / 4; f = copy(O['finger']); f.rotation_euler = (0, .25, a); f.location = (.31 * math.cos(a), .31 * math.sin(a), -2.3 - .47); L_.append(f)
    O['finger'].hide_render = True; O['weight'].hide_render = True; tube([(0, 0, -1.0), (0, 0, -2.2)], .02, MATS['hsteel'][0], 6)
def export():
    O = build(); [print(k, tris(o)) for k, o in O.items()]; names = ['heli', 'rotor', 'trotor', 'claw', 'finger', 'weight']; lo = []
    for i, k in enumerate(names): o = O[k]; g = o.data.attributes.new('pid', 'INT', 'FACE'); g.data.foreach_set('value', [i] * len(o.data.polygons)); o.location = (0, 0, 0); 
    # материалы считают узор от объекта, поэтому печём каждую часть отдельно в общий атлас
    J_ = join([copy(O[k]) for k in names], 'all'); unwrap(J_, 62, .0016); uv = np.empty(len(J_.data.loops) * 2, np.float32); J_.data.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); a = 0; acc = {}; bpy.data.objects.remove(J_)
    for k in names:
        o = O[k]; n = len(o.data.loops); (o.data.uv_layers.get('uv') or o.data.uv_layers.new(name='uv')); o.data.uv_layers[0].data.foreach_set('uv', uv[a:a + n].ravel()); a += n
        for q in O.values(): q.hide_render = q is not o
        b = bake(o, 2048, smp=6, mask=True, margin=0, aodist=.8); cov = cover(o, 2048)
        for c, im in b.items(): acc[c] = im * cov if c not in acc else np.where(cov > 0, im, acc[c])
        acc['cv'] = cov if 'cv' not in acc else np.maximum(acc['cv'], cov)
    acc = {c: dilate(im, acc['cv']) for c, im in acc.items() if c != 'cv'}; ao = denoise(acc['ao'], 7, .12)[..., 0]; save('heli_c', srgb(acc['col']), 86, acc['mask'][..., 0], (1, 2)); save('heli_n', acc['norm'], 88, None, (1, 2)); save('heli_r', np.dstack([ao, acc['rough'][..., 0], acc['metal'][..., 0]]), 82, None, (1, 2)); pk = Pack()
    for k in names + ['hglass']:
        o = O[k]
        if k == 'hglass': o.data.uv_layers.new(name='uv')
        pk.mesh(o, k)
    pk.write('heli')
def cover(o, res):
    """маска занятых развёрткой пикселей"""
    import cv2; im = np.zeros((res, res), np.uint8); me = o.data; uv = me.uv_layers[0].data
    for p in me.polygons: q = np.array([(uv[l].uv[0] * res, (1 - uv[l].uv[1]) * res) for l in p.loop_indices]); cv2.fillPoly(im, [np.round(q * 16 - 8).astype(np.int32)], 1, shift=4)
    return im[..., None].astype(np.float32)
def dilate(im, cv, n=10):
    import cv2; im = im.astype(np.float32).copy(); c = cv[..., 0].copy()
    for _ in range(n): w = cv2.blur(c, (3, 3)); s = cv2.blur(im * c[..., None], (3, 3)); m = (c == 0) & (w > 0); im[m] = s[m] / w[m][:, None]; c[m] = 1
    return im
if __name__ == '__main__':
    a = sys.argv[1:]; reset(8)
    if 'look' in a: O = build(); [print(k, tris(o)) for k, o in O.items()]; place(O); shot('heli0', (0, .9, -.2), 13, 38, 6, (1100, 760), 26, 40, floor=False); shot('heli1', (0, -1.2, -.4), 8.5, 14, -6, (900, 760), 26, 40, floor=False)
    if 'export' in a: export()
