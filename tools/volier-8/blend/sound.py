# Вольер 8 — все звуки синтезом (numpy), упаковка mp3 в один snd.bin
import numpy as np, subprocess, json, os, sys
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 32000; R = np.random.default_rng(8); pi = np.pi; S = {}; LOOP = set()
t_ = lambda d: np.arange(int(SR * d)) / SR; nz = lambda d: R.standard_normal(int(SR * d))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [max(20, lo) / (SR / 2), min(hi, SR * .49) / (SR / 2)], 'band', output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .49) / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def env(d, a=.005, k=6, h=0): t = t_(d); e = np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a - h) * k); n = min(len(e), int(.012 * SR)); e[-n:] *= np.linspace(1, 0, n); return e
def osc(f, d=None, kind='sin'):
    f = np.asarray(f, float) if np.ndim(f) else np.full(int(SR * d), float(f)); p = 2 * pi * np.cumsum(f) / SR; return np.sin(p) if kind == 'sin' else 2 * ((p / (2 * pi)) % 1) - 1 if kind == 'saw' else np.sign(np.sin(p)) if kind == 'sq' else 2 * np.abs(2 * ((p / (2 * pi)) % 1) - 1) - 1
def sw(a, b, d, c=1.): return a + (b - a) * (t_(d) / d) ** c
def mix(*L): n = max(len(x) for x in L); o = np.zeros(n); [o.__iadd__(np.pad(x, (0, n - len(x)))) for x in L]; return o
def at(x, s): return np.concatenate([np.zeros(int(s * SR)), x])
def rev(x, d=1.2, w=.25, f=4500, pre=.012): ir = lp(nz(d), f) * np.exp(-t_(d) * 5 / d); ir /= np.sqrt((ir ** 2).sum()); y = fftconvolve(x, ir); return mix(x * (1 - w * .3), at(y * w, pre))
def part(fs, amps, ks, d, a=.002): t = t_(d); return sum(A * np.sin(2 * pi * f * t + R.uniform(0, 6)) * np.exp(-t * k) for f, A, k in zip(fs, amps, ks)) * np.minimum(1, t / a)
def lnoise(d, f0, b, seed=1): """бесшовный шум: спектр вокруг f0""" ; n = int(SR * d); r = np.random.default_rng(seed); F = np.fft.rfftfreq(n, 1 / SR); m = np.exp(-.5 * (np.log2(np.maximum(F, 1) / f0) / b) ** 2); x = np.fft.irfft(m * np.exp(1j * r.uniform(0, 2 * pi, len(F))), n); return x / np.abs(x).max()
def lmod(d, k, lo, hi, seed=2): n = int(SR * d); r = np.random.default_rng(seed); t = np.arange(n) / n; x = sum(r.uniform(.4, 1) / j * np.sin(2 * pi * (j * t + r.random())) for j in range(1, k + 1)); x = (x - x.min()) / (x.max() - x.min()); return lo + (hi - lo) * x
def form(x, L): return sum(bp(x, f / q, f * q) * g for f, q, g in L)
def dist(x, k): return np.tanh(x * k) / np.tanh(k)
def put(n, x, g=.9, loop=0, br=0): m = np.abs(x).max() or 1; S[n] = (x / m * g, br); LOOP.add(n) if loop else 0
# шаги
for i in range(3):
    d = .17; g = bp(nz(d), 350, 3600) * env(d, .012, 24) * (.6 + .4 * (R.random(int(SR * d)) > .5)); put(f'ss{i}', mix(g, lp(nz(.1), 260) * env(.1, .004, 38) * 2.2), .5)
    f = R.uniform(.92, 1.1); put(f'sh{i}', mix(osc(sw(170 * f, 60, .1), kind='sin') * env(.1, .002, 34), bp(nz(.05), 1500, 6000) * env(.05, .001, 90) * .5, part([1240 * f, 2130 * f, 3370 * f], [.12, .08, .05], [40, 55, 70], .14)), .55)
    f = R.uniform(.9, 1.12); put(f'ms{i}', mix(osc(sw(120 * f, 38, .16, .5)) * env(.16, .002, 20), bp(nz(.07), 900, 5200) * env(.07, .001, 65) * .7, at(bp(nz(.12), 500, 2600) * env(.12, .01, 30) * .35, .02)), .75)
