// Барханы: модель Вернера (песок переносится ветром порциями, осыпается по углу естественного откоса). Поле периодическое
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define N 512
static int h[N][N]; static unsigned long long s = 88172645463325252ULL; static inline unsigned rnd() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (unsigned)(s >> 20); }
#define W(a) ((a) & (N - 1))
static int shadow(int x, int y) { for (int k = 1; k < 60; k++) if (h[W(x - k)][y] - h[x][y] > k * .27 * 3) return 1; return 0; } // ветер вдоль +x, тень 15°
static void fall(int x, int y) { for (;;) { int bx = -1, by = 0, b = 2; static const int D[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}}; int o = rnd() & 3; for (int i = 0; i < 4; i++) { int q = (i + o) & 3, u = W(x + D[q][0]), v = W(y + D[q][1]); if (h[x][y] - h[u][v] > b) { b = h[x][y] - h[u][v]; bx = u; by = v; } } if (bx < 0) return; h[x][y]--; h[bx][by]++; x = bx; y = by; } }
static void rise(int x, int y) { for (;;) { int bx = -1, by = 0, b = 2; static const int D[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}}; int o = rnd() & 3; for (int i = 0; i < 4; i++) { int q = (i + o) & 3, u = W(x + D[q][0]), v = W(y + D[q][1]); if (h[u][v] - h[x][y] > b) { b = h[u][v] - h[x][y]; bx = u; by = v; } } if (bx < 0) return; h[x][y]++; h[bx][by]--; x = bx; y = by; } }
int main(int c, char **a) { int it = atoi(a[1]); for (int i = 0; i < N; i++) for (int j = 0; j < N; j++) h[i][j] = 9 + (rnd() % 7) - 3;
  for (long t = 0; t < (long)it * N * N; t++) { int x = rnd() & (N - 1), y = rnd() & (N - 1); if (h[x][y] <= 0 || shadow(x, y)) continue; h[x][y]--; rise(x, y); int k = 0; for (;;) { x = W(x + 5); if ((rnd() & 15) == 0) y = W(y + ((rnd() & 1) ? 1 : -1)); if (shadow(x, y)) break; if ((rnd() % 1000) < (h[x][y] > 0 ? 620 : 380)) break; if (++k > 400) break; } h[x][y]++; fall(x, y); }
  FILE *f = fopen(a[2], "wb"); fwrite(h, 4, N * N, f); fclose(f); return 0; }
