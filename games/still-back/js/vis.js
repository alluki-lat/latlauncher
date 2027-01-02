// Still back — что видно из камеры сквозь проёмы. По этому дереву рисуется кадр, и по нему же лабиринт решает, смотрят на него или нет
import { dot, sub, mi, mm, mp, msc } from './m.js?v=3';

/** границы многоугольника на экране (−1..1) или null, если он за спиной */
function bounds(inv, pts, tx, ty) {
  const N = .001, v = pts.map(p => mp(inv, p)); let x0 = 9, y0 = 9, x1 = -9, y1 = -9, any = 0; const put = q => { const w = -q[2], x = q[0] / (w * tx), y = q[1] / (w * ty); any = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y };
  for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length], ia = a[2] < -N, ib = b[2] < -N; if (ia) put(a); if (ia !== ib) { const k = (-N - a[2]) / (b[2] - a[2]); put([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, -N]) } } return any ? [x0, y0, x1, y1] : null
}
export const quad = s => { const W = s.w * s.s / 2, H = s.h * s.s, P = (r, u) => [s.p[0] + s.r[0] * r + s.u[0] * u, s.p[1] + s.r[1] * r + s.u[1] * u, s.p[2] + s.r[2] * r + s.u[2] * u]; return s.q || (s.q = [P(-W, 0), P(W, 0), P(W, H), P(-W, H)]) };
const cutr = (a, b) => { const r = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; return r[2] > r[0] && r[3] > r[1] ? r : null }, area = r => (r[2] - r[0]) * (r[3] - r[1]);

/** Проём посреди комнаты (киоск, труба, дверь в поле): воображаемая камера стоит за ним, внутри самой комнаты. Поэтому стены, другие проёмы и люди между камерой и плоскостью проёма к виду не относятся. cp узла — такой проём; видно только то, что за его плоскостью */
const side = (s, p) => (p[0] - s.p[0]) * s.n[0] + (p[1] - s.p[1]) * s.n[1] + (p[2] - s.p[2]) * s.n[2];
/** часть многоугольника за плоскостью проёма или null */
const past = (pts, s) => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], x = side(s, a) + .004, y = side(s, b) + .004; if (x < 0) o.push(a); if (x < 0 !== y < 0) { const k = x / (x - y); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]) } } return o.length > 2 ? o : null };
/** откуда луч к точке q входит в комнату узла: из самой камеры, а у отдельного проёма — из его плоскости. null — точка по эту сторону проёма */
const enter = (n, q) => { const s = n.cp; if (!s) return n.e; const a = side(s, n.e), b = side(s, q); if (b > -.004) return null; const k = Math.max(0, a / (a - b)) + 1e-5; return [n.e[0] + (q[0] - n.e[0]) * k, n.e[1] + (q[1] - n.e[1]) * k, n.e[2] + (q[2] - n.e[2]) * k] };

