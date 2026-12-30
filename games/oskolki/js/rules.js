// Осколки — правила: обычные шахматы, ценность за взятия и прокачки фигур. Файл не зависит от браузера.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;

// Фигура — одно число: тип (биты 0–2), цвет (3: 8 — тёмные), вечная прокачка (4–5: 1 — бафф, 2 — с проклятием, 3 — король на второй жизни),
// перефразировка (6), заряженная разовая (7–8: 1 или 2)
export const typ = c => c & 7, col = c => c >> 3 & 1, perm = c => c >> 4 & 3, reph = c => c >> 6 & 1, one = c => c >> 7 & 3;

// Ячейки прокачки: 0 и 1 — разовые (вторая есть только у пешки), 2 — вечная, 3 — вечная с проклятием, 4 — перефразировка
export const O1 = 0, O2 = 1, BUFF = 2, CURSE = 3, REPH = 4;
const ADD = [1 << 7, 2 << 7, 1 << 4, 2 << 4, 1 << 6];

export const WEIGHT = [0, 1, 3, 3, 5, 9, 0];
const ARM = 5, HOP = 4;// дальность бронированной ладьи и слона, который прыгает через головы
// Цены: [разовая, вторая разовая, вечная, с проклятием, перефразировка]. Подобраны прогоном партий (tools/oskolki/README.md)
export const PRICE = [null, [1, 1, 2, 2, 1], [1, 0, 3, 3, 1], [1, 0, 2, 2, 2], [2, 0, 4, 4, 2], [4, 0, 5, 7, 3], [2, 0, 4, 4, 3]];

// Вид хода
export const NORM = 0, DBL = 1, EP = 2, CASTLE = 3, ONE = 4, CHAIN = 5, RESPAWN = 6;
export const mFrom = m => m & 63, mTo = m => m >> 6 & 63, mTo2 = m => (m >> 12 & 127) - 1, mPromo = m => m >> 19 & 7, mKind = m => m >> 22 & 7;
export const mk = (f, t, kind = 0, t2 = -1, pr = 0) => f | t << 6 | t2 + 1 << 12 | pr << 19 | kind << 22;
// клетка, где фигура окажется в конце хода
export const mEnd = m => mTo2(m) >= 0 ? mTo2(m) : mTo(m);
export const sqName = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1), sqOf = n => 'abcdefgh'.indexOf(n[0]) + (+n[1] - 1) * 8;

// ───────── геометрия доски ─────────
const DX = [0, 0, 1, -1, 1, -1, 1, -1], DY = [1, -1, 0, 0, 1, 1, -1, -1];// 0–3 прямые, 4–7 диагонали
const on = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
export const RAY = DX.map((dx, d) => Array.from({ length: 64 }, (_, s) => { const L = []; let x = (s & 7) + dx, y = (s >> 3) + DY[d]; while (on(x, y)) { L.push(y * 8 + x); x += dx; y += DY[d] } return Int8Array.from(L) }));
// Диагональ с отскоками от края: сначала прямой участок, потом отражённые. RLEN — длина прямого участка, RBN — номера клеток, где был отскок
export const RIC = [], RLEN = [], RBN = [];
for (let d = 4; d < 8; d++) {
  RIC[d] = []; RLEN[d] = new Int8Array(64); RBN[d] = [];
  for (let s = 0; s < 64; s++) {
    const L = [...RAY[d][s]], H = []; RLEN[d][s] = L.length; let dx = DX[d], dy = DY[d];
    for (let n = 0; n < 2 && L.length; n++) { let x = L[L.length - 1] & 7, y = L[L.length - 1] >> 3; const fx = !on(x + dx, y), fy = !on(x, y + dy); if (fx === fy) break; H.push(L.length - 1); if (fx) dx = -dx; else dy = -dy; x += dx; y += dy; while (on(x, y)) { L.push(y * 8 + x); x += dx; y += dy } }
    const i = L.indexOf(s); if (i >= 0) L.length = i; RIC[d][s] = Int8Array.from(L); RBN[d][s] = H.filter(h => h < L.length - 1);
  }
}
const leap = (...ab) => Array.from({ length: 64 }, (_, s) => { const L = new Set(); for (const [a, b] of ab) for (const [p, q] of [[a, b], [b, a]]) for (const i of [1, -1]) for (const j of [1, -1]) { const x = (s & 7) + p * i, y = (s >> 3) + q * j; if (on(x, y)) L.add(y * 8 + x) } return Int8Array.from(L) });
export const LN = leap([1, 2]), LZ = leap([2, 3]), LC = leap([1, 3]), LK = leap([0, 1], [1, 1]), LA = leap([0, 2], [2, 2]), LW = leap([0, 1]), LF = leap([1, 1]);
// Где воскресает король: своя начальная клетка, дальше — ближайшие к ней
const HOME = [4, 60], NEAR = HOME.map(h => Array.from({ length: 64 }, (_, i) => i).sort((a, b) => { const d = q => (((q & 7) - (h & 7)) ** 2 + ((q >> 3) - (h >> 3)) ** 2) * 100 + Math.abs((q >> 3) - (h >> 3)) * 10 + ((q & 7) < 4 ? 1 : 0); return d(a) - d(b) }));
const SD = Array.from({ length: 8 }, (_, x) => Int8Array.from([-1, 1].filter(d => x + d >= 0 && x + d < 8)));// соседние вертикали
const CM = new Int32Array(64).fill(15); CM[0] = 13; CM[7] = 14; CM[4] = 12; CM[56] = 7; CM[63] = 11; CM[60] = 3;// права на рокировку: 1 K, 2 Q, 4 k, 8 q

