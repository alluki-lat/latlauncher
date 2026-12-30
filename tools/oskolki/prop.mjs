import { Game, P, N, B, R, Q, K, can, mFrom, mTo, mTo2, mKind, mEnd, mPromo, NORM, EP, ONE, CHAIN, RESPAWN, slotFree, upCode, typ, perm, source, via } from '../../games/oskolki/js/rules.js';
let seed = 12345; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n };
const rp = (t, c) => { let x = t | c << 3; for (let k = 0; k < 5; k++) if (rnd(3) === 0 && slotFree(x, k)) x = upCode(x, k); if (t === K && rnd(8) === 0) x = K | c << 3 | 3 << 4; return x };
const rndPos = () => { const g = new Game(); g.b.fill(0); const free = Array.from({ length: 64 }, (_, i) => i); const take = () => free.splice(rnd(free.length), 1)[0]; const k0 = take(); g.b[k0] = rp(K, 0); g.b[take()] = rp(K, 1); const n = 4 + rnd(22); for (let i = 0; i < n; i++) { const t = [P, P, P, N, B, R, Q][rnd(7)], s = take(); if (t === P && (s < 8 || s > 55)) { free.push(s); continue } g.b[s] = rp(t, rnd(2)) } g.s = rnd(2); g.cr = 0; g.ep = -1; g.bank[0] = rnd(20); g.bank[1] = rnd(20); g.rs.fill(-1); g.sync(); return g };
let bad = 0, chk = 0, mv = 0, kinds = {};
for (let it = 0; it < 20000 && bad < 10; it++) {
  const g = rndPos();
  // 1. hits() против перебора всех взятий
  for (const w of [0, 1]) {
    const old = g.b[g.ks[w ^ 1]], ok = g.ks[w ^ 1]; g.b[ok] = 0;
    for (let t = 0; t < 6; t++) { const i = rnd(64); if (g.b[i]) continue; g.b[i] = K | (w ^ 1) << 3; let br = false; const s0 = g.s; g.s = w; const e = g.gen(0, 0); for (let j = 0; j < e; j++) { const m = g.ml[j]; if (mKind(m) === NORM && mTo(m) === i) br = true; if ((mKind(m) === ONE || mKind(m) === CHAIN) && (mTo(m) === i || mTo2(m) === i)) { bad++; console.log('king hit by special', g.key(), m) } } g.s = s0; const h = g.hits(i, w); chk++; if (h !== br) { bad++; console.log('hits mismatch', i, w, h, br, g.key()) } g.b[i] = 0 }
    g.b[ok] = old;
  }
  // 2. ход и отмена возвращают всё, хеш совпадает с пересчитанным
  if (g.hits(g.ks[g.s ^ 1], g.s)) continue;
  const key = g.key(), ha = g.ha, hb = g.hb, e = g.gen(0, 0), seen = new Set();
  for (let j = 0; j < e; j++) {
    const m = g.ml[j]; mv++; kinds[mKind(m)] = (kinds[mKind(m)] || 0) + 1; if (typ(g.b[mFrom(m)]) !== P || mKind(m) !== CHAIN) { if (seen.has(m)) { bad++; console.log('dup', m, key) } seen.add(m) }
    source(g, m); const v = via(g, m); if (v[v.length - 1] !== mTo(m)) { bad++; console.log('via') }
    const cnt = Array.from(g.b).filter(c => c).length, cap = mKind(m) === EP ? 1 : 0; g.move(m); const a = g.ha, b = g.hb, c2 = Array.from(g.b).filter(c => c).length; let kn = 0; for (let i = 0; i < 64; i++) if ((g.b[i] & 7) === K) { kn++; if (g.ks[g.b[i] >> 3 & 1] !== i) { bad++; console.log('ks') } } g.sync(); if (g.ha !== a || g.hb !== b) { bad++; console.log('hash', mKind(m), key) } if (kn !== 2) { bad++; console.log('kings', kn, key, m) } if (cnt - c2 > 2) { bad++; console.log('lost') } for (let i = 0; i < 8; i++) if (typ(g.b[i]) === P || typ(g.b[56 + i]) === P) { bad++; console.log('pawn on edge', key, m) }
    g.undo(); if (g.key() !== key || g.ha !== ha || g.hb !== hb) { bad++; console.log('undo', mKind(m), key, g.key()); break }
  }
  // 3. прокачка и отмена
  for (let i = 0; i < 64; i++) for (let k = 0; k < 5; k++) if (g.why(i, k) === '') { g.buy(i, k); const a = g.ha; g.sync(); if (g.ha !== a) { bad++; console.log('buy hash') } g.undo(); if (g.key() !== key) { bad++; console.log('buy undo') } }
}
console.log(bad ? 'FAIL' : 'ok', 'checks', chk, 'moves', mv, kinds);
// 4. вторая жизнь: оба короля на месте, оживший не под шахом, отмена и хеш сходятся
let rb = 0; for (let it = 0; it < 60000 && bad < 10; it++) {
  const g = rndPos(), s = g.s, k = g.ks[s]; g.b[k] = (g.b[k] & ~(3 << 4)) | 2 << 4; g.sync(); const r = g.rebirth(); if (!r) continue; rb++; const key = g.key(), ha = g.ha, X = g.killers(s); g.move(r); const a = g.ha; let kn = 0; for (let i = 0; i < 64; i++) if ((g.b[i] & 7) === K) kn++; g.sync();
  if (kn !== 2) { bad++; console.log('rebirth kings', kn, key) } if (g.hits(g.ks[s], s ^ 1)) { bad++; console.log('reborn in check', key) } if (g.ha !== a) { bad++; console.log('rebirth hash', key) } if (perm(g.b[g.ks[s]]) !== 3) { bad++; console.log('not reborn', key) } if (X.some(q => g.b[q] && q !== g.ks[s])) { bad++; console.log('attacker left', key) } g.undo(); if (g.key() !== key || g.ha !== ha) { bad++; console.log('rebirth undo', key) }
}
console.log(bad ? 'FAIL' : 'ok', 'вторых жизней', rb);
// 5. случайные партии с прокачками до конца
const res = {}; let plies = 0, ups = 0, reb = 0;
for (let it = 0; it < 1500; it++) { const g = new Game(); let r = ''; for (let n = 0; n < 600; n++) { r = g.over(); if (r) break; if (rnd(2)) { const L = []; for (let i = 0; i < 64; i++) for (let k = 0; k < 5; k++) if (g.why(i, k) === '') L.push([i, k]); if (L.length) { const [i, k] = L[rnd(L.length)]; g.upgrade(i, k); ups++ } } const L = g.legal(); if (!L.length) { console.log('no moves but not over', g.key()); bad++; break } const caps = L.filter(m => g.b[mEnd(m)]); const m = caps.length && rnd(3) ? caps[rnd(caps.length)] : L[rnd(L.length)]; if (mKind(m) === RESPAWN) reb++; g.play(m); plies++; if (g.hits(g.ks[g.s ^ 1], g.s)) { bad++; console.log('left in check') } if (g.bank[0] < 0 || g.bank[1] < 0) { bad++; console.log('bank<0') } } res[r || 'long'] = (res[r || 'long'] || 0) + 1 }
console.log(bad ? 'FAIL' : 'games ok', res, 'plies', plies, 'upgrades', ups, 'rebirths', reb);