put('land', mix(osc(sw(140, 42, .25, .5)) * env(.25, .003, 14), bp(nz(.2), 400, 3000) * env(.2, .004, 22) * .5, part([820, 1390, 2210], [.2, .15, .1], [18, 22, 30], .25)), .7)
put('jump', mix(form(osc(sw(180, 520, .18), kind='saw'), [(700, 1.6, 1), (1800, 1.4, .5)]) * env(.18, .01, 9), bp(nz(.15), 600, 2400) * env(.15, .02, 20) * .3), .35)
def clang(b=1., d=.7): return mix(part([310 * b, 547 * b, 893 * b, 1310 * b, 1987 * b, 2810 * b, 4120 * b], [1, .8, .7, .5, .4, .3, .2], [7, 9, 10, 13, 17, 22, 30], d), bp(nz(.05), 1200, 9000) * env(.05, .001, 80) * 1.4)
put('clang', rev(clang(), .7, .25), .8); put('hit', mix(clang(.8, .5), osc(sw(130, 40, .3, .5)) * env(.3, .002, 11) * 2), .95)
crk = lambda d, r=60: sum((at(bp(nz(.02), 2000, 11000) * env(.02, .0005, 200) * R.uniform(.3, 1), s) for s in np.sort(R.uniform(0, d - .03, int(r * d)))), start=np.zeros(1)) if False else mix(*[at(bp(nz(.02), 2000, 11000) * env(.02, .0005, 200) * R.uniform(.3, 1), s) for s in R.uniform(0, d - .03, int(r * d))])
pw = form(osc(sw(520, 38, 1.5, .7) * (1 + .04 * np.sign(np.sin(2 * pi * 13 * t_(1.5)))), kind='saw'), [(420, 1.8, 1), (1300, 1.5, .5)]) * env(1.5, .01, 1.6); put('die', rev(mix(clang(.7, .6) * 1.2, pw * 1.6, crk(1.3, 50) * .8, *[at(clang(R.uniform(.9, 1.9), .35) * R.uniform(.2, .5), s) for s in (.35, .55, .68, .9, 1.05)]), 1., .25), .95)
put('flash', rev(mix(nz(.5) * env(.5, .0005, 13) * 1.6, osc(sw(110, 28, .6, .4)) * env(.6, .001, 6) * 1.8, at(part([5900, 6120], [.10, .08], [1.6, 1.9], 2.4, .15), .1)), 1.4, .4), 1)
put('smoke', mix(bp(nz(.06), 400, 5000) * env(.06, .001, 50) * 2, hp(nz(1.8), 2400) * env(1.8, .05, 2.2) * .6), .5); bf = 392; put('bell', rev(part([bf * k for k in (.5, 1, 1.19, 1.5, 2, 2.52, 3.01, 4.15, 5.4, 6.7)], [.5, 1, .7, .45, .8, .4, .35, .28, .18, .12], [.9, 1.2, 1.5, 2., 2.4, 3.2, 4, 6, 9, 12], 3.4), 1.8, .3), .95)
put('beep', mix(*[at(osc(f, .11, 'sq') * env(.11, .002, 4) * .5, s) for f, s in ((1760, 0), (2217, .13), (1760, .26))]), .45); zz = t_(1.1); put('zap', mix(dist(osc(100, 1.1, 'saw') * (.5 + .5 * (R.random(len(zz)) > .3)), 3) * env(1.1, .002, 2.6) * .8, hp(nz(1.1), 2500) * (np.sin(2 * pi * 50 * zz) > .2) * env(1.1, .001, 3) * .9, osc(sw(90, 45, .4)) * env(.4, .002, 7)), .95)
sq = osc(sw(900, 300, .7) * (1 + .12 * np.sin(2 * pi * 34 * t_(.7))), kind='saw'); put('pop', mix(nz(.09) * env(.09, .0005, 60) * 2.4, at(form(sq, [(900, 1.6, 1), (2300, 1.4, .8)]) * env(.7, .02, 3) * .8, .05)), .85); put('splat', mix(lp(nz(.35), 900) * env(.35, .006, 12) * 1.6, *[at(bp(nz(.05), 500, 2600) * env(.05, .004, 60), s) for s in (.03, .08, .12, .19)]), .7)
d = .8; f = 230 + 90 * np.sin(2 * pi * 1.1 * t_(d)) + 40 * np.cumsum(R.standard_normal(int(d * SR))) / 400; pl = (osc(np.clip(f * .22, 24, 90), kind='saw') > .8).astype(float); put('door', rev(form(pl + .02 * nz(d), [(620, 1.15, 1), (1180, 1.12, .8), (2350, 1.1, .5)]) * env(d, .04, 2.2), .6, .3), .5)
put('bash', rev(mix(osc(sw(95, 34, .5, .5)) * env(.5, .002, 7) * 2.4, lp(nz(.3), 700) * env(.3, .002, 13) * 1.4, clang(.55, .6) * .7, crk(.25, 40) * .3), .9, .3), 1); put('dbrk', rev(mix(osc(sw(90, 30, .7, .5)) * env(.7, .002, 5) * 2.2, nz(.5) * env(.5, .002, 9), *[at(clang(R.uniform(.5, 1.6), .5) * R.uniform(.3, .8), s) for s in (0, .08, .2, .34, .5, .66, .85)]), 1.1, .3), 1)
put('pick', mix(osc(880, .09) * env(.09, .002, 12), at(osc(1320, .16) * env(.16, .002, 12), .06)), .4); put('buy', mix(part([1568, 3136, 4704], [1, .4, .2], [7, 10, 14], .5), at(part([2093, 4186], [1, .4], [7, 10], .5), .09), bp(nz(.05), 1500, 7000) * env(.05, .001, 70) * .5), .45); put('ui', mix(osc(sw(900, 500, .035)) * env(.035, .001, 50), hp(nz(.02), 3000) * env(.02, .0005, 150) * .4), .3); put('no', osc(sw(190, 140, .22), kind='sq') * env(.22, .004, 7), .28)
d = 6.; f = 210 + 330 * (.5 - .5 * np.cos(2 * pi * np.clip(t_(d) / d * 1.5, 0, 1.5))) ** .8; put('siren', rev(form(osc(f, kind='saw') + .5 * osc(f * 1.5, kind='saw'), [(700, 2, 1), (1500, 1.7, .8), (2700, 1.5, .35)]) * np.minimum(1, t_(d) / .5) * np.minimum(1, (d - t_(d)) / .9), 2.4, .45), .75)
d = 3.8; put('gate', rev(mix(form(osc(46 + 8 * lmod(d, 7, 0, 1), kind='saw') + .5 * nz(d), [(180, 1.5, 1.5), (520, 1.3, .8), (1450, 1.2, .5)]) * (.6 + .4 * lmod(d, 40, 0, 1, 5)) * np.minimum(1, t_(d) / .3) * np.minimum(1, (d - t_(d)) / .3), at(clang(.4, .8) * 1.3, 0), at(clang(.35, .9) * 2, 3.3)), 1.5, .35), .85)
d = 8 / 11.; tt = t_(d); ch = np.exp(-((tt * 11 % 1)) * 7); put('heli', mix(lnoise(d, 95, .6, 3) * ch * 2.6, lnoise(d, 420, .8, 4) * ch * 1.0, np.sin(2 * pi * round(620 * d) / d * tt) * .07, np.sin(2 * pi * round(1370 * d) / d * tt) * .04, lnoise(d, 2600, .5, 5) * .16), .8, 1)
put('claw', mix(form(osc(sw(240, 420, .5), kind='saw'), [(900, 1.4, 1), (2100, 1.3, .6)]) * env(.5, .03, 2.5) * .7, bp(nz(.5), 900, 3500) * env(.5, .05, 3) * .3), .4); put('clamp', rev(mix(clang(.62, .5), osc(sw(150, 50, .2)) * env(.2, .001, 14) * 1.5), .6, .3), .85)
put('wind', lnoise(8, 300, .9, 11) * lmod(8, 5, .25, 1, 12) + lnoise(8, 900, .35, 13) * lmod(8, 7, 0, .5, 14), .55, 1); put('storm', lnoise(6, 420, 1.1, 21) * lmod(6, 6, .45, 1, 22) + lnoise(6, 1900, .8, 23) * lmod(6, 9, .1, .7, 24), .75, 1)
d = 12; tt = t_(d); dr = sum(np.sin(2 * pi * round(f * d) / d * tt + p) * a for f, a, p in ((41, 1, 0), (61.7, .55, 1), (82.3, .4, 2), (123.4, .16, 3))) * lmod(d, 4, .5, 1, 31); gr = sum(np.roll(np.pad(part([f, f * 1.51, f * 2.27], [1, .6, .4], [1.3, 1.8, 2.4], 3., .5), (0, int(SR * d) - int(3. * SR))), int(s * SR)) for f, s in ((174, 1.5), (131, 5.2), (196, 8.4))); put('night', dr * .8 + gr * .16 + lnoise(d, 240, .8, 33) * lmod(d, 6, .05, .35, 34), .6, 1)
d = 6; tt = t_(d); put('hum', sum(np.sin(2 * pi * f * tt) * a for f, a in ((50, 1), (100, .6), (150, .2), (200, .16))) * .5 + lnoise(d, 260, .7, 41) * .35 + lnoise(d, 2200, .5, 42) * .05, .4, 1); d = .8; tt = t_(d); put('gen', lnoise(d, 90, .5, 45) * np.exp(-((tt * 15 % 1)) * 5) * 2 + lnoise(d, 600, .7, 46) * np.exp(-((tt * 15 % 1)) * 9), .6, 1)
def roar(d, f0, f1, f2, gr=27, k=5, br=.5):
    t = t_(d); f = np.interp(t / d, [0, .22, .6, 1], [f0, f1, f1 * .92, f2]) * (1 + .05 * lp(nz(d), 18) * 4); s = osc(f, kind='saw') + .7 * osc(f * .5, kind='saw') + .5 * osc(f * 1.007, kind='saw'); a = .55 + .45 * np.sin(2 * pi * np.cumsum(gr + 6 * lp(nz(d), 6) * 5) / SR); m = np.interp(t / d, [0, .25, .7, 1], [0, 1, .8, 0]); q = form(s * a + nz(d) * br, [(330 * (1), 1.7, 1.4), (780, 1.4, 1.2), (1650, 1.3, .8), (2900, 1.25, .45)]) ; return dist(q / np.abs(q).max(), k) * m ** .8