// ───────── хеши ─────────
let seed = 0x2F6E2B1; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0 };
const ZA = new Int32Array(512 * 64), ZB = new Int32Array(512 * 64), ZX = new Int32Array(1024), ZY = new Int32Array(1024);
for (let i = 0; i < ZA.length; i++) { ZA[i] = rnd(); ZB[i] = rnd() } for (let i = 0; i < 1024; i++) { ZX[i] = rnd(); ZY[i] = rnd() }
// ZX: 0–255 — банк светлых, 256–511 — банк тёмных, 512–575 — проход, 576–591 — рокировки, 600 — очередь хода, 640–703 и 704–767 — отдыхающая пешка, 768–831 — фигура сохнет

// Не сочетается: амазонка уже ходит конём, а ладья на диагоналях и так рубит наискосок
export const clash = (c, k) => { const t = c & 7; return t === Q && (k === REPH && perm(c) === 2 || k === CURSE && reph(c) === 1) || t === R && (k === REPH && perm(c) === 1 || k === BUFF && reph(c) === 1) };
export const slotFree = (c, k) => { const t = c & 7; if (!t || t === K && perm(c) === 3 || k === O2 && t !== P || clash(c, k)) return false; return k <= O2 ? !one(c) : k === REPH ? !reph(c) : !perm(c) };
export const upCode = (c, k) => c | ADD[k];
export const price = (c, k) => PRICE[c & 7][k];
const CHEAP = PRICE.map(L => L ? Math.min(...L.filter(v => v)) : 0);// самая дешёвая прокачка каждой фигуры
// Вес фигуры: своя ценность + цена вечной прокачки. Разовая и перефразировка вес не меняют: первая сгорит, вторая не сильнее, а просто другая
export function weight(c) { const t = c & 7, p = c >> 4 & 3; let w = WEIGHT[t]; if (p === 1) w += PRICE[t][BUFF]; else if (p === 2) w += PRICE[t][CURSE]; return w }
// Сколько ценности получит тот, кто её срубил. Амазонка хрупкая: вдвое больше
export const payout = c => weight(c) * ((c & 7) === Q && (c >> 4 & 3) === 2 ? 2 : 1);

// Может ли фигура c срубить фигуру e (без учёта пути)
export function can(c, e) {
  if (((c ^ e) & 8) === 0) return false;
  if ((e & 7) === R && (e >> 4 & 3) === 2 && (c & 7) <= B) return false;// броня ладьи
  if ((c & 7) === N && (c >> 4 & 3) === 2 && (e & 7) === P) return false;// гордец не рубит пешек
  return true;
}

