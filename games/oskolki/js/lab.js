// Осколки — справочник: каждая прокачка показывается на настоящей доске
import { Game, P, N, B, R, Q, K, CURSE, mTo, mTo2, mKind, mEnd, RESPAWN, CASTLE, typ } from './rules.js?v=2';
import { UPS, NAME, KIND, demo, cells, slots } from './cards.js?v=2';
import { $, IC, pic, head, deck } from './ui.js?v=2';
import { Match } from './match.js?v=2';
const sleep = ms => new Promise(r => setTimeout(r, ms));
export class Lab {
  constructor(X, t = P) { this.X = X; this.G = X.gfx; this.t = t; this.k = -1; this.n = 0 }
  open() { document.body.dataset.scr = 'game'; $('game').classList.remove('hide'); const G = this.G; G.mode = 'game'; G.view = 0; G.hud = () => null; G.onGold = () => { }; $('b1').innerHTML = `<button class="ib" data-a="labx" aria-label="Назад">${IC.back}</button><div class="nm"><b>Прокачки</b><small>Нажми на карточку, фигура покажет приём</small></div>`; $('b0').innerHTML = `<div class="nm"><small>Прокачать можно одну фигуру за ход. В этот ход она сохнет и не ходит.</small></div>`; $('log').innerHTML = ''; this.X.layout(1); this.tab(this.t) }
  leave() { this.n++; this.gone = 1; this.G.targets([]); this.G.tint({}) }
  tab(t) { this.t = t; this.k = -1; this.n++; const { g } = demo(t, slots(t)[0]), i = 27; g.b.fill(0); g.b[i] = t; g.ks[0] = g.ks[1] = 0; this.G.put(g.b); const e = g.genAt(i, t, 0, 0), T = new Map(); for (let j = 0; j < e; j++) T.set(mTo(g.ml[j]), 1); this.G.targets([...T.keys()].map(sq => ({ sq, c: 'move' }))); this.G.tint({ [i]: ['sel', 1] }); this.panel() }
  panel() { const t = this.t, h = `<div class="tabs">${[P, N, B, R, Q, K].map(x => `<button class="${x === t ? 'on' : ''}" data-tab="${x}" aria-label="${NAME[x]}">${pic(x)}</button>`).join('')}</div>${head(t)}${deck(t, { ro: 1, bank: 99 }, this.k)}`, p = $('pan'), c = p.querySelector('.cards'), x = c && this.pt === t ? c.scrollLeft : 0; p.innerHTML = h; const d = p.querySelector('.cards'); if (d) d.scrollLeft = x; this.pt = t; if (this.X.fit) this.X.fit() }
  async choose(k) {
    this.k = k; const id = ++this.n, t = this.t, G = this.G; this.X.snd('click'); this.panel(); const e = $('pan').querySelector('.card.sel'); if (e && document.body.classList.contains('port')) e.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); const { g, i, m, code } = demo(t, k), ok = () => id === this.n && !this.gone; g.b[i] = t; g.eco = 0; g.sync(); G.targets([]); G.put(g.b); G.tint({ [i]: ['sel', 1] });
    const C = cells(t, k); await sleep(250); if (!ok()) return; if (t === K && k === CURSE) { await G.upgrade(i, k, K | 32, 0); if (!ok()) return; await sleep(500); if (!ok()) return; await G.rebirth(i, 4, K | 48, undefined, [51]); if (!ok()) return; G.targets([3, 5, 12].map(sq => ({ sq, c: 'curse' }))); return } await G.upgrade(i, k, code, 0); if (!ok()) return; g.b[i] = code; g.sync(); G.targets(Object.entries(C.out).filter(([, o]) => o.c).map(([sq, o]) => ({ sq: +sq, ring: o.hit, c: o.c }))); await sleep(1500); if (!ok() || !m) return;
    const X = new Match(this.X, { mode: 'lab' }); X.g = g; const e2 = g.genAt(i, code, 0, 0), L = Array.from(g.ml.subarray(0, e2)), q = L.find(z => (z & 63) === m[0] && mTo(z) === m[1] && (m[2] === undefined ? mTo2(z) < 0 : mTo2(z) === m[2])); if (!q) return; G.targets([]); G.tint({ [i]: ['last', .5], [mEnd(q)]: ['last', .6] }); for (const s of X.steps(q)) { s.side = -1; await G.step(s); if (!ok()) return }
  }
}
