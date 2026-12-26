// Wildhex — карты: рельеф, препятствия, лучи, навигация. Без three.js: этот же модуль нужен хосту, ботам и тестам в node.
export const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
const hash = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
export function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b) }
const segD = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t) };
export const polyD = (x, z, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, segD(x, z, P[i - 1], P[i])); return d };

const HC = 8, NC = 1.5, TG = 2;

export class GMap {
  constructor(mode) {
    this.mode = mode; this.cols = []; this.hg = new Map(); this.props = []; this.stamp = 0;
    if (mode === 'arena') this.arena(); else this.siege();
    this.buildH(); this.finish(); this.nav();
  }
  // ───────── раскладка ─────────
  arena() {
    this.BX = 98; this.BZ = 53; this.VX = 134; this.VZ = 90;
    const L = s => [[-80, 5 * s], [-67, 14 * s], [-52, 22 * s], [-28, 27 * s], [0, 29 * s], [28, 27 * s], [52, 22 * s], [67, 14 * s], [80, 5 * s]];
    this.lanes = [L(1), L(-1)];
    this.roads = [...this.lanes, [[-86, 0], [-60, 0], [-40, 0], [-14, 0]], [[86, 0], [60, 0], [40, 0], [14, 0]], [[0, -29], [0, -12]], [[0, 29], [0, 12]]];
    this.flat = (x, z) => { let d = 99; for (const r of this.roads) d = Math.min(d, polyD(x, z, r)); const b = Math.min(Math.hypot(x + 86, z), Math.hypot(x - 86, z)); return Math.min(d - 5, b - 19, Math.hypot(x, z) - 13) };
    this.rawH = (x, z) => { const f = smooth(0, 9, this.flat(x, z)), n = noise(x * .055 + 9, z * .055 + 5) + noise(-x * .055 + 9, -z * .055 + 5);
      let h = (n - .72) * 4.2 * f + 2.4 * smooth(58, 72, Math.abs(x)) - 1.5 * (1 - smooth(9, 14, Math.hypot(x, z)));
      const e = Math.max(Math.abs(x) - this.BX, Math.abs(z) - this.BZ); if (e > -3) h += smooth(-3, 12, e) * (9 + 8 * noise(x * .09, z * .09)); return h };
    this.base = [{ x: -90, z: 0 }, { x: 90, z: 0 }];
    this.spawn = t => { const s = t ? 1 : -1; return [0, 1, 2].map(i => ({ x: 91 * s, z: (i - 1) * 5, yw: t ? -Math.PI / 2 : Math.PI / 2 })) };
    this.struct = [];
    for (const t of [0, 1]) { const s = t ? 1 : -1; for (const l of [0, 1]) { const q = l ? -1 : 1; this.struct.push({ ty: 'guard', tm: t, ln: l, x: 27 * s, z: 27 * q }, { ty: 'walker', tm: t, ln: l, x: 54 * s, z: 21 * q }) } this.struct.push({ ty: 'core', tm: t, ln: -1, x: 78 * s, z: 0 }) }
    this.camps = [[0, 0, ['ent']], [-33, 4, ['brute', 'imp', 'imp']], [33, -4, ['brute', 'imp', 'imp']], [-14, 45, ['wolf', 'wolf']], [14, -45, ['wolf', 'wolf']], [16, 44, ['spit', 'imp']], [-16, -44, ['spit', 'imp']]].map(([x, z, m]) => ({ x, z, m }));
    const R = rng(77), P = (k, x, z, o = {}) => { this.props.push({ k, x, z, ry: o.ry || 0, s: o.s || 1, v: o.v || 0, ...o }); this.props.push({ k, x: -x, z: -z, s: o.s || 1, v: o.v || 0, ...o, ry: (o.ry || 0) + Math.PI }) };
    P('house', -21, 13, { ry: .25, v: 0 }); P('house', -44, -9, { ry: -.15, v: 1 }); P('house', -19, -14, { ry: Math.PI / 2 + .1, v: 2 }); P('house', -47, 7.5, { ry: .1, v: 2 });
    P('wtower', -30, 15); P('wagon', -12, 20, { ry: .7 }); P('wagon', -37, -19, { ry: 2.4 }); P('wagon', -8, 38, { ry: 1.2 });
    P('crates', -24, 34.5, { ry: .3 }); P('crates', -42, 31, { ry: 1.1 }); P('crates', -40, -30, { ry: .4 }); P('crates', -11, -23, { ry: .2 }); P('crates', -60, 5, { ry: .5 }); P('crates', -7, 24, { ry: .9 });
    for (let i = 0; i < 8; i++) { if (i % 2) continue; const a = i / 8 * Math.PI * 2 + .4; P('stone', Math.cos(a) * 13.5, Math.sin(a) * 13.5, { ry: -a, s: 1 + (i % 3) * .2 }) }
    P('fence', -30, 33.5, { ry: .1 }); P('fence', -57, 28, { ry: .5 }); P('fence', -56, -27, { ry: -.4 }); P('totemp', -70, 22); P('totemp', -70, -22); P('hay', -26, -33, { ry: .4 }); P('hay', -50, 34, { ry: 1 });
    P('lamp', -66, 7); P('lamp', -66, -7); P('lamp', -34, 21); P('lamp', -34, -21); P('lamp', -10, 34); P('lamp', -10, -34);
    P('shop', -92, 11, { ry: 2.2 }); P('banner', -73, 5); P('banner', -73, -5);
    const free = (x, z, m) => this.flat(x, z) > m - 5 + 1.5 && !this.props.some(p => Math.hypot(p.x - x, p.z - z) < ({ house: 6.5, wagon: 4, crates: 4, wtower: 4 }[p.k] || 2.2) + m * .5) && !this.camps.some(c => Math.hypot(c.x - x, c.z - z) < 6);
    for (let i = 0, n = 0; i < 1500 && n < 74; i++) { const x = -R() * 96, z = (R() * 2 - 1) * 52, q = R(); if (Math.abs(x) < 3 || !free(x, z, 3.4)) continue; n++; q < .34 ? P('rock', x, z, { s: .8 + R() * 1.3, ry: R() * 6, v: R() * 3 | 0 }) : q < .62 ? P('dtree', x, z, { s: .8 + R() * .5, ry: R() * 6, v: R() * 2 | 0 }) : q < .85 ? P('cactus', x, z, { s: .8 + R() * .6, ry: R() * 6, v: R() * 2 | 0 }) : P('crystal', x, z, { s: .7 + R() * .8, ry: R() * 6 }) }
    this.zip = this.lanes.map(l => l.map(([x, z]) => [x * .985, z + (z > 0 ? 3.2 : -3.2)]));
  }
  siege() {
    this.BX = this.BZ = 60; this.VX = this.VZ = 92; this.round = 1;
    const mk = a => [[56, 0], [40, 5], [26, -3], [14, 0], [5, 0]].map(([r, o]) => [Math.cos(a) * r - Math.sin(a) * o, Math.sin(a) * r + Math.cos(a) * o]);
    this.roads = [.35, .35 + Math.PI / 2, .35 + Math.PI, .35 + Math.PI * 1.5].map(mk); this.gates = this.roads.map(r => ({ x: r[0][0], z: r[0][1] })); this.lanes = [];
    this.flat = (x, z) => { let d = 99; for (const r of this.roads) d = Math.min(d, polyD(x, z, r)); return Math.min(d - 3.5, Math.hypot(x, z) - 18) };
    this.rawH = (x, z) => { const r = Math.hypot(x, z), f = smooth(0, 10, this.flat(x, z)); return (noise(x * .06 + 40, z * .06 + 3) - .35) * 5 * f + 1.1 * (1 - smooth(4, 9, r)) + smooth(this.BX - 2, this.BX + 14, r) * (6 + 7 * noise(x * .08, z * .08)) };
    this.base = [{ x: 0, z: 0 }]; this.spawn = () => [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2 + 1; return { x: Math.cos(a) * 7, z: Math.sin(a) * 7, yw: Math.PI / 2 - a } });
    this.struct = [{ ty: 'tree', tm: 0, ln: -1, x: 0, z: 0 }]; this.camps = []; this.pads = [];
    for (let i = 0; i < 6; i++) { const a = .35 + Math.PI / 4 + i * Math.PI / 3 + (i % 3 === 1 ? .12 : 0); this.pads.push({ x: Math.cos(a) * 16.5, z: Math.sin(a) * 16.5 }) }
    const R = rng(1313), P = (k, x, z, o = {}) => this.props.push({ k, x, z, ry: 0, s: 1, v: 0, ...o });
    for (let i = 0; i < 4; i++) { const a = .35 + i * Math.PI / 2, g = this.gates[i]; P('gate', g.x, g.z, { ry: -a + Math.PI / 2 }); for (const s of [-1, 1]) for (const r of [22, 34, 46]) P('glamp', Math.cos(a) * r - Math.sin(a) * (r === 34 ? 7 : 5) * s, Math.sin(a) * r + Math.cos(a) * (r === 34 ? 7 : 5) * s, { v: (r / 12 | 0) % 2 }) }
    for (const [a, r, ry] of [[1.15, 29, .6], [2.7, 33, 2], [4.25, 30, .3], [5.85, 34, 1.4]]) { const x = Math.cos(a) * r, z = Math.sin(a) * r; P('ruin', x, z, { ry }); P('ruin', x + Math.cos(ry + 1) * 6, z + Math.sin(ry + 1) * 6, { ry: ry + 1.3, v: 1 }) }
    P('pond', Math.cos(1.95) * 38, Math.sin(1.95) * 38, { s: 6.5 }); P('pond', Math.cos(5) * 41, Math.sin(5) * 41, { s: 5 });
    P('fire', 9.5, -6.2); P('shop', -9.5, -8.5, { ry: .9 });
    const near = (x, z, m) => this.props.some(p => Math.hypot(p.x - x, p.z - z) < ({ ruin: 4.5, pond: p.s + 1, gate: 6, shop: 4 }[p.k] || 1.4 * p.s) + m) || this.pads.some(p => Math.hypot(p.x - x, p.z - z) < 4);
    for (let i = 0, n = 0; i < 4000 && n < 185; i++) { const a = R() * 6.283, r = 21 + Math.sqrt(R()) * 40, x = Math.cos(a) * r, z = Math.sin(a) * r, q = R(), edge = smooth(24, 50, r); if (this.flat(x, z) < 2.6 || R() > .3 + edge || near(x, z, 1.7)) continue; n++;
      q < .62 ? P('ptree', x, z, { s: .85 + R() * .75, ry: R() * 6, v: R() * 3 | 0 }) : q < .8 ? P('rock', x, z, { s: .7 + R() * 1.2, ry: R() * 6, v: R() * 3 | 0 }) : P('bshroom', x, z, { s: .7 + R() * 1.4, ry: R() * 6, v: R() * 3 | 0 }) }
    for (let i = 0; i < 260; i++) { const a = R() * 6.283, r = 62 + R() * 27; P('ptree', Math.cos(a) * r, Math.sin(a) * r, { s: 1.1 + R() * 1.2, ry: R() * 6, v: R() * 3 | 0, out: 1 }) }
  }
  // ───────── рельеф: сетка 2 м, та же, что видна на экране ─────────
  buildH() { this.gw = Math.ceil(this.VX * 2 / TG) + 1; this.gh = Math.ceil(this.VZ * 2 / TG) + 1; this.H = new Float32Array(this.gw * this.gh); for (let j = 0; j < this.gh; j++) for (let i = 0; i < this.gw; i++) this.H[j * this.gw + i] = this.rawH(i * TG - this.VX, j * TG - this.VZ) }
  h(x, z) { const gx = clamp((x + this.VX) / TG, 0, this.gw - 1.001), gz = clamp((z + this.VZ) / TG, 0, this.gh - 1.001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, o = j * this.gw + i, H = this.H, a = H[o], b = H[o + 1], c = H[o + this.gw], d = H[o + this.gw + 1]; return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v) }
  // ───────── препятствия ─────────
  cyl(x, z, r, h, y0 = -1) { const y = this.h(x, z); this.add({ t: 0, x, z, r, R: r, y0: y + y0, y1: y + h }) }
  box(x, z, hx, hz, ry, h, y0 = -1) { const y = this.h(x, z); this.add({ t: 1, x, z, hx, hz, c: Math.cos(ry), s: Math.sin(ry), R: Math.hypot(hx, hz), y0: y + y0, y1: y + h }) }
  add(c) { const i = this.cols.push(c) - 1; c.q = 0; for (let a = Math.floor((c.x - c.R - .7) / HC); a <= Math.floor((c.x + c.R + .7) / HC); a++) for (let b = Math.floor((c.z - c.R - .7) / HC); b <= Math.floor((c.z + c.R + .7) / HC); b++) { const k = a * 4096 + b; let l = this.hg.get(k); if (!l) this.hg.set(k, l = []); l.push(i) } }
  finish() {
    for (const p of this.props) { p.y = this.h(p.x, p.z); if (p.out) continue; const { x, z, ry, s } = p, off = (a, b) => [x + Math.cos(ry) * a + Math.sin(ry) * b, z - Math.sin(ry) * a + Math.cos(ry) * b];
      switch (p.k) {
        case 'house': { const [w, d, h] = [[4.2, 3.2, 4.3], [3.4, 3.4, 5.4], [3.8, 2.8, 3.6]][p.v]; this.box(x, z, w, d, ry, h); break }
        case 'wtower': this.cyl(x, z, 1.7, 9); break;
        case 'wagon': this.box(x, z, 2.1, 1.15, ry, 2.2); break;
        case 'crates': this.box(x, z, .8, .8, ry, 1.5); this.box(...off(1.55, .2), .7, .7, ry + .2, 1.3); this.box(...off(.4, 1.5), .6, .6, ry - .3, 1.15); break;
        case 'stone': this.cyl(x, z, 1.1 * s, 4.2 * s); break;
        case 'fence': this.box(x, z, 3, .16, ry, 1.15); break;
        case 'hay': this.cyl(x, z, 1.05, 1.5); break;
        case 'rock': this.cyl(x, z, 1.12 * s, 1.5 * s); break;
        case 'dtree': this.cyl(x, z, .36 * s, 5 * s); break;
        case 'cactus': this.cyl(x, z, .42 * s, 2.9 * s); break;
        case 'crystal': this.cyl(x, z, .8 * s, 2 * s); break;
        case 'lamp': case 'glamp': this.cyl(x, z, .2, 3); break;
        case 'totemp': this.cyl(x, z, .75, 5.5); break;
        case 'shop': this.box(x, z, 1.7, 1, ry, 2.8); break;
        case 'gate': for (const e of [-3.6, 3.6]) this.cyl(...off(e, 0), .9, 7); break;
        case 'ruin': this.box(x, z, p.v ? 1.7 : 2.6, .45, ry, p.v ? 1.4 : 2.9); break;
        case 'ptree': this.cyl(x, z, .55 * s, 7 * s); break;
        case 'bshroom': this.cyl(x, z, .38 * s, 1.8 * s); break;
        case 'fire': this.cyl(x, z, .7, .5); break;
      } }
  }
  near(x, z) { return this.hg.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)) || [] }
  // Высота, на которой стоит герой: земля или крыша ящика под ногами
  floor(x, z, y) { let f = this.h(x, z); for (const i of this.near(x, z)) { const c = this.cols[i]; if (c.y1 > y + .55 || c.y1 <= f) continue; const dx = x - c.x, dz = z - c.z; if (c.t ? Math.abs(dx * c.c - dz * c.s) < c.hx + .15 && Math.abs(dx * c.s + dz * c.c) < c.hz + .15 : dx * dx + dz * dz < c.r * c.r) f = c.y1 } return f }
  push(p, r) {
    for (const i of this.near(p.x, p.z)) { const c = this.cols[i]; if (p.y >= c.y1 - .55 || p.y + 1.6 < c.y0) continue; const dx = p.x - c.x, dz = p.z - c.z;
      if (!c.t) { const d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const k = d > .001 ? m / d : 1; p.x = c.x + (d > .001 ? dx * k : m); p.z = c.z + (d > .001 ? dz * k : 0) } }
      else { const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), nx = lx, nz = lz; if (d >= r) continue;
        if (d > .0001) { nx = qx + ex / d * r; nz = qz + ez / d * r } else if (c.hx - Math.abs(lx) < c.hz - Math.abs(lz)) nx = Math.sign(lx || 1) * (c.hx + r); else nz = Math.sign(lz || 1) * (c.hz + r);
        p.x = c.x + nx * c.c + nz * c.s; p.z = c.z - nx * c.s + nz * c.c } }
    if (this.round) { const d = Math.hypot(p.x, p.z), m = this.BX - r; if (d > m) { p.x *= m / d; p.z *= m / d } } else { p.x = clamp(p.x, r - this.BX, this.BX - r); p.z = clamp(p.z, r - this.BZ, this.BZ - r) }
  }
  // Луч по препятствиям и земле; d — единичный вектор. Возвращает расстояние (или max)
  ray(ox, oy, oz, dx, dy, dz, max) {
    let best = max; const st = ++this.stamp; let cx = Math.floor(ox / HC), cz = Math.floor(oz / HC); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tx = Math.abs(HC / (dx || 1e-9)), tz = Math.abs(HC / (dz || 1e-9)); let mx = Math.abs(((dx > 0 ? (cx + 1) * HC : cx * HC) - ox) / (dx || 1e-9)), mz = Math.abs(((dz > 0 ? (cz + 1) * HC : cz * HC) - oz) / (dz || 1e-9)), t = 0;
    for (let n = 0; n < 40 && t < best; n++) { const l = this.hg.get(cx * 4096 + cz); if (l) for (const i of l) { const c = this.cols[i]; if (c.q === st) continue; c.q = st; const q = this.rayCol(c, ox, oy, oz, dx, dy, dz); if (q < best) best = q } if (mx < mz) { t = mx; mx += tx; cx += sx } else { t = mz; mz += tz; cz += sz } }
    for (let a = 0, s = 1.2; a < best; a += s) { const b = Math.min(best, a + s); if (oy + dy * b < this.h(ox + dx * b, oz + dz * b)) { let lo = a, hi = b; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (oy + dy * m < this.h(ox + dx * m, oz + dz * m)) hi = m; else lo = m } best = Math.min(best, hi); break } }
    return best;
  }
  rayCol(c, ox, oy, oz, dx, dy, dz) {
    const x = ox - c.x, z = oz - c.z; let t0, t1;
    if (!c.t) { const a = dx * dx + dz * dz, b = x * dx + z * dz, q = x * x + z * z - c.r * c.r, D = b * b - a * q; if (D < 0 || a < 1e-9) return 1e9; const s = Math.sqrt(D); t0 = (-b - s) / a; t1 = (-b + s) / a }
    else { const lx = x * c.c - z * c.s, lz = x * c.s + z * c.c, ex = dx * c.c - dz * c.s, ez = dx * c.s + dz * c.c; t0 = -1e9; t1 = 1e9; for (const [o, d, h] of [[lx, ex, c.hx], [lz, ez, c.hz]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) return 1e9; continue } let a = (-h - o) / d, b = (h - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b) } if (t0 > t1) return 1e9 }
    if (Math.abs(dy) > 1e-9) { let a = (c.y0 - oy) / dy, b = (c.y1 - oy) / dy; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b) } else if (oy < c.y0 || oy > c.y1) return 1e9;
    return t0 > t1 || t1 < 0 ? 1e9 : Math.max(0, t0);
  }
  los(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); return l < .1 || this.ray(ax, ay, az, dx / l, dy / l, dz / l, l) >= l - .05 }
  // ───────── навигация ─────────
  nav() {
    const W = this.nw = Math.ceil(this.BX * 2 / NC), H = this.nh = Math.ceil(this.BZ * 2 / NC), B = this.nb = new Uint8Array(W * H), S = [...this.struct.filter(s => s.ty !== 'x').map(s => ({ x: s.x, z: s.z, r: { guard: 1.5, walker: 2.7, core: 2.8, tree: 3.1 }[s.ty] }))];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + .5) * NC - this.BX, z = (j + .5) * NC - this.BZ, y = this.h(x, z); let b = this.round && Math.hypot(x, z) > this.BX - 1 ? 1 : 0; if (!b) for (const k of this.near(x, z)) { const c = this.cols[k]; if (c.y1 < y + .6) continue; const dx = x - c.x, dz = z - c.z, r = .75; if (c.t ? Math.abs(dx * c.c - dz * c.s) < c.hx + r && Math.abs(dx * c.s + dz * c.c) < c.hz + r : Math.hypot(dx, dz) < c.r + r) { b = 1; break } } if (!b) for (const s of S) if (Math.hypot(x - s.x, z - s.z) < s.r + .5) { b = 1; break } B[j * W + i] = b }
    if (this.mode === 'siege') this.flow = this.field([[0, 0]], 5);
  }
  ci(x, z) { return clamp((z + this.BZ) / NC | 0, 0, this.nh - 1) * this.nw + clamp((x + this.BX) / NC | 0, 0, this.nw - 1) }
  cp(i) { return [(i % this.nw + .5) * NC - this.BX, ((i / this.nw | 0) + .5) * NC - this.BZ] }
  // Поле расстояний до цели (для толпы монстров)
  field(goals, r) { const W = this.nw, H = this.nh, D = new Float32Array(W * H).fill(1e9), Q = []; for (let i = 0; i < W * H; i++) { const [x, z] = this.cp(i); if (goals.some(g => Math.hypot(x - g[0], z - g[1]) < r)) { D[i] = 0; Q.push(i) } } for (let a = 0; a < Q.length; a++) { const i = Q[a], x = i % W, z = i / W | 0; for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = Z * W + X; if (this.nb[j]) continue; if (dx && dz && (this.nb[z * W + X] || this.nb[Z * W + x])) continue; const d = D[i] + (dx && dz ? 1.414 : 1); if (d < D[j] - .01) { D[j] = d; Q.push(j) } } } return D }
  flowDir(D, x, z) { const W = this.nw, i = this.ci(x, z), cx = i % W, cz = i / W | 0; let b = D[i], bx = 0, bz = 0; for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= W || Z >= this.nh) continue; const d = D[Z * W + X]; if (d < b) { b = d; bx = dx; bz = dz } } if (!bx && !bz) return null; const px = (cx + bx + .5) * NC - this.BX - x, pz = (cz + bz + .5) * NC - this.BZ - z, l = Math.hypot(px, pz) || 1; return [px / l, pz / l] }
  walk(ax, az, bx, bz) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / .7); for (let i = 1; i < n; i++) if (this.nb[this.ci(ax + (bx - ax) * i / n, az + (bz - az) * i / n)]) return false; return true }
  free(i) { if (!this.nb[i]) return i; const W = this.nw, x = i % W, z = i / W | 0; for (let r = 1; r < 6; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Z = z + dz; if (X >= 0 && Z >= 0 && X < W && Z < this.nh && !this.nb[Z * W + X]) return Z * W + X } return i }
  path(ax, az, bx, bz) {
    if (this.walk(ax, az, bx, bz)) return [[bx, bz]];
    const W = this.nw, N = W * this.nh, s = this.free(this.ci(ax, az)), g = this.free(this.ci(bx, bz)), gx = g % W, gz = g / W | 0;
    if (!this._g) { this._g = new Float32Array(N); this._f = new Float32Array(N); this._p = new Int32Array(N); this._s = new Uint32Array(N); this._n = 0 }
    const G = this._g, FF = this._f, P = this._p, S = this._s, n = ++this._n, hp = [], put = i => { let k = hp.push(i) - 1; while (k) { const q = (k - 1) >> 1; if (FF[hp[q]] <= FF[i]) break; hp[k] = hp[q]; k = q } hp[k] = i }, pop = () => { const r = hp[0], e = hp.pop(); if (hp.length) { let k = 0; for (; ;) { let c = 2 * k + 1; if (c >= hp.length) break; if (c + 1 < hp.length && FF[hp[c + 1]] < FF[hp[c]]) c++; if (FF[hp[c]] >= FF[e]) break; hp[k] = hp[c]; k = c } hp[k] = e } return r }, hh = i => { const dx = Math.abs(i % W - gx), dz = Math.abs((i / W | 0) - gz); return Math.max(dx, dz) + .414 * Math.min(dx, dz) };
    G[s] = 0; FF[s] = hh(s); P[s] = -1; S[s] = n; put(s); let it = 0, ok = 0;
    while (hp.length && it++ < 9000) { const i = pop(); if (i === g) { ok = 1; break } const x = i % W, z = i / W | 0; for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= this.nh) continue; const j = Z * W + X; if (this.nb[j] || (dx && dz && (this.nb[z * W + X] || this.nb[Z * W + x]))) continue; const c = G[i] + (dx && dz ? 1.414 : 1); if (S[j] === n && c >= G[j]) continue; S[j] = n; G[j] = c; FF[j] = c + hh(j); P[j] = i; put(j) } }
    if (!ok) return [[bx, bz]]; const o = []; for (let i = g; i !== -1; i = P[i]) o.push(this.cp(i)); o.reverse(); o.push([bx, bz]);
    const r = []; let k = 0; while (k < o.length - 1) { let j = Math.min(o.length - 1, k + 14); while (j > k + 1 && !this.walk(o[k][0], o[k][1], o[j][0], o[j][1])) j--; r.push(o[j]); k = j } return r;
  }
  // ───────── канатка над линией ─────────
  zipLen(l) { const P = this.zip[l]; let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s }
  zipAt(l, s) { const P = this.zip[l]; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= d || i === P.length - 1) { const t = clamp(s / d, 0, 1), x = lerp(P[i - 1][0], P[i][0], t), z = lerp(P[i - 1][1], P[i][1], t); return { x, z, y: Math.max(this.h(x, z), 0) + 7.2, dx: (P[i][0] - P[i - 1][0]) / d, dz: (P[i][1] - P[i - 1][1]) / d } } s -= d } }
  zipNear(x, z) { if (!this.zip) return null; let b = null; for (let l = 0; l < this.zip.length; l++) { const P = this.zip[l]; let s = 0; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], L = Math.hypot(dx, dz), t = clamp(((x - P[i - 1][0]) * dx + (z - P[i - 1][1]) * dz) / (L * L), 0, 1), d = Math.hypot(x - P[i - 1][0] - dx * t, z - P[i - 1][1] - dz * t); if (!b || d < b.d) b = { d, l, s: s + L * t }; s += L } } return b }
}
