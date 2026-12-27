// Wildhex — анимация кодом: бег, стойки, удары, смерть. Углы: отрицательный X поднимает руку или ногу вперёд.
import { F } from './data.js?v=2';
const { sin, cos, max, min, abs, PI, exp } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const DUR = { m0: .4, m1: .4, m2: .6, thr: .4, cast: .45, cast2: .65, bow: .3, bolt: .2, gun: .45, slam: .55, a: .55, c: .9, stomp: 1.3, fuse: .6, chg: .72, dash: .25, jump2: .4, leap: .6 };
export const actDur = a => DUR[a] || .4;

// st: {sp, lf, lr, gr, vy, pt, fl, act, at, as, ch, t, dead}
export function poseHero(ty, A, st, dt) {
  const p = A.p, V = A.v ||= {}, T = {}, S = (n, x = 0, y = 0, z = 0) => T[n] = [x, y, z], fl = st.fl, a = cl(st.sp / 6.5), back = st.lf < -.35 ? -1 : 1; A.ph = (A.ph || 0) + dt * st.sp * (ty === 3 ? 1.25 : 1.55) * back; const s = sin(A.ph), c = cos(A.ph), t = st.t;
  let hy = st.lr * back * -.65 * a, by = 0, lx = .14 * a * (back > 0 ? 1 : -.6), lz = 0, ry = 0, rate = 16, br = sin(t * 2.1) * .03, wx = 0, hx = -st.pt * .45, tx = -st.pt * .4 + br, tyw = 0, hY = 0;
  // ноги
  if (st.gr) { S('ulR', -s * .85 * a - .04, 0, 0); S('llR', .1 + max(0, c) * 1.35 * a, 0, 0); S('ulL', s * .85 * a - .04, 0, 0); S('llL', .1 + max(0, -c) * 1.35 * a, 0, 0); by = abs(c) * .07 * a - .03 * a } else { S('ulR', -.95, 0, 0); S('llR', 1.25); S('ulL', .15); S('llL', .75); lx += .1 }
  const sw = s * .7 * a;
  if (ty === 0) { S('uaR', -.45 + sw * .5, 0, -.18); S('laR', -1.1); S('uaL', -.1 - sw * .9, 0, .2); S('laL', -.7); wx = -.75 }
  if (ty === 1) { S('uaL', -.35 - sw * .5, 0, .12); S('laL', -.75); S('uaR', -.1 + sw * .9, 0, -.15); S('laR', -.6); wx = .35 }
  if (ty === 2) { S('uaR', -.6 + sw * .2, 0, -.2); S('laR', -.75); S('uaL', -.15 - sw * .8, 0, .2); S('laL', -.65); wx = .08 }
  if (ty === 3) { S('uaR', -.35 + sw * .25, 0, -.12); S('laR', -1.15); S('uaL', -.45 - sw * .15, .1, .22); S('laL', -.85); wx = -st.pt * .3 }
  if (!st.gr && ty !== 1) { T.uaL[0] -= .5; T.uaL[2] += .4 }
  // удары и чары
  const D = DUR[st.act] / (st.as || 1), k = st.act ? st.at / D : 9;
  if (k < 1) {
    rate = 34; const w = cl(k / .32), h = ease(cl((k - .3) / .3)), o = ease(cl((k - .72) / .28));
    if (st.act === 'm0') { tyw = mix(mix(0, -.85, w), .95, h) * (1 - o); S('uaR', mix(mix(-.4, -1.7, w), -1.35, h), mix(mix(0, -1.1, w), .9, h), 0); S('laR', mix(-1.2, -.25, max(h, w * .4))); wx = mix(-.6, -.05, h); T.uaL[0] = .4 }
    if (st.act === 'm1') { tyw = mix(mix(0, .85, w), -.9, h) * (1 - o); S('uaR', mix(-1.3, -1.45, h), mix(mix(0, 1.1, w), -1, h), 0); S('laR', mix(-1.5, -.25, h)); wx = mix(-.5, -.05, h); T.uaL[0] = -.6 }
    if (st.act === 'm2') { S('uaR', mix(mix(-.4, -3, w), -.55, h), 0, .1); S('laR', mix(-.9, -.2, h)); S('uaL', mix(mix(-.4, -2.8, w), -.5, h), -.35, 0); wx = mix(-1.3, .55, h); lx += mix(-.25 * w, .5, h) * (1 - o); by += (sin(k * PI) * .22) }
    if (st.act === 'thr') { S('uaL', mix(mix(0, -2.8, w), -.9, h)); S('laL', -.4); tyw = mix(.6 * w, -.6, h) * (1 - o) }
    if (st.act === 'cast') { const f = sin(cl(k) * PI); S('uaL', -1.6 * f - .1, -.15, .1); S('laL', -.25); tyw = -.35 * f }
    if (st.act === 'cast2') { const f = sin(cl(k) * PI); S('uaL', -2.7 * f, 0, .35 * f); S('uaR', -2.5 * f - .3, 0, -.35 * f); S('laR', -.3); S('laL', -.3); wx = 0; lx -= .2 * f; by += .1 * f }
    if (st.act === 'bolt') { const f = 1 - k; S('uaR', -1.15 - st.pt - .3 * f); S('laR', -.35 + .3 * f); wx = .75 * f + .2 - st.pt * .5 }
    if (st.act === 'gun') { const f = exp(-k * 5); S('uaR', -.35 - st.pt * .8 - .55 * f); S('laR', -1.2); wx = -st.pt - .5 * f; tx -= .16 * f; lx -= .08 * f }
    if (st.act === 'slam') { S('uaR', mix(-3, -.7, ease(cl(k * 4)))); S('uaL', mix(-3, -.7, ease(cl(k * 4)))); S('laR', -.2); S('laL', -.2); lx += .45 * (1 - k); by -= .25 * (1 - k); T.ulR = [-1.2, 0, -.2]; T.llR = [1.6, 0, 0]; T.ulL = [-1.1, 0, .2]; T.llL = [1.5, 0, 0]; wx = .4 }
    if (st.act === 'leap') { S('uaR', -2.9); S('uaL', -2.9) }
    if (st.act === 'dash') lx += .4
  }
  let draw = 0;
  if (ty === 1 && (fl & (F.BOW | F.AIM) || (st.act === 'bow' && k < 1))) { rate = 24; draw = st.act === 'bow' && k < .6 && !(fl & F.BOW) ? 0 : st.ch; hy += -.35; tyw = -.95; hY = 1.05; S('uaL', -1.5 - st.pt * .8, 1.02, 0); S('laL', -.06); S('uaR', -1.5 - st.pt * .4, mix(.75, -.75, draw), 0); S('laR', 0, 0, mix(.8, 2.35, draw)); wx = -.02 - st.pt }
  if (ty === 3 && fl & (F.BLK | F.CHG)) { rate = 24; S('uaL', -1.05, -.62, 0); S('laL', -.45); tyw = -.18; by -= .12; T.ulR[0] -= .25; T.ulL[0] -= .35; T.llR[0] += .4; T.llL[0] += .4; if (fl & F.CHG) lx += .42 }
  if (fl & F.WHIRL) { rate = 40; S('uaR', -1.45, -.9, 0); S('laR', -.1); S('uaL', -1.2, .9, 0); wx = 0; ry = -t * 17; lx = .1; by -= .06 }
  if (fl & F.INV) { by -= .1; lx += .28; hx -= .2 }
  if (fl & F.RLD) { S('uaL', -1, -.5, 0); S('laL', -1.1 + sin(t * 14) * .25); if (ty === 3) wx = -.7 }
  if (fl & F.ZIP) { S('uaR', -3.05, 0, .12); S('laR', -.08); S('ulR', -.35 + sin(t * 5) * .15); S('ulL', .1 + sin(t * 5 + 1) * .15); S('llR', .5); S('llL', .7); lx = .3; wx = 1.2 }
  if (fl & F.STUN && !st.dead) { lx = .25; lz = sin(t * 5) * .12; hx = .5; T.uaR[0] = .1; T.uaL[0] = .1; hY = sin(t * 5) * .4 }
  if (st.emo) { const f = st.emo; if (ty === 0) { S('uaR', -.5, 0, -.9); S('laR', -1.9); wx = -1.5; S('uaL', .05, 0, .75); S('laL', -1.5, 0, -.6) } if (ty === 1) { S('uaL', -.5, 0, .35); S('laL', -.5); wx = 0; S('uaR', -.3, .5, -.35); S('laR', -1.7) } if (ty === 2) { S('uaR', -.75, 0, -.35); S('laR', -.8); wx = 0; S('uaL', -1.2, 0, .4); S('laL', -1 + sin(t * 1.7) * .15) } if (ty === 3) { S('uaR', -.55, 0, -.45); S('laR', -1.6); wx = -1.2; S('uaL', -.25, .1, .3); S('laL', -.6) } }
  T.tor = [tx + .02, tyw - hy * .8, 0]; T.head = [hx - tx * .2, hY + (hY ? 0 : -tyw * .7), 0]; T.hip = [0, hy, 0];
  if (p.cp1) { const w = .12 + a * .75 + (st.gr ? 0 : cl(-st.vy * .08, -.3, 1)) + sin(t * 3 + 1) * .05; S('cp1', w + lx * .6 * 0, 0, sin(A.ph) * .06 * a); S('cp2', w * .35 + sin(t * 4) * .08 * (a + .3), 0, 0) }
  if (p.skf) S('skf', .06 + a * .12, 0, sin(A.ph) * .05 * a); if (p.crs) p.crs.rotation.y = t * 1.6;
  const q = 1 - exp(-dt * rate);
  for (const n in T) { const o = p[n]; if (!o) continue; const v = V[n] ||= [0, 0, 0]; for (let i = 0; i < 3; i++) v[i] += (T[n][i] - v[i]) * q; if (n[0] === 'u' && n[1] === 'a') o.rotation.order = 'YXZ'; o.rotation.set(v[0], v[1], v[2]) }
  const vw = V.w ||= [0, 0, 0], arm = ty === 1 ? 'L' : 'R'; vw[0] += (wx - vw[0]) * q; p.wpn.rotation.x = vw[0] - V['ua' + arm][0] - V['la' + arm][0]; if (p.shd) p.shd.rotation.x = -V.uaL[0] - V.laL[0] + (fl & F.CHG ? .2 : 0), p.shd.rotation.y = -V.uaL[1] * .9;
  if (ty === 1) { V.d = mix(V.d || 0, draw * .52, 1 - exp(-dt * 30)); const an = Math.atan2(V.d, .8); p.str.rotation.x = an; p.st2.rotation.x = -an; p.str.scale.y = p.st2.scale.y = 1 / cos(an); p.arw.visible = !!(fl & F.BOW); p.arw.position.z = -V.d }
  const R = V.r ||= [0, 0, 0, 0]; R[0] += (lx - R[0]) * q; R[1] += (lz - R[1]) * q; R[2] += (by - R[2]) * q;
  if (st.dead) { A.dd = min(1, (A.dd || 0) + dt * 2.2); const e = A.dd * A.dd; A.in.rotation.set(-1.45 * e, 0, .15 * e); A.in.position.y = .2 * e; return } A.dd = 0;
  A.in.rotation.set(R[0], fl & F.WHIRL ? ry : 0, R[1]); A.in.position.y = R[2] * (ty === 3 ? 1.2 : 1) - (fl & F.WHIRL ? 0 : 0);
}

