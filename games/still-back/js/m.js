// Still back — векторы, переходы между комнатами, случайность. От браузера не зависит
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const len = a => Math.hypot(a[0], a[1], a[2]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const angd = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d };

/** шесть осей: 0 +x, 1 −x, 2 +y, 3 −y, 4 +z, 5 −z. Любое «вверх» в игре — одна из них */
export const AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const axi = v => { const x = Math.abs(v[0]), y = Math.abs(v[1]), z = Math.abs(v[2]); return x >= y && x >= z ? (v[0] > 0 ? 0 : 1) : y >= z ? (v[1] > 0 ? 2 : 3) : (v[2] > 0 ? 4 : 5) };
/** собственные оси тела при данном «вверх»: X вправо, Y вверх, Z назад. Вся физика считается в них */
export const BAS = [[[0, -1, 0], AX[0], AX[4]], [[0, 1, 0], AX[1], AX[4]], [AX[0], AX[2], AX[4]], [AX[0], AX[3], AX[5]], [AX[0], AX[4], AX[3]], [AX[0], AX[5], AX[2]]];
export const toB = (B, p) => [dot(p, B[0]), dot(p, B[1]), dot(p, B[2])], fromB = (B, q) => [B[0][0] * q[0] + B[1][0] * q[1] + B[2][0] * q[2], B[0][1] * q[0] + B[1][1] * q[1] + B[2][1] * q[2], B[0][2] * q[0] + B[1][2] * q[1] + B[2][2] * q[2]];
/** куда смотрит тело: рыскание yaw вокруг своего «вверх», наклон pit */
export const fwd = (u, yaw, pit = 0) => { const c = Math.cos(pit); return fromB(BAS[u], [-Math.sin(yaw) * c, Math.sin(pit), -Math.cos(yaw) * c]) };
export const yawOf = (u, f) => { const q = toB(BAS[u], f); return Math.atan2(-q[0], -q[2]) };

// ── матрицы 4×4 по столбцам, как в three ──
export function mm(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o }
/** обратная для «поворот × масштаб + сдвиг» */
export function mi(m) { const s = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], k = 1 / s, o = [m[0] * k, m[4] * k, m[8] * k, 0, m[1] * k, m[5] * k, m[9] * k, 0, m[2] * k, m[6] * k, m[10] * k, 0, 0, 0, 0, 1]; o[12] = -(o[0] * m[12] + o[4] * m[13] + o[8] * m[14]); o[13] = -(o[1] * m[12] + o[5] * m[13] + o[9] * m[14]); o[14] = -(o[2] * m[12] + o[6] * m[13] + o[10] * m[14]); return o }
export const mp = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]], md = (m, d) => [m[0] * d[0] + m[4] * d[1] + m[8] * d[2], m[1] * d[0] + m[5] * d[1] + m[9] * d[2], m[2] * d[0] + m[6] * d[1] + m[10] * d[2]];
export const mk = (x, y, z, t, s = 1) => [x[0] * s, x[1] * s, x[2] * s, 0, y[0] * s, y[1] * s, y[2] * s, 0, z[0] * s, z[1] * s, z[2] * s, 0, t[0], t[1], t[2], 1], msc = m => Math.hypot(m[0], m[1], m[2]), ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** переход из проёма a в проём b: идёшь наружу через a и входишь внутрь через b. Низ переходит в низ, размер — по отношению проёмов */
export function hop(a, b) {
  const k = b.s / a.s, na = a.n, ua = a.u, ra = cross(na, ua), fb = mul(b.n, -1), ub = b.u, rb = cross(fb, ub), o = new Array(16).fill(0);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 4 + r] = k * (rb[r] * ra[c] + ub[r] * ua[c] + fb[r] * na[c]);
  const t = md(o, a.p); o[12] = b.p[0] - t[0]; o[13] = b.p[1] - t[1]; o[14] = b.p[2] - t[2]; o[15] = 1; return o
}

/** случайность от зерна: у всех игроков лабиринт получается одинаковый */
export class RNG {
  constructor(s) { this.s = (s >>> 0) || 1 }
  f() { let t = this.s = (this.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  i(n) { return this.f() * n | 0 } r(a, b) { return a + (b - a) * this.f() } ch(p) { return this.f() < p } pick(a) { return a[this.i(a.length)] }
  mix(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = this.i(i + 1);[a[i], a[j]] = [a[j], a[i]] } return a }
  fork(k) { return new RNG(Math.imul(this.s ^ 0x9E3779B9, k * 2 + 1) + k * 7919) }
}
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 };
