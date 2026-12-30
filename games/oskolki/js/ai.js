// Осколки — бот: перебор с отсечениями поверх rules.js. Работает и в воркере, и в node (прогоны баланса)
import { Game, P, N, B, R, Q, K, O1, O2, BUFF, CURSE, REPH, PRICE, NORM, EP, ONE, CHAIN, CASTLE, RESPAWN, payout, slotFree, price, perm, reph } from './rules.js?v=1';

const MATE = 30000, INF = 32000;
// Таблицы позиций PeSTO (Ronald Friederich): первая строка — 8-я горизонталь
const T = {
  mP: [0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23, -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0],
  eP: [0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17, 13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0],
  mN: [-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22, -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23],
  eN: [-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18, -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64],
  mB: [-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2, -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21],
  eB: [-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2, -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17],
  mR: [32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20, -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26],
  eR: [13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2, 3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20],
  mQ: [-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1, -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50],
  eQ: [-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36, -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41],
  mK: [-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36, -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14],
  eK: [-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3, -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43],
};
const MVAL = [0, 82, 337, 365, 477, 1025, 0], EVAL = [0, 94, 281, 297, 512, 936, 0], PH = [0, 0, 1, 1, 2, 4, 0], L = ' PNBRQK';
// Сколько стоит прокачка на доске, в сотых пешки: [разовая, вторая разовая, вечная, с проклятием, перефразировка]. Измерено партиями бот против бота
export const WORTH = [null, [10, 10, 5, 28, -25], [32, 0, 62, 78, -45], [8, 0, 44, 14, 65], [45, 0, 74, 118, 55], [130, 0, 76, 230, 28], [14, 0, 110, 58, 40]];
export const BANK = { v: 15 };// цена одной непотраченной единицы ценности
const MG = new Int16Array(512 * 64), EG = new Int16Array(512 * 64), CV = new Int16Array(512);
export function tune() {
  for (let c = 1; c < 512; c++) {
    const t = c & 7; if (!t || t > 6) continue; const s = c >> 3 & 1, p = c >> 4 & 3, W = WORTH[t], o = c >> 7 & 3; let x = 0; if (o === 1) x += W[O1]; else if (o === 2) x += W[O2]; if (p === 1) x += W[BUFF]; else if (p === 2) x += W[CURSE]; if (c & 64) x += W[REPH]; if (t === K && p === 3) x -= 40;
    CV[c] = (t === K ? 0 : (MVAL[t] + EVAL[t] >> 1)) + x; const g = s ? -1 : 1;
    for (let i = 0; i < 64; i++) { const q = s ? i : i ^ 56; MG[c << 6 | i] = g * (MVAL[t] + x + T['m' + L[t]][q]); EG[c << 6 | i] = g * (EVAL[t] + x + T['e' + L[t]][q]) }
  }
}
tune();
const DIST = new Int8Array(4096), CEN = new Int8Array(64); for (let i = 0; i < 64; i++) { for (let j = 0; j < 64; j++) DIST[i << 6 | j] = Math.max(Math.abs((i & 7) - (j & 7)), Math.abs((i >> 3) - (j >> 3))); CEN[i] = Math.max(3 - (i & 7), (i & 7) - 4) + Math.max(3 - (i >> 3), (i >> 3) - 4) }
const TR = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 14, 14, 14, 6, 0, 0, 0, 0, 8, 8, 8, 4, 0, 0, 0, 0, 12, 12, 10, 5, 0, 0, 0, 0, 26, 26, 24, 13, 6, 0, 0, 0], PAS = [0, 5, 8, 18, 38, 68, 110, 0];
const wmin = new Int8Array(10), bmax = new Int8Array(10), wmax = new Int8Array(10), bmin = new Int8Array(10), PL = new Int8Array(32);

