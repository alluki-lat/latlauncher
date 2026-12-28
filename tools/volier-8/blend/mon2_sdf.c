// Объект 8: объёмные формы (SDF) — тело, лицо-пасть, рука, нога. gcc -O3 -march=native -ffast-math -fopenmp
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct { float x, y, z; } v3;
static inline v3 V(float x, float y, float z) { v3 a = {x, y, z}; return a; }
static inline v3 sub(v3 a, v3 b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline float dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(v3 a) { return sqrtf(dot(a, a)); }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static inline float smin(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0) / k; return fminf(a, b) - h * h * h * k / 6; }
static inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }
static inline float ell(v3 p, v3 c, v3 r) { p = sub(p, c); v3 a = V(p.x / r.x, p.y / r.y, p.z / r.z), b = V(a.x / r.x, a.y / r.y, a.z / r.z); float k = len(a), q = len(b); return q < 1e-6f ? -fminf(r.x, fminf(r.y, r.z)) : k * (k - 1) / q; }
static inline float cap(v3 p, v3 a, v3 b, float r1, float r2) { v3 pa = sub(p, a), ba = sub(b, a); float h = cl(dot(pa, ba) / dot(ba, ba), 0, 1); return len(V(pa.x - ba.x * h, pa.y - ba.y * h, pa.z - ba.z * h)) - (r1 + (r2 - r1) * h); }
static inline float sph(v3 p, v3 c, float r) { return len(sub(p, c)) - r; }
static inline float hs(int x, int y, int z) { unsigned h = (unsigned)x * 374761393u + (unsigned)y * 668265263u + (unsigned)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 65535.f * 2 - 1; }
static float vn(float x, float y, float z) { int i = floorf(x), j = floorf(y), k = floorf(z); float u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); float r = 0; for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) for (int c = 0; c < 2; c++) r += hs(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); return r; }
static float fbm(v3 p, float s, int o) { float a = .5, r = 0; for (int i = 0; i < o; i++) { r += a * vn(p.x * s, p.y * s, p.z * s); s *= 2.03f; a *= .5f; } return r; }
static float ridge(v3 p, float s, int o) { float a = .5, r = 0; for (int i = 0; i < o; i++) { r += a * (1 - 2 * fabsf(vn(p.x * s, p.y * s, p.z * s))); s *= 2.1f; a *= .5f; } return r; }


