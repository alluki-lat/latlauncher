// Вольер 8 — движение робота: одинаково для игрока и бота, считает владелец
export const FL = { RUN: 1, CR: 2, AIR: 4, LAMP: 8, TAB: 16, TUM: 32, SLOW: 64 };
export const WALK = 3.3, RUN = 5.7, CROUCH = 1.65, RAD = .29;
export function move(map, p, I, dt, S) {
  let sp = 0; p.vx = p.vx || 0; p.vz = p.vz || 0; p.vy = p.vy || 0; if (p.stam === undefined) p.stam = S.stam;
  if (p.tum > 0) { p.tum -= dt; const f = p.gr ? Math.exp(-dt * 3.2) : 1; p.vx *= f; p.vz *= f; p.run = p.cr = 0 }
  else {
    const l = Math.hypot(I.mx, I.mz), mv = l > .08; p.cr = I.cr ? 1 : 0; const wr = I.run && !p.cr && mv; if (p.tired && p.stam > S.stam * .3) p.tired = 0; p.run = wr && !p.tired ? 1 : 0;
    if (p.run) { p.stam -= 14 * dt; p.rest = .7; if (p.stam <= 0) { p.stam = 0; p.tired = 1 } } else { p.rest = (p.rest || 0) - dt; if (p.rest <= 0) p.stam = Math.min(S.stam, p.stam + (mv ? 13 : 22) * dt) }
    sp = (p.cr ? CROUCH : p.run ? RUN : WALK) * Math.min(1, l) * (p.slow || 1) * (p.car ? .86 : 1); const k = 1 - Math.exp(-dt * (p.gr ? 13 : 2.4)), tx = mv ? I.mx / l * sp : 0, tz = mv ? I.mz / l * sp : 0; p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k;
    if (I.jump && p.gr) { p.vy = 5.9; p.gr = 0; p.jt = 1 }
  }
  p.x += p.vx * dt; p.z += p.vz * dt; const wall = map.push(p, RAD, p.cr ? .95 : 1.25); if (wall && p.tum > 0) { const d = p.vx * p.nx + p.vz * p.nz; if (d < 0) { p.vx -= 1.5 * d * p.nx; p.vz -= 1.5 * d * p.nz } }
  p.vy -= 17 * dt; p.y += p.vy * dt; const f = map.floor(p.x, p.z, p.y); p.land = 0;
  if (p.y <= f + .001 || (p.gr && p.vy <= 0 && p.y - f < .30)) { if (!p.gr && p.vy < -3) p.land = -p.vy; p.y = f; p.vy = p.gr ? -.5 : (p.tum > 0 && p.vy < -3 ? -p.vy * .32 : -.5); p.gr = p.vy <= 0 ? 1 : 0 } else p.gr = 0;
  return sp
}
export const flags = p => (p.run ? 1 : 0) | (p.cr ? 2 : 0) | (p.gr ? 0 : 4) | (p.lamp ? 8 : 0) | (p.tab ? 16 : 0) | (p.tum > 0 ? 32 : 0) | (p.slow && p.slow < 1 ? 64 : 0);
export const setFlags = (p, f) => { p.run = f & 1; p.cr = f & 2 ? 1 : 0; p.gr = f & 4 ? 0 : 1; p.lamp = f & 8 ? 1 : 0; p.tab = f & 16 ? 1 : 0; p.tumF = f & 32 ? 1 : 0 };
