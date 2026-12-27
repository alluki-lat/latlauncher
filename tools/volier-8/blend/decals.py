# атлас надписей, плакатов, паутины, царапин (прозрачный) + JSON с местами
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, json, math, random
S = 2048; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); R = {}; B = '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'; F = lambda s: ImageFont.truetype(B, int(s)); rnd = random.Random(8)
X = [0, 0, 0]
Q = []
def cell(name, w, h, fn, wear=.5, seed=0):
    k = 2; t = Image.new('RGBA', (w * k, h * k), (0, 0, 0, 0)); fn(ImageDraw.Draw(t), w * k, h * k, k); t = t.resize((w, h), Image.LANCZOS)
    if wear:
        r = np.random.default_rng(seed + len(Q)); n = cv(r, h, w); a = np.array(t).astype(np.float32); m = np.clip((n - wear * .42) / .12, 0, 1); a[..., 3] *= m * (.86 + .14 * cv(r, h, w)); t = Image.fromarray(a.astype(np.uint8))
    Q.append((name, w, h, t))
def pack():
    """полки по высоте, мелочь — в остатки"""
    sh = []
    for name, w, h, t in sorted(Q, key=lambda q: (-q[2], -q[1])):
        for s in sh:
            if s[1] >= h and s[2] + w <= S: x, y = s[2], s[0]; s[2] += w + 6; break
        else: y = sum(q[1] + 6 for q in sh); x = 0; sh.append([y, h, w + 6])
        im.paste(t, (x, y)); R[name] = [x / S, y / S, w / S, h / S]
    X[1] = sum(q[1] + 6 for q in sh)
def cv(r, h, w):
    f = np.fft.fft2(r.standard_normal((h, w))); ky, kx = np.meshgrid(np.fft.fftfreq(h) * h, np.fft.fftfreq(w) * w, indexing='ij'); q = np.hypot(kx, ky); q[0, 0] = 1; g = np.real(np.fft.ifft2(f * q ** -1.0)); return ((g - g.min()) / (g.max() - g.min())).astype(np.float32)
INK = (24, 23, 22, 255); RED = (176, 38, 26, 255); YEL = (228, 178, 34, 255); CRM = (226, 218, 194, 255); MINT = (150, 188, 170, 255)
def text(L, bg=None, br=None, bw=6):
    def f(d, w, h, k):
        if bg: d.rectangle((0, 0, w, h), fill=bg)
        if br: d.rectangle((bw * k, bw * k, w - bw * k, h - bw * k), outline=br, width=bw * k)
        for s, x, y, z, c in L: d.text((x * w, y * h), s, font=F(z * k), fill=c, anchor='mm')
    return f
cell('eight', 448, 560, text([('8', .5, .46, 610, (222, 214, 190, 255))]), .75)
def hz(d, w, h, k): d.rectangle((0, 0, w, h), fill=YEL); [d.polygon([(x, h), (x + h, h), (x + 2 * h, 0), (x + h, 0)], fill=INK) for x in range(-2 * h, w, 2 * h)]
cell('haz', 1024, 96, hz, .5); cell('vol8', 768, 200, text([('ВОЛЬЕР 8', .5, .5, 160, CRM)]), .7)
def H(d, w, h, k): c = (232, 226, 206, 255); d.ellipse((8, 8, w - 8, h - 8), outline=c, width=26 * k); d.rectangle((w * .30, h * .24, w * .38, h * .76), fill=c); d.rectangle((w * .62, h * .24, w * .70, h * .76), fill=c); d.rectangle((w * .34, h * .46, w * .66, h * .54), fill=c)
cell('H', 512, 512, H, .72)
def web(d, w, h, k):
    """угловая паутина из левого верхнего угла"""
    n = 9; A = [math.pi / 2 * i / (n - 1) for i in range(n)]; L = [w * (.98 if i in (0, n - 1) else rnd.uniform(.72, .98)) for i in range(n)]; c = (236, 232, 222, 235)
    for a, l in zip(A, L): d.line((0, 0, math.cos(a) * l, math.sin(a) * l), fill=c, width=3)
    for r in range(1, 15):
        t = (r / 15) ** 1.25
        for i in range(n - 1):
            if rnd.random() < .10: continue
            a, b = A[i], A[i + 1]; p, q = L[i] * t, L[i + 1] * t; m = (a + b) / 2; s = (p + q) / 2 * .86; pts = [(math.cos(a) * p, math.sin(a) * p)] + [((1 - u) ** 2 * math.cos(a) * p + 2 * u * (1 - u) * math.cos(m) * s + u * u * math.cos(b) * q, (1 - u) ** 2 * math.sin(a) * p + 2 * u * (1 - u) * math.sin(m) * s + u * u * math.sin(b) * q) for u in (.25, .5, .75, 1)]; d.line(pts, fill=c, width=2)
