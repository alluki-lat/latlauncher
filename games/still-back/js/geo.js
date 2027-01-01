// Still back — комнаты-ячейки и проёмы между ними. Общих координат у лабиринта нет: каждая комната живёт в своих, а связывают их переходы
import { AX, cross, hop } from './m.js?v=1';
export const T = .15; // половина толщины стены: вторая половина принадлежит комнате за проёмом
const FACE = { e: [0, 1], w: [0, -1], u: [1, 1], d: [1, -1], n: [2, 1], s: [2, -1] }, UA = [2, 0, 0], VA = [1, 2, 1];
export const faceAx = (na, sg) => na * 2 + (sg > 0 ? 0 : 1);

export class World {
  constructor() { this.cells = []; this.slots = []; this.ents = []; this.ch = []; this.dyn = []; this.v = 0 }
  cell(n, th) { const c = new Cell(this, n, th); return c }
  /** связать два проёма. one — только в одну сторону */
  link(a, b, one) { a.to = b.id; if (!one) b.to = a.id; this.v++; return a }
  /** переход a → b с запоминанием матрицы */
  T(a, b) { const k = b.id; if (!a.tm) a.tm = new Map; let m = a.tm.get(k); if (!m) { m = hop(a, b); a.tm.set(k, m) } return m }
  ent(k, c, o) { const e = { id: this.ents.length, k, c: c.i, v: [], ...o }; this.ents.push(e); (this.dyn[c.i] = this.dyn[c.i] || []).push(e); return e }
  finish() { for (const c of this.cells) if (!c.fin) c.finish(); return this }
}

