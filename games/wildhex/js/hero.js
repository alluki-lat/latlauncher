// Wildhex — управление героем. Работает на стороне владельца (игрок у себя, боты у хоста):
// движение, перезарядки, патроны. Наружу отдаёт действия emit({k,...}), урон считает только хост.
import { F, OWN, HEROES, abCd, abOpen } from './data.js?v=3';
import { clamp } from './map.js?v=3';

export const newCtl = u => ({ cd: { alt: 0, q: 0, e: 0, r: 0 }, ft: 0, ch: 0, am: HEROES[u.ty].am, rl: 0, cb: 0, cbT: 0, st: 3, dT: 0, dx: 0, dz: 0, kb: 0, zip: null, slam: 0, chg: 0, brk: 0, was: 0, aj: 0, co: 0, lhp: 0 });
export const blankInp = () => ({ mx: 0, mz: 0, jump: 0, dash: 0, fire: 0, alt: 0, altE: 0, q: 0, e: 0, r: 0, rl: 0, use: 0, yaw: 0, pitch: 0, aim: { x: 0, y: 0, z: 0 }, tgt: 0 });
const fwd = y => [Math.sin(y), Math.cos(y)];

export function muzzle(u, yaw) { const [s, c] = fwd(yaw), H = HEROES[u.ty]; return [u.x - c * .38 + s * .55, u.y + H.h * .74, u.z + s * .38 + c * .55] }
export function aimDir(u, inp) {
  const o = muzzle(u, inp.yaw), a = inp.aim; let x = a.x - o[0], y = a.y - o[1], z = a.z - o[2], l = Math.hypot(x, y, z); const [s, c] = fwd(inp.yaw), cp = Math.cos(inp.pitch);
  if (l < 1.4 || x * s + z * c < 0) { x = s * cp; y = Math.sin(inp.pitch); z = c * cp; l = 1 } return { o, d: [x / l, y / l, z / l] }
}
// Точка на земле под прицелом, не дальше max
export function groundPt(env, u, inp, max) { let x = inp.aim.x - u.x, z = inp.aim.z - u.z; const l = Math.hypot(x, z) || 1, k = Math.min(1, max / l); x = u.x + x * k; z = u.z + z * k; return [x, env.map.floor(x, z, Math.max(inp.aim.y, u.y) + 1), z] }

// Что сделает кнопка «действие»: канатка, тотем
export function useOf(env, u) {
  if (!u.al) return null; if (u.c && u.c.zip) return { t: 'off', n: 'Спрыгнуть' };
  if (env.map.zip) { const z = env.map.zipNear(u.x, u.z); if (z && z.d < 6.5) return { t: 'zip', n: 'Канатка', z } }
  if (env.map.pads) for (let i = 0; i < env.map.pads.length; i++) { const p = env.map.pads[i]; if (Math.hypot(p.x - u.x, p.z - u.z) < 3.4) return { t: 'pad', i, lv: (env.gs.pads || [])[i] || 0 } }
  return null;
}

