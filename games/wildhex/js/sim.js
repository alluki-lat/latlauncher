// Wildhex — симуляция. Её ведёт хост (или одиночная игра). Без графики и DOM.
import { F, OWN, HEROES, MINI, MON, MI, TOW, TI, TOTEM, DIFF, itemById, ITEMS, BOONS, calcStats, lvOf, rkM, RMAX, ULT_LV } from './data.js?v=2';
import { GMap, clamp } from './map.js?v=2';
import { heroStep, newCtl, blankInp } from './hero.js?v=2';
import { botThink } from './bots.js?v=2';

const R2 = v => Math.round(v * 100) / 100, R3 = v => Math.round(v * 1000) / 1000;
const SPD = { ar: 62, bo: 50, fb: 34, hat: 40, mb: 34, sp: 20, wi: 24, to: 30, tt: 42, bs: 17 };

export class Sim {
  constructor(o) {
    this.o = o; this.mode = o.mode; this.map = new GMap(o.mode); this.df = DIFF[o.diff ?? 1]; this.t = 0; this.nid = 1; this.U = []; this.ids = new Map(); this.H = []; this.solids = []; this.ev = []; this.tm = []; this.pr = []; this.zn = []; this.np = 1; this.over = 0; this.tk = 0;
    this.gs = o.mode === 'arena' ? { mode: 'arena', t: 0, k: [0, 0], wv: 0 } : { mode: 'siege', t: 0, w: 0, ph: 'prep', tl: 16, left: 0, pads: [0, 0, 0, 0, 0, 0], rd: 0 };
    for (const s of this.map.struct) { const T = TOW[TI[s.ty]]; this.add({ k: 2, ty: TI[s.ty], tm: s.tm, ln: s.ln, x: s.x, z: s.z, hp: T.hp, mh: T.hp, r: T.r, h: T.h, yw: s.tm ? -Math.PI / 2 : Math.PI / 2 }) }
    if (this.mode === 'siege') this.tree = this.U.find(u => u.ty === TI.tree); else this.cores = [0, 1].map(t => this.U.find(u => u.ty === TI.core && u.tm === t));
    this.camps = this.map.camps.map((c, i) => ({ ...c, i, u: [], at: c.m[0] === 'ent' ? 200 : 20 }));
    for (const p of o.players) this.addHero(p);
    this.wave0 = 9; this.q = []; this.next = 0;
  }
  // ───────── юниты ─────────
  add(u) { u.id = this.nid++; u.al = 1; u.s = {}; u.fl = 0; u.vx = u.vy = u.vz = 0; u.kx = u.kz = 0; u.ft = Math.random(); u.rt = Math.random() * .3; u.y ??= this.map.h(u.x, u.z) - (u.ty === TI.core && u.k === 2 ? 0 : 0); u.yw ??= 0; u.hb = new Map(); this.U.push(u); this.ids.set(u.id, u); if (u.k === 2) this.solids.push(u); return u }
  by(id) { return id ? this.ids.get(id) : null }
  after(d, f) { this.tm.push({ t: this.t + d, f }) }
  emit(e) { this.ev.push(e) }
  addHero(p) {
    const H = HEROES[p.ty], n = this.H.filter(h => h.tm === p.tm).length, sp = this.map.spawn(p.tm)[n % 3];
    const u = this.add({ k: 0, ty: p.ty, tm: p.tm, x: sp.x, z: sp.z, yw: sp.yw, r: H.r, h: H.h, nick: p.nick, pid: p.pid, bot: p.bot ? 1 : 0, lv: 1, so: 500, tot: 0, it: [], bn: [], rk: { alt: 1, q: 1, e: 1, r: 1 }, pts: 0, kl: 0, de: 0, as: 0, dd: 0, dt: 0, hl: 0, bar: 500, sh: 0, pt: 0, slot: n, tpn: 0, of: 0, slp: 0 });
    this.H.push(u); u.S = calcStats(u); u.hp = u.mh = u.S.hp; if (p.bot) this.mkBot(u); u.hd = 1; return u;
  }
  mkBot(u) { u.bot = 1; u.c = newCtl(u); u.inp = blankInp(); u.inp.yaw = u.yw; u.b = { rt: 0, ln: u.slot % 2, st: '' }; if (!/^Бот/.test(u.nick || '')) u.nick = 'Бот ' + HEROES[u.ty].n; u.hd = 1 }
  stats(u) { const o = u.mh; u.S = calcStats(u); u.mh = u.S.hp; if (u.al) u.hp = clamp(u.hp + Math.max(0, u.mh - o), 1, u.mh); u.hd = 1 }
  foe(a, b) { return a.tm !== b.tm }
  seen(u, t) { return !(t.k === 0 && (t.fl & F.INV)) }
  vuln(u) { if (u.k !== 2) return true; const T = TOW[u.ty].id; if (this.ecl && T !== 'totem') return true; if (T === 'walker') return !this.U.some(x => x.k === 2 && x.al && x.tm === u.tm && x.ln === u.ln && x.ty === TI.guard); if (T === 'core') return this.U.some(x => x.k === 2 && x.tm === u.tm && !x.al && x.ty === TI.walker); return T !== 'totem' }
  zipLim(l, tm) { const Z = this.map.zip[l], L = this.map.zipLen(l); let b = tm === 0 ? L : 0; for (const s of this.solids) { if (!s.al || s.tm === tm || (s.ln !== l && s.ln !== -1)) continue; const z = this.map.zipNear.call({ zip: [Z] }, s.x, s.z); b = tm === 0 ? Math.min(b, z.s - 27) : Math.max(b, z.s + 27) } return b }

