// Осколки — запуск, меню и окна
import { Gfx } from './gfx.js?v=2';
import { Match } from './match.js?v=2';
import { Bot, LEVELS } from './bot.js?v=2';
import { Lab } from './lab.js?v=2';
import { tutor } from './tutor.js?v=2';
import { snd, wake, volume } from './audio.js?v=2';
import { access, HOSTED, HOME, account, ID } from './access.js?v=2';
import { Cloud } from './cloud.js?v=2';
import { Online } from './online.js?v=2';
import { $, IC, SHARD, pic, title, crackSvg, win, shut, toast, untoast, esc, plural, rank, rankSvg, RANKS } from './ui.js?v=2';
import { P, N, B, R, Q, K } from './rules.js?v=2';
export const VER = 2;

const cfg = { v: .8, m: .3, fast: 0, q: 'a', tilt: .45, lvl: 1, side: 2, flip: 1, tc: 1, rated: 1, risk: 1 }; try { Object.assign(cfg, JSON.parse(localStorage.getItem('osk.cfg') || '{}')) } catch (e) { }
const save = () => { try { localStorage.setItem('osk.cfg', JSON.stringify(cfg)) } catch (e) { } }, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const small = Math.min(screen.width, screen.height) < 600, weak = (navigator.deviceMemory || 4) <= 3 || (navigator.hardwareConcurrency || 4) <= 4 && small, QL = cfg.q === 'a' ? (weak ? 0 : touch ? 1 : 2) : +cfg.q;
const X = window.OSK = { cfg, save, snd, toast, scr: 'load', match: null, lab: null, ver: VER }; let G, dprK = 1;

// ── загрузка ──
$('load').querySelector('.tt').innerHTML = title(); const prog = k => { $('lb').style.width = k * 100 + '%' }; prog(.15);
const fatal = (t, b) => { $('lt').innerHTML = `${t}<br><br>${b || ''}`; $('load').querySelector('i').style.display = 'none' };
const back = `<a class="btn" style="text-decoration:none" href="${HOME}">Открыть лаунчер</a>`;
(async () => {
  try {
    const why = await access(w => { if (w) location.replace(HOME) }); if (why) return fatal({ login: 'Игра открывается из LAT Launcher. Войди там в свой аккаунт и запусти её снова.', inv: 'Пока это игра по приглашению. Попроси друга, у которого она есть, нажать в лаунчере «Пригласить друга».', net: 'Не получилось проверить приглашение. Проверь интернет и обнови страницу.' }[why], why === 'net' ? '<button class="btn" onclick="location.reload()">Обновить</button>' : back); prog(.35);
    try { G = X.gfx = new Gfx($('cv'), { q: QL, calm }) } catch (e) { return fatal('Не запустилась 3D-графика. Включи аппаратное ускорение в браузере или открой игру в другом.', back) } G.snd = snd; G.speed = cfg.fast ? 1.7 : 1; G.tilt = cfg.tilt; await Promise.all([G.load(VER), document.fonts ? document.fonts.load('900 20px Com', 'Осколки') : 0]); prog(.8); X.bot = new Bot(); X.cloud = new Cloud(X); X.net = new Online(X); volume(cfg.v, cfg.m);
    size(); menu(); requestAnimationFrame(loop); await new Promise(r => setTimeout(r, 60)); prog(1); X.cloud.init().then(() => { who(); X.net.boot() }).catch(() => { }); setTimeout(() => { $('load').classList.add('off'); setTimeout(() => $('load').remove(), 600) }, 250); window.OSK_OK = 1;
  } catch (e) { console.error(e); fatal('Не удалось запустить игру. Обнови страницу.<br><small>' + esc(e && e.message || e) + '</small>') }
})();

