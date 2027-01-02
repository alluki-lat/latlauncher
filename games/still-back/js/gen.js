// Still back — сборка яруса: зал с лифтом, переходы, дикие аномалии и камеры. Одинаковое зерно даёт всем один и тот же лабиринт
import { World } from './geo.js?v=3';
import { RNG, AX, hash } from './m.js?v=3';
import { THEMES, ORDER } from './theme.js?v=3';
import { AN } from './an.js?v=3';

/** помощник строителя: типовые детали комнат */
export class Bld {
  constructor(W, th, R, N, t = 0) { this.W = W; this.th = th; this.R = R; this.N = N; this.t = t; this.P = th.paint }
  cell(n) { return this.W.cell(n, this.th) }
  ent(k, c, o) { const e = this.W.ent(k, c, o); if (this.ch) e.ch = this.ch.i; return e }
  /** потолочные панели ровной сеткой */
  lit(c, o = {}) { const b = c.b, w = b[3] - b[0], l = b[5] - b[2], nx = o.nx || Math.max(1, Math.round(w / 4.4)), nz = o.nz || Math.max(1, Math.round(l / 4.2)), lw = o.w || 1.5, ld = o.d || .62; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = b[0] + w * (i + .5) / nx, z = b[2] + l * (j + .5) / nz; if (o.skip && o.skip(x, z)) continue; c.panel(x, z, l > w * 1.4 ? lw : lw, ld, o.e) } return c }
  /** краска: в «Ночном корпусе» она светится сама */
  paint(c, f, a, b, w, h, g, i = 0, o = {}) { c.paint(f, a, b, w, h, g, typeof i === 'string' ? i : this.P[i], { gl: this.th.lum, ...o }); return c }
  num(c, f, a, b, h, n, i = 0, o = {}) { const s = String(n), su = { e: 1, w: -1, n: -1, s: 1, d: -1, u: 1 }[f] * (o.fl ? -1 : 1), w = h * .8; for (let k = 0; k < s.length; k++) this.paint(c, f, a + su * (k - (s.length - 1) / 2) * w, b, w, h, 'n' + s[k], i, o); return c }
  /** полоса вдоль стены */
  strip(c, f, y, h, i = 1, o) { const b = c.b, ax = f === 'e' || f === 'w' ? 2 : 0; return this.paint(c, f, (b[ax] + b[ax + 3]) / 2, b[1] + y, b[ax + 3] - b[ax], h, 'rect', i, o) }
  /** стекло: видно насквозь, пройти нельзя */
  glass(c, x0, y0, z0, x1, y1, z1, o = {}) { c.box(x0, y0, z0, x1, y1, z1, 'glass', { dr: 0, oc: 0, clr: 1 }); c.prop('glass', { a: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], b: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], ...o }); return c }
  /** место для знака: p — центр таблички, n — куда она смотрит */
  pad(c, p, n, o = {}) { const e = this.ent('sgn', c, { p, n, u: 2, T: 5, ...o, v: [0, 0, o.lock ? 0 : 1, 0] }); if (this.ch) this.ch.pad = e; return e }
  /** большая табличка «Выход», из которой выходят человечки */
  plaque(c, p, n, o = {}) { const e = this.ent('plq', c, { p, n, u: 2, w: 1.35, h: 2.15, ...o }); if (this.ch && !this.ch.plq) this.ch.plq = e; return e }
  plate(c, p, o = {}) { return this.ent('plt', c, { p, r: .62, u: 2, v: [0, 0], ...o }) }
  blk(c, p, h, o = {}) { return this.ent('blk', c, { p, h, st: 'tile', m: 'block', o: [0, 0, 0], v: [1, 0, 0, 0, 0], ...o }) }
  lever(c, p, n, o = {}) { return this.ent('lev', c, { p, n, u: 2, v: [0, 0], T: .6, ...o }) }
  note(c, p, n, id, o = {}) { c.sign(p, n, id, .62, .78, { fr: 1, ...o }); return c }
  /** дверь на связи двух проёмов */
  door(a, b, o = {}) { const e = this.W.ent('door', this.W.cells[a.c], { s: [a.id, b.id], p: a.p.slice(), o: 0, v: [o.lock ? 1 : 0], lb: o.lb || '', col: o.col || 'acc', ...o }); this.W.dyn[a.c].pop(); a.dr = b.dr = e.id; if (this.ch) e.ch = this.ch.i; return e }
  /** комната с провалом: площадки у входа и выхода, дно далеко внизу */
  pit(n, w, l, h, z0, z1, o = {}) { const d = o.d || 6, c = this.cell(n).shell(-w / 2, -d, 0, w / 2, h, l, { f: 'pit', band: [[d + 1.1, 'band']], ...o.sh }); c.box(-w / 2, -d, 0, w / 2, 0, z0, 'block', { fm: { 2: 'floor' } }); if (z1 < l) c.box(-w / 2, -d, z1, w / 2, 0, l, 'block', { fm: { 2: 'floor' } }); this.paint(c, { na: 1, sg: 1, pl: 0 }, 0, z0 - .16, w, .2, 'rect', 1); if (z1 < l) this.paint(c, { na: 1, sg: 1, pl: 0 }, 0, z1 + .16, w, .2, 'rect', 1); c.kill = -(o.kill || d * .55); return c }
  /** прихожая камеры: вход из лабиринта, табличка возврата и объявление */
  enter(c, f, a, b = 0, o = {}) {
    const v = this.cell('вход'), th = this.th; v.shell(-2.3, 0, 0, 2.3, 3.1, 4.6, { band: [[1.1, 'band']] }); this.lit(v, { nx: 1, nz: 1, w: 1.5 }); const i = v.slot('s', 0, 0), x = v.slot('n', 0, 0, { kind: 'arch', w: o.w || 2.2, h: 2.6 }), y = c.slot(f, a, b, { kind: 'arch', w: o.w || 2.2, h: 2.6, u: o.u }); this.W.link(x, y);
    this.plaque(v, [2.3, .12, 2.5], 1); this.note(v, [-2.28, 1.62, 2.1], 0, 'note_' + this.ch.k); this.ch.in = i; this.ch.V = v; v.fr = 1; this.paint(v, 'd', 0, 2.3, 1.1, 1.7, 'arrow', 1); return v
  }
  /** запасной выход в зал: откроется, когда знак повешен */
  out(c, f, a, b = 0, o = {}) { const s = c.slot(f, a, b, { trim: 'acc2', ...o }); this.ch.out = s; return s }
}

