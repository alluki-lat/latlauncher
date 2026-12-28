// Вольер 8 — карта: столкновения, взгляд, высоты, поиск пути (робот по земле, монстр ещё и по крышам)
const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1], CS = 4, HN = 34, HO = 68; // сетка для быстрых проверок
export const NG = 176, NC = .5, NH = 44; // навигация: клетка полметра
export class GMap {
  constructor(d, kind) {
    this.d = d; this.kind = kind; this.C = d.C.map(a => this.mk(...a)); this.hash = Array.from({ length: HN * HN }, () => []); this.C.forEach(c => this.put(c)); this.stamp = 0;
    this.doors = (d.doors || []).map((q, i) => { const D = { i, x: q[0], z: q[1], r: q[2], w: q[3], h: q[4], open: 0, brk: 0, hp: 3 }; D.c = this.mk(q[0], q[1], q[3] / 2, .08, q[2], -.2, q[4], 0); D.c.door = D; this.put(D.c); return D });
    this.smoke = []; if (kind === 'yard') this.nav();
  }
  mk(x, z, hw, hd, r, y0, y1, f) { return { x, z, hw, hd, c: Math.cos(r), s: Math.sin(r), y0, y1, f, R: Math.hypot(hw, hd), m: 0 } }
  put(c) { const a = this.hi(c.x - c.R), b = this.hi(c.x + c.R), e = this.hi(c.z - c.R), g = this.hi(c.z + c.R); for (let i = a; i <= b; i++) for (let j = e; j <= g; j++) this.hash[j * HN + i].push(c) }
  hi(v) { return Math.max(0, Math.min(HN - 1, Math.floor((v + HO) / CS))) }
  ter(x, z) { const H = this.d.H; if (!H) return 0; const n = 97, u = Math.max(0, Math.min(95.999, x + 48)), v = Math.max(0, Math.min(95.999, z + 48)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + n] * (1 - a) + H[k + n + 1] * a) * b) / 1000 }
  // пол под ногами: верх коробок не выше шага
  floor(x, z, y, up = .38) { let h = this.kind === 'yard' && y > 2.6 && z > 44 ? -9 : this.ter(x, z); for (const c of this.hash[this.hi(z) * HN + this.hi(x)]) { if (c.y1 > y + up || c.y1 <= h || c.door) continue; const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.c - dz * c.s) < c.hw + .1 && Math.abs(dx * c.s + dz * c.c) < c.hd + .1) h = c.y1 } return h }
  // верх всего, что есть в точке (для лап монстра), не выше lim
  top(x, z, lim) { let h = this.ter(x, z); for (const c of this.hash[this.hi(z) * HN + this.hi(x)]) { if (c.y1 > lim || c.y1 <= h || c.door || c.f === 1) continue; const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.c - dz * c.s) < c.hw && Math.abs(dx * c.s + dz * c.c) < c.hd) h = c.y1 } return h }
  solid(c) { return !(c.door && (c.door.open || c.door.brk)) }
  // выталкивает круг радиуса r из стен; h — рост
  push(e, r, h = 1.25, st = .38) {
    let hit = 0; for (let k = 0; k < 3; k++) {
      let any = 0; const a = this.hi(e.x - r), b = this.hi(e.x + r), g = this.hi(e.z - r), q = this.hi(e.z + r);
      for (let j = g; j <= q; j++) for (let i = a; i <= b; i++) for (const c of this.hash[j * HN + i]) {
        if (c.y1 <= e.y + st || c.y0 >= e.y + h || !this.solid(c)) continue; const dx = e.x - c.x, dz = e.z - c.z, u = dx * c.c - dz * c.s, v = dx * c.s + dz * c.c, pu = Math.max(-c.hw, Math.min(c.hw, u)), pv = Math.max(-c.hd, Math.min(c.hd, v)); let nu = u - pu, nv = v - pv, d = Math.hypot(nu, nv);
        if (d >= r) continue; if (d < 1e-5) { const a1 = c.hw - Math.abs(u), a2 = c.hd - Math.abs(v); if (a1 < a2) { nu = Math.sign(u) || 1; nv = 0; d = -a1 } else { nu = 0; nv = Math.sign(v) || 1; d = -a2 } } else { nu /= d; nv /= d }
        const m = r - d; e.x += (nu * c.c + nv * c.s) * m; e.z += (-nu * c.s + nv * c.c) * m; any = 1; hit = 1; e.nx = nu * c.c + nv * c.s; e.nz = -nu * c.s + nv * c.c
      } if (!any) break
    } return hit
  }
  // луч: доля пути до стены (1 — свободно). gl — считать ли стекло и сетку
  ray(ax, ay, az, bx, by, bz, gl = 0) {
    const s = ++this.stamp; let best = 1; const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dz), n = Math.ceil(L / (CS * .5)) + 1; let pi = -1;
    for (let k = 0; k <= n; k++) {
      const t = k / n, i = this.hi(ax + dx * t), j = this.hi(az + dz * t), id = j * HN + i; if (id === pi) continue; pi = id; if (t > best + .1) break;
      for (const c of this.hash[id]) { if (c.m === s) continue; c.m = s; if ((c.f === 1 && !gl) || !this.solid(c)) continue; const ox = ax - c.x, oz = az - c.z, u = ox * c.c - oz * c.s, v = ox * c.s + oz * c.c, du = dx * c.c - dz * c.s, dv = dx * c.s + dz * c.c; let t0 = 0, t1 = best; for (const [o, d, lo, hi] of [[u, du, -c.hw, c.hw], [v, dv, -c.hd, c.hd], [ay, dy, c.y0, c.y1]]) { if (Math.abs(d) < 1e-7) { if (o < lo || o > hi) { t0 = 2; break } continue } let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const w = a; a = b; b = w } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) break } if (t0 <= t1 && t0 < best) best = t0 }
    } return best
  }
  los(ax, ay, az, bx, by, bz) { if (this.ray(ax, ay, az, bx, by, bz) < .999) return false; for (const s of this.smoke) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.z - az) * dz) / l)); if (Math.hypot(ax + dx * t - s.x, az + dz * t - s.z) < s.r) return false } return true }
  // ── навигация ──
  nav() {
    const N = NG * NG; this.W = new Uint8Array(N); this.M = new Uint8Array(N); this.RH = new Float32Array(N); this.SKY = new Uint8Array(N).fill(1); this.DC = new Int8Array(N).fill(-1); this.g = new Float32Array(N * 2); this.cm = new Int32Array(N * 2); this.st = new Uint32Array(N * 2); this.cl = new Uint32Array(N * 2); this.ss = 0; this.hf = new Float32Array(60000); this.hk = new Int32Array(60000); const dist = (c, x, z) => { const dx = x - c.x, dz = z - c.z, u = Math.abs(dx * c.c - dz * c.s) - c.hw, v = Math.abs(dx * c.s + dz * c.c) - c.hd; return u < 0 && v < 0 ? Math.max(u, v) : Math.hypot(Math.max(u, 0), Math.max(v, 0)) };
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) {
      const x = -NH + (i + .5) * NC, z = -NH + (j + .5) * NC, k = j * NG + i, g = this.ter(x, z); let w = 1, m = 1; const S = new Set(); for (const dx of [-1.2, 1.2]) for (const dz of [-1.2, 1.2]) for (const c of this.hash[this.hi(z + dz) * HN + this.hi(x + dx)]) S.add(c);
      for (const c of S) { const d = dist(c, x, z); if (d > 1.25) continue; if (c.door) { if (d < .45) this.DC[k] = c.door.i; continue } if (c.y0 < g + 1.2 && c.y1 > g + .4) { if (d < .30) w = 0; else if (d < .55 && w) w = 2 } if (c.f === 1 && c.y1 > 1) { if (d < .4) m = m ? 5 : 0 } else if (c.y0 < 1.3 && c.y1 > 1.15) { if (d < .46) m = 0; else if (d < 1.1 && m) m = Math.max(m, 3) } else if (c.y0 < .5 && c.y1 > .5 && d < .2 && m) m = Math.max(m, 2); if (d <= .02 && c.y1 > 1.15 && c.y1 < 9.2 && !(c.f === 1) && Math.max(Math.abs(c.x), Math.abs(c.z)) < 44) this.RH[k] = Math.max(this.RH[k], c.y1); if (d < .25 && c.y0 > 1.3) this.SKY[k] = 0 }
      this.W[k] = w; this.M[k] = m
    }
    this.roofs = []; for (let j = 3; j < NG - 3; j++) for (let i = 3; i < NG - 3; i++) { const k = j * NG + i, h = this.RH[k]; if (h < 2.1 || h > 6.5) continue; let ok = 1; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (Math.abs(this.RH[k + a + b * NG] - h) > .4) { ok = 0; break } if (ok) this.roofs.push(k) }
  }
  cell(x, z) { const i = Math.max(0, Math.min(NG - 1, Math.floor((x + NH) / NC))), j = Math.max(0, Math.min(NG - 1, Math.floor((z + NH) / NC))); return j * NG + i }
  cx(k) { return -NH + (k % NG + .5) * NC } cz(k) { return -NH + ((k / NG | 0) + .5) * NC }
  near(x, z, mon = 0, R = 8) { const A = mon ? this.M : this.W, k0 = this.cell(x, z); if (A[k0]) return k0; const i0 = k0 % NG, j0 = k0 / NG | 0; let b = -1, bd = 1e9; for (let r = 1; r <= R; r++) { for (let j = Math.max(0, j0 - r); j <= Math.min(NG - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(NG - 1, i0 + r); i++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r) continue; const k = j * NG + i; if (A[k]) { const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < bd) { bd = d; b = k } } } if (b >= 0) return b } return b }
  // A*: mon=0 робот, 1 монстр (слои: 0 земля, 1 крыша). av — {x,z,r,w} чего избегать
  path(x0, z0, l0, x1, z1, l1 = 0, mon = 0, av = null, lim = 26000) {
    const N = NG * NG, s = ++this.ss, g = this.g, cm = this.cm, st = this.st, cl = this.cl, H = 0; let a = l0 && this.RH[this.cell(x0, z0)] ? this.cell(x0, z0) + N : this.near(x0, z0, mon), b = l1 && this.RH[this.cell(x1, z1)] ? this.cell(x1, z1) + N : this.near(x1, z1, mon, 10); if (a < 0 || b < 0) return null;
    const HF = this.hf, HK = this.hk; let hn = 0; const bi = b % N % NG, bj = (b % N) / NG | 0, h = k => { const q = k % N, i = Math.abs(q % NG - bi), j = Math.abs((q / NG | 0) - bj); return (i > j ? i + j * .414 : j + i * .414) * 1.15 }, push = (k, f) => { if (hn >= HK.length) return; let i = hn++; while (i) { const p = (i - 1) >> 1; if (HF[p] <= f) break; HF[i] = HF[p]; HK[i] = HK[p]; i = p } HF[i] = f; HK[i] = k }, pop = () => { const r = HK[0], f = HF[--hn], k = HK[hn]; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && HF[c + 1] < HF[c]) c++; if (HF[c] >= f) break; HF[i] = HF[c]; HK[i] = HK[c]; i = c } HF[i] = f; HK[i] = k; return r };
    g[a] = 0; st[a] = s; cm[a] = -1; push(a, h(a)); let it = 0, best = a, bh = h(a), ok = 0;
    while (hn && it++ < lim) {
      const k = pop(); if (cl[k] === s) continue; cl[k] = s; if (k === b) { ok = 1; best = b; break } const hk = h(k); if (hk < bh) { bh = hk; best = k } const lay = k >= N ? 1 : 0, q = lay ? k - N : k, i = q % NG, j = q / NG | 0;
      for (let d = 0; d < 8; d++) {
        const u = i + DI[d], v = j + DJ[d]; if (u < 0 || v < 0 || u >= NG || v >= NG) continue; const n = v * NG + u, len = d < 4 ? 1 : 1.414; let go = (t, c) => { if (cl[t] === s) return; if (av) { const e = Math.hypot(this.cx(n) - av.x, this.cz(n) - av.z); if (e < av.r) c += (1 - e / av.r) * av.w } const G = g[k] + c; if (st[t] !== s || G < g[t]) { st[t] = s; g[t] = G; cm[t] = k; push(t, G + h(t)) } };
        if (!lay) { const A = mon ? this.M : this.W, w = A[n]; if (w && (d < 4 || (A[j * NG + u] && A[v * NG + i]))) { let c = len * (w > 1 ? (mon ? 1 + (w - 1) * .5 : 1.5) : 1); const D = this.DC[n]; if (D >= 0 && !this.doors[D].open && !this.doors[D].brk) c += mon ? 8 : 1; go(n, c) } if (mon && this.RH[n] && d < 4 && (this.SKY[q])) go(n + N, 2 + this.RH[n] * 1.1) }
        else { const r = this.RH[n]; if (r) go(n + N, len * 1.15 + Math.abs(r - this.RH[q]) * .8); if (d < 4 && this.SKY[n] && this.M[n]) go(n, 1.5 + this.RH[q] * .5) }
      }
    }
    if (best === a && !ok) return null; const P = []; for (let k = best; k >= 0; k = cm[k]) { const l = k >= N ? 1 : 0, q = l ? k - N : k; P.push([this.cx(q), this.cz(q), l]) } P.reverse(); const R = this.pull(P, mon); R.ok = ok; R.len = g[best] * NC; return R
  }
  line(x0, z0, x1, z1, mon) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .22) || 1, A = mon ? this.M : this.W; for (let i = 1; i <= n; i++) { const t = i / n, k = this.cell(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); if (A[k] !== 1) return false; const D = this.DC[k]; if (D >= 0 && !this.doors[D].open && !this.doors[D].brk) return false } return true }
  pull(P, mon) { const R = [P[0]]; let i = 0; while (i < P.length - 1) { let j = i + 1; if (!P[i][2]) { let lo = i + 1; for (let k = Math.min(P.length - 1, i + 40); k > lo; k -= 2) { let same = 1; for (let q = i; q <= k; q++) if (P[q][2]) { same = 0; break } if (same && this.line(P[i][0], P[i][1], P[k][0], P[k][1], mon)) { j = k; break } } } R.push(P[j]); i = j } return R }
}