// ── кадр ──
let lt = 0, slow = 0, cnt = 0, idle = 0;
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - lt) / 1000, dt = Math.min(.05, raw); lt = t; if (document.hidden) { return } if (X.match) X.match.tick(Math.min(1.5, raw)); const live = G.tick(dt); if (!live) return; if (live === 2 && t - idle < 45) return; idle = t; G.draw();
  // если кадры идут тяжело, понижаем чёткость
  if (raw < .25 && live !== 2) { cnt++; slow += raw; if (cnt >= 50) { const f = slow / cnt; cnt = slow = 0; if (f > .030 && dprK > .55 && !window.OSK_TEST) { dprK *= .82; size() } } }
}
setInterval(() => { if (document.hidden && X.match) X.match.tick(1) }, 1000);
let sz = 0; function size() { const w = innerWidth, h = innerHeight, mx = [1.25, 2, 2][QL]; const land = w > h * 1.05 && w > 560; document.body.className = land ? 'land' : 'port'; G.size(w, h, Math.max(.6, Math.min(devicePixelRatio || 1, mx) * dprK)); if (G.mode === 'menu') G.menu(!land); else X.layout(1) }
addEventListener('resize', () => { clearTimeout(sz); sz = setTimeout(() => { if (G) size() }, 60) }); addEventListener('orientationchange', () => setTimeout(() => G && size(), 350));
let lr = ''; X.layout = now => { const h = $('hole'); if (!h || G.mode !== 'game') return; const r = h.getBoundingClientRect(), pd = document.body.classList.contains('port') ? 2 : 14; lr = [r.top, r.left, r.width, r.height].map(Math.round).join(); G.frame({ t: r.top + pd, l: r.left + pd, r: innerWidth - r.right + pd, b: innerHeight - r.bottom + pd }, now) };
X.fit = () => { const r = $('hole').getBoundingClientRect(), k = [r.top, r.left, r.width, r.height].map(Math.round).join(); if (k !== lr) X.layout(0) };

// ── меню ──
function who() { const e = $('who'); if (!e) return; const p = X.cloud.me; e.innerHTML = `${rankSvg(p.r)}<span><b>${esc(p.nick)}</b><small class="num">${p.r} Эло</small></span>` }
X.who = who;
function menu() {
  X.scr = 'menu'; document.body.dataset.scr = 'menu'; X.net?.leave(); if (X.match) { X.match.leave(); X.match = null } if (X.lab) { X.lab.leave(); X.lab = null } $('game').classList.add('hide'); $('fly').classList.remove('on'); shut(1); const land = document.body.classList.contains('land'); G.clear(); G.menu(!land);
  let sv = null; try { sv = JSON.parse(localStorage.getItem('osk.save') || 'null') } catch (e) { } const md = (a, t, b, d, c = '') => `<button class="mode" data-a="${a}">${pic(t)}<b>${b}</b><span>${d}</span>${c}</button>`;
  $('menu').classList.remove('hide'); $('menu').innerHTML = `<div id="mtop"><button class="ib" data-a="home" aria-label="В лаунчер">${IC.back}</button><button id="who" data-a="rating"></button></div><div id="mhead">${title()}<p>Шахматы, где осколки чужих фигур делают сильнее твои</p></div><div id="mside"><div id="modes">${sv && sv.log && sv.log.length ? `<button class="btn s" data-a="cont">Продолжить партию${sv.o.mode === 'bot' ? ' с ботом' : ''}</button>` : ''}${md('random', N, 'Случайный соперник', 'Партия на рейтинг, 10 минут на игрока', crackSvg)}${md('friend', B, 'С другом', 'Из списка, по ссылке или на одном экране')}${md('bot', R, 'Против бота', 'Шесть уровней, от глины до золота')}</div><div id="mbot"><button class="mb" data-a="lab">${IC.book}Прокачки</button><button class="mb" data-a="rating">${IC.cup}Рейтинг</button><button class="mb" data-a="tut">${IC.q}Обучение</button><button class="mb" data-a="set">${IC.gear}Настройки</button></div></div>`; who();
}
X.menu = menu;
function play(m, how) { shut(1); if (X.match && X.match !== m) X.match.leave(); if (X.lab) { X.lab.leave(); X.lab = null } X.scr = 'game'; $('menu').classList.add('hide'); $('menu').innerHTML = ''; $('fly').classList.remove('on'); $('pan').innerHTML = ''; X.match = m; m.ph = ''; m.begin(how).then(() => m.ready && !m.gone && m.ready()); return m }
X.play = play;

