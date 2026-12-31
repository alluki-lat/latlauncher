// Project Greenhouse — планета-шар: икосфера, рельеф, 12 участков, залежи, декор.
// Без браузера. Всё считается из зерна (seed), поэтому у хоста и гостей планета одинаковая.
import { BIO, PLANETS } from './data.js?v=2';

export const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
/** поворот вектора v вокруг единичной оси k на угол a */
export const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d] };
/** касательный единичный вектор: проекция v на плоскость с нормалью n */
export const tang = (v, n) => { const d = dot(v, n), t = [v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d], l = len(t); if (l > 1e-6) return [t[0] / l, t[1] / l, t[2] / l]; return anyT(n) };
/** любой устойчивый касательный вектор (условный «север») */
export const anyT = n => { const a = Math.abs(n[1]) < .92 ? [0, 1, 0] : [1, 0, 0], d = dot(a, n); return norm([a[0] - n[0] * d, a[1] - n[1] * d, a[2] - n[2] * d]) };
/** шаг по большому кругу: из n в сторону касательной t на угол a */
export const step = (n, t, a) => { const c = Math.cos(a), s = Math.sin(a); return norm([n[0] * c + t[0] * s, n[1] * c + t[1] * s, n[2] * c + t[2] * s]) };
/** угол между единичными векторами (точный и на малых расстояниях) */
export const ang = (a, b) => 2 * Math.asin(Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2));

export function rng(s) { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const h01 = i => { let t = Math.imul(i ^ 0x9E3779B9, 0x85EBCA6B); t = Math.imul(t ^ t >>> 13, 0xC2B2AE35); return ((t ^ t >>> 16) >>> 0) / 4294967296 };

// ── шум Перлина ──
export class Noise {
  constructor(seed) { const r = rng(seed), p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0, t = p[i]; p[i] = p[j]; p[j] = t } this.p = new Uint8Array(512); for (let i = 0; i < 512; i++) this.p[i] = p[i & 255] }
  at(x, y, z) {
    const p = this.p, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const xi = X & 255, yi = Y & 255, zi = Z & 255;
    const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
    const g = (h, a, b, c) => { h &= 15; const s = h < 8 ? a : b, t = h < 4 ? b : h === 12 || h === 14 ? a : c; return ((h & 1) ? -s : s) + ((h & 2) ? -t : t) };
    const A = p[xi] + yi, AA = p[A] + zi, AB = p[A + 1] + zi, B = p[xi + 1] + yi, BA = p[B] + zi, BB = p[B + 1] + zi, L = (a, b, t) => a + (b - a) * t;
    return L(L(L(g(p[AA], x, y, z), g(p[BA], x - 1, y, z), u), L(g(p[AB], x, y - 1, z), g(p[BB], x - 1, y - 1, z), u), v), L(L(g(p[AA + 1], x, y, z - 1), g(p[BA + 1], x - 1, y, z - 1), u), L(g(p[AB + 1], x, y - 1, z - 1), g(p[BB + 1], x - 1, y - 1, z - 1), u), v), w)
  }
  fb(n, k, o, s = 0) { let v = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { v += a * this.at(n[0] * k + s, n[1] * k - s, n[2] * k + s * .5); t += a; a *= .5; k *= 2.03 } return v / t }
}

