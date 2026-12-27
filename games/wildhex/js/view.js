// Wildhex — сцена матча: юниты, камера, прицел, события → эффекты
import { T, lit, HRIG, MRIG, MINIRIG, TRIG, Solo, Crowd, UNI, G } from './models.js?v=2';
import { World, buildTree, THEME } from './world.js?v=2';
import { Fx } from './fx.js?v=2';
import { poseHero, poseMon, poseTow, actDur } from './anim.js?v=2';
import { F, HEROES, MON, MINI, TOW, TI, TEAM } from './data.js?v=2';
import { rayCap } from './sim.js?v=2';

const rigs = {}, rig = k => rigs[k] ||= HRIG[k](), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), CC = new T.Color(), lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const PALE = { imp: ['#8aac4a', '#5a7a34', '#ffd23e'], wolf: ['#3a4468', '#5a6794', '#6fe0ff'], shroom: ['#e0412f', '#f0e2c4'], spit: ['#c0407a', '#4a9a5a', '#a8ff4a'], brute: ['#6e4e36', '#4a3426', '#5a9a3a'], wisp: ['#8affff', '#2a6aa8'], shaman: ['#6a4a86', '#f0e6cc', '#c8ff5a'], ent: ['#6a4a34', '#4a8a3a', '#7dffb0'], queen: ['#7a3a8a', '#c8ff5a', '#ff6ad0'], king: ['#e8dcc0', '#8a2a3a', '#ff7a2a'] };
const RINGG = new T.RingGeometry(.56, .66, 20).rotateX(-Math.PI / 2);