static inline float tri(float x) { x = x - floorf(x); return x < .5f ? x * 2 : 2 - x * 2; }
// тело: рёбра, хребет, шея-хобот, брюхо в пластинах
static float body(v3 q) {
  float asym = .012f * vn(q.x * 3 + 7, q.y * 3, q.z * 3); v3 p = V(fabsf(q.x + asym), q.y, q.z);
  float th = ell(p, V(0, -.30, .0), V(.345, .62, .225)); th = smin(th, ell(p, V(0, -.62, .02), V(.30, .30, .23)), .12);
  // рёбра и впадины
  float yb = p.y + .24f * p.x - .14f * p.z, rb = (yb + .80f) / .150f, rk = rb - floorf(rb) - .5f, sd = ss(.10, .24, p.x) * ss(-.86, -.70, p.y) * (1 - ss(-.02, .12, p.y)); th += sd * (.020f - .042f * expf(-rk * rk * 34));
  th = smin(th, cap(p, V(0, -.90, -.04), V(0, -.28, -.21), .085, .055), .08); // грудина
  th = smax(th, -ell(p, V(0, .02, -.27), V(.20, .26, .10)), .10); // впалый живот
  float ys[4] = {-.74, -.47, -.18, .10};
  for (int i = 0; i < 4; i++) { th = smin(th, cap(p, V(.24, ys[i] * .92f, -.03), V(.52, ys[i] * 1.06f, -.02), .125, .104), .07); th = smin(th, cap(p, V(.12, ys[i] * .9f, .16), V(.47, ys[i] * 1.04f, .05), .036, .05), .05); }
  th = smin(th, ell(V(p.x, p.y, p.z + .28f * p.x), V(.20, -.50, .27), V(.13, .23, .040)), .045); // лопатки
  th = smin(th, cap(p, V(.09, -.70, .02), V(.245, -.865, -.010), .105, .058), .11); th = smin(th, cap(p, V(.045, -.90, .075), V(.255, -.880, .022), .026, .024), .045); th = smin(th, ell(p, V(.275, -.855, .0), V(.085, .058, .070)), .06); // плечи рук и ключицы
  float sp = 9; for (int i = 0; i < 9; i++) { float y = -.80f + i * .150f, h = .10f + .035f * sinf(i * 1.9f) + (i > 1 && i < 7 ? .03f : 0); sp = fminf(sp, cap(p, V(0, y, .17 + .02f * (i < 7)), V(0, y + .075f, .20f + h), .044, .010)); } th = smin(th, sp, .035);
  float ab = ell(p, V(0, 1.24, .24), V(.55, .88, .47)); ab = smin(ab, ell(p, V(.2, .74, .36), V(.3, .34, .26)), .22); ab = smin(ab, cap(p, V(0, 1.85, .2), V(0, 2.42, .00), .24, .030), .22);
  float top = ss(.12, .5, p.z - .10f * p.x), yy = (p.y - .42f) / .27f, sw = yy - floorf(yy); ab -= top * .06f * (sw * sw) * ss(.3, .6, p.y) * (1 - ss(1.95, 2.2, p.y)) - .008f * top; ab += top * .035f * ss(.93, 1, sw);
  float side = (1 - ss(.2, .45, p.z)) * ss(.12, .36, p.x) * ss(.5, .75, p.y) * (1 - ss(1.75, 2.05, p.y)); ab += side * .022f * (powf(fabsf(sinf(p.y * 21.f - p.z * 5)), 3) - .4f);
  // пузыри под брюхом
  { float s = 7.5f; v3 g = V(q.x * s, q.y * s, q.z * s); int ix = floorf(g.x), iy = floorf(g.y), iz = floorf(g.z); float m = 9; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) { v3 o = V(ix + a + .5f + .42f * hs(ix + a, iy + b, iz + c), iy + b + .5f + .42f * hs(ix + a + 57, iy + b, iz + c), iz + c + .5f + .42f * hs(ix + a, iy + b + 91, iz + c)); m = fminf(m, len(sub(g, o))); } float bl = (1 - ss(.05, .28, p.z)) * ss(.7, .95, p.y) * (1 - ss(1.75, 2.0, p.y)); ab -= bl * .050f * (1 - ss(.15, .62, m)); }
  float d = smin(smin(th, cap(p, V(0, .12, .04), V(0, .55, .1), .135, .165), .1), ab, .08);
  // шея: позвонки, жилы, гортань
  v3 N[5] = {V(0, -.76, .05), V(0, -1.02, .185), V(0, -1.25, .355), V(0, -1.40, .468), V(0, -1.435, .497)}; float R[5] = {.150, .100, .082, .080, .078}, nk = 9, sl = 0, sb = 0;
  for (int i = 0; i < 4; i++) { v3 a = N[i], b = N[i + 1], pa = sub(p, a), ba = sub(b, a); float L = len(ba), h = cl(dot(pa, ba) / dot(ba, ba), 0, 1), e = len(V(pa.x - ba.x * h, pa.y - ba.y * h, pa.z - ba.z * h)) - (R[i] + (R[i + 1] - R[i]) * h); if (e < nk) { sb = sl + L * h; } nk = smin(nk, e, .05); sl += L; }
  float ry = (p.z - (.05f - (p.y + .76f) * .66f)); nk -= ss(-.02, .07, ry) * .022f * powf(.5f + .5f * cosf(sb * 74), 2) * ss(.06, .16, sb); nk += .010f * ss(-.02, .07, ry) * ss(.05, .12, sb);
  for (int i = 0; i < 9; i++) { float t = (i + .8f) / 9.6f; int s = t * 3.2f; if (s > 3) s = 3; float f = t * 3.2f - s; v3 a = N[s], b = N[s + 1], c = V(0, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f); float r = R[s] + (R[s + 1] - R[s]) * f; nk = smin(nk, cap(p, V(0, c.y - .45f * r, c.z + .75f * r), V(0, c.y + .015f, c.z + r + .055f - .02f * t), .022, .006), .022); }
  nk = smin(nk, cap(p, V(.105, -.80, -.03), V(.072, -1.12, .16), .026, .020), .03); nk = smin(nk, cap(p, V(.072, -1.12, .16), V(.066, -1.42, .44), .020, .018), .03);
  float tr = cap(p, V(0, -.90, -.03), V(0, -1.40, .400), .052, .040); tr -= .006f * cosf(sb * 120); nk = smin(nk, tr, .035); d = smin(d, nk, .08);
  d += .012f * fbm(q, 5, 3) + .0075f * ridge(q, 13, 4) * (.4f + .6f * ss(-.9, -.6, p.y)) + .003f * fbm(q, 48, 2); return d; }
