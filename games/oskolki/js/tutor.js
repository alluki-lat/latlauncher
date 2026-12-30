// Осколки — обучение: четыре коротких шага на живой доске
import { Game, R, K, BUFF, PRICE, sqOf, mTo } from './rules.js?v=1';
import { Match } from './match.js?v=1';
import { pic, win } from './ui.js?v=1';
const say = (t, d) => `<div class="ph">${pic(K)}<div class="tx"><b class="t">${t}</b><p>${d}</p></div><button class="btn s" data-a="tomenu">Выйти</button></div>`;
export function tutor(X) {
  const pr = PRICE[R][BUFF], q = sqOf, g = new Game().fen('4k3/8/8/4n3/4n3/3R1N2/5PPP/6K1 w - - 0 1'); g.bank[0] = Math.max(0, pr - 3); g.sync(); let n = 0;
  // f, a — откуда и куда сходить; buy — что купить; any — любой ход другой фигурой
  const T = [
    { t: 'Сруби коня на e5', d: 'Нажми на своего коня, потом на чужого. Срубленная фигура разбивается, а её ценность достаётся тебе.', f: 'f3', a: 'e5' },
    { t: 'Прокачай ладью', d: `Конь весит 3, и теперь у тебя ${pr} ценности. Нажми на ладью и купи «Косой удар».`, f: 'd3', buy: BUFF },
    { t: 'Сходи другой фигурой', d: 'Лак на ладье сохнет: в этот ход она не ходит. Зато и соперник всегда видит прокачку заранее. Сходи королём, конём или пешкой.', any: 1 },
    { t: 'Золотой шов работает', d: 'Теперь ладья рубит ещё и наискосок. Сруби коня на e4.', f: 'd3', a: 'e4' },
  ], tips = () => { const s = T[n]; return s && s.f ? [q(s.f), ...(s.a ? [q(s.a)] : [])] : null };
  const M = new Match(X, { mode: 'tut', me: 0, key: g.key(), names: ['Ты', 'Соперник'], sub: ['', 'Обучение'], hook: {
    panel(m) { const s = T[n]; if (!s) return say('Отлично', 'Осталось пара слов о прокачках.'); if (s.buy !== undefined && m.sel === q(s.f) && !m.busy) return null; return say(s.t, s.d) },
    allow(kind, d, m) { const s = T[n], ok = !!s && (kind === 'buy' ? s.buy === d.k && d.i === q(s.f) : s.any ? d.f !== q('d3') : !!s.a && d.f === q(s.f) && d.t === q(s.a)); if (!ok) X.toast(s && s.buy !== undefined ? 'Сначала купи ладье «Косой удар»' : 'Сделай ход, который подсвечен'); return ok },
    on(kind, d, m) { if (kind === 'buy') { n = 2; m.tipSq = null; return } if (d.s !== 0) return; if (n === 0) { n = 1; reply() } else if (n === 2) { n = 3; reply() } else if (n === 3) { n = 4; m.run = 0; setTimeout(() => { if (!m.gone) done() }, 1700) } }
  } });
  // соперник в обучении только переставляет короля
  function reply() { const go = () => { if (M.gone) return; if (M.busy) return setTimeout(go, 120); const L = M.g.legal(), k = M.g.ks[1], z = L.find(m => (m & 63) === k && mTo(m) === 60) || L.find(m => (m & 63) === k) || L[0]; M.commit(z).then(() => { if (!M.gone) { M.tipSq = tips(); M.refresh() } }) }; setTimeout(go, 1300) }
  function done() { M.res = { r: 1 }; try { localStorage.setItem('osk.tut', '1') } catch (e) { } win('Готово', { hard: 1, body: `<p>Прокачки бывают трёх видов, и любую видно прямо на фигуре.</p><div class="kinds"><div><i style="background:var(--paper)"></i><p><b>Разовая</b>: бумажный ярлык. Сгорает, когда используешь.</p></div><div><i style="background:var(--gold)"></i><p><b>Вечная</b>: золотой шов. Красный шов даёт силу, но вместе с проклятием.</p></div><div><i style="background:var(--cob)"></i><p><b>Перефразировка</b>: синяя роспись. Фигура ходит по новому правилу вместо старого.</p></div></div><p style="margin-top:12px">Чем тяжелее фигура, тем дороже её прокачать. Вечная прокачка добавляет ей вес: срубят такую фигуру, и вложенное достанется врагу.</p><div class="row"><button class="btn" data-a="bot">Сыграть с ботом</button><button class="btn s" data-a="tomenu">В меню</button></div>` }) }
  M.ready = () => { M.tipSq = tips(); M.refresh() }; return M;
}