  // ───────── урон ─────────
  hit(t, a, s, o = {}) {
    if (!t || !t.al || this.over || a <= 0) return 0; const S = s && s.k === 0 ? s.S : null;
    if (t.iv > this.t) return 0;
    if (!this.vuln(t)) { if (S) this.emit({ t: 'd', to: s.id, i: t.id, a: 0, c: 9 }); return 0 }
    if (S) {
      if (o.w) { a *= S.wd; if (t.k === 1 || t.k === 3 || t.k === 2) a *= S.vm; if (S.xe && t.hp < t.mh * .35) a *= 1 + S.xe }
      else if (o.s) { a *= S.sp; if (t.k === 2) a *= .55; else if (t.k === 1) a *= .72 }
      if (s.s.rage > this.t) a *= 1.2;
    } else if (s && s.rg > this.t) a *= 1.2;
    if (o.x) a *= o.x;
    if (t.k === 2 && this.mode === 'arena' && this.t > 480) a *= 1 + (this.t - 480) / 240;
    if (t.k === 0) {
      const src = o.from || s;
      if ((t.fl & F.BLK) && src && t.bar > 0) { const dx = src.x - t.x, dz = src.z - t.z, l = Math.hypot(dx, dz) || 1; if ((dx * Math.sin(t.yw) + dz * Math.cos(t.yw)) / l > .3) { const b = Math.min(t.bar, a); t.bar -= b; t.barT = this.t + 2.5; a -= b; this.emit({ t: 'blk', i: t.id }); if (a <= 0) return 0 } }
      a *= 1 - t.S.ar; if (t.ty === 3 && t.hp < t.mh * .4) a *= .8; if (t.fl & F.BAST) a *= .5;
      if (t.sh > 0) { const b = Math.min(t.sh, a); t.sh -= b; a -= b }
      t.hurtT = this.t; if (s) this.emit({ t: 'hu', to: t.id, a: Math.round(a), x: R2(src ? src.x : t.x), z: R2(src ? src.z : t.z) });
    } else if (t.k === 3) { a *= 1 - (MON[t.ty].ar || 0); if (S || (s && s.k !== 3)) { t.agT = this.t + 7; if (s.k === 0) t.agI = s.id } }
    a = Math.min(a, t.hp); t.hp -= a; t.lastHit = this.t; if (t.k === 0) t.dt += a;
    if (s && s.k === 0) {
      s.dd += a; t.hb.set(s.id, this.t); if (a >= .5) this.emit({ t: 'd', to: s.id, i: t.id, a: Math.round(a), c: o.c || 0, s: o.s ? 1 : 0 });
      if (o.w && S.ls) this.heal(s, a * S.ls); if (o.s && S.sls) this.heal(s, a * S.sls); if (o.s && S.fr && t.k !== 2) this.slow(t, S.fr, 2);
      if (o.w && S.ch && !o.nc && Math.random() < S.ch) this.chain(s, t, 55 * (1 + s.lv * .05), 3, { nc: 1 });
      if (t.k === 0) for (const d of this.solids) if (d.al && d.tm === t.tm && Math.hypot(d.x - s.x, d.z - s.z) < TOW[d.ty].rg) { d.agI = s.id; d.agT = this.t + 3 }
    }
    if (t.hp <= .01) { if (t.k === 0 && t.S.sl && !(t.slT > this.t)) { t.slT = this.t + 120; t.hp = t.mh * .4; t.iv = this.t + 1; this.emit({ t: 'ex', ty: 'life', x: t.x, y: t.y + 1, z: t.z, r: 3 }); this.emit({ t: 'msg', to: t.id, m: 'Вторая жизнь сработала' }) } else this.kill(t, s, o) }
    return a;
  }
  heal(u, a) { if (!u.al || a <= 0) return; const b = Math.min(a, u.mh - u.hp); u.hp += b; u.hl = (u.hl || 0) + b }
  stun(t, d) { if (t.k === 2 || !t.al || (t.fl & F.WHIRL)) return; if (t.boss) d *= .3; if (t.k === 0 && t.bot === 0) d *= .85; t.s.stun = Math.max(t.s.stun || 0, this.t + d) }
  root(t, d) { if (t.k === 2 || !t.al || (t.fl & F.WHIRL)) return; if (t.boss) d *= .35; t.s.root = Math.max(t.s.root || 0, this.t + d) }
  slow(t, p, d) { if (t.k === 2 || !t.al || (t.fl & F.WHIRL)) return; if (t.boss) p *= .5; if (!(t.s.slow > this.t) || p >= t.slp) t.slp = p; t.s.slow = Math.max(t.s.slow || 0, this.t + d) }
  knock(t, x, z, f, up = 0) { if (t.k === 2 || t.boss || !t.al || (t.fl & F.WHIRL)) return; const l = Math.hypot(x, z) || 1; if (t.k === 3 && t.r > .8) f *= .45; if (t.k === 0) { const e = { t: 'mv', to: t.id, x: R2(x / l * f), y: up, z: R2(z / l * f) }; if (t.c) this.applyMv(t, e); else this.emit(e) } else { t.kx += x / l * f; t.kz += z / l * f } }
  applyMv(u, e) { u.vx = e.x; u.vz = e.z; if (e.y) { u.vy = e.y; u.gr = 0 } u.c.kb = .32; u.c.dT = 0; u.c.zip = null }
  aoe(x, y, z, r, a, s, o = {}) { const L = []; for (const t of this.U) { if (!t.al || t.tm === s.tm || (o.vy !== undefined && Math.abs(t.y - y) > o.vy)) continue; const d = Math.hypot(t.x - x, t.z - z) - t.r; if (d > r || t.y > y + r + 3 || t.y + t.h < y - 3) continue; L.push(t); if (a) this.hit(t, a * (o.f ? 1 - o.f * clamp(d / r, 0, 1) : 1), s, o); if (o.kn) this.knock(t, t.x - x, t.z - z, o.kn, o.up || 0) } return L }
  chain(s, t, a, n, o = {}, done = new Set()) { let p = [s.x, s.y + 1.3, s.z], c = t; const f = o.nc ? t : null; if (f) p = [t.x, t.y + t.h * .6, t.z]; const pts = [p.map(R2)]; for (let i = 0; i < n && c; i++) { if (!(f && i === 0 && c === f)) { this.hit(c, a, s, o); if (o.s) this.stun(c, .15) } done.add(c.id); pts.push([R2(c.x), R2(c.y + c.h * .6), R2(c.z)]); a *= .82; let b = null, bd = 9; for (const q of this.U) { if (!q.al || q.tm === s.tm || done.has(q.id) || !this.vuln(q)) continue; const d = Math.hypot(q.x - c.x, q.z - c.z) - q.r; if (d < bd) { bd = d; b = q } } c = b } this.emit({ t: 'zap', p: pts }) }

  kill(t, s, o) {
    t.al = 0; t.hp = 0; t.dT = this.t; const hero = s && s.k === 0 ? s : null;
    this.emit({ t: 'k', i: t.id, k: t.k, ty: t.ty, tm: t.tm, s: s ? s.id : 0, x: R2(t.x), y: R2(t.y), z: R2(t.z), sc: t.sc || 1 });
    if (t.k === 0) {
      t.de++; t.s = {}; t.sh = 0; const L = [...t.hb].filter(([i, q]) => this.t - q < 11 && (!hero || i !== hero.id)).map(([i]) => this.by(i)).filter(Boolean), kr = hero || L.shift();
      t.rs = this.t + (this.mode === 'arena' ? 6 + Math.min(34, this.t / 20) : 15); t.rv = 0;
      if (this.mode === 'arena') { this.gs.k[1 - t.tm]++; if (kr && kr.tm !== t.tm) { kr.kl++; this.souls(kr, 220 + t.lv * 45, t); if (kr.ty === 0) this.rcd(kr, 'e') } for (const h of L) if (h.tm !== t.tm) { h.as++; this.souls(h, 110 + t.lv * 25, t) } }
      t.hb.clear(); t.hd = 1; return;
    }
    const near = (r, tm) => this.H.filter(h => h.al && h.tm === tm && Math.hypot(h.x - t.x, h.z - t.z) < r);
    if (t.k === 1) { const so = MINI[t.ty].so * (1 + Math.min(1, this.t / 900)); if (hero) { this.souls(hero, so, t); for (const h of near(26, hero.tm)) if (h !== hero) this.souls(h, so * .55, t) } else for (const h of near(24, 1 - t.tm)) this.souls(h, so * .5, t) }
    if (t.k === 3) {
      if (hero && hero.ty === 0) { if (hero.c) hero.c.cd.e *= .5; else this.emit({ t: 'rcd', to: hero.id, k: 'e', m: .5 }) }
      if (this.mode === 'siege') { hero && hero.kl++; for (const h of this.H) this.souls(h, t.so, h === hero ? t : null); if (hero && hero.S.bx && Math.random() < hero.S.bx) { const x = t.x, y = t.y, z = t.z; this.after(.12, () => { this.emit({ t: 'ex', ty: 'spore', x, y: y + .6, z, r: 3.4 }); this.aoe(x, y, z, 3.4, 70 * hero.S.sp * (1 + this.gs.w * .09), hero, { s: 1 }) }) } }
      else { const c = this.camps[t.cp]; if (t.boss) { const tm = hero ? hero.tm : 0; for (const h of this.H) if (h.tm === tm) { this.souls(h, 420, t); h.s.rage = this.t + 80 } for (const m of this.U) if (m.k === 1 && m.tm === tm) m.rg = this.t + 80; this.gs.rage = [tm, this.t + 80]; this.emit({ t: 'ann', a: 'boss', tm }); c.at = this.t + 240 } else { if (hero) { this.souls(hero, t.so * 1.9, t); for (const h of near(22, hero.tm)) if (h !== hero) this.souls(h, t.so, t) } if (!c.u.some(u => u.al)) c.at = this.t + 75 } }
    }
    if (t.k === 2) {
      const T = TOW[t.ty]; this.emit({ t: 'ann', a: 'st', ty: t.ty, tm: t.tm });
      if (T.id === 'tree') this.end(1); else if (T.id === 'core') this.end(1 - t.tm); else for (const h of this.H) if (h.tm !== t.tm) this.souls(h, T.so, null);
    }
  }
  rcd(u, k) { if (u.c) u.c.cd[k] = 0; else this.emit({ t: 'rcd', to: u.id, k }) }
  souls(u, n, from) { n = Math.round(n * u.S.sg); u.so += n; u.tot += n; if (from) this.emit({ t: 'orb', to: u.id, x: R2(from.x), y: R2(from.y + 1), z: R2(from.z), n }); const l = lvOf(u.tot); if (l > u.lv) { u.pts += l - u.lv; u.lv = l; this.stats(u); this.emit({ t: 'lvl', i: u.id, l }) } u.hd = 1 }
  end(win) { if (this.over) return; this.over = 1; this.gs.end = win; this.emit({ t: 'end', win, w: this.gs.w || 0 }) }

