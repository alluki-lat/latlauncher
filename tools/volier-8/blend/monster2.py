# Вольер 8 — «Объект 8»: лицо раскрывается на четыре лепестка, шея-хобот, руки с пальцами.
# python3 monster2.py export (около 9 минут) — форма, запекание, скелет; geo — только сетка и скелет под готовые текстуры
from monster import *
from monster2_prev import grid as mgrid
from mathutils.bvhtree import BVHTree
CAV = ((0, -1.705, .530), (.117, .108, .200)); NJ = [(0, -.80, .07), (0, -1.05, .21), (0, -1.27, .375), (0, -1.435, .497)]; SHO = (.235, -.90, -.02)
FY = [-.051, -.0175, .0165, .048]; FL = [.150, .168, .170, .148]; FM = [.160, .182, .180, .152]
FA = [((1.805, y, 0), (1.805 + l, y * (1 + 1.25 * l), 0), (1.805 + l + m, y * (1 + 1.25 * (l + m)), -.004)) for y, l, m in zip(FY, FL, FM)]; TH = ((1.665, -.056, -.008), (1.735, -.140, -.016), (1.819, -.212, -.020))
HB = [f'{k}{s}' for s in 'LR' for k in ('ua', 'fo', 'ha', 'g0', 'h0', 'g1', 'h1', 'g2', 'h2', 'g3', 'h3', 'g4', 'h4')]
BON2 = ['body', 'n1', 'n2', 'n3', 'nk', 'head', 'uL', 'uR', 'dL', 'dR', 'eL', 'eR', 'abd', 'ab2'] + [f'{k}{i}' for i in range(8) for k in ('cx', 'fe', 'ti', 'ta')] + HB
PIV = {'u': (.150, -1.650, .70), 'd': (.105, -1.650, .36)}
def dist(n, c, r): p = n.sep(); return n.m('SQRT', n.add(n.add(*[n.m('POWER', n.m('DIVIDE', n.sub(p[i], c[i]), r[i]), 2) for i in (0, 1)]), n.m('POWER', n.m('DIVIDE', n.sub(p[2], c[2]), r[2]), 2)))
def skin(kind):
    """мертвенная кожа лица и рук; изнутри лепестков и в глотке — мокрое мясо"""
    def f(n):
        p = n.sep(); x, y, z = p; ax = n.m('ABSOLUTE', x); big = n.noise(4.2, 5, .6); mid = n.noise(17, 6, .62, .7); fine = n.noise(85, 5, .7); cav = n.m('SUBTRACT', 1, n.ss(n.ao(.05, 8), .28, .95)); e = n.edge(.006, 6)
        vein = n.ss(n.vor(14, 'DISTANCE_TO_EDGE', n.map(1, v=n.mix(n.pos(), n.noise(7, 4, .6, out=1), .14))), .045, .0); pale = n.mix(n.mix((.70, .635, .55), (.50, .425, .36), n.ss(mid, .35, .68)), (.60, .52, .50), n.ss(big, .45, .75)); pale = n.mix(pale, (.33, .22, .25), n.mul(vein, .42)); pale = n.mix(pale, (.80, .74, .64), n.mul(n.ss(e, .05, .35), .5))
        flesh = n.mix(n.mix((.40, .045, .035), (.17, .014, .014), n.ss(mid, .34, .66)), (.52, .16, .13), n.mul(vein, .55)); em = 0.
        if kind == 'a':
            br_ = n.mix(pale, (1, 1, 1), 0.); pale = n.mix(n.mix(br_, (.30, .20, .19), n.mul(n.ss(n.add(big, n.mul(mid, .25)), .50, .80), .78)), (.10, .055, .06), n.mul(vein, .62)); pale = n.mix(pale, (.0, .0, .0), .30); pale = n.mix(pale, (.085, .05, .04), n.mul(n.ss(n.noise(9, 5, .7), .54, .70), .65))
            t = n.ss(n.add(x, n.mul(n.sub(mid, .5), .55)), .62, 1.62); c = n.mix(n.mix(pale, (.16, .085, .075), n.ss(x, .20, -.02)), (.030, .021, .022), n.mul(t, .96)); kn = n.mul(n.ss(e, .10, .5), t); c = n.mix(c, (.20, .13, .11), n.mul(kn, .7)); ro = n.mixf(n.mixf(.56, .34, t), .20, n.ss(x, 2.14, 2.20)); wet = 0.
        else:
            ce = dist(n, *CAV); inn = n.ss(ce, 1.30, 1.10) if kind != 's' else n.m('MAXIMUM', n.ss(ce, 1.30, 1.10), n.mul(n.ss(y, -1.47, -1.485), n.ss(n.m('SQRT', n.add(n.mul(x, x), n.m('POWER', n.sub(z, .5), 2))), .115, .095)))
            zs = n.add(.428, n.mul(2.9, n.mul(x, x))); sm = n.ss(n.m('ABSOLUTE', n.sub(z, zs)), .050, .004); sv = n.ss(ax, .040, .004); fr = n.ss(y, -1.66, -1.72); ey = n.m('SQRT', n.add(n.m('POWER', n.sub(ax, .084), 2), n.m('POWER', n.sub(z, .634), 2)))
            br = n.mul(n.ss(ey, .115, .050), fr); st_ = n.noise(1, 4, .6, 0, n.map((46, 10, 3.2))); tear = n.mul(n.mul(n.ss(n.m('ABSOLUTE', n.sub(ax, .080)), .042, .012), n.ss(z, .62, .56)), n.mul(n.ss(st_, .50, .62), n.mul(n.ss(z, .36, .46), fr))); drip = n.mul(n.mul(n.ss(z, .47, .42), n.ss(z, .24, .34)), n.mul(n.ss(st_, .52, .62), fr))
            c = n.mix(pale, (.20, .115, .115), n.mul(br, .80)); c = n.mix(c, (.055, .022, .020), n.mul(n.ss(ey, .072, .046), fr)); c = n.mix(c, (.045, .014, .012), n.mul(n.m('MAXIMUM', tear, drip), .86)); bl = n.mul(n.mul(n.m('MAXIMUM', sm, n.mul(sv, .85)), n.ss(n.add(mid, n.mul(fine, .3)), .46, .70)), fr); c = n.mix(c, (.20, .022, .016), n.mul(bl, .85))
            crk = n.ss(n.vor(5.2, 'DISTANCE_TO_EDGE', n.map(1, v=n.mix(n.pos(), n.noise(9, 5, .65, out=1), .10))), .012, .002); c = n.mix(c, (.07, .035, .03), n.mul(n.mul(crk, n.ss(big, .42, .56)), .85)); bk = n.ss(n.add(y, n.mul(n.sub(big, .5), .22)), -1.60, -1.42); c = n.mix(c, n.mix((.20, .12, .105), (.075, .042, .038), mid), n.mul(bk, .82)); gum = n.mul(inn, n.ss(ce, 1.10, 1.24)); c = n.mix(c, n.mix(flesh, (.50, .20, .17), n.mul(gum, .7)), inn); wet = inn
            dp = n.mul(n.mul(n.ss(y, -1.62, -1.56), n.ss(y, -1.52, -1.56)), inn); hole = n.mul(n.ss(y, -1.565, -1.525), inn) if kind == 's' else 0.; em = n.mul(dp, n.ss(mid, .30, .62)) if kind == 's' else 0.; c = n.mix(c, (1, .16, .04), em); ro = n.mixf(n.mixf(.52, .30, n.mul(br, .7)), .13, wet)
            if kind == 's': c = n.mix(c, (.003, .001, .001), hole); em = n.mul(em, n.m('SUBTRACT', 1, hole)); ro = n.mixf(ro, .9, hole)
        c = n.mix(c, n.mix((.028, .014, .012), (.09, .02, .015), big), n.mul(cav, n.mixf(.66, .45, wet) if kind != 'a' else .6)); ro = n.mixf(ro, .75, n.mul(n.ss(fine, .54, .72), n.mixf(.38, .05, wet) if kind != 'a' else .25))
        h = n.add(n.mul(fine, .30), n.add(n.mul(n.vor(58, 'F1'), .45), n.mul(vein, .40))); return dict(col=c, rough=ro, metal=0., mask=em, norm=n.bump(h, .45, .004), emit=(n.mix((0, 0, 0), (1, .16, .04), em), 6))
    return f