// ── переходы ──
const CONN = {
  cor(b, k) { const R = b.R, l = 6 + R.i(4) * 1.2, c = b.cell('коридор').shell(-1.6, 0, 0, 1.6, 3.1, l, { band: [[1.1, 'band']] }); b.lit(c, { nx: 1, w: 1.3 }); deco(b, c, k); return [c.slot('s', 0, 0), c.slot('n', 0, 0)] },
  ell(b, k) { const c = b.cell('угол').shell(-1.6, 0, 0, 5.4, 3.1, 7, { band: [[1.1, 'band']] }); c.box(1.6, 0, 0, 5.4, 3.1, 3.8, 'wall', { fm: {} }); c.panel(0, 2, 1.3, .6).panel(0, 5.4, 1.3, .6).panel(3.6, 5.4, 1.3, .6); b.num(c, 'n', 1.6, 1.95, 1.5, k.no); b.paint(c, 'd', 0, 5.4, 1.5, 1.5, 'back', 1, { rot: 2 }); b.strip(c, 'n', .55, .16, 1); return [c.slot('s', 0, 0), c.slot('e', 5.4, 0)] },
  sta(b, k) { const open = b.th.sky && b.th.sky.c && b.th.sky.c[0] > .5, c = b.cell('лестница').shell(-2, 0, 0, 2, 5.8, 10, { c: open ? null : 'ceil' }); c.stairs(-2, 2.2, 2, 7.2, 0, 2.5, 'n', 13, 'step', { solid: 1 }); c.box(-2, 0, 7.2, 2, 2.5, 10, 'step'); if (!open) b.lit(c, { nx: 1 }); b.num(c, 'w', 4.4, 3.9, 2, k.no); b.paint(c, 'e', 4.6, 3.3, 3, 3, 'stairs', 0, { fl: 1 }); return [c.slot('s', 0, 0), c.slot('n', 0, 2.5)] },
  yard(b, k) { const open = b.th.sky && b.th.sky.c && b.th.sky.c[0] > .5, c = b.cell('двор').shell(-4, 0, 0, 4, 5.2, 9, { c: open ? null : 'ceil', band: [[1.1, 'band']] }); if (!open) b.lit(c); c.box(-1.3, 0, 3.2, 1.3, .5, 5.8, 'acc'); c.prop('tree', { p: [0, .5, 4.5] }); c.box(-3.9, 0, 2.6, -3.35, .45, 6.4, 'bench'); b.num(c, 'e', 4.5, 3, 2.5, k.no); return [c.slot('s', -2.2, 0), c.slot('n', 2.2, 0)] },
  tee(b, k) { const c = b.cell('развилка').shell(-3.4, 0, 0, 3.4, 3.4, 6.4, { band: [[1.1, 'band']] }); b.lit(c, { nx: 2, nz: 2 }); b.num(c, 'n', 0, 2.1, 1.8, k.no); b.paint(c, 'd', 0, 3.2, 2.6, 2.6, k.g, 1); b.strip(c, 'n', .55, .16, 1); return [c.slot('s', 0, 0), c.slot('w', 3.6, 0), c.slot('e', 3.6, 0)] },
  roo(b, k) { const open = b.R.ch(.5) && b.th.sky && b.th.sky.c && b.th.sky.c[0] > .5, c = b.cell('зал').shell(-4.2, 0, 0, 4.2, 4.2, 8.4, { c: open ? null : 'ceil', band: [[1.1, 'band']] }); if (!open) b.lit(c, { nx: 2, nz: 2 }); for (const [x, z] of [[-2, 2.2], [2, 2.2], [-2, 6.2], [2, 6.2]]) c.box(x - .28, 0, z - .28, x + .28, 4.2, z + .28, 'block'); b.num(c, 'n', 2.9, 2.7, 1.7, k.no); b.paint(c, 'd', 0, 4.2, 3.2, 3.2, k.g, 1); return [c.slot('s', 0, 0), c.slot('n', 0, 0), c.slot('w', 4.2, 0), c.slot('e', 4.2, 0)] },
  /** киоск: снаружи два метра, внутри зал */
  kio(b, k) {
    const c = b.cell('комната с киоском').shell(-4, 0, 0, 4, 3.6, 8, { band: [[1.1, 'band']] }); b.lit(c, { nx: 2, nz: 2, skip: (x, z) => 0 }); b.num(c, 'w', 5.5, 2.3, 1.7, k.no); const B = [-1.3, 3.4, 1.3, 6]; c.box(B[0], 0, B[1], -.8, 2.9, B[3], 'acc'); c.box(.8, 0, B[1], B[2], 2.9, B[3], 'acc'); c.box(-.8, 2.5, B[1], .8, 2.9, B[3], 'acc'); c.box(-.8, 0, B[1] + .7, .8, 2.5, B[3], 'acc'); c.sign([0, 2.72, B[1] - .012], 5, 'kiosk', 1.5, .28); const g = c.free([0, 0, B[1] + .2], 4, { w: 1.6, h: 2.5 });
    const d = b.cell('внутри киоска').shell(-6, 0, 0, 6, 6.2, 12, { band: [[1.6, 'acc']], w: 'acc' }); b.lit(d, { nx: 2, nz: 3, w: 2.2, d: .9 }); for (const x of [-3.6, 3.6]) for (const z of [3, 6, 9]) { d.box(x - .32, 0, z - .32, x + .32, 6.2, z + .32, 'block') } b.num(d, 'e', 6, 3.9, 3.4, k.no); b.paint(d, 'd', 0, 6, 5, 5, 'ring', 1); d.wild = 'inside'; b.W.link(g, d.slot('s', 0, 0, { trim: 0, kind: 'arch' })); const L = [c.slot('s', -2.5, 0), d.slot('n', 0, 0)]; if (k.deg > 2) L.push(c.slot('e', 6.6, 0)); return L
  },
  /** две трубы в одной стене: короткая снаружи — длинная внутри, и наоборот */
  tun(b, k) {
    const c = b.cell('две трубы').shell(-5, 0, 0, 5, 3.8, 15, { band: [[1.1, 'band']] }); for (const [x, z] of [[-2.5, 1.9], [2.5, 1.8], [-2.5, 5.3], [-2.5, 9.7], [-2.5, 13.1], [2.5, 13.2]]) c.panel(x, z, 1.5, .62); b.num(c, 'w', 1.9, 2.3, 1.7, k.no); const blk = (x0, x1, z0, z1, m) => { const x = (x0 + x1) / 2; c.box(x0, 0, z0, x - .8, 3.8, z1, m); c.box(x + .8, 0, z0, x1, 3.8, z1, m); c.box(x - .8, 2.5, z0, x + .8, 3.8, z1, m); return [c.free([x, 0, z0 + .2], 4), c.free([x, 0, z1 - .2], 5)] };
    // слева стенка толщиной метр, внутри 18 м; справа блок в восемь метров, внутри полтора
    const A = blk(-5, 0, 7, 8, 'block'), B = blk(0, 5, 3.6, 11.4, 'block'), p = b.cell('длинная труба').shell(-.8, 0, 0, .8, 2.5, 17, { f: 'dark', w: 'block', c: 'block' }), q = b.cell('короткая труба').shell(-.8, 0, 0, .8, 2.5, 1.2, { f: 'acc', w: 'acc', c: 'acc' }); for (let z = 1.5; z < 17; z += 3.5) p.lamp(-.5, 2.45, z - .11, .5, 2.5, z + .11, 0); q.lamp(-.5, 2.46, .5, .5, 2.5, .7, 0); p.wild = q.wild = 'tunn'; const o = { kind: 'open', trim: 0 }; b.W.link(A[0], p.slot('s', 0, 0, o)); b.W.link(A[1], p.slot('n', 0, 0, o)); b.W.link(B[0], q.slot('s', 0, 0, o)); b.W.link(B[1], q.slot('n', 0, 0, o)); b.paint(c, 'd', -2.5, 5.6, 1.3, 1.3, 'arrow', 1); b.paint(c, 'd', 2.5, 2.2, 1.3, 1.3, 'arrow', 1); return [c.slot('s', 0, 0), c.slot('n', 0, 0)]
  }
};
function deco(b, c, k) { const l = c.b[5]; b.strip(c, 'w', 1.18, .14, 1); b.strip(c, 'e', 1.18, .14, 1); b.num(c, b.R.ch(.5) ? 'e' : 'w', l * .5, 2.05, 1.3, k.no); b.paint(c, 'd', 0, l * .5, 1.3, 1.9, 'arrow', 1, { rot: b.R.ch(.5) ? 2 : 0 }) }

