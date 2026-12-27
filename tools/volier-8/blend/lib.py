# Вольер 8 — общий набор: формы, материалы (узлы Cycles), запекание, экспорт в .bin
import bpy, bmesh, math, os, json, time, sys
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion
pi = math.pi
OUT = '/home/claude/v8/out/'; SHOT = '/home/claude/v8/shots/'
os.makedirs(OUT, exist_ok=True); os.makedirs(SHOT, exist_ok=True)

def reset(samples=16):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
    S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = samples; S.cycles.use_denoising = True
    S.view_settings.view_transform = 'AgX'; MATS.clear(); return S

# ── сетка ──
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mk(name, v, f, mat=None, smooth=40):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.validate(); o = link(bpy.data.objects.new(name, me))
    if mat: me.materials.append(mat)
    if smooth: smoothA(o, smooth)
    return o
def smoothA(o, a=40):
    me = o.data; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(a)); return o
def xf(o, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1)):
    if not hasattr(sc, '__len__'): sc = (sc,) * 3
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*sc, 1)); o.data.transform(M)
    if sc[0] * sc[1] * sc[2] < 0: o.data.flip_normals()
    return o
def mod(o, ty, **k):
    m = o.modifiers.new(ty, ty)
    for a, b in k.items(): setattr(m, a, b)
    apply(o); return o
def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old); return o
def box(s, loc=(0, 0, 0), mat=None, bev=.01, seg=2, rot=(0, 0, 0), name='box', smooth=40):
    x, y, z = [q / 2 for q in s]; v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = mk(name, v, f, mat, 0)
    if bev: mod(o, 'BEVEL', width=min(bev, min(x, y, z) * .98), segments=seg, limit_method='NONE')
    smoothA(o, smooth); return xf(o, loc, rot)
def rbox(s, r=.05, k=3, m=2, bulge=0., loc=(0, 0, 0), rot=(0, 0, 0), mat=None, name='rbox', taper=None):
    """скруглённый короб с сеткой на гранях: r — радиус, bulge — выпуклость (число или по осям)"""
    H = np.array(s) / 2; r = min(r, *(H * .999)); T = []
    if not hasattr(bulge, '__len__'): bulge = (bulge,) * 3
    for h in H:
        c = [-h + r - r * math.cos(pi / 2 * i / k) * 1.0 for i in range(k)]; c = [-h + r - r * math.tan(pi / 4 * (1 - i / k)) for i in range(k)]; inn = list(np.linspace(-h + r, h - r, m + 1)); T.append(c + inn + [-q for q in c[::-1]])
    V = []; F = []
    for ax in range(3):
        a, b = (ax + 1) % 3, (ax + 2) % 3; ta, tb = T[a], T[b]
        for sg in (-1, 1):
            o0 = len(V)
            for i in ta:
                for j in tb:
                    p = np.zeros(3); p[ax] = sg * H[ax]; p[a] = i; p[b] = j; q = np.clip(p, -(H - r), H - r); d = p - q; l = np.linalg.norm(d); P = q + d / l * r; P[ax] += sg * bulge[ax] * max(0, 1 - (i / H[a]) ** 2) * max(0, 1 - (j / H[b]) ** 2); V.append(P)
            na, nb = len(ta), len(tb)
            for i in range(na - 1):
                for j in range(nb - 1): f = (o0 + i * nb + j, o0 + (i + 1) * nb + j, o0 + (i + 1) * nb + j + 1, o0 + i * nb + j + 1); F.append(f if sg > 0 else f[::-1])
    if taper: V = [taper(p) for p in V]
    o = mk(name, V, F, mat, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); smoothA(o, 60); return xf(o, loc, rot)
