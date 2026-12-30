// Осколки — одна партия: выбор фигур, ходы, прокачка, часы, соперник (бот, друг рядом или сеть)
import { Game, P, N, B, R, Q, K, O1, O2, BUFF, CURSE, REPH, NORM, DBL, EP, CASTLE, ONE, CHAIN, RESPAWN, WEIGHT, PRICE, mTo, mTo2, mKind, mPromo, mEnd, upCode, slotFree, payout, source, via, perm, one, col, sqName } from './rules.js?v=1';
import { NAME, ACC, UPS, KIND, slots } from './cards.js?v=1';
import { $, IC, SHARD, pic, head, deck, card, buyBtn, win, shut, toast, plural, esc, rankSvg } from './ui.js?v=1';
import { LEVELS } from './bot.js?v=1';

const LET = ['', '', 'К', 'С', 'Л', 'Ф', 'Кр'], sleep = ms => new Promise(r => setTimeout(r, ms)), fmt = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return s < 20 && ms > 0 ? (ms / 1000).toFixed(1).replace('.', ',') : (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') };
export const START_TIP = 'Нажми на фигуру: увидишь её ходы и прокачки.';

export class Match {
  // o: {mode: 'bot'|'hot'|'net'|'tut', me, names, sub, tc: {t, inc}, lvl, key, hook, flip, rated}
  constructor(X, o) { this.X = X; this.G = X.gfx; this.o = o; this.g = new Game(); if (o.key) this.g.load(o.key); this.me = o.me ?? 0; this.sel = -1; this.slot = -1; this.tg = new Map(); this.chain = null; this.swap = 0; this.busy = 1; this.log = []; this.last = null; this.bought = null; this.shown = [this.g.bank[0], this.g.bank[1]]; this.snaps = []; this.q = []; this.res = null; this.gone = 0; this.clk = o.tc ? [o.tc.t * 1000, o.tc.t * 1000] : null; this.run = 0; this.msg = ''; this.gold = [0, 0]; this.ups = [0, 0]; this.thinking = 0 }
  get turn() { return this.g.s } mine(s = this.g.s) { return this.o.mode === 'hot' || s === this.me } act() { return !this.busy && !this.res && !this.gone && this.mine() }
  bottom() { return this.o.mode === 'hot' ? (this.o.flip ? this.g.s : 0) : this.me }

  async begin(how = 'drop') {
    const G = this.G, X = this.X; document.body.dataset.scr = 'game'; $('game').classList.remove('hide'); G.mode = 'game'; G.view = this.bottom(); G.hud = s => { const e = $(s === G.view ? 'bk0' : 'bk1'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width * .3, y: r.top + r.height / 2 } }; G.onGold = (s, w, last) => { this.shown[s] += w; if (w) X.snd('coin'); this.bank(s, 1); if (last) setTimeout(() => this.bank(s), 900) };
    this.bars(); this.panel(); this.logView(); X.layout(1); if (how === 'drop') { this.G.clear(); X.snd('start'); await G.drop(this.g.b) } else { G.put(this.g.b) } if (this.gone) return; this.busy = 0; this.run = 1; this.refresh(); this.next(1);
  }
  leave() { this.gone = 1; this.X.bot.stop(); this.G.targets([]); this.G.beam(null); this.G.tint({}); this.G.onGold = () => { }; clearTimeout(this.ft) }

  // ── экран ──
  bars() {
    const o = this.o, v = this.G.view; for (const [id, s] of [['b0', v], ['b1', v ^ 1]]) { const n = o.names?.[s] ?? (s ? 'Тёмные' : 'Белые'), sub = o.sub?.[s] ?? ''; $(id).innerHTML = `<span class="av${s ? ' d' : ''}">${pic(K)}</span><div class="nm"><b>${esc(n)}</b><small id="sb${s}">${sub}</small></div><div class="bank num" id="${id === 'b0' ? 'bk0' : 'bk1'}" title="Ценность">${SHARD}<span>${this.shown[s]}</span></div>${this.clk ? `<div class="clk num" id="ck${s}">${fmt(this.clk[s])}</div>` : ''}${id === 'b0' ? `<button class="ib" data-a="gm" aria-label="Меню партии">${IC.menu}</button>` : ''}` } this.clocks();
  }
  bank(s, bump) { if (!this.G.sh.length && !bump) this.shown[s] = this.g.bank[s]; const e = $(s === this.G.view ? 'bk0' : 'bk1'); if (!e) return; const t = e.querySelector('span'); if (t.textContent !== String(this.shown[s])) { t.textContent = this.shown[s]; if (bump) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump') } } }
  clocks() { if (!this.clk) return; for (const s of [0, 1]) { const e = $('ck' + s); if (!e) continue; const t = fmt(this.clk[s]), on = this.run && !this.res && this.g.s === s; if (e.textContent !== t) e.textContent = t; e.classList.toggle('on', !!on); e.classList.toggle('low', on && this.clk[s] < 20000) } }
  tick(dt) { if (!this.clk || !this.run || this.res || this.gone || this.log.length < (this.o.mode === 'net' ? 2 : 0)) return; const s = this.g.s; this.clk[s] -= dt * 1000; if (this.mine(s) && this.clk[s] < 10000 && this.clk[s] > 0 && (this.clk[s] / 1000 | 0) !== this.ls) { this.ls = this.clk[s] / 1000 | 0; this.X.snd('tick') } this.clocks(); if (this.clk[s] <= 0) { this.clk[s] = 0; if (this.o.mode !== 'net' || this.mine(s)) this.end(s ? 1 : 0, 'time'); else if (this.o.flag) this.o.flag() } }

  note(m) { const g = this.g, f = m & 63, c = g.b[f], k = mKind(m), t = mTo(m), t2 = mTo2(m), cap = k === EP || g.b[t] && !(k === ONE && (c & 7) === Q) || k === ONE && (c & 7) === P && one(c) === 2, L = LET[c & 7]; if (k === CASTLE) return t > f ? '0–0' : '0–0–0'; if (k === RESPAWN) return 'Кр ожил ' + sqName(t); if (k === ONE && (c & 7) === Q) return 'Ф⇄' + sqName(t); return (L || sqName(f)[0] + (cap ? '' : '')) + (cap ? '×' + sqName(t) : L ? sqName(t) : sqName(t).slice(1)) + (t2 >= 0 ? (g.b[t2] ? '×' : '–') + sqName(t2) : '') + (mPromo(m) ? '=' + LET[mPromo(m)] : '') }
  logView() { const e = $('log'); if (!e) return; let h = ''; for (let i = 0; i < this.log.length; i += 2) { const q = r => r ? `<div>${r.buy ? `<u class="${KIND[r.buy[1]].id}">${UPS[r.bt][r.buy[1]].n} ${sqName(r.buy[0])}</u>` : ''}${r.txt}</div>` : '<div></div>'; h += `<div class="ln"><span>${i / 2 + 1}</span>${q(this.log[i])}${q(this.log[i + 1])}</div>` } e.innerHTML = h; e.scrollTop = 1e6 }

  tints() {
    const T = {}; if (this.last) for (const q of this.last) T[q] = ['last', .55]; if (this.sel >= 0) T[this.chain ? this.chain.a : this.sel] = ['sel', 1]; const g = this.g, k = g.ks[g.s]; let B = null; if (!this.chain && g.check() && !this.res) { T[k] = ['check', 1, 1]; B = this.attackers(g.s) } if (this.hov >= 0 && this.tg.has(this.hov)) T[this.hov] = ['sel', .8]; if (this.tipSq) for (const q of this.tipSq) T[q] = ['tip', .9, 1]; this.G.tint(T); this.G.danger(this.risk()); const bk = JSON.stringify(B); if (bk !== this.bk) { this.bk = bk; this.G.beam(B) }
  }
  // мои фигуры в опасности: их могут срубить следующим ходом, а защиты нет или бьёт более лёгкая
  risk() {
    const g = this.g; if (!this.X.cfg.risk || !this.act() || this.sel >= 0 || this.chain || this.o.mode === 'tut') return []; const s = g.s, x = g.clone(), H = new Map(); x.s = s ^ 1; x.ep = -1; x.dry = -1; const e = x.gen(0, 1), hit = (q, w) => { const c = x.b[q]; if (c && col(c) === s && (c & 7) !== K) H.set(q, Math.min(H.get(q) ?? 99, w)) };
    for (let i = 0; i < e; i++) { const m = x.ml[i], f = m & 63, c = x.b[f], w = (c & 7) === K ? 98 : WEIGHT[c & 7], k = mKind(m); if (k === ONE && (c & 7) === Q) continue; if (k === ONE && (c & 7) === P && one(c) === 2) hit(mTo(m) + (s ? -8 : 8), w); else hit(mTo(m), w); if (k === CHAIN) hit(mTo2(m), w) }
    return [...H].filter(([q, w]) => !g.hits(q, s) || w < WEIGHT[g.b[q] & 7]).map(([q]) => q);
  }
  attackers(s) { const x = this.g.clone(), k = x.ks[s], L = []; x.s = s ^ 1; for (let i = 0; i < 64; i++) { const c = x.b[i]; if (!c || col(c) === s) continue; const e = x.genAt(i, c, 0, 0); for (let j = 0; j < e; j++) { const m = x.ml[j]; if (mKind(m) === NORM && mTo(m) === k) { L.push([i, ...via(x, m)]); break } } } return L.length ? L : null }
  refresh() { this.bank(0); this.bank(1); this.G.badges(this.g.dry, this.g.rs[0], this.g.rs[1]); this.tints(); this.panel(); this.clocks() }

  panel() {
    const p = $('pan'), g = this.g, o = this.o; if (this.gone) return; if (o.hook?.panel) { const h = o.hook.panel(this); if (h !== null) { this.setPan(h); return } }
    if (this.chain) { const c = g.b[this.chain.f]; this.setPan(head(c, this.chain.solo ? `<button class="btn" data-a="fin">${IC.ok}Закончить ход</button>` : '', this.chain.solo ? (c & 7) === B ? 'Можно срубить ещё одну фигуру: выбери её или закончи ход.' : 'Можно сходить ещё раз: выбери клетку или закончи ход.' : 'Один шаг открывает твоего короля. Сделай второй.')); return }
    if (this.sel >= 0) {
      const c = g.b[this.sel], own = this.mine(col(c)) && !(o.mode === 'hot' && col(c) !== g.s); let x = ''; if (own && this.act() && (c & 7) === Q && one(c) && g.dry !== this.sel) x = `<button class="btn s${this.swap ? ' on' : ''}" data-a="swap">${IC.swap}Подмена</button>`;
      const n = g.dry === this.sel ? 'Лак сохнет: в этот ход фигура не ходит. Сходи другой.' : g.rs[col(c)] === this.sel && own ? 'Пешка отдыхает после двойного хода.' : ''; const st = { bank: g.bank[col(c)], dry: g.dry >= 0, turn: this.act(), code: c, why: this.slot >= 0 ? { only: 'Ходить будет нечем', move: 'Сейчас нельзя' }[g.why(this.sel, this.slot)] || '' : '' }, rb = (c & 7) === K && perm(c) === 3; if (own && this.slot >= 0) x = buyBtn(c, this.slot, st); this.setPan(head(c, x, n, own ? this.slot : -1) + (own && !rb ? deck(c & 7, st, this.slot) : '')); return
    }
    let t = '', d = ''; const s = g.s; if (this.res) { t = 'Партия окончена'; d = '' } else if (g.check() && !g.any() && g.rebirth()) { t = 'Вторая жизнь'; d = 'Это был мат, но король сейчас соберётся заново. Кто его бил, тот разобьётся.' } else if (this.mine()) { t = o.mode === 'hot' ? (s ? 'Ходят тёмные' : 'Ходят белые') : 'Твой ход'; if (g.check()) { t = 'Шах!'; d = 'Красный луч показывает, кто бьёт короля. Уведи его, закройся или сруби обидчика.' } else if (g.dry >= 0) d = 'Прокачка готова. Теперь сходи другой фигурой.'; else { const b = g.bank[s], can = [1, 2, 3, 4, 5, 6].filter(x => slots(x).some(k => PRICE[x][k] <= b)); d = b && can.length ? 'Ценности хватит на прокачку: нажми на фигуру.' : START_TIP } } else { t = 'Ходит ' + esc(o.names?.[s] || 'соперник'); d = this.thinking ? 'Думает…' : 'Пока ждёшь, нажми на свою фигуру и присмотри прокачку.' }
    this.setPan(`<div class="ph">${pic(this.mine() ? K : N)}<div class="tx"><b class="t">${t}</b><p>${d}</p></div>${o.mode === 'bot' && this.act() ? `<button class="btn s" data-a="tip">${IC.bulb}Совет</button>` : ''}</div>${this.lastUp ? `<div class="cards ro">${card(this.lastUp[0], this.lastUp[1], { ro: 1, bank: 99 })}<div class="ph" style="align-items:flex-start;padding-left:4px"><div class="tx"><p style="max-width:15em">${this.lastUp[2]}</p></div></div></div>` : `<div class="tail">${this.tail()}</div>`}`);
  }
  // последние ходы строкой: на телефоне журнала сбоку нет
  tail() { const L = this.log.slice(-6); if (!L.length) return ''; return L.map(r => `<span class="${r.s ? 'd' : 'l'}">${r.buy ? `<u class="${KIND[r.buy[1]].id}">${UPS[r.bt][r.buy[1]].n}</u>` : ''}${r.txt}</span>`).join('') }
  setPan(h) { if (h === this.ph) return; const p = $('pan'), c = p.querySelector('.cards'), x = c ? c.scrollLeft : 0, k = this.pk === this.sel; this.ph = h; p.innerHTML = h; const n = p.querySelector('.cards'); if (n && k) n.scrollLeft = x; this.pk = this.sel; if (this.X.fit) this.X.fit() }

  // ── выбор ──
  drop() { this.sel = this.slot = -1; this.swap = 0; this.tg.clear(); this.hov = -1; this.G.targets([]); this.G.glowAt(-1) }
  pickup(i) {
    if (this.chain) return; const g = this.g, c = g.b[i]; if (!c) return this.unpick(); this.sel = i; this.slot = -1; this.swap = 0; this.tipSq = null; this.moves(); this.G.glowAt(i, 'sel', .5); this.X.snd('lift'); this.tints(); this.panel();
  }
  unpick() { if (this.chain) return; this.drop(); this.tints(); this.panel() }
  // куда ходит выбранная фигура: цвет точки показывает, какая прокачка даёт эту клетку
  moves() {
    const g = this.g, i = this.sel, c = g.b[i], M = this.tg; M.clear(); if (i < 0 || !c) return; const s = col(c), T = []; let x = g, L; if (s === g.s && this.act()) L = g.legal(i); else { x = g.clone(); if (s !== x.s) { x.s = s; x.dry = -1; x.ep = -1; x.rs[s] = -1 } L = this.safe(x, i) }
    for (const m of L) { const t = mTo(m), k = mKind(m), sw = k === ONE && (c & 7) === Q; if (sw !== !!this.swap) continue; let e = M.get(t); if (!e) M.set(t, e = { L: [], c: 'x', ring: 0 }); e.L.push(m); if (k !== CHAIN || e.c === 'x') { const q = source(x, m); if (e.c === 'x' || e.c && !q) e.c = k === CHAIN ? '' : q } if (x.b[t] || k === EP || k === ONE && (c & 7) === P && one(c) === 2) e.ring = 1 }
    if (this.slot >= 0) return this.preview(); const own = this.mine(s); for (const [t, e] of M) T.push({ sq: t, ring: e.ring, c: e.c || (own ? 'move' : 'warn') }); this.G.targets(T);
  }
  safe(x, i) { const s = x.s, e = x.genAt(i, x.b[i], 0, 0), L = Array.from(x.ml.subarray(0, e)); return L.filter(m => { x.move(m); const ok = !x.hits(x.ks[s], s ^ 1); x.undo(); return ok }) }
  // что изменится, если купить прокачку: новые клетки цветом, остальные бледно
  preview() {
    const g = this.g, i = this.sel, c = g.b[i], k = this.slot, x = g.clone(), s = col(c), rd = L => { const M = new Map(); for (const m of L) { const ch = mKind(m) === CHAIN, t = ch ? mTo2(m) : mTo(m), hit = !!x.b[t] || mKind(m) === EP || mKind(m) === ONE && (c & 7) === P && one(x.b[i]) === 2; if (!M.has(t)) M.set(t, hit) } return M }; x.s = s; x.dry = -1; x.rs[s] = -1; const A = rd(this.safe(x, i)); if (slotFree(c, k)) x.b[i] = (c & 7) === K && k === CURSE ? K | c & 8 | 48 : upCode(c, k); const Z = rd(this.safe(x, i)), T = []; for (const [t, h] of Z) T.push({ sq: t, ring: h, c: A.has(t) && A.get(t) === h ? 'move' : KIND[k].id }); this.G.targets(T); this.pv = new Set(T.map(t => t.sq));
  }
  choose(k) { if (this.sel < 0 || this.chain) return; this.slot = this.slot === k ? -1 : k; this.swap = 0; this.X.snd('click'); this.moves(); this.panel(); const e = $('pan').querySelector('.card.sel'); if (e && document.body.classList.contains('port')) e.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }) }

  // нажатие на доску. drag — фигуру донесли пальцем
  tap(tile, fig, drag) {
    const g = this.g; if (this.chain) { const q = this.chain.next.get(tile) ? tile : this.chain.next.get(fig) ? fig : -1; if (q >= 0) return this.chainTo(q); if ((tile === this.chain.a || fig === this.chain.a) && this.chain.solo) return this.fin(); return }
    const ok = this.sel >= 0 && this.act() && col(g.b[this.sel]) === g.s; if (ok) { const a = this.tg.get(fig), b = this.tg.get(tile), t = drag ? (b ? tile : -1) : a && a.ring ? fig : b ? tile : -1; if (t >= 0) return this.go(t) } if (drag) return this.G.undrag(this.sel);
    if (this.slot >= 0 && this.pv && this.pv.has(tile) && this.act()) { this.X.toast(slotFree(g.b[this.sel], this.slot) ? 'Сначала прокачай: кнопка с ценой справа' : 'Так эта фигура пока не ходит'); return }
    const i = fig >= 0 ? fig : tile; if (i < 0 || !g.b[i]) return this.unpick(); if (i === this.sel) return this.slot >= 0 ? this.choose(this.slot) : this.unpick(); this.pickup(i);
  }
  async go(t) {
    const L = this.tg.get(t).L, ch = L.filter(m => mKind(m) === CHAIN); let S = L.filter(m => mKind(m) !== CHAIN); if (this.o.hook?.allow && !this.o.hook.allow('move', { f: this.sel, t }, this)) return this.G.undrag(this.sel);
    // на одну клетку ведут и обычный ход, и разовый приём: пусть решает игрок
    const once = S.filter(m => mKind(m) === ONE), usual = S.filter(m => mKind(m) !== ONE); if (once.length && usual.length) { S = await this.which(usual, once); if (!S) return this.G.undrag(this.sel) }
    if (S.length > 1 && mPromo(S[0])) { const m = await this.promo(S); if (!m) return this.G.undrag(this.sel); if (!ch.length) return this.commit(m) } if (!ch.length) return this.commit(S[0]);
    // первый шаг цепочки: показываем, а в правилах ход запишется целиком
    const f = this.sel, g = this.g, next = new Map(), T = []; for (const m of ch) { const q = mTo2(m); if (!next.has(q)) next.set(q, []); next.get(q).push(m) } this.busy = 1; this.G.targets([]); this.G.glowAt(-1); this.tg.clear(); const st = this.steps(ch[0])[0]; await this.exec(st); if (this.gone) return; this.busy = 0; this.chain = { f, a: t, next, solo: S[0] || null }; for (const q of next.keys()) T.push({ sq: q, ring: !!g.b[q], c: perm(g.b[f]) === 2 ? 'curse' : 'buff' }); this.G.targets(T); this.G.glowAt(t, 'sel', .5); this.tints(); this.panel();
  }
  async chainTo(q) { const L = this.chain.next.get(q); let m = L[0]; if (L.length > 1) { m = await this.promo(L); if (!m) return } this.G.targets([]); this.commit(m, 1) }
  fin() { const m = this.chain.solo; if (!m) return; this.G.targets([]); this.commit(m, 9) }
  which(a, b) { const king = (this.g.b[this.sel] & 7) === K; return new Promise(ok => { let done = 0; win('Как сходить?', { body: `<div class="lst"><button class="btn" data-w="0">${king ? 'Рокировка' : 'Просто сходить'}</button><button class="btn s" data-w="1">${king ? 'Побег, без рокировки' : 'Взять пешку на проходе'}</button></div>`, close: () => { if (!done) ok(null) } }); $('dlg').querySelectorAll('[data-w]').forEach(e => e.onclick = () => { done = 1; shut(); ok(+e.dataset.w ? b : a) }) }) }
  promo(L) { return new Promise(ok => { let done = 0; win('Кем станет пешка?', { body: `<div class="pro">${[Q, R, B, N].map(t => `<button data-pr="${t}">${pic(t)}${NAME[t]}</button>`).join('')}</div>`, close: () => { if (!done) ok(null) } }); $('dlg').querySelectorAll('[data-pr]').forEach(b => b.onclick = () => { done = 1; shut(); ok(L.find(m => mPromo(m) === +b.dataset.pr)) }) }) }

  // ── исполнение ──
  hop(f, t, c, x) { if ((c & 7) === N) return 1; const dx = (t & 7) - (f & 7), dy = (t >> 3) - (f >> 3), a = Math.abs(dx), b = Math.abs(dy); if (a && b && a !== b) return 1; const n = Math.max(a, b), st = Math.sign(dy) * 8 + Math.sign(dx); for (let i = 1; i < n; i++) if (x[f + st * i]) return 1; return 0 }
  steps(m) {
    const g = this.g, f = m & 63, t = mTo(m), t2 = mTo2(m), k = mKind(m), c = g.b[f], s = g.s, x = g.clone(); x.move(m); const code = x.b[mEnd(m)], cap = q => { const e = g.b[q]; return e ? { cap: q, n: g.eco ? payout(e) : 0, w: WEIGHT[e & 7] } : { cap: -1, n: 0, w: 0 } }; if (k === RESPAWN) return [{ re: 1, f, t, code, kill: g.killers(s) }];
    if (k === CHAIN) return [{ f, t, side: s, code: c, hop: this.hop(f, t, c, g.b), ...cap(t) }, { f: t, t: t2, side: s, code, promo: !!mPromo(m), hop: this.hop(t, t2, c, g.b), ...cap(t2) }];
    if (k === ONE && (c & 7) === Q) return [{ f, t, swap: 1, code, side: s, cap: -1 }]; const q = k === EP || k === ONE && (c & 7) === P && one(c) === 2 ? t + (s ? 8 : -8) : t, v = via(g, m); return [{ f, t, via: v, side: s, code, promo: !!mPromo(m), burn: k === ONE, hop: v.length > 1 && (c & 7) === B ? 0 : this.hop(f, t, c, g.b), rook: k === CASTLE ? (t > f ? [f + 3, f + 1] : [f - 4, f - 1]) : null, ...cap(q) }];
  }
  exec(st) { return st.re ? this.G.rebirth(st.f, st.t, st.code, undefined, st.kill) : this.G.step(st) }
  // ход: from — с какого шага показывать (цепочка могла начаться раньше)
  async commit(m, from = 0) {
    this.busy = 1; const g = this.g, s = g.s, st = this.steps(m), txt = this.note(m), f = m & 63, bt = this.bought ? g.b[this.bought[0]] & 7 : 0; if (this.clk && (this.o.mode !== 'net' || this.mine(s))) this.clk[s] += this.o.tc.inc * 1000; if (this.mine(s) && this.o.send) this.o.send('m' + m.toString(36)); this.chain = null; this.drop(); this.G.beam(null); this.bk = ''; this.last = [f, mEnd(m)]; this.G.badges(-1, -1, -1); this.G.tint({ [f]: ['last', .55] }); this.lastUp = null; $('pan').querySelectorAll('.card,.btn').forEach(e => { e.style.pointerEvents = 'none' });
    const b0 = [g.bank[0], g.bank[1]]; g.play(m); for (const q of [0, 1]) this.gold[q] += Math.max(0, g.bank[q] - b0[q]); if (this.clk) this.clocks(); for (let i = from; i < st.length; i++) { await this.exec(st[i]); if (this.gone) return }
    this.log.push({ s, m, buy: this.bought, bt, txt }); this.bought = null; this.G.fix(g.b); const end = g.over(), ch = g.check(); this.log[this.log.length - 1].txt += end === 'mate' ? '#' : ch ? '+' : ''; this.logView(); this.busy = 0; if (this.o.hook?.on) this.o.hook.on('move', { m, s }, this); if (this.gone) return;
    if (end) { this.refresh(); this.end(end === 'mate' ? (g.s ? 1 : 0) : .5, end); return } if (ch) { this.X.snd('check'); this.say(g.rebirth() && !g.any() ? 'Мат… почти!' : 'Шах!') } if (this.o.mode === 'hot' && this.o.flip) { await sleep(260); if (this.gone) return; this.G.flip(this.g.s); this.bars(); this.G.aim() } this.refresh(); this.next();
  }
  async buy(k) {
    const i = this.sel, g = this.g; if (i < 0 || !this.act()) return; if (g.why(i, k)) { this.X.snd('bad'); const e = $('bk0'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); return } if (this.o.hook?.allow && !this.o.hook.allow('buy', { i, k }, this)) return; if (this.o.send) this.o.send('b' + i + '.' + k); await this.doBuy(i, k); if (this.gone) return; if (this.o.hook?.on) this.o.hook.on('buy', { i, k }, this); this.refresh();
  }
  async doBuy(i, k) { const g = this.g, s = g.s, c = g.b[i], t = c & 7; this.busy = 1; this.drop(); this.tints(); this.ups[s]++; this.bought = [i, k]; g.upgrade(i, k); this.shown[s] -= PRICE[t][k]; this.bank(s, 1); if (!this.mine(s)) this.fly(t, k, s, i); await this.G.upgrade(i, k, g.b[i], s); if (this.gone) return; this.G.badges(g.dry, g.rs[0], g.rs[1]); this.busy = 0 }
  // карточка: что прокачал соперник
  fly(t, k, s, i) { const e = $('fly'); e.innerHTML = card(t, k, { ro: 1, bank: 99 }); e.querySelector('h4').textContent = `${UPS[t][k].n}: ${NAME[t].toLowerCase()} ${sqName(i)}`; e.classList.add('on'); clearTimeout(this.ft); this.ft = setTimeout(() => e.classList.remove('on'), 4200); this.lastUp = [t, k, `${esc(this.o.names?.[s] || 'Соперник')} прокачал ${ACC[t]} на ${sqName(i)}.`] }
  say(s) { const e = $('note'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') }

  // ── чей ход дальше ──
  next(first) {
    if (this.res || this.gone) return; const g = this.g; this.pump(); if (this.busy || this.res) return;
    if (this.mine()) { const L = g.legal(); if (L.length === 1 && mKind(L[0]) === RESPAWN) { this.busy = 1; this.panel(); setTimeout(() => { if (!this.gone && !this.res) this.commit(L[0]) }, 700); return } this.snaps.push({ key: g.key(), hist: g.hist.slice(), n: g.n, log: this.log.length, last: this.last, gold: this.gold.slice(), ups: this.ups.slice(), clk: this.clk && this.clk.slice() }); if (this.snaps.length > 60) this.snaps.shift(); this.save() } else if (this.o.mode === 'bot') this.botTurn(first);
  }
  async botTurn() {
    const g = this.g, X = this.X, n = this.log.length, t0 = performance.now(), L = g.legal(); if (L.length === 1 && mKind(L[0]) === RESPAWN) { this.busy = 1; await sleep(700); if (!this.gone) this.commit(L[0]); return } this.thinking = 1; this.panel(); const r = await X.bot.think(g, { ...LEVELS[this.o.lvl].o, taste: this.o.taste }); await sleep(Math.max(0, 520 - (performance.now() - t0))); if (this.gone || this.res || this.log.length !== n || this.mine()) return; this.thinking = 0; if (!r) return;
    if (r.buy && !g.why(r.buy[0], r.buy[1])) { await this.doBuy(r.buy[0], r.buy[1]); if (this.gone) return; await sleep(260); if (this.gone) return } this.commit(L.includes(r.move) && (r.move & 63) !== g.dry ? r.move : g.legal()[0]);
  }
  // ходы, пришедшие по сети
  recv(ev) { this.q.push(ev); this.pump() }
  async pump() { if (this.pumping) return; this.pumping = 1; try { while (this.q.length && !this.busy && !this.gone && !this.res && !this.mine()) { const e = this.q.shift(), g = this.g; if (e[0] === 'b') { const [i, k] = e.slice(1).split('.').map(Number); if (g.why(i, k)) { this.o.bad && this.o.bad(e); break } await this.doBuy(i, k); await sleep(120) } else { const m = parseInt(e.slice(1), 36); if (!g.legal().includes(m)) { this.o.bad && this.o.bad(e); break } this.pumping = 0; await this.commit(m); return } } } finally { this.pumping = 0 } }

  // ── помощь ──
  async tip() { if (!this.act() || this.tipping) return; this.tipping = 1; toast('Думаю…', { stay: 1 }); const n = this.log.length, r = await this.X.bot.think(this.g, { ms: 900, buys: 6 }); this.tipping = 0; $('toast').classList.remove('on'); if (!r || !this.act() || this.log.length !== n) return; this.drop(); const m = r.move, t = r.buy ? this.g.b[r.buy[0]] & 7 : 0; this.tipSq = [m & 63, mEnd(m)]; this.tints(); this.panel(); toast(`${r.buy ? `Прокачай ${ACC[t]} ${sqName(r.buy[0])}: «${UPS[t][r.buy[1]].n}». Потом ` : ''}${r.buy ? 'сходи' : 'Сходи'} ${sqName(m & 63)}–${sqName(mTo(m))}${mTo2(m) >= 0 ? '–' + sqName(mTo2(m)) : ''}`, { ms: 6000 }); setTimeout(() => { this.tipSq = null; if (!this.gone) this.tints() }, 6000) }
  canUndo() { return this.o.mode !== 'net' && this.o.mode !== 'tut' && !this.clk && (this.snaps.length > 1 || this.snaps.length === 1 && (this.bought || !this.mine())) }
  undo() { if (!this.canUndo()) return; this.X.bot.stop(); this.thinking = 0; if (this.tipping) { this.tipping = 0; $('toast').classList.remove('on') } const g = this.g; let q = this.snaps.pop(); if (!this.bought && (this.mine() || this.res) && this.snaps.length && q.key === g.key()) q = this.snaps.pop(); g.load(q.key); g.hist = q.hist.slice(); g.n = q.n; this.log.length = q.log; this.last = q.last; this.gold = q.gold; this.ups = q.ups; this.bought = null; this.chain = null; this.busy = 0; this.res = null; this.lastUp = null; this.drop(); this.G.clear(); this.G.view = this.bottom(); this.G.put(g.b); this.shown = [g.bank[0], g.bank[1]]; this.bk = ''; this.bars(); this.G.aim(); this.logView(); this.refresh(); this.next() }
  save() { if (this.o.mode !== 'bot' && this.o.mode !== 'hot') return; try { localStorage.setItem('osk.save', JSON.stringify({ o: { mode: this.o.mode, me: this.me, lvl: this.o.lvl, taste: this.o.taste, flip: this.o.flip, names: this.o.names, sub: this.o.sub }, key: this.g.key(), hist: this.g.hist, n: this.g.n, log: this.log, last: this.last, gold: this.gold, ups: this.ups })) } catch (e) { } }
  restore(q) { this.g.load(q.key); this.g.hist = q.hist; this.g.n = q.n; this.log = q.log; this.last = q.last; this.gold = q.gold || [0, 0]; this.ups = q.ups || [0, 0]; this.shown = [this.g.bank[0], this.g.bank[1]] }

  // ── конец: res — 1 белые, 0 тёмные, .5 ничья ──
  async end(res, why) {
    if (this.res) return; const R = this.res = { r: res, why }, off = () => this.gone || this.res !== R; this.run = 0; this.X.bot.stop(); this.chain = null; this.drop(); try { localStorage.removeItem('osk.save') } catch (e) { } if (this.o.over) this.o.over(res, why); this.refresh(); this.G.beam(why === 'mate' ? this.attackers(this.g.s) : null); await sleep(why === 'mate' ? 700 : 250); if (off()) return; const my = this.o.mode === 'hot' ? null : res === .5 ? .5 : (res === 1) === (this.me === 0) ? 1 : 0;
    if (res !== .5) { await this.G.fall(this.g.ks[res ? 1 : 0]); if (off()) return } this.X.snd(my === 1 || my === null && res !== .5 ? 'win' : my === 0 ? 'lose' : 'draw'); await sleep(res === .5 ? 300 : 900); if (off()) return; this.X.result(this, res, why, my);
  }
}