const seg = (k, L) => `<div class="seg">${L.map(([v, n]) => `<button class="btn s${cfg[k] === v ? ' on' : ''}" data-set="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
const W = {
  bot() { win('Против бота', { body: `<div class="lst">${LEVELS.map((l, i) => `<button class="lv${cfg.lvl === i ? ' on' : ''}" data-set="lvl" data-v="${i}">${rankSvg(RANKS[i][0])}<b>${l.n}</b><span>${l.d}</span></button>`).join('')}</div><h3>Твой цвет</h3>${seg('side', [[0, 'Белые'], [2, 'Случайно'], [1, 'Тёмные']])}<div class="row"><button class="btn" data-a="gobot">Начать партию</button></div><p style="margin:12px 0 0">Партии с ботом рейтинг не меняют. Ход можно вернуть.</p>` }) },
  friend() { win('С другом', { body: `<div id="frl" class="lst"><p>Загружаю список друзей…</p></div><h3>Время на партию</h3>${seg('tc', [[0, '5 мин + 3 с'], [1, '10 мин + 5 с'], [2, 'Без часов']])}<h3>Рейтинг</h3>${seg('rated', [[1, 'На рейтинг'], [0, 'Без рейтинга']])}<div class="row"><button class="btn" data-a="room">${IC.share}Создать ссылку</button><button class="btn s" data-a="code">Ввести код</button></div><div class="row"><button class="btn s" data-a="hot">Играть вдвоём на этом экране</button></div>` }); X.net.friends($('frl')) },
  set() { win('Настройки', { body: `<div class="set"><label>Звуки<input type="range" min="0" max="1" step=".05" value="${cfg.v}" data-rng="v"></label><label>Музыка<input type="range" min="0" max="1" step=".05" value="${cfg.m}" data-rng="m"></label><label>Наклон камеры<input type="range" min="0" max="1" step=".02" value="${cfg.tilt}" data-rng="tilt"><small>Левее — доска под углом, правее — вид сверху</small></label><div><b>Отмечать мои фигуры в опасности</b><div style="height:6px"></div>${seg('risk', [[1, 'Да'], [0, 'Нет']])}</div><div><b>Анимации</b><div style="height:6px"></div>${seg('fast', [[0, 'Обычные'], [1, 'Быстрые']])}</div><div><b>Графика</b><div style="height:6px"></div>${seg('q', [['a', 'Авто'], ['0', 'Легче'], ['1', 'Средняя'], ['2', 'Лучшая']])}<p style="margin:6px 0 0;font-size:14.5px">Новая графика включится после перезапуска игры.</p></div></div>` }) },
  gm() { const m = X.match; if (!m) return; const net = m.o.mode === 'net'; win('Партия', { body: `<div class="lst">${m.canUndo() ? `<button class="btn s" data-a="undo">${IC.undo}Вернуть ход</button>` : ''}${net && !m.res ? `<button class="btn s" data-a="draw">${IC.hand}Предложить ничью</button>` : ''}${m.o.mode !== 'tut' && !m.res ? `<button class="btn s r" data-a="resign">${IC.flag}Сдаться</button>` : ''}<button class="btn s" data-a="help">${IC.q}Правила коротко</button><button class="btn s" data-a="set">${IC.gear}Настройки</button>${net && !m.res ? '' : `<button class="btn s" data-a="tomenu">${IC.back}В меню</button>`}</div>` }) },
  help() { win('Правила коротко', { body: `<p>Это обычные шахматы: цель — мат. Но за каждую срубленную фигуру ты получаешь её вес в ценности.</p><div class="kv"><span>Пешка</span><b>1</b><span>Конь и слон</span><b>3</b><span>Ладья</span><b>5</b><span>Ферзь</span><b>9</b></div><h3>Прокачка</h3><p>В свой ход перед ходом можно прокачать одну фигуру. В этот ход она сохнет, поэтому ходить надо другой.</p><div class="kinds"><div><i style="background:var(--paper)"></i><p><b>Разовая</b>: ярлык. Сгорает, когда используешь.</p></div><div><i style="background:var(--gold)"></i><p><b>Вечная</b>: золотой шов. С проклятием шов красный.</p></div><div><i style="background:var(--cob)"></i><p><b>Перефразировка</b>: роспись. Новое правило вместо старого.</p></div></div><p style="margin-top:12px">На фигуре помещается по одной прокачке каждого вида. Вечная делает фигуру тяжелее на свою цену: срубят её, и вложенное достанется врагу. Разовая и перефразировка вес не меняют.</p><p>Разовым приёмом и вторым ударом за ход короля не рубят, поэтому шаха они не дают.</p>` }) },
  async rating() { const p = X.cloud.me, k = rank(p.r); win('Рейтинг', { body: `<div class="it me" style="grid-template-columns:52px minmax(0,1fr) auto">${rankSvg(p.r).replace('class="rk"', 'class="rk" width="48" height="48"')}<div><b>${esc(p.nick)}</b><small>${k.n}${k.i < 5 ? `, до ранга «${RANKS[k.i + 1][1]}» ${RANKS[k.i + 1][0] - p.r}` : ''}</small></div><b class="num" style="font-size:26px;font-weight:900">${p.r}</b></div><p style="margin:10px 2px 4px">${p.g ? `Побед ${p.w}, поражений ${p.l}, ничьих ${p.d}. Лучший рейтинг ${p.pk}.` : 'Сыграй первую партию на рейтинг. Все начинают с 1000.'}</p>${X.cloud.ok ? '' : '<p>Рейтинг пока только на этом устройстве: записать его в аккаунт не вышло. Игра попробует снова при следующем запуске.</p>'}<h3>Лучшие игроки</h3><div id="top" class="lst"><p>Загружаю…</p></div>` }); const L = await X.cloud.top().catch(() => null), e = $('top'); if (!e) return; e.innerHTML = !L ? '<p>Не получилось загрузить список. Попробуй позже.</p>' : !L.length ? '<p>Пока никто не сыграл на рейтинг. Будь первым.</p>' : L.map((q, i) => `<div class="it${q.uid === p.uid ? ' me' : ''}"><b class="num" style="min-width:1.6em">${i + 1}</b><div><b>${esc(q.nick)}</b><small>${rank(q.r).n}, ${q.g} ${plural(q.g, 'партия', 'партии', 'партий')}</small></div><b class="num">${q.r}</b></div>`).join('') },
};
X.W = W;
// итог партии
const WHY = { mate: 'Мат', time: 'Кончилось время', resign: 'Соперник сдался', resigned: 'Ты сдался', left: 'Соперник вышел из партии', stale: 'Пат: ходить нечем', rep: 'Позиция повторилась трижды', fifty: '50 ходов без взятий и ходов пешек', dead: 'Мат уже никому не поставить', agree: 'По согласию' };
X.result = (m, res, why, my) => {
  const h = m.o.mode === 'hot', t = res === .5 ? 'Ничья' : h ? (res ? 'Белые победили' : 'Тёмные победили') : my ? 'Победа' : 'Поражение', w = why === 'resign' ? (h ? 'Соперник сдался' : my ? 'Соперник сдался' : 'Ты сдался') : why === 'time' ? (h ? 'Кончилось время' : my ? 'У соперника кончилось время' : 'У тебя кончилось время') : why === 'left' && !my ? 'Ты вышел из партии' : WHY[why] || '', s = h ? 0 : m.me, e = m.o.elo;
  win(t, { body: `<div class="res"><p>${w}</p>${e ? `<div class="elo num"><span id="eln">${e.from}</span><em class="${e.d >= 0 ? 'up' : 'dn'}">${e.d >= 0 ? '+' : '−'}${Math.abs(e.d)}</em></div><p>${rank(e.from + e.d).n}</p>` : ''}</div><div class="kv" style="margin:8px 0 4px"><span>Ходов</span><b class="num">${Math.ceil(m.log.length / 2)}</b><span>${h ? 'Ценности у белых за партию' : 'Собрано ценности'}</span><b class="num">${m.gold[s]}</b><span>${h ? 'Прокачек у белых' : 'Куплено прокачек'}</span><b class="num">${m.ups[s]}</b></div><div class="row"><button class="btn" data-a="again">${m.o.mode === 'net' ? 'Реванш' : 'Ещё партию'}</button><button class="btn s" data-a="look">${IC.eye}Доска</button><button class="btn s" data-a="tomenu">В меню</button></div>` }); if (e && !calm) { const a = e.from, t0 = performance.now(), go = () => { const x = $('eln'); if (!x) return; const k = Math.min(1, (performance.now() - t0 - 400) / 900); x.textContent = Math.round(a + e.d * Math.max(0, k)); if (k < 1) requestAnimationFrame(go) }; go() } else if (e) $('eln').textContent = e.from + e.d;
};