put('roar1', rev(mix(roar(1.15, 80, 130, 55, 33), form(nz(1.1), [(1300, 1.6, 1)]) * env(1.1, .1, 3) * .3), 1.6, .35), .9)
put('hiss', rev(mix(hp(nz(.9), 1900) * env(.9, .16, 4) * .7, (osc(38, .9, 'saw') > .86) * bp(nz(.9), 900, 5000) * env(.9, .1, 3) * 2.2), .9, .3), .55); d = 2.4; pl = np.zeros(int(d * SR)); 
for s in np.cumsum(.036 + .02 * R.random(60)):
    i = int(s * SR)
    if i < len(pl) - 900: pl[i:i + 900] += bp(nz(900 / SR), 250, 1900) * np.exp(-np.arange(900) / 130) * R.uniform(.5, 1)
put('growl', pl + lnoise(d, 85, .5, 51) * .7 * lmod(d, 9, .3, 1, 52), .6, 1); put('slam', rev(mix(osc(sw(105, 30, .7, .4)) * env(.7, .002, 5) * 2.4, part([1730, 2410, 3520, 4890, 6210], [.5, .4, .35, .25, .2], [9, 11, 14, 17, 20], .7), crk(.5, 60) * .6), 1.4, .35), 1); put('knock', rev(mix(*[at(mix(part([740, 1610, 2930], [1, .5, .3], [38, 46, 60], .15), osc(sw(210, 110, .07)) * env(.07, .001, 40)), s) for s in (0, .15, .30)]), .5, .3), .6)
hb = lambda g: osc(sw(68, 40, .16)) * env(.16, .012, 17) * g; put('heart', mix(hb(1), at(hb(.7), .2)), .9); put('bip', osc(2093, .07) * env(.07, .003, 14) + .3 * osc(4186, .07) * env(.07, .003, 20), .35); put('spit', mix(bp(nz(.35), 500, 3000) * env(.35, .06, 14), osc(sw(600, 160, .25)) * env(.25, .02, 12) * .5), .7); put('rope', form((osc(31, .5, 'saw') > .7) + .05 * nz(.5), [(480, 1.2, 1), (1100, 1.15, .6)]) * env(.5, .05, 4), .35); put('yank', mix(bp(nz(.45), 300, 1800) * np.sin(pi * t_(.45) / .45) ** 2, osc(sw(300, 900, .3)) * env(.3, .05, 8) * .3), .5); put('throw', bp(nz(.24), 500, 2600) * np.sin(pi * t_(.24) / .24) ** 2, .35)
put('batt', mix(form(osc(sw(120, 900, .8, 1.6), kind='saw'), [(900, 1.8, 1)]) * env(.8, .05, 1) * .5, at(part([1046, 1568, 2093], [1, .8, .6], [6, 6, 6], .5), .6)), .5); put('sig', mix(*[at(osc(f, .06, 'sq') * env(.06, .002, 10) * .4, s) for f, s in ((1400, 0), (1900, .07), (1400, .14), (2500, .21))], hp(nz(.3), 3000) * env(.3, .01, 8) * .15), .35); d = .75; put('yell', dist(form(osc(520 + 260 * np.sign(np.sin(2 * pi * 2.7 * t_(d))) + 30 * np.sin(2 * pi * 11 * t_(d)), kind='sq'), [(850, 1.5, 1), (1900, 1.4, .8)]), 2) * env(d, .02, .6), .6)
put('pdown', rev(form(osc(sw(420, 22, 1.8, .5), kind='saw'), [(300, 2, 1), (900, 1.6, .5)]) * env(1.8, .01, 1.4), 1, .3), .7); put('pup', rev(mix(form(osc(sw(24, 300, 1.6, 1.5), kind='saw'), [(260, 2, 1), (900, 1.6, .5)]) * env(1.6, .3, .8), at(clang(.6, .4) * .6, 1.3)), .9, .3), .7); put('whoosh', bp(nz(.9), 120, 900) * np.sin(pi * t_(.9) / .9) ** 2, .6)
# музыка
def note(f, d, k=2., kind='saw', cut=1200, a=.01): x = osc(f, d, kind) + .5 * osc(f * 1.006, d, kind); return lp(x, cut) * env(d, a, k)
def seq(L, d): n = int(SR * d); o = np.zeros(n); [np.add.at(o, (np.arange(len(x)) + int(s * SR)) % n, x) for s, x in L]; return o
M = lambda n: 440 * 2 ** ((n - 69) / 12); b = 60 / 92; L = []; CH = [(45, 52, 57, 60), (41, 48, 57, 60), (43, 50, 55, 59), (40, 47, 55, 59)]
for i, c in enumerate(CH):
    T0 = i * 4 * b; L += [(T0, note(M(c[0] - 12), 4 * b, .5, 'tri', 300, .03) * .9)] + [(T0, note(M(q), 4 * b, .45, 'saw', 620, .5) * .16) for q in c[1:]]
    for j, q in enumerate([c[1], c[2], c[3], c[2] + 12, c[3], c[2], c[3] + 12, c[2]]): L.append((T0 + j * b / 2, part([M(q + 12), 2 * M(q + 12), 3.01 * M(q + 12)], [1, .3, .12], [5, 8, 12], .7) * .20))
    for j in range(8): L.append((T0 + (j + (.12 if j % 2 else 0)) * b / 2, hp(nz(.05), 6000) * env(.05, .001, 70) * (.12 if j % 2 else .07)))
    for j in (0, 2.5): L.append((T0 + j * b, osc(sw(110, 42, .22, .4)) * env(.22, .002, 12) * .7))
    for j in (1, 3): L.append((T0 + j * b, bp(nz(.14), 900, 5000) * env(.14, .001, 24) * .28))