def eyem2(n): g = n.t.nodes.new('ShaderNodeUVMap'); g.uv_map = 'eye'; r = n.sep(g.outputs[0])[0]; w = n.ss(r, .128, .088); c = n.mix(n.mix((.020, .012, .014), (.10, .015, .012), n.mul(n.ss(r, .5, .9), n.ss(n.noise(9, 4), .5, .6))), (1, .90, .66), w); return dict(col=c, rough=.05, mask=w, emit=(c, 2))
def col2(o, r, g): a = o.data.color_attributes.get('Col') or o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [r, g, 0, 1] * len(o.data.vertices)); return o
def seg(p, a, b): a, b = Vector(a), Vector(b); d = b - a; t = max(0, min(1, (p - a).dot(d) / d.dot(d))); return (p - a - d * t).length, t
def warm(c, s):
    """веса руки: c — точка в позе «рука вдоль +X»"""
    c = Vector(c); a, b = sst(.70, .86, c.x), sst(1.55, 1.67, c.x)
    if c.x < 1.62: return {f'ua{s}': 1 - a, f'fo{s}': a * (1 - b), f'ha{s}': b}
    best = [(seg(c, (1.62, 0, 0), (1.80, 0, 0))[0] - .028, None, 0)]
    for i, (p, q, r) in enumerate(FA + [TH]): q2 = Vector(r) + (Vector(r) - Vector(q)) * .6; d1, t1 = seg(c, p, q); d2, t2 = seg(c, q, q2); best.append((min(d1, d2), i, sst(-.012, .012, (c - Vector(q)).dot((Vector(r) - Vector(p)).normalized()))))
    d, i, k = min(best, key=lambda e: e[0])
    if i is None: return {f'ha{s}': 1}
    p = Vector((FA + [TH])[i][0]); g = sst(-.016, .014, (c - p).dot((Vector((FA + [TH])[i][1]) - p).normalized())); return {f'ha{s}': 1 - g, f'g{i}{s}': g * (1 - k), f'h{i}{s}': g * k}