export class Game {
  constructor(g) {
    this.b = new Int32Array(64); this.s = 0; this.bank = new Int32Array(2); this.ep = -1; this.cr = 0; this.hm = 0; this.ks = new Int32Array(2); this.rs = new Int32Array([-1, -1]); this.dry = -1; this.ha = 0; this.hb = 0; this.n = 0;
    this.eco = 1;// 0 — ценность не копится (нужно только прогонам баланса)
    this.us = new Int32Array(8192); this.up = 0; this.uq = new Int32Array(16384); this.uc = 0;// стек отмены: скаляры и изменённые клетки
    this.ml = new Int32Array(65536); this.st = new Int32Array(64); this.sn = 1;
    this.hist = [];// хеши позиций после каждого хода — для повторений
    if (g) this.copy(g); else this.reset();
  }
  reset() { this.b.fill(0); const L = [R, N, B, Q, K, B, N, R]; for (let i = 0; i < 8; i++) { this.b[i] = L[i]; this.b[8 + i] = P; this.b[48 + i] = P | 8; this.b[56 + i] = L[i] | 8 } this.s = 0; this.bank.fill(0); this.ep = -1; this.cr = 15; this.hm = 0; this.rs.fill(-1); this.dry = -1; this.n = 0; this.up = this.uc = 0; this.hist = []; this.sync(); this.hist.push(this.ha, this.hb); return this }
  copy(g) { this.b.set(g.b); this.s = g.s; this.bank.set(g.bank); this.ep = g.ep; this.cr = g.cr; this.hm = g.hm; this.rs.set(g.rs); this.dry = g.dry; this.n = g.n; this.eco = g.eco; this.up = this.uc = 0; this.hist = g.hist.slice(); this.sync(); return this }
  clone() { return new Game(this) }
  // пересчитать всё, что хранится ради скорости
  sync() {
    let a = 0, b = 0; for (let i = 0; i < 64; i++) { const c = this.b[i]; if (c) { a ^= ZA[c << 6 | i]; b ^= ZB[c << 6 | i]; if ((c & 7) === K) this.ks[c >> 3 & 1] = i } }
    const x = i => { a ^= ZX[i]; b ^= ZY[i] }; x(this.bank[0] & 255); x(256 + (this.bank[1] & 255)); if (this.ep >= 0) x(512 + this.ep); x(576 + this.cr); if (this.s) x(600); if (this.rs[0] >= 0) x(640 + this.rs[0]); if (this.rs[1] >= 0) x(704 + this.rs[1]); if (this.dry >= 0) x(768 + this.dry); this.ha = a; this.hb = b;
  }
  // ── запись с отменой ──
  put(i, c) { const o = this.b[i]; this.uq[this.uc++] = i; this.uq[this.uc++] = o; if (o) { this.ha ^= ZA[o << 6 | i]; this.hb ^= ZB[o << 6 | i] } if (c) { this.ha ^= ZA[c << 6 | i]; this.hb ^= ZB[c << 6 | i] } this.b[i] = c }
  zx(i) { this.ha ^= ZX[i]; this.hb ^= ZY[i] }
  save() { const u = this.us; let p = this.up; u[p] = this.ha; u[p + 1] = this.hb; u[p + 2] = this.ep; u[p + 3] = this.cr; u[p + 4] = this.hm; u[p + 5] = this.ks[0]; u[p + 6] = this.ks[1]; u[p + 7] = this.bank[0]; u[p + 8] = this.bank[1]; u[p + 9] = this.rs[0]; u[p + 10] = this.rs[1]; u[p + 11] = this.dry; u[p + 12] = this.s; u[p + 13] = this.uc; this.up = p + 14 }
  undo() { const u = this.us, p = this.up -= 14, c = u[p + 13]; while (this.uc > c) { const o = this.uq[--this.uc], i = this.uq[--this.uc]; this.b[i] = o } this.ha = u[p]; this.hb = u[p + 1]; this.ep = u[p + 2]; this.cr = u[p + 3]; this.hm = u[p + 4]; this.ks[0] = u[p + 5]; this.ks[1] = u[p + 6]; this.bank[0] = u[p + 7]; this.bank[1] = u[p + 8]; this.rs[0] = u[p + 9]; this.rs[1] = u[p + 10]; this.dry = u[p + 11]; this.s = u[p + 12] }
  gain(s, c) { if (!this.eco || !c) return; const w = payout(c); this.pay(s, w) }
  pay(s, w) { const b = this.bank, z = s << 8; this.zx(z + (b[s] & 255)); b[s] += w; this.zx(z + (b[s] & 255)) }

  // Прокачка: ход не переходит, фигура сохнет до конца хода
  buy(i, k) { this.save(); const c = this.b[i]; this.pay(this.s, -PRICE[c & 7][k]); this.put(i, c | ADD[k]); this.dry = i; this.zx(768 + i); this.hm = 0 }