  // ───────── действия героев ─────────
  shopOk(u) { return !u.al || (this.mode === 'siege' ? this.gs.ph === 'prep' || Math.hypot(u.x, u.z) < 13 : Math.hypot(u.x - this.map.base[u.tm].x, u.z) < 17) }
  buy(u, id) { const i = itemById[id]; if (!i || u.it.includes(id) || u.so < i.$ || !this.shopOk(u)) return false; u.so -= i.$; u.it.push(id); this.stats(u); this.emit({ t: 'buy', to: u.id, i: id }); return true }
  up(u, k) { if (u.pts < 1 || !(k in RMAX) || u.rk[k] >= RMAX[k] || (k === 'r' && u.lv < ULT_LV) || (k === 'alt' && !HEROES[u.ty].ab.alt.cd)) return false; u.pts--; u.rk[k]++; u.hd = 1; return true }
  boon(u, id) { if (!u.off || !u.off.includes(id)) return; u.off = null; u.bn.push(id); this.stats(u); if (id === 'b10') { this.tree.mh = Math.round(this.tree.mh * 1.15); this.tree.hp = Math.min(this.tree.mh, this.tree.hp + this.tree.mh * .4) } this.emit({ t: 'buy', to: u.id, i: id }) }
  breakInv(u) { if (u.s.inv > this.t) { u.s.inv = 0; u.s.amb = this.t + .6; return true } return u.s.amb > this.t }
  act(u, a) {
    if (a.k === 'buy') return this.buy(u, a.i); if (a.k === 'up') return this.up(u, a.s); if (a.k === 'boon') return this.boon(u, a.i); if (a.k === 'ready') { if (this.gs.ph === 'prep') { u.rdy = 1; const L = this.H.filter(h => !h.bot); this.gs.rd = L.filter(h => h.rdy).length; if (L.every(h => h.rdy)) this.gs.tl = Math.min(this.gs.tl, 3) } return }
    if (!u.al || this.over) return; const T = this.t, an = (n, s) => this.emit({ t: 'an', i: u.id, a: n, s: s ? R2(s) : 0 }), M = rkM(u, a.k);
    if (a.k === 'fx') { an(a.a); return }
    if (a.k === 'pad') { const i = a.i, l = this.gs.pads[i]; if (l === undefined || l >= 3 || u.so < TOTEM[l][0]) return; const p = this.map.pads[i]; if (Math.hypot(p.x - u.x, p.z - u.z) > 5) return; u.so -= TOTEM[l][0]; u.hd = 1; this.gs.pads[i] = l + 1; if (!l) { const w = this.add({ k: 2, ty: TI.totem, tm: 0, ln: i, x: p.x, z: p.z, hp: 1, mh: 1, r: .7, h: 2.6 }); w.tl = 1 } else this.U.find(x => x.k === 2 && x.ty === TI.totem && x.ln === i).tl = l + 1; this.emit({ t: 'ex', ty: 'grow', x: p.x, y: this.map.h(p.x, p.z), z: p.z, r: 2.4 }); return }
    const amb = this.breakInv(u) && u.ty === 0, d = a.d, o = a.o;
    switch (u.ty + a.k) {
      case '0p': { an('m' + (a.c || 0), u.S.as); const c = a.c | 0; this.after(.13 / u.S.as, () => { if (!u.al) return; const rg = c === 2 ? 4 : 3.3; let n = 0; const L = this.U.filter(t => t.al && t.tm !== u.tm && Math.hypot(t.x - u.x, t.z - u.z) - t.r < rg && Math.abs(t.y + Math.min(t.h, 2) * .5 - u.y - .9) < 2.6 + (t.fly ? 1 : 0)).map(t => { const l = Math.hypot(t.x - u.x, t.z - u.z) || 1; return { t, l: l - t.r, c: l < t.r + .7 ? 1 : ((t.x - u.x) * Math.sin(u.yw) + (t.z - u.z) * Math.cos(u.yw)) / l } }).filter(q => q.c > .25).sort((p, q) => p.l - q.l); for (const { t } of L) { if (++n > 6) break; const l = Math.hypot(t.x - u.x, t.z - u.z) || 1, bk = t.k !== 2 && ((t.x - u.x) * Math.sin(t.yw) + (t.z - u.z) * Math.cos(t.yw)) / l > .35; this.hit(t, [60, 60, 98][c], u, { w: 1, x: (bk ? 1.5 : 1) * (amb ? 1.8 : 1), c: amb ? 3 : bk ? 2 : 0 }); if (c === 2) this.knock(t, t.x - u.x, t.z - u.z, 4) } if (n) this.emit({ t: 'slh', i: u.id, n }) }); break }
      case '0alt': an('thr'); this.shoot('hat', u, o, d, { g: 5, r: .28, a: 74 * M, s: 1, sl: [.4, 2], mu: amb ? 1.8 : 1 }); break;
      case '0q': an('cast'); u.s.inv = T + 5 + .7 * (u.rk.q - 1); this.emit({ t: 'ex', ty: 'smoke', x: u.x, y: u.y + .8, z: u.z, r: 2 }); break;
      case '0e': this.place(u, a.p); this.emit({ t: 'bl', i: u.id, a: a.f.map(R2), b: a.p.map(R2) }); u.s.amb = Math.max(u.s.amb || 0, amb ? T + 1 : 0); { const t = this.by(a.t); if (t && t.tm !== u.tm && t.al) { this.hit(t, 42 * M, u, { s: 1 }); this.slow(t, .3, 1.2) } } break;
      case '0r': u.s.whirl = T + 3.5; u.wT = 0; this.emit({ t: 'an', i: u.id, a: 'whirl' }); break;
      case '1p': { const c = clamp(a.c, .1, 1), pw = a.z && c > .97; an('bow'); this.shoot('ar', u, o, d, { sp: 34 + 46 * c, g: 7, r: .16, a: 26 + 88 * c, w: 1, hs: 1.6, pc: pw ? 3 : 0, mu: pw ? 1.12 : 1 }); break }
      case '1q': { an('bow'); const y = Math.atan2(d[0], d[2]), h = Math.hypot(d[0], d[2]); for (let i = -2; i <= 2; i++) { const A = y + i * .085; this.shoot('ar', u, o, [Math.sin(A) * h, d[1], Math.cos(A) * h], { sp: 58, g: 7, r: .2, a: 44 * M, s: 1, kn: 6, vf: i }) } break }
      case '1e': { an('jump2'); const L = this.zn.filter(z => z.ty === 'trap' && z.src === u); if (L.length > 2) this.zoneOff(L[0]); this.zone('trap', a.p[0], a.p[1], a.p[2], 1.5, 32, u, { on: T + .4, M }); break }
      case '1r': an('bow'); this.zone('rain', ...a.p, 6.5, 4.2, u, { M, on: T + .45 }); break;
      case '2p': an('bolt'); this.shoot('bo', u, o, d, { g: 0, r: .2, a: 24, w: 1, sp: SPD.bo, spl: [1.7, .4], l: 1.3, hs: 1.3 }); break;
      case '2alt': { an('cast'); let b = this.by(a.t), bs = 9; if (!b || !b.al || Math.hypot(b.x - u.x, b.z - u.z) > 20) { b = null; for (const t of this.U) { if (!t.al || t.tm === u.tm || !this.seen(u, t)) continue; const x = t.x - u.x, y = t.y + t.h * .5 - u.y - 1.3, z = t.z - u.z, l = Math.hypot(x, y, z); if (l - t.r > 19) continue; const c = (x * d[0] + y * d[1] + z * d[2]) / l; if (c < .86) continue; const s = l * (1.4 - c); if (s < bs) { bs = s; b = t } } } if (b) this.chain(u, b, 62 * M, 4, { s: 1 }); else this.emit({ t: 'zap', p: [[R2(u.x), R2(u.y + 1.4), R2(u.z)], [R2(o[0] + d[0] * 13), R2(o[1] + d[1] * 13), R2(o[2] + d[2] * 13)]] }); break }
      case '2q': an('cast'); this.shoot('fb', u, o, d, { g: 6, r: .4, a: 108 * M, s: 1, ex: 4.2, brn: 18 * M, kn: 5 }); break;
      case '2e': an('cast2'); this.zone('ice', ...a.p, 4.6, 3.4, u, { M, on: T + .55 }); break;
      case '2r': an('cast2'); this.zone('hole', ...a.p, 8.5, 3.3, u, { M, on: T + .35 }); break;
      case '3p': an('gun'); this.pellets(u, o, d); break;
      case '3q': u.s.chg = T + .72; u.chH = new Set(); u.chM = M; this.emit({ t: 'an', i: u.id, a: 'chg' }); break;
      case '3e': { an('slam'); this.place(u, a.p); this.emit({ t: 'ex', ty: 'quake', x: R2(u.x), y: R2(u.y), z: R2(u.z), r: 6 }); const L = this.aoe(u.x, u.y, u.z, 6, 105 * M, u, { s: 1, vy: 3.4, kn: 3, up: 4 }); for (const t of L) { this.slow(t, .5, 2); if (t.k === 3 || t.k === 1) t.s.tau = [u.id, T + 3.5] } u.sh = Math.min(700, u.sh + 90 + 45 * L.length * M); u.shT = T + 7; break }
      case '3r': an('cast2'); this.zone('dome', ...a.p, 7.5, 7, u, { M }); break;
    }
  }
  place(u, p) { if (u.c) return; u.x = p[0]; u.y = p[1]; u.z = p[2] }
  pellets(u, o, d) {
    const E = [], hs = new Map(); const rt = [d[2], 0, -d[0]], rl = Math.hypot(rt[0], rt[2]) || 1, up = [-(d[1] * d[0]), d[0] * d[0] + d[2] * d[2], -(d[1] * d[2])];
    for (let i = 0; i < 9; i++) { const A = i * 2.399, q = i ? Math.sqrt(i / 9) * .062 : 0, a = Math.cos(A) * q, b = Math.sin(A) * q; let x = d[0] + rt[0] / rl * a + up[0] * b, y = d[1] + up[1] * b, z = d[2] + rt[2] / rl * a + up[2] * b; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; const mx = this.map.ray(o[0], o[1], o[2], x, y, z, 34), h = this.rayU(o, [x, y, z], mx, u.tm); const D = h ? h.d : mx; E.push(R2(D)); if (h) { const f = D < 9 ? 1 : clamp(1 - (D - 9) / 17 * .78, .22, 1), e = hs.get(h.u) || { a: 0, c: 0 }; e.a += 13.5 * f * (h.hd ? 1.3 : 1); e.c |= h.hd ? 1 : 0; hs.set(h.u, e) } }
    this.emit({ t: 'pel', i: u.id, o: o.map(R2), d: d.map(R3), e: E }); for (const [t, e] of hs) { this.hit(t, e.a, u, { w: 1, c: e.c }); if (t.k === 3 || t.k === 1) this.knock(t, d[0], d[2], 2.5) }
  }
  // Ближайший враг на луче
  rayU(o, d, max, tm, skip) { let b = null, bd = max; for (const t of this.U) { if (!t.al || t.tm === tm || t === skip) continue; const q = rayCap(o, d, t, 0, bd); if (q && q.d < bd) { bd = q.d; b = { u: t, d: q.d, hd: q.hd } } } return b }