const taste = () => 1 + (Math.random() * 2e9 | 0);// какие прокачки бот любит в этой партии
const goBot = () => { const me = cfg.side === 2 ? (Math.random() < .5 ? 0 : 1) : cfg.side, l = LEVELS[cfg.lvl], nk = X.cloud.me.nick; save(); play(new Match(X, { mode: 'bot', me, lvl: cfg.lvl, taste: taste(), names: me ? [l.n, nk] : [nk, l.n], sub: me ? ['Бот', ''] : ['', 'Бот'] })) };
const goHot = () => play(new Match(X, { mode: 'hot', flip: cfg.flip, names: ['Белые', 'Тёмные'], sub: ['Игрок 1', 'Игрок 2'] }));
const A = {
  home() { location.href = HOSTED ? HOME : './' }, close() { shut() }, tomenu() { const m = X.match; if (m && m.o.mode === 'net' && !m.res) return; menu() }, bot: W.bot, friend: W.friend, set: W.set, gm: W.gm, help: W.help, rating: W.rating, gobot: goBot, hot: goHot, random() { X.net.random() }, room() { X.net.room() }, code() { X.net.ask() },
  lab() { $('menu').classList.add('hide'); $('menu').innerHTML = ''; X.scr = 'lab'; X.lab = new Lab(X); X.lab.open() }, labx() { menu() }, tut() { play(tutor(X)) }, cont() { let q = null; try { q = JSON.parse(localStorage.getItem('osk.save') || 'null') } catch (e) { } if (!q) return menu(); const m = new Match(X, q.o); m.restore(q); play(m, 'put') },
  again() { const m = X.match; if (!m) return; if (m.o.mode === 'net') return X.net.rematch(); if (m.o.mode === 'hot') return goHot(); if (cfg.side === 2) return play(new Match(X, { ...m.o, me: m.me ^ 1, taste: taste(), names: [...m.o.names].reverse(), sub: [...m.o.sub].reverse() })); goBot() }, look() { shut(1); toast('Меню партии — в правом нижнем углу', { ms: 2200 }) },
  undo() { shut(); X.match.undo() }, resign() { win('Сдаться?', { body: `<p>Партия закончится твоим поражением${X.match.o.rated ? ', рейтинг уменьшится' : ''}.</p><div class="row"><button class="btn" data-a="close">Играть дальше</button><button class="btn s r" data-a="resign2">Сдаться</button></div>` }) }, resign2() { shut(1); const m = X.match; if (!m || m.res) return; if (m.o.mode === 'net') return X.net.resign(); m.end((m.o.mode === 'hot' ? m.g.s : m.me) ? 1 : 0, 'resign') }, draw() { shut(); X.net.offerDraw() }, drawok() { untoast(); X.net.acceptDraw() }, drawno() { untoast(); X.net.declineDraw() },
  fin() { X.match?.fin() }, swap() { const m = X.match; m.swap ^= 1; m.slot = -1; m.moves(); m.panel() }, tip() { X.match?.tip() },
};
X.A = A;
document.addEventListener('click', e => {
  wake(); const t = e.target.closest('[data-a],[data-set],[data-buy],[data-k],[data-tab]'); if (!t) { if (e.target.id === 'dlg' && !$('dlg').dataset.hard) shut(); return } const d = t.dataset;
  if (d.buy !== undefined) return X.match?.buy(+d.buy); if (d.k !== undefined) { if (X.lab) return X.lab.choose(+d.k); if (t.closest('.ro')) return; return X.match?.choose(+d.k) } if (d.tab !== undefined) { snd('click'); return X.lab?.tab(+d.tab) }
  if (d.set) { snd('click'); cfg[d.set] = d.set === 'q' ? d.v : +d.v; save(); t.parentElement.querySelectorAll('.on').forEach(x => x.classList.remove('on')); t.classList.add('on'); if (d.set === 'fast') G.speed = cfg.fast ? 1.7 : 1; if (d.set === 'risk') X.match?.tints(); return } if (d.a) { snd(d.a === 'close' ? 'click' : 'open'); X.net?.act(d.a, d) || A[d.a]?.(d) }
});
document.addEventListener('input', e => { const k = e.target.dataset?.rng; if (!k) return; cfg[k] = +e.target.value; save(); volume(cfg.v, cfg.m); if (k === 'tilt') { G.tilt = cfg.tilt; X.layout(1) } });