  move(m) {
    this.save(); const b = this.b, s = this.s, f = m & 63, t = m >> 6 & 63, t2 = (m >> 12 & 127) - 1, pr = m >> 19 & 7, kind = m >> 22 & 7, fw = s ? -8 : 8, c = b[f], ty = c & 7; let cap = b[t], nc = pr ? pr | c & 8 : c, end = t, ep = -1, hit = 0;
    switch (kind) {
      case NORM: break;
      case DBL: ep = f + fw; break;
      case EP: { const q = t - fw; cap = b[q]; this.put(q, 0); break }
      case CASTLE: { const a = t > f ? f + 3 : f - 4, z = t > f ? f + 1 : f - 1; this.put(z, b[a]); this.put(a, 0); break }
      case ONE:
        nc = pr ? nc : c & ~(3 << 7);
        if (ty === P && (c >> 7 & 3) === 2) { const q = t - fw; cap = b[q]; this.put(q, 0) }
        else if (ty === Q) { this.put(f, cap); this.put(t, nc); cap = 0; hit = 1 }
        break;
      case CHAIN: { if (cap) { this.gain(s, cap); this.hm = -1; if (this.rs[s ^ 1] === t) this.rest(s ^ 1, -1) } this.put(t, 0); end = t2; cap = b[t2]; break }
      case RESPAWN: for (const q of this.killers(s)) { if (this.rs[s ^ 1] === q) this.rest(s ^ 1, -1); this.put(q, 0) } this.put(f, 0); nc = K | c & 8 | 3 << 4; break;
    }
    if (cap) { this.gain(s, cap); this.hm = -1; const q = kind === EP || kind === ONE && ty === P && (c >> 7 & 3) === 2 ? t - fw : end; if (this.rs[s ^ 1] === q) this.rest(s ^ 1, -1) }
    if (!hit) { this.put(end, nc); if (kind !== RESPAWN) this.put(f, 0) }
    if (ty === K) this.ks[s] = end; if (ty === P) this.hm = -1; this.hm++;
    if (this.ep >= 0) this.zx(512 + this.ep); this.ep = ep; if (ep >= 0) this.zx(512 + ep);
    if (this.cr) { let r = this.cr & CM[f] & CM[t]; if (t2 >= 0) r &= CM[t2]; if (kind === RESPAWN) r &= s ? 3 : 12; if (r !== this.cr) { this.zx(576 + this.cr); this.cr = r; this.zx(576 + r) } }
    if (this.rs[s] >= 0) this.rest(s, -1); if (kind === CHAIN && ty === P && !pr) this.rest(s, end);
    if (this.dry >= 0) { this.zx(768 + this.dry); this.dry = -1 } this.s = s ^ 1; this.zx(600);
  }
  // пустой ход — только для перебора
  pass() { this.save(); if (this.ep >= 0) { this.zx(512 + this.ep); this.ep = -1 } if (this.rs[this.s] >= 0) this.rest(this.s, -1); if (this.dry >= 0) { this.zx(768 + this.dry); this.dry = -1 } this.hm++; this.s ^= 1; this.zx(600) }
  rest(s, i) { const z = 640 + s * 64; if (this.rs[s] >= 0) this.zx(z + this.rs[s]); this.rs[s] = i; if (i >= 0) this.zx(z + i) }

  // ── шах ──
  // Бьёт ли сторона w клетку i обычным ударом. Разовые приёмы и второе действие за ход королю не угрожают
  hits(i, w) {
    const b = this.b, me = w << 3, x = i & 7; let q = w ? i + 8 : i - 8, c;
    if (q >= 0 && q < 64) { c = b[q]; if ((c & 15) === (P | me) && c & 64) return true; if (x > 0) { c = b[q - 1]; if ((c & 79) === (P | me)) return true } if (x < 7) { c = b[q + 1]; if ((c & 79) === (P | me)) return true } }
    if (x > 0 && (b[i - 1] & 63) === (P | me | 16) || x < 7 && (b[i + 1] & 63) === (P | me | 16)) return true;
    let L = LN[i]; for (let j = 0; j < L.length; j++) { c = b[L[j]]; if (!c || (c & 8) !== me) continue; const t = c & 7; if (t === N) { if (!(c & 64)) return true } else if (t === Q) { if (c & 64 || (c >> 4 & 3) === 2) return true } else if (t === K && c & 64) return true }
    L = LZ[i]; for (let j = 0; j < L.length; j++) { c = b[L[j]]; if ((c & 79) === (N | me | 64)) return true }
    L = LC[i]; for (let j = 0; j < L.length; j++) { c = b[L[j]]; if ((c & 63) === (N | me | 32)) return true }
    for (let d = 0; d < 4; d++) {
      const A = RAY[d][i]; let n = 0, own = true;
      for (let j = 0; j < A.length; j++) {
        c = b[A[j]]; if (!c) continue;
        if ((c & 8) === me) { const t = c & 7, p = c >> 4 & 3; if (t === R) { if (n === 0 && (c & 64 ? j === 0 : p !== 2 || j < ARM)) return true } else if (t === Q) { if (c & 64 ? j === 0 : n === 0 || p === 1 && own) return true } else if (n === 0 && j === 0 && (t === K && !(c & 64) || t === N && p === 1)) return true } else own = false;
        if (++n > 1 && !own) break;
      }
    }
    for (let d = 4; d < 8; d++) {
      const A = RAY[d][i]; let n = 0, own = true;
      for (let j = 0; j < A.length; j++) {
        c = b[A[j]]; if (!c) continue;
        if ((c & 8) === me) { const t = c & 7, p = c >> 4 & 3; if (t === B) { if ((c & 64 ? j < HOP : n === 0) && (p !== 2 || j > 0)) return true } else if (t === Q) { if (n === 0 || p === 1 && own) return true } else if (t === K) { if (n === 0 && (j === 0 ? p !== 3 : j === 1 && p === 1)) return true } else if (t === R && n === 0 && (c & 64 ? p !== 2 || j < ARM : j === 0 && p === 1)) return true } else own = false;
        n++; if (!own && j >= HOP - 1) break;
      }
      // отражённый участок: рикошет обратим, поэтому идём от цели
      const Z = RIC[d][i], r = RLEN[d][i]; if (Z.length > r) { let k = 0; for (let j = 0; j < Z.length; j++) { c = b[Z[j]]; if (!c) continue; if (j >= r && (c & 63) === (B | me | 32) && (c & 64 ? j < HOP : k === 0)) return true; k++; if (j >= HOP - 1) break } }
    }
    return false;
  }
  check(s = this.s) { return this.hits(this.ks[s], s ^ 1) }

