// Wildhex — боты-герои: союзники и соперники. Работают только у хоста.
import { F, HEROES, itemById, TOW, TI, TOTEM, RMAX, ULT_LV } from './data.js?v=3';
import { abOpen } from './data.js?v=3';

const BUY = [
  ['w2', 'v1', 'w4', 'v4', 'w1', 'w6', 'v3', 's2', 'v6', 'v5', 'w3', 'w5'],
  ['w1', 'w2', 'w3', 'v1', 'v4', 'w6', 'w5', 's2', 'v3', 'w4', 'v6'],
  ['s1', 's2', 's3', 'v1', 's5', 's4', 'v3', 's6', 'v2', 'v5', 'w2'],
  ['v1', 'v2', 'v3', 'w2', 'v5', 's2', 'w4', 's4', 'v6', 'w5', 'w1']
], RNG = [1.6, 25, 18, 7.5], UPS = [['e', 'q', 'alt', 'r'], ['q', 'r', 'e'], ['q', 'alt', 'r', 'e'], ['q', 'r', 'e']];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function botThink(sim, u, dt) {
  const b = u.b, i = u.inp, T = sim.t, A = sim.mode === 'arena', df = sim.df; b.rt -= dt;
  if (b.rt <= 0) { b.rt = .2 + Math.random() * .12; if (sim.shopOk(u)) for (const id of BUY[u.ty]) if (!u.it.includes(id)) { if (u.so >= itemById[id].$) sim.buy(u, id); else break } if (u.pts > 0) for (const k of UPS[u.ty]) if (sim.up(u, k)) break; if (u.al) decide(sim, u, b, A) }
  if (!u.al) { b.t = null; b.path = null; return }
  i.fire = 0; i.alt = 0; const t = b.t && b.t.al && sim.seen(u, b.t) ? b.t : null, stun = u.fl & F.STUN; let gx = b.gx, gz = b.gz;
  // ── прицел
  if (t) {
    const d = Math.hypot(t.x - u.x, t.z - u.z), sp = [40, 78, 50, 200][u.ty], q = d / sp; b.ea = (b.ea || 0) + dt * 1.7; const e = df.aim * d * (t.k === 0 ? 1 : .4), hy = t.k === 2 ? Math.min(t.h * .5, 3) : t.h * (u.ty === 1 && df.aim < .06 && t.k === 0 && u.id % 2 ? .8 : .55);
    i.aim.x = t.x + (t.vx || 0) * q + Math.sin(b.ea * 1.3 + u.id) * e; i.aim.y = t.y + hy + (u.ty === 1 ? 3.5 * q * q : 0) + Math.sin(b.ea * 2.1) * e * .4; i.aim.z = t.z + (t.vz || 0) * q + Math.cos(b.ea + u.id) * e; i.tgt = t.id;
    const wy = Math.atan2(i.aim.x - u.x, i.aim.z - u.z), wp = Math.atan2(i.aim.y - u.y - HEROES[u.ty].h * .8, d); i.yaw += wrap(wy - i.yaw) * Math.min(1, dt * 13); i.pitch += (wp - i.pitch) * Math.min(1, dt * 13); const al = Math.abs(wrap(wy - i.yaw)) < .2;
    const vis = b.los && T - b.seen > df.rt;
    if (vis && al && !stun) {
      const g = d - t.r; if (u.ty === 0) i.fire = g < 3.1 ? 1 : 0; else if (u.ty === 1) { const c = u.c.ch; i.alt = g > 20 ? 1 : 0; i.fire = c < (t.k === 0 || g > 14 ? .92 : .5) ? 1 : 0 } else if (u.ty === 2) i.fire = g < 42 ? 1 : 0; else i.fire = g < 17 ? 1 : 0;
      skills(sim, u, b, i, t, g, A)
    }
    // ── манёвры в бою
    if (b.st === 'fight') { const pr = t.k === 2 ? Math.max(RNG[u.ty], u.ty ? 9 : 0) + t.r : RNG[u.ty] + (t.boss ? 5 * (u.ty ? 1 : 0) : 0), dx = (t.x - u.x) / (d || 1), dz = (t.z - u.z) / (d || 1); if (T > (b.sT || 0)) { b.sT = T + .7 + Math.random() * 1.1; b.sd = Math.random() < .5 ? -1 : 1 } const f = d - t.r > pr + 1.5 ? 1 : d - t.r < pr - 2.5 && u.ty ? -.9 : 0; if (b.los && f < 1 || u.ty === 0 && d < 4) { i.mx = dx * f + dz * b.sd * .8; i.mz = dz * f - dx * b.sd * .8; b.mv = 1; if (Math.random() < dt * .25 * (t.k === 0 ? 1 : .3)) i.jump = 1; if (Math.random() < dt * .22 && t.k === 0) i.dash = 1; stuck(u, b, i, dt); return } gx = t.x; gz = t.z }
  } else i.tgt = 0;
  // ── дорога
  const D = Math.hypot(gx - u.x, gz - u.z); if (D < 1.6) { i.mx = i.mz = 0; b.mv = 0; b.path = null; if (!t && A) i.yaw += wrap((u.tm ? -Math.PI / 2 : Math.PI / 2) - i.yaw) * Math.min(1, dt * 3); return }
  if (!b.path || T > b.pT || Math.hypot(gx - b.px, gz - b.pz) > 4) { b.path = sim.map.path(u.x, u.z, gx, gz); b.pT = T + 2.5; b.px = gx; b.pz = gz }
  let p = b.path[0]; while (p && b.path.length > 1 && Math.hypot(p[0] - u.x, p[1] - u.z) < 1.3) { b.path.shift(); p = b.path[0] } if (!p) return;
  const dx = p[0] - u.x, dz = p[1] - u.z, l = Math.hypot(dx, dz) || 1; i.mx = dx / l; i.mz = dz / l; b.mv = 1; if (!t || b.st === 'run') { if (!t) { i.yaw += wrap(Math.atan2(dx, dz) - i.yaw) * Math.min(1, dt * 7); i.pitch *= .9 } if (D > 14 && u.c.st > (b.st === 'run' ? 1 : 2.6) && Math.random() < dt * 2) i.dash = 1 }
  if (b.st === 'run' && u.ty === 0 && !u.c.cd.q && D > 20) i.q = 1; if (b.st === 'run' && u.ty === 1 && !u.c.cd.e && t && Math.hypot(t.x - u.x, t.z - u.z) < 9) i.e = 1;
  // канатка с базы
  if (A && D > 40 && !u.c.zip && b.st !== 'run' && (u.tm ? u.x > 62 : u.x < -62) && !t) { const z = sim.map.zipNear(u.x, u.z); if (z && z.l === b.ln && z.d < 6) i.use = 1 }
  stuck(u, b, i, dt);
}
function stuck(u, b, i, dt) { b.sx ??= u.x; b.sz ??= u.z; b.sk = (b.sk || 0) + dt; if (b.sk > 1) { if (b.mv && Math.hypot(u.x - b.sx, u.z - b.sz) < .6 && !u.c.zip) { i.jump = 1; b.path = null; b.sd = -(b.sd || 1); b.jk = .5 } b.sx = u.x; b.sz = u.z; b.sk = 0 } if (b.jk > 0) { b.jk -= dt; const x = i.mx; i.mx = i.mz * b.sd; i.mz = -x * b.sd } }

