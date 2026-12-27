// Wildhex — запуск, управление, игровой цикл, комнаты
import { VER, F, OWN, HEROES, TEAM, TOW, TI, MON, BOONS, boonById, itemById } from './data.js?v=2';
import { GMap } from './map.js?v=2';
import { Sim } from './sim.js?v=2';
import { heroStep, newCtl, blankInp, useOf } from './hero.js?v=2';
import { View, clampP } from './view.js?v=2';
import { T, lit } from './models.js?v=2';
import { poseHero } from './anim.js?v=2';
import { Room, Mir, snap, cleanNick } from './net.js?v=2';
import * as A from './audio.js?v=2';
import { access, HOME } from './access.js?v=2';
import { $, esc, toast, show, open, IC, ICO, UPK, Hud, drawMenu, drawRoom, drawJoin, drawSet, drawHelp, drawShop, setTab, table } from './ui.js?v=2';

const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const touch = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && !matchMedia('(pointer:fine)').matches), acc = LS.get('medieval-acc', null);
const S = Object.assign({ sens: 1, tsens: 1, fov: 72, snd: .8, mus: .45, shake: 1, assist: 1, q: touch ? 1 : 2, nick: cleanNick(acc && (acc.nick || acc.login) || 'Игрок ' + (100 + Math.random() * 900 | 0)) }, LS.get('wildhex.set', {}));
const M = Object.assign({ ty: 0, mode: 'arena', diff: 1, bots: 1 }, LS.get('wildhex.menu', {})); M.ty = M.ty & 3; if (M.mode !== 'siege') M.mode = 'arena';
const APP = (() => { try { return localStorage.getItem('lat.app') === '1' && !!window.__TAURI_INTERNALS__ } catch (e) { return false } })();
document.body.classList.toggle('tch', touch); A.vol.s = S.snd; A.vol.m = S.mus;

const G = { on: 0, host: 1, W: null, me: null, inp: blankInp(), ui: '', touch, view: null, toast, room: null, lob: null, pid: 1, act: a => act(a), useOf: () => G.W && useOf(G.W, G.me), tbtn };
let hud, stage = null, evq = [], tgt = {}, seq = 0, sndT = 0, inT = 0, lastEnd = null;

// ───────── меню со сценой у костра ─────────
function stageOn() {
  const V = G.view, map = new GMap('siege'); V.start(map); const f = map.props.find(p => p.k === 'fire'), L = Math.hypot(f.x, f.z), dx = f.x / L, dz = f.z / L; stage = { f, dx, dz, h: [], c: 0, map, cx: 0 };
  HEROES.forEach((h, i) => { const s = V.hero(i), o = (1.5 - i) * 1.75, b = -2.3 + Math.abs(i - 1.5) * .55, x = f.x + dx * b - dz * o, z = f.z + dz * b + dx * o; s.root.position.set(x, map.h(x, z), z); const face = Math.atan2(f.x + dx * 6 - x, f.z + dz * 6 - z); s.root.rotation.y = face; V.scene.add(s.root); stage.h.push({ s, A: { p: s.p, in: s.in }, x, z, o, e: 0, face }) });
  const l = stage.l = new T.PointLight('#ffb87a', 16, 14, 1.4); l.position.set(f.x + dx * 1.5, f.y + 2.2, f.z + dz * 1.5); V.scene.add(l); const k = stage.k = new T.SpotLight('#fff0d8', 34, 16, .42, .8, 1.2); V.scene.add(k, k.target); stage.cx = stage.h[M.ty].o;
}
function stageOff() { if (!stage) return; for (const h of stage.h) G.view.scene.remove(h.s.root); G.view.scene.remove(stage.l, stage.k, stage.k.target); stage.k.dispose(); stage.l.dispose(); stage = null }
function stageStep(dt) {
  const V = G.view, s = stage, { f, dx, dz } = s, port = V.w < V.h, t = V.t += dt; s.cx += (s.h[M.ty].o - s.cx) * (1 - Math.exp(-dt * 5)); const d = port ? 5.4 : 4.6;
  s.h.forEach((h, i) => { h.e += ((i === M.ty ? 1 : 0) - h.e) * (1 - Math.exp(-dt * 6)); const y = s.map.h(h.x, h.z); h.s.root.position.set(h.x + dx * h.e * .75, y, h.z + dz * h.e * .75); poseHero(i, h.A, { sp: 0, lf: 1, lr: 0, gr: 1, vy: 0, pt: 0, fl: 0, act: '', at: 0, as: 1, ch: 0, t: t + i * 2.1, emo: h.e > .5 ? 1 : 0 }, dt) });
  const q = s.cx * .86, px = f.x + dx * d - dz * q, pz = f.z + dz * d + dx * q, lx = f.x - dx * 2 - dz * s.cx, lz = f.z - dz * 2 + dx * s.cx; V.cam.position.set(px + Math.sin(t * .3) * .06, f.y + (port ? 1.75 : 1.65) + Math.sin(t * .4) * .04, pz); V.cam.lookAt(lx, f.y + (port ? .55 : 1.12), lz); const fv = port ? 62 : 44; if (V.cam.fov !== fv) { V.cam.fov = fv; V.cam.updateProjectionMatrix() } V.cam.updateMatrixWorld(); const h = s.h[M.ty]; s.k.position.set(px, f.y + 4.4, pz); s.k.target.position.set(h.x, f.y + 1, h.z); s.l.intensity = 15 + Math.sin(t * 12) * 2.4 + Math.sin(t * 19) * 1.8;
  V.fx.update(dt, s.map); V.world.update(t, V.cam, V.fx, { x: f.x, y: f.y, z: f.z }); V.render();
}
const menu = () => drawMenu(M, { touch, app: APP });
function toMenu(msg) { if (G.on) { G.on = 0; hud.stop(); show('tc', 0); if (document.pointerLockElement) document.exitPointerLock(); G.W = null; G.me = null } G.ui = ''; lastEnd = null; show('dlg', 0); show('shop', 0); if (!stage) stageOn(); menu(); show('menu', 1); A.music('menu'); A.mood(0); A.suspend(false); if (msg) toast(msg, 4) }
function saveM() { LS.set('wildhex.menu', M) }

