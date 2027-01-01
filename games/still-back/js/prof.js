// Still back — личный каталог: какие аномалии обозначены, внешность, рекорды. Хранится в браузере и, если получилось, в аккаунте лаунчера
import { AN } from './an.js?v=1';
import { HATS, COLS } from './look.js?v=1';
import { account, token, DOC, HOSTED } from './access.js?v=1';
const A0 = account(), KEY = 'sb.prof' + (A0 && A0.uid ? '.' + A0.uid : ''), LS = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem(KEY) || 'null'); localStorage.setItem(KEY, JSON.stringify(v)) } catch (e) { return null } };
const n = v => Number.isFinite(+v) ? Math.max(0, Math.round(+v)) : 0, fresh = () => ({ v: 1, an: {}, look: { col: 1, hat: 'no' }, top: 0, runs: 0, wins: 0, signs: 0, ts: 0 });
/** привести запись к правильному виду: из облака или старой версии может прийти что угодно */
function fix(p) { const f = fresh(); if (!p || typeof p !== 'object') return f; for (const k in p.an || {}) if (AN[k]) f.an[k] = { n: n(p.an[k] && p.an[k].n) || 1, t: n(p.an[k] && p.an[k].t) }; f.look = { col: n(p.look && p.look.col) % COLS.length, hat: p.look && HATS[p.look.hat] && open(p.look.hat, f.an) ? p.look.hat : 'no' }; for (const k of ['top', 'runs', 'wins', 'signs', 'ts']) f[k] = n(p[k]); f.top = Math.min(4, f.top); return f }
/** шапки открываются за число разных аномалий в каталоге */
export const NEEDH = { no: 0, cone: 0, helm: 2, boat: 4, phones: 7, ears: 10, top: 14, bulb: 19, crown: 27 };
export const count = a => Object.keys(a || prof.an).length, open = (h, a) => count(a) >= (NEEDH[h] || 0);
export const prof = fix(LS()); const hooks = []; export const onProf = f => hooks.push(f);
let tm = 0; export function save() { prof.ts = Date.now(); LS(prof); clearTimeout(tm); tm = setTimeout(push, 1500) }
/** записать аномалию. Возвращает true, если она новая */
export function note(k, sec) { if (!AN[k]) return false; const e = prof.an[k], nw = !e; prof.an[k] = { n: (e ? e.n : 0) + 1, t: sec ? e && e.t ? Math.min(e.t, Math.round(sec)) : Math.round(sec) : e ? e.t : 0 }; if (!AN[k].wild) prof.signs++; save(); return nw }
const base = () => window.SB_DOC || DOC, live = () => { const a = account(); return (HOSTED || window.SB_DOC) && a && a.uid ? a.uid : '' };
async function push() { const u = live(); if (!u) return; try { const r = await fetch(`${base()}/users/${u}?updateMask.fieldPaths=sbk&currentDocument.exists=true`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await token() }, body: JSON.stringify({ fields: { sbk: { stringValue: JSON.stringify(prof) } } }) }); if (!r.ok) throw r.status } catch (e) { } }
/** подтянуть каталог с другого устройства: записи складываем, остальное берём из свежей */
export async function pull() { const u = live(); if (!u) return; try { const r = await fetch(`${base()}/users/${u}`, { headers: { Authorization: 'Bearer ' + await token() } }); if (!r.ok) return; const f = (await r.json()).fields || {}, s = f.sbk && f.sbk.stringValue; if (!s) { if (prof.ts) push(); return } const c = fix(JSON.parse(s)), a = c.ts > prof.ts ? c : prof, b = a === c ? { ...prof } : c, an = { ...b.an }; for (const k in a.an) an[k] = an[k] ? { n: Math.max(an[k].n, a.an[k].n), t: Math.min(an[k].t || 1e9, a.an[k].t || 1e9) % 1e9 } : a.an[k]; const same = JSON.stringify(c.an) === JSON.stringify(an) && a === c; Object.assign(prof, JSON.parse(JSON.stringify(a)), { an, top: Math.max(a.top, b.top), runs: Math.max(a.runs, b.runs), wins: Math.max(a.wins, b.wins), signs: Math.max(a.signs, b.signs) }); LS(prof); if (!same) push(); for (const h of hooks) h() } catch (e) { } }
