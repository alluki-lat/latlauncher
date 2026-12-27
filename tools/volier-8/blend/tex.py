# Вольер 8 — бесшовные текстуры. t_*: цвет + маска краски в альфе; n_*: нормаль (RG) + шероховатость (B)
import numpy as np, cv2, os
from PIL import Image
from amap import half
OUT = '/home/claude/v8/out/'; n = 1024; os.makedirs(OUT, exist_ok=True)
yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) / n
def fb(beta=2., seed=0, lo=1, hi=512, ax=1., ay=1., N=n):
    """периодический фрактальный шум через спектр, 0..1"""
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((N, N))); k = np.fft.fftfreq(N) * N; kx, ky = np.meshgrid(k * ax, k * ay); q = np.sqrt(kx * kx + ky * ky); q[0, 0] = 1; m = q ** (-beta / 2) * (q >= lo) * (q <= hi); g = np.real(np.fft.ifft2(f * m)); a, b = np.percentile(g, [1, 99]); return np.clip((g - a) / (b - a), 0, 1).astype(np.float32)
def vor(c, seed=0, asp=1):
    r = np.random.default_rng(seed); cy = int(c * asp); P = r.random((cy, c, 2)); R = r.random((cy, c)); gx, gy = xx * c, yy * cy; ix, iy = np.floor(gx).astype(int), np.floor(gy).astype(int); f1 = np.full((n, n), 9., np.float32); f2 = f1.copy(); idv = np.zeros((n, n), np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): jx, jy = ix + dx, iy + dy; p = P[jy % cy, jx % c]; d = np.hypot(jx + p[..., 0] - gx, jy + p[..., 1] - gy); m = d < f1; f2 = np.where(m, f1, np.minimum(f2, d)); idv = np.where(m, R[jy % cy, jx % c], idv); f1 = np.where(m, d, f1)
    return f1, f2, idv