// ───────── лобби ─────────
const mkLob = () => ({ mode: M.mode, diff: M.diff, bots: M.bots, slots: [{ pid: 1, nick: S.nick, ty: M.ty, tm: 0 }] });
const lobOut = () => { if (G.room && G.host) G.room.send({ t: 'lob', lob: G.lob, on: G.on }); if (!G.on || open('dlg')) roomUi() };
const roomUi = () => { if (G.room && !G.on) drawRoom({ lob: G.lob, pid: G.pid, host: G.host, code: G.room.ok || !G.host ? G.room.code : '', st: G.room.st }) };
const inTeam = tm => G.lob.slots.filter(s => G.lob.mode === 'siege' || s.tm === tm).length;
function freeHero(tm, want, pid) { const tk = G.lob.slots.filter(s => s.pid !== pid && (G.lob.mode === 'siege' || s.tm === tm)).map(s => s.ty); if (!tk.includes(want)) return want; for (let i = 0; i < 4; i++) if (!tk.includes(i)) return i; return want }
function fixLob() { const L = G.lob; if (L.mode === 'siege') { L.slots.forEach(s => s.tm = 0); while (L.slots.length > 3) { const s = L.slots.pop(); G.room && G.room.send({ t: 'kick', why: 'В осаде только три места.' }, s.pid) } } else for (const s of L.slots) if (L.slots.filter(q => q.tm === s.tm).length > 3) s.tm = 1 - s.tm; for (const s of L.slots) s.ty = freeHero(s.tm, s.ty, s.pid) }
let nextPid = 2;
const roomCb = {
  me: () => ({ nick: S.nick, ty: M.ty }), status: () => roomUi(),
  join: h => { const L = G.lob, cap = L.mode === 'arena' ? 6 : 3; if (L.slots.length >= cap) return 0; const tm = L.mode === 'arena' && inTeam(0) > inTeam(1) ? 1 : 0, pid = nextPid++; L.slots.push({ pid, nick: h.nick, ty: 0, tm }); const s = L.slots[L.slots.length - 1]; s.ty = freeHero(tm, h.ty & 3, pid); return pid },
  joined: pid => { G.room.send({ t: 'lob', lob: G.lob, on: G.on, you: pid }, pid); const s = G.lob.slots.find(q => q.pid === pid); toast(s.nick + ' в комнате'); A.snd('rdy'); if (G.on) seat(s); lobOut() },
  left: pid => { const i = G.lob.slots.findIndex(q => q.pid === pid); if (i < 0) return; const s = G.lob.slots[i]; G.lob.slots.splice(i, 1); toast(s.nick + ' вышел'); if (G.on) { const u = G.W.H.find(h => h.pid === pid); if (u) { u.pid = 0; u.tpn++; if (G.W.mode === 'siege' && !G.lob.bots) dropHero(u); else G.W.mkBot(u) } } lobOut() },
  lost: () => { G.room = null; toMenu('Связь с хостом потеряна') }, msg: (pid, m) => G.host ? hostMsg(pid, m) : cliMsg(m)
};
function dropHero(u) { const W = G.W; W.U.splice(W.U.indexOf(u), 1); W.H.splice(W.H.indexOf(u), 1); W.ids.delete(u.id) }
// Посадить зашедшего посреди боя: он забирает место бота своей команды вместе с его прогрессом
function seat(s) { const W = G.W, b = W.H.find(h => h.bot && h.tm === s.tm) || W.H.find(h => h.bot); let old = null; if (b) { old = b; dropHero(b); s.tm = b.tm } const tk = W.H.filter(h => h.tm === s.tm).map(h => h.ty); if (tk.includes(s.ty)) for (let i = 0; i < 4; i++) if (!tk.includes(i)) { s.ty = i; break } const u = W.addHero({ pid: s.pid, nick: s.nick, ty: s.ty, tm: s.tm }); const ref = old || W.H.filter(h => h !== u).sort((a, c) => a.tot - c.tot)[0]; if (ref) { u.tot = ref.tot; u.so = old ? old.so + old.it.reduce((a, i) => a + itemById[i].$, 0) : 500 + ref.tot * .8; u.bn = [...ref.bn]; if (old) { u.kl = old.kl; u.de = old.de; u.as = old.as; u.slot = old.slot } W.souls(u, 0); u.hp = u.mh } G.room.send(goMsg(u), s.pid); for (const h of W.H) h.hd = 1 }
const goMsg = u => ({ t: 'go', mode: G.W.mode, you: u.id, tm: u.tm, x: u.x, z: u.z, yw: u.yw });

function hostRoom() { G.host = 1; G.pid = 1; nextPid = 2; G.lob = mkLob(); G.room = new Room(roomCb); roomUi(); G.room.open() }
async function joinRoom(code) { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (code.length < 5) { drawJoin('В коде пять знаков.', code); return } drawJoin('Ищу комнату…', code); G.host = 0; G.lob = null; const r = G.room = new Room({ ...roomCb, status: t => { const e = $('jm'); if (e) e.textContent = t } }); try { await r.join(code) } catch (e) { if (G.room === r) { G.room = null; G.host = 1; if (open('dlg')) drawJoin(e.message, code); else toast(e.message, 4) } } }
function leaveRoom() { const r = G.room; G.room = null; G.host = 1; G.pid = 1; G.lob = null; if (r) r.close(); toMenu() }