cell('web', 448, 448, web, .12)
def webf(d, w, h, k):
    n = 16; c = (236, 232, 222, 235); A = [2 * math.pi * i / n + rnd.uniform(-.08, .08) for i in range(n)]; L = [w * rnd.uniform(.40, .49) for _ in A]; o = w / 2
    for a, l in zip(A, L): d.line((o, o, o + math.cos(a) * l, o + math.sin(a) * l), fill=c, width=3)
    for r in range(2, 16):
        t = (r / 16) ** 1.15
        for i in range(n):
            if rnd.random() < .08: continue
            j = (i + 1) % n; a, b = A[i], A[j] + (2 * math.pi if j == 0 else 0); p, q = L[i] * t, L[j] * t; m = (a + b) / 2; s = (p + q) / 2 * .88; d.line([(o + ((1 - u) ** 2 * math.cos(a) * p + 2 * u * (1 - u) * math.cos(m) * s + u * u * math.cos(b) * q), o + ((1 - u) ** 2 * math.sin(a) * p + 2 * u * (1 - u) * math.sin(m) * s + u * u * math.sin(b) * q)) for u in (0, .33, .66, 1)], fill=c, width=2)
cell('webf', 448, 448, webf, .12)
def scr(d, w, h, k):
    for i in range(4): x = w * (.14 + .22 * i); p = [(x + w * .07 * math.sin(t * 2.4 + i * .3), h * (.04 + .02 * i) + h * (.86 - .05 * abs(i - 1.5)) * t) for t in [j / 24 for j in range(25)]]; [d.line((p[j], p[j + 1]), fill=(18, 14, 12, 235), width=int((3 + 15 * math.sin(math.pi * (j + .5) / 24)) * k * .5)) for j in range(24)]
cell('scratch', 256, 384, scr, .15)
def stain(d, w, h, k):
    for _ in range(70): a = rnd.uniform(0, 6.3); r = rnd.random() ** .6 * w * .36; q = rnd.uniform(.02, .11) * w; x, y = w / 2 + math.cos(a) * r, h / 2 + math.sin(a) * r; d.ellipse((x - q, y - q, x + q, y + q), fill=(20, 16, 13, 190))
cell('oil', 256, 256, stain, .3)
cell('dang', 512, 256, text([('ОПАСНО!', .5, .28, 92, CRM), ('ОБЪЕКТ НЕ КОРМИТЬ', .5, .60, 42, CRM), ('он сам', .5, .82, 34, CRM)], RED, CRM), .28); cell('days', 512, 256, text([('ДНЕЙ БЕЗ ПРОИСШЕСТВИЙ', .5, .20, 31, INK), ('0', .5, .62, 150, RED)], CRM, INK), .25)
cell('quiet', 256, 384, text([('ТИШЕ!', .5, .16, 62, CRM), ('он слышит', .5, .32, 34, CRM), ('БЕГ — 14 м', .5, .54, 28, YEL), ('ШАГ — 6 м', .5, .66, 28, YEL), ('ПРИСЕВ — 1 м', .5, .78, 28, YEL)], (38, 66, 64, 255), CRM), .25); cell('shop', 640, 128, text([('ПРОДУКТЫ', .5, .5, 104, (232, 224, 200, 255))], (38, 92, 84, 255)), .4); cell('azs', 256, 384, text([('АЗС', .5, .17, 100, CRM), ('АИ-92  закончился', .5, .42, 21, CRM), ('АИ-95  закончился', .5, .54, 21, CRM), ('ДТ  выпил монстр', .5, .66, 21, CRM), ('НАДЕЖДА  0.00', .5, .84, 24, YEL)], (150, 40, 26, 255), CRM), .3)
cell('exit', 384, 128, text([('ВЫХОДА НЕТ', .5, .5, 58, CRM)], (34, 92, 58, 255), CRM), .3); cell('nii', 768, 160, text([('НИИ «ПЕСОК»', .5, .5, 100, CRM)]), .6); cell('smile', 256, 320, text([('УЛЫБНИСЬ', .5, .16, 44, INK), ('ТЕБЯ СНИМАЮТ', .5, .84, 30, INK)], YEL, INK), .3)
def gr1(d, w, h, k): d.text((w * .5, h * .4), 'БЕГИ', font=F(150 * k), fill=(168, 30, 22, 240), anchor='mm'); [d.line((x, h * .55, x + rnd.uniform(-4, 4), h * rnd.uniform(.62, .97)), fill=(168, 30, 22, 220), width=int(rnd.uniform(3, 8) * k)) for x in [w * rnd.uniform(.12, .88) for _ in range(11)]]
cell('run', 512, 256, gr1, .3)
def spi(d, w, h, k):
    c = (232, 226, 210, 240); o = (w / 2, h / 2); d.ellipse((w * .40, h * .44, w * .60, h * .72), fill=c); d.ellipse((w * .43, h * .30, w * .57, h * .47), fill=c)
    for s in (-1, 1):
        for i in range(4): y = h * (.40 + .06 * i); p = [(w * .5 + s * w * .06, y), (w * .5 + s * w * (.24 + .03 * (i % 3)), y - h * (.20 - .10 * i)), (w * .5 + s * w * (.40 + .03 * (i == 1)), y + h * (-.18 + .20 * i))]; d.line(p, fill=c, width=int(9 * k), joint='curve')
    d.line((w * .06, h * .06, w * .94, h * .94), fill=(176, 38, 26, 235), width=14 * k); d.line((w * .94, h * .06, w * .06, h * .94), fill=(176, 38, 26, 235), width=14 * k)
