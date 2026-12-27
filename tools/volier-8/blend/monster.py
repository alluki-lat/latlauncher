# Вольер 8 — «Объект 8»: высокая сетка из SDF, лёгкая сетка, запекание в один атлас
from lib import *
import fast_simplification
from skimage import measure
GR = {'b': (-.72, -1.8, -.6, 180, 525, 190, .008), 'm': (-.02, -1.78, -.56, 80, 160, 200, .003), 'l': (-.15, -.16, -.16, 660, 54, 56, .0061)}
SOCK = [(.55, -.785, -.02), (.55, -.50, -.02), (.55, -.19, -.02), (.55, .105, -.02)]
EYES = [(.071, -1.553, .15, .039), (.149, -1.473, .155, .028), (.051, -1.538, .281, .018), (.119, -1.463, .310, .020), (.180, -1.362, .238, .018)]
BON = ['body', 'head', 'mdL', 'mdR', 'abd'] + [f'{k}{i}' for i in range(8) for k in ('cx', 'fe', 'ti', 'ta')] + ['ppL', 'pqL', 'ppR', 'pqR']
def grid(k):
    x, y, z, nx, ny, nz, h = GR[k]; g = np.fromfile(f'/tmp/{k}.raw', np.float32).reshape(nx, ny, nz); v, f, _, _ = measure.marching_cubes(g, 0); return v * h + np.array([x, y, z]), f[:, ::-1]
def tomesh(name, v, f, mat=None, smooth=180):
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); me.loops.add(len(f) * 3); me.loops.foreach_set('vertex_index', np.asarray(f, np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f), dtype=np.int32) * 3); me.update(calc_edges=True); me.validate(); o = link(bpy.data.objects.new(name, me))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if mat: me.materials.append(mat)
    return smoothA(o, smooth) if smooth < 180 else (me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)), o)[1]
def low(name, v, f, n, mat=None): vv, ff = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=n, agg=4); return tomesh(name, vv, ff, mat, 75)