// ── икосфера: вершины уровня 5 — клетки озеленения (10 242), уровня 6 — вершины рельефа (40 962) ──
export const LC = 5, LF = 6;
let ICO = null;
export function ico() {
  if (ICO) return ICO;
  const V = [[0, 0, 1]], q = 1 / Math.sqrt(5), e = 2 / Math.sqrt(5); for (let k = 0; k < 5; k++) V.push([e * Math.cos(k * TAU / 5), e * Math.sin(k * TAU / 5), q]); for (let k = 0; k < 5; k++) V.push([e * Math.cos((k + .5) * TAU / 5), e * Math.sin((k + .5) * TAU / 5), -q]); V.push([0, 0, -1]);
  let F = []; for (let k = 0; k < 5; k++) { const n = (k + 1) % 5; F.push(0, 1 + k, 1 + n, 1 + k, 6 + k, 1 + n, 1 + n, 6 + k, 6 + n, 11, 6 + n, 6 + k) }
  const N = 10 * 4 ** LF + 2, P = new Float64Array(N * 3), pa = new Int32Array(N).fill(-1), pb = new Int32Array(N).fill(-1); V.forEach((v, i) => P.set(v, i * 3)); let n = 12; const lv = [Uint32Array.from(F)];
  for (let l = 1; l <= LF; l++) {
    const M = new Map, G = new Uint32Array(F.length * 4), md = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let i = M.get(k); if (i === undefined) { i = n++; M.set(k, i); let x = P[a * 3] + P[b * 3], y = P[a * 3 + 1] + P[b * 3 + 1], z = P[a * 3 + 2] + P[b * 3 + 2]; const s = 1 / Math.sqrt(x * x + y * y + z * z); P[i * 3] = x * s; P[i * 3 + 1] = y * s; P[i * 3 + 2] = z * s; pa[i] = a; pb[i] = b } return i };
    for (let i = 0, o = 0; i < F.length; i += 3) { const a = F[i], b = F[i + 1], c = F[i + 2], ab = md(a, b), bc = md(b, c), ca = md(c, a); G.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], o); o += 12 } F = G; lv.push(G)
  }
  const nc = 10 * 4 ** LC + 2, nb = new Int32Array(nc * 6).fill(-1), cn = new Uint8Array(nc), fc = lv[LC], put = (a, b) => { for (let i = 0; i < cn[a]; i++) if (nb[a * 6 + i] === b) return; nb[a * 6 + cn[a]++] = b }; for (let i = 0; i < fc.length; i += 3) { const a = fc[i], b = fc[i + 1], c = fc[i + 2]; put(a, b); put(a, c); put(b, a); put(b, c); put(c, a); put(c, b) }
  // середины рёбер у каждой клетки: чтобы обновлять зелень на рельефе точечно
  const em = new Int32Array(nc * 6).fill(-1), en = new Uint8Array(nc); for (let i = nc; i < N; i++) { const a = pa[i], b = pb[i]; em[a * 6 + en[a]++] = i; em[b * 6 + en[b]++] = i }
  return ICO = { P, N, nc, lv, nb, cn, pa, pb, em, en, fc: Array.from({ length: 20 }, (_, i) => { const f = lv[0], a = f[i * 3], b = f[i * 3 + 1], c = f[i * 3 + 2]; return norm([0, 1, 2].map(k => P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k])) }) }
}
/** номер треугольника уровня l, в который смотрит единичный вектор n */
export function locate(n, l) {
  const I = ico(), P = I.P, x = n[0], y = n[1], z = n[2]; let f = 0, m = -2; for (let i = 0; i < 20; i++) { const c = I.fc[i], d = c[0] * x + c[1] * y + c[2] * z; if (d > m) { m = d; f = i } }
  for (let k = 1; k <= l; k++) {
    const G = I.lv[k], o = f * 12, ab = G[o + 1] * 3, ca = G[o + 2] * 3, bc = G[o + 5] * 3, ax = P[ab], ay = P[ab + 1], az = P[ab + 2], bx = P[bc], by = P[bc + 1], bz = P[bc + 2], cx = P[ca], cy = P[ca + 1], cz = P[ca + 2]; f *= 4;
    if ((ay * cz - az * cy) * x + (az * cx - ax * cz) * y + (ax * cy - ay * cx) * z > 0) continue;
    if ((by * az - bz * ay) * x + (bz * ax - bx * az) * y + (bx * ay - by * ax) * z > 0) { f += 1; continue }
    if ((cy * bz - cz * by) * x + (cz * bx - cx * bz) * y + (cx * by - cy * bx) * z > 0) { f += 2; continue } f += 3
  } return f
}
const B_ = [0, 0, 0];
/** барицентрические веса направления n в треугольнике f уровня l */
export function bary(n, l, f) { const I = ico(), G = I.lv[l], P = I.P, a = G[f * 3] * 3, b = G[f * 3 + 1] * 3, c = G[f * 3 + 2] * 3, x = n[0], y = n[1], z = n[2], d = (p, q) => (P[p + 1] * P[q + 2] - P[p + 2] * P[q + 1]) * x + (P[p + 2] * P[q] - P[p] * P[q + 2]) * y + (P[p] * P[q + 1] - P[p + 1] * P[q]) * z; let u = d(b, c), v = d(c, a), w = d(a, b); const s = u + v + w || 1; B_[0] = u / s; B_[1] = v / s; B_[2] = w / s; return B_ }

