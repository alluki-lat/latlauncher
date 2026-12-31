// Project Greenhouse — доступ по приглашению, как в соседних играх: логин из only в games.json, документ grants/placeholdername_{uid} или игра, открытая всем в студии
export const ID = 'placeholdername', KEY = 'AIzaSyAZOIKTInBnwQ_S1Cq80Nz2yeiACcIRwpE', DOC = 'https://firestore.googleapis.com/v1/projects/medieval-1753f/databases/(default)/documents'; const GATE = '0a83526b99233badb09205a2b6ad0edbb40fb22596bf6523a9b08c74d1843042';
export const HOSTED = /\/games\/[^/]+\//.test(location.pathname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const HOME = location.pathname.replace(/games\/[^/]+\/[^/]*$/, '') || './';
const read = () => { try { return JSON.parse(localStorage.getItem('medieval-acc') || 'null') } catch (e) { return null } }, low = s => String(s || '').toLowerCase(); export const account = read;
export async function token() { const a = read(); if (!a || !a.rt) throw 401; if (a.it && a.exp - 60000 > Date.now()) return a.it; const r = await fetch((window.PH_AUTH || 'https://securetoken.googleapis.com/v1/token') + '?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.rt) }); if (!r.ok) throw r.status; const j = await r.json(), b = read() || a; b.it = j.id_token; b.rt = j.refresh_token || b.rt; b.exp = Date.now() + (+j.expires_in || 3600) * 1000; try { localStorage.setItem('medieval-acc', JSON.stringify(b)) } catch (e) { } return b.it }
async function doc(path) { const r = await fetch((window.PH_DOC || DOC) + path, { headers: { Authorization: 'Bearer ' + await token() } }); if (!r.ok) throw r.status; const f = (await r.json()).fields || {}; return k => (f[k] || {}).stringValue || '' }
// '' — можно играть, 'login' — нужен вход в лаунчер, 'inv' — нет приглашения, 'net' — не удалось проверить
export async function access(late) {
  if (!HOSTED && !window.PH_HOSTED) return ''; const a = read(); let g = ''; try { g = localStorage.getItem('lat.gate') } catch (e) { } if (!a || !a.uid || !(a.verified || a.admin) || g !== GATE) return 'login';
  let only = ['null_zxc']; try { const j = await (await fetch(HOME + 'games.json?t=' + Date.now(), { cache: 'no-store' })).json(), e = j.games.find(x => x.id === ID); if (e) only = e.only && e.only.length ? e.only.map(low) : null } catch (e) { }
  if (only) try { if ((await doc('/games/' + ID))('acc') === 'pub') only = null } catch (e) { }
  if (!only) return ''; let granted = false;
  if (!only.includes(low(a.login))) { try { granted = (await doc('/grants/' + ID + '_' + a.uid))('uid') === a.uid } catch (e) { return e === 404 || e === 403 ? 'inv' : 'net' } if (!granted) return 'inv' }
  // логин в localStorage можно подменить, поэтому в фоне сверяемся с аккаунтом на сервере
  if (!granted) doc('/users/' + a.uid).then(f => { const l = low(f('login')); if (l && !only.includes(l)) late('inv') }).catch(() => { }); return '';
}