def lathe(prof, seg=20, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, cap=True, name='lathe', smooth=40, sx=1, sy=1):
    v = []; f = []; n = len(prof)
    for r, z in prof:
        for i in range(seg): a = 2 * pi * i / seg; v.append((r * math.cos(a) * sx, r * math.sin(a) * sy, z))
    for j in range(n - 1):
        for i in range(seg): a, b = j * seg + i, j * seg + (i + 1) % seg; f.append((a, b, b + seg, a + seg))
    if cap: f.append(tuple(range(seg))[::-1]); f.append(tuple((n - 1) * seg + i for i in range(seg)))
    o = mk(name, v, f, mat, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    smoothA(o, smooth); return xf(o, loc, rot)
def cyl(r, h, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, seg=20, bev=.004, r2=None, name='cyl', bs=2, smooth=40):
    r2 = r if r2 is None else r2; b = min(bev, h * .45, r * .9, max(r2, .001) * .9); p = []
    if bev and r2 > .002:
        for i in range(bs + 1): a = pi / 2 * i / bs; p.append((r - b + b * math.sin(a), -h / 2 + b - b * math.cos(a)))
        for i in range(bs + 1): a = pi / 2 * i / bs; p.append((r2 - b + b * math.cos(a), h / 2 - b + b * math.sin(a)))
    else: p = [(r, -h / 2), (r2, h / 2)]
    return lathe(p, seg, loc, rot, mat, True, name, smooth)
def sweep(pts, prof, closed=False, mat=None, name='sweep', smooth=40, up=None, scale=None, capends=True):
    """протягивает замкнутый профиль [(u,v)] вдоль ломаной pts"""
    P = [Vector(p) for p in pts]; n = len(P); m = len(prof); v = []; f = []; U = None
    for i in range(n):
        t = (P[(i + 1) % n] - P[i - 1]) if closed else (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]); t.normalize()
        if up is not None: u = Vector(up(i) if callable(up) else up); u = (u - t * u.dot(t)).normalized()
        else:
            if U is None: U = t.orthogonal().normalized()
            U = (U - t * U.dot(t)).normalized(); u = U
        w = t.cross(u); s = scale(i / (n - 1)) if scale else 1
        for a, b in prof: v.append(P[i] + u * (a * s) + w * (b * s))
    for i in range(n if closed else n - 1):
        for j in range(m): a = i * m + j; b = i * m + (j + 1) % m; c = ((i + 1) % n) * m + (j + 1) % m; d = ((i + 1) % n) * m + j; f.append((a, b, c, d))
    if not closed and capends: f.append(tuple(range(m))[::-1]); f.append(tuple((n - 1) * m + j for j in range(m)))
    o = mk(name, v, f, mat, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return smoothA(o, smooth)
def circ(r, n=8, ph=0): return [(r * math.cos(2 * pi * i / n + ph), r * math.sin(2 * pi * i / n + ph)) for i in range(n)]
def tube(pts, r, mat=None, n=8, closed=False, res=0, name='tube', scale=None):
    if res: pts = spline(pts, res, closed)
    return sweep(pts, circ(r, n), closed, mat, name, 60, scale=scale)
def spline(P, res, closed=False):
    P = [Vector(p) for p in P]; n = len(P); o = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (P[(i - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]) if closed else (P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n - 1)])
        for k in range(res): t = k / res; o.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: o.append(P[-1])
    return o
def rrect(w, h, r, seg=5):
    """скруглённый прямоугольник, точки против часовой"""
    o = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, pi / 2), (-w / 2 + r, -h / 2 + r, pi), (w / 2 - r, -h / 2 + r, 1.5 * pi)):
        for i in range(seg + 1): a = a0 + pi / 2 * i / seg; o.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return o
def plate(w, h, r, d, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bev=.004, seg=5, bulge=0, name='plate', bs=2):
    """пластина в плоскости XZ, лицом к -Y; bulge — выпуклость"""
    rings = []; P = rrect(w, h, r, seg)
    for i in range(bs + 1): a = pi / 2 * i / bs; k = bev * (1 - math.sin(a)); rings.append((k, -d + bev - bev * math.sin(a) if i else -d + bev))
    v = []; f = []; n = len(P); lay = [(0, 0)] + [(bev * (1 - math.cos(pi / 2 * i / bs)), -d + bev - bev * math.sin(pi / 2 * i / bs)) for i in range(bs + 1)]
    ins = [.25, .5, .75] if bulge else []
    def ring(k, y, s=1): return [((x * s) - (math.copysign(k, x)), y, (z * s) - math.copysign(k, z)) for x, z in P]
    L = [ring(k, y) for k, y in lay]
    for q in ins:
        s = 1 - q; L.append([(x * s, -d - bulge * (1 - (s ** 2)), z * s) for x, z in P])
    for R in L: v += R
    for j in range(len(L) - 1):
        for i in range(n): a = j * n + i; b = j * n + (i + 1) % n; f.append((a, b, b + n, a + n))
    if bulge: v.append((0, -d - bulge, 0)); c = len(v) - 1; j = (len(L) - 1) * n; f += [(j + i, j + (i + 1) % n, c) for i in range(n)]
    else: f.append(tuple((len(L) - 1) * n + i for i in range(n)))
    f.append(tuple(range(n))[::-1]); o = mk(name, v, f, mat, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); smoothA(o, 40); return xf(o, loc, rot)