export function heroStep(env, u, inp, dt, emit) {
  const c = u.c, S = u.S, H = HEROES[u.ty], m = env.map, fl = u.fl;
  for (const k in c.cd) c.cd[k] = Math.max(0, c.cd[k] - dt);
  c.st = Math.min(S.st, c.st + dt / 3.4); c.ft = Math.max(0, c.ft - dt); if (c.cbT > 0 && (c.cbT -= dt) <= 0) c.cb = 0;
  if (!u.al) { c.zip = null; c.chg = c.slam = c.ch = c.dT = c.kb = c.rl = 0; c.am = H.am; c.was = 0; u.of = 0; u.vx = u.vy = u.vz = 0; c.lhp = 0; return }
  const stun = !!(fl & F.STUN), root = !!(fl & F.ROOT); u.yw = inp.yaw; u.pt = inp.pitch;
  const hurt = c.lhp && u.hp < c.lhp - 1; c.lhp = u.hp;
  const [fs, fc] = fwd(inp.yaw), done = () => { u.of = (c.zip ? F.ZIP : 0) | (u.gr ? 0 : F.AIR) | (c.ch > 0 ? F.BOW : 0) | (c.rl > 0 ? F.RLD : 0) | (c.blk ? F.BLK : 0) | (u.ty === 1 && inp.alt ? F.AIM : 0) };
  // ── канатка
  if (c.zip) {
    const z = c.zip; z.v = Math.min(27, z.v + 40 * dt); z.s += z.d * z.v * dt; const p = m.zipAt(z.l, clamp(z.s, 0, m.zipLen(z.l))), ty = p.y - H.h - .45; u.x += (p.x - u.x) * Math.min(1, dt * 14); u.z += (p.z - u.z) * Math.min(1, dt * 14); u.y += (ty - u.y) * Math.min(1, dt * 9); u.vx = p.dx * z.d * z.v; u.vz = p.dz * z.d * z.v; u.vy = 0; u.gr = 0;
    const L = m.zipLen(z.l), lim = env.zipLim(z.l, u.tm), over = z.d > 0 ? z.s > Math.min(L - 5, u.tm === 0 ? lim : L) : z.s < Math.max(5, u.tm === 1 ? lim : 0);
    if (inp.jump || inp.use || stun || over || (hurt && z.v > 8)) { c.zip = null; u.vx *= .35; u.vz *= .35; u.vy = inp.jump ? 5 : 0 } done(); return;
  }
  if (inp.use && !stun && env.map.zip) { const q = useOf(env, u); if (q && q.t === 'zip') { const p = m.zipAt(q.z.l, q.z.s), d = p.dx * fs + p.dz * fc >= 0 ? 1 : -1, lim = env.zipLim(q.z.l, u.tm); if (!(u.tm === 0 && d > 0 && q.z.s > lim) && !(u.tm === 1 && d < 0 && q.z.s < lim)) { c.zip = { l: q.z.l, s: q.z.s, d, v: 6 }; c.ch = 0; c.rl = 0; emit({ k: 'fx', a: 'zip' }); done(); return } } }
  else if (inp.use && !stun && env.map.pads) { const q = useOf(env, u); if (q && q.t === 'pad') emit({ k: 'pad', i: q.i }) }

  // ── движение
  let mx = inp.mx, mz = inp.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml } if (stun) mx = mz = 0;
  c.blk = 0; if (u.ty === 3 && inp.alt && !stun && c.chg <= 0) { if (u.bar <= 0) c.brk = 1; else if (u.bar > 160) c.brk = 0; if (!c.brk) c.blk = 1 }
  let sp = S.sv; if (fl & F.INV) sp *= 1.3; if (fl & F.WHIRL) sp *= 1.25; if (c.blk) sp *= .58; if (fl & F.SLOW) sp *= 1 - (u.slp || .4); if (c.ch > 0) sp *= inp.alt ? .55 : .8; if (root) sp = 0;
  if (inp.dash && c.st >= 1 && !root && !stun && c.dT <= 0 && c.chg <= 0) { c.st--; c.dT = .2; const l = Math.hypot(mx, mz); c.dx = l > .1 ? mx / l : fs; c.dz = l > .1 ? mz / l : fc; emit({ k: 'fx', a: 'dash' }) }
  if (c.chg > 0) { c.chg -= dt; u.vx = fs * 19; u.vz = fc * 19; if (stun || root) c.chg = 0 }
  else if (c.dT > 0) { c.dT -= dt; u.vx = c.dx * 23; u.vz = c.dz * 23; if (u.vy < 0) u.vy *= .5; if (c.dT <= 0) { u.vx *= .45; u.vz *= .45 } }
  else { const a = c.kb > 0 ? 7 : u.gr ? 62 : 20, tx = mx * sp, tz = mz * sp; c.kb -= dt; const ex = tx - u.vx, ez = tz - u.vz, e = Math.hypot(ex, ez), k = e > 0 ? Math.min(1, a * dt / e) : 0; u.vx += ex * k; u.vz += ez * k }
  c.co = u.gr ? .1 : c.co - dt;
  if (inp.jump && !root && !stun) { if (c.co > 0) { u.vy = 8.6; c.co = 0; u.gr = 0; emit({ k: 'fx', a: 'jump' }) } else if (c.st >= 1 && c.aj < 1) { c.st--; c.aj++; u.vy = 8.2; emit({ k: 'fx', a: 'jump2' }) } }
  u.vy -= 23 * dt; const n = Math.max(1, Math.ceil(Math.hypot(u.vx, u.vz) * dt / .35)), d = dt / n;
  for (let i = 0; i < n; i++) { u.x += u.vx * d; u.z += u.vz * d; m.push(u, u.r); for (const s of env.solids) { if (!s.al || u.y > s.y + s.h - .5) continue; const dx = u.x - s.x, dz = u.z - s.z, D = Math.hypot(dx, dz), R = s.r + u.r; if (D < R && D > .001) { u.x = s.x + dx / D * R; u.z = s.z + dz / D * R } } }
  u.y += u.vy * dt; const f = m.floor(u.x, u.z, u.y), wasG = u.gr;
  if (u.vy <= 0 && u.y <= f + (wasG ? .5 : .02)) { u.y = f; u.vy = 0; u.gr = 1; c.aj = 0; if (c.slam) { c.slam = 0; emit({ k: 'e', p: [u.x, u.y, u.z] }) } } else { u.gr = 0; if (u.y < f) { u.y = f; u.gr = 1; u.vy = 0 } }

  // ── оружие
  if (stun) { c.ch = 0; c.was = 0; done(); return }
  const busy = c.chg > 0 || c.slam || (fl & F.WHIRL), A = () => aimDir(u, inp);
  if (H.am) { if (c.rl > 0) { if ((c.rl -= dt) <= 0) c.am = H.am } else if (c.am <= 0 || (inp.rl && c.am < H.am)) { c.rl = H.rl / Math.sqrt(S.as); emit({ k: 'fx', a: 'rld' }) } }
  if (u.ty === 0 && inp.fire && c.ft <= 0 && !busy) { const t = env.by(inp.tgt); if (t && t.al) { const dx = t.x - u.x, dz = t.z - u.z, D = Math.hypot(dx, dz) - t.r; if (D > 1.6 && D < 5.5 && !root) { u.vx += dx / (D + t.r) * 8; u.vz += dz / (D + t.r) * 8 } } emit({ k: 'p', c: c.cb, ...A() }); c.ft = [.42, .42, .66][c.cb] / S.as; c.cb = (c.cb + 1) % 3; c.cbT = 1.1 }
  if (u.ty === 1 && !busy) { if (inp.fire && c.ft <= 0) c.ch = Math.min(1, Math.max(c.ch, .001) + dt * S.as / .78); else if (!inp.fire && c.was && c.ch > 0) { emit({ k: 'p', c: Math.max(.18, c.ch), z: inp.alt ? 1 : 0, ...A() }); c.ch = 0; c.ft = .2 / S.as } if (!inp.fire) c.ch = 0; c.was = inp.fire }
  if (u.ty === 2 && inp.fire && c.ft <= 0 && c.am > 0 && c.rl <= 0) { emit({ k: 'p', ...A() }); c.am--; c.ft = .205 / S.as }
  if (u.ty === 3 && inp.fire && c.ft <= 0 && c.am > 0 && c.rl <= 0 && !c.blk && !busy) { emit({ k: 'p', ...A() }); c.am--; c.ft = .8 / S.as }

  // ── способности
  const cast = k => { c.cd[k] = abCd(u, k); c.ft = Math.max(c.ft, .22); if (u.ty === 2 && H.am) { c.am = H.am; c.rl = 0 } }, ok = (k, on) => on && c.cd[k] <= 0 && abOpen(u, k) && !busy;
  if (H.ab.alt.cd && ok('alt', inp.altE)) { emit({ k: 'alt', t: inp.tgt || 0, ...A() }); cast('alt') }
  if (ok('q', inp.q)) { if (u.ty === 3) { c.chg = .72; c.blk = 0 } if (u.ty === 1) { u.vx -= fs * 5; u.vz -= fc * 5 } emit({ k: 'q', ...A() }); cast('q') }
  else if (ok('e', inp.e) && !(root && u.ty !== 2)) {
    if (u.ty === 0) { const fr = [u.x, u.y, u.z], t = env.by(inp.tgt); let x, z, y = u.y;
      if (t && t.al && t.k !== 2 && Math.hypot(t.x - u.x, t.z - u.z) < 14) { const D = t.r + 1.15; x = t.x - Math.sin(t.yw) * D; z = t.z - Math.cos(t.yw) * D; y = t.fly ? m.h(x, z) : t.y; inp.yawTo = Math.atan2(t.x - x, t.z - z) }
      else { const D = Math.max(.5, m.ray(u.x, u.y + 1, u.z, fs, 0, fc, 10.5) - .6); x = u.x + fs * D; z = u.z + fc * D; y = Math.max(u.y, m.h(x, z)) }
      u.x = x; u.z = z; u.y = y + .3; m.push(u, u.r); u.y = Math.max(m.floor(u.x, u.z, u.y + 1), m.h(u.x, u.z)); u.vx *= .3; u.vz *= .3; emit({ k: 'e', f: fr, p: [u.x, u.y, u.z], t: t ? t.id : 0 }); cast('e') }
    if (u.ty === 1) { const p = [u.x, u.y, u.z]; u.vx = -fs * 15; u.vz = -fc * 15; u.vy = 6.4; u.gr = 0; c.kb = .5; emit({ k: 'e', p }); cast('e') }
    if (u.ty === 2) { emit({ k: 'e', p: groundPt(env, u, inp, 24) }); cast('e') }
    if (u.ty === 3) { u.vx = fs * 10; u.vz = fc * 10; u.vy = 9.2; u.gr = 0; c.slam = 1; c.kb = .8; emit({ k: 'fx', a: 'leap' }); cast('e') }
  }
  else if (ok('r', inp.r)) { emit({ k: 'r', p: u.ty === 1 ? groundPt(env, u, inp, 45) : u.ty === 2 ? groundPt(env, u, inp, 28) : [u.x, u.y, u.z] }); cast('r') }
  done();
}
export const reward = (u, k) => { if (u.c) u.c.cd[k] = 0 };