/** обратная матрица для отражения (у него другой знак, общая формула та же: столбцы перпендикулярны) */
const inv4 = m => mi(m);
/** зеркало на стене: плоскость p с нормалью n внутрь стены */
export function mirror(p, n, w, h) { const u = [0, 1, 0], r = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], k = 2 * dot(p, n), T = []; for (let c = 0; c < 3; c++) T.push((c === 0 ? 1 : 0) - 2 * n[c] * n[0], (c === 1 ? 1 : 0) - 2 * n[c] * n[1], (c === 2 ? 1 : 0) - 2 * n[c] * n[2], 0); T.push(k * n[0], k * n[1], k * n[2], 1); return { mirror: 1, p, n, u, r, w, h, s: 1, T } }
/** дерево видимых комнат. cam — матрица «камера → комната», tx/ty — тангенсы половин углов обзора, open(проём) — открыт ли он */
export function tree(W, c, cam, tx, ty, open, o = {}) {
  const max = o.max || 26, far = o.far || 64, minA = o.min || .00025, mk = (c, cam, r, d, up, s) => { const inv = mi(cam); const t = s && !s.mirror ? W.slots[s.to] : null; return { c, cam, inv, e: [cam[12], cam[13], cam[14]], r, d, up, s, cp: t && !t.f ? t : null, kids: [] } }, root = mk(c, cam, [-1, -1, 1, 1], 0, null, null), all = [root], q = [];
  const look = nd => { for (const s of W.cells[nd.c].sl) { if (s.to < 0 || !open(s)) continue; const d = dot(sub(nd.e, s.p), s.n); if (d >= 0) continue; const k = msc(nd.cam), pl = nd.cp ? past(quad(s), nd.cp) : quad(s), b = pl && bounds(nd.inv, pl, tx, ty); if (!b) continue; const r = cutr(b, nd.r); if (!r) continue; const kid = { s, r, nd: null, near: -d / k < .6 }; nd.kids.push(kid); if (-d / k < far) q.push([area(r) / (1 + nd.d * .25), nd, kid]) }
    // настоящее зеркало: та же комната с отражённой камерой
    const m = W.cells[nd.c].mir; if (m && !nd.mir) { const d = dot(sub(nd.e, m.p), m.n); if (d >= 0) return; const pl = nd.cp ? past(quad(m), nd.cp) : quad(m), b = pl && bounds(nd.inv, pl, tx, ty), r = b && cutr(b, nd.r); if (r) { const kid = { s: m, r, nd: null, near: false }; nd.kids.push(kid); q.push([area(r), nd, kid]) } } };
  look(root); while (q.length && all.length < max) { let m = 0; for (let i = 1; i < q.length; i++) if (q[i][0] > q[m][0]) m = i; const [a, nd, kid] = q.splice(m, 1)[0]; if (a < minA || nd.d >= 11) continue; if (kid.s.mirror) { const n = mk(nd.c, mm(kid.s.T, nd.cam), kid.r, nd.d + 1, nd, kid.s); n.inv = inv4(n.cam); n.mir = 1; kid.nd = n; all.push(n); continue } const t = W.slots[kid.s.to], n = mk(t.c, mm(W.T(kid.s, t), nd.cam), kid.r, nd.d + 1, nd, kid.s); kid.nd = n; all.push(n); look(n) }
  root.all = all; return root
}

/** луч от a до b против коробок комнаты. Возвращает долю пути до препятствия, 1 — путь свободен */
export function ray(W, c, a, b, skip, pass) {
  const C = W.cells[c], d = sub(b, a); let t = 1; const hit = (x0, y0, z0, x1, y1, z1) => { let lo = 0, hi = t; for (let i = 0; i < 3; i++) { const m = i ? i > 1 ? z0 : y0 : x0, M = i ? i > 1 ? z1 : y1 : x1; if (Math.abs(d[i]) < 1e-9) { if (a[i] <= m || a[i] >= M) return } else { let p = (m - a[i]) / d[i], q = (M - a[i]) / d[i]; if (p > q) [p, q] = [q, p]; if (p > lo) lo = p; if (q < hi) hi = q; if (lo >= hi) return } } if (lo > 1e-6) t = Math.min(t, lo) };
  for (const B of C.bx) if (B.sd && !B.clr && (B.dr || pass)) hit(...B.a, ...B.b);
  for (const e of W.dyn[c]) { if (e === skip || !e.h || !e.v[0] || e.clr && !pass) continue; const o = e.o || ZO; hit(e.p[0] - e.h[0] + o[0], e.p[1] - e.h[1] + o[1], e.p[2] - e.h[2] + o[2], e.p[0] + e.h[0] + o[0], e.p[1] + e.h[1] + o[1], e.p[2] + e.h[2] + o[2]) } return t
}
const ZO = [0, 0, 0];
/** видит ли дерево точку p комнаты c: попадает в просвет проёма и ничем не закрыта на всём пути */
export function seesPt(W, root, tx, ty, c, p, skip, far = 42) {
  for (const nd of root.all) {
    if (nd.c !== c || nd.mir) continue; const v = mp(nd.inv, p), w = -v[2]; if (w < .02 || w > far) continue; const x = v[0] / (w * tx), y = v[1] / (w * ty), r = nd.r; if (x < r[0] || x > r[2] || y < r[1] || y > r[3]) continue;
    let n = nd, q = p, ok = 1; while (n) { const a = enter(n, q); if (!a || ray(W, n.c, a, q, skip) < .995) { ok = 0; break } if (!n.up) break; const s = n.s, t = W.slots[s.to], b = mp(W.T(t, s), q), e = n.up.e, da = dot(sub(e, s.p), s.n), db = dot(sub(b, s.p), s.n); const k = da / (da - db || 1); q = [e[0] + (b[0] - e[0]) * k, e[1] + (b[1] - e[1]) * k, e[2] + (b[2] - e[2]) * k]; n = n.up } if (ok) return nd
  } return null
}
/** видит ли дерево коробку хотя бы одной из девяти точек */
export function seesBox(W, root, tx, ty, c, b, skip, far) { if (!root.all.some(n => n.c === c)) return false; const m = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]; if (seesPt(W, root, tx, ty, c, m, skip, far)) return true; for (let i = 0; i < 8; i++) { const p = [i & 1 ? b[0] : b[3], i & 2 ? b[1] : b[4], i & 4 ? b[2] : b[5]].map((v, j) => m[j] + (v - m[j]) * .86); if (seesPt(W, root, tx, ty, c, p, skip, far)) return true } return false }