// ───────── начало боя ─────────
function startHost() {
  if (!G.lob) G.lob = mkLob(); const L = G.lob; fixLob(); const P = [], rnd = a => a.sort(() => Math.random() - .5); for (const tm of L.mode === 'arena' ? [0, 1] : [0]) { const H = L.slots.filter(s => s.tm === tm); for (const s of H) P.push({ pid: s.pid, nick: s.nick, ty: s.ty, tm }); if (L.mode === 'arena' || L.bots) { const free = rnd([0, 1, 2, 3].filter(i => !H.some(s => s.ty === i))); for (let i = H.length; i < 3; i++) P.push({ ty: free.pop(), tm, bot: 1, nick: '' }) } }
  const W = new Sim({ mode: L.mode, diff: L.diff, players: P }); begin(W, W.H.find(h => h.pid === 1)); if (G.room) for (const s of L.slots) if (s.pid !== 1) { const u = W.H.find(h => h.pid === s.pid); G.room.send(goMsg(u), s.pid) } lobOut()
}
function begin(W, me) {
  stageOff(); show('menu', 0); show('dlg', 0); show('shop', 0); G.W = W; G.me = me; me.c = newCtl(me); Object.assign(G.inp, blankInp(), { yaw: me.yw }); G.on = 1; G.ui = ''; G.acc = 0; evq = []; tgt = {}; lastEnd = null; G.view.start(W.map); G.view.ck.y = me.y; hud.start(); if (touch) { touchUi(); show('tc', 1) } A.music(W.mode); A.mood(.35); fps.t = 0; fps.n = 0;
  hud.ann(W.mode === 'arena' ? '3 на 3' : 'Осада', W.mode === 'arena' ? `Ты за ${me.tm ? 'Сумрак' : 'Рассвет'}. Сломай Сердце врага` : 'Не дай монстрам сломать Древо', '#f6e7c6', 4); setTimeout(() => G.on && G.W === W && hud.hint(touch ? 'Слева движение, справа камера. Открой Лавку: 500 душ уже есть.' : W.mode === 'arena' ? 'B: лавка, 500 душ уже есть. G у троса: канатка на линию.' : 'B: лавка, 500 душ уже есть. G у светящегося круга: поставить тотем.', 11), 4300); if (!touch) lock();
}