// ── сетка препятствий: быстрый поиск того, что рядом ──
export class Grid {
  constructor(R, s = 6) { this.R = R; this.s = s; this.m = new Map }
  key(x, y, z) { return (x + 512) * 1048576 + (y + 512) * 1024 + z + 512 }
  each(n, r, f) { const R = this.R, s = this.s, x0 = Math.floor((n[0] * R - r) / s), x1 = Math.floor((n[0] * R + r) / s), y0 = Math.floor((n[1] * R - r) / s), y1 = Math.floor((n[1] * R + r) / s), z0 = Math.floor((n[2] * R - r) / s), z1 = Math.floor((n[2] * R + r) / s); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) f(this.key(x, y, z)) }
  add(o, r) { this.each(o.n, r + .9, k => { const l = this.m.get(k); if (l) l.push(o); else this.m.set(k, [o]) }) }
  del(o, r) { this.each(o.n, r + .9, k => { const l = this.m.get(k), i = l ? l.indexOf(o) : -1; if (i >= 0) l.splice(i, 1) }) }
  at(n) { const R = this.R, s = this.s; return this.m.get(this.key(Math.floor(n[0] * R / s), Math.floor(n[1] * R / s), Math.floor(n[2] * R / s))) || NONE }
}
const NONE = [];