cell('spider', 320, 320, spi, .35); cell('ears', 512, 128, text([('ОНО УЧИТСЯ', .5, .5, 88, (222, 214, 190, 235))]), .5); cell('arrow', 256, 128, lambda d, w, h, k: d.polygon([(w * .03, h * .32), (w * .6, h * .32), (w * .6, h * .06), (w * .97, h * .5), (w * .6, h * .94), (w * .6, h * .68), (w * .03, h * .68)], fill=(226, 218, 194, 255)), .5)
def fence(d, w, h, k):
    n = 8; s = w / n
    for i in range(-n, n + 1): d.line((i * s, 0, i * s + h, h), fill=(120, 108, 92, 255), width=3 * k); d.line((i * s + h, 0, i * s, h), fill=(140, 128, 110, 255), width=3 * k)
cell('fence', 256, 256, fence, 0); cell('line', 256, 32, lambda d, w, h, k: d.rectangle((0, h * .2, w, h * .8), fill=(226, 218, 194, 255)), .55); cell('note', 384, 256, text([('ИНСТРУКЦИЯ', .5, .14, 34, INK), ('1. Поставь клона', .5, .34, 26, INK), ('2. Дай ему команды', .5, .48, 26, INK), ('3. Не будь клоном', .5, .62, 26, INK), ('4. Беги к верёвке', .5, .76, 26, INK)], CRM, INK), .2); cell('gate', 512, 160, text([('НЕ СТОЯТЬ ПОД ВОРОТАМИ', .5, .36, 34, INK), ('И ПЕРЕД НИМИ ТОЖЕ', .5, .68, 34, INK)], YEL, INK), .3); cell('num', 256, 128, text([('Р-8/01', .5, .5, 84, CRM)]), .5)
pack(); a = np.array(im).astype(np.float32); al = a[..., 3:] / 255; b = np.dstack([np.array(Image.fromarray((a[..., i] * al[..., 0]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32) for i in range(3)]); ab = np.array(Image.fromarray(a[..., 3].astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32)[..., None] / 255; fill = b / np.maximum(ab, 1e-3); a[..., :3] = np.where(al > .02, a[..., :3], np.clip(fill, 0, 255))  # цвет под прозрачным краем, чтобы не было каймы
o = Image.fromarray(a.astype(np.uint8)); P = '/home/claude/v8/out/'; o.save(P + 'decal.webp', quality=84, method=5, exact=True); o.resize((1024, 1024), Image.LANCZOS).save(P + 'decals.webp', quality=86, method=5, exact=True); json.dump(R, open('/home/claude/v8/blend/decals.json', 'w')); print(X, len(R)); bg = Image.new('RGBA', (S, S), (120, 104, 84, 255)); bg.alpha_composite(o); bg.convert('RGB').resize((900, 900)).save('/home/claude/v8/shots/decal.jpg', quality=85)