// ───────── действия ─────────
const PRED = [{ p: a => 'm' + (a.c || 0), alt: 'thr', q: 'cast', r: 'whirl' }, { p: 'bow', q: 'bow', e: 'jump2', r: 'bow' }, { p: 'bolt', alt: 'cast', q: 'cast', e: 'cast2', r: 'cast2' }, { p: 'gun', q: 'chg', e: 'slam', r: 'cast2' }];
function act(a) {
  const u = G.me; if (G.host) { const r = G.W.act(u, a); if ((a.k === 'buy' || a.k === 'up') && G.ui === 'shop') setTimeout(() => G.ui === 'shop' && drawShop(G)); return r } a.at = [u.x, u.y, u.z, u.yw, u.pt].map(v => Math.round(v * 100) / 100); G.room.send({ t: 'a', a });
  let n = a.k === 'fx' ? a.a : PRED[u.ty][a.k]; if (typeof n === 'function') n = n(a); if (n) G.view.ev({ t: 'an', i: u.id, a: n, s: a.k === 'p' ? u.S.as : 1 }, G.W, u, A.snd); if (a.k === 'p' && (u.ty === 1 || u.ty === 2)) { const v = u.ty === 1 ? 34 + 46 * a.c : 50, d = a.d, n = --seq; G.view.fx.proj({ n, y: u.ty === 1 ? 'ar' : 'bo', p: [...a.o, d[0] * v, d[1] * v, d[2] * v], g: u.ty === 1 ? 7 : 0, s: u.id }); (G.pq ||= []).push({ n, t: G.W.t }) }
}
function setReady() { const g = G.W.gs; if (g.ph === 'prep' && !g.rdy) { g.rdy = 1; A.snd('rdy'); G.act({ k: 'ready' }) } }
function handle(e) {
  const W = G.W, me = G.me, V = G.view; if (!me) return; if (e.to && e.to !== me.id) return; if (!G.host) { if (e.t === 'an' && e.i === me.id && e.a !== 'x') return; if (e.t === 'pj' && e.s === me.id && (e.y === 'ar' || e.y === 'bo') && e.v === undefined && G.pq && G.pq.length) { const q = G.pq.shift(), j = V.fx.pr.get(q.n); if (j) { V.fx.pr.delete(q.n); j.n = e.n; V.fx.pr.set(e.n, j); return } if (W.t - q.t < 3) return } }
  V.ev(e, W, me, A.snd);
  switch (e.t) {
    case 'd': hud.num(e, W); if (e.a) A.snd(e.c ? 'head' : 'mark'); break; case 'hu': if (e.a >= 3) { hud.hits.push({ x: e.x, z: e.z, t: .9 }); if (hud.hits.length > 6) hud.hits.shift(); A.snd('hurt'); V.fx.shake(Math.min(.35, e.a / 300)) } break;
    case 'hs': if (!G.host) W.hs(e); if (e.i === me.id && G.ui === 'shop') drawShop(G); break; case 'orb': A.snd('soul'); if (e.n > 30) { const V0 = V.fx; for (let i = 0; i < 5; i++) V0.p({ x: e.x, y: e.y, z: e.z, vx: (me.x - e.x) * 1.4 + (Math.random() - .5) * 3, vy: 2 + (me.y + 1 - e.y) * 1.4 + Math.random() * 2, vz: (me.z - e.z) * 1.4 + (Math.random() - .5) * 3, g: 2, s: .13, l: .65, c: '#7df0c0', gl: 1 }) } break;
    case 'lvl': if (e.i === me.id) { A.snd('lvl'); hud.ann('Уровень ' + e.l, e.l === 4 ? 'Открыта главная способность' : 'Очко умения: ' + (touch ? 'нажми +' : 'клавиши 5–8'), '#7df0c0', 1.8); V.fx.ring(me.x, me.y, me.z, 2.4, '#7df0c0', .7) } break; case 'buy': A.snd('buy'); toast('Получено: ' + (itemById[e.i] || boonById[e.i]).n, 1.8); break; case 'msg': toast(e.m); break;
    case 'tp': if (!G.host) { me.tpn = e.n } me.x = e.x; me.y = e.y; me.z = e.z; me.vx = me.vy = me.vz = 0; if (e.yw !== undefined && Math.hypot(e.x, e.z) > 0) G.inp.yaw = e.yw; V.ck.y = me.y; break; case 'mv': if (me.c) Sim.prototype.applyMv(me, e); break; case 'rcd': if (me.c) me.c.cd[e.k] *= e.m || 0; break;
    case 'k': { const s = W.by(e.s), v = W.by(e.i); if (e.k === 0 && v) hud.feed(`<span style="color:${s ? TEAM[s.k === 0 ? s.tm : s.tm].c : '#d6d9c8'}">${esc(s ? s.k === 0 ? s.nick : s.k === 2 ? TOW[s.ty].n : s.k === 3 ? MON[s.ty].n : 'Солдаты' : 'Лес')}</span> ✕ <span style="color:${TEAM[v.tm].c}">${esc(v.nick)}</span>`); if (e.i === me.id && G.ui === '') G.inp.alt = 0; if (e.s === me.id && e.k === 0) { hud.ann('Повержен: ' + (v ? v.nick : ''), '', '#ffd24a', 1.6); A.snd('lvl') } break }
    case 'ann': announce(e, me, W); break; case 'end': endMatch(e); break; case 'zn': if (e.ty === 'tele' && e.m !== me.tm && Math.hypot(e.x - me.x, e.z - me.z) < e.r + 1) A.snd('fuse'); break;
  }
}
function announce(e, me, W) {
  A.snd('ann'); const foe = e.tm !== undefined && e.tm !== me.tm; if (e.a === 'wave') { hud.ann('Волна ' + e.w, e.b ? 'Идёт босс: ' + MON.find(m => m.id === e.b).n : '', e.b ? '#ff6a5a' : '#f6e7c6'); A.mood(e.b ? 1 : .75); W.gs.rdy = 0 } if (e.a === 'clear') { hud.ann(`Волна ${e.w} отбита`, e.w % 3 === 0 ? 'Лес предлагает дар' : 'Время для лавки и тотемов', '#7df0c0'); A.mood(.2); W.gs.rdy = 0; LS.set('wildhex.best', Math.max(LS.get('wildhex.best', 0), e.w)) }
  if (e.a === 'st') { const T0 = TOW[e.ty]; if (T0.id === 'guard' || T0.id === 'walker') hud.ann(foe ? T0.n + ' врага пал' : 'Наш ' + T0.n + ' пал', foe ? (T0.id === 'guard' ? 'Впереди Исполин' : 'Сердце врага открыто') : 'Держите линию', foe ? '#7df0c0' : '#ff6a5a') } if (e.a === 'ent') hud.ann('Древний Энт пробудился', 'Он в центре карты. Победа усилит команду', '#b6e36a'); if (e.a === 'boss') hud.ann(foe ? 'Враг получил силу леса' : 'Сила леса с нами', '+20% урона на 80 с', foe ? '#ff6a5a' : '#7df0c0'); if (e.a === 'ecl') { hud.ann('Затмение', 'Все постройки открыты. Ломайте Сердце', '#ff9a3d', 4); A.mood(1) }
}
function endMatch(e) {
  const W = G.W, A0 = W.mode === 'arena', win = A0 && e.win === G.me.tm, w = Math.max(0, (W.gs.w || 1) - 1), best = Math.max(LS.get('wildhex.best', 0), A0 ? 0 : w); A.snd(win ? 'win' : 'lose'); A.mood(0); G.ended = 1; hud.ann(A0 ? (win ? 'Победа' : 'Поражение') : 'Древо пало', A0 ? '' : `Отбито волн: ${w}`, win ? '#ffd24a' : '#ff6a5a', 3); lastEnd = W;
  setTimeout(() => { if (G.W !== W || !G.on) return; G.ui = 'end'; show('shop', 0); if (document.pointerLockElement) document.exitPointerLock(); show('dlg', 1); $('dlg')._h = null; $('dlg').innerHTML = `<div class="win" style="width:min(760px,100%)"><h2 style="color:${win ? '#ffd24a' : A0 ? '#ff8a7a' : '#7df0c0'};font-size:42px">${A0 ? (win ? 'Победа' : 'Поражение') : 'Отбито волн: ' + w}</h2>${A0 ? '' : `<p>Лучший результат на этом устройстве: ${best}</p>`}${table(G)}<div class="row" style="margin-top:16px;justify-content:space-between"><button class="gh" data-a="quit">В меню</button>${G.host ? '<button class="go" data-a="again">Ещё бой</button>' : '<span>Ждём, пока хост начнёт новый бой</span>'}</div></div>` }, 2600)
}