// ── лицо: целая голова, потом разрез на четыре лепестка и затылок с глоткой ──
static float face(v3 q) {
  v3 p = V(fabsf(q.x + .004f * vn(q.x * 6 + 3, q.y * 6, q.z * 6)), q.y, q.z);
  float o = ell(p, V(0, -1.60, .685), V(.196, .235, .215)); o = smin(o, ell(p, V(0, -1.46, .725), V(.145, .240, .145)), .12); o = smin(o, ell(p, V(0, -1.69, .54), V(.168, .158, .258)), .08); o = smin(o, ell(p, V(0, -1.745, .318), V(.084, .080, .072)), .07);
  o = smin(o, ell(p, V(.122, -1.768, .548), V(.056, .052, .032)), .045); o = smin(o, cap(p, V(.026, -1.838, .716), V(.150, -1.768, .690), .026, .020), .045); o = smin(o, cap(p, V(0, -1.838, .67), V(0, -1.866, .565), .013, .020), .035);
  o = smax(o, -ell(p, V(.084, -1.880, .634), V(.063, .108, .052)), .018); o = smax(o, -ell(p, V(.160, -1.812, .462), V(.040, .070, .062)), .05); o = smax(o, -ell(p, V(.212, -1.665, .640), V(.045, .10, .07)), .05); o = smax(o, -cap(p, V(.013, -1.892, .550), V(.026, -1.872, .520), .0100, .007), .008);
  float zs = .428f + 2.9f * p.x * p.x, mz = p.z - zs, fr = ss(-1.66, -1.72, p.y); o += .0026f * sinf(p.x * 230 + 2 * vn(p.x * 30, 0, p.z * 30)) * expf(-mz * mz * 900) * fr; // сухие губы
  float er = len(V((p.x - .083f), 0, (p.z - .632f))), an = atan2f(p.z - .632f, p.x - .083f); o += .0022f * sinf(an * 17 + 3 * vn(p.x * 22, 0, p.z * 22)) * expf(-(er - .072f) * (er - .072f) * 1400) * fr; // морщины у глаз
  float cr = ridge(V(q.x * 1.1f, q.y * .8f, q.z), 6.5, 2); o += .0055f * ss(.80, .90, cr) + .0020f * fbm(q, 22, 3) + .0010f * fbm(q, 90, 2); return o; }
static inline float cavity(v3 p) { return ell(p, V(0, -1.705, .530), V(.117, .108, .200)); }
#define YC -1.655f
static float petal(v3 q, int up) {
  float o = face(q), in = cavity(q) + .006f * ridge(q, 24, 3) + .004f * sinf(q.z * 160 + q.x * 60); float d = smax(o, -in, .012f); d = smax(d, q.y - YC - .012f * (up ? 1 : -1), .008f);
  float w1 = q.z / .031f + .55f * vn(q.z * 17, 3, 1), w2 = q.x / .024f + .5f * vn(q.x * 25, 5, 2 + up); float sx = .0022f + .0095f * powf(tri(w1), 1.4f) * (.62f + .5f * vn(q.z * 11, 9, 4)), zs = .428f + 2.9f * q.x * q.x + .004f * vn(q.x * 30, 1, 7), g = .0018f + .0085f * powf(tri(w2), 1.3f) * (.7f + .4f * vn(q.x * 20, 2, up)); d = smax(d, sx - q.x, .004f); d = smax(d, up ? zs + g - q.z : q.z - zs + g, .004f); return d; }