/** большой зал с лифтом: сюда возвращаются отовсюду */
function hall(b, deg, need, T) {
  const c = b.cell('Зал').shell(-9, 0, 0, 9, 6.4, 16, { band: [[1.15, 'band']] }), open = b.th.sky && b.th.sky.c && b.th.sky.c[0] > .5; if (open) { c.o.c = null; c.box(-9.15, 6.4, 0, -4.2, 6.7, 16, 'ceil'); c.box(4.2, 6.4, 0, 9.15, 6.7, 16, 'ceil'); c.box(-4.2, 6.4, 0, 4.2, 6.7, 2.6, 'ceil'); c.box(-4.2, 6.4, 12.6, 4.2, 6.7, 16, 'ceil'); b.glass(c, -4.2, 6.42, 2.6, 4.2, 6.5, 12.6); for (const x of [-6.6, 6.6]) for (const z of [4, 8, 12]) c.lamp(x - .8, 6.34, z - .32, x + .8, 6.4, z + .32, 0) } else b.lit(c, { nx: 3, nz: 4, w: 1.9, d: .8 });
  for (const x of [-4.2, 4.2]) for (const z of [3, 8, 13]) c.box(x - .38, 0, z - .38, x + .38, 6.4, z + .38, 'block'); [-8.9, 8.35].forEach((x, i) => deg > 6 + i ? c.box(x, 0, 4.5, x + .55, .46, 6.5, 'bench') : c.box(x, 0, 6.6, x + .55, .46, 9.4, 'bench')); // скамейка не должна стоять поперёк седьмой и восьмой двери
  b.paint(c, 'd', 0, 8, 7, 7, 'ringt', 1); b.paint(c, 'd', 0, 8, 3.6, 3.6, 'arrow', 1); b.paint(c, 'w', 8, 4.1, 3.4, 3.4, 'run', 0); b.paint(c, 'e', 8, 4.1, 3.4, 3.4, 'run', 0, { fl: 1 }); b.num(c, 's', 6, 4, 2.6, T + 1);
  const P = [['w', 3], ['e', 3], ['w', 13], ['e', 13], ['s', -6.5], ['s', 6.5], ['w', 8], ['e', 8]].slice(0, deg), S = P.map(([f, a]) => c.slot(f, a, 0)); c.hall = 1;
  const lf = b.cell('Лифт').shell(-1.7, 0, 0, 1.7, 2.9, 3.2, { w: 'metal', c: 'metal', f: 'dark' }); lf.lamp(-.75, 2.85, 1.15, .75, 2.9, 2.05, 0); const a = c.slot('n', 0, 0, { w: 2, h: 2.5, trim: 'acc2' }), z = lf.slot('s', 0, 0, { w: 2, h: 2.5, trim: 0 }); b.W.link(a, z); const d = b.door(a, z, { lock: 1, lift: 1, col: 'metal' }), back = c.slot('n', 6.2, 0, { trim: 'acc2' }); lf.sign([0, 1.75, 3.185], 5, 'liftin', 1.5, .75);
  c.sign([6.2, 2.9, 15.98], 5, 'exitback', 1.5, .42, { em: .9 }); c.sign([0, 3.02, 15.98], 5, 'lift', 2.2, .62, { em: .9 }); b.ent('brd', c, { p: [0, 4.5, 15.95], n: 5, k2: need, v: [0] }); c.sign([-5.6, 1.9, 15.97], 5, 'plan', 2.5, 1.7, { fr: 1 }); const q = b.plaque(c, [0, .12, 0], 4, { w: 4.4, n4: 1 }); c.sign([0, 2.75, .02], 4, 'start', 3.2, .5, { em: .9 });
  return { c, S, lf, back, plq: q, lift: d }
}