# ── шкура, хитин, кость ──
def hide(kind):
    def f(n):
        p = n.sep(); x, y, z = p; big = n.noise(3.1, 5, .6); mid = n.noise(12, 6, .62, .7); fine = n.noise(60, 5, .7); cav = n.m('SUBTRACT', 1, n.ss(n.ao(.07, 8), .3, .95)); e = n.edge(.012, 6); ax = n.m('ABSOLUTE', x)
        chit = n.mix(n.mix((.020, .013, .014), (.075, .036, .026), n.ss(mid, .35, .7)), (.16, .085, .05), n.mul(n.ss(e, .03, .3), .55)); vein = n.ss(n.vor(9, 'DISTANCE_TO_EDGE', n.map(1, v=n.mix(n.pos(), n.noise(6, 4, .6, out=1), .16))), .05, .0)
        flesh = n.mix(n.mix((.34, .25, .20), (.17, .10, .085), n.ss(mid, .33, .66)), (.16, .03, .03), n.mul(vein, .6)); bone = n.mix(n.mix((.66, .58, .44), (.44, .34, .22), n.ss(mid, .38, .7)), (.20, .12, .07), n.ss(fine, .56, .72))
        if kind == 'b':
            hd = n.ss(n.add(y, n.mul(n.sub(big, .5), .18)), -1.02, -1.16); up = n.ss(n.add(z, n.mul(n.sub(big, .5), .3)), -.12, .10); belly = n.mul(n.ss(y, .45, .7), n.ss(n.add(z, n.mul(n.sub(mid, .5), .35)), .34, .05)); c = n.mix(flesh, chit, n.mul(up, n.m('SUBTRACT', 1, n.mul(belly, .85)))); c = n.mix(c, bone, hd)
            # свечение между пластинами брюха
            sw = n.m('FRACT', n.m('DIVIDE', n.sub(y, .42), .27)); gl = n.mul(n.mul(n.m('MAXIMUM', n.ss(sw, .86, .99), n.ss(sw, .06, 0.)), n.ss(z, .22, .5)), n.mul(n.ss(y, .66, .8), n.ss(y, 1.98, 1.8))); gl = n.mul(gl, n.ss(mid, .3, .55)); gb = n.mul(n.mul(n.mul(vein, belly), n.ss(y, .75, 1.0)), n.mul(n.ss(y, 2.0, 1.7), .8)); em = n.m('MAXIMUM', gl, gb)
            sock = n.mul(hd, n.ss(cav, .25, .7)); c = n.mix(c, (.07, .02, .018), n.mul(sock, .9)); mth = n.mul(hd, n.mul(n.ss(z, .0, -.06), 1)); c = n.mix(c, (.16, .03, .03), n.mul(mth, .75)); ro = n.mixf(n.mixf(.52, .30, up), .55, hd)
        elif kind == 'm': t = n.ss(z, -.2, -.42); c = n.mix(n.mix(flesh, chit, .72), bone, t); em = 0.; ro = n.mixf(.36, .3, t)
        else:
            t = n.ss(n.add(x, n.mul(n.sub(mid, .5), .5)), 3.05, 3.5); c = n.mix(chit, bone, n.mul(t, .92)); jn = n.m('MAXIMUM', n.ss(n.m('ABSOLUTE', n.sub(x, 1.25)), .10, .03), n.ss(n.m('ABSOLUTE', n.sub(x, 2.48)), .08, .02)); c = n.mix(c, flesh, n.mul(jn, .65)); c = n.mix(c, flesh, n.mul(n.ss(x, .2, -.02), .5)); em = 0.; ro = n.mixf(.30, .42, t)
        c = n.mix(c, n.mix((.02, .012, .01), (.10, .02, .015), big), n.mul(cav, .78)); dst = n.mul(n.mul(n.ss(n.nz(), .3, .95), n.ss(mid, .42, .7)), .32); c = n.mix(c, (.42, .30, .20), dst); ro = n.mixf(n.mixf(ro, ro if not hasattr(ro, 'links') else ro, 0), .85, n.m('MAXIMUM', dst, n.mul(n.ss(fine, .52, .72), .35)))
        c = n.mix(c, (1, .27, .05), em); h = n.add(n.mul(fine, .35), n.add(n.mul(n.vor(42, 'F1'), .55), n.mul(vein, .25))); return dict(col=c, rough=ro, metal=0., mask=em, norm=n.bump(h, .55, .006), emit=(n.mix((0, 0, 0), (1, .28, .05), em), 5))
    return f
def eyem(n): g = n.t.nodes.new('ShaderNodeUVMap'); g.uv_map = 'eye'; r = n.sep(g.outputs[0])[0]; c = n.mix(n.mix((1, .82, .38), (.95, .36, .05), n.ss(r, .10, .34)), (.05, .012, .008), n.ss(r, .36, .62)); c = n.mix((.02, .005, .004), c, n.ss(r, .035, .075)); return dict(col=c, rough=.07, mask=n.ss(r, .62, .30), emit=(c, 2))
def spikes(seed, where, k, r=(.006, .012), l=(.05, .14), mat=None):
    """жёсткие волоски-шипы: конусы на поверхности"""
    R = np.random.default_rng(seed); V, F = where; a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; nr = np.cross(b - a, c - a); ar = np.linalg.norm(nr, axis=1); L = []; o = []
    return a, nr / np.maximum(ar[:, None], 1e-12), ar
def cone(p, d, r, h, bend=0, mat=None, n=4, down=(0, 0, -1)):
    d = Vector(d).normalized(); q = d.orthogonal().normalized(); w = d.cross(q); p = Vector(p); v = []; f = []; dn = Vector(down)
    for i, t in enumerate((0, .5)):
        c = p + d * (h * t) + dn * (bend * t * t); rr = r * (1 - t * .55)
        for j in range(n): an = 2 * pi * j / n; v.append(c + (q * math.cos(an) + w * math.sin(an)) * rr)
    v.append(p + d * h + dn * bend)
    for j in range(n): f.append((j, (j + 1) % n, n + (j + 1) % n, n + j)); f.append((n + j, n + (j + 1) % n, 2 * n))
    f.append(tuple(range(n))[::-1]); return mk('sp', v, f, mat, 75)
