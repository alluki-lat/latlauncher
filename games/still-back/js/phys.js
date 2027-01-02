// Still back — движение тела. «Вверх» у каждого своё, размер тоже; сквозь проём тело проходит вместе со своими скоростью, взглядом и тяготением
import { AX, BAS, toB, fromB, dot, sub, mp, md, axi, fwd, yawOf, clamp } from './m.js?v=3';
export const H = 1.78, EYE = 1.56, R = .27, G = 13.5, JV = 5.25, WALK = 3.3, RUN = 5.5, STEP = .44;

/** куда ведёт проём для этого тела: обычная связь или особая, если тело пятится */
export function target(W, s, b, back) { const a = s.alt; if (a && (a.back ? back : a.when ? a.when(b) : 1)) return W.slots[a.to]; return s.to >= 0 ? W.slots[s.to] : null }
export const isOpen = (W, s) => { if (s.to < 0) return false; if (s.kind === 'win') return false; if (s.dr < 0) return true; return W.ents[s.dr].o > .55 };

/** препятствия комнаты в осях тела. Неподвижные считаются один раз на каждое «вверх» */
const conv = (B, x0, y0, z0, x1, y1, z1) => { const a = [0, 0, 0], b = [0, 0, 0], m = [x0, y0, z0], M = [x1, y1, z1]; for (let i = 0; i < 3; i++) { const v = B[i], j = v[0] ? 0 : v[1] ? 1 : 2, s = v[j]; if (s > 0) { a[i] = m[j]; b[i] = M[j] } else { a[i] = -M[j]; b[i] = -m[j] } } return [a[0], a[1], a[2], b[0], b[1], b[2], null] };
export function solids(W, c, u, who) {
  const C = W.cells[c], B = BAS[u]; C.cb = C.cb || []; if (!C.cb[u]) C.cb[u] = C.bx.filter(b => b.sd && !b.gh).map(b => conv(B, ...b.a, ...b.b)); const L = C.cb[u].slice();
  // направляющие за проёмом нужны только в стене: у проёма посреди комнаты за ним настоящая толща
  for (const s of C.sl) { if (isOpen(W, s) || who && who.ig === s.id) { if (!s.f) continue; s.cb = s.cb || []; if (!s.cb[u]) s.cb[u] = s.ext.map(e => conv(B, ...e)); L.push(...s.cb[u]) } else { s.cp = s.cp || []; L.push(s.cp[u] = s.cp[u] || conv(B, ...s.plug)) } }
  for (const e of W.dyn[c]) { if (!e.h || !e.v[0] || e.soft) continue; if (e.big && who && who.s < .5) continue; const o = e.o || [0, 0, 0], k = conv(B, e.p[0] - e.h[0] + o[0], e.p[1] - e.h[1] + o[1], e.p[2] - e.h[2] + o[2], e.p[0] + e.h[0] + o[0], e.p[1] + e.h[1] + o[1], e.p[2] + e.h[2] + o[2]); k[6] = e; L.push(k) } return L
}
const hits = (L, x, y, z, r, h) => { for (const b of L) if (x + r > b[0] && x - r < b[3] && y + h > b[1] && y < b[4] && z + r > b[2] && z - r < b[5]) return b; return null };

/** новое тело */
export const body = (c, p, yaw = 0, u = 2, s = 1) => ({ c, p: p.slice(), yaw, pit: 0, u, s, vx: 0, vy: 0, vz: 0, gr: 1, ey: 0, t: 0, gd: null, air: 0 });
export const eye = b => { const U = AX[b.u], k = (EYE + b.ey) * b.s; return [b.p[0] + U[0] * k, b.p[1] + U[1] * k, b.p[2] + U[2] * k] };
/** камера тела: столбцы — вправо, вверх, назад */
export function camM(b, e = eye(b)) { const f = fwd(b.u, b.yaw, b.pit), B = BAS[b.u], r = fromB(B, [Math.cos(b.yaw), 0, -Math.sin(b.yaw)]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], s = b.s; return [r[0] * s, r[1] * s, r[2] * s, 0, u[0] * s, u[1] * s, u[2] * s, 0, -f[0] * s, -f[1] * s, -f[2] * s, 0, e[0], e[1], e[2], 1] }