export class Cell {
  constructor(w, n, th) { this.w = w; this.i = w.cells.length; w.cells.push(this); w.dyn[this.i] = []; this.n = n; this.th = th; this.b = null; this.bx = []; this.sl = []; this.dc = []; this.sg = []; this.pr = []; this.sb = []; this.ch = null; this.amb = 1 }
  /** внутренний объём комнаты. o: f пол, c потолок (null — небо), w стены, band [[до высоты, материал], …] снизу вверх */
  shell(x0, y0, z0, x1, y1, z1, o = {}) { this.b = [x0, y0, z0, x1, y1, z1]; this.o = { f: 'floor', c: 'ceil', w: 'wall', ...o }; return this }
  /** проём. kind: door — с наличником, arch — без двери, open — во всю стену без толщины, win — окно, сквозь него не пройти. f — сторона комнаты, (a, b) — точка низа по осям стены: вдоль и вверх; для пола и потолка это x и z центра */
  slot(f, a, b, o = {}) {
    const [na, sg] = FACE[f], B = this.b, n = AX[faceAx(na, sg)], s = o.s || 1, w = o.w || 1.6, h = o.h || 2.5, t = o.kind === 'open' ? 0 : T, pl = sg > 0 ? B[na + 3] + t : B[na] - t; let u = o.u == null ? (na === 1 ? 4 : 2) : o.u, p;
    if (na === 1) { p = [a, pl, b]; const U = AX[u]; p[0] -= U[0] * h * s / 2; p[2] -= U[2] * h * s / 2 } else { p = [0, b, 0]; p[na] = pl; p[UA[na]] = a }
    const sl = { kind: 'door', ...o, id: this.w.slots.length, c: this.i, f, p, n, u: AX[u], ui: u, w, h, s, to: -1, alt: null, dr: -1 }; sl.r = cross(n, sl.u); this.w.slots.push(sl); this.sl.push(sl); return sl
  }
  /** проём посреди комнаты: p — низ по центру, n — ось наружу (куда выходят). Толщу вокруг строит тот, кто ставит */
  free(p, n, o = {}) { const u = o.u == null ? 2 : o.u, sl = { kind: 'free', ...o, id: this.w.slots.length, c: this.i, f: null, p: p.slice(), n: AX[n], u: AX[u], ui: u, w: o.w || 1.6, h: o.h || 2.5, s: o.s || 1, to: -1, alt: null, dr: -1 }; sl.r = cross(sl.n, sl.u); this.w.slots.push(sl); this.sl.push(sl); return sl }
  box(x0, y0, z0, x1, y1, z1, m = 'wall', o = {}) { const b = { a: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], b: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], m, sd: 1, dr: 1, oc: 1, em: 0, ...o }; this.bx.push(b); return b }
  /** светящаяся коробка: и лампа на вид, и источник при запекании */
  lamp(x0, y0, z0, x1, y1, z1, em, m = 'lamp', o = {}) { return this.box(x0, y0, z0, x1, y1, z1, m, { em, sd: 0, ...o }) }
  /** потолочная панель */
  panel(x, z, w, d, em, m) { const y = this.b[4]; this.lamp(x - w / 2, y - .05, z - d / 2, x + w / 2, y, z + d / 2, em, m); return this }
  /** лестница из n ступеней вдоль оси: dir 'n','s','e','w' — куда поднимаемся */
  stairs(x0, z0, x1, z1, y0, y1, dir, n, m = 'step', o = {}) { const ax = dir === 'n' || dir === 's' ? 2 : 0, up = dir === 'n' || dir === 'e'; for (let i = 0; i < n; i++) { const k0 = i / n, y = y0 + (y1 - y0) * (i + 1) / n, a = [x0, o.base == null ? y0 : o.base, z0], b = [x1, y, z1], lo = ax ? z0 : x0, hi = ax ? z1 : x1, L = (hi - lo) / n; if (up) a[ax] = lo + (hi - lo) * k0; else { a[ax] = lo + L * (n - 1 - i); } b[ax] = a[ax] + L; if (o.solid) { if (up) b[ax] = hi; else a[ax] = lo } this.box(...a, ...b, m, o) } return this }
  /** краска на плоскости: грань стены f или произвольная плоскость {na, sg, pl}. g — фигура из трафаретов */
  paint(f, a, b, w, h, g, col, o = {}) { let q; if (typeof f === 'string') { const [na, sg] = FACE[f]; q = { na, sg: -sg, pl: sg > 0 ? this.b[na + 3] : this.b[na] } } else q = f; this.dc.push({ ...q, a, b, w, h, g, col, rot: 0, ...o }); return this }
  /** табличка или плакат: прямоугольник с картинкой из атласа */
  sign(p, n, id, w, h, o = {}) { this.sg.push({ p, n, u: 2, id, w, h, ...o }); return this }
  prop(k, o) { this.pr.push({ k, ...o }); return this }
  mid() { const b = this.b; return [(b[0] + b[3]) / 2, b[1], (b[2] + b[5]) / 2] }

  /** собрать стены с проёмами, косяки и невидимые направляющие за проёмами */
  finish() {
    this.fin = 1; const B = this.b, o = this.o;
    // в тёмных ярусах плинтус светится: по нему читается форма комнаты
    if (this.th.lum && !this.nolum) for (const f of ['n', 's', 'e', 'w']) { const ax = f === 'n' || f === 's' ? 0 : 2; if (o.c !== undefined) { this.paint(f, (B[ax] + B[ax + 3]) / 2, (B[1] < -1 ? 0 : B[1]) + .13, B[ax + 3] - B[ax], .07, 'rect', this.th.paint[0], { gl: 1 }); if (B[4] - B[1] < 7.5) this.paint(f, (B[ax] + B[ax + 3]) / 2, B[4] - .1, B[ax + 3] - B[ax], .035, 'rect', this.th.paint[0], { gl: 1 }) } }
    for (const f in FACE) {
      const [na, sg] = FACE[f], base = o[f === 'u' ? 'c' : f === 'd' ? 'f' : f] !== undefined ? o[f === 'u' ? 'c' : f === 'd' ? 'f' : f] : o.w; if (base === null) continue;
      const ua = UA[na], va = VA[na], pl = sg > 0 ? B[na + 3] : B[na], u0 = B[ua], u1 = B[ua + 3], v0 = B[va], v1 = B[va + 3], holes = this.sl.filter(s => s.f === f).map(s => { const c = this.open(s); return [c[0][ua], c[0][va], c[1][ua], c[1][va]] });
      const bands = na !== 1 && o.band ? o.band.map(q => [v0 + q[0], q[1]]).filter(q => q[0] < v1).concat([[v1, base]]) : [[v1, base]], cut = new Set([v0, v1]); for (const h of holes) { cut.add(Math.max(v0, h[1])); cut.add(Math.min(v1, h[3])) } for (const q of bands) cut.add(q[0]);
      const V = [...cut].filter(v => v >= v0 && v <= v1).sort((a, b) => a - b); let prev = [];
      for (let i = 0; i + 1 < V.length; i++) {
        const a = V[i], b = V[i + 1]; if (b - a < 1e-6) continue; const mid = (a + b) / 2, m = bands.find(q => mid < q[0])[1]; let L = [[u0, u1]]; for (const h of holes) if (mid > h[1] && mid < h[3]) L = L.flatMap(([p, q]) => h[2] <= p || h[0] >= q ? [[p, q]] : [[p, h[0]], [h[2], q]].filter(x => x[1] - x[0] > 1e-6));
        const cur = []; for (const [p, q] of L) { const k = prev.find(x => Math.abs(x.u0 - p) < 1e-6 && Math.abs(x.u1 - q) < 1e-6 && x.m === m); if (k) { k.v1 = b; cur.push(k) } else cur.push({ u0: p, u1: q, v0: a, v1: b, m, nw: 1 }) } for (const x of cur) if (x.nw) { delete x.nw; (this._r = this._r || []).push([na, sg, pl, x, f]) } prev = cur
      }
    }
    for (const [na, sg, pl, x, f] of this._r || []) { const a = [0, 0, 0], b = [0, 0, 0]; a[na] = sg > 0 ? pl : pl - T; b[na] = sg > 0 ? pl + T : pl; a[UA[na]] = x.u0; b[UA[na]] = x.u1; a[VA[na]] = x.v0; b[VA[na]] = x.v1; this.bx.push({ a, b, m: x.m, sd: 1, dr: f === 'd' && this.o.hf ? 0 : 1, oc: 1, em: 0, wall: f }) } delete this._r;
    for (const s of this.sl) {
      const W = s.w * s.s / 2, H = s.h * s.s, E = .9 * s.s, t = .3, rng = (r0, r1, v0, v1, n0, n1) => { const p = [0, 1, 2].map(i => s.p[i] + s.r[i] * r0 + s.u[i] * v0 + s.n[i] * n0), q = [0, 1, 2].map(i => s.p[i] + s.r[i] * r1 + s.u[i] * v1 + s.n[i] * n1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2])] };
      s.rng = rng; s.ext = [rng(-W - t, W + t, -t, 0, 0, E), rng(-W - t, W + t, H, H + t, 0, E), rng(-W - t, -W, 0, H, 0, E), rng(W, W + t, 0, H, 0, E)]; s.plug = rng(-W, W, 0, H, -.05 * s.s, .05 * s.s); s.hole = this.open(s);
      // порог: пол в толще стены
      if (s.f && s.kind !== 'open' && s.kind !== 'pool') { const k = s.u.findIndex(v => v), e = s.u[k] > 0 ? B[k] : B[k + 3]; if (Math.abs(s.p[k] - e) < 1e-3) this.box(...rng(-W, W, -.15, 0, -T, 0), s.sill || (s.ui === 2 ? 'floor' : 'trim'), {}) }
      if (s.kind === 'door' || s.kind === 'arch') { const k = s.s, m = s.trim || 'trim', w = (s.tw || .1) * k, d = .035 * k; if (s.trim !== 0) for (const r of [rng(-W - w, -W, 0, H + w, -T - d, -T), rng(W, W + w, 0, H + w, -T - d, -T), rng(-W, W, H, H + w, -T - d, -T)]) this.box(...r, m, { sd: 0 }) }
    }
  }
  /** объём проёма в толще стены */
  open(s) { const W = s.w * s.s / 2, H = s.h * s.s, a = [0, 0, 0], b = [0, 0, 0]; for (let i = 0; i < 3; i++) { const c = [s.p[i] - s.r[i] * W, s.p[i] + s.r[i] * W, s.p[i] - s.r[i] * W + s.u[i] * H, s.p[i] + s.r[i] * W + s.u[i] * H], lo = Math.min(...c), hi = Math.max(...c), t = s.kind === 'open' ? 0 : T; a[i] = lo - (s.n[i] > 0 ? t : 0); b[i] = hi + (s.n[i] < 0 ? t : 0) } return [a, b] }
  /** свободная ли это точка комнаты */
  air(p) { const B = this.b, e = 1e-4; if (p[0] > B[0] - e && p[1] > B[1] - e && p[2] > B[2] - e && p[0] < B[3] + e && p[1] < B[4] + e && p[2] < B[5] + e) return true; for (const s of this.sl) { if (!s.f) continue; const h = s.hole; if (p[0] > h[0][0] - e && p[1] > h[0][1] - e && p[2] > h[0][2] - e && p[0] < h[1][0] + e && p[1] < h[1][1] + e && p[2] < h[1][2] + e) return true } return false }
}

