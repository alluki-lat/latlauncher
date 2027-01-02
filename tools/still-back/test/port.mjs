// Проёмы посреди комнаты (киоск, трубы, дверь в поле): изнутри видно только то, что дальше плоскости проёма.
// Раньше заднюю стенку киоска рисовало поверх двери, а труба казалась бесконечной. node tools/still-back/test/port.mjs
import fs from 'fs'; const G = new URL('../../../games/still-back/js/', import.meta.url), V = (fs.readFileSync(new URL('sim.js', G), 'utf8').match(/an\.js\?v=(\d+)/) || [])[1], I = f => import(G.href + f + '.js?v=' + V);
const { makeTier, makeExit, choose } = await I('gen'), { tree, quad, seesPt } = await I('vis'), { body, camM, eye } = await I('phys'), M = await I('m'), TX = Math.tan(.61) * 2, TY = Math.tan(.61); let bad = 0, n = 0, far = 0; const say = (...a) => { if (bad++ < 12) console.log('✗', ...a) };
const worlds = [makeExit()]; for (let t = 0; t < 5; t++) for (let seed = 1; seed <= 30; seed++) worlds.push(makeTier({ t, seed, N: 1, picks: choose(t, 1, seed, [], { x: 1 }), need: 2 }));
for (const W of worlds) for (const s of W.slots) {
  if (s.f || s.to < 0) continue; const t = W.slots[s.to], B = W.cells[t.c].b, back = q => M.dot(M.sub(q, s.p), s.n), name = `«${W.cells[t.c].n}» → «${W.cells[s.c].n}» (ярус ${W.t + 1}, зерно ${W.seed || 0})`;
  const ax = t.n.findIndex(v => v), L = B[ax + 3] - B[ax];
  for (const d of [.4, 1.2, 3, 6, 11, 16]) for (const x of [-.45, 0, .45]) {
    if (d > L - .4) continue; const b = body(t.c, [0, 1, 2].map(i => t.p[i] - t.n[i] * d + t.r[i] * x), M.yawOf(2, t.n)), r = tree(W, t.c, camM(b), TX, TY, () => 1, { max: 40 }); n++;
    const nd = r.all.find(q => q.up === r && q.s === t); if (!nd) { say('проём не виден', name, 'с', d, 'м'); continue } if (nd.cp !== s) say('не отрезано по плоскости', name);
    // соседняя труба и двери за спиной у проёма в кадр попасть не должны
    for (const q of r.all) if (q.up && q.up.cp) for (const k of q.up.kids) if (!k.s.mirror && quad(k.s).every(p => M.dot(M.sub(p, q.up.cp.p), q.up.cp.n) > -1e-3)) say('видно проём по эту сторону', name, 'с', d, 'м');
    // точка перед проёмом видна издалека так же, как вблизи, точка за ним — нет
    const up = (k, h) => [0, 1, 2].map(i => s.p[i] + s.n[i] * k + s.u[i] * h); if (!seesPt(W, r, TX, TY, s.c, up(-1.2, 1.3), null, 60)) say('не видно пол перед проёмом', name, 'с', d, 'м'); else if (d > 5) far++;
    if (seesPt(W, { all: [nd] }, TX, TY, s.c, up(.3, 1.3), null, 60)) say('видно то, что стоит по эту сторону проёма', name)
  }
}
console.log(bad ? `ошибок: ${bad}` : `проёмы в порядке: ${n} взглядов, издалека ${far}`); process.exit(bad ? 1 : 0);