export function evaluate(g) {
  const b = g.b, k0 = g.ks[0], k1 = g.ks[1]; let mg = 0, eg = 0, ph = 0, b0 = 0, b1 = 0, a0 = 0, a1 = 0, np = 0, n0 = 0, n1 = 0, m0 = 0, m1 = 0;
  wmin.fill(8); bmax.fill(-1); wmax.fill(-1); bmin.fill(8);
  for (let i = 0; i < 64; i++) {
    const c = b[i]; if (!c) continue; const t = c & 7, j = c << 6 | i; mg += MG[j]; eg += EG[j]; ph += PH[t];
    if (t === P) { PL[np++] = i; const x = (i & 7) + 1, y = i >> 3; if (c & 8) { n1++; if (y > bmax[x]) bmax[x] = y; if (y < bmin[x]) bmin[x] = y } else { n0++; if (y < wmin[x]) wmin[x] = y; if (y > wmax[x]) wmax[x] = y } }
    else if (t !== K) { if (c & 8) { a1 += TR[t << 3 | DIST[k0 << 6 | i]]; m1 += CV[c]; if (t === B) b1++ } else { a0 += TR[t << 3 | DIST[k1 << 6 | i]]; m0 += CV[c]; if (t === B) b0++ } }
  }
  for (let j = 0; j < np; j++) {
    const i = PL[j], x = (i & 7) + 1, y = i >> 3;
    if (b[i] & 8) { if (wmin[x - 1] >= y && wmin[x] >= y && wmin[x + 1] >= y) { const v = PAS[7 - y]; mg -= v >> 1; eg -= v + (DIST[k0 << 6 | i] - DIST[k1 << 6 | i]) * 3 } if (bmin[x] !== y) { mg += 6; eg += 12 } if (bmax[x - 1] < 0 && bmax[x + 1] < 0) { mg += 8; eg += 10 } }
    else { if (bmax[x - 1] <= y && bmax[x] <= y && bmax[x + 1] <= y) { const v = PAS[y]; mg += v >> 1; eg += v + (DIST[k1 << 6 | i] - DIST[k0 << 6 | i]) * 3 } if (wmax[x] !== y) { mg -= 6; eg -= 12 } if (wmax[x - 1] < 0 && wmax[x + 1] < 0) { mg -= 8; eg -= 10 } }
  }
  // пешечный щит и давление на короля
  let q = (k0 & 7) + 1, y = k0 >> 3; for (let d = -1; d < 2; d++) if (q + d > 0 && q + d < 9 && (wmax[q + d] <= y || wmin[q + d] > y + 2)) mg -= 13; q = (k1 & 7) + 1; y = k1 >> 3; for (let d = -1; d < 2; d++) if (q + d > 0 && q + d < 9 && (bmin[q + d] >= y || bmax[q + d] < y - 2)) mg += 13;
  mg += a0 - a1; if (b0 > 1) { mg += 22; eg += 38 } if (b1 > 1) { mg -= 22; eg -= 38 }
  if (ph > 24) ph = 24;
  // голый король: гнать на край и подводить своего
  if (!n1 && m0 > m1 + 350) eg += CEN[k1] * 12 + (7 - DIST[k0 << 6 | k1]) * 7; else if (!n0 && m1 > m0 + 350) eg -= CEN[k0] * 12 + (7 - DIST[k0 << 6 | k1]) * 7;
  if (!n0 && m0 < 500 && eg > 0) eg >>= 2; if (!n1 && m1 < 500 && eg < 0) eg = -(-eg >> 2);
  let v = (mg * ph + eg * (24 - ph)) / 24; const u = BANK.v, w0 = g.bank[0], w1 = g.bank[1]; v += u * ((w0 > 14 ? 14 + (w0 - 14) * .3 : w0) - (w1 > 14 ? 14 + (w1 - 14) * .3 : w1));
  if (g.rs[0] >= 0) v -= 12; if (g.rs[1] >= 0) v += 12;
  return (g.s ? -v : v) + 9 | 0;
}

class Stop { }
export class AI {
  constructor(bits = 17) { const n = 1 << bits; this.mask = n - 1; this.tk = new Int32Array(n); this.tm = new Int32Array(n); this.ts = new Int16Array(n); this.td = new Int8Array(n); this.tf = new Int8Array(n); this.hs = new Int32Array(1024); this.k1 = new Int32Array(256); this.k2 = new Int32Array(256); this.sc = new Int32Array(65536); this.rp = new Int32Array(1024); this.nodes = 0 }
  clear() { this.tk.fill(0); this.tm.fill(0); this.td.fill(-9); this.hs.fill(0) }
  tick() { if ((++this.nodes & 1023) === 0 && (this.nodes > this.maxN || this.maxT && performance.now() > this.maxT)) throw new Stop() }

