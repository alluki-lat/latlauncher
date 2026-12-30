// Осколки — вся графика партии: фигуры на доске, ходы, удары, прокачка, камера
import * as THREE from '../three.module.min.js';
import { Stage, sqPos } from './stage.js?v=1';
import { loadPieces, pieceMaterial, NAMES, LOOK, tickPieces, seamWidth } from './piece.js?v=1';
import { Shards, Dust, tagMesh, badge } from './fx.js?v=1';
import { typ, col, perm, reph, one, P, N, B, R, Q, K } from './rules.js?v=1';

const V = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
export const E = { io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out: t => 1 - (1 - t) ** 3, in: t => t * t * t, q: t => t * t, back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, lin: t => t };
export const TINT = { move: 0xf6efdc, one: 0xffe9b8, buff: 0xffb427, curse: 0xff3a28, reph: 0x4f8dff, last: 0xe8b04a, sel: 0xfff3cf, check: 0xff2a1a, warn: 0xff5a3c, tip: 0x7df0c8 };
const SCALE = 1.13, GOLD = [1, .66, .22], RED = [1, .22, .12], BLUE = [.35, .6, 1], EMB = [1, .42, .10];

class Fig {
  constructor(G, code, sq) {
    this.G = G; this.sq = sq; this.k = NAMES[code & 7]; this.side = code >> 3 & 1; this.o = new THREE.Group(); this.sk = new THREE.Group(); this.sk.matrixAutoUpdate = false; this.o.add(this.sk); this.mat = pieceMaterial(this.side, G.P[this.k], false, this.k); this.u = this.mat.userData.u; this.body = new THREE.Mesh(G.P[this.k].geo, this.mat); this.body.castShadow = this.body.receiveShadow = true; this.body.scale.setScalar(SCALE); this.sk.add(this.body); this.lean(); this.glow = new THREE.Color(0, 0, 0); this.glowT = new THREE.Color(0, 0, 0); this.code = 0; this.tag = null; this.bd = null; this.ang = 0; this.lift = 0; sqPos(sq, this.o.position); this.set(code); this.face(1); G.scene.add(this.o);
  }
  set(code) {
    this.code = code; const p = perm(code), u = this.u; if (p) { u.uSeamC.value.set(p === 1 ? 0xe9ac3a : this.side ? 0xe8301e : 0xc4241a); u.uSeamM.value = p === 1 ? 1 : 0; u.uSeam.value = 1 } else u.uSeam.value = 0; u.uPaint.value = reph(code) ? 1.2 : 0;
    if (one(code) && !this.tag) this.stick(1); else if (!one(code) && this.tag && !this.tag.userData.burn) { this.tag.removeFromParent(); this.tag.material.dispose(); this.tag = null }
  }
  stick(full) { const t = this.tag = tagMesh(this.k); t.position.multiplyScalar(SCALE); const h = this.hold = new THREE.Group(); h.rotation.y = this.G.view ? Math.PI : 0; h.add(t); this.sk.add(h); if (!full) { t.scale.setScalar(.01) } }
  // верх фигуры отклонён от зрителя: доска остаётся видна сверху, а силуэты — будто смотришь ниже
  lean() { const s = this.G.skew * (this.G.view ? 1 : -1); this.sk.matrix.set(1, 0, 0, 0, 0, 1, 0, 0, 0, s, 1, 0, 0, 0, 0, 1); this.sk.matrixWorldNeedsUpdate = true }
  yaw() { const v = this.G.view, x = (v ? -1 : 1) * this.o.position.x; return (v ? Math.PI : 0) + (this.k === 'N' ? (x < 0 ? 1.12 : -1.12) : this.k === 'B' ? .42 : 0) }
  face(now) { let y = this.yaw(); const d = Math.atan2(Math.sin(y - this.ang), Math.cos(y - this.ang)); if (now) { this.ang = y; this.body.rotation.y = y } else { const a = this.ang, b = a + d; this.ang = b; this.G.tw(.3, k => { this.body.rotation.y = lerp(a, b, k) }, E.io) } if (this.hold) this.hold.rotation.y = this.G.view ? Math.PI : 0 }
  mark(kind) { if (this.bd && this.bd.userData.k === kind) return; if (this.bd) { this.bd.removeFromParent(); this.bd = null } if (kind) { const s = this.bd = badge(kind); s.userData.k = kind; s.position.set(.30 * (this.G.view ? -1 : 1), this.G.P[this.k].h * SCALE + .05, 0); this.sk.add(s) } }
  free() { this.o.removeFromParent(); this.mat.dispose(); if (this.tag) this.tag.material.dispose() }
}

