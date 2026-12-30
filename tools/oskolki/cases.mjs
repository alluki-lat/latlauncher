import { Game, P, N, B, R, Q, K, O1, O2, BUFF, CURSE, REPH, upCode, sqOf, sqName, mFrom, mTo, mTo2, mKind, mPromo, slotFree, mk, ONE, CHAIN, RESPAWN, DBL, NORM, weight, payout, source, via, PRICE } from '../../games/oskolki/js/rules.js';
let ok = 0, bad = 0; const eq = (n, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { bad++; console.log('✗', n, '\n   got ', x, '\n   want', y) } };
const pos = (fen, ups = {}) => { const g = new Game().fen(fen); for (const k in ups) for (const u of [].concat(ups[k])) g.b[sqOf(k)] = upCode(g.b[sqOf(k)], u); g.sync(); return g };
const tg = (g, sq, kind = -1) => [...new Set(g.legal(sqOf(sq)).filter(m => kind < 0 || mKind(m) === kind).map(m => mTo2(m) >= 0 ? sqName(mTo(m)) + '-' + sqName(mTo2(m)) : sqName(mTo(m))))].sort();
const mv = (g, t) => { const [f, to, t2] = t.split('-'); const m = g.legal().find(m => mFrom(m) === sqOf(f) && mTo(m) === sqOf(to) && (t2 ? mTo2(m) === sqOf(t2) : mTo2(m) < 0)); if (!m) throw new Error('no move ' + t + ' in ' + g.key()); g.play(m); return m };
let g;
// ── пешка
g = pos('4k3/8/8/8/4P3/8/8/4K3 w - - 0 1', { e4: O1 }); eq('рывок', tg(g, 'e4'), ['e5', 'e6']); eq('рывок разовый', tg(g, 'e4', ONE), ['e6']); mv(g, 'e4-e6'); eq('рывок без прохода', g.ep, -1); eq('рывок сгорел', g.b[sqOf('e6')], P);
g = pos('4k3/8/3p4/8/4P3/8/8/4K3 w - - 0 1', { e4: O1 }); mv(g, 'e4-e6'); eq('рывок мимо пешки', g.b[sqOf('d6')], P | 8);
g = pos('4k3/8/4p3/8/4P3/8/8/4K3 w - - 0 1', { e4: O1 }); eq('рывок не рубит', tg(g, 'e4'), ['e5']);
g = pos('4k3/8/8/8/3pP3/8/8/4K3 w - - 0 1', { e4: O2 }); eq('на проходе всегда', tg(g, 'e4'), ['d5', 'e5']); mv(g, 'e4-d5'); eq('пешка снята', g.b[sqOf('d4')], 0); eq('ценность +1', g.bank[0], 1);
g = pos('4k3/8/3n4/8/3pP3/8/8/4K3 w - - 0 1', { e4: O2 }); g.b[sqOf('d5')] = N | 8; g.sync(); eq('клетка занята: обычное взятие', tg(g, 'e4', ONE), []);
g = pos('4k3/8/8/8/3pP3/8/8/4K3 w - - 0 1', { e4: BUFF }); eq('бочком: ходит и рубит вбок', tg(g, 'e4'), ['d4', 'e5', 'f4']); g = pos('8/8/8/8/4Pk2/8/8/4K3 b - - 0 1', { e4: BUFF }); eq('шах бочком', g.check(), true);
g = pos('4k3/8/2p1n3/3p4/4P3/8/8/4K3 w - - 0 1', { e4: CURSE }); eq('двойной ход', tg(g, 'e4'), ['d5', 'd5-c6', 'd5-d6', 'd5-e6', 'e5']); mv(g, 'e4-d5-e6'); eq('две фигуры', g.bank[0], 4); mv(g, 'e8-d8'); eq('отдыхает', tg(g, 'e6'), []); mv(g, 'e1-e2'); mv(g, 'd8-e8'); eq('отдохнула', tg(g, 'e6').includes('e7'), true);
g = pos('4k3/8/3pp3/8/4P3/8/8/4K3 w - - 0 1', { e4: REPH }); eq('наискосок ходит', tg(g, 'e4'), ['d5', 'f5']); g = pos('4k3/8/8/3pp3/4P3/8/8/4K3 w - - 0 1', { e4: REPH }); eq('наискосок рубит прямо', tg(g, 'e4'), ['e5', 'f5']);
g = pos('8/8/8/4k3/4P3/8/8/4K3 b - - 0 1', { e4: REPH }); eq('шах от наискосок', g.check(), true);
g = pos('8/8/8/3k4/4P3/8/8/4K3 b - - 0 1', { e4: CURSE }); eq('шах обычный', g.check(), true); g = pos('8/8/3k4/8/4P3/8/8/4K3 b - - 0 1', { e4: CURSE }); eq('второе действие шаха не даёт', g.check(), false);
g = pos('8/4P3/8/8/8/8/k7/4K3 w - - 0 1', { e7: REPH }); eq('превращение наискосок', g.legal(sqOf('e7')).length, 8);
// ── конь
g = pos('7k/8/8/8/8/8/8/N6K w - - 0 1', { a1: O1 }); g.b[sqOf('d4')] = P | 8; g.sync(); eq('двойной прыжок не рубит', tg(g, 'a1', ONE).includes('d4'), false); console.log('  двойной прыжок с a1:', tg(g, 'a1', ONE).join(' '), '| через', sqName(via(g, g.legal(0).find(m => mKind(m) === ONE))[0]));
g = pos('7k/8/8/8/4N3/8/8/7K w - - 0 1', { e4: BUFF }); eq('шаг рядом', tg(g, 'e4').length, 12); g = pos('7k/8/8/3pp3/4N3/8/8/7K w - - 0 1', { e4: BUFF }); eq('шаг рядом рубит по прямой, но не наискосок', [tg(g, 'e4').includes('e5'), tg(g, 'e4').includes('d5')], [true, false]); g = pos('8/8/8/4k3/4N3/8/8/7K b - - 0 1', { e4: BUFF }); eq('шаг рядом даёт шах', g.check(), true);
g = pos('7k/8/3p4/8/4N3/8/8/7K w - - 0 1', { e4: CURSE }); eq('гордец: +3+1, пешку нельзя', tg(g, 'e4').includes('d6'), false); eq('гордец прыгает на 3+1', ['b3', 'b5', 'd1', 'd7', 'f1', 'f7', 'h3', 'h5'].every(x => tg(g, 'e4').includes(x)), true);
g = pos('7k/8/8/8/4N3/8/8/7K w - - 0 1', { e4: REPH }); eq('дальний прыжок 3+2', tg(g, 'e4'), ['b2', 'b6', 'c1', 'c7', 'g1', 'g7', 'h2', 'h6']);
// ── слон
g = pos('7k/8/8/8/4B3/8/8/7K w - - 0 1', { e4: O1 }); eq('смена цвета', tg(g, 'e4', ONE), ['d4', 'e3', 'e5', 'f4']);
g = pos('7k/8/6r1/5n2/4B3/8/8/7K w - - 0 1', { e4: BUFF }); eq('второй удар: ладья тяжелее 3', tg(g, 'e4', CHAIN), []); g = pos('7k/8/6p1/5n2/4B3/8/8/7K w - - 0 1', { e4: BUFF }); eq('второй удар', tg(g, 'e4', CHAIN), ['f5-g6']); mv(g, 'e4-f5-g6'); eq('ценность 4', g.bank[0], 4);
g = pos('6k1/8/8/5n2/4B3/8/8/7K w - - 0 1', { e4: BUFF }); g.b[sqOf('h7')] = P | 8; g.sync(); eq('второй удар дальше по линии', tg(g, 'e4', CHAIN), ['f5-h7']);
g = pos('k7/8/8/8/8/8/8/3B3K w - - 0 1', { d1: CURSE }); console.log('  рикошет с d1:', tg(g, 'd1').join(' ')); eq('рикошет d1–h5–e8', ['e8', 'f7', 'g6'].every(x => tg(g, 'd1').includes(x)), true); eq('рикошет d1–a4–e8', tg(g, 'd1').includes('b5') && tg(g, 'd1').includes('d7'), true); eq('путь через край', via(g, g.legal(3).find(m => sqName(mTo(m)) === 'g6')).map(sqName), ['h5', 'g6']);
g = pos('4k3/8/8/8/8/8/8/3B3K b - - 0 1', { d1: CURSE }); eq('шах рикошетом', g.check(), true); g = pos('8/8/8/8/8/8/4k3/3B3K b - - 0 1', { d1: CURSE }); eq('вплотную не бьёт', g.check(), false);
g = pos('7k/8/8/8/8/8/3P4/2B4K w - - 0 1', { c1: REPH }); eq('через головы', tg(g, 'c1'), ['a3', 'b2', 'e3', 'f4', 'g5']);
// ── ладья
g = pos('7k/8/n7/8/P7/8/8/R6K w - - 0 1', { a1: O1 }); eq('прыжок через фигуру', tg(g, 'a1', ONE), ['a5']);
g = pos('7k/8/8/8/3pp3/4R3/8/7K w - - 0 1', { e3: BUFF }); eq('косой удар', tg(g, 'e3').includes('d4'), true); g = pos('8/8/8/8/3k4/4R3/8/7K b - - 0 1', { e3: BUFF }); eq('шах косым ударом', g.check(), true);
g = pos('7k/8/8/1b6/8/3R4/8/7K b - - 0 1', { d3: CURSE }); eq('броня от слона', tg(g, 'b5').includes('d3'), false); g.s = 0; g.sync(); g = pos('7k/8/8/8/8/8/8/R6K w - - 0 1', { a1: CURSE }); eq('броня: не дальше 5', tg(g, 'a1'), ['a2', 'a3', 'a4', 'a5', 'a6', 'b1', 'c1', 'd1', 'e1', 'f1']);
g = pos('6k1/8/8/8/8/8/8/R6K w - - 0 1', { a1: REPH }); eq('перекос: по диагонали до упора, по прямой на клетку', tg(g, 'a1'), ['a2', 'b1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7', 'h8']); g = pos('8/8/8/8/3k4/8/8/R6K b - - 0 1', { a1: REPH }); eq('шах перекосом', g.check(), true); eq('перекос не сочетается с косым ударом', slotFree(upCode(R, REPH), BUFF), false);
// ── ферзь
g = pos('7k/8/8/8/3P4/8/2N5/Q6K w - - 0 1', { a1: O1 }); eq('подмена (пешку на край нельзя)', tg(g, 'a1', ONE), ['c2']); mv(g, 'a1-c2'); eq('конь на a1', [g.b[0], g.b[sqOf('c2')]], [N, Q]);
g = pos('3k4/8/8/8/8/8/3P4/3Q3K b - - 0 1', { d1: BUFF }); eq('дорогу ферзю: шах сквозь пешку', g.check(), true); g = pos('3k4/8/8/3N4/3P4/8/3B4/3Q3K b - - 0 1', { d1: BUFF }); eq('дорогу ферзю: сквозь любых своих', g.check(), true); g = pos('3k4/8/8/3N4/3p4/8/3B4/3Q3K b - - 0 1', { d1: BUFF }); eq('чужая фигура закрывает', g.check(), false); g = pos('7k/8/8/3n4/8/3N4/3P4/3Q3K w - - 0 1', { d1: BUFF }); eq('сквозь своих рубит чужого', tg(g, 'd1').includes('d5') && tg(g, 'd1').includes('d4') && !tg(g, 'd1').includes('d6'), true);
g = pos('7k/8/8/5p2/3Q4/8/8/7K w - - 0 1', { d4: CURSE }); eq('амазонка', ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'].every(x => tg(g, 'd4').includes(x)), true); eq('амазонка ×2', payout(g.b[sqOf('d4')]), 2 * (9 + PRICE[Q][CURSE]));
g = pos('7k/8/8/3r1p2/3Q4/8/8/7K w - - 0 1', { d4: REPH }); g.b[sqOf('d5')] = 0; g.b[sqOf('d6')] = R | 8; g.b[sqOf('e4')] = P | 8; g.sync(); eq('новая хватка: по прямой издали не рубит, вплотную и конём рубит', [tg(g, 'd4').includes('d6'), tg(g, 'd4').includes('e4'), tg(g, 'd4').includes('f5'), tg(g, 'd4').includes('c6'), tg(g, 'd4').includes('d5')], [false, true, true, true, true]);
// ── король
g = pos('7k/8/8/8/8/8/8/R3K3 w - - 0 1', { e1: O1 }); eq('побег', tg(g, 'e1', ONE), ['c1', 'c3', 'e3', 'g1', 'g3']);
g = pos('7k/8/8/8/8/4K3/8/8 w - - 0 1', { e3: BUFF }); g.b[sqOf('e5')] = P | 8; g.b[sqOf('g5')] = P | 8; g.sync(); eq('длинная рука: только по диагонали', [tg(g, 'e3').includes('e5'), tg(g, 'e3').includes('g5')], [false, true]); g = pos('8/8/8/6k1/8/4K3/8/8 b - - 0 1', { e3: BUFF }); eq('шах длинной рукой', g.check(), true);
g = pos('7k/8/8/8/8/8/8/R3K2R w KQ - 0 1', { e1: REPH }); eq('верхом: диагональ и конь, без прямой', tg(g, 'e1', NORM), ['c2', 'd2', 'd3', 'f2', 'f3', 'g2']); eq('рокировка осталась', tg(g, 'e1').includes('g1'), true);
g = pos('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1', { g8: CURSE }); mv(g, 'a1-a8'); eq('мат, но есть вторая жизнь', g.over(), ''); const L = g.legal(); eq('единственный ход — воскреснуть', [L.length, mKind(L[0])], [1, RESPAWN]); console.log('  воскрес на', sqName(mTo(L[0]))); g.play(L[0]); eq('ладья, поставившая мат, разбилась', g.b[sqOf('a8')], 0); eq('ценности за это никому', [g.bank[0], g.bank[1]], [0, 0]); g.play(g.legal(sqOf('h1'))[0]); console.log('  ходы второй жизни:', tg(g, sqName(g.ks[1])).join(' ')); eq('вторая жизнь: без диагоналей', tg(g, sqName(g.ks[1])).every(x => { const a = sqOf(x), k = g.ks[1]; return (a & 7) === (k & 7) || a >> 3 === k >> 3 }), true);
g = pos('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1'); mv(g, 'a1-a8'); eq('обычный мат', g.over(), 'mate');
{ const g = pos('7r/8/8/8/8/2K5/8/k7 b - - 0 1', { c3: BUFF, a1: CURSE }); const r = g.rebirth(); eq('король бьёт издалека: сам не разбивается', [g.check(), g.killers(1), mKind(r)], [true, [], RESPAWN]); g.move(r); eq('оба короля целы', Array.from(g.b).filter(c => (c & 7) === K).length, 2) }
// ── правила прокачки
g = pos('7k/8/8/8/8/8/P7/R6K w - - 0 1 3 0'); eq('ладья за 3', [g.why(0, O1), g.why(0, BUFF)], ['', 'poor']); g.upgrade(0, O1); eq('сохнет и не ходит', tg(g, 'a1'), []); eq('вторая за ход нельзя', g.why(sqOf('a2'), REPH), 'once'); mv(g, 'a2-a3'); mv(g, 'h8-h7'); eq('высохла', tg(g, 'a1').length > 0, true);
g = pos('7k/8/8/8/8/8/8/R6K w - - 0 1', { a1: [BUFF, REPH] }); eq('вес = фигура + вечная, перефразировка не в счёт', weight(g.b[0]), 5 + PRICE[R][BUFF]);
console.log(bad ? 'FAIL ' + bad : 'все случаи верны: ' + ok);
