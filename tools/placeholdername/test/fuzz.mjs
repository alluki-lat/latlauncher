// Мусор вместо действий игроков: правила не должны падать, что бы ни прислал гость. node tools/placeholdername/test/fuzz.mjs
import { Sim, botLook } from '../../../games/placeholdername/js/sim.js';
import { Bot, Brain } from '../../../games/placeholdername/js/bots.js';
import { hello, snap, delta, Mir, cleanLook, cleanNick, SEC } from '../../../games/placeholdername/js/net.js';
const R = Math.random, junk = () => [undefined, null, NaN, Infinity, -1, 0, 1, 3.7, 1e9, 'x', '', '__proto__', 'constructor', [], [1], [NaN, 0, 1], [0, 0, 0], [0, 0, 1], [1e9, 1, 1], {}, { n: 1 }, true, 'seed', 'drill', 'cloud', 'b', 'm', 'k', 'a', 'split', 'rocket'][R() * 30 | 0];
const names = ['build', 'pack', 'fix', 'order', 'unq', 'auto', 'take', 'drop', 'give', 'rev', 'shoot', 'cauto', 'rocket', 'board', 'unboard', 'em', 'ping', 'note', 'toString', '__proto__', '', 'launch'];
let bad = 0, calls = 0, errs = new Map; const finite = (o, path, out, d = 0) => { if (d > 5) return; if (typeof o === 'number') { if (Number.isNaN(o)) out.push(path) } else if (o && typeof o === 'object' && !ArrayBuffer.isView(o)) for (const k in o) if (!['W', 'grid', 'o'].includes(k)) finite(o[k], path + '.' + k, out, d + 1) };
for (let run = 0; run < 6; run++) {
  const S = new Sim({ size: run % 4, seed: 50 + run }); for (let i = 0; i < 1 + run % 4; i++) S.addPlayer({ nick: 'x' + i, look: botLook(i), kit: 'std' }); const B = [new Bot(S, S.P[0], 'any', .1)], br = new Brain(S, B); let NG = new Set, NN = new Set;
  for (let k = 0; k < 40000; k++) {
    const m = {}; for (const q of ['k', 'n', 'yaw', 'id', 't', 'v', 'd', 'i', 'dt', 'b']) if (R() < .6) m[q] = junk(); const a = names[R() * names.length | 0], who = R() < .9 ? S.P[R() * S.P.length | 0].id : junk(); calls++;
    try { S.act(who, a, R() < .05 ? junk() : m) } catch (e) { bad++; const s = a + ': ' + e.message; errs.set(s, (errs.get(s) || 0) + 1); if (errs.get(s) === 1) console.log(s, JSON.stringify(m), e.stack.split('\n')[1]) }
    if (k % 20 === 0) { br.step(.05); for (const b of B) b.step(.05); S.tick(.05); for (const i of S.gc) NG.add(i); for (const i of S.nd) NN.add(i); S.gc.clear(); S.nd.clear(); S.ev = []; if (k % 400 === 0) { snap(S); for (const s in SEC) JSON.stringify(SEC[s](S)); delta(S, NG, NN) } }
  }
  const out = []; for (const k of ['P', 'B', 'I', 'wh', 'H', 'K', 'D', 'M', 'C', 'Wd', 'st', 't', 'pc']) finite(S[k], k, out); console.log('прогон', run, 'фаза', S.ph, 'зелень', S.pc.toFixed(3), 'построек', S.B.length, 'очередь', S.wh.q.length, 'NaN:', out.slice(0, 8)); const h = JSON.parse(JSON.stringify(hello(S, S.P[0].id))), M = new Mir({ ...h, id: S.P[0].id }); console.log('  зеркало', M.P.length, M.B.length, M.g.reduce((a, b) => a + b, 0).toFixed(0), S.g.reduce((a, b) => a + b, 0).toFixed(0)); const L = Sim.load(JSON.parse(JSON.stringify(S.save()))); console.log('  сейв', L.B.length, L.t.toFixed(1), S.t.toFixed(1))
}
console.log('вызовов', calls, 'ошибок', bad); console.log('имена и вид:', cleanNick('<script>alert(1)</script>'), JSON.stringify(cleanLook({ col: '<b>', hat: 5 }))); if (bad) process.exit(1);