// Толпа: v — состояние вида {ph, sp, act, at, t, id, stun}
export function poseMon(id, C, v) {
  C.pose(); const s = sin(v.ph), c = cos(v.ph), a = cl(v.sp / 4), t = v.t, D = actDur(v.act), k = v.act ? v.at / D : 9, f = k < 1 ? sin(cl(k) * PI) : 0, w = k < 1 ? ease(cl(k / .4)) : 0, h = k < 1 ? ease(cl((k - .4) / .2)) : 0, sl = v.stun ? sin(t * 8) * .25 : 0;
  const leg = (A = .9) => { C.set('lR', -s * A * a); C.set('lL', s * A * a) }, bob = abs(c) * .08 * a;
  if (id === 'imp') { leg(1); C.off('bod', 0, bob + sin(t * 3) * .015, 0); C.set('bod', .25 * a + .1, 0, s * .08 * a + sl); C.set('hd', -.2, sin(t * 1.3) * .2, 0); C.set('aR', k < 1 ? mix(-2.6 * w, .3, h) : -.4 + s * .8 * a, 0, -.3); C.set('aL', k < 1 ? mix(-2.4 * w, .2, h) : -.4 - s * .8 * a, 0, .3) }
  else if (id === 'wolf') { const g = v.ph * .9; C.set('fR', -sin(g) * 1 * a); C.set('fL', -sin(g + .5) * 1 * a); C.set('bR', -sin(g + PI) * 1 * a); C.set('bL', -sin(g + PI + .5) * 1 * a); C.off('bod', 0, abs(sin(g)) * .13 * a, 0); C.set('bod', cos(g) * .13 * a - f * .3, 0, sl); C.set('hd', .1 + (k < 1 ? mix(-.6 * w, .45, h) : sin(t * 2) * .06), 0, 0); C.set('tl', .5 + sin(t * 5) * .15, sin(t * 6) * .3, 0) }
  else if (id === 'shroom') { leg(1.1); C.off('bod', 0, bob * 1.4, 0); C.set('bod', .15 * a, 0, s * .14 * a + sl); C.set('hd', sin(v.ph * 2) * .06 * a, 0, 0); if (v.act === 'fuse') C.off('hd', 0, .12 + sin(t * 50) * .05, 0) }
  else if (id === 'spit') { leg(.8); C.set('bod', sin(t * 1.8) * .08 + (k < 1 ? mix(-.45 * w, .5, h) : 0), sin(t * 1.1) * .1, cos(t * 1.4) * .06 + sl); C.set('hd', k < 1 ? mix(-.4 * w, .3, h) : .05, 0, 0) }
  else if (id === 'brute') { leg(.6); C.off('bod', 0, bob * 1.6, 0); C.set('bod', .1 * a + (k < 1 ? mix(-.25 * w, .35, h) : 0), 0, s * .1 * a + sl); C.set('aR', k < 1 ? mix(-2.7 * w, -.4, h) : s * .5 * a, 0, -.15); C.set('aL', k < 1 ? mix(-2.7 * w, -.4, h) : -s * .5 * a, 0, .15) }
  else if (id === 'wisp') { C.off('bod', 0, sin(t * 2.4) * .16, 0); C.set('bod', 0, 0, sl); C.set('hd', .3 * sin(t), t * (k < 1 ? 14 : 2.6), 0); C.set('tl', -.3 - a * .7, 0, 0) }
  else if (id === 'shaman') { C.off('bod', 0, sin(t * 2) * .05 + .05, 0); C.set('bod', .1 * a, 0, sin(t * 1.5) * .04 + sl); C.set('aR', k < 1 ? -.5 - 2.1 * f : -.45, 0, -.1); C.set('aL', k < 1 ? -2 * f : -.2, 0, .3); C.set('hd', 0, sin(t) * .15, 0) }
  else if (id === 'ent') { leg(.5); C.off('bod', 0, bob * 2, 0); const m = v.act === 'stomp', q = m ? cl(k * 1.3) : 0; C.set('bod', k < 1 ? (m ? mix(-.3 * ease(cl(q / .75)), .5, ease(cl((q - .8) / .15))) : mix(-.2 * w, .35, h)) : .06 * a, 0, s * .07 * a + sin(t * .9) * .02); const r = m ? mix(-2.9 * ease(cl(q / .75)), -.7, ease(cl((q - .8) / .15))) : v.act === 'c' ? -2.2 * f : mix(-2.5 * w, -.3, h); C.set('aR', k < 1 ? r : s * .35 * a - .1, 0, -.2); C.set('aL', k < 1 ? (m || v.act === 'c' ? r : -.2) : -s * .35 * a - .1, 0, .2); C.set('fR', -.35 - .2 * f); C.set('fL', -.35 - .2 * f) }
  else if (id === 'queen') { const g = v.ph * 1.3; for (let i = 0; i < 8; i++) { const sd = i % 2 ? 1 : -1, K = (i >> 1) + (i % 2 ? .5 : 0); C.set('g' + i, 0, sin(g + K * PI) * .4 * a * sd + ((i >> 1) - 1.5) * -.32 * sd, max(0, cos(g + K * PI)) * .35 * a * sd) } C.off('bod', 0, sin(t * 2) * .06 + (v.act === 'c' ? .4 * f : 0), 0); C.set('bod', k < 1 ? (v.act === 'a' ? mix(-.4 * w, .2, h) : -.35 * f) : 0, 0, 0); C.set('hd', k < 1 ? mix(-.5 * w, .4, h) : sin(t * 1.7) * .08, 0, 0); C.set('tl', sin(t * 1.3) * .07 - (v.act === 'c' ? .5 * f : 0), 0, 0) }
  else if (id === 'king') { leg(.7); C.off('bod', 0, bob * 1.6, 0); const m = v.act === 'stomp', cs = v.act === 'c'; C.set('bod', .14 * a + (k < 1 ? mix(-.3 * w, .4, h) : 0), k < 1 && !m && !cs ? mix(-.6 * w, .7, h) : 0, s * .05 * a); C.set('aR', k < 1 ? (cs ? -2.6 * f : mix(-2.8 * w, -.6, h)) : -.3 + s * .3 * a, 0, -.2); C.set('aL', k < 1 && (cs || m) ? -2.4 * f : -s * .4 * a, 0, .25); C.set('hd', k < 1 ? .2 * f : sin(t) * .06, 0, 0) }
  else { leg(.9); C.off('bod', 0, bob, 0); C.set('bod', .1 * a, k < 1 && id === 'mel' ? mix(-.5 * w, .5, h) : 0, sl); C.set('aR', id === 'mel' ? (k < 1 ? mix(-2.4 * w, -.5, h) : -.5 + s * .4 * a) : -1.45 + f * -.25, 0, 0); C.set('aL', id === 'mel' ? -.7 : -1.2, id === 'mel' ? 0 : -.4, 0) }
}
export function poseTow(id, A, v) {
  const p = A.p, t = v.t, D = actDur(v.act), k = v.act ? v.at / D : 9;
  if (id === 'guard') { p.hd.rotation.y = v.ay || 0; p.hd.position.y = 3.2 + sin(t * 1.3) * .05 }
  else if (id === 'walker') { const q = v.act === 'stomp' && k < 1 ? k : 0, u = q ? (q < .75 ? ease(q / .75) : 1 - ease(cl((q - .75) / .1))) : 0; p.bod.position.y = 3 + sin(t * 1.1) * .08 + u * 1.1; p.bod.rotation.x = -u * .45; p.hd.rotation.y = cl(v.ay || 0, -1, 1) + sin(t * .7) * .1; p.fR.rotation.x = -u * 1.1; p.fL.rotation.x = -u * 1.1; p.bR.rotation.x = u * .4; p.bL.rotation.x = u * .4 }
  else if (id === 'core') { p.hd.rotation.y = t * .6; p.hd.position.y = 3.6 + sin(t * 1.4) * .18; p.r1.rotation.set(t * .5, t * .7, 0); p.r2.rotation.set(1 - t * .6, t * .4, t * .3) }
  else if (id === 'totem') { p.hd.rotation.y = t * 1.2; p.hd.position.y = 2.25 + sin(t * 2) * .08 }
}