def warp(a, dx, dy): return cv2.remap(np.tile(a, (2, 2)) if False else cv2.copyMakeBorder(a, 64, 64, 64, 64, cv2.BORDER_WRAP), ((xx * n + dx * n + 64)).astype(np.float32), ((yy * n + dy * n + 64)).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): t = np.asarray(t)[..., None] if np.ndim(t) == 2 else t; return np.asarray(a, np.float32) * (1 - t) + np.asarray(b, np.float32) * t
def blur(a, s): return cv2.GaussianBlur(cv2.copyMakeBorder(a, 64, 64, 64, 64, cv2.BORDER_WRAP), (0, 0), s)[64:-64, 64:-64]
def put(name, col, h, rough, st, mask=None):
    """h — высота в «пикселях», st — множитель рельефа"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * st; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * st; l = np.sqrt(gx * gx + gy * gy + 1); nx, ny = -gx / l * .5 + .5, -gy / l * .5 + .5; col = np.clip(col, 0, 1); a = np.dstack([col] + ([.5 + .5 * np.clip(mask, 0, 1)] if mask is not None else [])); b = np.dstack([nx, ny, np.clip(np.broadcast_to(rough, (n, n)), 0, 1)])
    for s, suf in ((1, ''), (2, 's')):
        for q, p, ql in ((a, 't_', 84), (b, 'n_', 88)): im = Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)); im = im if s == 1 else half(im, s); f = OUT + p + name + suf + '.webp'; im.save(f, quality=ql if s == 1 else ql + 2, method=5, exact=True)
    print(name, os.path.getsize(OUT + 't_' + name + '.webp') // 1024, os.path.getsize(OUT + 'n_' + name + '.webp') // 1024)
grain = fb(.2, 90, 40, 512); mid = fb(1.6, 91, 4); big = fb(2.6, 92, 1, 24)
# песок: рябь + зерно
w = fb(2.4, 1, 2, 20); w2 = fb(2.2, 2, 3, 30); ph = 2 * np.pi * (yy * 17 + xx * 3) + (w - .5) * 9 + (w2 - .5) * 5; rp = np.sin(ph); rp = np.where(rp > 0, np.abs(rp) ** .8, -np.abs(rp) ** 1.4) * ss(.25, .7, fb(2.4, 3, 1, 8)); hs = blur(rp, 2) * 3.2 + (grain - .5) * 1.0 + (mid - .5) * 3; peb = vor(46, 4); pm = (peb[2] > .93) * ss(.30, .16, peb[0]); hs = hs + pm * 5
c = mix(mix((.70, .52, .335), (.80, .625, .425), mid), (.60, .43, .27), ss(.55, .9, big) * .45); c = c * (.90 + .16 * grain[..., None]) * (1 + .055 * blur(rp, 3)[..., None]); c = mix(c, (.40, .31, .24), pm * .85); put('sand', c, hs, .93 - .06 * grain, .42)
# бетон: разводы, поры, трещины, опалубка
st = fb(2.2, 11, 1, 60, .7, 3.2); cr = vor(5, 12); dd = warp((cr[1] - cr[0]).astype(np.float32), (mid - .5) * .10, (fb(1.8, 13, 3) - .5) * .10); crk = ss(.022, .004, dd) * ss(.45, .7, fb(2.2, 14, 1, 10)); po = vor(70, 15); por = (po[2] > .72) * ss(.26, .12, po[0]); c = mix((.50, .465, .42), (.62, .585, .53), mid); c = mix(c, (.36, .315, .27), ss(.5, .85, st) * .6); c = mix(c, (.68, .52, .36), ss(.62, .95, fb(2., 16, 2)) * .35); c = c * (.93 + .12 * grain[..., None]); c = mix(c, (.10, .085, .07), crk * .85); c = mix(c, (.22, .19, .16), por * .7); put('conc', c, (grain - .5) * 1.2 + (mid - .5) * 5 - crk * 7 - por * 4, .84 + .1 * grain, .30)
# штукатурка с отвалившимися кусками до кирпича
br = 16; bw = 8; row = np.floor(yy * br); u = (xx * bw + (row % 2) * .5) % 1; v = (yy * br) % 1; e = np.minimum(np.minimum(u, 1 - u) / br * bw * 2 * 1.0, np.minimum(v, 1 - v)); mo = ss(.10, .16, e + (grain - .5) * .05); r = np.random.default_rng(5); bid = r.random((br, bw)); ii = np.floor(xx * bw + (row % 2) * .5).astype(int) % bw; bv = bid[row.astype(int), ii]; brick = mix(mix((.42, .185, .115), (.56, .29, .18), bv), (.30, .13, .09), mid * .6); brick = mix((.50, .45, .38), brick, mo); pk = fb(2.3, 21, 1, 90); pl = ss(.215, .232, pk + (mid - .5) * .06); pc = mix(mix((.70, .655, .56), (.60, .54, .44), mid), (.42, .34, .26), ss(.6, .95, st) * .55); pc = mix(pc, (.36, .55, .49), ss(.60, .605, fb(2.6, 22, 1, 40)) * .0); hp = pl * 9 + (1 - pl) * (mo * 5 + (mid - .5) * 3) + (grain - .5) * .9; c = mix(brick, pc, pl); c = mix(c, (.20, .16, .12), ss(.05, .0, np.abs(pk + (mid - .5) * .06 - .222)) * (1 - pl) * .6); c *= (.92 + .13 * grain[..., None]); put('plast', c, hp, .90 - .1 * pl * mid, .34, pl)
# профлист: волна, ржавые потёки, облезлая краска (маска — краска)
wv = .5 + .5 * np.cos(2 * np.pi * xx * 12); wv = ss(.15, .85, wv); ru = fb(2.1, 31, 1, 200); dr = fb(2., 32, 1, 120, .55, 6); rm = ss(.60, .72, ru * .55 + dr * .5 + (1 - wv) * .05); sc = vor(3, 33, 2)[0]; rst = mix(mix((.31, .180, .100), (.50, .315, .170), mid), (.18, .105, .065), ss(.5, .9, fb(1.7, 34, 6)) * .8); pn = mix((.70, .69, .66), (.58, .565, .53), mid); pn = mix(pn, (.42, .30, .20), ss(.35, .55, ru * .55 + dr * .5) * .5); c = mix(pn, rst, rm) * (.94 + .1 * grain[..., None]); put('corr', c, wv * 26 + (1 - rm) * 1.2 + (grain - .5) * rm * 2, .46 + .42 * rm, .30, 1 - rm)
# крашеный металл: сколы, царапины, ржавчина
ch = fb(1.9, 41, 2); sp = ss(.675, .70, ch * .80 + fb(1.2, 42, 12) * .24); sr = ss(.80, .92, fb(1.4, 43, 6, 512, .16, 4)) * ss(.5, .7, fb(2.2, 44, 1, 12)); m = np.clip(sp + sr * .6, 0, 1); ds = ss(.45, .9, fb(2.2, 45, 1, 80, .7, 4)); pn = mix(mix((.72, .71, .69), (.62, .61, .585), mid), (.38, .28, .19), ds * .42); c = mix(pn, rst, m) * (.95 + .08 * grain[..., None]); put('metal', c, (1 - sp) * 2.4 + (mid - .5) * 4 + (grain - .5) * (.4 + sp), .42 + .42 * m + .1 * ds, .34, 1 - m)
# доски
pw = 6; pi_ = np.floor(xx * pw).astype(int) % pw; off = np.random.default_rng(3).random(pw)[pi_]; g = fb(1.7, 51, 1, 400, .22, 7.); g = np.where(pi_ % 2 == 0, g, np.roll(g, 377, 0)); u = (xx * pw) % 1; ed = ss(.0, .035, np.minimum(u, 1 - u)); ev = (yy * 2 + off) % 1; en = ss(.0, .006, np.minimum(ev, 1 - ev)); c = mix((.36, .275, .195), (.56, .455, .335), g); c = c * (.78 + .4 * off[..., None]); c = mix(c, (.42, .38, .33), ss(.4, .9, mid) * .5); c = mix((.07, .05, .035), c, np.minimum(ed, en)) * (.94 + .1 * grain[..., None]); put('wood', c, g * 7 + np.minimum(ed, en) * 9, .86, .34)
# асфальт с трещинами и наметённым песком
ag = vor(150, 61); cr = vor(4, 62); dd = warp((cr[1] - cr[0]).astype(np.float32), (mid - .5) * .16, (fb(1.8, 63, 3) - .5) * .16); crk = ss(.030, .006, dd); sd = ss(.55, .80, fb(2.3, 64, 1, 60) + crk * .22); c = mix((.165, .155, .15), (.29, .275, .26), ss(.45, .1, ag[0]) * ag[2]); c = mix(c, (.36, .33, .30), mid * .35); c = mix(c, (.05, .045, .04), crk * (1 - sd)); c = mix(c, (.72, .545, .36), sd * .9); put('asph', c, ss(.5, .1, ag[0]) * 2.6 * (1 - sd) - crk * 6 * (1 - sd) + (grain - .5) * 1.2, .88 + .05 * sd, .34)
# крашеная стена (лаборатория): валик, подтёки, редкие трещинки
cr = vor(3, 65); dd = warp((cr[1] - cr[0]).astype(np.float32), (mid - .5) * .12, (fb(1.8, 66, 3) - .5) * .12); crk = ss(.012, .003, dd) * ss(.62, .74, fb(2.4, 67, 1, 8)); rl = fb(1.0, 68, 20, 300); c = mix(mix((.735, .725, .685), (.69, .68, .635), mid), (.60, .56, .48), ss(.62, .95, st) * .30); c = mix(c, (.36, .32, .27), crk * .7) * (.965 + .06 * grain[..., None]); put('wall', c, (rl - .5) * 2.6 - crk * 4, .62 + .14 * rl, .30)
# плитка пола
k = 6; u, v = (xx * k) % 1, (yy * k) % 1; e = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); gt = ss(.012, .026, e); tid = np.random.default_rng(9).random((k, k))[np.floor(yy * k).astype(int) % k, np.floor(xx * k).astype(int) % k]; c = mix((.60, .60, .565), (.70, .695, .655), tid); c = mix(c, (.46, .42, .36), ss(.55, .95, big * .5 + mid * .5) * .5); ck = ss(.02, .004, warp((vor(4, 71)[1] - vor(4, 71)[0]).astype(np.float32), (mid - .5) * .04, (mid - .5) * .04)) * ss(.62, .75, fb(2.4, 72, 1, 8)); c = mix((.20, .185, .165), c, gt); c = mix(c, (.14, .12, .10), ck * .8); put('tile', c, gt * 5 - ck * 4 + (tid - .5) * gt * 2, .34 + .4 * (1 - gt) + .22 * ss(.5, .9, mid), .30)
# ржавая сталь
c = mix(rst, (.30, .28, .26), ss(.62, .8, fb(1.9, 81, 2)) * .75) * (.92 + .14 * grain[..., None]); put('rust', c, (mid - .5) * 9 + (grain - .5) * 2.4, .80 - .25 * ss(.62, .8, fb(1.9, 81, 2)), .34)
# барханы: высоты и нормали
h = np.fromfile('/tmp/dunes.raw', np.int32).reshape(512, 512).astype(np.float32); h = cv2.copyMakeBorder(h, 32, 32, 32, 32, cv2.BORDER_WRAP); h = cv2.GaussianBlur(h, (0, 0), 1.6)[32:-32, 32:-32]; print('dunes', h.min(), h.max(), h.mean()); q = np.clip(h / h.max(), 0, 1); Image.fromarray((q * 255 + .5).astype(np.uint8)).save(OUT + 'dunes.png'); 