def wbody(c):
    y = c.y; a = [sst(-.72, -.90, y), sst(-.97, -1.13, y), sst(-1.20, -1.36, y), sst(-1.27, -1.41, y)]; ab = sst(.22, .50, y); a2 = sst(1.05, 1.65, y)
    return {'body': (1 - a[0]) * (1 - ab), 'n1': a[0] * (1 - a[1]), 'n2': a[1] * (1 - a[2]), 'n3': a[2] * (1 - a[3]), 'nk': a[3], 'abd': ab * (1 - a2), 'ab2': ab * a2}
def poisson(P, r, R, n): 
    o = []; idx = R.permutation(len(P))
    for i in idx:
        if all((P[i] - P[j]).length > r for j in o): o.append(i)
        if len(o) >= n: break
    return o
def hair_roots(H):
    """корни волос на черепе: точка и нормаль в осях игры от сустава головы"""
    R = np.random.default_rng(5); P = []
    for k in 'us':
        for f in H[k].data.polygons:
            c, n_ = f.center, f.normal
            if (c.z > .735 and c.y > -1.72 or c.z > .60 and c.y > -1.60 or c.z > .77 and c.y > -1.79 and R.random() < .10) and n_.z > -.1 and (c.x ** 2 / .13 ** 2 + (c.y + 1.705) ** 2 / .12 ** 2 + (c.z - .53) ** 2 / .21 ** 2) ** .5 > 1.2: P.append((c.copy(), n_.copy(), 1 if k == 'u' else 0))
    P = [P[i] for i in R.permutation(len(P))[:6000]]; O = []
    for c, n_, kk in P:
        for s in ((1, -1) if c.x > .012 else (1,)):
            q = Vector((s * c.x, c.y, c.z)) + Vector((R.uniform(-.006, .006), 0, 0)); m = Vector((s * n_.x, n_.y, n_.z))
            if all((q - o[0]).length > .034 for o in O): O.append((q, m, kk))
        if len(O) > 72: break
    return [[round(v, 4) for v in (q.x, q.z - NJ[3][2], -q.y + NJ[3][1], m.x, m.z, -m.y)] + [kk] for q, m, kk in O]