  // ── ходы ──
  // Псевдолегальные ходы стороны, которая ходит. caps — только взятия и превращения. Возвращает конец списка в this.ml
  gen(o, caps) { const b = this.b, me = this.s << 3, dry = this.dry, rest = this.rs[this.s]; for (let f = 0; f < 64; f++) { const c = b[f]; if (c && (c & 8) === me && f !== dry && f !== rest) o = this.genAt(f, c, o, caps) } return o }
  pawnTo(o, f, t, kind, t2) { const e = t2 >= 0 ? t2 : t, r = e >> 3, m = mk(f, t, kind, t2); if (r === 0 || r === 7) { this.ml[o++] = m | Q << 19; this.ml[o++] = m | N << 19; this.ml[o++] = m | R << 19; this.ml[o++] = m | B << 19 } else this.ml[o++] = m; return o }
  genAt(f, c, o, caps) {
    const b = this.b, ml = this.ml, s = c >> 3 & 1, p = c >> 4 & 3, rp = c & 64, on1 = c >> 7 & 3; let e, a;
    switch (c & 7) {
      case P: {
        const fw = s ? -8 : 8, x = f & 7, D = SD[x], last = s ? 0 : 7, u = f + fw, pre = u >> 3 === last;
        if (!rp) {
          if (!b[u]) { if (pre) o = this.pawnTo(o, f, u, 0, -1); else if (!caps) { ml[o++] = f | u << 6; if (f >> 3 === (s ? 6 : 1) && !b[u + fw]) ml[o++] = f | u + fw << 6 | DBL << 22 } }
          for (let j = 0; j < D.length; j++) { a = u + D[j]; e = b[a]; if (e) { if (can(c, e)) o = this.pawnTo(o, f, a, 0, -1) } else if (a === this.ep) ml[o++] = f | a << 6 | EP << 22 }
        } else {
          for (let j = 0; j < D.length; j++) { a = u + D[j]; if (!b[a]) { if (pre) o = this.pawnTo(o, f, a, 0, -1); else if (!caps) ml[o++] = f | a << 6 } }
          e = b[u]; if (e && can(c, e)) o = this.pawnTo(o, f, u, 0, -1);
        }
        if (p === 1) for (let j = 0; j < D.length; j++) { a = f + D[j]; e = b[a]; if (e ? can(c, e) : !caps) ml[o++] = f | a << 6 }
        if (p === 2 && !pre) {
          const v = u + fw, w = v >> 3 === last;
          for (let d = x > 0 ? -1 : 0; d <= (x < 7 ? 1 : 0); d++) {
            a = u + d; e = b[a]; const hit = rp ? d === 0 : d !== 0; if (hit ? !e || !can(c, e) || (e & 7) === K : e) continue;
            const y = a & 7; for (let g = y > 0 ? -1 : 0; g <= (y < 7 ? 1 : 0); g++) { const z = v + (y - x) + g, q = b[z], h2 = rp ? g === 0 : g !== 0; if (h2 ? !q || !can(c, q) || (q & 7) === K : q) continue; if (caps && !hit && !h2 && !w) continue; o = this.pawnTo(o, f, a, CHAIN, z) }
          }
        }
        if (on1 === 1) { const v = u + fw; if (v >= 0 && v < 64 && !b[u] && !b[v] && (rp || f >> 3 !== (s ? 6 : 1)) && (!caps || v >> 3 === last)) o = this.pawnTo(o, f, v, ONE, -1) }
        else if (on1 === 2) for (let j = 0; j < D.length; j++) { e = b[f + D[j]]; a = u + D[j]; if ((e & 15) === (P | (c & 8 ^ 8)) && !b[a] && (rp || a !== this.ep)) o = this.pawnTo(o, f, a, ONE, -1) }
        return o;
      }
      case N: {
        const L = rp ? LZ : LN; o = this.leapTo(L[f], f, c, o, caps, 1); if (p === 2) o = this.leapTo(LC[f], f, c, o, caps, 1);
        if (p === 1) o = this.leapTo(LW[f], f, c, o, caps, 1);
        if (on1) {
          const n = ++this.sn, st = this.st; st[f] = n; for (const T of p === 2 ? [L[f], LC[f]] : [L[f]]) for (let j = 0; j < T.length; j++) st[T[j]] = n;
          const F = p === 2 ? [L, LC] : [L];
          for (const T of F) for (let j = 0; j < T[f].length; j++) { a = T[f][j]; if (b[a]) continue; for (const U of F) for (let i = 0; i < U[a].length; i++) { const z = U[a][i]; if (st[z] === n) continue; st[z] = n; if (!b[z] && !caps) ml[o++] = f | z << 6 | ONE << 22 } }
        }
        return o;
      }
      case B: {
        const T = p === 2 ? RIC : RAY, st = this.st, n = ++this.sn;
        for (let d = 4; d < 8; d++) { const A = T[d][f], E = rp ? Math.min(HOP, A.length) : A.length; for (let j = 0; j < E; j++) { a = A[j]; if (a === f) break; e = b[a]; if (!e) { if (!caps && st[a] !== n) { st[a] = n; ml[o++] = f | a << 6 } } else { if ((p !== 2 || j > 0) && can(c, e) && st[a] !== n) { st[a] = n; ml[o++] = f | a << 6; if (p === 1 && (e & 7) !== K) o = this.second(f, a, c, o) } if (!rp) break } } }
        if (on1 && !caps) { const A = LW[f]; for (let j = 0; j < A.length; j++) if (!b[A[j]]) ml[o++] = f | A[j] << 6 | ONE << 22 }
        return o;
      }
      case R: {
        const mx = p === 2 ? ARM : 8;
        for (let d = rp ? 4 : 0, z = d + 4; d < z; d++) {
          const A = RAY[d][f], E = Math.min(mx, A.length); let n = 0;
          for (let j = 0; j < E; j++) {
            a = A[j]; e = b[a];
            if (!n) { if (!e) { if (!caps) ml[o++] = f | a << 6 } else { if (can(c, e)) ml[o++] = f | a << 6; n = 1; if (!on1 || caps) break } } else if (!e) ml[o++] = f | a << 6 | ONE << 22; else break
          }
        }
        if (rp) o = this.leapTo(LW[f], f, c, o, caps, 1); else if (p === 1) o = this.leapTo(LF[f], f, c, o, caps, 1);
        return o;
      }
      case Q: {
        for (let d = 0; d < 8; d++) { const A = RAY[d][f]; for (let j = 0; j < A.length; j++) { a = A[j]; e = b[a]; if (!e) { if (!caps) ml[o++] = f | a << 6 } else if (((e ^ c) & 8) === 0) { if (p === 1) continue; break } else { if ((!rp || d > 3 || !j) && can(c, e)) ml[o++] = f | a << 6; break } } }
        if (p === 2 || rp) o = this.leapTo(LN[f], f, c, o, caps, 1);
        if (on1 && !caps) { const edge = f < 8 || f > 55; for (a = 0; a < 64; a++) { e = b[a]; if (e && a !== f && ((e ^ c) & 8) === 0 && (e & 7) !== K && a !== this.dry && a !== this.rs[s] && !(edge && (e & 7) === P)) ml[o++] = f | a << 6 | ONE << 22 } }
        return o;
      }
      case K: {
        if (rp) { o = this.leapTo(LF[f], f, c, o, caps, 1); o = this.leapTo(LN[f], f, c, o, caps, 1) } else o = this.leapTo(p === 3 ? LW[f] : LK[f], f, c, o, caps, 1);
        if (p === 1) for (let d = 4; d < 8; d++) { const A = RAY[d][f]; if (A.length > 1 && !b[A[0]]) { e = b[A[1]]; if (e && can(c, e)) ml[o++] = f | A[1] << 6 } }
        if (on1 && !caps) { const A = LA[f]; for (let j = 0; j < A.length; j++) if (!b[A[j]]) ml[o++] = f | A[j] << 6 | ONE << 22 }
        const cr = this.cr >> s * 2 & 3; if (cr && !caps && f === HOME[s] && !this.hits(f, s ^ 1)) {
          if (cr & 1 && !b[f + 1] && !b[f + 2] && this.dry !== f + 3 && !this.hits(f + 1, s ^ 1)) ml[o++] = f | f + 2 << 6 | CASTLE << 22;
          if (cr & 2 && !b[f - 1] && !b[f - 2] && !b[f - 3] && this.dry !== f - 4 && !this.hits(f - 1, s ^ 1)) ml[o++] = f | f - 2 << 6 | CASTLE << 22;
        }
        return o;
      }
    }
    return o;
  }
  leapTo(A, f, c, o, caps, quiet) { const b = this.b, ml = this.ml; for (let j = 0; j < A.length; j++) { const a = A[j], e = b[a]; if (e ? can(c, e) : quiet && !caps) ml[o++] = f | a << 6 } return o }
  // второй удар слона: с клетки a, исходная клетка f уже пуста, цель весит не больше 3
  second(f, a, c, o) { const b = this.b, rp = c & 64; for (let d = 4; d < 8; d++) { const A = RAY[d][a], E = rp ? Math.min(HOP, A.length) : A.length; for (let j = 0; j < E; j++) { const z = A[j]; if (z === f) continue; const e = b[z]; if (!e) continue; if (can(c, e) && (e & 7) !== K && weight(e) <= 3) this.ml[o++] = mk(f, a, CHAIN, z); if (!rp) break } } return o }