  rank(o, e, tt, ply) {
    const g = this.g, b = g.b, ml = g.ml, sc = this.sc, hs = this.hs, a = this.k1[ply], z = this.k2[ply];
    for (let i = o; i < e; i++) {
      const m = ml[i]; if (m === tt) { sc[i] = 1 << 30; continue } const f = m & 63, t = m >> 6 & 63, t2 = (m >> 12 & 127) - 1, k = m >> 22 & 7, c = b[f]; let v = 0;
      if (k === EP) v = CV[P]; else { const x = b[t]; if (x && !(k === ONE && (c & 7) === Q)) v = CV[x & 511] || 1; if (t2 >= 0 && b[t2]) v += CV[b[t2] & 511]; if (k === ONE && (c & 7) === P && (c >> 7 & 3) === 2) v = CV[P] } const pr = m >> 19 & 7; if (pr) v += pr === Q ? 900 : 1;
      sc[i] = v ? (1 << 24) + v * 16 - (CV[c & 511] >> 4) - (k === ONE ? 400 : 0) : m === a ? 1 << 22 : m === z ? (1 << 22) - 1 : hs[(c & 15) << 6 | t] - (k === ONE ? 600 : 0);
    }
  }
  pick(i, e) { const sc = this.sc, ml = this.g.ml; let j = i, v = sc[i]; for (let k = i + 1; k < e; k++) if (sc[k] > v) { v = sc[k]; j = k } if (j !== i) { const m = ml[i]; ml[i] = ml[j]; ml[j] = m; sc[j] = sc[i]; sc[i] = v } return ml[i] }

  qs(al, be, o, ply) {
    this.tick(); const g = this.g; let v = evaluate(g); if (v >= be || ply > 60) return v; if (v > al) al = v; const base = v, e = g.gen(o, 1); this.rank(o, e, 0, ply); const s = g.s;
    for (let i = o; i < e; i++) {
      const m = this.pick(i, e), f = m & 63, c = g.b[f], end = (m >> 12 & 127) ? (m >> 12 & 127) - 1 : m >> 6 & 63, x = this.sc[i] - (1 << 24) >> 4; if (base + x + 170 < al) continue; const cv = CV[c & 511], w = CV[g.b[end] & 511] || CV[P];
      g.move(m); if (g.hits(g.ks[s], s ^ 1) || w + 60 < cv && (m >> 22 & 7) !== CHAIN && g.hits(end, s ^ 1)) { g.undo(); continue } v = -this.qs(-be, -al, e, ply + 1); g.undo(); if (v > base && v > al) { al = v; if (v >= be) return v }
    }
    return al;
  }
  search(d, al, be, o, ply, nul) {
    const g = this.g, s = g.s; this.tick(); if (ply > 60) return evaluate(g); if (g.hm >= 100) return 0; for (let i = ply - 2, n = Math.max(0, ply - g.hm); i >= n; i -= 2) if (this.rp[i] === g.ha) return 0; if (this.old.has(g.ha) && g.hm > ply) return 0; this.rp[ply] = g.ha;
    const inC = g.hits(g.ks[s], s ^ 1); if (inC) d++; if (d <= 0) { this.nodes--; return this.qs(al, be, o, ply) }
    const h = g.ha & this.mask; let tt = 0; if (this.tk[h] === g.hb) { tt = this.tm[h]; if (this.td[h] >= d && be - al === 1) { let v = this.ts[h]; if (v > MATE - 200) v -= ply; else if (v < 200 - MATE) v += ply; const f = this.tf[h]; if (f === 0 || f === 1 && v >= be || f === 2 && v <= al) return v } }
    const pv = be - al > 1, ev = inC ? 0 : evaluate(g);
    if (!pv && !inC && Math.abs(be) < MATE - 200) {
      if (d <= 3 && ev - 95 * d >= be) return ev;
      if (nul && d >= 3 && ev >= be) { let big = 0; for (let i = 0; i < 64 && !big; i++) { const c = g.b[i], t = c & 7; if (t > P && t < K && (c >> 3 & 1) === s) big = 1 } if (big) { g.pass(); const v = -this.search(d - 3 - (d > 6 ? 1 : 0), -be, 1 - be, o, ply + 1, 0); g.undo(); if (v >= be) return v > MATE - 200 ? be : v } }
    }
    const e = g.gen(o, 0); this.rank(o, e, tt, ply); let best = -INF, bm = 0, n = 0; const a0 = al;
    for (let i = o; i < e; i++) {
      const m = this.pick(i, e), quiet = this.sc[i] < 1 << 23; if (quiet && !pv && !inC && n > 0 && best > 200 - MATE && (d <= 2 && ev + 130 * d + 60 < al || d <= 3 && n > 7 + d * d * 3)) continue;
      const c = g.b[m & 63]; g.move(m); if (g.hits(g.ks[s], s ^ 1)) { g.undo(); continue } n++; let v;
      if (n === 1) v = -this.search(d - 1, -be, -al, e, ply + 1, 1);
      else { let r = 0; if (quiet && d >= 3 && n > 3 && !inC) { r = 1 + (n > 9 ? 1 : 0) + (d > 5 ? 1 : 0); if (pv) r--; if (g.hits(g.ks[s ^ 1], s)) r = 0 } v = -this.search(d - 1 - r, -al - 1, -al, e, ply + 1, 1); if (v > al && r) v = -this.search(d - 1, -al - 1, -al, e, ply + 1, 1); if (v > al && v < be) v = -this.search(d - 1, -be, -al, e, ply + 1, 1) }
      g.undo(); if (v > best) { best = v; bm = m; if (v > al) { al = v; if (v >= be) { if (quiet) { if (this.k1[ply] !== m) { this.k2[ply] = this.k1[ply]; this.k1[ply] = m } const q = (c & 15) << 6 | m >> 6 & 63; if ((this.hs[q] += d * d) > 1 << 20) for (let j = 0; j < 1024; j++) this.hs[j] >>= 1 } break } } }
    }
    if (!n) { if (!inC) return 0; const r = g.rebirth(); if (!r) return ply - MATE; g.move(r); best = -this.search(d - 1, -be, -a0, o, ply + 1, 1); g.undo(); return best }
    if (this.td[h] <= d || this.tk[h] !== g.hb) { this.tk[h] = g.hb; this.tm[h] = bm; this.td[h] = d; this.ts[h] = best > MATE - 200 ? best + ply : best < 200 - MATE ? best - ply : best; this.tf[h] = best >= be ? 1 : best <= a0 ? 2 : 0 } return best;
  }

