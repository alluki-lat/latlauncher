# Вольер 8 — строительный набор: координаты игры (x вправо, y вверх, z на юг), материалы-плитки, столкновения, наклейки
from lib import *
import cv2
AVG = {'wall': (.46, .44, .39), 'conc': (.27, .235, .19), 'plast': (.34, .28, .20), 'corr': (.26, .20, .16), 'metal': (.36, .33, .30), 'wood': (.17, .115, .07), 'asph': (.10, .08, .06), 'tile': (.36, .35, .30), 'rust': (.10, .05, .03), 'sand': (.47, .27, .12), 'glass': (.3, .35, .33), 'decal': (.3, .3, .3), 'lamp': (.8, .8, .7)}
UVS = {'wall': 2.6, 'conc': 2.6, 'plast': 2.4, 'corr': 1.8, 'metal': 2.0, 'wood': 1.25, 'asph': 4., 'tile': 2.4, 'rust': 1.6, 'glass': 1., 'lamp': 1., 'sand': 3.}
DEC = json.load(open('/home/claude/v8/blend/decals.json'))
class Kit:
    def __init__(s): s.O = {}; s.C = []; s.D = []; s.doors = []; s.rng = np.random.default_rng(8); s.noc = 0
    def mat(s, k):
        return material('k_' + k, lambda n: (lambda a: (setattr(a, 'attribute_name', 'Col'), dict(col=n.mix(AVG[k], a.outputs['Color'], 1., 'MULTIPLY'), rough=.9))[1])(n.t.nodes.new('ShaderNodeAttribute')))
    def add(s, o, k, tint=(1, 1, 1), uv=None, rot=0, uvs=None, keep=False):
        """кладёт объект (координаты Blender) в материал k; tint — цвет краски; rot=1 — повернуть узор"""
        me = o.data; me.materials.clear(); me.materials.append(s.mat(k)); a = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', list((*tint, 1)) * len(me.vertices)); me.color_attributes.active_color = a
        if not keep:
            u = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='uv'); sc = uvs or UVS[k]; off = s.rng.random(2) * 7 if uv is None else uv; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); nr = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', nr); nr = np.abs(nr.reshape(-1, 3)); lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); ax = np.repeat(np.argmax(nr + np.array([.001, 0, .002]), 1), lt); P = co[vi]; U = np.where(ax == 0, P[:, 1], P[:, 0]); V = np.where(ax == 2, P[:, 1], P[:, 2])
            if rot: U, V = V, U
            u.data.foreach_set('uv', (np.stack([U, V], 1) / sc + off).astype(np.float32).ravel())
        me.uv_layers[0].name = 'uv'; s.O.setdefault(k, []).append(o); return o
    def col(s, x, z, w, d, y0, y1, r=0, f=0):
        """f: 1 — не мешает взгляду (сетка, стекло), 2 — крыша (по ней ползает монстр), 4 — низкое укрытие"""
        s.C.append([round(x, 3), round(z, 3), round(w / 2, 3), round(d / 2, 3), round(r, 4), round(y0, 3), round(y1, 3), f])
    def b(s, k, x, y, z, w, h, d, tint=(1, 1, 1), ry=0, bev=0, c=None, rx=0, rz=0, rot=0, seg=1, uv=None):
        """короб: центр x,z; y — низ; c — столкновение (None — нет)"""
        o = box((w, d, h), (0, 0, 0), None, bev, seg, name=k); M = Matrix.Translation((x, -z, y + h / 2)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(-rz, 4, 'Y'); o.data.transform(M); s.add(o, k, tint, uv, rot)
        if c is not None: s.col(x, z, w, d, y, y + h, ry, c)
        return o
    def cy(s, k, x, y, z, r, h, tint=(1, 1, 1), seg=16, bev=.01, c=None, rx=0, rz=0, ry=0, r2=None, rot=0):
        o = cyl(r, h, (0, 0, 0), mat=None, seg=seg, bev=bev, r2=r2); o.data.transform(Matrix.Translation((x, -z, y + h / 2)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(-rz, 4, 'Y')); s.add(o, k, tint, None, rot)
        if c is not None: s.col(x, z, r * 1.8, r * 1.8, y, y + h, 0, c)
        return o
    def t(s, k, pts, r, tint=(1, 1, 1), n=7, res=0): return s.add(tube([(x, -z, y) for x, y, z in pts], r, None, n, res=res), k, tint)
    def wall(s, k, ax, c, a, b, h, th, ops=(), tint=(1, 1, 1), y0=0, inner=None, f=0, bev=0, rot=0):
        """стена вдоль оси ax на линии c от a до b; ops: (начало, конец, низ, верх)"""
        E = sorted(ops); x = a
        def piece(p, q, l, u):
            if q - p < .02 or u - l < .02: return
            m = (p + q) / 2; W = (q - p, th) if ax == 'x' else (th, q - p); X = (m, c) if ax == 'x' else (c, m); s.b(k, X[0], l, X[1], W[0], u - l, W[1], tint, bev=bev, uv=(0, 0), rot=rot); s.col(X[0], X[1], W[0], W[1], l, u, 0, f)
        for p, q, l, u in E: piece(x, p, y0, h); piece(p, q, y0, l); piece(p, q, u, h); x = q
        piece(x, b, y0, h)
    def door(s, ax, c, m, w=1.5, h=2.2, y=0): s.doors.append([round(m if ax == 'x' else c, 3), round(c if ax == 'x' else m, 3), 0 if ax == 'x' else round(pi / 2, 4), w, h])
    def frame_(s, ax, c, a, b, l, u, th, k='wood', tint=(.7, .75, .72), t=.09, bar=True, sill=True):
        X = lambda m: (m, c) if ax == 'x' else (c, m); W = lambda q: (q, th) if ax == 'x' else (th, q)
        for m in (a + t / 2, b - t / 2): p = X(m); w = W(t); s.b(k, p[0], l, p[1], w[0], u - l, w[1], tint, bev=.012)
        p = X((a + b) / 2); w = W(b - a); s.b(k, p[0], u - t, p[1], w[0], t, w[1], tint, bev=.012)
        if sill: s.b(k, p[0], l - .02, p[1], w[0] + (.12 if ax == 'x' else .1), .06, w[1] + (.1 if ax == 'x' else .12), tint, bev=.012)
        if bar: w = W(.05); w = (w[0], .05) if ax == 'x' else (.05, w[1]); s.b(k, p[0], l + (u - l) * .55, p[1], w[0], (u - l) * .45, w[1], tint)
    def dec(s, name, x, y, z, w, h, d=(0, 0, 1), up=(0, 1, 0), tint=(1, 1, 1), off=.012, flip=False, roll=0, rep=1):
        """наклейка: центр, размер, куда смотрит"""
        n = Vector((d[0], -d[2], d[1])).normalized(); u = Vector((up[0], -up[2], up[1])); r = u.cross(n).normalized(); u = n.cross(r)
        if roll: q = Quaternion(n, roll); r.rotate(q); u.rotate(q)
        c = Vector((x, -z, y)) + n * off; R = DEC[name]; v = [c + r * (a * w / 2) + u * (b * h / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; o = mk('dec', v, [(0, 1, 2, 3)], None, 0); uv = o.data.uv_layers.new(name='uv').data; U = [(R[0], 1 - R[1] - R[3]), (R[0] + R[2], 1 - R[1] - R[3]), (R[0] + R[2], 1 - R[1]), (R[0], 1 - R[1])]
        if flip: U = [U[1], U[0], U[3], U[2]]
        for i in range(4): uv[i].uv = U[i]
        s.add(o, 'decal', tint, keep=True); return o
    # ── мебель и хлам ──
    def crate(s, x, z, y=0, a=.9, ry=0, tint=(1, 1, 1)):
        s.b('wood', x, y, z, a, a, a, tint, ry, .015, 0)
        for q in (-1, 1): s.b('wood', x + math.sin(ry) * q * a * .5 * 1.0, y + .0, z + math.cos(ry) * q * a * .5, a * 1.02, a * .13, .05, tint, ry, .008); s.b('wood', x + math.sin(ry) * q * a * .5, y + a * .87, z + math.cos(ry) * q * a * .5, a * 1.02, a * .13, .05, tint, ry, .008)
        for q in (-1, 1):
            for p in (-1, 1): s.b('wood', x + math.sin(ry) * q * a * .5 + math.cos(ry) * p * a * .44, y, z + math.cos(ry) * q * a * .5 - math.sin(ry) * p * a * .44, a * .13, a, .06, tint, ry, .008)
    def barrel(s, x, z, y=0, tint=(.55, .25, .15), lie=0, ry=0):
        p = [(0, 0), (.27, 0), (.285, .015), (.285, .28), (.30, .295), (.285, .31), (.285, .58), (.30, .595), (.285, .61), (.285, .87), (.27, .885), (.255, .87), (0, .87)]; o = lathe(p, 16, mat=None, cap=False)
        if lie: o.data.transform(Matrix.Translation((x, -z, y + .29)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X') @ Matrix.Translation((0, 0, -.44))); s.col(x, z, .58, .88, y, y + .56, ry, 4)
        else: o.data.transform(Matrix.Translation((x, -z, y))); s.col(x, z, .52, .52, y, y + .88, 0, 0)
        s.add(o, 'metal', tint)
    def shelf(s, x, z, ry=0, w=2.2, h=1.9, d=.5, n=4, tint=(.45, .55, .55), stuff=.6):
        c, q = math.cos(ry), math.sin(ry); L = lambda a, b: (x + a * c + b * q, z - a * q + b * c)
        for a in (-1, 1):
            for b in (-1, 1): p = L(a * (w / 2 - .03), b * (d / 2 - .03)); s.b('metal', p[0], 0, p[1], .05, h, .05, tint, ry)
        for i in range(n): s.b('metal', x, .12 + i * (h - .2) / (n - 1), z, w, .035, d, tint, ry)
        for i in range(n - 1):
            for k in range(int(w / .28)):
                if s.rng.random() < stuff: p = L(-w / 2 + .18 + k * .28, s.rng.uniform(-.08, .08)); hh = s.rng.uniform(.12, .32); s.b(['metal', 'wood', 'metal'][k % 3], p[0], .155 + i * (h - .2) / (n - 1), p[1], s.rng.uniform(.12, .22), hh, s.rng.uniform(.14, .28), [(.6, .25, .18), (1, .95, .85), (.3, .45, .5), (.75, .6, .25)][s.rng.integers(4)], ry + s.rng.uniform(-.2, .2))
        s.col(x, z, w, d, 0, h, ry, 0)
    def locker(s, x, z, ry=0, tint=(.35, .5, .48)): s.b('metal', x, 0, z, .95, 2.0, .55, tint, ry, .015, 0); c, q = math.cos(ry), math.sin(ry); [s.b('metal', x + a * c + .285 * q, .06, z - a * q + .285 * c, .44, 1.88, .03, tint, ry, .008) for a in (-.235, .235)]; [s.b('rust', x + a * c + .31 * q, 1.0, z - a * q + .31 * c, .03, .16, .03, (1, 1, 1), ry) for a in (-.05, .42)]
    def table(s, x, z, ry=0, w=1.6, d=.8, h=.78, k='wood', tint=(1, 1, 1)):
        s.b(k, x, h - .05, z, w, .05, d, tint, ry, .01); c, q = math.cos(ry), math.sin(ry)
        for a in (-1, 1):
            for b in (-1, 1): s.b('rust', x + a * (w / 2 - .06) * c + b * (d / 2 - .06) * q, 0, z - a * (w / 2 - .06) * q + b * (d / 2 - .06) * c, .05, h - .05, .05, (1.2, 1.2, 1.2), ry)
        s.col(x, z, w, d, h - .08, h, ry, 4)
    def rock(s, x, z, r=1., y=0, seed=0, sq=.7, tint=(1.05, .82, .62)):
        import mathutils.noise as mn; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); o = bpy.context.object
        for v in o.data.vertices: p = v.co.copy(); n = mn.noise(p * 1.1 + Vector((seed * 7.1, 3, 1))) * .45 + mn.noise(p * 2.7 + Vector((seed, 1, 5))) * .18; f = 1 + n; q = p * f; q.x = math.copysign(min(abs(q.x), 1.02 + .08 * math.sin(seed)), q.x); v.co = Vector((q.x * r * 1.15, q.y * r, max(q.z, -.35) * r * sq + y + r * .12))
        o.data.transform(Matrix.Rotation(seed * 1.7, 4, 'Z')); o.data.transform(Matrix.Translation((x, -z, 0))); smoothA(o, 32); s.add(o, 'conc', tint, uvs=3.2); s.col(x, z, r * 1.65, r * 1.5, -.5, r * sq * 1.0 + y, -seed * 1.7, 0)
    def tree(s, x, z, h=3.4, seed=1):
        R = np.random.default_rng(seed)
        def br(p, d, l, r, k):
            pts = [p]; q = d.copy()
            for i in range(4): q = (q + Vector(R.uniform(-.32, .32, 3)) + Vector((0, 0, .06))).normalized(); pts.append(pts[-1] + q * (l / 4))
            s.add(tube(pts, r, None, 6 if k < 2 else 4, res=2, scale=lambda t: 1 - .62 * t), 'wood', (.75, .70, .66), rot=0)
            if k < 3:
                for i in range(3 if k == 0 else 2): j = int(R.integers(2, 5)); a = R.uniform(0, 6.28); br(pts[j], (q * .5 + Vector((math.cos(a), math.sin(a), .55))).normalized(), l * R.uniform(.5, .7), r * .45, k + 1)
        br(Vector((x, -z, -.2)), Vector((.12, .05, 1)), h, .15, 0); s.col(x, z, .3, .3, 0, h * .8, 0, 0)
    def wreck(s, x, z, ry=0, tint=(.45, .62, .66), y=-.12):
        c, q = math.cos(ry), math.sin(ry); L = lambda a, b: (x + a * c + b * q, z - a * q + b * c)
        def rb(k, sz, a, yy, b, r, tn, tp=None, rz=0): o = rbox((sz[0], sz[2], sz[1]), r, 2, 2, .02, taper=tp); p = L(a, b); o.data.transform(Matrix.Translation((p[0], -p[1], y + yy + sz[1] / 2)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(-rz, 4, 'Y')); s.add(o, k, tn)
        rb('metal', (4.1, .62, 1.72), 0, .38, 0, .18, tint); rb('metal', (2.0, .62, 1.5), -.25, .92, 0, .2, tint, lambda p: np.array([p[0] * (1 - .32 * (p[2] + .31)), p[1] * (1 - .16 * (p[2] + .31)), p[2]])); rb('glass', (1.86, .36, 1.52), -.25, 1.02, 0, .12, (.25, .3, .3), lambda p: np.array([p[0] * (1 - .30 * (p[2] + .25)), p[1] * (1 - .13 * (p[2] + .25)), p[2]]))
        for a in (-1.28, 1.28):
            for b in (-.80, .80): p = L(a, b); s.cy('rust', p[0], y + .32 - .11, p[1], .32, .22, (.35, .3, .28), 14, .04, rx=pi / 2, ry=ry)
        for b in (-.6, .6): p = L(2.02, b); s.cy('lamp', p[0], y + .68, p[1], .10, .05, (.4, .4, .38), 10, 0, rz=pi / 2, ry=ry)
        s.col(x, z, 4.1, 1.72, -.2, y + 1.0, ry, 0); p = L(-.25, 0); s.col(p[0], p[1], 1.9, 1.4, y + 1.0, y + 1.5, ry, 0)
    def container(s, x, z, ry=0, y=0, tint=(.6, .3, .2), ends=(1, 1)):
        """контейнер 6.06×2.44×2.6; ends — закрыты ли торцы"""
        c, q = math.cos(ry), math.sin(ry); L = lambda a, b: (x + a * c + b * q, z - a * q + b * c); W, H, D = 6.06, 2.6, 2.44; op = ends != (1, 1)
        for b in (-1, 1): p = L(0, b * (D / 2 - .05)); s.b('corr', p[0], y + .14, p[1], W - .2, H - .26, .05, tint, ry, uv=(0, 0)); s.col(p[0], p[1], W, .12, y, y + H, ry, 0) if op else None
        s.b('metal', x, y + H - .12, z, W - .1, .07, D - .1, tint, ry); s.b('wood' if op else 'metal', x, y + .10, z, W - .1, .06, D - .1, (.7, .65, .6), ry)
        for a in (-1, 1):
            for b in (-1, 1): p = L(a * (W / 2 - .07), b * (D / 2 - .07)); s.b('metal', p[0], y, p[1], .14, H, .14, tint, ry, .015)
        for b in (-1, 1):
            for yy in (0, H - .13): p = L(0, b * (D / 2 - .06)); s.b('metal', p[0], y + yy, p[1], W, .13, .12, tint, ry, .012)
        for a in (-1, 1):
            for yy in (0, H - .13): p = L(a * (W / 2 - .06), 0); s.b('metal', p[0], y + yy, p[1], .12, .13, D, tint, ry, .012)
        for a, e in zip((-1, 1), ends):
            if e:
                p = L(a * (W / 2 - .06), 0); s.b('metal', p[0], y + .12, p[1], .06, H - .24, D - .2, tint, ry); s.col(p[0], p[1], .12, D, y, y + H, ry, 0) if op else None
                for b in (-.75, -.3, .3, .75): p = L(a * (W / 2 - .01), b); s.cy('rust', p[0], y + .15, p[1], .025, H - .3, (1.4, 1.3, 1.2), 6, 0)
            else:
                for b in (-1, 1): p = L(a * (W / 2 + .52), b * (D / 2 - .02 + .28)); s.b('metal', p[0], y + .12, p[1], 1.16, H - .24, .06, tint, ry - a * b * -.45)
        if op: s.col(x, z, W, D, y + H - .14, y + H, ry, 2); s.col(x, z, W - .1, D - .1, y, y + .16, ry, 1)
        else: s.col(x, z, W, D, y, y + H, ry, 2)
    def arch(s, k, x, z0, z1, h, rise, r, tint, seg=12): return s.t(k, [(x, h + rise * math.sin(pi * i / seg), z0 + (z1 - z0) * (.5 - .5 * math.cos(pi * i / seg))) for i in range(seg + 1)], r, tint, 6)
    def join_all(s, name='static'):
        L = []; 
        for k, v in s.O.items(): L.append(join(v, k))
        return {o.name: o for o in L}
def lightmap_uv(objs, res, ang=66):
    """общая развёртка второго слоя для нескольких сеток"""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if 'lm' not in o.data.uv_layers: o.data.uv_layers.new(name='lm')
        o.data.uv_layers['lm'].active = True; o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang), island_margin=0, area_weight=0); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin_method='FRACTION', margin=2.2 / res, rotate=True, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
def bake_light(objs, res, smp, filt, uv='lm', margin=3):
    """печёт свет (без цвета поверхности) со всех сеток в одну картинку"""
    S = bpy.context.scene; img = bpy.data.images.new('lmap', res, res, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'; S.cycles.samples = smp; S.render.bake.margin = margin; S.render.bake.use_clear = False; tn = []
    for m in {m.name: m for o in objs for m in o.data.materials}.values(): t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; tn.append((m, t))
    for o in objs: o.data.uv_layers[uv].active = True
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; t0 = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter=filt, margin=margin); a = np.empty(res * res * 4, np.float32); img.pixels.foreach_get(a); [m.node_tree.nodes.remove(t) for m, t in tn]; bpy.data.images.remove(img); print('  light', filt, round(time.time() - t0, 1), flush=True); return a.reshape(res, res, 4)[::-1, :, :3].copy()
def nlm(a, h=7):
    """чистит шум запекания"""
    b = np.clip(a / max(1e-6, np.percentile(a, 99.7)), 0, 1); m = max(1e-6, np.percentile(a, 99.7)); u = (np.sqrt(b) * 255).astype(np.uint8); u = cv2.fastNlMeansDenoising(u, None, h, 5, 15); r = (u / 255.) ** 2 * m; return np.where(a > m, a, r)
