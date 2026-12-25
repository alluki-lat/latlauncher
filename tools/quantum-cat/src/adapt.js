// Подгонка модели под голос игрока: переносим статистику латентов модели в статистику его настоящей записи
// (линейный оптимальный перенос между гауссианами). Меряли на живых записях: похожесть 0,60 → 0,72–0,75.
const N = 192;
export function stats(L) { // L — список {d: Float32Array[192*T], T}
  let n = 0; const m = new Float64Array(N), C = new Float64Array(N * N); for (const { d, T } of L) { n += T; for (let c = 0; c < N; c++) { let s = 0; for (let t = 0; t < T; t++) s += d[c * T + t]; m[c] += s; } } for (let c = 0; c < N; c++) m[c] /= n;
  for (const { d, T } of L) for (let a = 0; a < N; a++) for (let b = a; b < N; b++) { let s = 0; const A = a * T, B = b * T, ma = m[a], mb = m[b]; for (let t = 0; t < T; t++) s += (d[A + t] - ma) * (d[B + t] - mb); C[a * N + b] += s; }
  for (let a = 0; a < N; a++) for (let b = a; b < N; b++) { const v = C[a * N + b] / (n - 1) * (a === b ? 1 : .95); C[a * N + b] = C[b * N + a] = v; } return { m, C, n };
}
function eig(A) { // симметричная матрица, метод Якоби
  const a = Float64Array.from(A), v = new Float64Array(N * N); for (let i = 0; i < N; i++) v[i * N + i] = 1; let tr = 0; for (let i = 0; i < N; i++) tr += Math.abs(a[i * N + i]); const eps = 1e-9 * tr / N;
  for (let s = 0; s < 14; s++) { let off = 0; for (let p = 0; p < N - 1; p++) for (let q = p + 1; q < N; q++) { const g = a[p * N + q]; off = Math.max(off, Math.abs(g)); if (Math.abs(g) < eps) continue; const th = (a[q * N + q] - a[p * N + p]) / (2 * g), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), z = t * c; for (let k = 0; k < N; k++) { const x = a[k * N + p], y = a[k * N + q]; a[k * N + p] = c * x - z * y; a[k * N + q] = z * x + c * y; } const P = p * N, Q = q * N; for (let k = 0; k < N; k++) { const x = a[P + k], y = a[Q + k]; a[P + k] = c * x - z * y; a[Q + k] = z * x + c * y; const e = v[P + k], f = v[Q + k]; v[P + k] = c * e - z * f; v[Q + k] = z * e + c * f; } } if (off < eps * 4) break; }
  const w = new Float64Array(N); for (let i = 0; i < N; i++) w[i] = Math.max(a[i * N + i], 1e-6); return { w, v }; // строки v — собственные векторы
}
const pow = ({ w, v }, p) => { const o = new Float64Array(N * N); for (let k = 0; k < N; k++) { const g = Math.pow(w[k], p); for (let i = 0; i < N; i++) { const x = v[k * N + i] * g; if (x) for (let j = 0; j < N; j++) o[i * N + j] += x * v[k * N + j]; } } return o; };
const mul = (A, B) => { const o = new Float64Array(N * N); for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const x = A[i * N + k]; for (let j = 0; j < N; j++) o[i * N + j] += x * B[k * N + j]; } return o; };
export function transport(Cs, Ct) { const e = eig(Cs), a = pow(e, .5), ia = pow(e, -.5), m = mul(mul(a, Ct), a); for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) m[i * N + j] = m[j * N + i] = (m[i * N + j] + m[j * N + i]) / 2; return Float32Array.from(mul(mul(ia, pow(eig(m), .5)), ia)); }
export function apply(z, T, W, mc, mu, l) { const o = new Float32Array(z.length), x = new Float32Array(N); for (let t = 0; t < T; t++) { for (let c = 0; c < N; c++) x[c] = z[c * T + t] - mc[c]; for (let c = 0; c < N; c++) { let s = 0; const r = c * N; for (let k = 0; k < N; k++) s += W[r + k] * x[k]; o[c * T + t] = (1 - l) * z[c * T + t] + l * (s + mu[c]); } } return o; }