  // Легальные ходы. Мат королю со второй жизнью — это единственный «ход»: воскреснуть
  legal(from = -1) { const s = this.s, e = this.gen(0, 0), L = []; for (let i = 0; i < e; i++) { const m = this.ml[i]; if (from >= 0 && (m & 63) !== from) continue; this.move(m); const ok = !this.hits(this.ks[s], s ^ 1); this.undo(); if (ok) L.push(m) } if (!L.length && from < 0) { const r = this.rebirth(); if (r) L.push(r) } return L }
  any() { const s = this.s, e = this.gen(0, 0); for (let i = 0; i < e; i++) { this.move(this.ml[i]); const ok = !this.hits(this.ks[s], s ^ 1); this.undo(); if (ok) return true } return false }
  // кто прямо сейчас бьёт короля стороны s: эти фигуры разобьются, когда он оживёт. Чужой король (длинная рука, верхом) остаётся цел
  killers(s) { const k = this.ks[s], me = (s ^ 1) << 3, L = []; for (let i = 0; i < 64; i++) { const c = this.b[i]; if (!c || (c & 8) !== me || (c & 7) === K) continue; const e = this.genAt(i, c, 61000, 1); for (let j = 61000; j < e; j++) { const m = this.ml[j]; if ((m >> 22 & 7) === NORM && (m >> 6 & 63) === k) { L.push(i); break } } } return L }
  rebirth() { const s = this.s, k = this.ks[s], c = this.b[k]; if ((c >> 4 & 3) !== 2 || !this.hits(k, s ^ 1)) return 0; const A = this.killers(s), O = A.map(q => this.b[q]); this.b[k] = 0; for (const q of A) this.b[q] = 0; let z = -1; for (const q of NEAR[s]) if (!this.b[q] && !this.hits(q, s ^ 1)) { z = q; break } this.b[k] = c; A.forEach((q, i) => { this.b[q] = O[i] }); return z < 0 ? 0 : mk(k, z, RESPAWN) }