def frame(w, h, r, prof, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, seg=5, name='frame'):
    """рамка в плоскости XZ; профиль (наружу, вперёд(-Y))"""
    P = rrect(w, h, r, seg); n = len(P); v = []; f = []; m = len(prof)
    for i in range(n):
        a = Vector(P[i - 1]); b = Vector(P[(i + 1) % n]); t = (b - a).normalized(); nx, nz = t.y, -t.x
        for u, d in prof: v.append((P[i][0] + nx * u, -d, P[i][1] + nz * u))
    for i in range(n):
        for j in range(m): a = i * m + j; b = i * m + (j + 1) % m; c = ((i + 1) % n) * m + (j + 1) % m; d = ((i + 1) % n) * m + j; f.append((a, b, c, d))
    o = mk(name, v, f, mat, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); smoothA(o, 40); return xf(o, loc, rot)
def bellows(L, r0, r1, n, amp=.012, seg=14, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, name='bel'):
    p = []; N = n * 4
    for i in range(N + 1): t = i / N; p.append((r0 + (r1 - r0) * t + amp * (.5 - .5 * math.cos(2 * pi * n * t)), L * t))
    return lathe(p, seg, loc, rot, mat, True, name, 70)
def screw(loc, d=(0, -1, 0), r=.008, mat=None, h=.004):
    o = cyl(r, h, (0, 0, h / 2), mat=mat, seg=8, bev=.0015, bs=1); q = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()); o.data.transform(Matrix.Translation(loc) @ q.to_matrix().to_4x4()); return o
def boolean(a, b, op='DIFFERENCE', keep=False):
    m = a.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.object = b; m.solver = 'EXACT'; apply(a)
    if not keep: bpy.data.objects.remove(b)
    return a
def join(L, name='j'):
    L = [o for o in L if o]; bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o
def copy(o, name=None): c = o.copy(); c.data = o.data.copy(); link(c); c.name = name or o.name; return c
def mirX(o): c = copy(o); return xf(c, sc=(-1, 1, 1))
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
def vg(o, w):
    """веса: имя кости или функция(co)->{кость:вес}"""
    if isinstance(w, str): g = o.vertex_groups.get(w) or o.vertex_groups.new(name=w); g.add(list(range(len(o.data.vertices))), 1, 'REPLACE'); return o
    for v in o.data.vertices:
        for b, k in w(v.co).items():
            if k > .001: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([v.index], k, 'REPLACE')
    return o

