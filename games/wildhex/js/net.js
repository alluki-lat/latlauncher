// Wildhex — онлайн через PeerJS: хост считает игру, остальные шлют движение и действия
import { VER, F, OWN, HEROES, MINI, MON, TOW, TI, calcStats } from './data.js?v=3';
import { GMap } from './map.js?v=3';
import { Sim } from './sim.js?v=3';
import { newCtl } from './hero.js?v=3';

const loadPeer = () => window.Peer ? Promise.resolve() : (() => { const one = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = () => window.Peer ? ok() : no(new Error('peer')); s.onerror = () => { s.remove(); no(new Error('peer')) }; document.head.appendChild(s) }); return one('peerjs.min.js').catch(() => one('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js')) })();
function opts() { if (window.WH_PEER) return window.WH_PEER; const ice = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }]; try { const t = JSON.parse(localStorage.getItem('medieval-turn') || 'null'); if (t && t.u) ice.push({ urls: t.u.split(/[\s,]+/).filter(Boolean), username: t.n, credential: t.p }) } catch (e) { } return { config: { iceServers: ice } } }
const PFX = 'whx1-', code5 = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += A[Math.random() * A.length | 0]; return s };
export const cleanNick = s => String(s || '').replace(/[<>&"'`\\]/g, '').trim().slice(0, 16) || 'Игрок';

// ───────── комната ─────────
export class Room {
  constructor(cb) { this.cb = cb; this.host = true; this.on = false; this.cs = new Map(); this.st = ''; this.n = 1 }
  say(s) { this.st = s; this.cb.status(s) }
  async open(code) {
    this.host = true; this.on = true; this.code = code || code5(); this.say('Открываю комнату…'); try { await loadPeer() } catch (e) { this.on = false; this.say('Не загрузился сетевой модуль. Проверь интернет.'); return } if (!this.on) return;
    const p = this.peer = new window.Peer(PFX + this.code, opts()); p.on('open', () => { if (this.peer === p) { this.ok = 1; this.say('Комната открыта') } }); p.on('connection', c => this.accept(c)); p.on('disconnected', () => { if (this.peer === p && !p.destroyed) setTimeout(() => { try { if (!p.destroyed && p.disconnected) p.reconnect() } catch (e) { } }, 1500) });
    p.on('error', e => { if (this.peer !== p) return; if (e.type === 'unavailable-id') { p.destroy(); this.open(); return } if (e.type === 'peer-unavailable') return; if (!p.open && !this.cs.size) { this.ok = 0; this.say('Нет связи с сервером комнат, пробую снова…'); setTimeout(() => { if (this.peer === p && !p.open) { p.destroy(); this.open(this.code) } }, 3500) } });
  }
  accept(c) {
    const q = { c, id: 0, t: Date.now() }; c.on('data', m => { q.t = Date.now(); if (!m || typeof m !== 'object') return; if (m.t === 'hi') { if (q.id) return; if (m.v !== VER) { c.send({ t: 'no', why: 'У вас разные версии игры. Обновите страницу.' }); return } const r = this.cb.join({ nick: cleanNick(m.nick), ty: m.ty | 0 }); if (!r) { c.send({ t: 'no', why: 'В комнате уже нет мест.' }); setTimeout(() => c.close(), 800); return } q.id = r; this.cs.set(r, q); this.cb.joined(r); return } if (m.t === 'bye') { bye(); return } if (q.id && m.t !== 'pi') this.cb.msg(q.id, m) });
    const bye = () => { if (q.id && this.cs.get(q.id) === q) { this.cs.delete(q.id); this.cb.left(q.id) } }; c.on('close', bye); c.on('error', bye);
  }
  join(code) {
    this.host = false; this.code = code; this.on = true; this.say('Ищу комнату…'); return new Promise(async (res, rej) => {
      try { await loadPeer() } catch (e) { return rej(new Error('Не загрузился сетевой модуль. Проверь интернет.')) } const p = this.peer = new window.Peer(opts()); let done = 0; const fail = t => { if (done || this.peer !== p) return; done = 1; this.close(); rej(new Error(t)) }; const tm = setTimeout(() => fail('Комната не отвечает. Возможно, сети не соединяются напрямую.'), 20000);
      p.on('error', e => fail(e.type === 'peer-unavailable' ? 'Комната не найдена. Проверь код и что хост ещё в игре.' : 'Нет связи с сервером комнат. Попробуй ещё раз.'));
      p.on('open', () => { this.say('Подключаюсь…'); const c = p.connect(PFX + code, { reliable: true, serialization: 'json' }); this.hc = c; c.on('open', () => c.send({ t: 'hi', v: VER, ...this.cb.me() })); c.on('data', m => { this.lt = Date.now(); if (!done) { if (m.t === 'no') { clearTimeout(tm); fail(m.why); return } done = 1; clearTimeout(tm); this.st = 'Ты в комнате'; res() } if (m.t === 'bye') { bye(); return } this.cb.msg(0, m) }); const bye = () => { if (this.peer !== p) return; if (!done) fail('Хост закрыл комнату.'); else { this.close(); this.cb.lost() } }; c.on('close', bye); c.on('error', bye) });
    });
  }
  send(m, id) { if (this.host) { if (id) { const q = this.cs.get(id); if (q && q.c.open) q.c.send(m) } else for (const q of this.cs.values()) if (q.c.open) q.c.send(m) } else if (this.hc && this.hc.open) this.hc.send(m) }
  tick() { const n = Date.now(); if (n - (this.pt || 0) > 2000) { this.pt = n; this.send({ t: 'pi' }); if (this.host) { for (const [id, q] of this.cs) if (n - q.t > 14000) { try { q.c.close() } catch (e) { } if (this.cs.get(id) === q) { this.cs.delete(id); this.cb.left(id) } } } else if (this.lt && n - this.lt > 14000) { this.close(); this.cb.lost() } } }
  close() { try { this.send({ t: 'bye' }) } catch (e) { } this.on = false; const p = this.peer; this.peer = null; this.hc = null; this.cs.clear(); this.lt = 0; setTimeout(() => { try { p && p.destroy() } catch (e) { } }, 120) }
}

// ───────── снимок состояния ─────────
const I = (v, k) => Math.round(v * k);
export function snap(sim) {
  const L = []; for (const u of sim.U) { if (u.k !== 0 && !u.al) continue; const r = [u.id, u.k + u.ty * 4 + u.tm * 64, I(u.x, 50), I(u.y, 50), I(u.z, 50), I(u.yw, 100), Math.ceil(u.hp), u.mh, u.fl]; if (u.k === 0) r.push(I(u.pt || 0, 100), Math.round(u.sh), Math.round(u.bar), I(u.fl & F.SLOW ? u.slp : 0, 100), u.al ? 1 : 0, I(u.rv || 0, 10), u.pid || 0); else if (u.k === 3) { if (u.sc !== 1 || u.el) r.push(I(u.sc, 100), u.el) } else if (u.k === 2) r.push(u.ln, sim.vuln(u) ? 1 : 0); L.push(r) }
  const g = { ...sim.gs }; g.t = Math.round(sim.t * 100) / 100; if (g.tl) g.tl = Math.round(g.tl * 10) / 10; return { t: 's', g, u: L };
}
// Зеркало мира у клиента: те же поля, что у Sim, но без расчёта урона
export class Mir {
  constructor(mode) { this.mode = mode; this.map = new GMap(mode); this.U = []; this.ids = new Map(); this.H = []; this.solids = []; this.gs = { mode }; this.t = 0; this.me = null; this.ec = [] }
  by(i) { return i ? this.ids.get(i) : null }
  zipLim(l, tm) { return Sim.prototype.zipLim.call(this, l, tm) }
  shopOk(u) { return Sim.prototype.shopOk.call(this, u) }
  apply(s, meId) {
    this.gs = s.g; if (Math.abs(this.t - s.g.t) > .6) this.t = s.g.t; else this.t += (s.g.t - this.t) * .1; const seen = new Set();
    for (const r of s.u) {
      const id = r[0]; let u = this.ids.get(id); seen.add(id); const x = r[2] / 50, y = r[3] / 50, z = r[4] / 50, yw = r[5] / 100;
      if (!u) { const k = r[1] & 3, ty = (r[1] >> 2) & 15, tm = r[1] >> 6, D = [HEROES, MINI, TOW, MON][k][ty], sc = k === 3 && r[9] ? r[9] / 100 : 1; u = { id, k, ty, tm, x, y, z, yw, r: D.r * sc, h: D.h * sc, sc, el: k === 3 ? r[10] || 0 : 0, fly: D.fly || 0, boss: D.boss || 0, al: 1, s: {}, vx: 0, vy: 0, vz: 0, fl: 0 }; if (k === 2) { u.ln = r[9]; this.solids.push(u) } if (k === 0) { Object.assign(u, { lv: 1, so: 500, tot: 0, it: [], bn: [], rk: { alt: 1, q: 1, e: 1, r: 1 }, pts: 0, kl: 0, de: 0, as: 0, dd: 0, dt: 0, hl: 0, of: 0, nick: '' }); u.S = calcStats(u); this.H.push(u) } this.U.push(u); this.ids.set(id, u) }
      u.tx = x; u.tY = y; u.tz = z; u.ty_ = yw; u.hp = r[6]; u.mh = r[7]; const me = id === meId; u.fl = me ? (r[8] & ~OWN) | (u.of || 0) : r[8]; if (u.k === 0) { u.sh = r[10]; u.bar = r[11]; u.slp = r[12] / 100; const al = r[13]; if (!al && u.al) u.dT = this.t; u.al = al; u.rv = r[14] / 10; u.pid = r[15]; if (!me) u.pt = r[9] / 100 } if (u.k === 2) u.vu = r[10];
    }
    for (let i = this.U.length - 1; i >= 0; i--) { const u = this.U[i]; if (!seen.has(u.id)) { u.al = 0; this.U.splice(i, 1); this.ids.delete(u.id); let j = this.solids.indexOf(u); if (j >= 0) this.solids.splice(j, 1); j = this.H.indexOf(u); if (j >= 0) this.H.splice(j, 1) } }
    this.me = this.by(meId);
  }
  vuln(u) { return u.k !== 2 || !!u.vu }
  hs(e) { const u = this.by(e.i); if (!u) { this.ec.push(e); return } Object.assign(u, { nick: e.n, bot: e.bot, lv: e.lv, so: e.so, tot: e.tot, it: e.it, bn: e.bn, rk: e.rk, pts: e.pts, kl: e.k, de: e.d, as: e.a, dd: e.dd, dt: e.dt, hl: e.hl, off: e.off, rsA: e.rs ? this.t + e.rs : 0 }); u.S = calcStats(u) }
  step(dt) { this.t += dt; if (this.ec.length) { const L = this.ec; this.ec = []; for (const e of L) if (this.by(e.i)) this.hs(e) } const k = 1 - Math.exp(-dt * 13); for (const u of this.U) { if (u === this.me && u.al) continue; const d = Math.hypot(u.tx - u.x, u.tz - u.z); if (d > 7) { u.x = u.tx; u.y = u.tY; u.z = u.tz } else { u.x += (u.tx - u.x) * k; u.y += (u.tY - u.y) * k; u.z += (u.tz - u.z) * k } const a = u.ty_ - u.yw; u.yw += Math.atan2(Math.sin(a), Math.cos(a)) * k } }
}
