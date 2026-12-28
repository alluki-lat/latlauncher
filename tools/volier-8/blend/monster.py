# Вольер 8 — общие части «Объекта 8»: шкура, ошейник с маячком, запекание подробной сетки в лёгкую. Сборка — monster2.py
from lib import *
import fast_simplification
from skimage import measure
SOCK = [(.55, -.785, -.02), (.55, -.50, -.02), (.55, -.19, -.02), (.55, .105, -.02)]
def tomesh(name, v, f, mat=None, smooth=180):
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); me.loops.add(len(f) * 3); me.loops.foreach_set('vertex_index', np.asarray(f, np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f), dtype=np.int32) * 3); me.update(calc_edges=True); me.validate(); o = link(bpy.data.objects.new(name, me))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if mat: me.materials.append(mat)
    return smoothA(o, smooth) if smooth < 180 else (me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)), o)[1]
def low(name, v, f, n, mat=None): vv, ff = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=n, agg=4); return tomesh(name, vv, ff, mat, 75)
def hide(kind):
    def f(n):
        p = n.sep(); x, y, z = p; big = n.noise(3.1, 5, .6); mid = n.noise(12, 6, .62, .7); fine = n.noise(60, 5, .7); cav = n.m('SUBTRACT', 1, n.ss(n.ao(.07, 8), .3, .95)); e = n.edge(.012, 6); ax = n.m('ABSOLUTE', x)
        chit = n.mix(n.mix((.020, .013, .014), (.075, .036, .026), n.ss(mid, .35, .7)), (.16, .085, .05), n.mul(n.ss(e, .03, .3), .55)); vein = n.ss(n.vor(9, 'DISTANCE_TO_EDGE', n.map(1, v=n.mix(n.pos(), n.noise(6, 4, .6, out=1), .16))), .05, .0)
        flesh = n.mix(n.mix((.34, .25, .20), (.17, .10, .085), n.ss(mid, .33, .66)), (.16, .03, .03), n.mul(vein, .6)); bone = n.mix(n.mix((.66, .58, .44), (.44, .34, .22), n.ss(mid, .38, .7)), (.20, .12, .07), n.ss(fine, .56, .72))
        if kind == 'b2':
            nk = n.ss(n.add(y, n.mul(n.sub(big, .5), .30)), -.86, -1.40); up = n.ss(n.add(z, n.mul(n.sub(big, .5), .3)), -.12, .10); belly = n.mul(n.ss(y, .45, .7), n.ss(n.add(z, n.mul(n.sub(mid, .5), .35)), .34, .05)); pale = n.mix(n.mix((.52, .44, .36), (.30, .21, .18), n.ss(mid, .35, .68)), (.27, .14, .15), n.mul(vein, .6)); c = n.mix(flesh, chit, n.mul(up, n.m('SUBTRACT', 1, n.mul(belly, .85)))); c = n.mix(c, pale, n.mul(nk, .92)); rb = n.mul(n.mul(n.ss(y, -.75, -.6), n.ss(y, .02, -.15)), n.ss(z, .13, .0)); c = n.mix(c, n.mix((.46, .36, .28), (.14, .07, .06), n.ss(cav, .1, .5)), n.mul(rb, .7))
            sw = n.m('FRACT', n.m('DIVIDE', n.sub(y, .42), .27)); gl = n.mul(n.mul(n.m('MAXIMUM', n.ss(sw, .86, .99), n.ss(sw, .06, 0.)), n.ss(z, .22, .5)), n.mul(n.ss(y, .66, .8), n.ss(y, 1.98, 1.8))); gl = n.mul(gl, n.ss(mid, .3, .55)); gb = n.mul(n.mul(n.mul(vein, belly), n.ss(y, .75, 1.0)), n.mul(n.ss(y, 2.0, 1.7), .8)); em = n.m('MAXIMUM', gl, gb); ro = n.mixf(n.mixf(.52, .28, up), .50, nk)
        elif kind == 'b':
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
def cone(p, d, r, h, bend=0, mat=None, n=4, down=(0, 0, -1)):
    d = Vector(d).normalized(); q = d.orthogonal().normalized(); w = d.cross(q); p = Vector(p); v = []; f = []; dn = Vector(down)
    for i, t in enumerate((0, .5)):
        c = p + d * (h * t) + dn * (bend * t * t); rr = r * (1 - t * .55)
        for j in range(n): an = 2 * pi * j / n; v.append(c + (q * math.cos(an) + w * math.sin(an)) * rr)
    v.append(p + d * h + dn * bend)
    for j in range(n): f.append((j, (j + 1) % n, n + (j + 1) % n, n + j)); f.append((n + j, n + (j + 1) % n, 2 * n))
    f.append(tuple(range(n))[::-1]); return mk('sp', v, f, mat, 75)
def gear():
    """ошейник лаборатории: стальной хомут, маячок, обрывок цепи, номер"""
    P = material('mpaint', paint((.52, .33, .03), wear=1.6, dirt=1, rough=.45, er=.008)); S = material('msteel', metal(rust=.7)); D = material('mdark', paint((.03, .03, .035), wear=.8)); L = []
    ring = [(.235 * math.cos(a) * 1.02, .34 + .03 * math.sin(a), .055 + .235 * math.sin(a)) for a in np.linspace(0, 2 * pi, 29)[:-1]]; L.append(sweep(ring, [(-.012, -.045), (.012, -.045), (.012, .045), (-.012, .045)], True, S, up=lambda i: Vector(ring[i]) - Vector((0, .34, .055))))
    for a in (.6, 2.54, 3.8, 5.6): L.append(screw((.25 * math.cos(a), .34, .055 + .25 * math.sin(a)), (math.cos(a), 0, math.sin(a)), .02, S, .018))
    L.append(box((.17, .15, .08), (0, .33, .325), P, .012)); L.append(cyl(.045, .03, (0, .33, .375), mat=D, seg=14)); L.append(box((.22, .10, .02), (0, .33, .285), S, .004, 1))
    for i in range(6): a = i * .35; c = Vector((.20 + .03 * i, .36 + .015 * i, -.12 - .055 * i)); L.append(xf(tube([(.026 * math.cos(t), 0, .036 * math.sin(t)) for t in np.linspace(0, 2 * pi, 9)[:-1]], .0075, S, 5, True), c, (0, .2, i * pi / 2)))
    L.append(tube([(.05, .28, .34), (.12, .1, .33), (.17, -.12, .28), (.13, -.32, .29), (.10, -.42, .25)], .011, D, 6, res=4)); L.append(tube([(-.04, .28, .34), (-.10, .12, .34), (-.09, -.1, .315)], .009, S, 6, res=4)); L.append(cyl(.035, .035, (.10, -.43, .245), (.5, 0, 0), S, 10, .006)); L.append(cyl(.03, .03, (-.09, -.11, .305), (.2, 0, 0), S, 10, .006))
    B = lathe([(0, 0), (.032, 0), (.032, .02), (.022, .04), (0, .046)], 12, (0, .33, .39), mat=material('beac', lambda n: dict(col=(.9, .05, .03), rough=.2, mask=1., emit=((1, .06, .03), 8))), cap=False); return L, B
def col(o, r):
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [r, 0, 0, 1] * len(o.data.vertices)); return o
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
def sst(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