/** куда упрётся луч: идёт сквозь открытые проёмы. Возвращает {c, p, n — ось нормали, d — путь, e — предмет, dir, u} */
export function cast(W, c, o, d, max, open, net) {
  let D = 0; for (let h = 0; h < 8; h++) {
    const C = W.cells[c]; let t = max - D, ax = 0, sg = 1, ent = null; const inv = d.map(v => 1 / (Math.abs(v) < 1e-9 ? 1e-9 : v)), hit = (a, b, e) => { let lo = -1e9, hi = 1e9, k = 0; for (let i = 0; i < 3; i++) { let p = (a[i] - o[i]) * inv[i], q = (b[i] - o[i]) * inv[i]; if (p > q) [p, q] = [q, p]; if (p > lo) { lo = p; k = i } if (q < hi) hi = q } if (lo < hi && lo > 1e-4 && lo < t) { t = lo; ax = k; sg = d[k] > 0 ? -1 : 1; ent = e || null } };
    for (const B of C.bx) if (B.sd) hit(B.a, B.b); for (const e of W.dyn[c]) { if (!e.h || !e.v[0] || e.st === 'inv' || net && e.net) continue; const q = e.o || ZO; hit([0, 1, 2].map(i => e.p[i] - e.h[i] + q[i]), [0, 1, 2].map(i => e.p[i] + e.h[i] + q[i]), e) }
    let S = null; for (const s of C.sl) { const dn = dot(d, s.n); if (dn <= 1e-6) continue; const k = dot(sub(s.p, o), s.n) / dn; if (k < 0 || k > t) continue; const q = [0, 1, 2].map(i => o[i] + d[i] * k - s.p[i]), a = Math.abs(dot(q, s.r)), y = dot(q, s.u); if (a > s.w * s.s / 2 || y < 0 || y > s.h * s.s) continue; t = k; if (s.to >= 0 && open(s)) S = s; else { S = null; ax = s.n.findIndex(v => v); sg = -s.n[ax]; ent = null } }
    if (S) { const T = W.slots[S.to], m = W.T(S, T), k = T.s / S.s, q = [0, 1, 2].map(i => o[i] + d[i] * (t + 1e-3)); D += t; const nd = [m[0] * d[0] + m[4] * d[1] + m[8] * d[2], m[1] * d[0] + m[5] * d[1] + m[9] * d[2], m[2] * d[0] + m[6] * d[1] + m[10] * d[2]], l = Math.hypot(...nd); o = mp(m, q); d = nd.map(v => v / l); max = D + (max - D) * k; c = T.c; continue }
    if (t >= max - D - 1e-6) return null; return { c, p: [0, 1, 2].map(i => o[i] + d[i] * t), n: ax * 2 + (sg > 0 ? 0 : 1), d: D + t, e: ent, dir: d, h }
  } return null
}