# ── узлы ──
MATS = {}
class N:
    def __init__(s, m): s.t = m.node_tree
    def new(s, ty, **k):
        n = s.t.nodes.new('ShaderNode' + ty)
        for a, b in k.items():
            if a[0] == '_': setattr(n, a[1:], b)
            else: s.set(n.inputs[int(a[1:])] if a[0] == 'i' and a[1:].isdigit() else n.inputs[a], b)
        return n
    def set(s, i, v):
        if hasattr(v, 'links'): s.t.links.new(v, i)
        elif hasattr(v, '__len__'):
            v = tuple(v); i.default_value = v + (1,) if len(v) == 3 and i.type == 'RGBA' else v
        else: i.default_value = (v, v, v, 1) if i.type == 'RGBA' else (v, v, v) if i.type == 'VECTOR' else v
    def m(s, op, a, b=0, c=0, clamp=False):
        n = s.t.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp; s.set(n.inputs[0], a); s.set(n.inputs[1], b); s.set(n.inputs[2], c); return n.outputs[0]
    def mul(s, a, b): return s.m('MULTIPLY', a, b)
    def add(s, a, b): return s.m('ADD', a, b)
    def sub(s, a, b): return s.m('SUBTRACT', a, b)
    def sat(s, a): return s.m('ADD', a, 0, clamp=True)
    def ss(s, a, lo, hi):
        n = s.t.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.set(n.inputs[0], a); s.set(n.inputs[1], lo); s.set(n.inputs[2], hi); return n.outputs[0]
    def mix(s, a, b, f, bl='MIX'):
        n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = bl; n.clamp_factor = True; s.set(n.inputs[0], f); s.set(n.inputs[6], a); s.set(n.inputs[7], b); return n.outputs[2]
    def mixf(s, a, b, f): n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'FLOAT'; n.clamp_factor = True; s.set(n.inputs[0], f); s.set(n.inputs[2], a); s.set(n.inputs[3], b); return n.outputs[0]
    def pos(s):
        if not hasattr(s, '_p'): s._p = s.t.nodes.new('ShaderNodeTexCoord').outputs['Object']
        return s._p
    def map(s, sc=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), v=None): n = s.new('Mapping', i0=v or s.pos()); s.set(n.inputs[1], loc); s.set(n.inputs[2], rot); s.set(n.inputs[3], sc if hasattr(sc, '__len__') else (sc,) * 3); return n.outputs[0]
    def noise(s, sc=5, det=4, ro=.55, dist=0, v=None, out=0): n = s.t.nodes.new('ShaderNodeTexNoise'); s.set(n.inputs['Vector'], v or s.pos()); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ro; n.inputs['Distortion'].default_value = dist; return n.outputs[out]
    def vor(s, sc=5, feat='F1', v=None, rnd=1, out=0): n = s.t.nodes.new('ShaderNodeTexVoronoi'); n.feature = feat; s.set(n.inputs['Vector'], v or s.pos()); n.inputs['Scale'].default_value = sc; n.inputs['Randomness'].default_value = rnd; return n.outputs[out]
    def ao(s, d=.06, smp=6): n = s.t.nodes.new('ShaderNodeAmbientOcclusion'); n.samples = smp; n.inputs['Distance'].default_value = d; return n.outputs['AO']
    def edge(s, r=.006, smp=6):
        """0 — плоско, 1 — на ребре"""
        b = s.t.nodes.new('ShaderNodeBevel'); b.samples = smp; b.inputs['Radius'].default_value = r; g = s.t.nodes.new('ShaderNodeNewGeometry'); d = s.t.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; s.t.links.new(b.outputs[0], d.inputs[0]); s.t.links.new(g.outputs['Normal'], d.inputs[1]); return s.m('SUBTRACT', 1, d.outputs['Value'], clamp=True)
    def nz(s): g = s.t.nodes.new('ShaderNodeNewGeometry'); x = s.t.nodes.new('ShaderNodeSeparateXYZ'); s.t.links.new(g.outputs['Normal'], x.inputs[0]); return x.outputs[2]
    def sep(s, v=None): x = s.t.nodes.new('ShaderNodeSeparateXYZ'); s.set(x.inputs[0], v or s.pos()); return x.outputs
    def bump(s, h, st=.3, d=.01, r=0):
        n = s.t.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = st; n.inputs['Distance'].default_value = d; s.set(n.inputs['Height'], h)
        if r: b = s.t.nodes.new('ShaderNodeBevel'); b.samples = 6; b.inputs['Radius'].default_value = r; s.t.links.new(b.outputs[0], n.inputs['Normal'])
        return n.outputs[0]
    def decal(s, col, img, M, size, depth=.05, tint=None, mask=False):
        """проецирует картинку (с альфой): M — матрица (X вправо, Y вверх, Z к зрителю)"""
        inv = (M @ Matrix.Diagonal((size[0], size[1], 1, 1))).inverted(); v = s.pos()
        def row(i): n = s.t.nodes.new('ShaderNodeVectorMath'); n.operation = 'DOT_PRODUCT'; s.set(n.inputs[0], v); n.inputs[1].default_value = tuple(inv[i][:3]); return s.add(n.outputs['Value'], inv[i][3])
        x, y, z = row(0), row(1), row(2); c = s.t.nodes.new('ShaderNodeCombineXYZ'); s.set(c.inputs[0], s.add(x, .5)); s.set(c.inputs[1], s.add(y, .5)); t = s.t.nodes.new('ShaderNodeTexImage'); t.image = img; t.extension = 'CLIP'; s.t.links.new(c.outputs[0], t.inputs[0])
        g = s.t.nodes.new('ShaderNodeNewGeometry'); d = s.t.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; s.t.links.new(g.outputs['Normal'], d.inputs[0]); d.inputs[1].default_value = tuple((M.to_3x3() @ Vector((0, 0, 1))).normalized()); f = s.mul(s.mul(t.outputs['Alpha'], s.m('LESS_THAN', s.m('ABSOLUTE', z), depth)), s.m('GREATER_THAN', d.outputs['Value'], .3))
        r = s.mix(col, t.outputs['Color'], f); return (r, f) if mask else r

def material(name, fn):
    """fn(N) -> dict(col, rough, metal, mask, norm)"""
    if name in MATS: return MATS[name][0]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = N(m); r = dict(col=(.5, .5, .5), rough=.5, metal=0., mask=0., norm=None, emit=None); r.update(fn(n)); b = m.node_tree.nodes['Principled BSDF']
    n.set(b.inputs['Base Color'], r['col']); n.set(b.inputs['Roughness'], r['rough']); n.set(b.inputs['Metallic'], r['metal'])
    if r['norm'] is not None: n.set(b.inputs['Normal'], r['norm'])
    if r['emit']: n.set(b.inputs['Emission Color'], r['emit'][0]); b.inputs['Emission Strength'].default_value = r['emit'][1]
    MATS[name] = (m, r, n); return m