  // Какие прокачки вообще стоит рассматривать: по выгоде на доске за вычетом цены
  offers(g, lim) {
    const L = []; if (g.dry >= 0 || !g.any()) return L; const s = g.s, bank = g.bank[s];
    for (let i = 0; i < 64; i++) { const c = g.b[i]; if (!c || (c >> 3 & 1) !== s) continue; const t = c & 7; for (let k = 0; k < 5; k++) if (slotFree(c, k) && PRICE[t][k] && PRICE[t][k] <= bank) L.push({ i, k, tb: this.tb(t, k), v: WORTH[t][k] - PRICE[t][k] * BANK.v + this.fit(g, i, c, k) + this.tb(t, k) }) }
    return L.sort((a, b) => b.v - a.v).slice(0, lim).filter(o => { g.buy(o.i, o.k); const ok = g.any(); g.undo(); return ok });
  }
  // вкус: в каждой партии бот любит свои прокачки, иначе он всегда брал бы одни и те же
  tb(t, k) { const s = this.taste; if (!s) return 0; let h = Math.imul(s ^ t * 7919 ^ k * 104729, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) / 4294967296 * 2 - 1) * this.amp * (.5 + PRICE[t][k] / 4) | 0 }
  // случайная доступная прокачка: нужна только замерам баланса (opt.force)
  any1(g) { const M = {}, s = g.s; if (g.dry >= 0 || !g.any()) return null; for (let i = 0; i < 64; i++) { const c = g.b[i], t = c & 7; if (!c || (c >> 3 & 1) !== s) continue; for (let k = 0; k < 5; k++) if (slotFree(c, k) && PRICE[t][k] && PRICE[t][k] <= g.bank[s]) (M[t + '.' + k] ||= []).push({ i, k, v: 0 }) } const K = Object.keys(M); for (let n = 0; n < 6 && K.length; n++) { const L = M[K[this.rng() * K.length | 0]], o = L[this.rng() * L.length | 0]; g.buy(o.i, o.k); const ok = g.any(); g.undo(); if (ok) return o } return null }
  // насколько прокачка к месту именно сейчас
  fit(g, i, c, k) { const t = c & 7, s = c >> 3 & 1; let v = (this.rng() - .5) * 14; if (t === P) { const y = s ? 7 - (i >> 3) : i >> 3; if (k === O1) v += y >= 5 ? 60 : y === 1 ? -40 : 0; if (k === CURSE) v += y >= 4 ? 45 : y === 1 ? -10 : 5; if (k === O2) { const x = i & 7; let q = 0; if (x > 0 && (g.b[i - 1] & 15) === (P | (s ^ 1) << 3)) q = 1; if (x < 7 && (g.b[i + 1] & 15) === (P | (s ^ 1) << 3)) q = 1; v += q ? 45 : -60 } if (k === REPH) { const u = i + (s ? -8 : 8); const e = g.b[u]; v += e && (e >> 3 & 1) !== s ? 40 + (CV[e & 511] >> 3) : -25 } } else { const y = s ? 7 - (i >> 3) : i >> 3; if (y > 0) v += 8; if (t === K && k === CURSE) { let d = 0; for (let j = 0; j < 64; j++) { const e = g.b[j]; if (e && (e >> 3 & 1) !== s && (e & 7) > P && (e & 7) < K) d += TR[(e & 7) << 3 | DIST[i << 6 | j]] } v += d - 25 } } return v }

  // Ход бота. opt: depth, nodes, ms, buys (сколько прокачек рассматривать), noise (сотые пешки случайного разброса), seed
  think(g0, opt = {}) {
    const g = this.g = g0.clone ? g0.clone() : new Game(g0); let sd = opt.seed || Math.random() * 1e9 | 1; this.rng = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 0) / 4294967296 };
    this.taste = opt.taste || 0; this.amp = opt.amp ?? 40; this.nodes = 0; this.maxN = opt.nodes || 1e9; this.maxT = opt.ms ? performance.now() + opt.ms : 0; this.old = new Set(); for (let i = 0; i < g.hist.length - 2; i += 2) this.old.add(g.hist[i]); this.k1.fill(0); this.k2.fill(0); for (let j = 0; j < 1024; j++) this.hs[j] >>= 3; this.rp[0] = g.ha; const s = g.s, noise = opt.noise || 0;
    let root = g.legal().map(m => ({ m, b: null, v: -INF, n: noise ? (this.rng() + this.rng() - 1) * noise : 0 })); if (!root.length) return null; const only = root.length === 1; let ans = root[0], depth = 0;
    let must = 0, off = opt.buys === 0 ? [] : this.offers(g, opt.buys || 6).filter(o => o.v > (opt.greed ?? -45)); if (opt.force && this.rng() < opt.force) { const o = this.any1(g); if (o) { off = [o]; must = 1 } } const maxD = opt.depth || 40; if (only && !off.length) return { move: root[0].m, buy: null, score: 0, depth: 0, nodes: 0 };
    try {
      for (let d = 1; d <= maxD; d++) {
        let al = -INF, best = null; const one = (r, w) => { let v; const sh = r.b && r.b.tb || 0, lo = al === -INF ? al : al - sh; if (r.b) g.buy(r.b.i, r.b.k); g.move(r.m); if (w === null || noise) v = -this.search(d - 1, -INF, noise ? INF : -lo, 0, 1, 1); else { v = -this.search(d - 1, -lo - 1, -lo, 0, 1, 1); if (v > lo) v = -this.search(d - 1, -INF, -lo, 0, 1, 1) } g.undo(); if (r.b) g.undo(); return v + r.n + sh };
        // сначала ходы без прокачки, потом лучшие из них вместе с каждой прокачкой
        for (const r of root) { if (r.b) continue; r.v = one(r, best); if (r.v > al) { al = r.v; best = r } if (d > 2 && !ans.b && !must) ans = best }
        const plain = root.filter(r => !r.b).sort((a, b) => b.v - a.v); if (must) { al = -INF; best = null }
        for (const o of off) { let n = 0, top = -INF; for (const r of plain) { if ((r.m & 63) === o.i || n >= (opt.pairs || 7)) continue; n++; g.buy(o.i, o.k); g.move(r.m); const ok = !g.hits(g.ks[s], s ^ 1); g.undo(); g.undo(); if (!ok) continue; const q = { m: r.m, b: o, v: 0, n: r.n + (noise ? (this.rng() - .5) * noise * .5 : 0) }; q.v = one(q, best); if (q.v > top) top = q.v; if (q.v > al) { al = q.v; best = q } } o.top = top }
        root = plain; if (best) { ans = best; root.sort((a, b) => (b.m === best.m) - (a.m === best.m) || b.v - a.v) } depth = d; if (d >= 3) off.sort((a, b) => b.top - a.top); if (d >= 4 && off.length > 3) off.length = 3; if (Math.abs(al) > MATE - 100 && d > 3) break;
      }
    } catch (x) { if (!(x instanceof Stop)) throw x }
    return { move: ans.m, buy: ans.b ? [ans.b.i, ans.b.k] : null, score: ans.v, depth, nodes: this.nodes, must };
  }
}
