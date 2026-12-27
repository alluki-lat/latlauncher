# Вольер 8 — робот-испытатель и клон: одна оснастка, две головы
from lib import *
J = {'root': (0, 0, 0), 'hips': (0, 0, .50), 'spine': (0, 0, .57), 'neck': (0, 0, .87), 'head': (0, 0, .93), 'ant': (.185, .07, 1.315),
     'shL': (.215, 0, .80), 'elL': (.246, 0, .615), 'haL': (.262, -.004, .43), 'fiL': (.264, -.012, .355), 'thL': (.232, -.03, .40),
     'hiL': (.088, 0, .475), 'knL': (.09, -.006, .305), 'ftL': (.092, 0, .13)}
PAR = {'hips': 'root', 'spine': 'hips', 'neck': 'spine', 'head': 'neck', 'ant': 'head', 'shL': 'spine', 'elL': 'shL', 'haL': 'elL', 'fiL': 'haL', 'thL': 'haL', 'hiL': 'hips', 'knL': 'hiL', 'ftL': 'knL'}
for k in list(J):
    if k.endswith('L') and k not in ('root',): J[k[:-1] + 'R'] = (-J[k][0], *J[k][1:]); PAR[k[:-1] + 'R'] = PAR[k][:-1] + 'R' if PAR[k].endswith('L') else PAR[k]