# готовые рецепты
def paint(col, tint=0., wear=1., dirt=1., rough=.42, chipc=(.33, .32, .31), er=.006, sc=1., dust=.35, prim=(.16, .13, .11), decals=None, sand=0., seams=()):
    def f(n):
        big = n.noise(3.2 * sc, 5, .6); fine = n.noise(38 * sc, 6, .7); mid = n.noise(11 * sc, 5, .62, .6)
        e = n.edge(er); ch = n.sat(n.add(n.mul(n.ss(e, .015, .16), 1.15), n.sub(n.mul(mid, 1.25), .92)))
        spots = n.ss(n.add(n.mul(fine, .55), n.mul(mid, .62)), .735 - .02 * wear, .765); chip = n.mul(n.m('MAXIMUM', n.ss(ch, .33 / max(wear, .05), .42 / max(wear, .05)), n.mul(spots, .9 if wear > .3 else 0)), 1 if wear > 0 else 0)
        rim = n.mul(n.ss(ch, .22 / max(wear, .05), .34 / max(wear, .05)), 1 if wear > 0 else 0)
        base = n.mix(col, tuple(c * .78 for c in col), n.ss(big, .35, .7)); scr = n.noise(1, 3, .5, 0, n.map((160 * sc, 7 * sc, 26 * sc), rot=(.4, .5, .2))); base = n.mix(base, tuple(min(1, c * 1.18 + .02) for c in col), n.mul(n.ss(scr, .66, .74), .5 * min(wear, 1)))
        df = 0.
        if decals: base, df = decals(n, base)
        c = n.mix(base, prim, n.mul(rim, .85)); met = n.mix(chipc, tuple(q * .6 for q in chipc), fine); c = n.mix(c, met, chip)
        cav = n.m('SUBTRACT', 1, n.ss(n.ao(.05 / sc ** .5), .35, .95)); drt = n.sat(n.mul(n.add(n.mul(cav, .95), n.mul(n.ss(big, .5, .78), .28)), dirt)); c = n.mix(c, (.13, .095, .065), n.mul(drt, .72))
        up = n.mul(n.mul(n.ss(n.nz(), .35, .95), n.ss(mid, .38, .66)), dust); c = n.mix(c, (.62, .45, .28), up)
        if sand: up = n.m('MAXIMUM', up, n.mul(n.ss(n.add(n.sep()[2], n.mul(n.sub(mid, .5), sand * .9)), sand, sand * .1), .8)); c = n.mix(c, (.6, .43, .27), n.mul(up, .8))
        sm = 0.
        for ax, v0, lo, hi, w in seams: p = n.sep(); q = n.m('LESS_THAN', n.m('ABSOLUTE', n.sub(p[ax], v0)), w); q = n.mul(q, n.mul(n.m('GREATER_THAN', p[2], lo), n.m('LESS_THAN', p[2], hi))); sm = n.m('MAXIMUM', sm, q); c = n.mix(c, (.02, .018, .016), n.mul(q, .88))
        ro = n.mixf(n.mixf(rough, rough + .2, n.ss(fine, .4, .7)), .38, chip); ro = n.mixf(ro, .9, n.m('MAXIMUM', n.mul(drt, .8), up))
        mk_ = n.mul(n.mul(n.m('SUBTRACT', 1, n.m('MAXIMUM', chip, n.mul(rim, .8)), clamp=True), n.m('SUBTRACT', 1, n.mul(drt, .75))), n.m('SUBTRACT', 1, up))
        mk_ = n.mul(n.mul(mk_, n.m('SUBTRACT', 1, df)), n.m('SUBTRACT', 1, sm))
        h = n.add(n.mul(n.m('SUBTRACT', 1, n.m('MAXIMUM', chip, n.mul(rim, .3))), .8), n.sub(n.mul(fine, .06), n.mul(sm, 1.4)))
        return dict(col=c, rough=ro, metal=n.mul(chip, .9), mask=n.mul(mk_, tint), norm=n.bump(h, .5, .0016, er * .75))
    return f
def metal(col=(.42, .41, .4), rough=.34, rust=.35, er=.004, sc=1., dirt=1.):
    def f(n):
        big = n.noise(6 * sc, 6, .65); fine = n.noise(55 * sc, 5, .7); e = n.ss(n.edge(er), .02, .25); cav = n.m('SUBTRACT', 1, n.ss(n.ao(.04), .35, .95)); r = n.mul(n.ss(n.add(n.mul(big, .8), n.mul(cav, .35)), .62 - .25 * rust, .78 - .2 * rust), 1 if rust > 0 else 0)
        c = n.mix(n.mix(col, tuple(q * .62 for q in col), n.ss(fine, .35, .7)), tuple(min(1, q * 1.5) for q in col), n.mul(e, .7)); rc = n.mix((.19, .075, .03), (.36, .16, .06), n.ss(fine, .35, .65)); c = n.mix(c, rc, r); c = n.mix(c, (.05, .04, .032), n.mul(n.mul(cav, .75), dirt))
        return dict(col=c, rough=n.mixf(n.mixf(rough, rough + .22, fine), .92, r), metal=n.m('SUBTRACT', 1, n.mul(r, .9)), norm=n.bump(n.add(n.mul(r, .7), n.mul(fine, .25)), .4, .0012, er))
    return f
