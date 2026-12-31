// Project Greenhouse — конструктор моделей: простые тела складываются в одну сетку с цветом, свечением и номером детали.
// По номеру детали постобработка проводит линию между частями, поэтому каждая add() получает свой номер.
import { T, C3 } from './gfx.js?v=2';
import { rng } from './planet.js?v=2';
const M = new T.Matrix4, Q = new T.Quaternion, E = new T.Euler, S = new T.Vector3, P = new T.Vector3, N3 = new T.Matrix3, v = new T.Vector3;
/** матрица: положение, поворот (радианы), масштаб */
export const tr = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
let ID = 1;
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; this.st = [new T.Matrix4] }
  push(m) { this.st.push(this.st[this.st.length - 1].clone().multiply(m)); return this } pop() { this.st.pop(); return this }
  /** g — геометрия three, col — цвет, m — матрица, o: em свечение 0..1, flat гранями, id общий номер, fn(позиция, цвет) — правка вершины */
  add(g, col, m, o = {}) {
    if (o.flat && g.index) g = g.toNonIndexed(); if (o.flat) g.computeVertexNormals(); M.copy(this.st[this.st.length - 1]); if (m) M.multiply(m); N3.getNormalMatrix(M); const a = g.attributes.position, n = g.attributes.normal, b = this.p.length / 3, c = C3(col), id = o.id ?? (ID = ID % 250 + 1), c2 = o.top ? C3(o.top) : null; let y0 = 1e9, y1 = -1e9; if (c2) for (let i = 0; i < a.count; i++) { const y = a.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    const w = new T.Color; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); w.copy(c); if (c2) w.lerp(c2, (v.y - y0) / (y1 - y0 || 1)); if (o.fn) o.fn(v, w, i); v.applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(w.r, w.g, w.b, o.em || 0); this.k.push(id) }
    const f = (M.determinant() < 0) !== !!o.inv; if (o.inv) for (let i = this.n.length - a.count * 3; i < this.n.length; i++) this.n[i] *= -1; if (g.index) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) f ? this.i.push(b + x[i], b + x[i + 2], b + x[i + 1]) : this.i.push(b + x[i], b + x[i + 1], b + x[i + 2]) } else for (let i = 0; i < a.count; i += 3) f ? this.i.push(b + i, b + i + 2, b + i + 1) : this.i.push(b + i, b + i + 1, b + i + 2); return this
  }
  box(w, h, d, c, m, o) { return this.add(new T.BoxGeometry(w, h, d), c, m, o) }
  /** коробка со скошенными рёбрами */
  cbox(w, h, d, b, c, m, o) { const s = new T.Shape, x = w / 2, y = h / 2; s.moveTo(-x + b, -y); s.lineTo(x - b, -y); s.lineTo(x, -y + b); s.lineTo(x, y - b); s.lineTo(x - b, y); s.lineTo(-x + b, y); s.lineTo(-x, y - b); s.lineTo(-x, -y + b); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b * .8, bevelOffset: -b * .8, bevelSegments: 1 }); g.translate(0, 0, -d / 2 + b); return this.add(g, c, m, o) }
  /** мягкая коробка: углы скруглены */
  rbox(w, h, d, r, c, m, o) { const g = new T.BoxGeometry(w, h, d, 6, 6, 6), a = g.attributes.position, n = g.attributes.normal, x = w / 2 - r, y = h / 2 - r, z = d / 2 - r, k = (q, l) => Math.max(-l, Math.min(l, q)); for (let i = 0; i < a.count; i++) { const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i), cx = k(X, x), cy = k(Y, y), cz = k(Z, z); v.set(X - cx, Y - cy, Z - cz); const l = v.length() || 1; v.multiplyScalar(1 / l); a.setXYZ(i, cx + v.x * r, cy + v.y * r, cz + v.z * r); n.setXYZ(i, v.x, v.y, v.z) } return this.add(g, c, m, o) }
  cyl(r1, r2, h, c, m, o = {}) { return this.add(new T.CylinderGeometry(r1, r2, h, o.s || 14, 1, !!o.open), c, m, o) }
  cone(r, h, c, m, o = {}) { return this.add(new T.ConeGeometry(r, h, o.s || 12), c, m, o) }
  sph(r, c, m, o = {}) { return this.add(new T.SphereGeometry(r, o.s || 16, o.h || 11, 0, Math.PI * 2, o.a || 0, o.b || Math.PI), c, m, o) }
  ico(r, d, c, m, o) { return this.add(new T.IcosahedronGeometry(r, d), c, m, o) }
  cap(r, l, c, m, o = {}) { return this.add(new T.CapsuleGeometry(r, l, 4, o.s || 10), c, m, o) }
  tor(r, t, c, m, o = {}) { return this.add(new T.TorusGeometry(r, t, o.t || 7, o.s || 22, o.a || Math.PI * 2), c, m, o) }
  lathe(pts, c, m, o = {}) { return this.add(new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), o.s || 16), c, m, o) }
  tube(pts, r, c, m, o = {}) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q)), !!o.loop), o.n || pts.length * 4, r, o.s || 7, !!o.loop), c, m, o) }
  build() {
    const g = new T.BufferGeometry, n = this.p.length / 3; g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); const nn = new Int8Array(n * 4), cc = new Uint8Array(n * 4), kk = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) nn[i * 4 + j] = Math.round(this.n[i * 3 + j] * 127); for (let j = 0; j < 4; j++) cc[i * 4 + j] = Math.round(Math.max(0, Math.min(1, this.c[i * 4 + j])) * 255); kk[i * 4] = this.k[i] }
    g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(nn, 4), 3, 0, true)); g.setAttribute('aC', new T.BufferAttribute(cc, 4, true)); g.setAttribute('aI', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(kk, 4), 1, 0, true)); g.setIndex(n < 65536 ? new T.BufferAttribute(new Uint16Array(this.i), 1) : new T.BufferAttribute(new Uint32Array(this.i), 1)); g.computeBoundingSphere(); return g
  }
}
/** камень: икосаэдр, сдвинутый по нескольким случайным плоскостям-срезам. Крупные грани хорошо ловят тушь */
export function rock(r, seed, o = {}) {
  const q = rng(seed), g = new T.IcosahedronGeometry(r, o.d ?? 3), a = g.attributes.position, cut = []; for (let i = 0; i < (o.cuts ?? 9); i++) { const z = q() * 2 - 1, t = q() * 6.283, s = Math.sqrt(1 - z * z); cut.push([s * Math.cos(t), z, s * Math.sin(t), r * (.62 + q() * .3)]) } const sx = o.sx || 1, sy = o.sy || .8, sz = o.sz || 1;
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); for (const c of cut) { const d = v.x * c[0] + v.y * c[1] + v.z * c[2]; if (d > c[3]) { v.x -= c[0] * (d - c[3]); v.y -= c[1] * (d - c[3]); v.z -= c[2] * (d - c[3]) } } a.setXYZ(i, v.x * sx, v.y * sy, v.z * sz) } g.computeVertexNormals(); return smooth(g, .55)
}
/** нормали: сгладить пологие рёбра, оставить острые (порог — косинус угла) */
export function smooth(g, th = .5) {
  if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); const a = g.attributes.position, n = g.attributes.normal, m = new Map, k = i => Math.round(a.getX(i) * 500) + ',' + Math.round(a.getY(i) * 500) + ',' + Math.round(a.getZ(i) * 500); for (let i = 0; i < a.count; i++) { const q = k(i), l = m.get(q); l ? l.push(i) : m.set(q, [i]) } const o = new Float32Array(a.count * 3);
  for (const l of m.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j) > th) { x += n.getX(j); y += n.getY(j); z += n.getZ(j) } const s = Math.hypot(x, y, z) || 1; o[i * 3] = x / s; o[i * 3 + 1] = y / s; o[i * 3 + 2] = z / s } g.setAttribute('normal', new T.BufferAttribute(o, 3)); return g
}
/** гранёный кристалл */
export function crystal(r, h, seed, s = 6) { const q = rng(seed), g = new T.CylinderGeometry(r * .82, r, h * .72, s, 1), t = new T.ConeGeometry(r * .82, h * .28, s, 1); g.translate(0, h * .36, 0); t.translate(0, h * .86, 0); const k = new Float32Array([...g.toNonIndexed().attributes.position.array, ...t.toNonIndexed().attributes.position.array]), b = new T.BufferGeometry; const ox = (q() - .5) * r * .9, oz = (q() - .5) * r * .9; for (let i = 0; i < k.length; i += 3) { const u = Math.max(0, k[i + 1] / h - .7) / .3; k[i] += ox * u; k[i + 2] += oz * u } b.setAttribute('position', new T.BufferAttribute(k, 3)); b.computeVertexNormals(); return b }