/** перенести тело сквозь проём */
export function pass(W, b, a, t) {
  const m = W.T(a, t), f = md(m, fwd(b.u, b.yaw)), v = md(m, fromB(BAS[b.u], [b.vx, b.vy, b.vz])), u = axi(md(m, AX[b.u])), e = mp(m, eye(b)), k = t.s / a.s; b.s *= k; if (Math.abs(b.s - 1) < .002) b.s = 1; b.u = u; b.yaw = yawOf(u, f); const q = toB(BAS[u], v); b.vx = q[0]; b.vy = q[1]; b.vz = q[2]; b.c = t.c; b.ig = t.id; const U = AX[u], h = (EYE + b.ey) * b.s; b.p = [e[0] - U[0] * h, e[1] - U[1] * h, e[2] - U[2] * h]; b.gd = null; return m
}

/** шаг движения. inp: x вправо, y вперёд (−1..1), run, jump. on.cross(откуда, куда, матрица) — прошли сквозь проём */
export function step(W, b, inp, dt, on = {}) {
  b.t += dt; const s0 = b.s, kv = b.kv || 1, sp = (inp.run ? RUN : WALK) * s0 * kv, sn = Math.sin(b.yaw), cs = Math.cos(b.yaw), l = Math.hypot(inp.x, inp.y), n = l > 1 ? 1 / l : 1, tx = (inp.x * cs - inp.y * sn) * sp * n, tz = (-inp.x * sn - inp.y * cs) * sp * n, a = 1 - Math.exp(-dt * (b.gr ? 13 : 3.2)); b.vx += (tx - b.vx) * a; b.vz += (tz - b.vz) * a;
  if (b.gd) { const e = b.gd, o = e.o; if (o && b.go && e.v[0]) { const d = sub(o, b.go); if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) < 1.5 * s0) b.p = [b.p[0] + d[0], b.p[1] + d[1], b.p[2] + d[2]] } b.go = o && o.slice() }
  const gk = b.gk || 1, vt = (b.vt || 17) * s0; if (b.gr && inp.jump && !b.jl) { b.vy = JV * s0; b.gr = 0; b.jl = 1; on.jump && on.jump() } if (!inp.jump) b.jl = 0; b.vy -= G * s0 * gk * dt; if (b.vy < -vt) b.vy += (-vt - b.vy) * Math.min(1, dt * 6);
  let L = solids(W, b.c, b.u, b), q = toB(BAS[b.u], b.p), gd = null, s = b.s, r = R * s, h = H * s; const mv = Math.max(Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.vz)) * dt, N = Math.max(1, Math.min(14, Math.ceil(mv / (.11 * s)))), d = dt / N, was = b.gr, vy0 = b.vy; b.gr = 0;
  for (let i = 0; i < N; i++) {
    const e0 = eye(b);
    // вытолкнуть, если уже внутри (блок появился на месте тела)
    const in_ = hits(L, q[0], q[1] + .02 * s, q[2], r * .98, h - .04 * s); if (in_) { const m = [[in_[0] - r - q[0], 0], [in_[3] + r - q[0], 0], [in_[2] - r - q[2], 2], [in_[5] + r - q[2], 2], [in_[4] - q[1], 1]].sort((x, y) => Math.abs(x[0]) - Math.abs(y[0]))[0]; q[m[1]] += clamp(m[0], -.2 * s, .2 * s); if (Math.abs(m[0]) > .9 * s) b.stuck = (b.stuck || 0) + dt } else b.stuck = 0;
    for (const ax of [0, 2]) {
      const v = ax ? b.vz : b.vx; if (!v) continue; const o = q[ax]; q[ax] += v * d; const B = hits(L, q[0], q[1] + .001 * s, q[2], r, h - .002 * s); if (!B) continue; const up = B[4] - q[1];
      if ((was || b.gr || b.vy <= 0 && up < .3 * s) && up > 0 && up <= STEP * s) { const y = q[1]; q[1] = B[4] + .002 * s; if (!hits(L, q[0], q[1], q[2], r, h - .002 * s)) { b.ey -= (q[1] - y) / s; b.ey = Math.max(b.ey, -.6); b.vy = Math.max(b.vy, 0); continue } q[1] = y }
      q[ax] = v > 0 ? B[ax] - r - 1e-4 * s : B[ax + 3] + r + 1e-4 * s; if (Math.abs(q[ax] - o) > Math.abs(v * d) + .05 * s) q[ax] = o; if (ax) b.vz = 0; else b.vx = 0
    }
    { const o = q[1]; q[1] += b.vy * d; const B = hits(L, q[0], q[1], q[2], r, h); if (B) { if (b.vy <= 0) { if (B[4] - q[1] < .6 * s) { q[1] = B[4]; b.gr = 1; gd = B[6]; b.vy = 0 } else q[1] = o } else { q[1] = B[1] - h - 1e-3 * s; if (q[1] > o + .2 * s || q[1] < o - .3 * s) q[1] = o; b.vy = 0 } } }
    b.p = fromB(BAS[b.u], q);
    // прошли ли глаза сквозь проём. За стену иначе не попасть, а к проёму посреди комнаты можно подойти и с изнанки: там нужно настоящее пересечение плоскости
    const e = eye(b), C = W.cells[b.c]; for (const S of C.sl) { const D = sub(e, S.p), x = dot(D, S.n); if (x <= 0 || x > 1.2 * s) continue; if (!S.f && dot(sub(e0, S.p), S.n) > 0) continue; if (!isOpen(W, S)) continue; const A = Math.abs(dot(D, S.r)), y = dot(D, S.u), k = S.s; if (A > S.w * k / 2 + .05 * k || y < -.05 * k || y > S.h * k + .05 * k) continue; const back = dot(fwd(b.u, b.yaw), S.n) < -.25, t = target(W, S, b, back); if (!t) continue; const m = pass(W, b, S, t); L = solids(W, b.c, b.u, b); q = toB(BAS[b.u], b.p); s = b.s; r = R * s; h = H * s; on.cross && on.cross(S, t, m, back); break }
  }
  // на спуске по ступеням тело не подпрыгивает
  if (was && !b.gr && vy0 <= 0 && !inp.jump) { let B = null; for (const k of L) if (q[0] + r > k[0] && q[0] - r < k[3] && q[2] + r > k[2] && q[2] - r < k[5] && k[4] <= q[1] + 1e-3 && k[4] > q[1] - STEP * s && (!B || k[4] > B[4])) B = k; if (B) { b.ey += Math.min(.5, (q[1] - B[4]) / s); q[1] = B[4]; b.gr = 1; b.vy = 0; gd = B[6]; b.p = fromB(BAS[b.u], q) } }
  if (b.ig != null) { const S = W.slots[b.ig]; if (S.c !== b.c || Math.abs(dot(sub(eye(b), S.p), S.n)) > .5 * b.s) b.ig = null }
  if (gd !== b.gd) { b.gd = gd; b.go = gd && gd.o ? gd.o.slice() : null } b.ey *= Math.exp(-dt * 11); if (Math.abs(b.ey) < 1e-3) b.ey = 0; if (b.gr && !was) on.land && on.land(-vy0 / s); b.air = b.gr ? 0 : b.air + dt; b.sp = Math.hypot(b.vx, b.vz) / s; return b
}