// ───────── сеть в бою ─────────
function hostMsg(pid, m) {
  const s = G.lob.slots.find(q => q.pid === pid); if (!s) return; if (m.t === 'set') { if (G.on) return; if (m.team) { const t = 1 - s.tm; if (G.lob.mode === 'arena' && inTeam(t) < 3) { s.tm = t; s.ty = freeHero(t, s.ty, pid) } } else if (m.ty !== undefined) { const w = m.ty & 3; if (freeHero(s.tm, w, pid) === w) s.ty = w } lobOut(); return }
  if (!G.on) return; const W = G.W, u = W.H.find(h => h.pid === pid); if (!u || u.c) return; const num = a => Array.isArray(a) && a.every(v => typeof v === 'number' && isFinite(v));
  if (m.t === 'i') { if (m.n !== u.tpn || !u.al || !num(m.p)) return; const p = m.p; u.rx = p[0]; u.ry = p[1]; u.rz = p[2]; u.yw = p[3]; u.pt = p[4]; u.vx = p[5]; u.vz = p[6]; u.of = m.of & OWN }
  if (m.t === 'a' && m.a && typeof m.a === 'object') { const a = m.a; for (const k of ['o', 'd', 'p', 'f']) if (a[k] !== undefined && !num(a[k])) return; if (['p', 'alt', 'q'].includes(a.k) && (!a.o || !a.d)) return; if ((a.k === 'e' || a.k === 'r') && !a.p) return; if (num(a.at) && u.al && !['buy', 'up', 'boon', 'ready'].includes(a.k)) { if (Math.hypot(a.at[0] - u.x, a.at[2] - u.z) < 14) { u.x = u.rx = a.at[0]; u.y = u.ry = a.at[1]; u.z = u.rz = a.at[2] } u.yw = a.at[3]; u.pt = a.at[4] } W.act(u, a) }
}
function cliMsg(m) {
  if (m.t === 'lob') { G.lob = m.lob; if (m.you) { G.pid = m.you; const s = m.lob.slots.find(q => q.pid === m.you); if (s) M.ty = s.ty } if (!m.on) { if (G.on) toMenu(); roomUi() } else if (!G.on) toast('Бой уже идёт, подключаю…') }
  if (m.t === 'kick') { toast(m.why, 4); leaveRoom() } if (m.t === 'go') { const W = new Mir(m.mode); W.apply({ g: { mode: m.mode, t: 0 }, u: [] }, 0); W.wait = m; G.mir = W; G.on && (G.on = 0) }
  if (m.t === 'b') { const W = G.mir; if (!W) return; if (W.wait) { W.apply(m.s, W.wait.you); const me = W.by(W.wait.you); if (!me) return; const w = W.wait; W.wait = 0; me.tpn = 0; me.x = w.x; me.z = w.z; me.yw = w.yw; me.y = W.map.h(w.x, w.z); begin(W, me) } else if (G.on && G.W === W) { W.apply(m.s, G.me.id) } if (G.on) for (const e of m.e) evq.push(e) }
}
function netOut(dt) {
  if (!G.room) return; G.room.tick(); inT -= dt; if (inT > 0) return;
  if (G.host) { inT = 1 / 15; if (!G.room.cs.size) { tgt = { all: [] }; return } const s = snap(G.W), all = tgt.all || []; for (const id of G.room.cs.keys()) G.room.send({ t: 'b', s, e: tgt[id] ? all.concat(tgt[id]) : all }, id); tgt = { all: [] } }
  else { inT = 1 / 20; const u = G.me; if (u && u.al) G.room.send({ t: 'i', n: u.tpn, p: [u.x, u.y, u.z, u.yw, u.pt, u.vx, u.vz].map(v => Math.round(v * 100) / 100), of: u.of }) }
}
function queue(e) { if (!G.room || !G.room.cs.size) return; if (e.to) { const u = G.W.by(e.to); if (!u || !u.pid || u.pid === 1) return; (tgt[u.pid] ||= []).push(e) } else (tgt.all ||= []).push(e) }