  shoot(ty, u, o, d, p) { const sp = p.sp || SPD[ty]; const j = { n: this.np++, ty, x: o[0], y: o[1], z: o[2], vx: d[0] * sp, vy: d[1] * sp, vz: d[2] * sp, sp, src: u, tm: u.tm, l: p.l || 3, h: p.pc ? new Set() : null, ...p }; this.pr.push(j); this.emit({ t: 'pj', n: j.n, y: ty, p: [R2(j.x), R2(j.y), R2(j.z), R2(j.vx), R2(j.vy), R2(j.vz)], g: p.g || 0, s: u.id, h: p.home ? p.home.id : 0, v: p.vf }); return j }
  stepPr(dt) {
    for (let i = this.pr.length - 1; i >= 0; i--) {
      const j = this.pr[i]; j.l -= dt; if (j.home) { const t = j.home; if (!t.al && j.l > .6) j.l = .6; const x = t.x - j.x, y = t.y + t.h * .55 - j.y, z = t.z - j.z, l = Math.hypot(x, y, z) || 1; j.vx = x / l * j.sp; j.vy = y / l * j.sp; j.vz = z / l * j.sp } else j.vy -= (j.g || 0) * dt;
      const v = Math.hypot(j.vx, j.vy, j.vz), L = v * dt, d = [j.vx / v, j.vy / v, j.vz / v], o = [j.x, j.y, j.z]; let end = j.l <= 0 ? 1 : 0, at = L, hu = null;
      const w = j.home ? L : this.map.ray(o[0], o[1], o[2], d[0], d[1], d[2], L); if (w < L) { at = w; end = 2 }
      for (const t of this.U) { if (!t.al || t.tm === j.tm || (j.home && t !== j.home) || (j.h && j.h.has(t.id))) continue; const q = rayCap(o, d, t, j.r || .2, at); if (q && q.d <= at) { at = q.d; hu = t; j.hd = q.hd; end = 3 } }
      j.x += d[0] * at; j.y += d[1] * at; j.z += d[2] * at;
      if (hu) { this.land(j, hu, d); if (j.pc && j.h.size < j.pc) { j.h.add(hu.id); continue } }
      if (end) { if (j.ex) { this.emit({ t: 'ex', ty: j.ty, x: R2(j.x), y: R2(j.y), z: R2(j.z), r: j.ex }); const src = j.src; for (const t of this.aoe(j.x, j.y - .6, j.z, j.ex, j.a, src, { s: j.s, f: .35, kn: j.kn, up: 3 })) if (j.brn) { t.s.burn = this.t + 3; t.bd = j.brn; t.bs = src } } this.emit({ t: 'px', n: j.n, p: [R2(j.x), R2(j.y), R2(j.z)], h: end === 3 ? 1 : 0 }); this.pr.splice(i, 1) }
    }
  }
  land(j, t, d) {
    if (j.ex) return; const s = j.src, hd = j.hd && j.hs, a = j.a * (hd ? j.hs : 1), o = { w: j.w, s: j.s, x: j.mu, c: hd ? 1 : 0, from: s };
    this.hit(t, a, s, o); if (j.sl) this.slow(t, j.sl[0], j.sl[1]); if (j.kn && Math.hypot(t.x - s.x, t.z - s.z) < 11) this.knock(t, d[0], d[2], j.kn, 2.5);
    if (j.spl) for (const q of this.U) if (q !== t && q.al && q.tm !== j.tm && Math.hypot(q.x - j.x, q.y + q.h * .4 - j.y, q.z - j.z) - q.r < j.spl[0]) this.hit(q, j.a * j.spl[1], s, { w: j.w, s: j.s, nc: 1 });
  }
  // ───────── зоны ─────────
  zone(ty, x, y, z, r, d, src, o = {}) { const k = { n: this.np++, ty, x, y, z, r, end: this.t + d, src, tm: src.tm, tk: 0, on: this.t, ...o }; this.zn.push(k); this.emit({ t: 'zn', n: k.n, ty, x: R2(x), y: R2(y), z: R2(z), r, d: R2(d), w: R2(k.on - this.t), m: src.tm }); return k }
  zoneOff(k) { const i = this.zn.indexOf(k); if (i >= 0) { this.zn.splice(i, 1); this.emit({ t: 'zx', n: k.n }) } }
  stepZn(dt) {
    for (const k of [...this.zn]) {
      if (this.t > k.end) { if (k.ty === 'hole') { this.emit({ t: 'ex', ty: 'hole', x: k.x, y: k.y + 1.4, z: k.z, r: k.r }); this.aoe(k.x, k.y, k.z, k.r * .8, 200 * k.M, k.src, { s: 1, kn: 9, up: 5 }) } this.zoneOff(k); continue }
      if (this.t < k.on) continue; const first = !k.st; k.st = 1; k.tk -= dt; const tick = k.tk <= 0; if (tick) k.tk = .25;
      const In = (r = k.r) => this.U.filter(t => t.al && t.tm !== k.tm && Math.hypot(t.x - k.x, t.z - k.z) - t.r * .6 < r && Math.abs(t.y - k.y) < 5);
      if (k.ty === 'trap') { const t = In(k.r).find(q => q.k !== 2 && !q.fly && q.y < k.y + 1.2); if (t) { this.hit(t, 72 * k.M, k.src, { s: 1 }); this.root(t, 1.6); this.emit({ t: 'ex', ty: 'trap', x: k.x, y: k.y + .3, z: k.z, r: 1.5 }); this.zoneOff(k) } }
      else if (k.ty === 'rain' && tick) for (const t of In()) { this.hit(t, 27 * k.M, k.src, { s: 1 }); this.slow(t, .3, .6) }
      else if (k.ty === 'ice') { if (first) { this.emit({ t: 'ex', ty: 'ice', x: k.x, y: k.y, z: k.z, r: k.r }); for (const t of In()) { this.hit(t, 85 * k.M, k.src, { s: 1 }); this.root(t, 1.5) } } if (tick) for (const t of In()) this.slow(t, .4, .5) }
      else if (k.ty === 'hole') { for (const t of In()) { if (t.k === 2 || t.boss) continue; const x = k.x - t.x, z = k.z - t.z, l = Math.hypot(x, z); if (l > .8) { if (t.k === 0) { if (tick) this.knock(t, x, z, Math.min(9, l * 2.2)) } else { const p = Math.min(l, 8.5 * dt * (t.r > .8 ? .5 : 1)); t.x += x / l * p; t.z += z / l * p } } } if (tick) for (const t of In()) { this.hit(t, 18 * k.M, k.src, { s: 1 }); this.slow(t, .5, .4) } }
      else if (k.ty === 'dome') { for (const h of this.H) if (h.al && h.tm === k.tm && Math.hypot(h.x - k.x, h.z - k.z) < k.r) { h.s.bast = this.t + .3; this.heal(h, h.mh * .04 * k.M * dt) } if (tick) for (const t of In()) this.slow(t, .3, .5) }
      else if (k.ty === 'pool' && tick) for (const t of In()) if (t.k === 0) this.hit(t, k.a * .25, k.src, {});
      else if (k.ty === 'tele' && first) { this.emit({ t: 'ex', ty: k.fx || 'quake', x: R2(k.x), y: R2(k.y), z: R2(k.z), r: k.r }); for (const t of In()) { if (t.y > k.y + 1.4 && t.k === 0) continue; this.hit(t, k.a * (t.k === 2 ? .5 : 1), k.src, {}); if (k.rt) this.root(t, k.rt); if (k.kn) this.knock(t, t.x - k.x, t.z - k.z, k.kn, 6) } this.zoneOff(k) }
    }
  }

