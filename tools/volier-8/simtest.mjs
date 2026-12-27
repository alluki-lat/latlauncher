import fs from 'fs'; const R = fs.existsSync(new URL('./game/js/map.js', import.meta.url)) ? './game/js/' : '../../games/volier-8/js/', { GMap } = await import(R + 'map.js'), { Sim } = await import(R + 'sim.js');
const J = f => JSON.parse(fs.readFileSync(f)), A = process.argv[2] || '/home/claude/v8/out/'; const mk = () => ({ yard: new GMap(J(A + 'yard.json'), 'yard'), lab: new GMap(J(A + 'lab.json'), 'lab'), pad: new GMap(fs.existsSync(A + 'pad.json') ? J(A + 'pad.json') : { C: [] }, 'pad') });
const days = +(process.argv[3] || 3), n = +(process.argv[4] || 1), S0 = {}; let maxT = 0;
for (let g = 0; g < n; g++) {
  const t0 = Date.now(), M = mk(); if (!g) console.log('nav ms', Date.now() - t0); const S = new Sim(M); S.bots = 4; for (let i = 0; i < 4; i++) S.addPlayer('b' + i, undefined, 1); S.day = 1;
  for (let d = 0; d < days; d++) {
    S.setPh('lab'); for (const p of S.P) S.botShop(p); S.setPh('pad'); let t = 0, ev = {}, st = {}; const dt = 1 / 30; let last = ''; while (S.ph !== 'sum' && t < 600) { const a = performance.now(); S.tick(dt); const q = performance.now() - a; if (q > maxT) maxT = q; t += dt; for (const e of S.ev) ev[e.e] = (ev[e.e] || 0) + 1; S.ev.length = 0; if (S.M[0]) st[S.M[0].st] = (st[S.M[0].st] || 0) + dt; for (const m of S.M) if (!isFinite(m.x + m.y + m.z)) throw Error('NaN beast'); for (const p of S.P) if (!isFinite(p.x + p.y + p.z)) throw Error('NaN ' + p.nick); if (S.ph !== last) { last = S.ph; if (process.argv[5]) console.log(' ', last, t.toFixed(1)) } }
    const R = S.sum.R, k = R.filter(r => !r.dead).length; S0['d' + S.day] = S0['d' + S.day] || []; S0['d' + S.day].push(k); if (n < 3) { console.log('день', S.day, S.wx, S.mut.join('+'), 'живы', k, 'время', t.toFixed(0), JSON.stringify(R.map(r => r.live + (r.dead ? '✗' : '✓') + '$' + r.tot))); console.log('   ', JSON.stringify(ev)); console.log('   ', JSON.stringify(Object.fromEntries(Object.entries(st).map(([a, b]) => [a, +b.toFixed(0)])))) } S.nextDay(); S.day = d + 2; S.strk = 0; S.rollDay()
  }
}
console.log('макс. кадр мс', maxT.toFixed(1)); for (const k in S0) console.log(k, 'в среднем живы', (S0[k].reduce((a, b) => a + b, 0) / S0[k].length).toFixed(2), 'из 4');