/** ярус целиком. t — номер яруса, picks — какие камеры, need — сколько знаков нужно */
export function makeTier({ t, seed, N, picks, need, wild = 1 }) {
  const th = THEMES[ORDER[t]], R = new RNG(hash('still' + seed + ':' + t)), W = new World, b = new Bld(W, th, R, N, t); W.t = t; W.th = th; W.seed = seed; W.N = N; W.need = need; W.kind = 'tier'; const nums = R.mix(Array.from({ length: 89 }, (_, i) => i + 10)), gl = R.mix(['dot', 'ring', 'tri', 'eye', 'chev', 'loop', 'hand', 'cross', 'here', 'half']); let ni = 0; const kk = deg => ({ no: nums[ni % nums.length], g: gl[ni++ % gl.length], deg });
  // граф: зал, цепочки к камерам, дикие петли обратно в зал и поперечные связи
  const C = picks.length, loops = Math.min(t ? 1 + R.i(2) : 1, (8 - C) >> 1), deg = C + loops * 2, H = hall(b, deg, need, t); W.hall = H.c; W.lift = H.lf; W.H = H; const mid = [], edges = [], use = R.mix(H.S), add = (d, sp) => { const o = { d, sp, used: 0 }; mid.push(o); return o }, hl = n => ({ slot: n });
  const ch = picks.map((k, i) => { const o = { i, k, e: {}, s: {}, cells: [], done: 0 }; b.ch = o; const n0 = W.cells.length; b.R = R.fork(100 + i); AN[k].build(b, o); for (let j = n0; j < W.cells.length; j++) { W.cells[j].ch = o; o.cells.push(j) } b.ch = null; b.R = R; W.ch.push(o); return o });
  const chain = [1, 1, 2, 2, 2][t]; let ui = 0; for (const o of ch) { let prev = use[ui++]; const n = chain + (R.ch(.35) ? 1 : 0); for (let j = 0; j < n; j++) { const m = add(2); edges.push([prev, m]); prev = m } edges.push([prev, o.in]) } for (let l = 0; l < loops; l++) { const m = add(2), x = add(2); edges.push([use[ui++], m], [m, x], [x, use[ui++] || use[0]]) }
  // лишние двери: ответвления между случайными переходами
  const ex = [1, 2, 3, 3, 4][t], pool = R.mix(mid); for (let i = 0; i + 1 < pool.length && i < ex * 2; i += 2) { pool[i].d++; pool[i + 1].d++; edges.push([pool[i], pool[i + 1]]) }
  let sp = R.mix(['kio', 'tun', ...(t > 1 ? ['kio', 'tun'] : [])]); for (const m of R.mix(mid)) { const k = kk(m.d); let f; if (m.d === 2 && sp.length && R.ch(.55)) f = sp.shift(); else if (m.d === 2) f = R.pick(['cor', 'cor', 'ell', 'ell', 'sta', 'yard']); else if (m.d === 3) f = sp[0] === 'kio' && R.ch(.5) ? sp.shift() : 'tee'; else f = 'roo'; const n0 = W.cells.length, S = R.mix(CONN[f](b, k)); m.S = S; m.f = f; for (let j = n0; j < W.cells.length; j++) { W.cells[j].con = 1; W.cells[j].no = k.no } }
  W.soft = []; for (const [x, y] of edges) { const p = x.S ? x.S[x.used++] : x, q = y.S ? y.S[y.used++] : y; W.link(p, q); const two = x.S && y.S; if (R.ch(two ? .55 : .8)) b.door(p, q, { col: 'trim' }); if (two) W.soft.push([p.id, q.id]) }
  // дикие: вход в зал по потолку и окно, в котором видно, откуда ты пришёл
  if (t && wild) { const B = H.c, u = B.slot('e', 5.5, 6.4, { u: 3, kind: 'arch' }), v = B.slot('w', 10.5, 6.4, { u: 3, kind: 'arch' }); const m = CONN[R.pick(['ell', 'cor'])](b, kk(2)), n = CONN.ell(b, kk(2)); for (const s of [...m, ...n]) { const c = W.cells[s.c]; c.con = 1; c.wild = 'flip' } W.link(u, m[0]); W.link(v, n[0]); W.link(m[1], n[1]); u.wild = v.wild = 'flip'; const w = R.pick(ch).V; w.flipIn = 1 }
  // запасные выходы из камер ведут в зал, дверь открывается со знаком
  for (const o of ch) { o.out.to = H.back.id; const d = b.ent('door', W.cells[o.out.c], { s: [o.out.id, o.out.id], p: o.out.p.slice(), o: 0, v: [1], col: 'acc2', ex: 1 }); W.dyn[o.out.c].pop(); o.out.dr = d.id; d.ch = o.i; o.door = d } H.back.to = ch[0].out.id; W.bd = b.ent('door', H.c, { s: [H.back.id, H.back.id], p: H.back.p.slice(), o: 0, v: [1], col: 'acc2', ex: 1 }); W.dyn[H.c.i].pop(); H.back.dr = W.bd.id;
  for (const e of W.ents) if (e.k === 'sgn' && e.ch != null) e.ic = ch[e.ch].k; W.finish(); W.plqs = W.ents.filter(e => e.k === 'plq'); W.start = H.plq; return W
}