  // ───────── шаг ─────────
  step(dt) {
    this.t += dt; this.gs.t = this.t; for (let i = this.tm.length - 1; i >= 0; i--) if (this.tm[i].t <= this.t) { const f = this.tm[i].f; this.tm.splice(i, 1); f() }
    if (this.over) return; const T = this.t, rv = ++this.tk & 1; // порядок обхода чередуется, чтобы первая команда не получала преимущество
    for (const u of rv ? [...this.H].reverse() : this.H) { this.flags(u); if (u.bot) { botThink(this, u, dt); heroStep(this, u, u.inp, dt, a => this.act(u, a)); const i = u.inp; i.jump = i.dash = i.altE = i.q = i.e = i.r = i.use = i.rl = 0 } this.stepHero(u, dt) }
    for (const u of rv ? [...this.U].reverse() : [...this.U]) { if (!u.al || u.k === 0) continue; if (u.s.burn > T && u.bd) { u.bT = (u.bT || 0) - dt; if (u.bT <= 0) { u.bT = .5; this.hit(u, u.bd * .5, u.bs, { s: 1 }) } } if (!u.al) continue; if (u.k === 1) this.stepMini(u, dt); else if (u.k === 2) this.stepTow(u, dt); else this.stepMon(u, dt); this.flags(u) }
    this.separate(); this.stepPr(dt); this.stepZn(dt); this.mode === 'arena' ? this.stepArena(dt) : this.stepSiege(dt);
    for (let i = this.U.length - 1; i >= 0; i--) { const u = this.U[i]; if (!u.al && u.k !== 0 && T - u.dT > .4) { this.U.splice(i, 1); this.ids.delete(u.id); if (u.k === 2) this.solids.splice(this.solids.indexOf(u), 1) } }
    if ((this.hsT = (this.hsT || 0) - dt) <= 0) { this.hsT = .25; for (const u of this.H) if (u.hd) { u.hd = 0; this.emit(this.hs(u)) } }
  }
  hs(u) { return { t: 'hs', i: u.id, n: u.nick, bot: u.bot, pid: u.pid, lv: u.lv, so: Math.round(u.so), tot: Math.round(u.tot), it: u.it, bn: u.bn, rk: u.rk, pts: u.pts, k: u.kl, d: u.de, a: u.as, dd: Math.round(u.dd), dt: Math.round(u.dt), hl: Math.round(u.hl), rs: u.al ? 0 : R2(u.rs - this.t), off: u.off || null } }
  flags(u) { const s = u.s, T = this.t; u.fl = (u.k === 0 ? (u.of || 0) & OWN : 0) | (s.stun > T ? F.STUN : 0) | (s.root > T ? F.ROOT : 0) | (s.slow > T ? F.SLOW : 0) | (s.inv > T ? F.INV : 0) | (s.burn > T ? F.BURN : 0) | (s.whirl > T ? F.WHIRL : 0) | (s.bast > T ? F.BAST : 0) | (s.chg > T ? F.CHG : 0) | (s.rage > T || u.rg > T ? F.RAGE : 0) | (s.amb > T ? F.AMB : 0) }
  stepHero(u, dt) {
    const T = this.t; if (this.mode === 'arena') { u.pa = (u.pa || 0) + dt; if (u.pa > 2) { u.pa -= 2; this.souls(u, 5, null) } }
    if (!u.al) {
      if (this.mode === 'siege') { const h = this.H.find(h => h.al && h !== u && Math.hypot(h.x - u.x, h.z - u.z) < 2.6); if (h) { u.rv = (u.rv || 0) + dt; if (u.rv > 3) { this.spawnH(u, u.x, u.z, .5); return } } else u.rv = 0 }
      if (T >= u.rs) { const p = this.map.spawn(u.tm)[u.slot % 3]; this.spawnH(u, p.x, p.z, 1, p.yw) } return
    }
    u.hp = Math.min(u.mh, u.hp + u.S.rg * dt * (T - (u.hurtT || -9) > 6 ? 2.2 : 1)); if (u.sh > 0 && T > u.shT) u.sh = Math.max(0, u.sh - 120 * dt);
    if (u.ty === 3) { const mx = 420 + u.lv * 30; if (!(u.barT > T) && !(u.fl & F.BLK)) u.bar = Math.min(mx, u.bar + 85 * dt); if (u.bar <= 0 && !u.bk) { u.bk = 1; this.emit({ t: 'ex', ty: 'shbr', x: u.x, y: u.y + 1.2, z: u.z, r: 2 }) } if (u.bar > 160) u.bk = 0 }
    if (this.mode === 'arena') { for (const b of [0, 1]) { const d = Math.hypot(u.x - this.map.base[b].x, u.z - this.map.base[b].z); if (b === u.tm) { if (d < 11) this.heal(u, u.mh * .14 * dt) } else if (d < 11) this.hit(u, 220 * dt, null) } } else if (Math.hypot(u.x, u.z) < 7.5) this.heal(u, u.mh * .012 * dt);
    if (u.s.burn > T) { u.bT = (u.bT || 0) - dt; if (u.bT <= 0) { u.bT = .5; this.hit(u, u.bd * .5, u.bs, { s: 1 }) } }
    if (u.s.whirl > T) { u.wT -= dt; if (u.wT <= 0) { u.wT = .22; const b = u.dd, L = this.aoe(u.x, u.y, u.z, 3.7, 46 * rkM(u, 'r'), u, { s: 1, vy: 3 }); if (L.length) { this.heal(u, (u.dd - b) * .3); this.emit({ t: 'slh', i: u.id, n: L.length }) } } }
    if (u.s.chg > T) for (const t of this.U) { if (!t.al || t.tm === u.tm || u.chH.has(t.id) || Math.abs(t.y - u.y) > 2.5) continue; if (Math.hypot(t.x - u.x - Math.sin(u.yw), t.z - u.z - Math.cos(u.yw)) < t.r + 1.5) { u.chH.add(t.id); this.hit(t, 78 * u.chM, u, { s: 1 }); this.stun(t, .9); this.knock(t, Math.sin(u.yw) + (t.x - u.x) * .5, Math.cos(u.yw) + (t.z - u.z) * .5, 11, 4); this.emit({ t: 'ex', ty: 'bash', x: R2(t.x), y: R2(t.y + 1), z: R2(t.z), r: 1.6 }) } }
  }
  spawnH(u, x, z, f, yw) { u.al = 1; u.hp = u.mh * f; u.x = x; u.z = z; u.y = this.map.floor(x, z, this.map.h(x, z) + .5); if (yw !== undefined) u.yw = yw; u.s = {}; u.fl = 0; u.sh = 0; u.bar = 500; u.iv = this.t + 1.5; u.vx = u.vy = u.vz = 0; u.rv = 0; u.tpn++; u.hd = 1; if (u.inp) u.inp.yaw = u.yw; this.emit({ t: 'tp', to: u.id, x: R2(x), y: R2(u.y), z: R2(z), yw: R2(u.yw), n: u.tpn }); this.emit({ t: 'ex', ty: 'spawn', x: R2(x), y: R2(u.y), z: R2(z), r: 2 }) }