function skills(sim, u, b, i, t, g, A) {
  const c = u.c.cd, big = t.k === 0 || t.boss || t.k === 3 && t.r > .8, n = r => { let k = 0; for (const q of sim.U) if (q.al && q.tm !== u.tm && q.k !== 2 && Math.hypot(q.x - t.x, q.z - t.z) < r) k++; return k }, near = r => { let k = 0; for (const q of sim.U) if (q.al && q.tm !== u.tm && q.k !== 2 && Math.hypot(q.x - u.x, q.z - u.z) < r) k++; return k }, R = abOpen(u, 'r') && !c.r; if (Math.random() > .12 + (1 - sim.df.rt)) return; if (t.k === 2) return;
  if (u.ty === 0) { if (!c.alt && g > 4 && g < 20 && big) i.altE = 1; else if (!c.e && g > 4 && g < 12 && (big || !A)) i.e = 1; else if (R && near(4.5) >= (A ? 1 : 3) && big | near(4.5) > 3 && u.hp < u.mh * .75) i.r = 1; else if (!c.q && g > 10 && g < 24 && t.k === 0) i.q = 1 }
  else if (u.ty === 1) { if (!c.e && g < 5.5) i.e = 1; else if (!c.q && g < 17 && (big || n(5) > 2)) i.q = 1; else if (R && g < 38 && (n(6) >= (A ? 2 : 5) || t.k === 0 && t.hp < t.mh * .6 || t.boss)) i.r = 1 }
  else if (u.ty === 2) { if (!c.q && g < 26 && (big || n(4) > 1)) i.q = 1; else if (!c.alt && g < 17 && (big || n(8) > 1)) i.altE = 1; else if (!c.e && g < 21 && (t.k === 0 || n(5) > 3 || t.boss)) i.e = 1; else if (R && g < 26 && (n(7) >= (A ? 2 : 6) || t.k === 0 && t.hp < t.mh * .55 || t.boss)) i.r = 1 }
  else { if (!c.q && g < 11 && g > 1.5 && big) i.q = 1; else if (!c.e && g < 7 && (big || n(6) > 2)) i.e = 1; else if (R && u.hp < u.mh * .6 && near(12) > (A ? 0 : 3)) i.r = 1; if (u.hp < u.mh * .55 && u.bar > 200 && u.c.rl > 0 && t.k === 0) i.alt = 1 }
}