export class Gfx {
  constructor(cv, o = {}) {
    this.q = o.q ?? 1; this.st = new Stage(cv, this.q); this.scene = this.st.scene; this.cam = this.st.cam; this.cv = cv; this.view = 0; this.at = Array(64).fill(null); this.T = []; this.sh = []; this.t = 0; this.snd = () => { }; this.onGold = () => { }; this.hud = () => null; this.calm = o.calm || false; this.speed = 1; this.shake = 0; this.dust = new Dust(this.scene, this.q ? 420 : 240); this.dots(); this.inset = { t: 0, r: 0, b: 0, l: 0 }; this.tilt = .5; this.skew = .2; this.mode = 'game'; this.cp = new V(0, 14, 8); this.ct = new V(); this.cf = 28; this.vo = [0, 0]; this.dirty = 1; this.mk = Array.from({ length: 64 }, () => ({ c: new THREE.Color(), a: 0, ta: 0, tc: new THREE.Color(), p: 0 })); this.beams = []; this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new V(0, 1, 0), 0)
  }
  async load(v, prog = () => { }) { this.P = await loadPieces('a/', v); prog(1) }
  get fast() { return this.speed }

  // ── анимации: tw(длительность, шаг, кривая) → Promise ──
  // Доску сняли (clear) — её анимации бросаем на полпути вместе с тем, кто их ждал. keep — камера, она доигрывает всегда
  tw(d, fn, ez = E.io, wait = 0, keep = 0) { d /= this.speed; wait /= this.speed; return new Promise(ok => { this.T.push({ t: -wait, d: Math.max(.001, d), fn, ez, ok, keep }) }) }
  wait(s) { return this.tw(s, () => { }) }

  // ── точки и кольца возможных ходов ──
  dots() {
    const mk = (g, n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: .95, depthWrite: false, toneMapped: false }), n); m.rotation.x = 0; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.count = 0; m.renderOrder = 2; m.frustumCulled = false; this.scene.add(m); return m };
    const d = new THREE.CircleGeometry(.135, 28), r = new THREE.RingGeometry(.375, .455, 44); const w = new THREE.RingGeometry(.385, .44, 44); d.rotateX(-Math.PI / 2); r.rotateX(-Math.PI / 2); w.rotateX(-Math.PI / 2); this.dot = mk(d, 64); this.ring = mk(r, 64); this.thin = mk(w, 32);
  }
  // L: [{sq, c, ring}] — c из TINT
  targets(L) { const m = new THREE.Matrix4(), c = new THREE.Color(); let a = 0, b = 0; for (const t of L) { const p = sqPos(t.sq); m.makeTranslation(p.x, .016 + (t.ring ? .004 : 0), p.z); c.set(TINT[t.c]); if (t.ring) { this.ring.setMatrixAt(b, m); this.ring.setColorAt(b++, c) } else { this.dot.setMatrixAt(a, m); this.dot.setColorAt(a++, c) } } this.dot.count = a; this.ring.count = b; for (const i of [this.dot, this.ring]) { i.instanceMatrix.needsUpdate = true; i.instanceColor.needsUpdate = true } this.dirty = 1 }
  // тонкие кольца под своими фигурами, которые могут срубить следующим ходом
  danger(L) { const m = new THREE.Matrix4(), c = new THREE.Color(TINT.warn); L.slice(0, 32).forEach((q, i) => { const p = sqPos(q); m.makeTranslation(p.x, .014, p.z); this.thin.setMatrixAt(i, m); this.thin.setColorAt(i, c) }); this.thin.count = Math.min(32, L.length); this.thin.instanceMatrix.needsUpdate = this.thin.instanceColor.needsUpdate = true; this.dirty = 1 }
  // L: {клетка: [цвет, сила, пульс]}
  tint(L) { for (let i = 0; i < 64; i++) { const k = this.mk[i], v = L[i]; if (v) { k.tc.set(TINT[v[0]]); if (k.a < .02) k.c.copy(k.tc); k.ta = v[1]; k.p = v[2] || 0 } else { k.ta = 0; k.p = 0 } } this.dirty = 1 }
  glowAt(sq, c, k = 1) { for (const f of this.at) if (f) f.glowT.set(0); if (sq >= 0 && this.at[sq]) this.at[sq].glowT.set(TINT[c]).multiplyScalar(k); this.dirty = 1 }
  // красный луч шаха: по клеткам от нападающего к королю
  beam(path) { for (const b of this.beams) { b.removeFromParent(); b.geometry.dispose(); b.material.dispose() } this.beams = []; if (!path) { this.dirty = 1; return } for (const L of path) for (let i = 0; i + 1 < L.length; i++) { const a = sqPos(L[i]), b = sqPos(L[i + 1]), d = a.distanceTo(b); const m = new THREE.Mesh(new THREE.PlaneGeometry(.13, d), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: .75, depthWrite: false, toneMapped: false })); m.rotation.set(-Math.PI / 2, 0, -Math.atan2(b.x - a.x, b.z - a.z) + Math.PI, 'YXZ'); m.rotation.set(0, 0, 0); m.geometry.rotateX(-Math.PI / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); m.position.lerpVectors(a, b, .5); m.position.y = .022; m.renderOrder = 3; this.scene.add(m); this.beams.push(m) } this.dirty = 1 }

  // ── расстановка ──
  clear() { this.T = this.T.filter(a => a.keep); this.pk = 0; for (let i = 0; i < 64; i++) if (this.at[i]) { this.at[i].free(); this.at[i] = null } for (const s of this.sh) s.free(); this.sh = []; this.targets([]); this.danger([]); this.tint({}); this.beam(null); this.dirty = this.shadow = 1 }
  put(b) { this.clear(); for (let i = 0; i < 64; i++) if (b[i]) this.at[i] = new Fig(this, b[i], i) }
  // фигуры опускаются на доску по одной
  async drop(b, snd = 1) { this.put(b); const L = this.at.filter(Boolean), c = this.view ? -1 : 1; for (const f of L) f.o.position.y = 9; let last = 0; await Promise.all(L.map((f, i) => { const p = f.o.position, w = (this.calm ? .1 : .055 * Math.abs(p.x + 3.5) + .10 * Math.abs(3.5 - Math.abs(p.z)) + rnd(.12)) + (f.side !== this.view ? .16 : 0); return this.tw(.44, k => { p.y = 7 * (1 - k) }, E.in, w).then(() => { if (snd && this.t - last > .045) { last = this.t; this.snd('tap', { v: .35, p: rnd(1.15, .9) }) } return this.squash(f, .5) }) })) }
  // привести картинку к позиции без анимации, если что-то разошлось
  fix(b) { for (let i = 0; i < 64; i++) { const f = this.at[i], c = b[i]; if (f && f.code === c) { if (f.o.position.distanceToSquared(sqPos(i)) > 1e-4) sqPos(i, f.o.position); continue } if (f && c && f.k === NAMES[c & 7] && f.side === (c >> 3 & 1)) { f.set(c); sqPos(i, f.o.position); continue } if (f) { f.free(); this.at[i] = null } if (c) this.at[i] = new Fig(this, c, i) } this.dirty = this.shadow = 1 }
  badges(dry, r0, r1) { for (let i = 0; i < 64; i++) if (this.at[i]) this.at[i].mark(i === dry ? 'dry' : i === r0 || i === r1 ? 'rest' : ''); this.dirty = 1 }
  flip(v) { this.view = v; for (const f of this.at) if (f) { f.lean(); f.face(1); if (f.bd) f.bd.position.x = .30 * (v ? -1 : 1) } this.dirty = this.shadow = 1 }

  squash(f, k = 1) { const s = f.body.scale; return this.tw(.16, t => { const q = Math.sin(t * Math.PI) * .075 * k; s.set(SCALE * (1 + q * .6), SCALE * (1 - q), SCALE * (1 + q * .6)) }, E.lin) }
  // пролёт по клеткам: hit(часть пути) зовётся перед самым ударом
  async fly(f, path, hop, hit) {
    const p = f.o.position; for (let s = 0; s < path.length; s++) {
      const a = p.clone(), b = sqPos(path[s]), d = a.distanceTo(b), last = s === path.length - 1, h = hop ? .75 + d * .16 : .16 + Math.min(.22, d * .035), D = (hop ? .30 : .20) + Math.min(.26, d * .042), dir = b.clone().sub(a).normalize(), strike = last && hit; let done = 0; a.y = 0;
      const ax = new V(dir.z, 0, -dir.x), base = f.body.rotation.y;
      await this.tw(D, (k, t) => { p.lerpVectors(a, b, k); p.y = Math.sin(Math.min(1, t * (strike ? .94 : 1)) * Math.PI) * h; const w = Math.sin(t * Math.PI) * (hop ? .20 : .14); f.o.quaternion.setFromAxisAngle(ax, w); if (strike && !done && t > .80) { done = 1; hit(dir) } }, strike ? t => E.q(t) * .55 + E.io(t) * .45 : E.io); f.o.quaternion.identity(); p.copy(b); if (strike && !done) hit(dir);
      if (!last) { this.snd('ping', { p: 1.2 }); this.sparks(b.clone().setY(.2), GOLD, 8, 1.2) }
    }
  }
  sparks(p, c, n, k = 1, up = 1) { if (this.calm) n = n / 3 | 0; for (let i = 0; i < n; i++) { const a = rnd(6.28), r = rnd(1.5, .2) * k; this.dust.add(p.clone().add(new V(Math.cos(a) * .08, rnd(.1), Math.sin(a) * .08)), new V(Math.cos(a) * r, rnd(2.4, .6) * k * up, Math.sin(a) * r), rnd(.8, .35), c, rnd(.13, .05), { g: 3.6 }) } }

  // ── взятие: фигура бьётся, черепки превращаются в золото и летят в банк ──
  shatter(f, dir, power, side, n, bits = 1) {
    const p = f.o.position.clone(), S = new Shards(this.P[f.k], f.side, p.setY(0), f.body.rotation.y); for (let i = 0; i < S.n; i++) { S.s[i] = SCALE; S.p[i].sub(S.org).multiplyScalar(SCALE).add(S.org) } S.burst(dir, .75 + power * .055); this.scene.add(S.mesh); this.sh.push(S); f.free(); this.snd('break', { w: power }); if (!this.calm) this.shake = Math.max(this.shake, .035 + power * .008); this.sparks(p.clone().setY(.45), [.9, .88, .8], 10 + power * 2, 1.1); S.sim = 1; this.shadow = 1;
    if (perm(f.code)) this.sparks(p.clone().setY(.5), perm(f.code) === 1 ? GOLD : RED, 14, 1.3);
    (async () => {
      await this.wait(.62); if (side < 0) { await this.tw(.5, k => { for (let i = 0; i < S.n; i++) S.s[i] = SCALE * (1 - k) }); S.sim = 0; S.free(); this.sh = this.sh.filter(x => x !== S); return }
      S.sim = 0; const u = S.u.uGold; this.tw(.24, k => { u.value = k }, E.out); const to = this.bankPos(side), A = S.p.map(v => v.clone()); let got = 0; this.snd('melt', { w: power });
      await Promise.all(A.map((a, i) => { const m = a.clone().lerp(to, .35); m.y += rnd(2.4, 1.2); m.x += rnd(.8, -.8); return this.tw(rnd(.62, .46), k => { const q = 1 - k; S.p[i].set(q * q * a.x + 2 * q * k * m.x + k * k * to.x, q * q * a.y + 2 * q * k * m.y + k * k * to.y, q * q * a.z + 2 * q * k * m.z + k * k * to.z); S.s[i] = SCALE * (1 - k * .72); if (Math.random() < .5) this.dust.add(S.p[i], new V(rnd(.3, -.3), rnd(.3, -.1), rnd(.3, -.3)), .36, GOLD, .07) }, t => t * t * (1.6 - .6 * t), .12 + i * .035).then(() => { S.s[i] = 0; const w = Math.round(n * (i + 1) / S.n) - got; got += w; this.onGold(side, w, i === S.n - 1) }) })); S.free(); this.sh = this.sh.filter(x => x !== S);
    })();
  }
  // точка в мире под счётчиком ценности на экране
  bankPos(side) { const r = this.hud(side); if (!r) return new V(side ? -6 : 6, 1, side ? -5 : 5); return this.unproj(r.x, r.y, this.cp.distanceTo(this.ct) * .62) }
  unproj(x, y, d) { const v = new V(x / this.w * 2 - 1, 1 - y / this.h * 2, .5).unproject(this.cam).sub(this.cam.position).normalize(); return v.multiplyScalar(d).add(this.cam.position) }
  stream(a, b, n, c, D = .55) { for (let i = 0; i < (this.calm ? n / 3 : n); i++) this.dust.add(a.clone().add(new V(rnd(.1, -.1), rnd(.1, -.1), rnd(.1, -.1))), new V(rnd(.7, -.7), 0, rnd(.7, -.7)), rnd(D * 1.25, D * .85), c, rnd(.15, .07), { to: b.clone().add(new V(rnd(.2, -.2), rnd(.5), rnd(.2, -.2))), arc: rnd(1.3, .3), wait: i * .014 }) }

  // ── один шаг партии ──
  // s: {f, t, via, hop, cap, code, burn, rook, swap, promo, side, n, w}
  async step(s) {
    const a = this.at[s.f]; if (!a) return; this.shadow = 1; a.glowT.set(0);
    if (s.swap) { const b = this.at[s.t]; this.burn(a); this.snd('whoosh'); const A = sqPos(s.f), Z = sqPos(s.t), side = new V(Z.z - A.z, 0, A.x - Z.x).normalize().multiplyScalar(.5); await this.tw(.6, (k, t) => { const y = Math.sin(t * Math.PI); a.o.position.lerpVectors(A, Z, k).addScaledVector(side, y); a.o.position.y = y * 1.5; b.o.position.lerpVectors(Z, A, k).addScaledVector(side, -y); b.o.position.y = y * .5 }, E.io); this.at[s.t] = a; this.at[s.f] = b; a.sq = s.t; b.sq = s.f; a.set(s.code); a.o.position.copy(Z); b.o.position.copy(A); a.face(); b.face(); this.snd('tap', { v: .9 }); this.sparks(Z.clone().setY(.1), GOLD, 10); await Promise.all([this.squash(a), this.squash(b)]); return }
    if (s.burn) this.burn(a); const v = s.cap >= 0 ? this.at[s.cap] : null; if (v) this.at[s.cap] = null; this.at[s.f] = null; this.snd(s.hop ? 'lift' : 'slide', { d: 1 });
    await this.fly(a, s.via || [s.t], s.hop, v && s.cap === s.t ? d => this.shatter(v, d, s.w, s.side, s.n) : null); if (v && s.cap !== s.t) this.shatter(v, sqPos(s.t).sub(sqPos(s.f)).normalize().multiplyScalar(-.4), s.w, s.side, s.n);
    this.at[s.t] = a; a.sq = s.t; a.face(); this.snd('tap', { v: v ? 1 : .8, p: { P: 1.25, N: 1.05, B: 1.05, R: .92, Q: .84, K: .8 }[a.k] }); this.squash(a);
    if (s.rook) { const r = this.at[s.rook[0]]; if (r) { this.at[s.rook[0]] = null; await this.fly(r, [s.rook[1]], 1); this.at[s.rook[1]] = r; r.sq = s.rook[1]; r.face(); this.snd('tap', { v: .8, p: .95 }); this.squash(r) } }
    if (s.promo) await this.promote(a, s.t, s.code); else a.set(s.code); await this.wait(v ? .16 : .06);
  }
  async promote(f, sq, code) { this.snd('promo'); const p = sqPos(sq); this.stream(p.clone().setY(3.2), p.clone().setY(.3), 26, GOLD, .5); await this.tw(.34, k => { f.u.uGlow.value.setRGB(k * 3, k * 2.1, k * .9); f.body.scale.set(SCALE * (1 + k * .1), SCALE * (1 + k * .5), SCALE * (1 + k * .1)) }, E.in); f.free(); const n = this.at[sq] = new Fig(this, code, sq); this.shadow = 1; this.sparks(p.clone().setY(.5), GOLD, 26, 1.6); await this.tw(.36, k => { n.u.uGlow.value.setRGB((1 - k) * 3, (1 - k) * 2.1, (1 - k) * .9); const q = 1 + (1 - k) * .3; n.body.scale.set(SCALE / q, SCALE * q, SCALE / q) }, E.out) }
  burn(f) { const t = f.tag; if (!t) return; f.tag = null; t.userData.burn = 1; this.snd('burn'); const u = t.userData.u.uBurn, w = new V(); let h = f.hold; this.tw(.62, k => { u.value = k; t.getWorldPosition(w); if (Math.random() < .7) this.dust.add(w.clone().add(new V(rnd(.1, -.1), rnd(-.4, 0), .02)), new V(rnd(.3, -.3), rnd(1.4, .5), rnd(.3, -.3)), rnd(.7, .4), EMB, rnd(.08, .03), { drag: .5 }) }, E.lin).then(() => { h.removeFromParent(); t.material.dispose() }) }

  // ── прокачка: slot 0–1 ярлык, 2 золотой шов, 3 красный шов, 4 роспись ──
  async upgrade(sq, slot, code, side) {
    const f = this.at[sq]; if (!f) return; const p = f.o.position.clone(), c = slot < 2 ? GOLD : slot === 2 ? GOLD : slot === 3 ? RED : BLUE, u = f.u; this.stream(this.bankPos(side), p.clone().setY(.4), 20, GOLD, .5); this.snd('spend'); await this.wait(.42); this.shadow = 1;
    const up = this.tw(.3, k => { f.o.position.y = k * .22 }, E.out);
    if (slot < 2) { f.stick(0); const t = f.tag, y0 = t.position.y; this.snd('paper'); await this.tw(.42, k => { t.scale.setScalar(Math.max(.01, k)); t.position.y = y0 + (1 - k) * .9; t.rotation.z = (1 - k) * 1.3 }, E.back); this.snd('stamp') }
    else if (slot === 4) { this.snd('brush'); await this.tw(1.0, (k, t) => { u.uPaint.value = k * 1.2; if (Math.random() < .6) { const a = t * 15, h = k * this.P[f.k].h; this.dust.add(p.clone().add(new V(Math.cos(a) * .34, h + .2, Math.sin(a) * .34)), new V(0, .1, 0), .5, BLUE, .10) } }, E.io) }
    else { u.uSeamC.value.set(slot === 2 ? 0xe9ac3a : f.side ? 0xe8301e : 0xc4241a); u.uSeamM.value = slot === 2 ? 1 : 0; this.snd(slot === 2 ? 'gold' : 'curse'); if (slot === 3 && !this.calm) this.shake = .03; await this.tw(1.15, k => { u.uSeam.value = Math.min(.998, k); if (Math.random() < .7) { const a = rnd(6.28), h = k * this.P[f.k].h * SCALE; this.dust.add(p.clone().add(new V(Math.cos(a) * .26, h + .2, Math.sin(a) * .26)), new V(Math.cos(a) * .4, rnd(1, .2), Math.sin(a) * .4), rnd(.6, .3), slot === 2 ? GOLD : RED, rnd(.09, .04), { g: 1.5 }) } }, E.io); u.uSeam.value = 1 }
    await up; f.set(code); await this.tw(.2, k => { f.o.position.y = .22 * (1 - k) }, E.in); this.snd('tap', { v: .7, p: 1.1 }); this.squash(f, .7); this.sparks(p.clone().setY(.08), c, 8, .9)
  }
  // вторая жизнь: король разбивается, время идёт назад, черепки собираются на красном лаке
  async rebirth(from, to, code, tone = RED, kill = []) {
    const f = this.at[from]; if (!f) return; this.at[from] = null; const side = f.side, P = this.P[f.k], p0 = sqPos(from), p1 = sqPos(to), S = new Shards(P, side, p0.clone(), f.body.rotation.y); for (let i = 0; i < S.n; i++) { S.s[i] = SCALE; S.p[i].sub(S.org).multiplyScalar(SCALE).add(S.org) } S.rec = []; S.burst(new V(), 1.25); f.free(); this.scene.add(S.mesh); this.sh.push(S); S.sim = 1; this.shadow = 1; this.snd('break', { w: 12 }); if (!this.calm) this.shake = .13; this.sparks(p0.clone().setY(.6), tone, 26, 1.7); for (const [n, q] of kill.entries()) { const v = this.at[q]; if (!v) continue; this.at[q] = null; await this.wait(n ? .12 : .22); this.stream(p0.clone().setY(.7), v.o.position.clone().setY(.6), 14, RED, .28); await this.wait(.26); this.shatter(v, v.o.position.clone().sub(p0).setY(0).normalize(), 9, -1, 0) } await this.wait(1.05); S.sim = 0; this.snd('rewind');
    const L = S.rec, dv = p1.clone().sub(p0), base = L.map(r => r); S.rec = base; const r0 = S.p.map(v => v.clone()); void r0; await this.tw(1.15, k => { S.frame(1 - k); for (let i = 0; i < S.n; i++) S.p[i].addScaledVector(dv, E.io(k)); S.sync(); if (Math.random() < .8) { const i = Math.random() * S.n | 0; this.dust.add(S.p[i], new V(0, .3, 0), .4, tone, .09) } }, t => t < .5 ? 2 * t * t : 1 - (1 - t) ** 2 * 2); S.free(); this.sh = this.sh.filter(x => x !== S);
    const n = this.at[to] = new Fig(this, code, to); this.shadow = 1; this.snd('rebirth'); this.sparks(p1.clone().setY(.5), tone, 30, 1.6); await this.tw(.7, k => { const q = 1 - k; n.u.uHeat.value = q * 2.2; n.u.uGlow.value.setRGB(q * 2.6, q * .7, q * .3) }, E.out); n.u.uHeat.value = 0;
  }
  // проигравший король рассыпается
  async fall(sq) { const f = this.at[sq]; if (!f) return; this.at[sq] = null; this.shatter(f, new V(rnd(.4, -.4), 0, rnd(.4, -.4)), 9, -1, 0); await this.wait(.5) }

  // ── меню: живая сцена за кнопками ──
  menu(port, now) {
    if (!this.mpos) { const g = this.mpos = new Int32Array(64), u = (q, t, s, ...k) => { let c = t | (s ? 8 : 0); for (const x of k) c |= [128, 256, 16, 32, 64][x]; g['abcdefgh'.indexOf(q[0]) + (q[1] - 1) * 8] = c }; u('e4', K, 0, 2); u('d5', N, 1, 3); u('f5', P, 1); u('c4', B, 0, 4); u('g4', P, 0); u('f3', N, 0); u('c6', Q, 1, 2); u('e7', K, 1); u('g6', R, 1, 0); u('b5', P, 1); u('d3', P, 0, 3); u('g2', R, 0, 4); u('b2', P, 0); u('h7', P, 1); u('f7', P, 1); u('a7', R, 1, 3); u('b7', P, 1, 4); u('h3', P, 0); u('a2', P, 0); u('c2', Q, 0); u('g8', N, 1) }
    const was = this.mode; this.mode = 'menu'; this.view = 0; this.setSkew(0); this.danger([]); this.targets([]); this.tint({}); this.beam(null); if (was !== 'menu' || !this.at.some(Boolean)) this.put(this.mpos); const H = new V(.5, .0, -.5), W = this.w, Hh = this.h; const f = port ? 27 : 25, D = port ? 9.4 : 8.6, y = port ? .70 : .80, off = port ? [0, Hh * .035] : [-W * .19, Hh * .0];
    this.orbit = t => { const a = .42 + Math.sin(t * .13) * .16, e = .30 + Math.sin(t * .09 + 1) * .035; this.cp.set(H.x + Math.sin(a) * Math.cos(e) * D, y + Math.sin(e) * D, H.z + Math.cos(a) * Math.cos(e) * D); this.ct.set(H.x, y, H.z) }; this.cf = f; this.vo = off; if (this.ctw) this.ctw.off = 1; this.dirty = this.shadow = 1; seamWidth(1);
  }
  async poke(sq) { const f = this.at[sq]; if (!f || this.pk) return; this.pk = 1; const c = f.code; await this.rebirth(sq, sq, perm(c) ? c : c | 16, perm(c) === 2 ? RED : GOLD); this.pk = 0 }

  // ── камера ──
  size(w, h, dpr) { this.w = w; this.h = h; this.st.size(w, h, dpr); this.pxh = h * dpr; this.dirty = 1 }
  // свободное место под доску (отступы интерфейса в пикселях)
  frame(inset, now) { Object.assign(this.inset, inset); this.aim(now) }
  aim(now) {
    if (this.mode !== 'game') return; const W = this.w, H = this.h, i = this.inset, fw = Math.max(80, W - i.l - i.r), fh = Math.max(80, H - i.t - i.b), port = fw / fh < 1.05, el = lerp(port ? .92 : .82, 1.5, this.tilt), z = this.view ? -1 : 1, fov = 25, t = Math.tan(fov * Math.PI / 360);
    const pts = [], ex = port ? 4.20 : 4.62; for (const x of [-ex, ex]) for (const q of [-4.62, 4.62]) pts.push(new V(x, 0, q)); const sk = (port ? .26 : .15) * (1 - this.tilt * .5); for (const x of [-3.7, 3.7]) pts.push(new V(x, 2.0, (-3.5 - sk * 2.0) * z)); const dir = new V(0, Math.sin(el), Math.cos(el) * z), up = new V(0, Math.cos(el), -Math.sin(el) * z), rt = new V(z, 0, 0); let D = 20, cy = 0, cx = 0;
    for (let it = 0; it < 24; it++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const d = D - p.dot(dir), x = p.dot(rt) / d / t, y = p.dot(up) / d / t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } const kx = (x1 - x0) * H / 2 / fw, ky = (y1 - y0) * H / 2 / fh; D *= 1 + (Math.max(kx, ky) - 1) * .8; cy = (y0 + y1) / 2; cx = (x0 + x1) / 2 }
    this.setSkew(sk); const ox = (i.l + fw / 2) - W / 2 - cx * H / 2, oy = (i.t + fh / 2) - H / 2 + cy * H / 2; this.go(dir.multiplyScalar(D), new V(0, 0, 0), fov, [-ox, -oy], now ? 0 : this.calm ? .01 : .9); seamWidth(clamp(46 / (fw / 8.9), 1, 2.1)); this.sq = fw / 8.9;
  }
  setSkew(k) { if (Math.abs(k - this.skew) < .001) return; this.skew = k; for (const f of this.at) if (f) f.lean(); this.dirty = this.shadow = 1 }
  go(p, t, f, vo, d) { if (this.ctw) this.ctw.off = 1; const a = this.cp.clone(), b = this.ct.clone(), f0 = this.cf, v0 = this.vo.slice(), w = this.ctw = {}; if (!d) { this.cp.copy(p); this.ct.copy(t); this.cf = f; this.vo = vo; this.dirty = 1; return Promise.resolve() } const r0 = a.clone().sub(b), r1 = p.clone().sub(t), s0 = new THREE.Spherical().setFromVector3(r0), s1 = new THREE.Spherical().setFromVector3(r1); let dt = s1.theta - s0.theta; dt = Math.atan2(Math.sin(dt), Math.cos(dt)); return this.tw(d, k => { if (w.off) return; const s = new THREE.Spherical(lerp(s0.radius, s1.radius, k), lerp(s0.phi, s1.phi, k), s0.theta + dt * k); this.ct.lerpVectors(b, t, k); this.cp.setFromSpherical(s).add(this.ct); this.cf = lerp(f0, f, k); this.vo = [lerp(v0[0], vo[0], k), lerp(v0[1], vo[1], k)] }, E.io, 0, 1) }

  // ── что под пальцем: клетка доски и фигура ──
  pick(x, y) { const n = new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2); this.ray.setFromCamera(n, this.cam); const p = new V(), h = this.ray.ray.intersectPlane(this.plane, p); let tile = -1, fig = -1; if (h) { const a = Math.floor(p.x + 4), b = Math.floor(4 - p.z); if (a >= 0 && a < 8 && b >= 0 && b < 8) tile = b * 8 + a } const L = this.at.filter(Boolean).map(f => f.body), r = this.ray.intersectObjects(L, false)[0]; if (r) fig = this.at.findIndex(f => f && f.body === r.object); return { tile, fig, p: h ? p : null } }
  // фигура едет за пальцем
  drag(sq, p) { const f = this.at[sq]; if (!f || !p) return; const o = f.o.position; o.x += (clamp(p.x, -4.4, 4.4) - o.x) * .5; o.z += (clamp(p.z, -4.4, 4.4) - o.z) * .5; o.y += (.42 - o.y) * .3; this.dirty = this.shadow = 1 }
  undrag(sq, slow = 1) { const f = this.at[sq]; if (!f) return; const a = f.o.position.clone(), b = sqPos(sq); if (!slow) { f.o.position.copy(b); return } this.shadow = 1; return this.tw(.18, k => f.o.position.lerpVectors(a, b, k), E.out) }
  screen(sq, y = 0) { const p = sqPos(sq).setY(y).project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h } }

  // ── кадр ──
  tick(dt) {
    this.t += dt; let live = this.T.length > 0 || this.dirty; if (this.T.length) { const L = this.T; this.T = []; const keep = []; for (const a of L) { a.t += dt; if (a.t < 0) { keep.push(a); continue } const t = Math.min(1, a.t / a.d); a.fn(a.ez(t), t); if (t >= 1) a.ok(); else keep.push(a) } this.T = keep.concat(this.T); this.shadow = 1 }
    for (const s of this.sh) { live = 1; this.shadow = 1; if (s.sim) { const n = Math.max(1, Math.ceil(dt / .012)); let h = 0; for (let i = 0; i < n; i++) h = Math.max(h, s.step(dt / n * this.speed)); if (h > 1.4 && s.hits < 5 && this.t - (s.ht || 0) > .06) { s.hits++; s.ht = this.t; this.snd('chip', { v: Math.min(1, h / 6) }) } } else s.sync() } if (this.dust.step(dt)) live = 1;
    // подсветка плиток и фигур
    const A = this.st.marks.array; let ch = 0; for (let i = 0; i < 64; i++) { const k = this.mk[i], d = k.ta - k.a; if (Math.abs(d) > .002 || k.p) { k.a += d * Math.min(1, dt * 13); k.c.lerp(k.tc, Math.min(1, dt * 13)); const a = k.p ? k.a * (.72 + .28 * Math.sin(this.t * 5)) : k.a; A[i * 4] = k.c.r; A[i * 4 + 1] = k.c.g; A[i * 4 + 2] = k.c.b; A[i * 4 + 3] = a; ch = 1 } else if (A[i * 4 + 3] !== k.a) { A[i * 4 + 3] = k.a = k.ta; ch = 1 } } if (ch) { this.st.marks.needsUpdate = true; live = 1 }
    for (const f of this.at) if (f) { const g = f.glow, d = Math.abs(f.glowT.r - g.r) + Math.abs(f.glowT.g - g.g) + Math.abs(f.glowT.b - g.b); if (d > .004) { g.lerp(f.glowT, Math.min(1, dt * 12)); f.u.uGlow.value.copy(g); live = 1 } if (f.tag) { f.tag.userData.u.uTime.value = this.t + f.sq; live = live || 2 } if (perm(f.code) === 3) { f.u.uHeat.value = .16 + .14 * Math.sin(this.t * 2.6); live = live || 2 } }
    for (const b of this.beams) { b.material.opacity = .5 + .3 * Math.sin(this.t * 6); live = 1 }
    if (this.shake > .001) { live = 1; this.shake *= Math.exp(-dt * 9) } else this.shake = 0;
    if (this.mode === 'menu') live = 1; return live;
  }
  draw() {
    const c = this.cam, s = this.shake; if (this.mode === 'menu' && this.orbit) this.orbit(this.t); c.position.copy(this.cp); if (s) c.position.add(new V(rnd(s, -s), rnd(s, -s), rnd(s, -s))); c.up.set(0, 1, 0); if (Math.abs(this.cp.x - this.ct.x) + Math.abs(this.cp.z - this.ct.z) < .01) c.up.set(0, 0, this.view ? 1 : -1); c.lookAt(this.ct); const fd = this.cp.distanceTo(this.ct); this.scene.fog.near = fd + (this.mode === 'menu' ? 3 : 7); this.scene.fog.far = fd + (this.mode === 'menu' ? 17 : 26); c.near = Math.max(.3, fd - 14); c.far = fd + 34; c.fov = this.cf; this.dust.m.uniforms.uK.value = this.pxh / 2 / Math.tan(this.cf * Math.PI / 360) * 1.25; if (this.vo[0] || this.vo[1]) c.setViewOffset(this.w, this.h, this.vo[0], this.vo[1], this.w, this.h); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(); tickPieces(this.t); if (this.shadow) { this.st.r.shadowMap.needsUpdate = true; this.shadow = 0 } this.st.render(); this.dirty = 0;
  }
}
