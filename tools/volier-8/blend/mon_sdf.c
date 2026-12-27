// Объект 8: объёмные формы (SDF) — тело, жвало, нога. gcc -O3 -march=native -ffast-math -fopenmp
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

static float body(v3 q) {
  float asym = .012f * vn(q.x * 3 + 7, q.y * 3, q.z * 3); v3 p = V(fabsf(q.x + asym), q.y, q.z);
  float th = ell(p, V(0, -.32, 0), V(.44, .58, .25)); th = smin(th, cap(p, V(0, -.72, .17), V(0, .12, .20), .12, .1), .16); th = smin(th, ell(p, V(0, -.3, -.15), V(.28, .48, .15)), .1);
  float ys[4] = {-.74, -.47, -.18, .10};
  for (int i = 0; i < 4; i++) { th = smin(th, cap(p, V(.26, ys[i] * .92f, -.03), V(.52, ys[i] * 1.06f, -.02), .145, .112), .075); th = smax(th, -cap(p, V(.05, -.2f + ys[i] * .3f, .325), V(.40, ys[i] * .95f + .12f, .15), .02, .028), .05); }
  th = smax(th, -cap(p, V(0, -.3, .335), V(0, -.06, .345), .032, .02), .05);
  float ab = ell(p, V(0, 1.24, .24), V(.56, .88, .47)); ab = smin(ab, ell(p, V(.2, .74, .36), V(.3, .34, .26)), .22); ab = smin(ab, cap(p, V(0, 1.9, .2), V(0, 2.32, .02), .22, .05), .22);
  float top = ss(.12, .5, p.z - .10f * p.x), yy = (p.y - .42f) / .27f, sw = yy - floorf(yy); ab -= top * .06f * (sw * sw) * ss(.3, .6, p.y) * (1 - ss(1.95, 2.2, p.y)) - .008f * top; ab += top * .035f * ss(.93, 1, sw);
  float side = (1 - ss(.2, .45, p.z)) * ss(.15, .4, p.x) * ss(.55, .8, p.y) * (1 - ss(1.7, 2, p.y)); ab += side * .022f * (powf(fabsf(sinf(p.y * 21.f - p.z * 5)), 3) - .4f);
  float d = smin(smin(th, cap(p, V(0, .15, .02), V(0, .55, .1), .15, .17), .1), ab, .08);
  float nk = cap(p, V(0, -.78, .02), V(0, -1.12, .10), .2, .15); nk = smin(nk, cap(p, V(.085, -1.12, -.03), V(.2, -.72, -.09), .03, .045), .04); nk = smin(nk, cap(p, V(.06, -1.14, .27), V(.12, -.75, .19), .028, .04), .04); d = smin(d, nk, .1);
  float sk = ell(p, V(0, -1.20, .215), V(.20, .34, .175)); sk = smin(sk, ell(p, V(0, -1.41, .10), V(.145, .175, .17)), .09); sk = smin(sk, cap(p, V(.028, -1.555, .222), V(.178, -1.40, .252), .03, .03), .035); sk = smin(sk, cap(p, V(.085, -1.52, .058), V(.175, -1.22, .07), .03, .02), .055); sk = smin(sk, cap(p, V(0, -1.545, -.012), V(0, -1.36, -.04), .07, .095), .05);
  sk = smax(sk, -cap(p, V(.0, -1.30, .415), V(0, -1.0, .41), .02, .02), .04); // шов черепа
  sk = smax(sk, -ell(p, V(.215, -1.27, .13), V(.05, .1, .06)), .05); // виски
  float E[5][4] = {{.072, -1.575, .15, .052}, {.152, -1.49, .155, .037}, {.052, -1.55, .283, .025}, {.122, -1.475, .315, .028}, {.186, -1.365, .24, .025}};
  for (int i = 0; i < 5; i++) sk = smax(sk, -sph(p, V(E[i][0], E[i][1], E[i][2]), E[i][3]), .03);
  sk = smax(sk, -cap(p, V(.016, -1.615, .055), V(.02, -1.575, .09), .012, .008), .014); sk = smax(sk, -ell(p, V(0, -1.52, -.10), V(.092, .16, .062)), .025);
  float cr = ridge(V(p.x * 1.3f, p.y, p.z * 1.2f), 9, 3); sk += .0045f * ss(.62, .8, cr) + .004f * fbm(p, 26, 3);
  d = smin(d, sk, .045);
  float fl = 1 - ss(-1.05, -1.2, p.y); d += (.012f * fbm(q, 5, 3) + .0075f * ridge(q, 13, 4) + .003f * fbm(q, 48, 2)) * (.35f + .65f * fl); return d; }
static float mandible(v3 q) {
  float d = cap(q, V(.10, -1.40, -.05), V(.15, -1.555, -.16), .058, .056); d = smin(d, cap(q, V(.15, -1.555, -.16), V(.128, -1.655, -.31), .054, .034), .05); d = smin(d, cap(q, V(.128, -1.655, -.31), V(.085, -1.69, -.42), .032, .019), .03); d = smin(d, cap(q, V(.085, -1.69, -.42), V(.03, -1.675, -.515), .018, .003), .012);
  d += .004f * ridge(q, 22, 3) + .003f * fbm(q, 60, 2) + .006f * cosf(q.z * 95) * ss(-.12, -.2, q.z) * ss(-.42, -.3, q.z); return d; }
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
  for (int i = 0; i < nx; i++) for (int j = 0; j < ny; j++) for (int k = 0; k < nz; k++) { v3 p = V(x0 + i * h, y0 + j * h, z0 + k * h); g[((size_t)i * ny + j) * nz + k] = m == 'b' ? body(p) : m == 'm' ? mandible(p) : leg(p); }
  FILE *f = fopen(v[9], "wb"); fwrite(g, 4, (size_t)nx * ny * nz, f); fclose(f); return 0; }
