// Мусор от гостя не должен ронять хозяина: шлём в Sim случайные действия и движение, следим, чтобы числа оставались числами
import { Sim } from '../../../games/still-back/js/sim.js';
import { makeTier, makeLobby, makeExit, choose, NEED } from '../../../games/still-back/js/gen.js';
import { guest, cleanNick, cleanLook, snap, full } from '../../../games/still-back/js/net.js';
import { RNG } from '../../../games/still-back/js/m.js';
const N = +process.argv[2] || 30000, R = new RNG(7); let bad = 0, n = 0;
const junk = () => R.pick([null, undefined, NaN, Infinity, -1, 0, 1, 1e9, -1e9, '', 'x', '__proto__', [], [1], [1, 2, 3], [NaN, 0, 0], [1e9, 0, 0], ['a', 'b', 'c'], {}, { length: 3 }, true, R.f() * 40, R.i ? R.i(300) : 5, 'a'.repeat(50)]);
const A = ['em', 'ping', 'hold', 'pull', 'bolt', 'arr', 'unarr', 'cam', 'x', 'stuck', 'constructor', '', 'toString'], K = ['v', 'c', 'p', 'n', 'id', 'on', 'a', 'f', 't'];
const worlds = [makeLobby(2), makeExit()]; for (let t = 0; t < 5; t++) { const pk = choose(t, 2, 100 + t, [], { petl: 1 }); worlds.push(makeTier({ t, seed: 50 + t, N: 1, picks: pk, need: NEED[t] })) }
for (const W of worlds) {
  const S = new Sim(W, { diff: 1 }), a = S.add({ nick: cleanNick(junk()), look: cleanLook(junk()) }), b = S.add({ nick: 'Б', look: cleanLook({ col: 2 }) }); S.free(a); S.free(b);
  for (let i = 0; i < N / worlds.length; i++) {
    n++; const m = {}; for (const k of K) if (R.f() < .6) m[k] = R.f() < .4 && (k === 'p' || k === 'v') ? b.b.p.map(v => v + R.r(-2, 2)) : junk();
    try { S.act(R.pick([1, 2, 2, 2, 9]), R.pick(A), m); if (R.f() < .5) guest(S, b, { tp: R.f() < .8 ? b.tp : junk(), b: R.f() < .5 ? junk() : Array.from({ length: 13 }, () => R.f() < .9 ? R.r(-30, 30) : junk()), sn: junk(), tl: junk(), mc: junk() }); if (R.f() < .5) S.tick(.03); S.ev.length = 0; if (S.ph !== 'play') S.ph = 'play'; S.chg = 100; if (b.st !== 'ok') S.free(b); if (a.st !== 'ok') S.free(a) } catch (e) { bad++; if (bad < 6) console.log('СБОЙ', W.kind, W.t, e.message, e.stack.split('\n')[1], JSON.stringify(m)) }
    const q = JSON.stringify(snap(S)); if (/null|NaN/.test(q.replace(/"[^"]*"/g, ''))) { bad++; if (bad < 6) console.log('ДЫРА В СНИМКЕ', W.kind, q.slice(0, 300)); b.b.p = [0, 1, 3]; b.b.vx = b.b.vy = b.b.vz = 0; b.b.c = W.hall.i }
  }
  JSON.stringify(full(S)); if (S.arr.length > 28 || S.bl.length > 6 || S.cams.length > 2) { bad++; console.log('РАЗРОСЛОСЬ', S.arr.length, S.bl.length, S.cams.length) }
}
console.log(bad ? `сбоев ${bad} из ${n}` : `${n} мусорных сообщений, всё живо`); process.exit(bad ? 1 : 0);