def teeth(mat):
    L = []
    for sx in (-1, 1):
        for i in range(7): a = .12 + i * .2; x = sx * (.012 + .075 * math.sin(a)); y = -1.60 + .085 * (1 - math.cos(a)) * 1.6; h = (.075, .05, .062, .045, .052, .04, .035)[i]; L.append(cone((x, y, -.035), (sx * .15, -.25, -1), .0095, h, .0, mat, 5))
        for i in range(5): z = -.17 - i * .052; L.append(cone((sx * (.118 - .008 * i), -1.60 - .02 * i, z), (-sx, -.15, -.35), .009, .045 - .004 * i, .004, mat, 4))
    return L
def gear():
    """ошейник лаборатории: стальной хомут, маячок, обрывок цепи, номер"""
    P = material('mpaint', paint((.52, .33, .03), wear=1.6, dirt=1, rough=.45, er=.008)); S = material('msteel', metal(rust=.7)); D = material('mdark', paint((.03, .03, .035), wear=.8)); L = []
    ring = [(.235 * math.cos(a) * 1.02, .34 + .03 * math.sin(a), .055 + .235 * math.sin(a)) for a in np.linspace(0, 2 * pi, 29)[:-1]]; L.append(sweep(ring, [(-.012, -.045), (.012, -.045), (.012, .045), (-.012, .045)], True, S, up=lambda i: Vector(ring[i]) - Vector((0, .34, .055))))
    for a in (.6, 2.54, 3.8, 5.6): L.append(screw((.25 * math.cos(a), .34, .055 + .25 * math.sin(a)), (math.cos(a), 0, math.sin(a)), .02, S, .018))
    L.append(box((.17, .15, .08), (0, .33, .325), P, .012)); L.append(cyl(.045, .03, (0, .33, .375), mat=D, seg=14)); L.append(box((.22, .10, .02), (0, .33, .285), S, .004, 1))
    for i in range(6): a = i * .35; c = Vector((.20 + .03 * i, .36 + .015 * i, -.12 - .055 * i)); L.append(xf(tube([(.026 * math.cos(t), 0, .036 * math.sin(t)) for t in np.linspace(0, 2 * pi, 9)[:-1]], .0075, S, 5, True), c, (0, .2, i * pi / 2)))
    L.append(tube([(.05, .28, .34), (.12, .1, .33), (.17, -.12, .28), (.13, -.32, .29), (.10, -.42, .25)], .011, D, 6, res=4)); L.append(tube([(-.04, .28, .34), (-.10, .12, .34), (-.09, -.1, .315)], .009, S, 6, res=4)); L.append(cyl(.035, .035, (.10, -.43, .245), (.5, 0, 0), S, 10, .006)); L.append(cyl(.03, .03, (-.09, -.11, .305), (.2, 0, 0), S, 10, .006))
    B = lathe([(0, 0), (.032, 0), (.032, .02), (.022, .04), (0, .046)], 12, (0, .33, .39), mat=material('beac', lambda n: dict(col=(.9, .05, .03), rough=.2, mask=1., emit=((1, .06, .03), 8))), cap=False); return L, B
def assemble():
    """высокие сетки на своих местах + лёгкие; нога лежит отдельно вдоль X"""
    Mb, Mm, Ml, Me = material('hideb', hide('b')), material('hidem', hide('m')), material('hidel', hide('l')), material('eye', eyem); G = {k: grid(k) for k in GR}; H = [tomesh('Hb', *G['b'], Mb), tomesh('Hm', *G['m'], Mm), tomesh('Hl', *G['l'], Ml)]; Lw = [low('Lb', *G['b'], 9800, Mb), low('Lm', *G['m'], 760, Mm), low('Ll', *G['l'], 1500, Ml)]
    return H, Lw