/** видимые грани коробок: [номер коробки, ось 0..5]. Грань прячем, если она вся упирается в другую коробку или наружу */
export function faces(c) {
  const out = []; c.bx.forEach((B, i) => {
    if (!B.dr) return; for (let k = 0; k < 6; k++) {
      const na = k >> 1, sg = k & 1 ? -1 : 1, ua = UA[na], va = VA[na]; let ok = 0; for (const s of [.5, .04, .96, .28, .72]) { for (const t of [.5, .04, .96, .28, .72]) { const p = [0, 0, 0]; p[na] = (sg > 0 ? B.b[na] : B.a[na]) + sg * .006; p[ua] = B.a[ua] + (B.b[ua] - B.a[ua]) * s; p[va] = B.a[va] + (B.b[va] - B.a[va]) * t; if (!c.air(p)) continue; let hid = 0; for (let j = 0; j < c.bx.length; j++) { const q = c.bx[j]; if (j === i || !q.dr || q.gh) continue; if (p[0] > q.a[0] && p[1] > q.a[1] && p[2] > q.a[2] && p[0] < q.b[0] && p[1] < q.b[1] && p[2] < q.b[2]) { hid = 1; break } } if (!hid) { ok = 1; break } } if (ok) break } if (ok) out.push([i, k])
    }
  }); return out
}
/** у каких сторон грани есть настоящее ребро, а не стык двух коробок в одной плоскости: [u0, u1, v0, v1] */
export function edges(c, i, k) {
  const B = c.bx[i], na = k >> 1, sg = k & 1 ? -1 : 1, ua = UA[na], va = VA[na], pl = sg > 0 ? B.b[na] : B.a[na], inb = p => c.bx.some((q, j) => j !== i && q.dr && !q.gh && p[0] > q.a[0] && p[1] > q.a[1] && p[2] > q.a[2] && p[0] < q.b[0] && p[1] < q.b[1] && p[2] < q.b[2]);
  return [[ua, B.a, -1], [ua, B.b, 1], [va, B.a, -1], [va, B.b, 1]].map(([ax, e, d]) => { const o = ax === ua ? va : ua; let n = 0; for (const t of [.2, .5, .8]) { const p = [0, 0, 0]; p[ax] = e[ax] + d * .012; p[o] = B.a[o] + (B.b[o] - B.a[o]) * t; const q = p.slice(); p[na] = pl - sg * .006; q[na] = pl + sg * .006; if (inb(p) && !inb(q)) n++ } return n < 2 ? 1 : 0 })
}
export { UA, VA, FACE };
