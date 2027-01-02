// Still back — онлайн через PeerJS: хозяин комнаты считает мир, остальные шлют своё движение, взгляды и действия
import { Sim } from './sim.js?v=3';
import { HATS, COLS } from './look.js?v=3';
import { clamp, angd, mp, md, AX, axi, fwd, yawOf, dist, sub } from './m.js?v=3';
import { body, stepBolt, isOpen } from './phys.js?v=3';
export const VER = 2; // 2: комнаты и проход сквозь проёмы изменились, старая страница с новой не уживётся
const loadPeer = () => window.Peer ? Promise.resolve() : (() => { const one = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = () => window.Peer ? ok() : no(new Error('peer')); s.onerror = () => { s.remove(); no(new Error('peer')) }; document.head.appendChild(s) }); return one('peerjs.min.js').catch(() => one('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js')) })();
function opts() { if (window.SB_PEER) return window.SB_PEER; const ice = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }]; try { const t = JSON.parse(localStorage.getItem('medieval-turn') || 'null'); if (t && t.u) ice.push({ urls: t.u.split(/[\s,]+/).filter(Boolean), username: t.n, credential: t.p }) } catch (e) { } return { config: { iceServers: ice } } }
const PFX = 'sbk1-', code5 = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += A[Math.random() * A.length | 0]; return s };
export const cleanNick = s => String(s || '').replace(/[<>&"'`\\]/g, '').trim().slice(0, 16) || 'Человечек';
export const cleanLook = l => { l = l && typeof l === 'object' ? l : {}; return { col: Math.abs(l.col | 0) % COLS.length, hat: HATS[l.hat] ? l.hat : 'no' } };
export class Room {
  constructor(cb) { this.cb = cb; this.host = true; this.on = false; this.cs = new Map; this.st = ''; this.ok = 0 }
  say(s, k = 0) { this.st = s; this.er = k; this.cb.status(s) }
  async open(code) {
    this.host = true; this.on = true; this.code = code || code5(); this.say('Открываю комнату…'); try { await loadPeer() } catch (e) { this.on = false; this.say('Сеть недоступна, можно играть одному', 1); return } if (!this.on) return; const p = this.peer = new window.Peer(PFX + this.code, opts());
    p.on('open', () => { if (this.peer === p) { this.ok = 1; this.say('Комната открыта') } }); p.on('connection', c => this.accept(c)); p.on('call', c => this.cb.call && this.cb.call(c)); p.on('disconnected', () => { if (this.peer === p && !p.destroyed) setTimeout(() => { try { if (!p.destroyed && p.disconnected) p.reconnect() } catch (e) { } }, 1500) });
    p.on('error', e => { if (this.peer !== p) return; if (e.type === 'unavailable-id') { p.destroy(); this.open(); return } if (e.type === 'peer-unavailable') return; if (!p.open && !this.cs.size) { this.ok = 0; this.say('Нет связи с сервером комнат, пробую снова…', 1); setTimeout(() => { if (this.peer === p && !p.open) { p.destroy(); this.open(this.code) } }, 4000) } })
  }
  accept(c) {
    const q = { c, id: 0, t: Date.now() }, bye = () => { if (q.id && this.cs.get(q.id) === q) { this.cs.delete(q.id); this.cb.left(q.id) } };
    c.on('data', m => { q.t = Date.now(); if (!m || typeof m !== 'object') return; if (m.t === 'hi') { if (q.id) return; if (m.v !== VER) { c.send({ t: 'no', why: 'У вас разные версии игры. Обновите страницу.' }); return } const r = this.cb.join({ nick: cleanNick(m.nick), look: cleanLook(m.look), pid: String(c.peer || '').slice(0, 64), key: String(m.key || '').slice(0, 24) }); if (!r || r.why) { c.send({ t: 'no', why: r && r.why || 'В группе уже четверо.' }); setTimeout(() => c.close(), 800); return } q.id = r; this.cs.set(r, q); this.cb.joined(r); return } if (m.t === 'bye') return bye(); if (q.id && m.t !== 'pi') this.cb.msg(q.id, m) }); c.on('close', bye); c.on('error', bye)
  }
  join(code) {
    this.host = false; this.code = code; this.on = true; this.say('Ищу комнату…'); return new Promise(async (res, rej) => {
      try { await loadPeer() } catch (e) { return rej(new Error('Не загрузился сетевой модуль. Проверь интернет.')) } const p = this.peer = new window.Peer(opts()); let done = 0; const fail = t => { if (done || this.peer !== p) return; done = 1; this.close(); rej(new Error(t)) }, tm = setTimeout(() => fail('Комната не отвечает. Возможно, сети не соединяются напрямую.'), 20000); p.on('call', c => this.cb.call && this.cb.call(c));
      p.on('error', e => { if (done) return; fail(e.type === 'peer-unavailable' ? 'Комната не найдена. Проверь код и что друг ещё в игре.' : 'Нет связи с сервером комнат. Попробуй ещё раз.') }); p.on('open', () => { this.say('Подключаюсь…'); const c = p.connect(PFX + code, { reliable: true, serialization: 'json' }); this.hc = c; c.on('open', () => c.send({ t: 'hi', v: VER, ...this.cb.me() })); const bye = () => { if (this.peer !== p) return; if (!done) fail('Хозяин закрыл комнату.'); else { this.close(); this.cb.lost() } }; c.on('data', m => { this.lt = Date.now(); if (!m || typeof m !== 'object') return; m = this.rx(m); if (!m) return; if (!done) { if (m.t === 'no') { clearTimeout(tm); fail(String(m.why).slice(0, 120)); return } if (m.t !== 'wel') return; done = 1; clearTimeout(tm); this.st = 'Ты в группе'; try { this.cb.msg(0, m); res() } catch (e) { console.error(e); done = 0; fail('Не удалось разобрать данные комнаты.') } return } if (m.t === 'bye') return bye(); this.cb.msg(0, m) }); c.on('close', bye); c.on('error', bye) })
    })
  }
  /** канал PeerJS не берёт сообщения длиннее 16 КБ, поэтому большие режем на куски */
  tx(c, m) { const s = JSON.stringify(m); if (s.length < 5200) return c.send(m); const id = this.bn = (this.bn || 0) + 1, n = Math.ceil(s.length / 5000); for (let i = 0; i < n; i++) c.send({ t: '#', id, n, s: s.slice(i * 5000, (i + 1) * 5000) }) }
  rx(m) { if (m.t !== '#') return m; const b = this.bf && this.bf.id === m.id ? this.bf : this.bf = { id: m.id, a: [] }; b.a.push(String(m.s)); if (b.a.length < m.n) return null; this.bf = null; return JSON.parse(b.a.join('')) }
  send(m, id) { try { if (this.host) { if (id) { const q = this.cs.get(id); if (q && q.c.open) this.tx(q.c, m) } else for (const q of this.cs.values()) if (q.c.open) this.tx(q.c, m) } else if (this.hc && this.hc.open) this.hc.send(m) } catch (e) { console.warn(e) } }
  tick() { const n = Date.now(); if (n - (this.pt || 0) > 2000) { this.pt = n; this.send({ t: 'pi' }); if (this.host) { for (const [id, q] of this.cs) if (n - q.t > 22000) { try { q.c.close() } catch (e) { } if (this.cs.get(id) === q) { this.cs.delete(id); this.cb.left(id) } } } else if (this.lt && n - this.lt > 22000) { this.close(); this.cb.lost() } } }
  close() { try { this.send({ t: 'bye' }) } catch (e) { } this.on = false; this.ok = 0; const p = this.peer; this.peer = null; this.hc = null; this.cs.clear(); this.lt = 0; setTimeout(() => { try { p && p.destroy() } catch (e) { } }, 120) }
}

// ── упаковка ──
const r3 = v => Math.round(v * 1000) / 1000, r2 = v => Math.round(v * 100) / 100;
export const packP = p => { const b = p.b; return [p.id, b.c, r3(b.p[0]), r3(b.p[1]), r3(b.p[2]), r2(b.yaw), r2(b.pit), b.u, r3(b.s), (b.gr ? 1 : 0) | (p.mu ? 2 : 0) | (p.mic ? 4 : 0) | (p.talk ? 8 : 0), r2(b.vx), r2(b.vy), r2(b.vz), p.tp, p.st === 'ok' ? 0 : 1, p.sg, p.hold, p.em, p.emT > 0 ? r2(p.emT) : 0, p.tool, r2(Math.max(0, Math.min(99, p.tS || 0)))] };
export const snap = S => ({ t: 's', T: r2(S.t), P: S.P.map(packP), c: r2(S.chg), l: S.tail ? [S.tail.id, r2(S.tail.d), S.tail.rd] : 0, i: S.inl || 0, k: S.cams.map(c => [c.id, r2(c.bat), c.on > 0 ? 1 : 0]), h: S.ph });
export const plist = S => S.P.map(p => ({ id: p.id, nick: p.nick, look: p.look, pid: p.pid || '' }));
/** полное состояние для того, кто только что вошёл */
export const full = S => ({ E: S.W.ents.filter(e => e.v && e.v.length && e.k !== 'door' || e.k === 'door').map(e => [e.id, ...e.v]), L: S.W.slots.filter(s => s.to >= 0).map(s => [s.id, s.to, s.alt ? 1 : 0]), D: S.W.slots.filter(s => s.dr >= 0).map(s => [s.id, s.dr]), pl: plist(S), s: snap(S), sg: S.sg, done: S.W.ch.map(c => c.done ? 1 : 0), arr: S.arr, cams: S.cams.map(c => ({ ...c, seen: undefined })), bl: S.bl, kn: S.kn, st: S.st });

/** мир у гостя: те же поля, что у хозяина, но решает не он */
export class Mir extends Sim {
  constructor(W, m, me, o) { super(W, o); this.host = 0; this.me = me; this.nT = []; this.lT = 0; if (m) this.load(m) }
  load(m) { for (const [id, to, a] of m.L) { const s = this.W.slots[id]; if (!s) continue; s.to = to; if (!a) s.alt = null } for (const [id, d] of m.D || []) if (this.W.slots[id]) this.W.slots[id].dr = d; this.redoor(); this.ents(m.E); this.players(m.pl); this.sg = m.sg; m.done.forEach((d, i) => { if (this.W.ch[i]) this.W.ch[i].done = d }); this.arr = m.arr || []; this.cams = m.cams || []; this.bl = m.bl || []; this.kn = m.kn || {}; this.st = m.st || this.st; this.apply(m.s, 1); this.W.v++ }
  ents(L) { for (const a of L) { const e = this.W.ents[a[0]]; if (!e) continue; e.v = a.slice(1); if (e.k === 'blk' && e.st !== 'plat') e.tg = [e.v[1] || 0, e.v[2] || 0, e.v[3] || 0] } }
  players(L) { const old = this.P; this.P = L.map(n => { const p = old.find(q => q.id === n.id); if (p) { p.nick = n.nick; p.look = n.look; p.pid = n.pid; return p } const q = { ...n, b: body(0, [0, 0, 0]), st: 'sign', sg: this.W.start.id, tS: 1, tp: -1, seen: new Set, hold: 0, tr: [], td: 0, em: '', emT: 0, tool: 0, buf: [], s: {} }; q.b.id = n.id; return q }) }
  links(L) { for (const [id, to, dr] of L) { const s = this.W.slots[id]; if (s) { s.to = to; s.alt = null; if (dr != null) s.dr = dr } } this.redoor(); this.W.v++ }
  /** после перестановки у двери другая пара проёмов */
  redoor() { const M = {}; for (const s of this.W.slots) if (s.dr >= 0) (M[s.dr] = M[s.dr] || []).push(s.id); for (const e of this.W.ents) if (e.k === 'door' && M[e.id]) e.s = M[e.id].length > 1 ? M[e.id] : [M[e.id][0], M[e.id][0]] }
  apply(s, first) {
    this.lT = performance.now(); this.t = first || Math.abs(this.t - s.T) > .6 ? s.T : this.t + (s.T - this.t) * .15; this.chg = s.c; this.ph = s.h; this.inl = s.i; if (s.l) this.tail = Object.assign(this.tail || {}, { id: s.l[0], d: s.l[1], rd: s.l[2] }); else this.tail = null; for (const [id, bat, on] of s.k) { const c = this.cams.find(c => c.id === id); if (c) { c.bat = bat; c.on = on } }
    for (const a of s.P) {
      const p = this.by(a[0]); if (!p) continue; const me = p.id === this.me, nt = a[13] !== p.tp, st = a[14] ? 'sign' : 'ok'; p.sg = a[15]; if (!me) { p.hold = a[16]; p.tool = a[19]; p.mu = a[9] & 2; p.mic = a[9] & 4; p.talk = a[9] & 8 } if (!me || !(p.emT > 0)) { p.em = a[17]; p.emT = a[18] } p.tS = a[20]; const n = { t: s.T, c: a[1], p: [a[2], a[3], a[4]], yaw: a[5], pit: a[6], u: a[7], s: a[8], gr: a[9] & 1, v: [a[10], a[11], a[12]] };
      if (nt || first) { p.tp = a[13]; Object.assign(p.b, { c: n.c, p: n.p.slice(), yaw: n.yaw, u: n.u, s: n.s, vx: 0, vy: 0, vz: 0, gd: null, ig: null, gr: 1 }); if (me) p.b.pit = 0; p.buf = []; p.tr = []; p.td = 0; if (me) this.jump = 1 } else if (!me) { p.buf.push(n); if (p.buf.length > 12) p.buf.shift() } if (p.st !== st) { p.st = st; if (me && st === 'ok') this.freed = 1 }
    }
  }
  tick(dt) {
    this.t += dt; this.pt += dt; this.st.t += dt; const W = this.W; this.doors(dt); const at = this.t - .11; for (const e of W.ents) if (e.tg) for (let i = 0; i < 3; i++) e.o[i] += (e.tg[i] - e.o[i]) * Math.min(1, dt * 11);
    for (const p of this.P) { if (p.emT > 0) p.emT -= dt; if (p.st === 'sign') { p.tS -= dt; if (p.id !== this.me) continue } if (p.st === 'ok') this.trail(p); if (p.id === this.me) continue; const B = p.buf; if (!B || !B.length) continue; while (B.length > 2 && B[1].t <= at) B.shift(); const a = B[0], b = B[1] || B[0], k = clamp((at - a.t) / (b.t - a.t || 1), 0, 1.25), y = p.b; let A = a; if (a.c !== b.c) { const s = W.cells[a.c].sl.find(s => s.to >= 0 && W.slots[s.to].c === b.c && Math.abs(AX[0][0]) && dist(mp(W.T(s, W.slots[s.to]), a.p), b.p) < 2.4 * b.s); if (s) { const m = W.T(s, W.slots[s.to]), f = md(m, fwd(a.u, a.yaw)), u = axi(md(m, AX[a.u])); A = { ...a, c: b.c, p: mp(m, a.p), u, yaw: yawOf(u, f), s: b.s } } else A = b } if (A.u !== b.u || Math.abs(A.s - b.s) > .01) A = b; y.c = b.c; y.p = [0, 1, 2].map(i => A.p[i] + (b.p[i] - A.p[i]) * k); y.yaw = A.yaw + angd(A.yaw, b.yaw) * Math.min(1, k); y.pit = a.pit + (b.pit - a.pit) * Math.min(1, k); y.u = b.u; y.s = b.s; y.gr = b.gr; [y.vx, y.vy, y.vz] = b.v }
    for (const n of this.bl) if (!n.rest) stepBolt(W, n, dt)
  }
  /** событие от хозяина, которое меняет списки */
  event(f) { if (f.t === 'bolt') { const n = f.n; this.bl.push({ ...n }); const my = this.bl.filter(b => b.by === n.by); if (my.length > 3) this.bl.splice(this.bl.indexOf(my[0]), 1) } else if (f.t === 'arr') { this.arr.push(f.o); if (f.del) this.arr = this.arr.filter(a => a.id !== f.del) } else if (f.t === 'unarr') this.arr = this.arr.filter(a => a.id !== f.id); else if (f.t === 'camx') this.cams = this.cams.filter(c => c.id !== f.id); else if (f.t === 'cam' && f.c) this.cams.push({ ...f.c }); else if (f.t === 'sign') { const c = this.W.ch[f.ch]; if (c) c.done = 1; this.sg = f.n } }
}
/** движение гостя: проверяем всё, что пришло */
export function guest(S, p, m) {
  const W = S.W, a = m.b; if (!Array.isArray(a) || a.length < 13 || !a.every(Number.isFinite)) return; if (m.tp !== p.tp) return; const c = a[0] | 0; if (!W.cells[c]) return; p.tool = clamp(m.tl | 0, 0, 4); p.mu = m.mu ? 1 : 0; p.mic = m.mc ? 1 : 0; p.talk = m.tk ? 1 : 0; if (p.st !== 'ok') return;
  const b = p.b, P = [a[1], a[2], a[3]]; if (P.some(v => Math.abs(v) > 200)) return; b.c = c; b.p = P; b.yaw = a[4]; b.pit = clamp(a[5], -1.56, 1.56); b.u = clamp(a[6] | 0, 0, 5); b.s = clamp(a[7], .03, 6); b.gr = a[8] ? 1 : 0; b.vx = a[9]; b.vy = a[10]; b.vz = a[11]; b.stuck = a[12]; if (Array.isArray(m.sn)) p.seen = new Set(m.sn.filter(Number.isInteger).slice(0, 64))
}
export const motion = (p, x = {}) => { const b = p.b; return { t: 'm', tp: p.tp, b: [b.c, r3(b.p[0]), r3(b.p[1]), r3(b.p[2]), r2(b.yaw), r2(b.pit), b.u, r3(b.s), b.gr ? 1 : 0, r2(b.vx), r2(b.vy), r2(b.vz), r2(b.stuck || 0)], sn: [...p.seen], ...x } };
