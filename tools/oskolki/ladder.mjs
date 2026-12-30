// Уровни бота друг против друга: node ladder.mjs [партий на пару]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Game } from '../../games/oskolki/js/rules.js?v=1';
import { AI } from '../../games/oskolki/js/ai.js?v=1';
import { LEVELS } from '../../games/oskolki/js/bot.js?v=1';
const opt = l => { const o = { ...LEVELS[l].o }; if (o.ms) { o.nodes = Math.round(o.ms * 160); delete o.ms } return o };// время заменяем числом позиций, чтобы два потока не мешали друг другу
if (!isMainThread) parentPort.on('message', ({ a, b, seed }) => {
  let s = seed; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 }, ais = [new AI(17), new AI(17)]; let w = 0, buys = [0, 0], len = 0;
  const g0 = new Game(); for (let i = 0; i < 4; i++) { const L = g0.legal(); g0.play(L[r() * L.length | 0]) }
  for (const side of [0, 1]) { const g = new Game(g0), lv = side ? [b, a] : [a, b]; let v = '', n = 0, adj = 0; while (!(v = g.over()) && n++ < 260) { const t = ais[g.s].think(g, { ...opt(lv[g.s]), seed: 1 + (r() * 1e9 | 0) }); if (t.buy) { g.upgrade(...t.buy); buys[lv[g.s] === a ? 0 : 1]++ } const e = g.s ? -t.score : t.score; adj = Math.abs(e) > 1100 ? adj + Math.sign(e) : 0; g.play(t.move); if (Math.abs(adj) > 12) { v = 'adj'; break } } const white = v === 'mate' ? (g.s ? 1 : 0) : v === 'adj' ? (adj > 0 ? 1 : 0) : .5; w += side ? 1 - white : white; len += n; ais[0].clear(); ais[1].clear() }
  parentPort.postMessage({ w, buys, len });
});
else {
  const N = +process.argv[2] || 40, only = process.argv[3], P = only ? [only.split(',').map(Number)] : [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4]];
  for (const [a, b] of P) { let q = 0, left = N / 2, w = 0, B = [0, 0], len = 0; const t0 = Date.now(); await new Promise(ok => { for (let i = 0; i < 2; i++) { const k = new Worker(new URL(import.meta.url)); const next = () => q++ < N / 2 ? k.postMessage({ a, b, seed: 1 + (Math.random() * 2e9 | 0) }) : k.terminate(); k.on('message', m => { w += m.w; B[0] += m.buys[0]; B[1] += m.buys[1]; len += m.len; if (!--left) ok(); next() }); next() } }); console.log(`${LEVELS[a].n} против «${LEVELS[b].n}»: ${(w / N * 100).toFixed(0)}% очков, партий ${N}, прокачек за партию ${(B[0] / N).toFixed(1)} и ${(B[1] / N).toFixed(1)}, ходов ${(len / N / 2).toFixed(0)}, ${((Date.now() - t0) / 1000).toFixed(0)}с`) }
}