/** прихожая: здесь собираются игроки и пробуют первую невозможную комнату */
export function makeLobby(N = 1) {
  const th = THEMES.hall, R = new RNG(77), W = new World, b = new Bld(W, th, R, N, 0); W.t = 0; W.th = th; W.kind = 'lobby'; W.N = N; W.need = 0;
  const c = b.cell('Прихожая').shell(-6, 0, 0, 6, 4.8, 11, { c: null, band: [[1.15, 'band']] }); c.hall = 1; c.box(-6.15, 4.8, 0, 6.15, 5.05, 3, 'ceil'); c.box(-6.15, 4.8, 8.2, 6.15, 5.05, 11.15, 'ceil'); c.box(-6.15, 4.8, 3, -3, 5.05, 8.2, 'ceil'); c.box(3, 4.8, 3, 6.15, 5.05, 8.2, 'ceil'); for (const x of [-3.9, 3.9]) for (const z of [1.5, 9.6]) c.lamp(x - .8, 4.75, z - .3, x + .8, 4.8, z + .3, 0);
  b.paint(c, 'd', 0, 5.6, 4.6, 4.6, 'ringt', 1); b.paint(c, 'd', 0, 5.6, 2.3, 2.3, 'arrow', 1); c.box(-5.95, 0, 3.2, -5.4, .46, 5.4, 'bench'); b.paint(c, 'e', 8.6, 2.9, 2.4, 2.4, 'run', 0, { fl: 1 }); const q = b.plaque(c, [0, .12, 0], 4, { w: 4.4, n4: 1 }); c.sign([0, 2.75, .02], 4, 'start', 3.2, .5, { em: .9 });
  // коридор, который возвращает сюда же с другой стороны
  const k = b.cell('коридор').shell(-1.6, 0, 0, 1.6, 3.1, 9, { band: [[1.1, 'band']] }); b.lit(k, { nx: 1, w: 1.3 }); deco(b, k, { no: 0 }); k.wild = 'circ'; W.link(c.slot('e', 4.4, 0), k.slot('s', 0, 0)); W.link(k.slot('n', 0, 0), c.slot('w', 7.4, 0));
  const lf = b.cell('Лифт').shell(-1.7, 0, 0, 1.7, 2.9, 3.2, { w: 'metal', c: 'metal', f: 'dark' }); lf.lamp(-.75, 2.85, 1.15, .75, 2.9, 2.05, 0); const a = c.slot('n', 0, 0, { w: 2, h: 2.5, trim: 'acc2' }), z = lf.slot('s', 0, 0, { w: 2, h: 2.5, trim: 0 }); W.link(a, z); const d = b.door(a, z, { lift: 1, col: 'metal' }); c.sign([0, 3.02, 10.98], 5, 'lift', 2.2, .62, { em: .9 }); lf.sign([0, 1.75, 3.185], 5, 'liftin', 1.5, .75); c.sign([3.9, 1.9, 10.97], 5, 'rules', 1.5, 1.9, { fr: 1 }); b.ent('mir', c, { p: [-3.9, .25, 10.95], n: 5, w: 2.4, h: 2.3 });
  W.hall = c; W.lift = lf; W.H = { c, lf, plq: q, lift: d, back: null }; W.finish(); W.plqs = [q]; W.start = q; W.soft = []; return W
}
/** настоящий выход: поле под открытым небом и дверь, которая ведёт обратно в прихожую */
export function makeExit() {
  const th = { ...THEMES.hall, id: 'exit', n: 'Выход', fog: ['#c4dbe8', .0058, 1.05], sky: { a: [.13, .36, .86], b: [.72, .9, 1.06], d: [-.5, .47, .6], c: [3.3, 2.75, 1.95], st: 2 }, m: { ...THEMES.hall.m, grass: { l: 'carp', c: '#4f7a2c', r: 1 }, stone: { l: 'conc', c: '#858a80', r: 1 } }, am: 'field', step: 'rubber' }, W = new World, b = new Bld(W, th, new RNG(11), 1, 0); W.t = 5; W.th = th; W.kind = 'exit'; W.need = 0;
  const lf = b.cell('Лифт').shell(-1.7, 0, 0, 1.7, 2.9, 3.2, { w: 'metal', c: 'metal', f: 'dark' }); lf.lamp(-.75, 2.85, 1.15, .75, 2.9, 2.05, 0); const k = b.cell('последний коридор').shell(-2, 0, 0, 2, 3.4, 22, { band: [[1.15, 'band']] }); b.lit(k, { nx: 1, nz: 5, w: 1.9 }); b.paint(k, 'd', 0, 6, 1.7, 2.6, 'arrow', 1); b.paint(k, 'd', 0, 14, 1.7, 2.6, 'arrow', 1); b.paint(k, 'e', 9, 2.2, 1.6, 1.6, 'run', 0, { fl: 1 }); k.sign([0, 3.02, 21.97], 5, 'exit1', 1.9, .36, { em: 1.1 }); const a = lf.slot('n', 0, 0, { trim: 0 }), z = k.slot('s', 0, 0); b.door(a, z, {}); W.link(a, z);
  const f = b.cell('поле').shell(-28, 0, -3, 28, 14, 58, { f: 'grass', w: null, c: null, hf: 1 }); f.nolum = 1; for (const q of [[-28, 0, -3, -27, 14, 58], [27, 0, -3, 28, 14, 58], [-28, 0, 57, 28, 14, 58], [-28, 0, -3, 28, 14, -2]]) f.box(...q, 'wall', { dr: 0, oc: 0, clr: 1 }); f.box(-3, 0, 1.2, -.95, 3.4, 1.6, 'stone'); f.box(.95, 0, 1.2, 3, 3.4, 1.6, 'stone'); f.box(-.95, 2.65, 1.2, .95, 3.4, 1.6, 'stone'); f.box(-3.5, 0, .9, 3.5, .03, 2.1, 'stone'); const x = k.slot('n', 0, 0, { w: 1.9, h: 2.65 }), y = f.free([0, .0, 1.4], 5, { w: 1.9, h: 2.65 }); W.link(x, y); b.door(x, y, { ex: 1, col: 'acc2' }); f.sign([0, 3.02, 1.615], 4, 'exit1', 1.9, .36, { em: .3 });
  f.prop('tree', { p: [-7.4, 0, 17.5], sc: 2.5, n: 2600, ls: .05, col: '#547523' }); f.prop('tree', { p: [13, 0, 33], sc: 3.1, n: 2600, ls: .048, col: '#5f7d26' }); f.prop('tree', { p: [-16, 0, 40], sc: 2.7, n: 2600, ls: .05, col: '#4f6e22' }); f.prop('meadow', { trees: [[-7.4, 5.9, 17.5, 2.7], [13, 7.3, 33, 3.3], [-16, 6.3, 40, 2.9]], cuts: [[0, 1.5, 3.5, .62], [5, 24.2, 2.9, .5], [-6.4, 19.9, 1.25, .36]], fence: [-27, -2, 27, 57] }); f.box(-7.6, .36, 19.65, -5.2, .46, 20.15, 'bench'); f.box(-7.4, 0, 19.75, -7.25, .36, 20.05, 'metal'); f.box(-5.55, 0, 19.75, -5.4, .36, 20.05, 'metal'); f.box(2.6, 0, 24, 4.1, 2.9, 24.4, 'stone'); f.box(5.9, 0, 24, 7.4, 2.9, 24.4, 'stone'); f.box(4.1, 2.55, 24, 5.9, 2.9, 24.4, 'stone'); f.box(2.3, 0, 23.75, 7.7, .03, 24.65, 'stone'); f.sign([5, 2.72, 23.985], 5, 'start', 2, .32, { em: .4 }); const g = f.free([5, 0, 24.2], 4, { w: 1.8, h: 2.55 });
  const c = b.cell('Прихожая').shell(-6, 0, 0, 6, 4.4, 11, { band: [[1.15, 'band']] }); b.lit(c, { nx: 2, nz: 2 }); b.paint(c, 'd', 0, 5.6, 4.6, 4.6, 'ringt', 1); b.paint(c, 'd', 0, 5.6, 2.3, 2.3, 'arrow', 1); const h = c.slot('s', 0, 0, { w: 1.8, h: 2.55, kind: 'arch' }); W.link(g, h); c.end = 1; const q = b.plaque(lf, [0, .12, .02], 4, { w: 2.6, n4: 1 }); W.hall = lf; W.lift = c; W.H = { c: lf, lf: c, plq: q, lift: b.ent('door', lf, { s: [], p: [0, 0, 0], o: 0, v: [1] }), back: null }; W.finish(); W.plqs = [q]; W.start = q; W.soft = []; return W
}
/** коридор главного меню: петля, в которой впереди видно собственную спину */
export function makeMenu() { const th = THEMES.hall, W = new World, b = new Bld(W, th, new RNG(5), 1, 0); W.kind = 'menu'; W.th = th; const c = b.cell('петля').shell(-2.2, 0, 0, 2.2, 3.4, 18, { band: [[1.15, 'band']] }); b.lit(c, { nx: 1, nz: 4, w: 1.9, d: .7 }); b.strip(c, 'w', 1.24, .16, 1); b.strip(c, 'e', 1.24, .16, 1); b.paint(c, 'w', 5, 2.3, 1.5, 1.5, 'run', 0); b.paint(c, 'e', 13.5, 2.3, 1.5, 1.5, 'run', 0, { fl: 1 }); b.paint(c, 'd', 0, 9, 1.7, 2.6, 'arrow', 1); const o = { w: 4.4, h: 3.4, kind: 'open' }; W.link(c.slot('n', 0, 0, o), c.slot('s', 0, 0, o)); W.finish(); W.soft = []; W.plqs = []; return W }

/** какие камеры достанутся ярусу: разные виды, опасность по ярусу, без повторов за поход */
export function choose(t, N, seed, used, known) {
  const R = new RNG(hash('pick' + seed + ':' + t)), n = [3, 4, 4, 4, 5][t], ok = Object.keys(AN).filter(k => { const a = AN[k]; return !a.wild && a.dg <= [1, 2, 3, 3, 3][t] && a.dg >= [1, 1, 1, 2, 1][t] && N >= (a.min || 1) && !used.includes(k) }); if (!t && !Object.keys(known || {}).length) return ['petl', 'bridge', 'back'];
  const fav = k => (AN[k].fav === ORDER[t] ? 2 : 0) + (known && known[k] ? 0 : 1) + R.f() * 1.6, out = [], cat = {}; for (const k of ok.sort((a, b) => 0).map(k => [fav(k), k]).sort((a, b) => b[0] - a[0]).map(x => x[1])) { const g = AN[k].g; if ((cat[g] || 0) >= 2) continue; cat[g] = (cat[g] || 0) + 1; out.push(k); if (out.length >= n) break } for (const k of ok) { if (out.length >= n) break; if (!out.includes(k)) out.push(k) } return R.mix(out)
}
export const NEED = [2, 3, 3, 3, 4];