def col(o, r):
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [r, 0, 0, 1] * len(o.data.vertices)); return o
def eye():
    """глаз: полусфера, UV-слой eye — расстояние от зрачка"""
    o = lathe([(math.sin(t), -math.cos(t)) for t in np.linspace(0, pi * .62, 7)], 12, mat=material('eye', eyem), cap=False, smooth=80); u = o.data.uv_layers.new(name='eye').data
    for l in o.data.loops: c = o.data.vertices[l.vertex_index].co; u[l.index].uv = (math.acos(max(-1, min(1, -c.z))) / (pi * .62), .5)
    return xf(o, rot=(-pi / 2, 0, 0))
def hilo(H, Lj, res, chans, smp=5):
    """запекает с группы высоких на одну лёгкую сетку"""
    S = bpy.context.scene; S.cycles.samples = smp; b = S.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .03; b.max_ray_distance = .075; b.margin = 10; img = bpy.data.images.new('bk', res, res, alpha=False); img.colorspace_settings.name = 'Non-Color'; tm = bpy.data.materials.new('tgt'); tm.use_nodes = True; t = tm.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; tm.node_tree.nodes.active = t; sv = list(Lj.data.materials); idx = np.empty(len(Lj.data.polygons), np.int32); Lj.data.polygons.foreach_get('material_index', idx); Lj.data.materials.clear(); Lj.data.materials.append(tm)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in H]; Lj.select_set(True); bpy.context.view_layer.objects.active = Lj; out = {}; ms = {m.name: m for o in H for m in o.data.materials}.values()
    def px(): a = np.empty(res * res * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(res, res, 4)[::-1, :, :3].copy()
    for c in chans:
        t0 = time.time()
        if c == 'norm': bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', use_selected_to_active=True, cage_extrusion=.03, max_ray_distance=.075); out[c] = px()
        elif c == 'ao': pi_, ps = plain(H); S.cycles.samples = 40; bpy.ops.object.bake(type='AO', use_selected_to_active=True, cage_extrusion=.03, max_ray_distance=.075); S.cycles.samples = smp; unplain(H, pi_, ps); out[c] = px()
        else:
            sw = []
            for m in ms: nt = m.node_tree; r = MATS[m.name][1]; n = MATS[m.name][2]; O = [q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL'][0]; old = O.inputs[0].links[0].from_socket; e = nt.nodes.new('ShaderNodeEmission'); n.set(e.inputs[0], r[c]); nt.links.new(e.outputs[0], O.inputs[0]); sw.append((nt, O, old, e))
            bpy.ops.object.bake(type='EMIT', use_selected_to_active=True, cage_extrusion=.03, max_ray_distance=.075); out[c] = px()
            for nt, O, old, e in sw: nt.links.new(old, O.inputs[0]); nt.nodes.remove(e)
        print('  hilo', c, round(time.time() - t0, 1), flush=True)
    b.use_selected_to_active = False; return out
LS = [1.04, .97, .95, 1.1]
def export(res=2048):
    H, Lw = assemble(); Hb, Hm, Hl = H; Lb, Lm, Ll = Lw; bone = material('bone_', lambda n: dict(col=n.mix((.62, .54, .38), (.30, .19, .10), n.ss(n.noise(30, 4), .35, .7)), rough=.34)); sp = material('spike', flat((.035, .02, .016), .35)); ey = eye(); too = cone((0, 0, 0), (0, 0, -1), .13, 1, 0, bone, 5); spk = cone((0, 0, 0), (0, 0, 1), .1, 1, 0, sp, 3); gr, bea = gear(); gr = join(gr, 'gear')
    parts = [(Lb, Hb), (Lm, Hm), (Ll, Hl), (gr, None), (bea, None), (ey, None), (too, None), (spk, None)]; hi = []; lo = []
    for i, (l, h) in enumerate(parts):
        off = Vector((i * 12, 0, 0)); h = h or copy(l); h.location = off; hi.append(h); l['pid'] = i; g = l.data.attributes.new('pid', 'INT', 'FACE'); g.data.foreach_set('value', [i] * len(l.data.polygons)); xf(l, off); lo.append(l)
    for l in lo:
        while len(l.data.uv_layers): l.data.uv_layers.remove(l.data.uv_layers[0])
        l.data.uv_layers.new(name='uv')
    J_ = join(lo, 'Lall'); bpy.context.view_layer.update(); unwrap(J_, 60, .002)
    # мелочи с повтором (глаз, зуб, шип) — чуть крупнее в атласе не нужны; головы хватает
    b = hilo(hi, J_, res, ['col', 'rough', 'mask', 'norm', 'ao'], 5); ao = denoise(b['ao'], 7, .12)[..., 0]
    save('mon_c', srgb(b['col']), 86, denoise(b['mask'], 5, .1)[..., 0], (1, 2)); save('mon_n', b['norm'], 88, None, (1, 2)); save('mon_r', np.dstack([ao, b['rough'][..., 0], np.zeros_like(ao)]), 82, None, (1, 2))
    # разбираем обратно
    P = {}
    for i in range(len(parts)):
        o = copy(J_, f'p{i}'); bm = bmesh.new(); bm.from_mesh(o.data); la = bm.faces.layers.int['pid']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[la] != i], context='FACES'); bm.to_mesh(o.data); bm.free(); xf(o, (-i * 12, 0, 0)); o.data.materials.clear(); P[i] = o
    b_, m_, l_, g_, be_, e_, t_, s_ = [P[i] for i in range(8)]
    def asm(rb, rl):
        """rb, rl — доля треугольников"""
        A = []; bb = copy(b_); ll = copy(l_)
        if rb < 1: mod(bb, 'DECIMATE', ratio=rb); mod(ll, 'DECIMATE', ratio=rl)
        for o in (bb, ll): smoothA(o, 75)
        vg(bb, lambda c: (lambda h, a: {'head': h, 'abd': a, 'body': max(0, 1 - h - a)})(sst(-.80, -1.02, c.y), sst(.22, .50, c.y))); A.append(col(bb, 0))
        for s, k in ((1, 'mdL'), (-1, 'mdR')): q = copy(m_); xf(q, sc=(s, 1, 1)); vg(q, k); A.append(col(q, 0))
        A.append(col(vg(copy(g_), 'body'), 0)); A.append(col(vg(copy(be_), 'body'), 1))
        for x, y, z, r in EYES:
            for s in (-1, 1): q = copy(e_); xf(q, (s * x, y, z), (0, 0, s * math.atan2(x, .32) * .9), r); A.append(col(vg(q, 'head'), .5))
        def cn(src, p, d, r, h): q = copy(src); R = Vector((0, 0, -1) if src is t_ else (0, 0, 1)).rotation_difference(Vector(d).normalized()).to_matrix().to_4x4(); q.data.transform(Matrix.Translation(p) @ R @ Matrix.Diagonal((r / (.13 if src is t_ else .1), r / (.13 if src is t_ else .1), h, 1))); return q
        for sx in (-1, 1):
            for i in range(7): a = .12 + i * .2; A.append(col(vg(cn(t_, (sx * (.012 + .078 * math.sin(a)), -1.605 + .14 * (1 - math.cos(a)), -.03), (sx * .15, -.22, -1), .010, (.085, .055, .07, .05, .06, .045, .04)[i]), 'head'), 0))
            for i in range(5): A.append(col(vg(cn(t_, (sx * (.118 - .008 * i), -1.60 - .02 * i, -.17 - i * .052), (-sx, -.15, -.35), .009, .05 - .004 * i), 'md' + 'RL'[sx > 0]), 0))
        R = np.random.default_rng(8); me = bb.data; me.calc_loop_triangles(); full = rb == 1
        L = [f for f in b_.data.polygons if f.center.y > .5 and f.center.z > .05]; L = [L[i] for i in R.permutation(len(L))[:130 if full else 40]]
        for f in L: h = R.uniform(.05, .17) * (1.5 if f.center.z > .5 else 1); A.append(col(vg(cn(s_, f.center - f.normal * .01, f.normal + Vector((0, .7, .1)), .007, h), 'abd'), 0))
        lb = []; wl = lambda i: lambda c: (lambda a, b: {f'fe{i}': 1 - a, f'ti{i}': a * (1 - b), f'ta{i}': b})(sst(1.21, 1.30, c.x), sst(2.46, 2.53, c.x))
        L = [f for f in l_.data.polygons if .2 < f.center.x < 3.2]; L = [L[i] for i in R.permutation(len(L))[:34 if full else 10]]; leg = [ll] + [cn(s_, f.center - f.normal * .006, f.normal + Vector((.8, 0, 0)), .0055, R.uniform(.05, .13)) for f in L]; leg = join([copy(q) for q in leg], 'leg')
        for i in range(8):
            s = 1 if i < 4 else -1; x, y, z = SOCK[i % 4]; k = LS[i % 4]; q = copy(leg); vg(q, wl(i)); q.data.transform(Matrix.Translation((s * x, y, z)) @ Matrix.Rotation(0 if s > 0 else pi, 4, 'Z') @ Matrix.Scale(k, 4)); A.append(col(q, 0))
        for s, k in ((1, 'L'), (-1, 'R')): q = copy(ll); mod(q, 'DECIMATE', ratio=.45); vg(q, lambda c, k=k: (lambda a: {'pp' + k: 1 - a, 'pq' + k: a})(sst(1.2, 1.3, c.x))); q.data.transform(Matrix.Translation((s * .15, -1.0, -.09)) @ Matrix.Rotation(0 if s > 0 else pi, 4, 'Z') @ Matrix.Scale(.31, 4)); A.append(col(q, 0))
        for o in A:
            for at in [a.name for a in o.data.attributes if a.name == 'pid']: o.data.attributes.remove(o.data.attributes[at])
        return join(A, 'monster')
    jt = {'body': ((0, 0, 0), -1), 'head': ((0, -.95, .08), 0), 'mdL': ((.11, -1.42, -.06), 1), 'mdR': ((-.11, -1.42, -.06), 1), 'abd': ((0, .34, .06), 0), 'ppL': ((.15, -1.0, -.09), 1), 'pqL': ((.15 + .31 * 1.25, -1.0, -.09), None), 'ppR': ((-.15, -1.0, -.09), 1), 'pqR': ((-.15 - .31 * 1.25, -1.0, -.09), None)}
    for i in range(8):
        s = 1 if i < 4 else -1; x, y, z = SOCK[i % 4]; k = LS[i % 4]
        for b2, d, p in (('cx', 0, 0), ('fe', 0, f'cx{i}'), ('ti', 1.25, f'fe{i}'), ('ta', 2.5, f'ti{i}')): jt[f'{b2}{i}'] = ((s * (x + d * k), y, z), p)
    jt['pqL'] = (jt['pqL'][0], 'ppL'); jt['pqR'] = (jt['pqR'][0], 'ppR'); pk = Pack(); pk.mesh(asm(1, 1), 'mon', BON, color=True); pk.mesh(asm(.36, .42), 'mon1', BON, color=True)
    pk.write('mon', bones=[[k, (BON.index(p) if isinstance(p, str) else p), round(q[0], 4), round(q[2], 4), round(-q[1], 4)] for k in BON for q, p in [jt[k]]], ls=LS)
def sst(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
if __name__ == '__main__':
    a = sys.argv[1:]; reset(8)
    if 'export' in a: export()