def rubber(col=(.028, .028, .03), rough=.62, dust=.55, er=.003, sand=0.):
    def f(n):
        big = n.noise(7, 5, .6); fine = n.noise(70, 4, .7); e = n.ss(n.edge(er), .02, .3); up = n.mul(n.mul(n.ss(n.nz(), .1, .95), n.ss(big, .35, .65)), dust); cav = n.m('SUBTRACT', 1, n.ss(n.ao(.03), .4, .95))
        if sand: up = n.m('MAXIMUM', up, n.mul(n.ss(n.add(n.sep()[2], n.mul(n.sub(big, .5), sand)), sand, sand * .1), .75))
        c = n.mix(col, tuple(q * 2.4 for q in col), n.add(n.mul(e, .55), n.mul(fine, .25))); c = n.mix(c, (.42, .3, .19), n.m('MAXIMUM', up, n.mul(cav, .42 * dust))); return dict(col=c, rough=n.mixf(rough, .93, up), norm=n.bump(fine, .25, .0008, er))
    return f
def flat(col, rough=.5, metal=0., emit=None): return lambda n: dict(col=col, rough=rough, metal=metal, emit=emit)

# ── развёртка, запекание, экспорт ──
def unwrap(o, ang=66, margin=.003, rot=True):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    if not o.data.uv_layers: o.data.uv_layers.new(name='uv')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang), island_margin=margin, area_weight=.3, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=margin, rotate=rot); bpy.ops.object.mode_set(mode='OBJECT'); return o
def bake(o, res, ch=('col', 'rough', 'metal', 'norm', 'ao'), smp=8, mask=False, margin=None, aodist=.35):
    """возвращает numpy uint8 карты"""
    S = bpy.context.scene; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; S.cycles.samples = smp; S.render.bake.margin = margin or max(4, res // 128); out = {}
    ms = [m for m in o.data.materials]; tn = {}
    img = bpy.data.images.new('bk', res, res, float_buffer=False, alpha=False); img.colorspace_settings.name = 'Non-Color'
    for m in ms: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; tn[m.name] = t
    def px(): a = np.empty(res * res * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(res, res, 4)[::-1, :, :3].copy()
    for c in list(ch) + (['mask'] if mask else []):
        t0 = time.time()
        if c == 'norm': bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT'); out[c] = px(); print('  bake', c, round(time.time() - t0, 1), flush=True); continue
        if c == 'ao':
            w = S.world or bpy.data.worlds.new('w'); S.world = w
            try: w.light_settings.distance = aodist
            except Exception: pass
            idx, sl = plain([o], img); S.cycles.samples = max(32, smp * 5); bpy.ops.object.bake(type='AO'); S.cycles.samples = smp; unplain([o], idx, sl); out[c] = px(); print('  bake', c, round(time.time() - t0, 1), flush=True); continue
        sv = []
        for m in ms:
            nt = m.node_tree; r = MATS[m.name][1]; n = MATS[m.name][2]; O = [q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL'][0]; old = O.inputs[0].links[0].from_socket; e = nt.nodes.new('ShaderNodeEmission'); v = r[c]
            n.set(e.inputs[0], v); nt.links.new(e.outputs[0], O.inputs[0]); sv.append((nt, O, old, e))
        bpy.ops.object.bake(type='EMIT'); out[c] = px()
        for nt, O, old, e in sv: nt.links.new(old, O.inputs[0]); nt.nodes.remove(e)
        print('  bake', c, round(time.time() - t0, 1), flush=True)
    for m in ms: m.node_tree.nodes.remove(tn[m.name])
    bpy.data.images.remove(img); return out
def plain(L, img=None):
    """на время подменяет материалы простым белым (AO считается в разы быстрее)"""
    m = bpy.data.materials.get('plain_') or bpy.data.materials.new('plain_'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .8, .8, 1)
    if img: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t
    I, S_ = [], []
    for o in L: a = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('material_index', a); I.append(a); S_.append(list(o.data.materials)); o.data.materials.clear(); o.data.materials.append(m)
    return I, S_
def unplain(L, I, S_):
    for o, a, s in zip(L, I, S_):
        o.data.materials.clear(); [o.data.materials.append(m) for m in s]; o.data.polygons.foreach_set('material_index', a)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
from amap import half
def save(name, a, q=88, alpha=None, sizes=(1,)):
    """webp; sizes — делители размера (1 — как есть, 2 — половина с суффиксом s)"""
    from PIL import Image
    a = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); im = Image.fromarray(a if alpha is None else np.dstack([a, (127.5 + np.clip(alpha, 0, 1) * 127.5 + .5).astype(np.uint8)]))
    for d in sizes:
        p = OUT + name + ('' if d == 1 else 's' if d == 2 else str(d)) + '.webp'; (im if d == 1 else half(im, d)).save(p, quality=q, method=5, exact=True); print('  ', p, os.path.getsize(p) // 1024, 'KB')
def denoise(a, s=5, sc=.06):
    import cv2; return cv2.bilateralFilter(a.astype(np.float32), s, sc, s)
def maps(o, name, res, final=None, smp=8, mask=False, q=86, aodist=.35, sizes=(1, 2)):
    b = bake(o, res, smp=smp, mask=mask, aodist=aodist); import cv2
    if final and final != res: b = {k: cv2.resize(v, (final, final), interpolation=cv2.INTER_AREA) for k, v in b.items()}
    ao = denoise(b['ao'], 7, .12)[..., 0]; save(name + '_c', srgb(b['col']), q, denoise(b['mask'], 5, .1)[..., 0] if mask else None, sizes); save(name + '_n', b['norm'], q + 2, None, sizes); save(name + '_r', np.dstack([ao, b['rough'][..., 0], b['metal'][..., 0]]), q - 4, None, sizes); return b

class Pack:
    """несколько сеток в одном .bin: [u32 длина заголовка][json][данные]"""
    def __init__(s): s.h = {'m': []}; s.b = bytearray()
    def put(s, a):
        while len(s.b) % 4: s.b += b'\0'
        o = len(s.b); s.b += a.tobytes(); return o
    def mesh(s, o, name=None, bones=None, uv1=False, color=False, tang=True, extra=None, uvq=True):
        me = o.data; me = me.copy(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='BEAUTY', ngon_method='BEAUTY'); bm.to_mesh(me); bm.free(); nl = len(me.loops)
        co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi); nr = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)
        P = co[vi]; Y = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); P = Y(P); Nn = Y(nr); cols = [np.round(P * 20000).astype(np.int64), np.round(Nn * 127).astype(np.int64)]; uv = None
        if me.uv_layers: uv = np.empty(nl * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2).copy(); uv[:, 1] = 1 - uv[:, 1]; cols.append(np.round(uv * 16384).astype(np.int64))
        if uv1: u1 = np.empty(nl * 2, np.float32); me.uv_layers[1].data.foreach_get('uv', u1); u1 = u1.reshape(-1, 2).copy(); u1[:, 1] = 1 - u1[:, 1]; cols.append(np.round(u1 * 65535).astype(np.int64))
        if color: ca = me.color_attributes[0]; c = np.empty(len(ca.data) * 4, np.float32); ca.data.foreach_get('color', c); c = c.reshape(-1, 4); c = c[vi] if ca.domain == 'POINT' else c; cols.append(np.round(np.clip(c, 0, 1) * 255).astype(np.int64))
        if tang and uv is not None:
            me.calc_tangents(); tg = np.empty(nl * 3, np.float32); me.loops.foreach_get('tangent', tg); sg = np.empty(nl, np.float32); me.loops.foreach_get('bitangent_sign', sg); tg = np.concatenate([Y(tg.reshape(-1, 3)), sg[:, None]], 1); cols.append(np.round(tg * 100).astype(np.int64))
        if bones:
            gi = {g.index: bones.index(g.name) for g in o.vertex_groups if g.name in bones}; J = np.zeros((len(me.vertices), 4), np.int64); W = np.zeros((len(me.vertices), 4), np.float32)
            for v in me.vertices:
                L = sorted([(g.weight, gi[g.group]) for g in v.groups if g.group in gi], reverse=True)[:4]; t = sum(w for w, _ in L) or 1
                for k, (w, b) in enumerate(L): J[v.index, k] = b; W[v.index, k] = w / t
            cols += [J[vi], np.round(W[vi] * 255).astype(np.int64)]
        K = np.concatenate(cols, 1); _, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); first = first[order]; idx = rank[inv]; n = len(first)
        lo, hi = P.min(0), P.max(0); ex = np.maximum(hi - lo, 1e-6); e = {'n': name or o.name, 'v': n, 'i': len(idx), 'lo': lo.round(5).tolist(), 'ex': ex.round(5).tolist()}
        e['p'] = s.put(np.concatenate([np.round((P[first] - lo) / ex * 65535).astype(np.uint16), np.zeros((n, 1), np.uint16)], 1)); q8 = lambda a: np.round(np.clip(a, -1, 1) * 127).astype(np.int8); e['no'] = s.put(np.concatenate([q8(Nn[first]), np.zeros((n, 1), np.int8)], 1))
        if uv is not None:
            u = uv[first]; ul, uh = u.min(0), u.max(0); ue = np.maximum(uh - ul, 1e-6); e['ul'] = ul.round(5).tolist(); e['ue'] = ue.round(5).tolist(); e['uv'] = s.put(np.round((u - ul) / ue * 65535).astype(np.uint16))
        if uv1: e['uv1'] = s.put(np.round(np.clip(u1[first], 0, 1) * 65535).astype(np.uint16))
        if color: e['co'] = s.put(np.round(np.clip(c[first], 0, 1) * 255).astype(np.uint8))
        if tang and uv is not None: e['tg'] = s.put(q8(tg[first]))
        if bones: e['j'] = s.put(J[vi][first].astype(np.uint8)); w = np.round(W[vi][first] * 255).astype(np.int32); w[:, 0] += 255 - w.sum(1); e['w'] = s.put(np.clip(w, 0, 255).astype(np.uint8))
        e['ix'] = s.put(idx.astype(np.uint16 if n < 65536 else np.uint32)); e['is'] = 2 if n < 65536 else 4
        if extra: e.update(extra)
        s.h['m'].append(e); bpy.data.meshes.remove(me); print('  mesh', e['n'], 'v', n, 'tris', len(idx) // 3); return e
    def write(s, name, **extra):
        s.h.update(extra); j = json.dumps(s.h, ensure_ascii=False, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); p = OUT + name + '.bin'
        with open(p, 'wb') as f: f.write(len(j).to_bytes(4, 'little')); f.write(j); f.write(s.b)
        print('  ', p, os.path.getsize(p) // 1024, 'KB')

# ── картинка для проверки ──
def shot(name, target=(0, 0, .7), dist=3, az=30, el=12, res=(900, 900), smp=40, fov=35, floor=True, sun=3.2, sky=(.55, .62, .72), ss=.9, bgc=None, lights=()):
    S = bpy.context.scene; tmp = []
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(c); tmp.append(c); a, e = math.radians(az), math.radians(el); T = Vector(target); c.location = T + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist; c.rotation_euler = (T - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.angle = math.radians(fov); S.camera = c
    l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); link(l); tmp.append(l); l.data.energy = sun; l.data.angle = .03; l.data.color = (1, .86, .68); l.rotation_euler = (math.radians(52), 0, a + math.radians(-48))
    r = bpy.data.objects.new('rim', bpy.data.lights.new('rim', 'SUN')); link(r); tmp.append(r); r.data.energy = sun * .5; r.data.color = (.6, .75, 1); r.rotation_euler = (math.radians(60), 0, a + math.radians(150))
    w = S.world or bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*sky, 1); b.inputs[1].default_value = ss
    if floor: g = box((40, 40, .02), (0, 0, -.01), material('floor_', flat((.52, .38, .25), .95)), bev=0, name='floor_'); tmp.append(g)
    S.render.resolution_x, S.render.resolution_y = res; S.cycles.samples = smp; S.cycles.use_denoising = True; S.render.filepath = SHOT + name + '.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('shot', name, round(time.time() - t0, 1))
    for o in tmp: bpy.data.objects.remove(o)
# ── картинки-наклейки ──
FONT = {'b': '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'c': '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'}
def image(name, w, h, draw, blur=0):
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    im = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im); draw(d, lambda s, k='b': ImageFont.truetype(FONT[k], int(s * 2)), 2); im = im.resize((w, h), Image.LANCZOS); p = '/tmp/dec_' + name + '.png'; im.save(p); i = bpy.data.images.load(p, check_existing=False); i.alpha_mode = 'STRAIGHT'; return i
def crash(name='crash', a=(236, 186, 28), b=(18, 18, 20)):
    def f(d, F, k):
        s = 256 * k; d.ellipse((6, 6, s - 6, s - 6), fill=(*b, 255)); m = 22 * k // 2; d.pieslice((m, m, s - m, s - m), 0, 90, fill=(*a, 255)); d.pieslice((m, m, s - m, s - m), 180, 270, fill=(*a, 255)); 
    return image(name, 256, 256, f)
def facing(d, up=(0, 0, 1), at=(0, 0, 0)):
    """матрица наклейки: смотрит в сторону d"""
    z = Vector(d).normalized(); x = Vector(up).cross(z).normalized(); y = z.cross(x); M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = Vector(at); return M