  // Можно ли сейчас прокачать фигуру: '' — да, иначе причина
  why(i, k) {
    const c = this.b[i]; if (!c || col(c) !== this.s) return 'no'; if ((c & 7) === K && perm(c) === 3) return 'reborn'; if (!slotFree(c, k)) return 'busy'; if (this.dry >= 0) return 'once'; if (this.bank[this.s] < price(c, k)) return 'poor';
    if (!this.any()) return 'move'; this.buy(i, k); const ok = this.any(); this.undo(); return ok ? '' : 'only';
  }

  // ── партия: ход с записью в историю повторений ──
  play(m) { this.move(m); this.up = this.uc = 0; this.n++; if (this.hm === 0) this.hist.length = 0; this.hist.push(this.ha, this.hb) }
  upgrade(i, k) { this.buy(i, k); this.up = this.uc = 0 }
  reps() { const h = this.hist, a = this.ha, b = this.hb; let n = 0; for (let i = 0; i < h.length; i += 2) if (h[i] === a && h[i + 1] === b) n++; return n }
  // Мёртвая позиция: одни короли или король с одной лёгкой фигурой без прокачек, и докупить нечего
  dead() { let m = 0; for (let i = 0; i < 64; i++) { const c = this.b[i], t = c & 7; if (!c || t === K) continue; if (t !== N && t !== B || c > 15) return false; if (++m > 1 || this.bank[c >> 3 & 1] >= CHEAP[t]) return false } return true }
  // '' — играем дальше; mate, stale, rep, fifty, dead
  over() { if (this.dry >= 0) return ''; if (!this.any()) return this.check() ? this.rebirth() ? '' : 'mate' : 'stale'; if (this.hm >= 100) return 'fifty'; if (this.reps() >= 3) return 'rep'; if (this.dead()) return 'dead'; return '' }