BONES = ['root', 'hips', 'spine', 'neck', 'head', 'ant', 'shL', 'elL', 'haL', 'fiL', 'thL', 'shR', 'elR', 'haR', 'fiR', 'thR', 'hiL', 'knL', 'ftL', 'hiR', 'knR', 'ftR']
def sst(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def glowm(clone):
    """экран с лицом — только для картинок из Blender, в игре лицо рисует код"""
    def f(n):
        def d(D, F, k):
            D.rectangle((0, 0, 128 * k, 128 * k), fill=(6, 9, 12, 255)); C = (120, 235, 255, 255)
            if not clone:
                for x in (38, 90): D.rounded_rectangle(((x - 11) * k, 20 * k, (x + 11) * k, 52 * k), 9 * k, fill=C); D.ellipse(((x + 1) * k, 25 * k, (x + 7) * k, 32 * k), fill=(6, 9, 12, 255))
                D.arc((52 * k, 46 * k, 76 * k, 64 * k), 20, 160, fill=C, width=3 * k)
            else: D.polygon([(52 * k, 22 * k), (84 * k, 40 * k), (52 * k, 58 * k)], fill=(255, 190, 60, 255)); D.arc((30 * k, 6 * k, 98 * k, 74 * k), -90, 170, fill=(110, 240, 130, 255), width=5 * k)
            for i in range(5): D.rectangle((i * 16 * k, 92 * k, (i * 16 + 15) * k, 108 * k), fill=(110, 240, 130, 255))
            D.rectangle((96 * k, 92 * k, 111 * k, 108 * k), fill=(255, 240, 205, 255)); D.rectangle((112 * k, 92 * k, 128 * k, 108 * k), fill=(255, 60, 40, 255))
        t = n.t.nodes.new('ShaderNodeTexImage'); t.image = image('face%d' % clone, 128, 128, d); u = n.t.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; n.t.links.new(u.outputs[0], t.inputs[0]); return dict(col=(.01, .012, .014), rough=.12, emit=(t.outputs[0], 2.6))
    return f
def build(clone=False):
    cr = crash(); INK = (20, 20, 22, 255)
    def txt(name, w, h, L, bg=None, border=0, col=INK):
        def f(d, F, k):
            if bg: d.rounded_rectangle((2 * k, 2 * k, (w - 2) * k, (h - 2) * k), 10 * k, fill=(*bg, 255), outline=col if border else None, width=border * k)
            for s, x, y, z in L: d.text((x * k, y * k), s, font=F(z, 'c'), fill=col, anchor='mm')
        return image(name, w, h, f)
    n8 = txt('n8', 256, 256, [('8', 128, 128, 230)]); frag = txt('frag', 256, 128, [('НЕ РОНЯТЬ', 128, 42, 36), ('ДАЖЕ ЕСЛИ ОЧЕНЬ ХОЧЕТСЯ', 128, 84, 15)], (226, 214, 180), 4); warn = txt('warn', 256, 96, [('ОБРАЗЕЦ ДЛЯ ИСПЫТАНИЙ', 128, 34, 17), ('ТИП Р-8 · 220 В · IP 13', 128, 64, 15)], (236, 186, 28), 3)
    kl = txt('kl', 256, 96, [('КЛОН', 128, 50, 74)]); bar = image('bar', 256, 96, lambda d, F, k: [d.rectangle((0, 0, 256 * k, 96 * k), fill=(232, 228, 216, 255))] + [d.rectangle((x * k, 10 * k, (x + w) * k, 66 * k), fill=INK) for x, w in zip(range(14, 240, 8), [3, 5, 2, 6, 3, 2, 5, 4, 2, 6, 2, 3, 5, 2, 4, 6, 3, 2, 5, 2, 3, 6, 2, 4, 3, 5, 2, 3, 5])] + [d.text((128 * k, 81 * k), '8 0 0 8 - Д У Б Л Ь', font=F(17, 'c'), fill=INK, anchor='mm')])
    haz = image('haz', 256, 64, lambda d, F, k: [d.rectangle((0, 0, 256 * k, 64 * k), fill=(236, 186, 28, 255))] + [d.polygon([((x) * k, 64 * k), ((x + 32) * k, 64 * k), ((x + 64) * k, 0), ((x + 32) * k, 0)], fill=INK) for x in range(-64, 256, 64)])
    def decs(n, c):
        L = [(cr, facing((1, 0, 0), at=(.31, .02, 1.12)), (.13, .13), .09), (cr, facing((-1, 0, 0), at=(-.31, .02, 1.12)), (.13, .13), .09),
             (n8, facing((0, 1, 0), at=(0, .26, .73)), (.15, .15), .07), (frag, facing((1, -.12, 0), at=(.185, -.03, .665)), (.125, .062), .05), (warn, facing((0, -1, 0), at=(0, -.165, .622)), (.13, .042), .05),
             (haz, facing((1, 0, 0), at=(.16, -.02, .10)), (.16, .034), .06), (haz, facing((-1, 0, 0), at=(-.16, -.02, .10)), (.16, .034), .06)] if not clone else \
            [(kl, facing((0, -1, 0), at=(0, -.165, .622)), (.13, .046), .05), (bar, facing((0, 1, 0), at=(0, .26, .73)), (.16, .062), .07), (kl, facing((0, 1, 0), at=(0, .24, 1.08)), (.19, .07), .09), (cr, facing((1, -.12, 0), at=(.185, -.03, .665)), (.075, .075), .05), (haz, facing((1, 0, 0), at=(.16, -.02, .10)), (.16, .03), .06), (haz, facing((-1, 0, 0), at=(-.16, -.02, .10)), (.16, .03), .06)]
        F = 0.
        for im, M, sz, dp in L: c, f = n.decal(c, im, M, sz, dp, mask=True); F = n.m('MAXIMUM', F, f)
        return c, F
    P = material('paint', paint((.74, .72, .69), tint=1, wear=1.35 if not clone else .8, dirt=.95, rough=.38, er=.008, decals=decs, sand=.24, seams=[(1, .075, .92, 1.5, .0017), (1, .03, .56, .86, .0015)] if not clone else [(2, 1.21, .9, 1.4, .0015), (1, .03, .56, .86, .0015)])); D = material('dark', paint((.045, .047, .052), wear=.45, dirt=.5, rough=.5, chipc=(.2, .2, .2), dust=.3, er=.005, sand=.16)); R = material('rub', rubber(sand=.2)); S = material('steel', metal(rust=.22)); G = material('glow', glowm(clone)); L = []; GL = []
    A = lambda o, w: (L.append(vg(o, w)), o)[1]; 
    def B(o, w, cell=None):
        """светящееся: лицо — область 128x80, остальное — ячейка cell внизу картинки 128x128"""
        u = o.data.uv_layers.new(name='uv').data; me = o.data; c0 = np.array([v.co for v in me.vertices]); lo, hi = c0.min(0), c0.max(0)
        for l in me.loops:
            c = me.vertices[l.vertex_index].co
            if cell is not None: u[l.index].uv = ((8 + cell * 16) / 128, 1 - 100 / 128)
            else: x = (c.x - lo[0]) / (hi[0] - lo[0]); y = (c.z - lo[2]) / (hi[2] - lo[2]); x = x if not clone else 24 / 128 + x * 80 / 128; u[l.index].uv = (x, 1 - (1 - y) * 80 / 128)
        GL.append(vg(o, w)); return o
    # голова
    if not clone:
        A(rbox((.50, .42, .40), .13, 3, 3, (.012, .004, .02), (0, 0, 1.125), mat=P), 'head')
        A(frame(.395, .225, .075, [(-.006, .0), (.034, .0), (.034, .018), (.022, .036), (.006, .038), (-.006, .026)], (0, -.208, 1.145), mat=D, seg=5), 'head')
        g = plate(.392, .222, .072, .012, (0, -.211, 1.145), mat=G, bev=.004, seg=5, bulge=.013); B(g, 'head')
        A(plate(.17, .042, .018, .012, (0, -.202, .985), mat=D, seg=3), 'head')
        for i in range(-3, 4): A(box((.009, .008, .026), (i * .0205, -.2155, .985), S, .002, 1), 'head')
        for sx in (-1, 1):
            q = (0, sx * pi / 2, 0); A(cyl(.108, .034, (sx * .258, .02, 1.12), q, D, 24, .009), 'head'); A(lathe([(.0, 0), (.09, 0), (.09, .022), (.082, .034), (.03, .043), (0, .044)], 24, (sx * .27, .02, 1.12), q, P, False), 'head'); A(cyl(.017, .012, (sx * .316, .02, 1.12), q, S, 6, .003, bs=1), 'head')
            A(screw((sx * .175, -.2045, 1.285), (sx * .25, -1, .5), .011, S, .006), 'head'); A(screw((sx * .19, -.199, 1.005), (sx * .3, -1, -.35), .011, S, .006), 'head')
        A(lathe([(.0, 0), (.062, 0), (.062, .012), (.046, .026), (.02, .03), (0, .03)], 18, (0, .02, 1.318), mat=S, cap=False), 'head'); A(sweep([(.036 * math.cos(a), .02, 1.378 + .036 * math.sin(a)) for a in np.linspace(0, 2 * pi, 19)[:-1]], circ(.0105, 7), True, S), 'head')
        A(cyl(.043, .06, (-.15, -.165, 1.312), (1.22, 0, .0), D, 18, .008), 'head'); A(box((.03, .05, .03), (-.15, -.145, 1.285), S, .006, 1), 'head'); B(lathe([(0, 0), (.036, 0), (.03, .007), (0, .011)], 18, (-.15, -.193, 1.322), (1.22, 0, 0), G, False), 'head', 6)
        for i in range(5): A(box((.15, .012, .012), (0, .2165, 1.205 - i * .024), D, .004, 1), 'head')
        A(plate(.19, .085, .014, .008, (0, .208, 1.045), (0, 0, pi), D, seg=2), 'head')
        for sx in (-1, 1): A(screw((sx * .08, .219, 1.075), (0, 1, 0), .007, S), 'head'); A(screw((sx * .08, .219, 1.015), (0, 1, 0), .007, S), 'head')
        A(lathe([(0, 0), (.024, 0), (.02, .02), (.012, .03), (0, .03)], 12, (.185, .07, 1.296), mat=D, cap=False), 'ant'); A(bellows(.055, .008, .007, 6, .004, 8, (.185, .07, 1.322), mat=S), 'ant'); A(cyl(.0035, .15, (.185, .07, 1.45), mat=S, seg=6, bev=0), 'ant'); B(lathe([(0, -.02), (.0142, -.0142), (.02, 0), (.0142, .0142), (0, .02)], 10, (.185, .07, 1.535), mat=G, cap=False, smooth=80), 'ant', 7)
        A(tube([(.05, .20, .80), (.07, .27, .87), (.07, .275, .95), (.06, .22, 1.0)], .012, R, 7, res=4), lambda c: {'head': sst(.86, .97, c.z), 'spine': 1 - sst(.86, .97, c.z)})
    else:
        # клон: бочонок с круглым экраном и тарелкой антенны
        A(lathe([(0, .93), (.155, .93), (.176, .945), (.178, .975), (.17, .985), (.17, 1.18), (.178, 1.19), (.176, 1.222), (.15, 1.25), (.08, 1.272), (0, 1.276)], 26, mat=P, cap=False), 'head')
        A(lathe([(.0, 0), (.128, 0), (.128, .05), (.118, .064), (.1, .064), (.098, .052), (0, .052)], 26, (0, -.125, 1.085), (pi / 2, 0, 0), D, False), 'head'); B(lathe([(0, 0), (.099, 0), (.099, .001), (.07, .009), (.035, .0125), (0, .0135)], 26, (0, -.176, 1.085), (pi / 2, 0, 0), G, False, smooth=80), 'head')
        for i in range(6): a = i * pi / 3 + .5; A(screw((.113 * math.cos(a), -.19, 1.085 + .113 * math.sin(a)), (0, -1, 0), .007, S), 'head')
        for sx in (-1, 1): A(cyl(.042, .04, (sx * .178, .01, 1.085), (0, pi / 2, 0), D, 16, .008), 'head'); A(cyl(.016, .014, (sx * .203, .01, 1.085), (0, pi / 2, 0), S, 6, .003, bs=1), 'head')
        A(sweep([(.036 * math.cos(a), 0, 1.31 + .036 * math.sin(a)) for a in np.linspace(0, 2 * pi, 19)[:-1]], circ(.0095, 7), True, S), 'head')
        A(cyl(.008, .12, (.1, .06, 1.30), mat=S, seg=8), 'head'); A(lathe([(.012, .0), (.03, .004), (.062, .022), (.078, .042), (.074, .044), (.058, .027), (.028, .01), (0, .006)], 18, (.1, .045, 1.375), (pi / 2 - .35, 0, 0), P, False, smooth=70), 'ant'); A(cyl(.004, .05, (.1, .015, 1.386), (pi / 2 - .35, 0, 0), S, 6, 0), 'ant'); B(lathe([(0, -.012), (.0085, -.0085), (.012, 0), (.0085, .0085), (0, .012)], 8, (.1, -.012, 1.396), mat=G, cap=False, smooth=80), 'ant', 7)
        A(tube([(.05, .20, .80), (.08, .27, .88), (.08, .24, .98), (.07, .16, 1.0)], .012, R, 7, res=4), lambda c: {'head': sst(.86, .97, c.z), 'spine': 1 - sst(.86, .97, c.z)})
    A(bellows(.085, .07, .066, 3, .014, 18, (0, 0, .862), mat=R), lambda c: {'head': sst(.88, .94, c.z), 'spine': 1 - sst(.88, .94, c.z)})
    # торс
    tp = lambda p: np.array([p[0] * (1 + .16 * (p[2] / .17)), p[1] * (1 + .06 * (p[2] / .17)), p[2]])
    A(rbox((.335, .265, .32), .085, 3, 2, (.012, .014, .01), (0, 0, .72), mat=P, taper=tp), 'spine'); A(lathe([(0, 0), (.105, 0), (.105, .014), (.088, .028), (0, .028)], 22, (0, 0, .864), mat=D, cap=False), 'spine')
    A(plate(.205, .125, .024, .014, (0, -.137, .765), mat=D, seg=3), 'spine')
    for i in range(5): B(plate(.022, .062, .005, .004, (-.062 + i * .031, -.1505, .772), mat=G, seg=1, bev=.0015, bs=1), 'spine', i)
    for sx in (-1, 1):
        for z in (.713, .817): A(screw((sx * .091, -.151, z), (0, -1, 0), .006, S), 'spine')
        for i in range(3): A(box((.012, .075, .010), (sx * (.182 - .003 * i), .055, .69 - i * .02), D, .003, 1), 'spine')
    # ранец
    A(rbox((.235, .105, .255), .03, 2, 1, .004, (0, .178, .725), mat=P), 'spine')
    for sx in (-1, 1): A(cyl(.034, .235, (sx * .135, .165, .715), mat=S, seg=14, bev=.012), 'spine'); A(cyl(.0365, .03, (sx * .135, .165, .785), mat=D, seg=14, bev=.004), 'spine'); A(cyl(.0365, .03, (sx * .135, .165, .645), mat=D, seg=14, bev=.004), 'spine')
    A(box((.12, .03, .03), (0, .215, .862), D, .008, 1), 'spine'); A(tube([(-.05, .2, .85), (-.05, .2, .89), (.05, .2, .89), (.05, .2, .85)], .009, S, 7, res=3), 'spine')
    for i in range(4): A(box((.2, .008, .006), (0, .232, .635 + i * .013), D, .002, 1), 'spine')
    A(bellows(.07, .112, .118, 2, .014, 20, (0, 0, .535), mat=R), lambda c: {'spine': sst(.54, .60, c.z), 'hips': 1 - sst(.54, .60, c.z)})
    A(rbox((.262, .205, .115), .045, 2, 1, .006, (0, 0, .497), mat=D), 'hips'); A(plate(.10, .062, .014, .012, (0, -.1, .497), mat=P, seg=2), 'hips'); A(screw((0, -.113, .497), (0, -1, 0), .012, S, .006), 'hips')
    for sd, sx in (('L', 1), ('R', -1)):
        q = lambda x, y, z: (sx * x, y, z); sh, el, ha, fi, th, hi, kn, ft = [k + sd for k in ('sh', 'el', 'ha', 'fi', 'th', 'hi', 'kn', 'ft')]
        A(lathe([(0, -.05), (.03, -.048), (.058, -.03), (.066, 0), (.06, .028), (.04, .05), (.015, .06), (0, .061)], 18, q(.213, 0, .803), (0, sx * .5, 0), P, False), sh); A(cyl(.045, .05, q(.178, 0, .80), (0, pi / 2, 0), R, 16, .01), 'spine')
        v0, v1, v2 = Vector(q(.215, 0, .775)), Vector(q(.246, 0, .615)), Vector(q(.257, -.002, .51))
        def arm(c, sh=sh, el=el): t = sst(.665, .565, c.z); return {sh: 1 - t, el: t}
        pp = spline([v0, v1, v2], 14); m = len(pp); A(sweep(pp, circ(1, 12), False, R, smooth=70, scale=lambda t: .034 + .0095 * (.5 - .5 * math.cos(2 * pi * 13 * t))), arm)
        A(cyl(.049, .022, q(.246, 0, .615), (0, sx * -.12, 0), S, 16, .006), lambda c, sh=sh, el=el: {sh: .5, el: .5})
        A(lathe([(0, .0), (.038, 0), (.05, .012), (.057, .04), (.06, .085), (.055, .1), (.042, .104), (0, .104)], 18, q(.262, -.003, .425), (0, sx * -.08, 0), P, False), el); A(cyl(.05, .016, q(.2615, -.003, .437), (0, sx * -.08, 0), D, 18, .004), el)
        A(cyl(.03, .03, q(.262, -.004, .418), mat=S, seg=12), ha); A(rbox((.05, .088, .082), .02, 2, 1, .004, q(.263, -.006, .378), mat=D), ha); A(plate(.05, .045, .01, .008, q(.289, -.006, .382), (0, 0, sx * pi / 2), P, seg=2), ha)
        for k, y in enumerate((-.033, .003, .036)): A(rbox((.036, .031, .055), .013, 2, 1, .002, q(.265, y - .004, .326), mat=D), fi); A(rbox((.034, .029, .036), .012, 2, 1, .002, q(.26, y - .005, .291), (0, sx * .22, 0), R), fi)
        A(rbox((.034, .032, .06), .013, 2, 1, .002, q(.226, -.04, .372), (0, sx * .5, 0), D), th); A(rbox((.03, .029, .035), .012, 2, 1, .002, q(.212, -.045, .338), (0, sx * .2, 0), R), th)
        # нога
        A(cyl(.05, .05, q(.1, 0, .475), (0, pi / 2, 0), S, 16, .01), hi)
        pl = spline([q(.088, 0, .47), q(.089, -.004, .38), q(.09, -.004, .29)], 9); A(sweep(pl, circ(1, 12), False, R, smooth=70, scale=lambda t: .046 + .010 * (.5 - .5 * math.cos(2 * pi * 7 * t))), lambda c, hi=hi, kn=kn: {'hips': .5 * sst(.44, .475, c.z), hi: (1 - .5 * sst(.44, .475, c.z)) * (1 - sst(.345, .285, c.z)), kn: sst(.345, .285, c.z)})
        A(lathe([(0, 0), (.05, 0), (.062, .012), (.067, .05), (.063, .11), (.052, .13), (0, .13)], 18, q(.09, -.002, .165), mat=P, cap=False), kn); A(rbox((.075, .035, .07), .016, 2, 1, .008, q(.09, -.064, .285), mat=D), kn); A(screw(q(.09, -.0835, .285), (0, -1, 0), .009, S, .005), kn); A(cyl(.0685, .014, q(.09, -.002, .2), mat=D, seg=18, bev=.004), kn)
        A(cyl(.042, .05, q(.092, 0, .15), mat=R, seg=14, bev=.01), ft); A(rbox((.146, .215, .095), .045, 2, 1, (.004, .006, .004), q(.092, -.018, .092), mat=P), ft); A(rbox((.15, .095, .07), .034, 2, 1, .003, q(.092, -.088, .072), mat=D), ft)
        A(rbox((.166, .262, .042), .02, 2, 1, 0, q(.092, -.024, .026), mat=R), ft)
        for i in range(6): A(box((.17, .016, .016), q(.092, -.13 + i * .042, .008), R, .003, 1), ft)
        A(cyl(.013, .135, q(.092, .045, .135), (0, pi / 2, 0), S, 8, .003), ft)
    return join(L, 'clone' if clone else 'robot'), join(GL, 'cglow' if clone else 'glow')
if __name__ == '__main__':
    a = sys.argv[1:]; reset(); cl = 'clone' in a; b, g = build(cl); print('tris', tris(b), tris(g))
    if 'shot' in a:
        nm = 'clone' if cl else 'robot'
        for i, (az, el) in enumerate(((28, 8), (200, 14))): shot(f'{nm}{i}', (0, 0, .74), 3.4, az, el, (760, 900), 32)
    if 'export' in a:
        nm = 'clone' if cl else 'robot'; mod(b, 'DECIMATE', ratio=11800 / tris(b)); smoothA(b, 45); unwrap(b, 66, .0022); print('low', tris(b)); smoothA(g, 60)
        maps(b, nm, 2048, smp=6, mask=True, aodist=.3, sizes=(1, 2)); pk = Pack(); pk.mesh(b, nm, BONES); l1 = copy(b); mod(l1, 'DECIMATE', ratio=.33); smoothA(l1, 60); pk.mesh(l1, nm + '1', BONES); pk.mesh(g, nm + 'G', BONES, tang=False)
        pk.write(nm, bones=[[k, BONES.index(PAR[k]) if k in PAR else -1, round(J[k][0], 4), round(J[k][2], 4), round(-J[k][1], 4)] for k in BONES])