  // Ходьба солдат и монстров
  mov(u, dx, dz, sp, dt) {
    if (u.fl & F.SLOW) sp *= 1 - u.slp; if (u.fl & (F.STUN | F.ROOT)) sp = 0; const a = Math.min(1, dt * 9); u.vx += (dx * sp - u.vx) * a; u.vz += (dz * sp - u.vz) * a; u.x += (u.vx + u.kx) * dt; u.z += (u.vz + u.kz) * dt; const k = Math.exp(-dt * 5); u.kx *= k; u.kz *= k;
    if (!u.boss) this.map.push(u, u.r); else { const d = Math.hypot(u.x, u.z); if (this.map.round && d > 57) { u.x *= 57 / d; u.z *= 57 / d } }
    for (const s of this.solids) { if (!s.al || (s.ty === TI.totem && u.k === 3 && u.boss)) continue; const x = u.x - s.x, z = u.z - s.z, D = Math.hypot(x, z), R = s.r + u.r * .7; if (D < R && D > .001) { u.x = s.x + x / D * R; u.z = s.z + z / D * R; if (dx || dz) { const c = Math.sign(-dx * z + dz * x) || 1; u.x += z / D * c * -sp * dt * .8; u.z -= x / D * c * -sp * dt * .8 } } }
    const g = this.map.floor(u.x, u.z, u.y - (u.fly || 0)) + (u.fly || 0); u.y += (g - u.y) * Math.min(1, dt * 12); if (dx || dz) this.face(u, Math.atan2(dx, dz), dt)
  }
  face(u, a, dt, k = 9) { let d = a - u.yw; d = Math.atan2(Math.sin(d), Math.cos(d)); u.yw += d * Math.min(1, dt * k) }
  separate() { const L = this.U; for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.al || a.k === 2 || a.k === 0) continue; for (let j = 0; j < L.length; j++) { const b = L[j]; if (i === j || !b.al || b.k === 2) continue; if (b.k !== 0 && j < i) continue; const dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const R = (a.r + b.r) * (b.k === 0 ? .9 : 1.05), d = Math.hypot(dx, dz); if (d < R) { if (d < .01) { a.x += .02; continue } const p = (R - d) * .4, wb = b.k === 0 ? 0 : a.r / (a.r + b.r), wa = 1 - wb; a.x -= dx / d * p * wa; a.z -= dz / d * p * wa; if (wb) { b.x += dx / d * p * wb; b.z += dz / d * p * wb } } } } }
  nearFoe(u, rg, f) { let b = null, bd = rg; for (const t of this.U) { if (!t.al || t.tm === u.tm || !this.seen(u, t)) continue; const e = f ? f(t) : 0; if (e === null) continue; const d = Math.hypot(t.x - u.x, t.z - u.z) - t.r + e; if (d < bd) { bd = d; b = t } } return b }

  stepMini(u, dt) {
    const M = MINI[u.ty]; u.ft -= dt; u.rt -= dt; if (u.fl & F.STUN) { this.mov(u, 0, 0, 0, dt); return }
    if (u.rt <= 0) { u.rt = .35 + Math.random() * .2; const ta = u.s.tau; u.tg = ta && ta[1] > this.t ? this.by(ta[0]) : this.nearFoe(u, Math.max(11, M.rg), t => t.k === 3 ? null : t.k === 0 ? 5 : t.k === 2 ? (this.vuln(t) ? 1 : null) : 0) }
    const t = u.tg; if (t && t.al) { const dx = t.x - u.x, dz = t.z - u.z, l = Math.hypot(dx, dz) || 1; if (l - t.r - u.r < M.rg) { this.mov(u, 0, 0, 0, dt); this.face(u, Math.atan2(dx, dz), dt); if (u.ft <= 0) { u.ft = M.cd; this.emit({ t: 'an', i: u.id, a: 'a' }); const a = u.pw * M.d * (t.k === 0 ? .8 : t.k === 2 ? .85 : 1); this.after(.22, () => { if (!u.al || !t.al) return; if (M.pj) { const o = [u.x + Math.sin(u.yw) * .6, u.y + .95, u.z + Math.cos(u.yw) * .6], e = [t.x - o[0], t.y + Math.min(t.h, 3) * .55 - o[1], t.z - o[2]], q = Math.hypot(...e); this.shoot(M.pj, u, o, e.map(v => v / q), { g: 0, r: .15, a, l: 1 }) } else this.hit(t, a, u) }) } return } this.mov(u, dx / l, dz / l, M.sv, dt); return }
    const P = this.map.lanes[u.ln], n = P.length, i = u.tm ? n - 1 - u.wp : u.wp; let g = P[i]; if (!g) g = [this.cores[1 - u.tm].x, 0]; const dx = g[0] - u.x, dz = g[1] - u.z, l = Math.hypot(dx, dz) || 1; if (l < 4.5 && P[i]) u.wp++; this.mov(u, dx / l, dz / l, M.sv, dt);
  }
  stepTow(u, dt) {
    const T = TOW[u.ty]; u.ft -= dt; if (T.id === 'tree') return; let d = T.d, cd = T.cd, rg = T.rg; if (T.id === 'totem') { [, d, cd, rg] = TOTEM[u.tl - 1]; const b = this.H.reduce((a, h) => a + h.S.tot, 0); d *= (1 + b) * (1 + this.gs.w * .045) } else { d *= 1 + this.t / 1100; if (!this.H.some(h => h.tm !== u.tm && Math.hypot(h.x - u.x, h.z - u.z) < 30) && this.t - (u.lastHit || 0) > 14 && u.hp < u.mh) u.hp = Math.min(u.mh, u.hp + u.mh * .004 * dt) }
    if (T.id === 'walker') { u.sT = (u.sT ?? 5) - dt; if (u.sT <= 0 && this.H.some(h => h.al && h.tm !== u.tm && this.seen(u, h) && Math.hypot(h.x - u.x, h.z - u.z) < 8)) { u.sT = 7; this.emit({ t: 'an', i: u.id, a: 'stomp' }); this.zone('tele', u.x, this.map.h(u.x, u.z), u.z, 8.5, 1.2, u, { on: this.t + 1, a: 135, kn: 10 }) } }
    if (u.ft > 0) return; const y = u.y + u.h * .82;
    let t = u.agT > this.t ? this.by(u.agI) : null; if (!t || !t.al || !this.seen(u, t) || Math.hypot(t.x - u.x, t.z - u.z) > rg) t = this.nearFoe(u, rg, q => (q.k === 3 && q.tm === 2) ? null : q.k === 0 ? 40 : q.boss ? -4 : 0) || this.nearFoe(u, rg, q => q.k === 0 ? 0 : null);
    if (!t) { u.sk = 0; u.ft = .2; return } u.ft = cd; if (t.k === 0) { u.sk = u.st1 === t.id ? Math.min(4, (u.sk || 0) + 1) : 0; u.st1 = t.id; d *= 1 + .22 * u.sk } else { u.sk = 0; u.st1 = 0; if (T.id !== 'totem') d *= 1.5 }
    const e = [t.x - u.x, t.y + t.h * .5 - y, t.z - u.z], q = Math.hypot(...e); u.ay = Math.atan2(e[0], e[2]); this.shoot(T.id === 'totem' ? 'tt' : 'to', u, [u.x, y, u.z], e.map(v => v / q), { r: .3, a: d, home: t, l: 4 });
  }
  // ───────── монстры ─────────
  addMon(ty, x, z, tm, o = {}) { const M = MON[MI[ty]], u = this.add({ k: 3, ty: MI[ty], tm, x, z, hp: Math.round(M.hp * (o.hp || 1)), r: M.r * (o.sc || 1), h: M.h * (o.sc || 1), fly: M.fly || 0, boss: M.boss || 0, so: Math.round(M.so * (o.so || 1)), pw: o.pw || 1, sc: o.sc || 1, el: o.el || 0, ...o.x }); u.mh = u.hp; if (u.fly) u.y += u.fly; u.sT = 4 + Math.random() * 2; u.sk = 0; return u }
  stepMon(u, dt) {
    const M = MON[u.ty], T = this.t; u.ft -= dt; u.rt -= dt; if (u.fl & F.STUN) { this.mov(u, 0, 0, 0, dt); return } const camp = u.tm === 2;
    if (u.rt <= 0) {
      u.rt = .3 + Math.random() * .25; const ta = u.s.tau;
      if (ta && ta[1] > T && this.by(ta[0])?.al) u.tg = this.by(ta[0]);
      else if (camp) { const c = this.camps[u.cp], a = u.agT > T || c.u.some(q => q.al && q.agT > T); u.tg = a ? this.nearFoe(u, 18, t => t.k === 0 ? 0 : null) : null; if (Math.hypot(u.x - c.x, u.z - c.z) > (u.boss ? 13 : 20)) { u.tg = null; u.agT = 0; for (const q of c.u) q.agT = 0; u.back = 1 } }
      else { const ag = M.id === 'brute' ? 7 : u.boss ? 14 : (M.ag || 15), tr = Math.hypot(u.x, u.z); let h = this.nearFoe(u, ag, t => t.k === 0 ? 0 : null); if (!h && u.agT > T) { const a = this.by(u.agI); if (a && a.al && this.seen(u, a) && Math.hypot(a.x - u.x, a.z - u.z) < 26 && M.id !== 'brute') h = a } if (h && M.id === 'shroom' && tr < 14) h = null; if (h && tr < 7 && u.k === 3 && Math.hypot(h.x - u.x, h.z - u.z) > 6 && !M.pj) h = null; u.tg = h || (tr - 2.9 < Math.max(M.rg, 6) ? this.tree : null) }
    }
    if (u.boss) { u.sT -= dt; if (u.sT <= 0 && (u.tg || !camp)) { if (this.bossCast(u, M)) return } if (u.cast > T) { this.mov(u, 0, 0, 0, dt); return } if (u.dash > T) { this.mov(u, u.dvx, u.dvz, 21, dt); for (const h of this.H) if (h.al && h.tm !== u.tm && !u.dH.has(h.id) && Math.hypot(h.x - u.x, h.z - u.z) < u.r + 1.6 && h.y < u.y + 2.4) { u.dH.add(h.id); this.hit(h, 105 * u.pw, u); this.knock(h, h.x - u.x, h.z - u.z, 14, 6) } return } }
    if (M.heal) { u.hT = (u.hT || 2) - dt; if (u.hT <= 0) { u.hT = 3.2; let n = 0; for (const q of this.U) if (q.k === 3 && q.al && q.tm === u.tm && q !== u && q.hp < q.mh && Math.hypot(q.x - u.x, q.z - u.z) < 11 && n++ < 6) { q.hp = Math.min(q.mh, q.hp + q.mh * .1); this.emit({ t: 'ex', ty: 'heal', x: R2(q.x), y: R2(q.y + .8), z: R2(q.z), r: 1 }) } if (n) this.emit({ t: 'an', i: u.id, a: 'c' }) } }
    const t = u.tg; if (t && t.al && (t.k !== 0 || this.seen(u, t))) {
      const dx = t.x - u.x, dz = t.z - u.z, l = Math.hypot(dx, dz) || 1, g = l - t.r - u.r * .6, D = Math.abs(t.y - (u.y - u.fly));
      const los = !M.pj || (u.lt > T ? u.ls : (u.lt = T + .4, u.ls = this.map.los(u.x, u.y + u.h * .7, u.z, t.x, t.y + Math.min(t.h, 3) * .6, t.z)));
      if (g < M.rg && los && (M.pj || D < 3)) {
        const kite = M.pj && t.k === 0 && l < 6 ? -1 : 0, sd = M.pj ? Math.sin(T * .8 + u.id) * .5 : 0; this.mov(u, kite * dx / l + dz / l * sd, kite * dz / l - dx / l * sd, M.sv * .6, dt); this.face(u, Math.atan2(dx, dz), dt, 12);
        if (M.id === 'shroom') { if (!u.fz) { u.fz = 1; this.emit({ t: 'an', i: u.id, a: 'fuse' }); this.after(.55, () => { if (!u.al) return; this.emit({ t: 'ex', ty: 'boom', x: R2(u.x), y: R2(u.y + .5), z: R2(u.z), r: 3.8 }); this.aoe(u.x, u.y, u.z, 3.8, M.d * u.pw, u, { f: .4, kn: 8, up: 4 }); this.kill(u, null) }) } return }
        if (u.ft <= 0) { u.ft = M.cd * (.9 + Math.random() * .2); this.emit({ t: 'an', i: u.id, a: 'a' }); const a = M.d * u.pw; this.after(u.boss ? .4 : .26, () => { if (!u.al || !t.al || (u.fl & F.STUN)) return; if (M.pj) { const o = [u.x + Math.sin(u.yw) * .5, u.y + u.h * .7, u.z + Math.cos(u.yw) * .5], sp = SPD[M.pj], q0 = Math.hypot(t.x - o[0], t.z - o[2]) / sp, ld = t.k === 0 ? .55 : 0, e = [t.x + (t.vx || 0) * q0 * ld - o[0], t.y + Math.min(t.h, 3) * .55 - o[1], t.z + (t.vz || 0) * q0 * ld - o[2]], gr = M.pj === 'sp' ? 9 : 0; e[1] += gr * q0 * q0 / 2; const q = Math.hypot(...e); this.shoot(M.pj, u, o, e.map(v => v / q), { g: gr, r: .28, a, l: 2.4 }) } else if (Math.hypot(t.x - u.x, t.z - u.z) - t.r - u.r * .6 < M.rg + .9 && t.y < u.y + u.h) { this.hit(t, a, u); if (u.boss || u.r > .9) this.knock(t, t.x - u.x, t.z - u.z, 6, 3) } }) } return
      }
      const far = t.k === 0 && !M.fly && !u.boss && !(u.wT2 > T ? u.wk : (u.wT2 = T + .5, u.wk = this.map.walk(u.x, u.z, t.x, t.z)));
      if (far) { if (!(u.pT > T)) { u.pT = T + 1.2; u.pp = this.map.path(u.x, u.z, t.x, t.z) } const p = u.pp && u.pp[0]; if (p) { const X = p[0] - u.x, Z = p[1] - u.z, L = Math.hypot(X, Z) || 1; if (L < 1.2) u.pp.shift(); this.mov(u, X / L, Z / L, M.sv, dt); return } }
      this.mov(u, dx / l, dz / l, M.sv, dt); return
    }
    if (camp) { const c = this.camps[u.cp], x = c.x + u.hx - u.x, z = c.z + u.hz - u.z, l = Math.hypot(x, z); if (l > 1) this.mov(u, x / l, z / l, M.sv * (u.back ? 1.5 : 1), dt); else { u.back = 0; this.mov(u, 0, 0, 0, dt) } if (!(u.agT > T)) u.hp = Math.min(u.mh, u.hp + u.mh * .12 * dt); return }
    const d = u.fly || u.boss ? (l => [-u.x / l, -u.z / l])(Math.hypot(u.x, u.z) || 1) : this.map.flowDir(this.map.flow, u.x, u.z); if (d) this.mov(u, d[0], d[1], M.sv, dt); else { const l = Math.hypot(u.x, u.z) || 1; this.mov(u, -u.x / l, -u.z / l, M.sv, dt) }
  }
  bossCast(u, M) {
    const T = this.t, L = this.H.filter(h => h.al && h.tm !== u.tm && this.seen(u, h) && Math.hypot(h.x - u.x, h.z - u.z) < 32), h = L[Math.random() * L.length | 0], gy = (x, z) => this.map.h(x, z), P = u.pw, rage = u.hp < u.mh * .5; u.sk++; u.sT = (rage ? 4.2 : 5.8) + Math.random(); const an = a => this.emit({ t: 'an', i: u.id, a });
    if (M.id === 'ent') {
      if (u.sk % 3 === 1 || !h) { an('stomp'); u.cast = T + 1.5; this.zone('tele', u.x, gy(u.x, u.z), u.z, 8.5, 1.6, u, { on: T + 1.15, a: 130 * P, kn: 11 }) }
      else if (u.sk % 3 === 2) { an('c'); u.cast = T + 1; for (const q of L) for (let i = 0; i < (rage ? 3 : 2); i++) { const x = q.x + (i ? (Math.random() - .5) * 7 : (q.vx || 0) * .5), z = q.z + (i ? (Math.random() - .5) * 7 : (q.vz || 0) * .5); this.zone('tele', x, gy(x, z), z, 2.6, 1.5, u, { on: T + 1.05 + i * .2, a: 75 * P, rt: 1.3, fx: 'roots' }) } }
      else { an('c'); u.cast = T + .9; if (this.mode === 'siege') for (let i = 0; i < 3; i++) this.spawnMon('imp', u.x + Math.cos(i * 2.1) * 3, u.z + Math.sin(i * 2.1) * 3); else { const n = 10; for (let i = 0; i < n; i++) { const A = i / n * 6.283; this.shoot('bs', u, [u.x, u.y + 1.4, u.z], [Math.sin(A), 0, Math.cos(A)], { r: .4, a: 60 * P, l: 1.6 }) } } }
    } else if (M.id === 'queen') {
      if (u.sk % 3 === 1 && h) { an('c'); u.cast = T + .8; for (const q of L) { const x = q.x, z = q.z; this.zone('tele', x, gy(x, z), z, 3.4, 1.2, u, { on: T + 1, a: 55 * P, fx: 'spore' }); this.after(1, () => u.al && this.zone('pool', x, gy(x, z), z, 3.6, 6, u, { a: 48 * P })) } }
      else if (u.sk % 3 === 2) { an('c'); u.cast = T + .8; for (let i = 0; i < (rage ? 5 : 3); i++) this.spawnMon('wolf', u.x + Math.cos(i * 1.6) * 3.4, u.z + Math.sin(i * 1.6) * 3.4) }
      else if (h) { an('a'); u.dash = T + .55; const x = h.x - u.x, z = h.z - u.z, l = Math.hypot(x, z) || 1; u.dvx = x / l; u.dvz = z / l; u.dH = new Set() }
    } else {
      if (u.sk % 3 === 1 && h) { an('c'); u.cast = T + .75; this.emit({ t: 'warn', x: R2(u.x), z: R2(u.z), i: u.id }); const x = h.x - u.x, z = h.z - u.z, l = Math.hypot(x, z) || 1; u.dvx = x / l; u.dvz = z / l; u.dH = new Set(); this.after(.75, () => { if (u.al) u.dash = this.t + Math.min(1.1, l / 20 + .25) }) }
      else if (u.sk % 3 === 2) { an('c'); u.cast = T + .9; const n = rage ? 18 : 12; for (let w = 0; w < (rage ? 2 : 1); w++) this.after(.45 + w * .45, () => { if (u.al) for (let i = 0; i < n; i++) { const A = (i + w * .5) / n * 6.283; this.shoot('bs', u, [u.x, u.y + 1.2, u.z], [Math.sin(A), 0, Math.cos(A)], { r: .42, a: 58 * P, l: 2.2 }) } }) }
      else { an('stomp'); u.cast = T + 1.2; this.zone('tele', u.x, gy(u.x, u.z), u.z, 7, 1.4, u, { on: T + .95, a: 120 * P, kn: 10, fx: 'boom' }) }
    } return true
  }
  // ───────── режим 3 на 3 ─────────
  stepArena(dt) {
    const g = this.gs;
    // Затмение: с 10-й минуты Сердца открыты, с 13-й они гаснут сами, быстрее у того, кто потерял больше построек
    if (!this.ecl && this.t > 600) { this.ecl = g.ecl = 1; this.emit({ t: 'ann', a: 'ecl' }) } if (this.t > 780) { const n = [0, 1].map(t => this.solids.filter(s => s.al && s.tm === t).length); for (const t of [0, 1]) { const c = this.cores[t], d = clamp(n[1 - t] - n[t], -3, 3); c.hp -= c.mh * dt * (.007 + .0018 * d + (g.k[1 - t] > g.k[t] ? .0006 : 0)); if (c.hp <= 0 && c.al) { this.kill(c, null, {}); return } } }
    if (this.t >= this.wave0) {
      this.wave0 += 30; g.wv++; const pw = 1 + Math.min(3, this.t / 60 * .11), late = this.t > 600 ? 1 : 0;
      for (const tm of g.wv & 1 ? [0, 1] : [1, 0]) for (const ln of [0, 1]) { const fall = !this.U.some(u => u.k === 2 && u.al && u.tm !== tm && u.ln === ln && u.ty === TI.guard), L = [0, 0, 0, 1, 1]; if (fall) L.push(0); if (late) L.push(0, 1); L.forEach((ty, i) => { const P = this.map.lanes[ln], p = P[tm ? P.length - 1 : 0], M = MINI[ty], m = this.add({ k: 1, ty, tm, ln, x: p[0] + (tm ? 1 : -1) * (i * .9), z: p[1] + (i % 2 ? .8 : -.8), hp: Math.round(M.hp * pw * (1 + late * .8)), r: M.r, h: M.h, wp: 1, pw: pw * (1 + late * .8), tg: null }); m.mh = m.hp; if (g.rage && g.rage[0] === tm && g.rage[1] > this.t) m.rg = g.rage[1] }) }
    }
    for (const c of this.camps) if (!c.u.some(u => u.al) && this.t >= c.at) { c.at = 1e9; const k = 1 + this.t / 700; c.u = c.m.map((ty, i) => { const a = i * 2.2, r = i ? 2.2 : 0, u = this.addMon(ty, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, 2, { hp: ty === 'ent' ? .75 * k : k, pw: .9 * k ** .5 }); u.cp = c.i; u.hx = Math.cos(a) * r; u.hz = Math.sin(a) * r; return u }); if (c.m[0] === 'ent') this.emit({ t: 'ann', a: 'ent' }) }
  }
  // ───────── осада ─────────
  spawnMon(ty, x, z, el) { const w = this.gs.w, n = this.H.length, hp = (1 + .1 * (w - 1) + .0085 * (w - 1) ** 2) * this.df.m ** .7, pw = (1 + .055 * (w - 1)) * this.df.m, b = MON[MI[ty]].boss; return this.addMon(ty, x, z, 1, { hp: hp * (el ? 2.3 : 1) * (b ? [.42, .7, 1][n - 1] * (.55 + w * .045) : 1), pw: pw * (el ? 1.25 : 1), sc: el ? 1.28 : 1, el: el ? 1 : 0, so: (el ? 2.2 : 1) * (1 + w * .03) }) }
  startWave() {
    const g = this.gs, w = ++g.w, n = this.H.length; g.ph = 'wave'; g.rd = 0; for (const h of this.H) h.rdy = 0;
    let B = (7 + 4 * (w - 1) + .3 * (w - 1) ** 2) * [1, 1.6, 2.15][n - 1], q = []; const pool = [['imp', 1, 5], ['wolf', 2, 3], ['shroom', 3, 2.2], ['spit', 4, 2.4], ['wisp', 6, 1.8], ['brute', 7, 1.3], ['shaman', 9, .8]].filter(p => w >= p[1]);
    if (w % 5 === 0) { B *= .6; q.push(['ent', 'queen', 'king'][(w / 5 - 1) % 3]); if (w >= 30) q.push(['queen', 'king', 'ent'][(w / 5 - 1) % 3]) }
    const bosses = q.length; let c = 0; while (B > .5 && c < 74) { let s = 0; for (const p of pool) s += p[2]; let r = Math.random() * s, p = pool[0]; for (const e of pool) { r -= e[2]; if (r <= 0) { p = e; break } } const el = w > 5 && Math.random() < Math.min(.3, .02 * (w - 4)) ? 1 : 0, cost = MON[MI[p[0]]].$ * (el ? 2.2 : 1); if (cost > B + 1.5 && p[0] !== 'imp') { B -= .25; continue } q.push(el ? p[0] + '*' : p[0]); B -= cost; c++ }
    if (B > 6) { const k = 1 + B / 60; g.xk = k } else g.xk = 1;
    const G = Math.min(4, 1 + (w / 2 | 0)), gs = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, G); g.gt = gs; this.q = q.map((e, i) => ({ e, g: gs[i % G], b: i < bosses })); this.next = this.t + .5; this.emit({ t: 'ann', a: 'wave', w, b: bosses ? q[0] : '' })
  }
  stepSiege(dt) {
    const g = this.gs; if (g.ph === 'prep') { g.tl -= dt; if (g.tl <= 0) this.startWave(); return }
    let al = 0; for (const u of this.U) if (u.k === 3 && u.al) al++;
    if (this.q.length && this.t >= this.next && al < 34) { const n = Math.min(this.q.length, 1 + (g.w / 6 | 0), 4); for (let i = 0; i < n; i++) { const e = this.q.shift(), G = this.map.gates[e.g], a = Math.random() * 6.28, r = Math.random() * 2.4, u = this.spawnMon(e.e.replace('*', ''), G.x * .96 + Math.cos(a) * r, G.z * .96 + Math.sin(a) * r, e.e.endsWith('*')); if (g.xk > 1) { u.hp = u.mh = Math.round(u.mh * g.xk) } this.emit({ t: 'ex', ty: 'portal', x: R2(u.x), y: R2(u.y + .6), z: R2(u.z), r: 1.2 }) } this.next = this.t + Math.max(.35, 1.15 - g.w * .035) }
    g.left = al + this.q.length;
    if (!al && !this.q.length) {
      g.ph = 'prep'; g.tl = g.w % 3 === 0 ? 30 : 22; g.left = 0; this.tree.hp = Math.min(this.tree.mh, this.tree.hp + this.tree.mh * .08); for (const h of this.H) { this.souls(h, 90 + g.w * 22, null); h.rdy = 0; if (!h.al) h.rs = Math.min(h.rs, this.t + 1.5) }
      if (g.w % 3 === 0) for (const h of this.H) { if (h.off) this.boon(h, h.off[0]); h.off = [...BOONS].sort(() => Math.random() - .5).slice(0, 3).map(b => b.id); h.hd = 1; if (h.bot) this.after(2, () => h.off && this.boon(h, h.off[0])) }
      this.emit({ t: 'ann', a: 'clear', w: g.w })
    }
  }
}
// Луч против «капсулы» юнита: вертикальный цилиндр с радиусом r. hd — попадание в голову
export function rayCap(o, d, t, pr, max) {
  const R = t.r * 1.08 + pr, x = o[0] - t.x, z = o[2] - t.z, a = d[0] * d[0] + d[2] * d[2], y0 = t.y - .1, y1 = t.y + t.h + .05; let q;
  if (a < 1e-7) { if (x * x + z * z > R * R) return null; q = 0 } else { const b = x * d[0] + z * d[2], c = x * x + z * z - R * R, D = b * b - a * c; if (D < 0) return null; const s = Math.sqrt(D); q = (-b - s) / a; if ((-b + s) / a < 0) return null; if (q < 0) q = 0 }
  if (q > max) return null; let y = o[1] + d[1] * q; if (y < y0 - pr || y > y1 + pr) { if (Math.abs(d[1]) < 1e-6) return null; const e = ((y > y1 ? y1 : y0) - o[1]) / d[1]; if (e < q || e > max) return null; const X = x + d[0] * e, Z = z + d[2] * e; if (X * X + Z * Z > R * R) return null; q = e; y = o[1] + d[1] * q }
  return { d: q, hd: t.k !== 2 && y > t.y + t.h * .77 };
}