  // Для проверок и сети: позиция строкой
  key() { return Array.from(this.b).map(c => c.toString(32)).join('.') + '|' + [this.s, this.bank[0], this.bank[1], this.ep, this.cr, this.hm, this.rs[0], this.rs[1], this.dry].join(',') }
  load(k) { const [a, z] = k.split('|'); this.b.set(a.split('.').map(v => parseInt(v, 32))); const L = z.split(',').map(Number); this.s = L[0]; this.bank[0] = L[1]; this.bank[1] = L[2]; this.ep = L[3]; this.cr = L[4]; this.hm = L[5]; this.rs[0] = L[6]; this.rs[1] = L[7]; this.dry = L[8]; this.up = this.uc = 0; this.hist = []; this.sync(); this.hist.push(this.ha, this.hb); return this }
  // Обычная запись FEN (для тестов и обучения); банк — необязательные последние поля
  fen(t) { const [a, s, cr, ep, hm, , w, bl] = t.split(/\s+/); this.b.fill(0); let y = 7, x = 0; for (const h of a) { if (h === '/') { y--; x = 0 } else if (h >= '1' && h <= '8') x += +h; else { const i = 'pnbrqk'.indexOf(h.toLowerCase()) + 1; this.b[y * 8 + x++] = i | (h === h.toLowerCase() ? 8 : 0) } } this.s = s === 'b' ? 1 : 0; this.cr = 0; for (const h of cr || '-') this.cr |= { K: 1, Q: 2, k: 4, q: 8 }[h] || 0; this.ep = ep && ep !== '-' ? sqOf(ep) : -1; this.hm = +hm || 0; this.bank[0] = +w || 0; this.bank[1] = +bl || 0; this.rs.fill(-1); this.dry = -1; this.n = 0; this.up = this.uc = 0; this.hist = []; this.sync(); this.hist.push(this.ha, this.hb); return this }
}

// Каким приёмом сделан ход: '' — обычный, one, buff, curse, reph. Нужно подсказкам на доске и озвучке
export function source(g, m) {
  const k = mKind(m), f = m & 63, c = g.b[f]; if (k === ONE) return 'one'; if (k === RESPAWN) return 'curse'; if (k === CHAIN) return perm(c) === 2 ? 'curse' : 'buff'; if (k !== NORM || !(c & ~15)) return '';
  const has = x => { const o = g.b[f]; g.b[f] = x; const e = g.genAt(f, x, 60000, 0); g.b[f] = o; const t = m & 4095; for (let i = 60000; i < e; i++) if ((g.ml[i] & 4095) === t && mKind(g.ml[i]) === NORM) return true; return false };
  if (has(c & 15)) return ''; if (reph(c) && !has(c & ~64)) return 'reph'; if (perm(c) && !has(c & ~48)) return perm(c) === 2 ? 'curse' : 'buff'; return reph(c) ? 'reph' : '';
}
// Путь фигуры для анимации: список клеток, через которые она проходит (рикошет, двойной прыжок)
export function via(g, m) {
  const f = m & 63, t = mTo(m), c = g.b[f], ty = c & 7;
  if (mKind(m) === ONE && ty === N) { const S = perm(c) === 2 ? [reph(c) ? LZ : LN, LC] : [reph(c) ? LZ : LN]; for (const A of S) for (const a of A[f]) if (!g.b[a]) for (const U of S) if (U[a].includes(t)) return [a, t] }
  if (ty === B && perm(c) === 2 && mKind(m) === NORM && !direct(g, f, t, c)) for (let d = 4; d < 8; d++) { const A = RIC[d][f], j = A.indexOf(t, RLEN[d][f]); if (j < 0 || reph(c) && j >= HOP) continue; let ok = 1; if (!reph(c)) for (let i = 0; i < j; i++) if (g.b[A[i]]) ok = 0; if (ok) return [...RBN[d][f].filter(h => h < j).map(h => A[h]), t] }
  return [t];
}
function direct(g, f, t, c) { for (let d = 4; d < 8; d++) { const A = RAY[d][f], j = A.indexOf(t); if (j < 0) continue; if (reph(c)) return j < HOP; for (let i = 0; i < j; i++) if (g.b[A[i]]) return false; return true } return false }