// ── доска: нажатие, перетаскивание, наведение ──
const cv = $('cv'); let dn = null;
cv.addEventListener('pointerdown', e => {
  wake(); if (e.button > 0) return; const q = G.pick(e.clientX, e.clientY); if (X.scr === 'menu') { if (q.fig >= 0) G.poke(q.fig); return } const m = X.match; if (!m || m.gone) return; dn = { x: e.clientX, y: e.clientY, q, id: e.pointerId, drag: 0, sq: -1, was: m.sel }; const i = q.fig >= 0 && !(m.sel >= 0 && m.tg.has(q.tile) && !(m.tg.get(q.fig)?.ring)) ? q.fig : -1, c = i >= 0 ? m.g.b[i] : 0;
  if (c && m.act() && !m.chain && (c >> 3 & 1) === m.g.s && !m.swap) { dn.sq = i; if (m.sel !== i) { m.pickup(i); dn.new = 1 } } try { cv.setPointerCapture(e.pointerId) } catch (x) { }
});
cv.addEventListener('pointermove', e => {
  const m = X.match; if (!m || m.gone) return; if (!dn) { if (touch || m.sel < 0) return; const q = G.pick(e.clientX, e.clientY), h = m.tg.has(q.fig) ? q.fig : m.tg.has(q.tile) ? q.tile : -1; if (h !== m.hov) { m.hov = h; m.tints(); cv.style.cursor = h >= 0 ? 'pointer' : '' } return } if (dn.sq < 0 || m.sel !== dn.sq) return;
  if (!dn.drag && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > (touch ? 14 : 7)) dn.drag = 1; if (dn.drag) { const p = G.pick(e.clientX, e.clientY - (e.pointerType === 'touch' ? 26 : 0)); G.drag(dn.sq, p.p); const h = m.tg.has(p.tile) ? p.tile : -1; if (h !== m.hov) { m.hov = h; m.tints() } dn.t = p.tile }
});
const up = e => { const m = X.match, d = dn; dn = null; if (!d || !m || m.gone) return; if (d.drag) { m.tap(e.type === 'pointercancel' ? -1 : d.t ?? -1, -1, 1); return } if (e.type === 'pointercancel') return; if (d.sq >= 0 && d.new) return; m.tap(d.q.tile, d.q.fig) }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('dlg').classList.contains('hide')) { if (!$('dlg').dataset.hard) shut() } else if (X.match) X.match.unpick() } });
addEventListener('contextmenu', e => { if (e.target === cv) e.preventDefault() });