put('mlab', rev(seq(L, 16 * b), .9, .18)[:int(SR * 16 * b)], .55, 1, 80); b = 60 / 76; L = []
for i in range(16):
    L.append((i * b, part([2600, 3900], [1, .5], [60, 80], .06) * (.22 if i % 2 else .13))); 
    if i % 4 == 0: L.append((i * b, note(M([33, 32, 33, 29][i // 4]), 4 * b, .4, 'saw', 210, .3) * .8)); L += [(i * b, note(M([57, 56, 60, 53][i // 4] + q), 4 * b, .5, 'saw', 900, .9) * .10) for q in (0, 7)]
    if i % 4 == 3: L.append((i * b, osc(sw(80, 38, .4, .5)) * env(.4, .004, 8) * .7))
put('mprep', rev(seq(L, 16 * b), 1.4, .3)[:int(SR * 16 * b)], .5, 1, 80); b = 60 / 144; L = []
for i in range(32):
    if i % 8 in (0, 3, 6): L.append((i * b / 2 * 1., osc(sw(130, 38, .24, .4)) * env(.24, .002, 11) * 1.2))
    if i % 8 == 4: L.append((i * b / 2, mix(bp(nz(.2), 500, 4000) * env(.2, .001, 17) * .5, osc(sw(220, 120, .1)) * env(.1, .001, 25) * .4)))
    L.append((i * b / 2, dist(note(M([28, 28, 40, 28, 29, 28, 40, 31][i % 8]), b / 2 * .92, 6, 'saw', 520 + 260 * (i % 3), .004), 2) * .42)); 
    if i % 2: L.append((i * b / 2, hp(nz(.04), 7000) * env(.04, .001, 80) * .14))
    if i % 16 == 0: L += [(i * b / 2, note(M(q), 8 * b, .5, 'saw', 1500, 1.2) * .09) for q in ((64, 65, 71) if i else (63, 64, 70))]
put('mhunt', rev(seq(L, 16 * b), .7, .16)[:int(SR * 16 * b)], .6, 1, 80)
j = lambda L, k=3: rev(mix(*[at(mix(part([M(n), 2 * M(n), 3 * M(n)], [1, .4, .2], [k, k * 1.5, k * 2], 1.2), note(M(n), .9, k, 'saw', 1800) * .3), s) for n, s in L]), 1.4, .3); put('win', j([(60, 0), (64, .14), (67, .28), (72, .42), (67, .62), (72, .76), (76, .76), (79, .76)]), .6); put('lose', j([(60, 0), (59, .25), (55, .5), (51, .85), (39, .85)], 2), .6)
# ── вторая форма монстра ──
def grains(d, r, lo, hi, k=220, g=None, dec=.02):
    """россыпь коротких щелчков: r — сколько в секунду"""
    o = np.zeros(int(SR * d)); n = int(r * d)
    for s in np.sort(R.uniform(0, d - dec - .002, n)):
        q = bp(nz(dec), lo, hi) * env(dec, .0006, k) * R.uniform(.25, 1); i = int(s * SR); o[i:i + len(q)] += q * (1 if g is None else np.interp(s / d, np.linspace(0, 1, len(g)), g))
    return o
def pulses(rate, d, lo=300, hi=2400, w=.012):
    """горловой треск: импульсы с частотой rate(t)"""
    f = np.interp(np.linspace(0, 1, int(SR * d)), np.linspace(0, 1, len(rate)), rate) * (1 + .22 * lp(nz(d), 9) * 6); p = np.cumsum(f) / SR; idx = np.nonzero(np.diff(np.floor(p)) > 0)[0]; o = np.zeros(int(SR * d))
    for i in idx: q = bp(nz(w), lo, hi) * np.exp(-t_(w) * 260) * R.uniform(.55, 1); e = min(len(o), i + len(q)); o[i:e] += q[:e - i]
    return o
def scream(d, f0, f1, f2, am=72, k=3.2):
    """крик: рваная частота, шероховатость 70 Гц, форманты «А»"""
    t = t_(d); f = np.interp(t / d, [0, .10, .55, .85, 1], [f0, f1, f1 * 1.06, f1 * .9, f2]) * (1 + .030 * np.sign(np.sin(2 * pi * 23 * t)) + .10 * lp(nz(d), 30) * 5); src = osc(f, kind='saw') + .8 * osc(f * 1.018, kind='saw') + .55 * osc(f * .497, kind='saw') + .9 * bp(nz(d), 900, 9000); a = .30 + .70 * np.clip(.5 + .8 * np.sin(2 * pi * np.cumsum(am + 22 * lp(nz(d), 8) * 5) / SR), 0, 1); m = np.interp(t / d, [0, .05, .7, 1], [0, 1, .85, 0]) ** .8; q = form(src * a, [(1050, 1.5, 1.1), (1750, 1.35, 1.0), (3050, 1.25, 1.15), (4300, 1.2, .6)]); return dist(q / np.abs(q).max(), k) * m
put('scream', rev(mix(scream(1.75, 430, 1120, 520), roar(1.75, 70, 150, 60, 24, 6) * .75, at(pulses([60, 34, 18], .9) * 1.2, .95), osc(sw(80, 30, .6, .5)) * env(.6, .004, 5) * 1.1), 2.2, .38), 1)
put('scream2', rev(mix(scream(2.7, 300, 980, 330, 64), at(scream(2.0, 520, 1430, 700, 88) * .55, .35), roar(2.9, 48, 128, 40, 19, 6) * .9, at(pulses([70, 40, 14], 1.2) * 1.3, 1.8), osc(sw(70, 26, 1.0, .5)) * env(1.0, .01, 3.5) * 1.2), 3.0, .45), 1)
st = lambda g, d: sum(osc(M(q) * (1 + .012 * np.sin(2 * pi * (6.1 + .31 * i) * t_(d) + i)), kind='saw') * g for i, q in enumerate((81, 82, 83.4, 84.2, 85.5, 87, 88.3, 90)))
put('sting', rev(mix(hp(st(.12, 1.5), 700) * (.55 + .45 * np.sign(np.sin(2 * pi * 15 * t_(1.5)))) * env(1.5, .004, 2.3), osc(sw(92, 26, 1.1, .4)) * env(1.1, .002, 3.4) * 1.5, nz(.12) * env(.12, .0005, 40) * .7, at(hp(st(.07, .9), 900) * env(.9, .3, 2), .12)), 2.4, .42), .95)
put('crack', rev(mix(*[at(mix(bp(nz(.05), 900, 6500) * env(.05, .0005, 90) * g, osc(sw(420 * f, 130, .06)) * env(.06, .0008, 60) * g * .8), s) for s, g, f in ((0, 1, 1), (.045, .5, 1.3), (.075, .8, .8), (.16, .35, 1.5), (.185, .6, .9))], lp(nz(.25), 700) * env(.25, .01, 18) * .25), .6, .22), .85)
put('open', rev(mix(grains(.75, 150, 500, 5200, 190, [.4, 1, .9, .2]) * 1.2, bp(nz(.75), 250, 1500) * np.interp(np.linspace(0, 1, int(SR * .75)), [0, .1, .6, 1], [0, 1, .6, 0]) * (.5 + .5 * lmod(.75, 14, 0, 1, 91)) * .55, pulses([24, 44, 70], .75, 220, 1700) * 1.1, form(osc(sw(120, 74, .75), kind='saw'), [(520, 1.5, 1), (1200, 1.4, .5)]) * env(.75, .12, 2) * .5), .9, .28), .85)
put('bite', rev(mix(osc(sw(120, 30, .45, .4)) * env(.45, .001, 8) * 2.2, clang(.5, .5) * 1.1, grains(.55, 130, 1200, 9000, 160, [1, .8, .5, .2]) * 1.5, *[at(bp(nz(.05), 700, 5200) * env(.05, .0005, 80) * g, s) for s, g in ((.0, 1.6), (.06, 1.2), (.11, .9), (.23, 1.1), (.31, .7))], at(lp(nz(.4), 800) * env(.4, .02, 9) * .8, .08), at(clang(1.4, .35) * .5, .27)), 1., .3), 1)
put('snap', rev(mix(bp(nz(.04), 800, 7000) * env(.04, .0004, 100) * 1.6, at(bp(nz(.03), 1500, 8000) * env(.03, .0004, 130), .028), osc(sw(260, 60, .13, .5)) * env(.13, .001, 26) * 1.4), .6, .25), .9)
put('rip', rev(mix(form(osc(np.clip(700 + 900 * lmod(.55, 9, 0, 1, 95) + 200 * nz(.55), 200, 3000), kind='saw'), [(1200, 1.6, 1), (2700, 1.4, .8)]) * env(.55, .02, 4) * .6, grains(.5, 90, 1500, 9000, 180) * 1.2, clang(.8, .4) * .7, lp(nz(.4), 900) * env(.4, .01, 10) * .7), .8, .25), .85)
for i in range(2): f = R.uniform(.9, 1.1); put(f'palm{i}', rev(mix(osc(sw(150 * f, 46, .14, .5)) * env(.14, .0015, 22) * 1.3, bp(nz(.08), 500, 3400) * env(.08, .0008, 48) * 1.1, lp(nz(.10), 1300) * env(.10, .002, 30) * .8, *[at(bp(nz(.012), 2500, 9000) * env(.012, .0004, 260) * .5, .008 + .011 * j) for j in range(4)]), .5, .18), .75)
d = 1.25; f = 2350 + 900 * lmod(d, 6, 0, 1, 97) + 240 * np.sign(np.sin(2 * pi * 47 * t_(d))); put('nail', rev(mix((osc(f) + .6 * osc(f * 1.51) + .4 * osc(f * 2.03)) * (.35 + .65 * lmod(d, 24, 0, 1, 98)) * np.interp(t_(d) / d, [0, .06, .85, 1], [0, 1, .8, 0]) * .5, hp(nz(d), 4200) * lmod(d, 30, 0, 1, 99) * env(d, .05, .6) * .35), .8, .25), .55)
put('croak', rev(form(pulses([14, 34, 22, 9], 1.5, 180, 3200, .02) * 1.5 + .03 * nz(1.5), [(560, 1.5, 1.2), (1250, 1.4, .9), (2500, 1.3, .5)]) * np.interp(t_(1.5) / 1.5, [0, .08, .8, 1], [0, 1, .9, 0]), 1.1, .3), .7)
put('chit', rev(mix(pulses([40, 26, 58, 30, 70, 20], .8, 1500, 8000, .006), pulses([18, 30, 14], .8, 600, 2600, .012) * .6), .5, .2), .9)
d = 1.7; sy = np.clip(sum(np.exp(-.5 * ((t_(d) - c) / w) ** 2) * g for c, w, g in ((.16, .06, .8), (.36, .05, 1), (.55, .07, .7), (.83, .08, 1), (1.05, .05, .7), (1.30, .12, .9))), 0, 1); put('whisp', rev(form(nz(d), [(420 * 1.7, 1.5, .5), (1500, 1.4, 1), (2650, 1.25, 1), (5200, 1.3, .8)]) * sy, 1.6, .5), .4)
d = 3.4; tt = t_(d) / d; iN = np.clip(np.sin(2 * pi * tt), 0, 1) ** 1.3; eX = np.clip(-np.sin(2 * pi * tt), 0, 1) ** .9; put('breath', form(lnoise(d, 900, 1.3, 71), [(620, 1.5, 1), (1500, 1.35, .7), (3400, 1.3, .4)]) * (iN * .75 + eX) * 1.4 + np.pad(pulses([30, 22, 16], 1.5, 200, 1500), (int(1.8 * SR), int(d * SR) - int(1.8 * SR) - int(1.5 * SR))) * .55, .6, 1)
put('scut', mix(*[at(bp(nz(.016), 1100, 7000) * env(.016, .0004, 230) * R.uniform(.4, 1), s) for s in np.cumsum(R.uniform(.018, .05, 14))]), .85); put('gulp', mix(osc(sw(210, 70, .16, .6)) * env(.16, .02, 14), at(osc(sw(130, 260, .10)) * env(.10, .01, 20) * .6, .15), lp(nz(.28), 700) * env(.28, .03, 11) * .4), .7)
d = 1.; put('stat', nz(d) * (.25 + .75 * (lmod(d, 40, 0, 1, 81) > .45)) * .5 + bp(lnoise(d, 3000, .8, 82), 800, 7000) * .5, .4, 1); put('lost', mix(nz(.09) * env(.09, .0005, 30), at(osc(1000, .5) * env(.5, .004, 1) * .45, .10), at(osc(sw(1000, 60, .3)) * env(.3, .002, 4) * .4, .6)), .5)
# напряжение: монстр рядом, но ещё не гонится
d = 9.; tt = t_(d); q = sum(np.sin(2 * pi * round(M(n) * d) / d * tt + 2.2 * np.sin(2 * pi * k / d * tt) + i) * a for i, (n, k, a) in enumerate(((33, 3, 1.), (34, 4, .8), (45.5, 5, .35), (69, 7, .10), (70, 8, .10), (81, 9, .05), (82.2, 11, .05)))); put('mten', q * .5 + lnoise(d, 150, .6, 61) * lmod(d, 5, .1, .6, 62) + lnoise(d, 4200, .3, 63) * lmod(d, 9, 0, .10, 64), .5, 1)
# ── интерфейс ──
put('u_tab', mix(osc(sw(520, 760, .05)) * env(.05, .002, 34), bp(nz(.025), 2500, 9000) * env(.025, .0006, 130) * .5), .35); put('u_open', mix(bp(nz(.20), 300, 2600) * np.sin(pi * t_(.20) / .20) ** 2 * .6, at(clang(1.9, .16) * .35, .13), at(osc(sw(180, 90, .08)) * env(.08, .002, 30), .13)), .45); put('u_close', mix(bp(nz(.15), 300, 1800) * np.sin(pi * t_(.15) / .15) ** 2 * .5, at(osc(sw(140, 70, .07)) * env(.07, .002, 34), .09)), .4)
put('u_stamp', rev(mix(osc(sw(170, 48, .18, .5)) * env(.18, .001, 18) * 2, bp(nz(.05), 300, 3500) * env(.05, .0006, 60) * 1.4, at(clang(1.1, .3) * .25, .01)), .5, .2), .9); put('u_row', mix(osc(1250, .035) * env(.035, .001, 70), bp(nz(.02), 1800, 7000) * env(.02, .0005, 160) * .5), .28); put('u_eq', mix(clang(1.5, .22) * .5, at(clang(2.1, .16) * .4, .07), osc(sw(200, 90, .07)) * env(.07, .001, 30)), .5); put('u_lvl', mix(part([784, 1568], [1, .4], [9, 12], .5), at(part([988, 1976], [1, .4], [9, 12], .5), .08), at(part([1319, 2637], [1, .5], [6, 9], .7), .16), form(osc(sw(200, 900, .3), kind='saw'), [(1100, 1.6, 1)]) * env(.3, .05, 5) * .25), .5)
if __name__ == '__main__':
    H = {}; B = bytearray(); os.makedirs('/tmp/snd', exist_ok=True)
    for n, (x, br) in S.items():
        raw = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(); br = br or (56 if n not in ('roar1', 'flash', 'bell', 'siren', 'scream', 'scream2', 'sting', 'bite', 'mten') else 80); L_ = n in LOOP; pad = b''
        if L_: k = SR // 8; q = np.frombuffer(raw, '<i2'); raw = np.concatenate([np.tile(q, 1 + k // len(q))[-k:], q, np.tile(q, 1 + k // len(q))[:k]]).tobytes()  # запас по краям: кодер mp3 не испортит шов
        m = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{br}k', '-write_xing', '0', '-f', 'mp3', '-'], input=raw, capture_output=True).stdout; H[n] = [len(B), len(m), round(len(x) / SR, 5), 1 if L_ else 0]; B += m
    j_ = json.dumps(H, separators=(',', ':')).encode(); j_ += b' ' * (-len(j_) % 4); open('/home/claude/v8/out/snd.bin', 'wb').write(len(j_).to_bytes(4, 'little') + j_ + bytes(B)); print(len(H), 'sounds', len(B) // 1024, 'KB'); import wave
    seqn = ['scream', 'scream2', 'sting', 'crack', 'open', 'bite', 'snap', 'rip', 'palm0', 'nail', 'croak', 'chit', 'whisp', 'breath', 'gulp', 'mten', 'u_stamp', 'u_lvl']; 