// ───────── цикл ─────────
const fps = { t: 0, n: 0 };
function step(dt) {
  const W = G.W, me = G.me, inp = G.inp; if (G.ui || G.ended) { inp.mx = inp.mz = inp.fire = inp.alt = 0 } else move(); if (window.WH.auto) window.WH.auto(dt);
  if (G.host) { for (const u of W.H) if (!u.c && u.al && u.rx !== undefined) { const k = 1 - Math.exp(-dt * 22); u.x += (u.rx - u.x) * k; u.y += (u.ry - u.y) * k; u.z += (u.rz - u.z) * k } heroStep(W, me, inp, dt, a => act(a)); edges(); W.step(dt); const L = W.ev; W.ev = []; for (const e of L) { queue(e); handle(e) } }
  else { W.step(dt); heroStep(W, me, inp, dt, a => act(a)); edges(); const L = evq; evq = []; for (const e of L) handle(e) }
  if (inp.yawTo !== undefined) { inp.yaw = inp.yawTo; inp.yawTo = undefined } netOut(dt);
}
const edges = () => { const i = G.inp; i.jump = i.dash = i.altE = i.q = i.e = i.r = i.rl = i.use = 0 };
let last = 0;
function frame(ts) {
  requestAnimationFrame(frame); let dt = Math.min(.1, (ts - last) / 1000 || .016); last = ts; if (document.hidden) return; const V = G.view;
  if (!G.on) { if (stage) stageStep(Math.min(dt, .05)); if (G.room) G.room.tick(); return }
  if (G.on && G.ended && !G.W.over && !G.W.gs.end) G.ended = 0; const solo = !G.room || (G.host && !G.room.cs.size), pause = solo && (G.ui === 'pause' || G.ui === 'set' || G.ui === 'help');
  if (fps.rs) { fps.rs = 0; V.size() }
  if (!pause) { let n = Math.ceil(dt / .035); for (let i = 0; i < n && G.on; i++) step(dt / n) } if (!G.on || !G.me) return; const me = G.me, W = G.W, vd = pause ? 0 : dt;
  V.sync(W, me, vd); V.camera(W, me, G.inp, dt, { fov: S.fov, shake: S.shake, port: V.w < V.h }); V.aim(W, me, G.inp, touch && +S.assist); V.fx.update(vd, W.map, i => W.by(i)); V.world.update(V.t, V.cam, V.fx, me); A.listen(me.x, me.z, G.inp.yaw); V.render(); hud.update(dt); hud.draw(vd);
  fps.t += dt; fps.n++; if (fps.t > 3.5) { const f = fps.n / fps.t; fps.t = fps.n = 0; if (f < 38 && (V.rs || 1) > .55) { V.rs = (V.rs || 1) * .82; fps.rs = 1 } else if (f < 24 && V.r.shadowMap.enabled && V.world) { V.world.sun.castShadow = false } }
}
addEventListener('pagehide', () => { if (G.room) try { G.room.send({ t: 'bye' }) } catch (e) { } });
// Когда вкладка скрыта, хост с друзьями продолжает считать бой
let bg = null; document.addEventListener('visibilitychange', () => { const h = document.hidden; if (h && G.on && G.room && (G.host ? G.room.cs.size : 1)) { if (!bg) try { bg = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)']))); let l = performance.now(); bg.onmessage = () => { const n = performance.now(), d = Math.min(.2, (n - l) / 1000); l = n; if (!document.hidden || !G.on) return; G.inp.mx = G.inp.mz = G.inp.fire = 0; for (let i = 0; i < 6 && i * .035 < d; i++) step(Math.min(.035, d - i * .035)) } } catch (e) { } } else if (!h && bg) { bg.terminate(); bg = null } if (h && G.on && !G.room && !G.ui && !G.ended) pause(); if (h) A.suspend(true); else if (G.on || stage) A.suspend(false); last = performance.now() });

// ───────── клавиатура и мышь ─────────
const K = {}; let mb = 0;
function move() { const i = G.inp, s = Math.sin(i.yaw), c = Math.cos(i.yaw); let f = 0, r = 0; if (touch && stick.id !== null) { f = -stick.y; r = stick.x } f += (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); r += (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); i.mx = s * f - c * r; i.mz = c * f + s * r; i.fire = mb & 1 || tb.fire ? 1 : 0; i.alt = mb & 2 || tb.alt ? 1 : 0 }
const lock = () => { try { const p = $('cv').requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => { try { const q = $('cv').requestPointerLock(); if (q && q.catch) q.catch(() => { }) } catch (e) { } }) } catch (e) { } }, locked = () => document.pointerLockElement === $('cv');
function closeUi() { G.ui = ''; show('dlg', 0); show('shop', 0); for (const k in K) K[k] = 0; mb = 0; if (G.on && !touch) lock() }
function pause() { if (G.ui && G.ui !== 'pause') return; G.ui = 'pause'; mb = 0; $('dlg')._h = null; show('dlg', 1); $('dlg').innerHTML = `<div class="win"><h2>${G.room ? 'Меню' : 'Пауза'}</h2>${G.room ? `<p>Бой не останавливается. Код комнаты: <b>${esc(G.room.code)}</b></p>` : ''}<div style="display:grid;gap:7px"><button class="go" data-a="resume">Продолжить</button>${G.room ? '<button data-a="copy">Скопировать ссылку для друга</button>' : G.host ? '<button data-a="invite">Позвать друга в этот бой</button>' : ''}<button data-a="table">Счёт</button><button data-a="help">Как играть</button><button data-a="set">Настройки</button><button data-a="quit">Выйти в меню</button></div></div>` }
function shop() { if (G.ui === 'shop') { closeUi(); return } if (G.ui || !G.on || G.ended) return; G.ui = 'shop'; if (document.pointerLockElement) document.exitPointerLock(); drawShop(G); A.snd('ui') }
function sb(on) { if (on && !G.ui) { G.sb = 1; $('dlg')._h = null; show('dlg', 1); $('dlg').innerHTML = `<div class="win" style="width:min(820px,100%)"><h2>Счёт</h2>${table(G)}</div>` } else if (!on && G.sb) { G.sb = 0; if (!G.ui) show('dlg', 0) } }
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && e.target.id === 'jc') joinRoom(e.target.value); return } if (e.code === 'F11' && APP) { e.preventDefault(); location.href = location.origin + location.pathname + '?togglefs=1' } if (!G.on) { if (e.key === 'Escape' && open('dlg') && !G.room) show('dlg', 0); return } if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (e.ctrlKey && !e.metaKey)) e.preventDefault(); if (e.repeat) return;
  if (e.key === 'Escape') { if (G.ui === 'shop') closeUi(); else if (G.ui === 'pause') closeUi(); else if (!G.ui) pause(); return } if (e.code === 'KeyB') { shop(); return } if (e.code === 'Tab') { sb(1); return } const up = { Digit5: 'alt', Digit6: 'q', Digit7: 'e', Digit8: 'r' }[e.code]; if (up) { G.act({ k: 'up', s: up }); return } if (e.code === 'Enter' && G.W.gs.ph === 'prep') { setReady(); return } const o = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (o !== undefined && G.me.off) { pickBoon(G.me.off[o]); return }
  if (G.ui) return; K[e.code] = 1; const i = G.inp; if (e.code === 'Space') i.jump = 1; if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') i.dash = 1; if (e.code === 'KeyQ') i.q = 1; if (e.code === 'KeyE') i.e = 1; if (e.code === 'KeyF') tryUlt(); if (e.code === 'KeyR') i.rl = 1; if (e.code === 'KeyG') i.use = 1;
});
function tryUlt() { if (G.me.lv < 4) toast('Откроется на 4 уровне', 1.4); else G.inp.r = 1 }
function pickBoon(i) { if (!i || !G.me.off) return; G.act({ k: 'boon', i }); if (!G.host) G.me.off = null }
addEventListener('keyup', e => { K[e.code] = 0; if (e.code === 'Tab') sb(0) }); addEventListener('blur', () => { for (const k in K) K[k] = 0; mb = 0; tb.fire = tb.alt = 0 });
$('cv').addEventListener('mousedown', e => { A.unlock(); if (!G.on || G.ui || touch) return; if (!locked()) { lock(); return } if (e.button === 0) mb |= 1; if (e.button === 2) { mb |= 2; G.inp.altE = 1 } }); addEventListener('mouseup', e => { if (e.button === 0) mb &= ~1; if (e.button === 2) mb &= ~2 }); addEventListener('contextmenu', e => { if (G.on || e.target.tagName !== 'INPUT') e.preventDefault() });
addEventListener('mousemove', e => { if (!G.on || !locked() || G.ui) return; look(e.movementX, e.movementY, .0021 * S.sens) }); function look(x, y, k) { if (Math.abs(x) > 400 || Math.abs(y) > 400) return; const i = G.inp, z = i.alt && G.me.ty === 1 ? .55 : 1; i.yaw -= x * k * z; i.pitch = clampP(i.pitch - y * k * z) }
document.addEventListener('pointerlockchange', () => { if (!locked() && G.on && !G.ui && !touch && !G.ended) pause() });