function decide(sim, u, b, A) {
  const T = sim.t, me = u.tm, hf = u.hp / u.mh; let best = null, bs = -1e9;
  for (const t of sim.U) {
    if (!t.al || t.tm === me || !sim.seen(u, t) || !sim.vuln(t)) continue; const d = Math.hypot(t.x - u.x, t.z - u.z) - t.r; if (d > (t.k === 0 ? 40 : 32)) continue; let s;
    if (t.k === 0) s = 34 - d + (1 - t.hp / t.mh) * 18; else if (t.k === 1) s = 22 - d + (1 - t.hp / t.mh) * 6; else if (t.k === 3) { if (t.tm === 2) { if (!(t.agT > T) && !(b.camp && hf > .6)) continue; if (t.boss && sim.H.filter(h => h.al && h.tm === me && Math.hypot(h.x - t.x, h.z - t.z) < 22).length < 2) continue; s = 14 - d } else s = 26 - d + (Math.hypot(t.x, t.z) < 12 ? 10 : 0) + (t.boss ? 3 : 0) + (sim.map.nb && u.ty === 1 && t.fly ? 5 : 0) }
    else { const rg = TOW[t.ty].rg, tank = sim.U.some(q => q.al && q.tm === me && q.k === 1 && Math.hypot(q.x - t.x, q.z - t.z) < rg - 4) || t.hp < t.mh * .12 || (hf > .6 && !sim.H.some(h => h.al && h.tm !== me) && t.hp < t.mh * .7) || (sim.ecl && hf > .5 && sim.t % 60 < 30); if (!tank && d < rg + 3) { b.dang = T + .8 } if (!tank) continue; s = 19 - d + 6 }
    if (t === b.t) s += 5; if (s > bs) { bs = s; best = t }
  }
  if (best !== b.t) { b.t = best; b.seen = T } b.los = best ? sim.map.los(u.x, u.y + u.h * .8, u.z, best.x, best.y + Math.min(best.h, 3) * .7, best.z) : 0; if (!b.los) b.seen = T;
  // ── осада
  if (!A) {
    const g = sim.gs; if (g.ph === 'prep') { b.t = null; const i = (g.w * 2 + u.slot * 2) % 6, lv = g.pads[i]; if (g.w > 0 && lv < 3 && u.so > TOTEM[lv][0] + (u.it.length < 3 ? 900 : 250)) { const p = sim.map.pads[i]; b.gx = p.x; b.gz = p.z + 1.6; b.st = 'go'; if (Math.hypot(p.x - u.x, p.z - u.z) < 3.2) u.inp.use = 1; return } const a = u.slot * 2.1 + .4; b.gx = Math.cos(a) * 8; b.gz = Math.sin(a) * 8; b.st = 'go'; return }
    const dead = sim.H.find(h => !h.al && h.tm === me && Math.hypot(h.x - u.x, h.z - u.z) < 26); if (dead && hf > .45) { b.gx = dead.x; b.gz = dead.z; b.st = 'go'; return }
    if (hf < .28 && !(b.st === 'run' && hf > .5)) { b.st = 'run'; b.gx = -Math.sign(u.x) * 5; b.gz = -Math.sign(u.z) * 5; return }
    if (best && Math.hypot(best.x, best.z) < 40) { b.st = 'fight'; return } const G = sim.map.gates[(g.gt || [0])[u.slot % (g.gt || [0]).length]]; b.st = 'go'; b.gx = G.x * .34; b.gz = G.z * .34; if (best && Math.hypot(best.x, best.z) >= 40) b.t = u.ty === 1 ? best : null; return;
  }
  // ── 3 на 3
  const base = sim.map.base[me], dir = me ? -1 : 1; if (b.st === 'run' ? hf < .85 : hf < (u.ty === 3 ? .26 : .32)) { b.st = 'run'; b.gx = base.x; b.gz = base.z; return }
  const next = BUY[u.ty].find(k => !u.it.includes(k)); if (next && u.so > itemById[next].$ * 1.6 + 700 && (!best || best.k !== 0) && T > (b.shT || 0)) { b.st = 'shop'; b.gx = base.x; b.gz = base.z; if (sim.shopOk(u)) b.shT = T + 45; else if (!best) return; else if (Math.hypot(best.x - u.x, best.z - u.z) > 14) return }
  if (T > (b.lT || 0)) { b.lT = T + 9 + Math.random() * 5; const thr = [0, 1].map(l => { let m = 0; for (const q of sim.U) if (q.al && q.k === 1 && q.tm !== me && q.ln === l) m += q.x * dir < -24 ? 2 : .3; for (const h of sim.H) if (h.al && h.tm === me && h !== u && h.b && h.b.ln === l) m -= 2.5; return m }); if (u.slot === 2 || Math.abs(thr[0] - thr[1]) > 5) b.ln = thr[0] >= thr[1] ? 0 : 1; else b.ln = u.slot; b.camp = u.slot === 2 && Math.random() < .5 ? sim.camps.find(c => c.m[0] !== 'ent' && c.x * dir < 8 && c.u.some(q => q.al)) : null; if (sim.camps[0].u.some(q => q.al && q.hp < q.mh * .9 || q.al && u.lv > 6) && Math.random() < .35) b.camp = sim.camps[0] }
  if (best && (best.k !== 0 || (hf > .4 && !(b.dang > T && Math.hypot(best.x - u.x, best.z - u.z) > 12)))) { b.st = 'fight'; return }
  if (b.camp && b.camp.u.some(q => q.al)) { b.st = 'go'; b.gx = b.camp.x; b.gz = b.camp.z; if (Math.hypot(b.gx - u.x, b.gz - u.z) < 17) { b.t = b.camp.u.find(q => q.al); b.los = 1; b.st = 'fight' } return } b.camp = null;
  let f = null; for (const q of sim.U) if (q.al && q.k === 1 && q.tm === me && q.ln === b.ln && (!f || q.x * dir > f.x * dir)) f = q; const own = sim.solids.filter(s => s.al && s.tm === me && (s.ln === b.ln || s.ln < 0)).sort((p, q) => q.x * dir - p.x * dir)[0];
  b.st = 'go'; if (f && f.x * dir > own.x * dir - 6) { b.gx = f.x - dir * 4; b.gz = f.z } else { b.gx = own.x + dir * 3; b.gz = own.z * .94 }
}