/** брошенная гайка: точка, которая летит, отскакивает и пролетает сквозь проёмы и решётки */
export function stepBolt(W, n, dt) {
  if (n.rest) return n; n.t += dt; const N = Math.max(1, Math.ceil(Math.hypot(...n.v) * dt / .09)), d = dt / N, r = .05 * (n.s || 1); for (let i = 0; i < N; i++) {
    const B = BAS[n.u], L = solids(W, n.c, n.u, null).filter(b => !(b[6] && b[6].net)); n.v[1] -= G * (n.s || 1) * d; const q = toB(B, n.p); let bo = 0; for (const ax of [0, 2, 1]) { const o = q[ax]; q[ax] += n.v[ax] * d; const h = hits(L, q[0], q[1] - r, q[2], r, r * 2); if (h) { q[ax] = o; bo = Math.max(bo, Math.abs(n.v[ax])); if (ax === 1 && n.v[1] < 0) { n.v[0] *= .72; n.v[2] *= .72 } n.v[ax] *= -.36; if (Math.abs(n.v[ax]) < .5 * (n.s || 1)) n.v[ax] = 0 } } const o = n.p; n.p = fromB(B, q); if (bo > 1) n.hit = bo;
    for (const S of W.cells[n.c].sl) { if (S.to < 0 || S.dr >= 0 && W.ents[S.dr].o < .3 || S.kind === 'win') continue; const x = dot(sub(n.p, S.p), S.n), x0 = dot(sub(o, S.p), S.n); if (!(x0 <= 0 && x > 0)) continue; const D = sub(n.p, S.p), a = Math.abs(dot(D, S.r)), y = dot(D, S.u), k = S.s; if (a > S.w * k / 2 || y < -.02 || y > S.h * k) continue; const t = W.slots[S.to], m = W.T(S, t), v = md(m, fromB(B, n.v)), u = axi(md(m, AX[n.u])); n.p = mp(m, n.p); n.u = u; n.c = t.c; n.v = toB(BAS[u], v); n.s = (n.s || 1) * t.s / S.s; break }
  } if (Math.hypot(...n.v) < .22 * (n.s || 1)) { n.q = (n.q || 0) + dt; if (n.q > .18) n.rest = 1 } else n.q = 0; if (n.t > 9) n.rest = 1; return n
}