static float skull(v3 q) {
  v3 p = V(fabsf(q.x), q.y, q.z); float o = face(q), in = cavity(q); float r = .088f + .0075f * sinf(q.y * 110) + .006f * vn(q.x * 20, q.y * 20, q.z * 20), t = cl((q.y + 1.66f) / .24f, 0, 1); float tun = len(V(q.x, 0, q.z - .515f + .03f * t)) - r * (1 - .62f * t); if (q.y > -1.512f) tun = 9; if (q.y < -1.70f) tun = fmaxf(tun, -1.70f - q.y); float d = smax(o, -in, .012f); d = smax(d, -tun, .02f); d = smax(d, YC - q.y, .008f);
  float e = sqrtf(p.x * p.x / (.137f * .137f) + (p.z - .535f) * (p.z - .535f) / (.215f * .215f)), rim = sqrtf(powf((e - 1) * .16f, 2) + powf(q.y - YC - .004f, 2)) - .021f - .005f * sinf(atan2f(p.z - .535f, p.x) * 26); d = smin(d, rim, .02f); return d; }
// ── рука: плечо, локоть, кисть с пятью пальцами ──
static const float FY[4] = {-.051, -.0175, .0165, .048}, FL[4] = {.150, .168, .170, .148}, FM[4] = {.160, .182, .180, .152};
static float arm(v3 p) {
  float th = atan2f(p.y, p.z), d = cap(p, V(-.04, 0, 0), V(.78, 0, 0), .056, .034); d = smin(d, ell(p, V(.24, .004, .012), V(.24, .046, .056)), .05); d = smin(d, ell(p, V(.52, 0, -.012), V(.18, .036, .040)), .04);
  float k = sph(p, V(.78, 0, 0), .047); k = smin(k, cap(p, V(.78, .036, 0), V(.78, -.036, 0), .034, .034), .02); k = smin(k, cap(p, V(.772, 0, .018), V(.728, 0, .062), .027, .013), .03); d = smin(d, k, .025);
  float f = cap(p, V(.78, 0, 0), V(1.60, 0, 0), .040, .022); f = smin(f, ell(p, V(.99, 0, .006), V(.21, .038, .046)), .04); f = smin(f, cap(p, V(.86, .020, .012), V(1.58, .016, .008), .018, .013), .015); f = smin(f, cap(p, V(.86, -.020, -.006), V(1.58, -.016, -.006), .017, .013), .015); d = smin(d, f, .02);
  d = smin(d, sph(p, V(1.61, 0, 0), .029), .02); float h = ell(p, V(1.715, -.002, .002), V(.118, .060, .021)); h = smin(h, ell(p, V(1.67, -.040, -.012), V(.05, .030, .022)), .02);
  for (int i = 0; i < 4; i++) { float y = FY[i], sy = y * 1.25f, L = FL[i], M = FM[i]; v3 a = V(1.805, y, 0), b = V(1.805f + L, y + sy * L, 0), c = V(1.805f + L + M, y + sy * (L + M), -.004); float g = cap(p, a, b, .0145, .0112); g = smin(g, sph(p, b, .0142), .006); g = smin(g, cap(p, b, c, .0112, .0078), .004); g = smin(g, cap(p, c, V(c.x + .030f, c.y + sy * .03f, -.006), .0082, .0060), .004); g = smin(g, cap(p, V(c.x + .030f, c.y + sy * .03f, -.006), V(c.x + .085f, c.y + sy * .085f, -.030), .0058, .0012), .004); h = smin(h, smin(g, sph(p, a, .0170), .010), .014); h = smin(h, cap(p, V(1.64, y * .55f, .016), V(1.80, y, .014), .005, .005), .012); }
  { v3 a = V(1.665, -.056, -.008), b = V(1.665f + .070f, -.056f - .084f, -.016), c = V(b.x + .084f, b.y - .072f, -.020); float g = cap(p, a, b, .0165, .0120); g = smin(g, sph(p, b, .0145), .006); g = smin(g, cap(p, b, c, .0118, .0080), .004); g = smin(g, cap(p, c, V(c.x + .055f, c.y - .038f, -.040), .0068, .0012), .004); h = smin(h, g, .016); }
  d = smin(d, h, .018); float ha = ss(1.60, 1.72, p.x); d += (.0045f * ridge(V(p.x * .4f, p.y, p.z), 26, 3) + .003f * fbm(p, 20, 3) + .0026f * cosf(th * 6) * (1 - ha)) * (1 - .72f * ha) + .0012f * fbm(p, 95, 2); return d; }