export class View {
  constructor(cv, q) { this.cv = cv; this.q = q; this.r = new T.WebGLRenderer({ canvas: cv, antialias: q > 0, powerPreference: 'high-performance' }); this.r.toneMapping = T.ACESFilmicToneMapping; this.r.shadowMap.enabled = q > 0; this.r.shadowMap.type = T.PCFShadowMap; this.cam = new T.PerspectiveCamera(70, 1, .1, 420); this.scene = new T.Scene(); this.act = new Map(); this.cr = {}; this.t = 0; this.crowdMat = lit({ rim: .55 }); this.ck = { d: 4, f: 72, y: 0, k: 0, rx: 0 }; this.size() }
  size() { const w = innerWidth, h = innerHeight, m = [1, 1.5, 2][this.q]; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, m) * (this.rs || 1)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h }
  start(map) { this.stop(); this.map = map; this.world = new World(this.scene, map, this.q); this.fx = new Fx(this.scene, this.q); this.r.toneMappingExposure = THEME[map.mode].exp; this.t = 0 }
  stop() { if (this.world) { this.world.dispose(); this.fx.clear(); for (const m of this.fx.im) this.scene.remove(m); for (const l of this.fx.li) this.scene.remove(l) } for (const a of this.act.values()) this.drop(a); this.act.clear(); for (const k in this.cr) { for (const m of this.cr[k].ms) { this.scene.remove(m); m.dispose() } } this.cr = {}; this.world = null }
  drop(a) { if (a.s) this.scene.remove(a.s.root); if (a.ring) this.scene.remove(a.ring); if (a.g) this.scene.remove(a.g); if (a.tomb) this.scene.remove(a.tomb); if (a.shl) this.scene.remove(a.shl) }

  hero(ty) { const s = new Solo(rig(ty), lit({ rim: .5 }), this.q > 0); return s }
  mk(u) {
    const a = { id: u.id, k: u.k, ty: u.ty, px: u.x, pz: u.z, py: u.y, sp: 0, vx: 0, vz: 0, act: '', at: 0, as: 1, hp: u.hp, fl: 0, ph: Math.random() * 6, yw: u.yw, ay: 0, hit: 0, t0: this.t };
    if (u.k === 0) { a.s = this.hero(u.ty); this.scene.add(a.s.root); a.A = { p: a.s.p, in: a.s.in }; a.ring = new T.Mesh(RINGG, new T.MeshBasicMaterial({ color: CC.clone().set(TEAM[u.tm].c), transparent: true, opacity: .75, depthWrite: false })); this.scene.add(a.ring) }
    else if (u.k === 2) { const id = TOW[u.ty].id; a.tid = id; if (id === 'tree') { a.g = buildTree(); a.g.position.set(u.x, u.y - .4, u.z); this.scene.add(a.g) } else { const m = lit({ rim: .3 }); a.s = new Solo(TRIG[id](u.tm), m); a.s.root.position.set(u.x, u.y, u.z); a.s.root.rotation.y = id === 'totem' ? Math.atan2(u.x, u.z) : u.yw; this.scene.add(a.s.root); a.A = { p: a.s.p } } }
    this.act.set(u.id, a); return a;
  }
  crowd(u) { const id = u.k === 1 ? 'mini' + u.ty + '_' + u.tm : MON[u.ty].id; return this.cr[id] ||= new Crowd(u.k === 1 ? MINIRIG(u.ty, u.tm) : MRIG[id](), MON[u.ty] && u.k === 3 && MON[u.ty].boss ? 3 : 48, this.crowdMat, this.scene) }

  // Синхронизация картинки с состоянием игры
  sync(W, me, dt) {
    this.t += dt; const t = this.t, seen = this.seen ||= new Set(); seen.clear(); for (const k in this.cr) this.cr[k].begin();
    for (const u of W.U) {
      if (u.k !== 0 && !u.al) continue; seen.add(u.id); const a = this.act.get(u.id) || this.mk(u);
      const ix = dt > 0 ? (u.x - a.px) / dt : 0, iz = dt > 0 ? (u.z - a.pz) / dt : 0, jmp = Math.hypot(u.x - a.px, u.z - a.pz) > 6, k = 1 - Math.exp(-dt * 12); if (!jmp) { a.vx += (ix - a.vx) * k; a.vz += (iz - a.vz) * k } a.vy = dt > 0 ? (u.y - a.py) / dt : 0; a.px = u.x; a.pz = u.z; a.py = u.y; a.sp = Math.min(14, Math.hypot(a.vx, a.vz)); if (a.act) { a.at += dt; if (a.at > actDur(a.act) / a.as + .02) a.act = '' }
      if (u.hp < a.hp - .5) a.hit = 1; a.hp = u.hp; a.hit = Math.max(0, a.hit - dt * 7); a.yw += wrap(u.yw - a.yw) * (u === me ? 1 : 1 - Math.exp(-dt * 16));
      if (u.k === 0) this.heroUp(u, a, me, dt, t);
      else if (u.k === 2) { if (a.tid === 'tree') { const f = a.hit * .3; a.g.mats[0].uF.value = f; a.g.mats[1].uF.value = f * .6; a.g.leaf.rotation.y = Math.sin(t * .3) * .02; a.g.leaf.position.y = Math.sin(t * .8) * .08 } else { a.s.mat.uF.value = a.hit * .35; poseTow(a.tid, a.A, { t: t + a.id, act: a.act, at: a.at, ay: wrap(a.ay - a.s.root.rotation.y) }); if (a.tid === 'totem') { const l = (W.gs.pads || [])[u.ln] || 1; a.s.in.scale.setScalar(.8 + l * .22) } } }
      else {
        const C = this.crowd(u), sc = u.sc || 1, id = u.k === 1 ? MINI[u.ty].id : MON[u.ty].id, grow = Math.min(1, (t - a.t0) * 3 + .05); a.ph += dt * a.sp * (u.k === 1 ? 2.1 : id === 'ent' || id === 'king' ? .62 : id === 'brute' ? 1.1 : id === 'wolf' ? 1.5 : 1.9 / sc); poseMon(id, C, { ph: a.ph, sp: a.sp, act: a.act, at: a.at, t: t + u.id * 1.7, stun: u.fl & (F.STUN | F.ROOT) });
        Q.setFromEuler(E.set(0, a.yw, 0)); M4.compose(V.set(u.x, u.y - (u.k === 3 && MON[u.ty].fly ? .4 : 0), u.z), Q, S.setScalar(sc * grow)); const f = 1 + a.hit * 1.8; CC.setRGB(f, f, f); if (u.el) { CC.r *= 1.35; CC.g *= 1.02; CC.b *= .7 } if (u.fl & F.SLOW) { CC.r *= .6; CC.b *= 1.4 } if (u.fl & F.RAGE) { CC.r *= 1.3; CC.g *= 1.15 } C.put(M4, CC);
      }
      this.status(u, a, dt, t);
    }
    for (const [id, a] of this.act) if (!seen.has(id)) { this.drop(a); this.act.delete(id) } for (const k in this.cr) this.cr[k].end();
  }
  heroUp(u, a, me, dt, t) {
    const foe = me && u.tm !== me.tm, inv = u.al && u.fl & F.INV, root = a.s.root; root.position.set(u.x, u.y, u.z); root.rotation.y = a.yw; root.visible = !(foe && inv) && !(a.dead > 3);
    a.dead = u.al ? 0 : (a.dead || 0) + dt; const s = Math.sin(a.yw), c = Math.cos(a.yw), sp = a.sp || 1; if (u.fl & F.BOW) a.ch = Math.min(1, (a.ch || 0) + dt * (u.S ? u.S.as : 1) / .78); else a.ch = 0; if (u === me && u.c) a.ch = u.c.ch;
    const st = { sp: u.fl & F.ZIP ? 0 : a.sp, lf: (a.vx * s + a.vz * c) / sp, lr: (a.vx * c - a.vz * s) / sp, gr: !(u.fl & F.AIR), vy: a.vy, pt: u.al ? u.pt || 0 : 0, fl: u.al ? u.fl : 0, act: a.act, at: a.at, as: a.as, ch: a.ch, t, dead: !u.al }; poseHero(u.ty, a.A, st, dt);
    const m = a.s.mat, op = inv ? .38 : u === me && this.ck.near ? .3 : 1; m.opacity = op; if (m.transparent !== op < 1) { m.transparent = op < 1; m.needsUpdate = true } m.uF.value = a.hit * .4; m.uC.value.set(foe ? '#fff2e0' : '#ff6a5a');
    a.ring.visible = root.visible && !!u.al; a.ring.position.set(u.x, (u.fl & F.AIR ? this.map.h(u.x, u.z) : u.y) + .07, u.z); a.ring.scale.setScalar(u.r / .42); a.ring.material.color.set(u === me ? '#ffffff' : foe ? '#ff4a3a' : TEAM[u.tm].c); a.ring.material.opacity = u === me ? .32 : .8;
    if (u.sh > 0 && u.al) { if (!a.shl) { a.shl = new T.Mesh(new T.IcosahedronGeometry(1.25, 1), new T.MeshBasicMaterial({ color: '#ffd89a', transparent: true, opacity: .2, depthWrite: false })); this.scene.add(a.shl) } a.shl.visible = root.visible; a.shl.position.set(u.x, u.y + 1, u.z); a.shl.rotation.y = t } else if (a.shl) a.shl.visible = false;
    if (!u.al && this.map.mode === 'siege') { if (!a.tomb) { a.tomb = new T.Mesh(G(g => { g.b(.7, .9, .25, ['#5a6e74', '#93a8ac'], { p: [0, .4, 0], t: .8, j: .06 }); g.o(.16, '#8affc8', { p: [0, .55, .14], em: 1 }); g.t(1.5, .05, 3, 20, '#8affc8', { p: [0, .06, 0], r: [1.57, 0, 0], em: 1 }) }), this.fx.lm); this.scene.add(a.tomb) } a.tomb.visible = a.dead > 1; a.tomb.position.set(u.x, this.map.h(u.x, u.z), u.z); if (a.dead > 1) root.visible = false } else if (a.tomb) a.tomb.visible = false;
  }
  status(u, a, dt, t) {
    if (!u.al) return; const f = this.fx, r = () => (Math.random() - .5) * 2, R = u.r; if (u.fl & F.BURN && Math.random() < dt * 22) f.p({ x: u.x + r() * R, y: u.y + Math.random() * u.h, z: u.z + r() * R, vy: 2, s: .13, l: .45, g: -2, c: Math.random() < .5 ? '#ff8a2a' : '#ffd24a', gl: 1 });
    if (u.fl & F.STUN && Math.random() < dt * 14) { const q = t * 7 + u.id; f.p({ x: u.x + Math.cos(q) * R * 1.1, y: u.y + u.h + .15, z: u.z + Math.sin(q) * R * 1.1, s: .08, l: .3, g: 0, c: '#ffe14a', gl: 1 }) }
    if (u.fl & F.ROOT && Math.random() < dt * 16) f.p({ x: u.x + r() * R * 1.3, y: u.y + .2, z: u.z + r() * R * 1.3, vy: .4, s: .12, l: .5, g: 0, c: '#bff2ff', gl: 1 });
    if (u.k === 0 && u.fl & F.RAGE && Math.random() < dt * 8) f.p({ x: u.x + r() * .4, y: u.y + .2, z: u.z + r() * .4, vy: 2.4, s: .08, l: .6, g: 0, c: '#7dffb0', gl: 1 });
    if (u.k === 0 && u.fl & F.WHIRL && Math.random() < dt * 30) f.slash(u.x, u.y + 1, u.z, Math.random() * 6.28, Math.random() < .5 ? 0 : 2, '#ff9aa8');
    if (u.k === 0 && a.sp > 5.5 && !(u.fl & F.AIR) && !(u.fl & F.INV) && Math.random() < dt * 7) f.p({ x: u.x, y: u.y + .08, z: u.z, vx: r() * .5, vy: .8, vz: r() * .5, s: .11, l: .4, g: 0, c: this.map.mode === 'arena' ? '#d8a878' : '#4a7a6a', gl: 0 });
    if (u.k === 0 && u.fl & F.CHG && Math.random() < dt * 40) f.p({ x: u.x + r() * .5, y: u.y + Math.random() * 1.8, z: u.z + r() * .5, s: .12, l: .35, g: 0, c: '#ffc27a', gl: 1 });
  }

  // ───────── камера и прицел ─────────
  camera(W, me, inp, dt, o) {
    const c = this.ck, H = HEROES[me.ty], aim = me.al && me.ty === 1 && inp.alt, sy = Math.sin(inp.yaw), cy = Math.cos(inp.yaw), p = clampP(inp.pitch), cp = Math.cos(p), sp = Math.sin(p), k = 1 - Math.exp(-dt * 14);
    c.d += ((aim ? 1.9 : me.ty === 3 ? 4.6 : me.ty === 0 ? 4.3 : 3.8) * (me.al ? 1 : 1.5) * (o.port ? 1.15 : 1) - c.d) * k; c.f += ((aim ? 40 : o.fov) + (me.fl & (F.CHG | F.ZIP) ? 9 : 0) - c.f) * k; c.k += ((aim ? .75 : .7) - c.k) * k; if (Math.abs(me.y - c.y) > 5) c.y = me.y; c.y += (me.y - c.y) * (1 - Math.exp(-dt * (me.fl & F.AIR ? 30 : 16)));
    const hx = me.x, hy = c.y + (me.al ? H.h * .95 + .12 : 1.2), hz = me.z, rx = -cy, rz = sy; let sd = Math.min(c.k, Math.max(.1, this.map.ray(hx, hy, hz, rx, 0, rz, c.k + .3) - .25)); const px = hx + rx * sd, pz = hz + rz * sd, dx = sy * cp, dy = sp, dz = cy * cp; const d = Math.max(.35, Math.min(c.d, this.map.ray(px, hy, pz, -dx, -dy, -dz, c.d + .3) - .25)); c.cd = c.cd === undefined ? d : d < c.cd ? d : c.cd + (d - c.cd) * (1 - Math.exp(-dt * 7)); c.near = c.cd < 1.3; const q = this.fx.shk * (o.shake ?? 1), sh = () => (Math.random() - .5) * q * .22;
    this.cam.position.set(px - dx * c.cd + sh(), hy - dy * c.cd + .12 + sh(), pz - dz * c.cd + sh()); const g = this.map.h(this.cam.position.x, this.cam.position.z) + .25; if (this.cam.position.y < g) this.cam.position.y = g; this.cam.lookAt(px + dx * 20, hy + dy * 20 + .12, pz + dz * 20); const f = this.w < this.h ? Math.min(100, c.f * 1.28) : c.f; if (Math.abs(this.cam.fov - f) > .02) { this.cam.fov = f; this.cam.updateProjectionMatrix() } this.cam.updateMatrixWorld()
  }
  aim(W, me, inp, assist) {
    const C = this.cam.position, d = new T.Vector3(); this.cam.getWorldDirection(d); const D = [d.x, d.y, d.z], t0 = Math.max(0, (me.x - C.x) * d.x + (me.y + 1.2 - C.y) * d.y + (me.z - C.z) * d.z) + .35, o = [C.x + d.x * t0, C.y + d.y * t0, C.z + d.z * t0]; let m = this.map.ray(o[0], o[1], o[2], D[0], D[1], D[2], 95), hit = 0; for (const u of W.U) { if (!u.al || u.tm === me.tm || (u.k === 0 && u.fl & F.INV)) continue; const q = rayCap(o, D, u, .05, m); if (q) { m = q.d; hit = u.id } }
    let best = 0, bs = 1e9; const cone = Math.cos((assist ? 13 : 8) * Math.PI / 180), rng = [15, 60, 45, 24][me.ty]; for (const u of W.U) { if (!u.al || u.tm === me.tm || (u.k === 0 && u.fl & F.INV)) continue; const x = u.x - o[0], y = u.y + Math.min(u.h, 3) * .55 - o[1], z = u.z - o[2], l = Math.hypot(x, y, z); if (l > rng + 6) continue; const c = (x * D[0] + y * D[1] + z * D[2]) / (l || 1), cn = l < 5 ? Math.min(cone, .8) : cone; if (c < cn) continue; const s = (1 - c) * 40 + l * .012 + (u.k === 2 ? .3 : 0); if (s < bs) { bs = s; best = u } }
    inp.aim.x = o[0] + D[0] * m; inp.aim.y = o[1] + D[1] * m; inp.aim.z = o[2] + D[2] * m; inp.tgt = hit || (best ? best.id : 0); inp.hit = hit;
    if (assist && best && !hit && me.ty !== 0) { const l = Math.hypot(best.x - me.x, best.z - me.z), v = this.act.get(best.id), sp = [40, 74, 50, 1e4][me.ty], q = l / sp; inp.aim.x = best.x + (v ? v.vx * q * .8 : 0); inp.aim.y = best.y + Math.min(best.h, 3) * .55 + (me.ty === 1 ? 3 * q * q : 0); inp.aim.z = best.z + (v ? v.vz * q * .8 : 0) } inp.best = best || null;
  }
  proj(x, y, z) { V.set(x, y, z).project(this.cam); return V.z > 1 ? null : [(V.x * .5 + .5) * this.w, (-V.y * .5 + .5) * this.h, V.z] }

  // ───────── события ─────────
  ev(e, W, me, snd) {
    const f = this.fx, by = i => W.by(i), a = e.i && this.act.get(e.i), D = (x, z) => me ? Math.hypot(x - me.x, z - me.z) : 0, near = (x, z) => Math.max(0, 1 - D(x, z) / 30);
    switch (e.t) {
      case 'an': { const u = by(e.i); if (!u || !a) break; if (e.a === 'dash') { f.burst(6, u.x, u.y + .4, u.z, ['#fff', '#d8e8ff'], { sp: 2.5, s: .1, l: .3, g: 0 }); a.act = 'dash'; a.at = 0; a.as = 1; snd('dash', u.x, u.z); break } if (e.a === 'jump' || e.a === 'jump2') { if (e.a === 'jump2') f.ring(u.x, u.y, u.z, .9, '#d8f0ff', .3); snd('jump', u.x, u.z); break } if (e.a === 'zip') { snd('zip', u.x, u.z); break } if (e.a === 'rld') { snd('rld', u.x, u.z); break } if (e.a === 'whirl') { snd('whirl', u.x, u.z); break } a.act = e.a; a.at = 0; a.as = e.s || 1; const m = /^m(\d)$/.exec(e.a); if (m) { const n = +m[1]; setTimeout(() => this.fx === f && f.slash(u.x, u.y + (n === 2 ? 1.1 : 1.15), u.z, u.yw, n), 90 / a.as); snd('swing', u.x, u.z) } if (e.a === 'bow') snd('bow', u.x, u.z); if (e.a === 'bolt') snd('bolt', u.x, u.z); if (e.a === 'gun') snd('gun', u.x, u.z); if (e.a === 'cast' || e.a === 'cast2') snd('cast', u.x, u.z); if (e.a === 'fuse') snd('fuse', u.x, u.z); if (e.a === 'chg') snd('chg', u.x, u.z); if (e.a === 'leap') snd('jump', u.x, u.z); if (e.a === 'thr') snd('swing', u.x, u.z); break }
      case 'pj': { const u = by(e.s); f.proj({ ...e, tm: u ? u.tm : 0 }); if (u && u.k === 2) { const b = this.act.get(u.id); if (b) b.ay = Math.atan2(e.p[3], e.p[5]); f.flash(e.p[0], e.p[1], e.p[2], 2, u.tm ? '#6ac8ff' : '#ffb04a', .14); snd('orb', e.p[0], e.p[2]) } else if (e.y === 'mb') snd('mb', e.p[0], e.p[2]); else if (e.y === 'sp' || e.y === 'wi' || e.y === 'bs') snd('spit', e.p[0], e.p[2]); break }
      case 'px': f.projEnd(e.n, e.p, e.h); break;
      case 'pel': { const o = e.o, d = e.d, u = by(e.i); f.flash(o[0] + d[0] * .7, o[1] + d[1] * .7, o[2] + d[2] * .7, 2.4, '#ffc27a', .1); f.light(o[0], o[1], o[2], '#ffb04a', 60); if (u === me) f.shake(.32); const rt = [d[2], 0, -d[0]], rl = Math.hypot(rt[0], rt[2]) || 1, up = [-(d[1] * d[0]), d[0] * d[0] + d[2] * d[2], -(d[1] * d[2])]; e.e.forEach((D2, i) => { const A = i * 2.399, q = i ? Math.sqrt(i / 9) * .062 : 0, c = Math.cos(A) * q, b = Math.sin(A) * q, x = d[0] + rt[0] / rl * c + up[0] * b, y = d[1] + up[1] * b, z = d[2] + rt[2] / rl * c + up[2] * b; f.line([o[0] + x, o[1] + y, o[2] + z], [o[0] + x * D2, o[1] + y * D2, o[2] + z * D2], .03, '#ffe0a0', .09); if (D2 < 33) f.burst(2, o[0] + x * D2, o[1] + y * D2, o[2] + z * D2, ['#ffd27a', '#fff'], { sp: 3, s: .06, l: .25 }) }); f.burst(8, o[0] + d[0], o[1] + d[1], o[2] + d[2], ['#8a7a70', '#b0a090'], { sp: 2, s: .16, g: -1, gl: 0, l: .5 }); break }
      case 'ex': { const k = f.boom(e); if (k) f.shake(k * near(e.x, e.z) * .6); snd(e.ty, e.x, e.z); break }
      case 'zap': f.zap(e.p); snd('zap', e.p[0][0], e.p[0][2]); break;
      case 'bl': f.burst(14, e.a[0], e.a[1] + 1, e.a[2], ['#4a2a3f', '#e0475b', '#7a3a5a'], { sp: 3, g: -1, s: .2, gl: 0 }); f.line([e.a[0], e.a[1] + 1, e.a[2]], [e.b[0], e.b[1] + 1, e.b[2]], .16, '#ff6d8a', .25); f.burst(12, e.b[0], e.b[1] + 1, e.b[2], ['#e0475b', '#ff9aa8'], { sp: 4, s: .12 }); snd('blink', e.b[0], e.b[2]); break;
      case 'zn': { const u = me; f.zone(e, u && e.m !== u.tm); if (e.ty === 'hole') snd('holeon', e.x, e.z); if (e.ty === 'dome') snd('dome', e.x, e.z); if (e.ty === 'rain') snd('rain', e.x, e.z); break }
      case 'zx': f.zoneEnd(e.n); break;
      case 'blk': { const u = by(e.i); if (u) { const s = Math.sin(u.yw), c = Math.cos(u.yw); f.burst(3, u.x + s * .8, u.y + 1.2, u.z + c * .8, ['#ffd89a', '#fff'], { sp: 3, s: .08, l: .25 }); snd('block', u.x, u.z) } break }
      case 'slh': { const u = by(e.i); if (u) { if (u === me) f.shake(.12); snd('hit', u.x, u.z) } break }
      case 'k': { if (e.k === 1) { f.burst(12, e.x, e.y + .7, e.z, [TEAM[e.tm].c, TEAM[e.tm].d, '#8a7a68'], { sp: 5, gl: 0, s: .17, l: .9 }); snd('pop', e.x, e.z) } else if (e.k === 3) { const id = MON[e.ty].id, b = MON[e.ty].boss; f.burst(b ? 60 : 14, e.x, e.y + (b ? 2.4 : .7), e.z, PALE[id], { sp: b ? 11 : 5.5, gl: 0, s: b ? .4 : .18, l: b ? 1.6 : .9, r: b ? 1.4 : .2 }); f.burst(b ? 20 : 4, e.x, e.y + 1, e.z, ['#b8ffda', '#fff'], { sp: 3, g: -4, l: .9 }); if (b) { f.ball(e.x, e.y + 2, e.z, 5, '#c8ffd8', .5); f.shake(1) } snd(b ? 'big' : 'pop', e.x, e.z) } else if (e.k === 2) { f.burst(70, e.x, e.y + 2.5, e.z, ['#8a7c74', '#6a5c54', TEAM[e.tm].c], { sp: 11, gl: 0, s: .5, l: 2, r: 1.5 }); f.ball(e.x, e.y + 2, e.z, 7, TEAM[e.tm].c, .6); f.ring(e.x, e.y, e.z, 11, '#fff', .8); f.light(e.x, e.y + 3, e.z, TEAM[e.tm].c, 200); f.shake(1.1 * Math.max(.25, near(e.x, e.z))); snd('big', e.x, e.z) } else { f.burst(22, e.x, e.y + 1, e.z, [HEROES[e.ty].col, '#fff'], { sp: 6, g: -1, l: 1 }); snd('die', e.x, e.z) } break }
    }
  }
  render() { this.r.render(this.scene, this.cam) }
}
export const clampP = p => Math.max(-1.25, Math.min(1.1, p));