export class Planet {
  /** cfg — запись из PLANETS, size 0..3 — размер под бригаду из 1..4 человек */
  constructor(id, seed, size) {
    const cfg = this.cfg = PLANETS[id], I = this.I = ico(); this.id = id; this.seed = seed; this.size = size; const R = this.R = cfg.R[size], N = this.N = new Noise(seed), r = rng(seed ^ 0x5f3759df); this.lotC = Array.from({ length: 12 }, (_, i) => [I.P[i * 3], I.P[i * 3 + 1], I.P[i * 3 + 2]]);
    // какому участку принадлежит клетка
    this.lot = new Uint8Array(I.nc); this.lotN = new Uint16Array(12); for (let i = 0; i < I.nc; i++) { let b = 0, m = -2; for (let k = 0; k < 12; k++) { const c = this.lotC[k], d = c[0] * I.P[i * 3] + c[1] * I.P[i * 3 + 1] + c[2] * I.P[i * 3 + 2]; if (d > m) { m = d; b = k } } this.lot[i] = b; this.lotN[b]++ }
    // какие земли на каком участке: рядом с базой всегда есть лёд, кости и рыжий камень
    const sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a }, near = sh(['rust', 'ice', 'bone', 'slag', 'crater']), far = sh(['rust', 'ice', 'bone', 'slag', 'crater']); this.bio = ['plain', ...near, ...far, 'slag'];
    // горячие зоны: одна близко, остальные дальше
    const nh = cfg.hot[size], hl = [1 + near.indexOf('slag'), 11, 6 + far.indexOf('slag'), 6 + far.indexOf('crater'), 1 + near.indexOf('crater'), 6 + far.indexOf('rust')]; this.hot = []; for (let i = 0; i < nh; i++) { const c = this.lotC[hl[i]], t = rot(anyT(c), c, r() * TAU); this.hot.push({ i, lot: hl[i], n: step(c, t, (i === 1 ? 2 : 4 + r() * 5) / R) }) }
    // кратеры
    this.cr = this.hot.map(h => ({ n: h.n, r: 10.5, d: 2.6, m: 1.3 })); const free = (n, d) => ang(n, this.lotC[0]) * R > 27 + d && this.cr.every(c => ang(c.n, n) * R > c.r + d * .8 + 3); const nc = Math.round(cfg.craters * (R / 56) ** 2); for (let i = 0, g = 0; i < nc && g < 900; g++) { const L = r() < .45 ? [1 + near.indexOf('crater'), 6 + far.indexOf('crater')][r() * 2 | 0] : r() * 12 | 0, c = this.lotC[L], n = step(c, rot(anyT(c), c, r() * TAU), Math.sqrt(r()) * .62), q = 3.6 + r() * r() * 8.5; if (!free(n, q)) continue; this.cr.push({ n, r: q, d: .8 + q * .26, m: .35 + q * .07 }); i++ }
    // высоты
    this.pad = step(this.lotC[0], rot(anyT(this.lotC[0]), this.lotC[0], -.62), 13.5 / R); this.H = new Float64Array(I.N); const base0 = this.raw(this.lotC[0]); this.hb = base0; const S = []; for (let i = 0; i < I.N; i++) { const h = this.raw([I.P[i * 3], I.P[i * 3 + 1], I.P[i * 3 + 2]]); this.H[i] = h; if (!(i % 7)) S.push(h) } S.sort((a, b) => a - b); this.wl = S[S.length * cfg.water | 0]; this.hb = Math.max(base0, this.wl + 1.7); this.hmin = S[0]; this.hmax = S[S.length - 1];
    for (let i = 0; i < I.N; i++) { const n = [I.P[i * 3], I.P[i * 3 + 1], I.P[i * 3 + 2]], d = ang(n, this.lotC[0]) * R; if (d < 26) this.H[i] = mix(this.hb, this.H[i], sst(10.5, 25, d)); const e = ang(n, this.pad) * R; if (e < 11) this.H[i] = mix(this.hb, this.H[i], sst(4.6, 10, e)); this.H[i] += R }
    this.wlR = R + this.wl; this.area = 4 * PI * R * R; this.cellA = this.area / I.nc; this.grid = new Grid(R); this.stuff(r)
  }
  /** собранный корпус ракеты стоит на пути */
  tower(on) { if (on && !this.tw) this.grid.add(this.tw = { n: this.pad, r: 1.45, g: this.ground(this.pad), h: 9, bid: -2 }, 1.45); else if (!on && this.tw) { this.grid.del(this.tw, 1.45); this.tw = null } }
  raw(n) {
    const N = this.N, R = this.R, B = this.cfg; let s = 0, h = 0; const w = this.w_ || (this.w_ = new Float64Array(12)); for (let k = 0; k < 12; k++) { const d = Math.exp((dot(n, this.lotC[k]) - 1) * 26); w[k] = d; s += d }
    h += 2.5 * N.fb(n, 2.1, 3, 7) + .55 * N.fb(n, 7.5, 2, 31);
    for (let k = 0; k < 12; k++) { const q = w[k] / s; if (q < .015) continue; const t = this.bio[k]; let v = 0; if (t === 'rust') { const u = (.5 + .72 * N.fb(n, 3.3, 2, 3)) * 4, f = Math.floor(u); v = (f + sst(.62, .98, u - f)) * 1.75 - 3.2 } else if (t === 'ice') v = 1.1 - 3.4 * Math.abs(N.at(n[0] * 4.6, n[1] * 4.6, n[2] * 4.6)); else if (t === 'bone') v = 1.5 * Math.abs(Math.sin((n[0] * 1.2 + n[1] * .7 + n[2]) * R * .16 + 2.6 * N.at(n[0] * 3, n[1] * 3, n[2] * 3))) - .7; else if (t === 'slag') { const u = 1 - Math.abs(N.at(n[0] * 4.2 + 9, n[1] * 4.2, n[2] * 4.2)) * 1.6; v = 3.4 * u * u * u - 1.7 } else if (t === 'crater') v = -.5 + .8 * N.at(n[0] * 6, n[1] * 6 + 4, n[2] * 6); h += v * q }
    for (const c of this.cr) { const u = R * ang(n, c.n) / c.r; if (u > 2.4) continue; h += u < 1 ? -c.d + (c.d + c.m) * Math.pow(u, 2.5) : c.m * Math.exp(-(u - 1) * 4.2) } return h * B.relief
  }
  /** высота земли (расстояние от центра) в направлении n — точно по нарисованной сетке */
  ground(n) { const f = locate(n, LF), G = this.I.lv[LF], P = this.I.P, H = this.H, i = G[f * 3], j = G[f * 3 + 1], k = G[f * 3 + 2], a = H[i], b = H[j], c = H[k], ax = P[i * 3] * a, ay = P[i * 3 + 1] * a, az = P[i * 3 + 2] * a, bx = P[j * 3] * b, by = P[j * 3 + 1] * b, bz = P[j * 3 + 2] * b, cx = P[k * 3] * c, cy = P[k * 3 + 1] * c, cz = P[k * 3 + 2] * c, ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, d = nx * n[0] + ny * n[1] + nz * n[2]; return d > 1e-9 ? (nx * ax + ny * ay + nz * az) / d : a }
  /** нормаль к склону */
  slope(n, e = .9) { const t = anyT(n), b = cross(n, t), a = e / this.R, h = q => { const g = this.ground(q); return [q[0] * g, q[1] * g, q[2] * g] }, p1 = h(step(n, t, a)), p2 = h(step(n, t, -a)), q1 = h(step(n, b, a)), q2 = h(step(n, b, -a)); return norm(cross(sub(p1, p2), sub(q1, q2))) }
  /** ближайшая клетка озеленения */
  cell(n) { const f = locate(n, LC), b = bary(n, LC, f), G = this.I.lv[LC]; return G[f * 3 + (b[0] > b[1] ? b[0] > b[2] ? 0 : 2 : b[1] > b[2] ? 1 : 2)] }
  cn(i) { const P = this.I.P; return [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] }
  /** поле g (Float32Array по клеткам) в точке n */
  field(g, n) { const f = locate(n, LC), b = bary(n, LC, f), G = this.I.lv[LC]; return g[G[f * 3]] * b[0] + g[G[f * 3 + 1]] * b[1] + g[G[f * 3 + 2]] * b[2] }
  /** клетки в радиусе r метров: [[клетка, расстояние], …] от ближних к дальним */
  disc(n, r) { const I = this.I, P = I.P, R = this.R, out = [], s = this.sn = (this.sn || 0) + 1, S = this.sm || (this.sm = new Uint32Array(I.nc)), q = [this.cell(n)]; S[q[0]] = s; for (let h = 0; h < q.length; h++) { const i = q[h], d = 2 * R * Math.asin(Math.min(1, Math.hypot(P[i * 3] - n[0], P[i * 3 + 1] - n[1], P[i * 3 + 2] - n[2]) / 2)); if (d > r && h) continue; out.push([i, d]); for (let k = 0; k < 6; k++) { const j = I.nb[i * 6 + k]; if (j >= 0 && S[j] !== s) { S[j] = s; q.push(j) } } } return out.sort((a, b) => a[1] - b[1]) }
  dist(a, b) { return this.R * ang(a, b) }
  // ── залежи, жилы, декор, тайники ──
  stuff(r) {
    const R = this.R, base = this.lotC[0], K = this.cfg; this.nodes = []; this.veins = []; this.decor = []; this.notes = []; const used = [], put = (n, d) => { if (this.dist(n, this.pad) < 7.5 + d) return 0; for (const h of this.hot) if (this.dist(h.n, n) < 5 + d) return 0; for (const u of used) if (this.dist(u.n, n) < u.d + d) return 0; used.push({ n, d }); return 1 };
    const inLot = (l, k = 1) => { const c = this.lotC[l]; for (let g = 0; g < 40; g++) { const n = step(c, rot(anyT(c), c, r() * TAU), Math.sqrt(r()) * .655 * k); let b = 0, m = -2; for (let i = 0; i < 12; i++) { const d = dot(n, this.lotC[i]); if (d > m) { m = d; b = i } } if (b === l) return n } return c }, U = anyT(base);
    const node = (k, n, s) => { const q = K.node[k], m = Math.round(q.amt * (s * s)); this.nodes.push({ i: this.nodes.length, k, n, s, max: m, amt: m, yaw: r() * TAU, v: r() * 4 | 0, r: q.r * s, node: 1 }) };
    // стартовое кольцо у базы: чтобы первые минуты всегда были удачными
    const ring = ['r', 'i', 'o', 'r', 'i', 'o', 'b', 'r', 'i', 'o', 'b', 'r']; ring.forEach((k, i) => { for (let g = 0; g < 30; g++) { const n = step(base, rot(U, base, (i + r() * .7) / ring.length * TAU), (12.5 + r() * 9) / R); if (put(n, 1.5)) { node(k, n, .8 + r() * .3); break } } }); used.push({ n: base, d: 11.5 });
    // большие вещи: столбы, скелеты, ледяные зубья
    const big = (k, l, d, s, sr, x = {}) => { for (let g = 0; g < 26; g++) { const n = inLot(l, .92); if (this.dist(n, base) < 19 + d || !put(n, d)) continue; const o = { k, n, s, yaw: r() * TAU, v: r() * 3 | 0, r: sr * s, lot: l, ...x }; this.decor.push(o); return o } return null };
    const D = (R / 56) ** 2; for (let l = 0; l < 12; l++) { const t = this.bio[l], c = k => Math.round(k * D); if (t === 'rust') { for (let i = 0; i < c(5); i++) big('col', l, 2.6, .75 + r() * .7, 1.45); big('arch', l, 6, .9 + r() * .3, 0) } if (t === 'ice') for (let i = 0; i < c(7); i++) big('spike', l, 2.1, .7 + r() * .9, 1.05); if (t === 'bone') { big('beast', l, 8, .9 + r() * .25, 0); if (D > 1.4) big('beast', l, 8, .8, 0); for (let i = 0; i < c(3); i++) big('rib', l, 1.5, .7 + r() * .6, .4) } if (t === 'slag') for (let i = 0; i < c(7); i++) big('basalt', l, 2, .7 + r() * .8, 1.15); if (t === 'plain') for (let i = 0; i < c(4); i++) big('snag', l, 1.6, .8 + r() * .5, .38); if (t === 'crater') for (let i = 0; i < c(2); i++) big('snag', l, 1.6, .7 + r() * .5, .38) }
    // вещи прошлой бригады с записками
    const LN = [1, 3, 5, 7, 9, 11, 2, 4].filter(l => l < 12); for (let i = 0; i < 5; i++) { const o = big('wreck', LN[i], 3, 1, i % 2 ? .9 : 1.1, { note: i }); if (o) this.notes.push({ i, n: o.n, got: 0 }) }
    // жилы под буры: по две на участок
    for (let l = 0; l < 12; l++) for (let i = 0; i < 2; i++) { const t = this.bio[l], kk = i ? 'lgv'[r() * 3 | 0] : { rust: 'l', ice: 'g', bone: 'v', plain: 'l', crater: 'g', slag: 'v' }[t]; for (let g = 0; g < 40; g++) { const n = l ? inLot(l, .85) : step(base, rot(U, base, 2.2 + i * 2.1 + r() * .8), (15 + r() * 7) / R); if (put(n, 2.6)) { this.veins.push({ i: this.veins.length, k: kk, n, lot: l }); break } } }
    // россыпи
    const tot = Math.round(this.area / K.per); for (let i = 0, g = 0; i < tot && g < tot * 12; g++) { const l = i % 12, n = inLot(l), W = K.mix[this.bio[l]], s = .72 + r() * .62; let u = r(), k = 'b'; for (const q in W) { u -= W[q]; if (u <= 0) { k = q; break } } if (!put(n, 1.1 + s * .5)) continue; node(k, n, s); i++ }
    this.grid.add({ n: base, r: 2.5, g: this.ground(base), h: 4.6, bid: -1 }, 2.5); for (const o of this.nodes) { o.g = this.ground(o.n); this.grid.add(o, o.r) } for (const o of this.decor) { o.g = this.ground(o.n); if (o.r > 0) this.grid.add(o, o.r) }
  }
}
