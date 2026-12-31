// Project Greenhouse — движение подрядчика по шару: ходьба, прыжок, ранец, камни, вода. Одинаково у хоста и гостей
import { step, tang, ang, dot, anyT } from './planet.js?v=2';
import { PL, KITS } from './data.js?v=2';
/** числа игрока с учётом стартового варианта и особых условий */
export function stats(kit, mods = []) { const k = (KITS[kit] || KITS.std).s, q = (n, d = 1) => k[n] ?? d; return { hp: Math.round(PL.hp * q('hp')), air: PL.air * q('air') * (mods.includes('air') ? .65 : 1), bag: Math.round(PL.bag * q('bag')), ammo: PL.ammo, walk: PL.walk * q('walk'), run: PL.run * q('walk'), carry: PL.carry * q('walk'), jump: PL.jump * q('jump'), jet: PL.jet * q('jet'), mine: PL.mine * q('mine'), spray: PL.spray * q('spray'), dps: PL.dps * q('dps'), rad: q('rad'), stab: q('stab') * (mods.includes('frg') ? 1.4 : 1), seeds: q('seeds', 0) } }
export function spawn(P, p, n, f) { p.n = n.slice(); p.r = P.ground(n); p.f = f ? tang(f, n) : anyT(n); p.v = [0, 0, 0]; p.vr = 0; p.gr = 1; p.jt = 0; p.jet = 0; p.jh = 0; return p }
const water = 1.02;
/** J: m — желаемое направление (касательный вектор длиной 0..1), run, jump, carry. wl — уровень воды */
export function move(P, p, J, dt, S, wl) {
  const R = P.R; let sp = J.carry ? S.carry : J.run ? S.run : S.walk; const deep = p.r < wl - .45; if (deep) sp *= .68; if (p.slow) sp *= p.slow; const w = J.m, k = p.gr ? 44 : 10, dx = w[0] * sp - p.v[0], dy = w[1] * sp - p.v[1], dz = w[2] * sp - p.v[2], l = Math.hypot(dx, dy, dz), q = l > 1e-6 ? Math.min(1, k * dt / l) : 0; p.v[0] += dx * q; p.v[1] += dy * q; p.v[2] += dz * q; p.land = 0;
  if (J.jump && !p.jh && p.gr && !J.carry) { p.vr = S.jump; p.gr = 0; p.jt = S.jet; p.jmp = 1 } p.jet = 0; if (J.jump && p.jh && !p.gr && p.jt > 0 && p.vr < 2.4 && !J.carry) { p.vr = Math.min(3.6, p.vr + (PL.jetA) * dt); p.jt -= dt; p.jet = 1 } p.jh = J.jump ? 1 : 0;
  const s = Math.hypot(p.v[0], p.v[1], p.v[2]); let n = p.n, stuck = 0; if (s > .01) { const t = [p.v[0] / s, p.v[1] / s, p.v[2] / s]; n = step(p.n, tang(t, p.n), s * dt / p.r) }
  // камни, постройки, столбы: круглые, выталкивают в сторону
  for (const o of P.grid.at(n)) { if (o.amt === 0 || o.gone) continue; const rr = o.r + .36, d = ang(o.n, n) * R; if (d >= rr || p.r > (o.g ?? R) + (o.h ?? 1.7 * (o.s || 1))) continue; const a = tang([n[0] - o.n[0], n[1] - o.n[1], n[2] - o.n[2]], o.n); n = step(o.n, a, rr / R); stuck = 1 }
  // в гору шаг короче: скорость держится вдоль склона, поэтому стен на планете нет
  let hold = Math.max(P.ground(n), wl - water); if (p.gr) { const d = ang(n, p.n) * R, h = hold - p.r; if (h > .01 && d > 1e-5) { const q = h / d, k = 1 / Math.sqrt(1 + q * q); if (k < .97) { n = step(p.n, tang([n[0] - p.n[0], n[1] - p.n[1], n[2] - p.n[2]], p.n), d * k / R); hold = Math.max(P.ground(n), wl - water) } } if (hold - p.r < -.55) { p.gr = 0; p.vr = 0; p.jt = Math.max(p.jt, S.jet * .5) } else p.r = hold } else { p.vr -= PL.grav * dt; p.r += p.vr * dt; if (p.r <= hold) { p.land = Math.max(.1, -p.vr); p.r = hold; p.vr = 0; p.gr = 1 } }
  if (n !== p.n) { const m = Math.hypot(p.v[0], p.v[1], p.v[2]); if (m > 1e-5) { const t = tang(p.v, n), c = Math.max(0, dot(t, p.v) / m); p.v = [t[0] * m, t[1] * m, t[2] * m]; if (stuck) for (let i = 0; i < 3; i++) p.v[i] *= .98 * (.6 + .4 * c) } p.f = tang(p.f, n); p.n = n } p.spd = Math.hypot(p.v[0], p.v[1], p.v[2]); return p
}