def export2(res=2048, q=1., geo=0):
    mats = {'b': material('hb2', hide('b2')), 's': material('sk_s', skin('s')), 'u': material('sk_u', skin('u')), 'd': material('sk_d', skin('d')), 'a': material('sk_a', skin('a')), 'l': material('hideL', hide('l'))}; CNT = dict(b=8600, s=1500, u=1500, d=900, a=3600, l=1500); KS = dict(b=.92, s=1.7, u=2.8, d=2.8, a=2.2, l=1.)
    H, L = {}, {}
    for k in 'bsudal': v, f = mgrid(k, q); H[k] = tomesh('H' + k, v, f, mats[k]); L[k] = low('L' + k, v, f, CNT[k], mats[k]); print(k, len(f), '→', tris(L[k]), flush=True)
    bone = material('bone2', lambda n: dict(col=n.mix((.70, .60, .40), (.28, .14, .07), n.ss(n.add(n.noise(30, 4), n.mul(n.sep()[2], .55)), .05, .45)), rough=.25)); sp = material('spike', flat((.035, .02, .016), .35)); ey = eye2(); too = cone((0, 0, 0), (0, 0, -1), .13, 1, .06, bone, 5); spk = cone((0, 0, 0), (0, 0, 1), .1, 1, 0, sp, 3); gr, bea = gear(); gr = join(gr, 'gear')
    parts = [(L[k], H[k], KS[k]) for k in 'bsudal'] + [(gr, None, 1.), (bea, None, 1.), (ey, None, .5), (too, None, .5), (spk, None, .3)]; hi = []; lo = []
    for i, (l, h, k) in enumerate(parts): off = Vector((i * 12, 0, 0)); h = h or copy(l); h.location = off; h.scale = (k, k, k); hi.append(h); g = l.data.attributes.new('pid', 'INT', 'FACE'); g.data.foreach_set('value', [i] * len(l.data.polygons)); xf(l, off, sc=k); lo.append(l)
    for l in lo:
        while len(l.data.uv_layers): l.data.uv_layers.remove(l.data.uv_layers[0])
        l.data.uv_layers.new(name='uv')
    J_ = join(lo, 'Lall'); bpy.context.view_layer.update(); unwrap(J_, 60, .0016)
    if not geo:
        b = hilo(hi, J_, res, ['col', 'rough', 'mask', 'norm', 'ao'], 5); ao = denoise(b['ao'], 7, .12)[..., 0]
        save('mon_c', srgb(b['col']), 88, denoise(b['mask'], 5, .1)[..., 0], (1, 2)); save('mon_n', b['norm'], 88, None, (1, 2)); save('mon_r', np.dstack([ao, b['rough'][..., 0], np.zeros_like(ao)]), 82, None, (1, 2))
    P = {}
    for i, (_, _, k) in enumerate(parts): o = copy(J_, f'p{i}'); bm = bmesh.new(); bm.from_mesh(o.data); la = bm.faces.layers.int['pid']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[la] != i], context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.transform(Matrix.Scale(1 / k, 4) @ Matrix.Translation((-i * 12, 0, 0))); o.data.materials.clear(); P[i] = o
    b_, s_, u_, d_, a_, l_, g_, be_, e_, t_, k_ = [P[i] for i in range(11)]; R0 = np.random.default_rng(8)
    # зубы: по швам крест-накрест и рядами внутри лепестков
    TT = []; tv = {k: BVHTree.FromObject(H[k], bpy.context.evaluated_depsgraph_get()) for k in 'ud'}
    def surf(k, x, z): h = tv[k].ray_cast(Vector((x, -3, z)), Vector((0, 1, 0))); return h[0]
    for sx, U_, D_ in ((1, 'uL', 'dL'), (-1, 'uR', 'dR')):
        for j in range(15):
            z = .468 + j * .0275 + (0 if sx > 0 else .0137); p = surf('u', .016, z)
            if p and z < .86: TT.append((U_, (sx * .013, p.y + .007, z), (-sx, -.30 - .2 * R0.random(), R0.uniform(-.25, .25)), .0054, R0.uniform(.030, .046)))
        for j in range(6):
            z = .285 + j * .025 + (0 if sx > 0 else .012); p = surf('d', .014, z)
            if p and z < .42: TT.append((D_, (sx * .012, p.y + .007, z), (-sx, -.3, R0.uniform(-.2, .3)), .0050, R0.uniform(.026, .038)))
        for j in range(7):
            x = .014 + j * .0215; zs = .428 + 2.9 * x * x
            for k, bn, dz, o in (('u', U_, -1, 0), ('d', D_, 1, .0107)):
                xx = x + o; zz = .428 + 2.9 * xx * xx; p = surf(k, xx, zz - dz * .016)
                if p and xx < .150: TT.append((bn, (sx * xx, p.y + .009, zz - dz * .010), (sx * R0.uniform(-.15, .15), -.12, dz), .0070 - .0002 * j, (.058, .044, .050, .038, .042, .032, .026)[j] * R0.uniform(.9, 1.15)))
        for k, bn, n_ in (('u', U_, 30), ('d', D_, 16)):
            F = [f for f in H[k].data.polygons if f.center.y < -1.672 and f.center.x > .016 and sum(((f.center[i] - CAV[0][i]) / CAV[1][i]) ** 2 for i in range(3)) ** .5 < 1.075]; F = [F[i] for i in R0.permutation(len(F))[:900]]; C = [f.center.copy() for f in F]
            for i in poisson(C, .030, R0, n_): c = C[i]; nn = F[i].normal; d = nn + Vector((0, .75, 0)); TT.append((bn, (sx * c.x, c.y - nn.y * .004, c.z), (sx * d.x, d.y, d.z), .0062, R0.uniform(.026, .050)))
    for ring, (y, r, n_, L_) in enumerate(((-1.650, .100, 15, .055), (-1.605, .078, 13, .046), (-1.565, .062, 10, .034))):
        for j in range(n_): an = 2 * pi * (j + .5 * (ring % 2)) / n_; ca, sa = math.cos(an), math.sin(an); TT.append(('head', (ca * r * (1.12 if ring == 0 else 1), y, .515 + sa * r * (1.35 if ring == 0 else 1)), (-ca, .35, -sa), .0068, L_))
    print('зубов', len(TT)); EB = []
    for x, z, r in ((.040, .782, .0135), (.088, .770, .0105), (.128, .738, .0120), (.146, .600, .0085), (.062, .828, .0085)): p = surf('u', x, z); EB.append((x, p.y + r * .45, z, r))
    def asm(full):
        A = []; rb = 1 if full else .30
        def part(o, w, g=0, th=0, ratio=None):
            o = copy(o)
            if not full: mod(o, 'DECIMATE', ratio=ratio or rb)
            smoothA(o, 75); vg(o, w); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [g, th, 0, 1] * len(o.data.vertices)); A.append(o); return o
        part(b_, wbody); part(s_, lambda c: {'head': 1}, 0, 1, .42)
        for s, S in ((1, 'L'), (-1, 'R')):
            for q_, k in ((u_, 'u'), (d_, 'd')): o = copy(q_); xf(o, sc=(s, 1, 1)); part(o, k + S, 0, 0, .44); bpy.data.objects.remove(o)
            o = copy(a_)
            if not full: mod(o, 'DECIMATE', ratio=.40)
            vg(o, lambda c, S=S: warm(c, S)); o.data.transform(Matrix.Translation((s * SHO[0], SHO[1], SHO[2])) @ Matrix.Diagonal((s, 1, 1, 1)))
            if s < 0: o.data.flip_normals()
            smoothA(o, 75); col(o, 0); A.append(o)
            q_ = copy(e_)
            if not full: mod(q_, 'DECIMATE', ratio=.4)
            xf(q_, (s * .084, -1.782, .634), (0, 0, 0), .0400); A.append(col(vg(q_, 'e' + S), .5))
            for x, y, z, r in EB if full else []: q_ = copy(e_); mod(q_, 'DECIMATE', ratio=.36); xf(q_, (s * x, y, z), (0, 0, s * math.atan2(x, .22)), r); A.append(col2(vg(q_, 'u' + S), .5, 1))
        if not full: mod(g_2 := copy(g_), 'DECIMATE', ratio=.4); g__ = g_2
        else: g__ = copy(g_)
        A.append(col(vg(g__, 'body'), 0)); A.append(col(vg(copy(be_), 'body'), 1))
        def cn(src, p, d, r, h): o = copy(src); Q_ = Vector((0, 0, -1) if src is t_ else (0, 0, 1)).rotation_difference(Vector(d).normalized()).to_matrix().to_4x4(); k = r / (.13 if src is t_ else .1); o.data.transform(Matrix.Translation(p) @ Q_ @ Matrix.Diagonal((k, k, h, 1))); return o
        for i, (bn, p, d, r, h) in enumerate(TT):
            if full or i % 2 == 0 or h > .04: A.append(col(vg(cn(t_, p, d, r, h), bn), 0))
        R = np.random.default_rng(8); F = [f for f in b_.data.polygons if f.center.y > .5 and f.center.z > .05]; F = [F[i] for i in R.permutation(len(F))[:120 if full else 36]]
        for f in F: A.append(col(vg(cn(k_, f.center - f.normal * .01, f.normal + Vector((0, .7, .1)), .0065, R.uniform(.05, .17) * (1.6 if f.center.z > .5 else 1)), 'abd' if f.center.y < 1.35 else 'ab2'), 0))
        ll = copy(l_)
        if not full: mod(ll, 'DECIMATE', ratio=.33)
        smoothA(ll, 75); wl = lambda i: lambda c: (lambda a, b: {f'fe{i}': 1 - a, f'ti{i}': a * (1 - b), f'ta{i}': b})(sst(1.21, 1.30, c.x), sst(2.46, 2.53, c.x)); F = [f for f in l_.data.polygons if .2 < f.center.x < 3.2]; F = [F[i] for i in R.permutation(len(F))[:40 if full else 10]]; leg = join([copy(o) for o in [ll] + [cn(k_, f.center - f.normal * .006, f.normal + Vector((.9, 0, 0)), .0052, R.uniform(.05, .16)) for f in F]], 'leg')
        for i in range(8): s = 1 if i < 4 else -1; x, y, z = SOCK[i % 4]; k = LS[i % 4]; o = copy(leg); vg(o, wl(i)); o.data.transform(Matrix.Translation((s * x, y, z)) @ Matrix.Rotation(0 if s > 0 else pi, 4, 'Z') @ Matrix.Scale(k, 4)); A.append(col(o, 0))
        for o in A:
            for at in [a.name for a in o.data.attributes if a.name == 'pid']: o.data.attributes.remove(o.data.attributes[at])
        return join(A, 'monster')
    jt = {'body': ((0, 0, 0), -1), 'n1': (NJ[0], 'body'), 'n2': (NJ[1], 'n1'), 'n3': (NJ[2], 'n2'), 'nk': (NJ[3], 'n3'), 'head': (NJ[3], 'nk'), 'abd': ((0, .34, .06), 'body'), 'ab2': ((0, 1.30, .24), 'abd')}
    for s, S in ((1, 'L'), (-1, 'R')):
        for k in 'ud': jt[k + S] = ((s * PIV[k][0], PIV[k][1], PIV[k][2]), 'head')
        jt['e' + S] = ((s * .084, -1.782, .634), 'u' + S); tr = lambda p: (s * (SHO[0] + p[0]), SHO[1] + p[1], SHO[2] + p[2]); jt['ua' + S] = (tr((0, 0, 0)), 'body'); jt['fo' + S] = (tr((.78, 0, 0)), 'ua' + S); jt['ha' + S] = (tr((1.61, 0, 0)), 'fo' + S)
        for i, (p, q_, r) in enumerate(FA + [TH]): jt[f'g{i}{S}'] = (tr(p), 'ha' + S); jt[f'h{i}{S}'] = (tr(q_), f'g{i}{S}')
    for i in range(8):
        s = 1 if i < 4 else -1; x, y, z = SOCK[i % 4]; k = LS[i % 4]
        for b2, d, p in (('cx', 0, 'body'), ('fe', 0, f'cx{i}'), ('ti', 1.25, f'fe{i}'), ('ta', 2.5, f'ti{i}')): jt[f'{b2}{i}'] = ((s * (x + d * k), y, z), p)
    pk = Pack(); A0 = asm(True); print('монстр', tris(A0)); pk.mesh(A0, 'mon', BON2, color=True); A1 = asm(False); print('мелкий', tris(A1)); pk.mesh(A1, 'mon1', BON2, color=True)
    pk.write('mon', bones=[[k, (BON2.index(p) if isinstance(p, str) else p), round(c[0], 4), round(c[2], 4), round(-c[1], 4)] for k in BON2 for c, p in [jt[k]]], hair=hair_roots(H), ls=LS, fl=[[l, m] for l, m in zip(FL, FM)])
    from amap import fix, half
    return A0
def eye2():
    o = lathe([(math.sin(t), -math.cos(t)) for t in np.linspace(0, pi * .72, 9)], 16, mat=material('eye2', eyem2), cap=False, smooth=80); u = o.data.uv_layers.new(name='eye').data
    for l in o.data.loops: c = o.data.vertices[l.vertex_index].co; u[l.index].uv = (math.acos(max(-1, min(1, -c.z))) / (pi * .72), .5)
    return xf(o, rot=(-pi / 2, 0, 0))
if __name__ == '__main__':
    a = sys.argv[1:]; reset(8)
    if 'export' in a: export2(2048, 1.)
    if 'fast' in a: export2(1024, 1.7)
    if 'geo' in a: export2(2048, 1., 1)  # только сетка и скелет, текстуры прежние