static float leg(v3 p) {
  float th = atan2f(p.y, p.z), d = cap(p, V(-.03, 0, 0), V(1.22, 0, 0), .088, .062); d = smin(d, ell(p, V(.36, 0, .022), V(.42, .085, .115)), .06); d = smin(d, ell(p, V(.95, 0, -.02), V(.3, .06, .075)), .05);
  float fl = .5f + .5f * cosf(th * 5); d += .006f * fl * ss(.05, .2, p.x) * (1 - ss(1.1, 1.2, p.x));
  float k = sph(p, V(1.25, 0, 0), .084); k = smin(k, cap(p, V(1.25, .05, .02), V(1.25, -.05, .02), .062, .062), .03); d = smin(d, k, .025); d = smax(d, -(len(V((p.x - 1.165f) * 1.2f, 0, len(V(0, p.y, p.z)) - .088f)) - .014f), .02);
  float t = cap(p, V(1.25, 0, 0), V(2.48, 0, 0), .058, .040); t = smin(t, ell(p, V(1.62, 0, .012), V(.34, .056, .078)), .05); t += .004f * (.5f + .5f * cosf(th * 6 + .5f)) * ss(1.35, 1.45, p.x) * (1 - ss(2.35, 2.45, p.x)); d = smin(d, t, .02); d = smax(d, -(len(V((p.x - 1.335f) * 1.2f, 0, len(V(0, p.y, p.z)) - .076f)) - .012f), .018);
  float k2 = sph(p, V(2.5, 0, 0), .056); d = smin(d, k2, .02); d = smax(d, -(len(V((p.x - 2.435f) * 1.2f, 0, len(V(0, p.y, p.z)) - .06f)) - .010f), .014);
  float u = cap(p, V(2.5, 0, 0), V(3.36, 0, .0), .042, .027); u += .0025f * cosf(p.x * 70) * ss(2.62, 2.7, p.x) * (1 - ss(3.2, 3.3, p.x)); d = smin(d, u, .015);
  float x = cl((p.x - 3.28f) / .56f, 0, 1), cz = .02f * sinf(x * 3.14f) - .075f * x * x, h = .043f * (1 - x) * (1 + .5f * sinf(x * 3)) + .002f, w = .017f * (1 - x * .9f) + .001f; float ex = p.x < 3.28f ? 3.28f - p.x : p.x > 3.84f ? p.x - 3.84f : 0; v3 e = V(ex, p.y, p.z - cz); float r = sqrtf((e.y / w) * (e.y / w) + (e.z / h) * (e.z / h)), bl = sqrtf(powf((r - 1) * w, 2) * (r > 1 ? 1 : 1) + ex * ex) * (r > 1 || ex > 0 ? 1 : -1); d = smin(d, bl, .012);
  d += (.006f * ridge(V(p.x * .45f, p.y, p.z), 17, 3) + .0035f * ridge(p, 24, 3) + .003f * fbm(p, 55, 3) + .008f * fbm(p, 6, 2)) * (1 - ss(3.2, 3.4, p.x) * .8f); return d; }
int main(int c, char **v) { // имя x0 y0 z0 nx ny nz h файл
  float x0 = atof(v[2]), y0 = atof(v[3]), z0 = atof(v[4]), h = atof(v[8]); int nx = atoi(v[5]), ny = atoi(v[6]), nz = atoi(v[7]); float *g = malloc(sizeof(float) * (size_t)nx * ny * nz); int m = v[1][0];
#pragma omp parallel for schedule(dynamic)
  for (int i = 0; i < nx; i++) for (int j = 0; j < ny; j++) for (int k = 0; k < nz; k++) { v3 p = V(x0 + i * h, y0 + j * h, z0 + k * h); g[((size_t)i * ny + j) * nz + k] = m == 'b' ? body(p) : m == 'u' ? petal(p, 1) : m == 'd' ? petal(p, 0) : m == 's' ? skull(p) : m == 'a' ? arm(p) : leg(p); }
  FILE *f = fopen(v[9], "wb"); fwrite(g, 4, (size_t)nx * ny * nz, f); fclose(f); return 0; }