// ───────── касания ─────────
const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, tb = { fire: 0, alt: 0 }, tl = new Map(); let tbs = {};
function touchUi() {
  const L = innerWidth > innerHeight, sm = Math.min(innerWidth, innerHeight) < 430, u = G.me, b = (k, ic, r, bt, s) => `<button class="bt" data-t="${k}" style="right:calc(${r}px + var(--sr));bottom:calc(${bt}px + var(--sb));--s:${s}px">${ic}</button>`, I = IC[u.ty], k = sm ? 1 : 1.18, B = L ? 0 : 46, p = (r, t) => [r * k, t * k + B];
  $('tc').innerHTML = `<div id="stick" style="left:calc(28px + var(--sl));bottom:calc(${26 + B}px + var(--sb))"><i></i></div>` + b('fire', ICO.fire[u.ty], ...p(76, 62), 82 * k) + b('alt', I.alt, ...p(174, 50), 58 * k) + b('q', I.q, ...p(164, 122), 56 * k) + b('e', I.e, ...p(96, 160), 56 * k) + b('r', I.r, ...p(20, 172), 60 * k) + b('jump', ICO.jump, ...p(14, 98), 50 * k) + b('dash', ICO.dash, ...p(14, 34), 52 * k) + `<button class="bt" data-t="pause" style="right:calc(12px + var(--sr));top:calc(8px + var(--st));--s:42px">${ICO.gear}</button>`; tbs = {}; for (const e of $('tc').querySelectorAll('.bt')) tbs[e.dataset.t] = e
}
function tbtn(k, tx, can) { const e = tbs[k]; if (!e) return; const h = tx + (can ? '+' : ''); if (e._s === h) return; e._s = h; e.querySelectorAll('.c,.pl').forEach(x => x.remove()); if (tx) e.insertAdjacentHTML('beforeend', `<span class="c" style="font-size:${tx.length > 3 ? 13 : 20}px">${tx}</span>`); if (can) e.insertAdjacentHTML('beforeend', `<span class="pl" data-plus="${k}">+</span>`) }
const TC = $('tc'); TC.addEventListener('touchstart', e => {
  e.preventDefault(); A.unlock(); if (!G.on) return; for (const t of e.changedTouches) { const pl = t.target.closest('[data-plus]'); if (pl) { G.act({ k: 'up', s: pl.dataset.plus }); A.snd('ui'); continue } const b = t.target.closest('.bt'), i = G.inp; if (b) { const k = b.dataset.t; b.classList.add('p'); if (k === 'fire') tb.fire = 1; if (k === 'alt') { tb.alt = 1; i.altE = 1 } if (k === 'q') i.q = 1; if (k === 'e') i.e = 1; if (k === 'r') tryUlt(); if (k === 'jump') i.jump = 1; if (k === 'dash') i.dash = 1; if (k === 'pause') pause(); tl.set(t.identifier, { x: t.clientX, y: t.clientY, b, k }); continue }
    if (t.clientX < innerWidth * .42 && stick.id === null) { stick.id = t.identifier; stick.ox = t.clientX; stick.oy = t.clientY; stick.x = stick.y = 0; const s = $('stick'); s.style.left = t.clientX - 60 + 'px'; s.style.top = t.clientY - 60 + 'px'; s.style.bottom = 'auto' } else tl.set(t.identifier, { x: t.clientX, y: t.clientY }) }
}, { passive: false });
TC.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === stick.id) { let x = (t.clientX - stick.ox) / 50, y = (t.clientY - stick.oy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } stick.x = x; stick.y = y; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)` } else { const q = tl.get(t.identifier); if (q) { if (!G.ui) { let k = .0062 * S.tsens; if (+S.assist && G.inp.best && G.inp.hit) k *= .62; look(t.clientX - q.x, t.clientY - q.y, k) } q.x = t.clientX; q.y = t.clientY } } } }, { passive: false });
const tEnd = e => { for (const t of e.changedTouches) { if (t.identifier === stick.id) { stick.id = null; stick.x = stick.y = 0; const s = $('stick'); s.firstElementChild.style.transform = ''; const B = innerWidth > innerHeight ? 0 : 46; s.style.left = 'calc(28px + var(--sl))'; s.style.top = 'auto'; s.style.bottom = `calc(${26 + B}px + var(--sb))` } const q = tl.get(t.identifier); if (q) { if (q.b) { q.b.classList.remove('p'); if (q.k === 'fire') tb.fire = 0; if (q.k === 'alt') tb.alt = 0 } tl.delete(t.identifier) } } }; TC.addEventListener('touchend', tEnd); TC.addEventListener('touchcancel', tEnd);

// ───────── кнопки меню и окон ─────────
const link = () => location.origin + location.pathname + '?r=' + (G.room ? G.room.code : '');
function copy() { const l = link(); (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(() => toast('Ссылка скопирована')).catch(() => { toast('Ссылка: ' + l, 8) }) }
function home() { if (APP) { location.href = location.origin + location.pathname.replace(/games\/.*$/, '') + '?closewin=1'; return } let h = HOME; try { h = localStorage.getItem('lat.home') || h } catch (e) { } location.href = h }
const ACTS = {
  play: () => { G.host = 1; G.lob = mkLob(); G.room = null; startHost() }, room: () => drawJoin(), create: hostRoom, join: () => joinRoom($('jc').value), copy, share: () => navigator.share({ title: 'Wildhex', text: 'Заходи в мою комнату', url: link() }).catch(() => { }), start: startHost, leave: leaveRoom,
  team: () => { if (G.host) { const s = G.lob.slots[0], t = 1 - s.tm; if (inTeam(t) < 3) { s.tm = t; s.ty = freeHero(t, s.ty, 1) } lobOut() } else G.room.send({ t: 'set', team: 1 }) }, help: () => { if (G.on) G.ui = 'help'; $('dlg')._h = null; drawHelp(touch) }, set: () => { if (G.on) G.ui = 'set'; $('dlg')._h = null; drawSet(S) },
  close: () => { if (G.on) { G.ui = 'pause'; pause() } else show('dlg', 0) }, home, resume: closeUi, shopx: closeUi, ready: setReady, table: () => { $('dlg')._h = null; $('dlg').innerHTML = `<div class="win" style="width:min(820px,100%)"><h2>Счёт</h2>${table(G)}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="go" data-a="close">Назад</button></div></div>` },
  quit: () => { G.ended = 0; if (G.room) { if (G.host) { G.on = 0; hud.stop(); show('tc', 0); G.W = null; G.me = null; G.ui = ''; toMenu(); lobOut() } else leaveRoom() } else toMenu() }, again: () => { G.ended = 0; G.on = 0; startHost() },
  invite: async () => { const r = G.room = new Room({ ...roomCb, status: t => { if (G.room === r && r.ok && G.ui === 'pause') { pause(); copy() } else toast(t) } }); G.host = 1; if (!G.lob) G.lob = mkLob(); nextPid = Math.max(nextPid, 2); await r.open() }
};
document.addEventListener('click', e => {
  A.unlock(); const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (b.id === 'bshop') { shop(); return } if (b.id === 'use') { G.inp.use = 1; return } if (d.t) return; A.snd('ui');
  if (d.a) ACTS[d.a]?.(); else if (d.hero) { M.ty = +d.hero; saveM(); menu() } else if (d.mode) { M.mode = d.mode; saveM(); if (G.room && G.host) { G.lob.mode = d.mode; fixLob(); lobOut() } menu() } else if (d.diff) { M.diff = +d.diff; saveM(); if (G.room && G.host) { G.lob.diff = M.diff; lobOut() } menu() } else if (d.bots) { M.bots = +d.bots; saveM(); if (G.room && G.host) { G.lob.bots = M.bots; lobOut() } menu() }
  else if (d.rhero) { const t = +d.rhero; M.ty = t; saveM(); menu(); if (G.host) { const s = G.lob.slots[0]; if (freeHero(s.tm, t, 1) === t) s.ty = t; lobOut() } else G.room.send({ t: 'set', ty: t }) } else if (d.buy) { const i = itemById[d.buy]; if (!G.W.shopOk(G.me)) { A.snd('no'); toast('Сейчас купить нельзя') } else if (G.me.so < i.$) { A.snd('no'); toast('Не хватает душ: ещё ' + Math.ceil(i.$ - G.me.so)) } else G.act({ k: 'buy', i: d.buy }) } else if (d.up) G.act({ k: 'up', s: d.up }); else if (d.tab) { setTab(d.tab); drawShop(G) } else if (d.boon) pickBoon(d.boon); else if (d.opt) { S[d.opt] = +d.v; LS.set('wildhex.set', S); $('dlg')._h = null; drawSet(S); if (d.opt === 'q' && !G.on) { stageOff(); remake() } }
});
document.addEventListener('input', e => { const k = e.target.dataset.set; if (k) { S[k] = +e.target.value; A.vol.s = S.snd; A.vol.m = S.mus; A.setVol() } if (e.target.id === 'nk') S.nick = cleanNick(e.target.value); if (e.target.id !== 'jc') LS.set('wildhex.set', S) }); document.addEventListener('pointerdown', () => A.unlock());
addEventListener('resize', () => { G.view && G.view.size(); hud && hud.size(); if (G.on) { hud.mapBg(); if (touch) touchUi() } });
function remake() { const o = $('cv'), n = o.cloneNode(); const L = G.view; L.stop(); L.r.dispose(); o.replaceWith(n); bindCv(n); G.view = new View(n, +S.q); stageOn() }
function bindCv(c) { c.addEventListener('mousedown', e => { A.unlock(); if (!G.on || G.ui || touch) return; if (!locked()) { lock(); return } if (e.button === 0) mb |= 1; if (e.button === 2) { mb |= 2; G.inp.altE = 1 } }) }

// ───────── доступ и запуск ─────────
const GATE_T = { login: ['Игра по приглашению', 'Войди в свой аккаунт в LAT Launcher и открой Wildhex оттуда.'], inv: ['Игра по приглашению', 'На твоём аккаунте её пока нет. Попроси друга, у которого есть Wildhex: в лаунчере у игры есть кнопка «Пригласить друга».'], net: ['Не получилось проверить доступ', 'Проверь интернет и обнови страницу.'] };
function gate(why) { if (G.no) return; if (G.room) { const r = G.room; G.room = null; r.close() } if (G.on) toMenu(); G.no = 1; stageOff(); A.music(''); show('menu', 0); show('dlg', 0); let l = $('load'); if (!l) { l = document.createElement('div'); l.id = 'load'; document.body.append(l) } const t = GATE_T[why]; l.innerHTML = `<h1>Wildhex</h1><h2>${t[0]}</h2><p style="max-width:460px">${t[1]}</p><button class="go" data-a="home">В лаунчер</button>`; window.WH_OK = 1 }
// Код комнаты из ссылки переживает вход в лаунчер в этой же вкладке
const RK = 'wildhex.r', roomArg = () => { let c = new URLSearchParams(location.search).get('r'); if (c) history.replaceState(null, '', location.pathname); try { if (c) sessionStorage.setItem(RK, JSON.stringify([c, Date.now()])); else { const q = JSON.parse(sessionStorage.getItem(RK) || 'null'); if (q && Date.now() - q[1] < 18e5) c = q[0] } } catch (e) { } return c };
const bar = (p, t) => { if (G.no) return; $('lb').style.width = p + '%'; if (t) $('lt').textContent = t };
(async () => {
  const code = roomArg(), acc = access(gate); bar(35); await new Promise(r => setTimeout(r, 20)); try { G.view = new View($('cv'), +S.q) } catch (e) { $('lt').textContent = 'Браузер не смог включить 3D (WebGL). Попробуй другой браузер или включи аппаратное ускорение.'; window.WH_OK = 1; return }
  hud = new Hud(G); bar(60, 'Развожу костёр…'); await new Promise(r => setTimeout(r, 20)); if (G.no) return; stageOn(); bar(85); try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) } catch (e) { } const why = await acc; if (why) gate(why); if (G.no) { stageOff(); return } stageStep(.016); toMenu(); window.WH_OK = 1; $('load').remove(); requestAnimationFrame(frame);
  try { sessionStorage.removeItem(RK) } catch (e) { } if (code) joinRoom(code);
})();
window.WH = { G, S, M, A, Sim, step };
