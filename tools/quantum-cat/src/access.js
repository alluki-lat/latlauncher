// Ранний доступ, как в Don't Disturb: вход через лаунчер, список аккаунтов — поле only в games.json
const KEY = 'AIzaSyAZOIKTInBnwQ_S1Cq80Nz2yeiACcIRwpE', DOC = 'https://firestore.googleapis.com/v1/projects/medieval-1753f/databases/(default)/documents', GATE = '0a83526b99233badb09205a2b6ad0edbb40fb22596bf6523a9b08c74d1843042', ID = 'quantum-cat';
const read = () => { try { return JSON.parse(localStorage.getItem('medieval-acc') || 'null'); } catch (e) { return null; } };
export const AX = { acc: read(), allow: null, hosted: /\/games\/[^/]+\//.test(location.pathname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname), home: location.pathname.replace(/games\/[^/]+\/[^/]*$/, '') || './', login: () => String((AX.acc && AX.acc.login) || '').toLowerCase() };
async function tok() { const a = read(); if (!a) throw 0; if (a.it && a.exp - 60000 > Date.now()) return a.it; const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.rt) }); if (!r.ok) throw 0; const j = await r.json(); a.it = j.id_token; a.rt = j.refresh_token || a.rt; a.exp = Date.now() + (+j.expires_in || 3600) * 1000; try { localStorage.setItem('medieval-acc', JSON.stringify(a)); } catch (e) {} return a.it; }
export async function access(deny) {
  if (!AX.hosted) return true; let g = ''; try { g = localStorage.getItem('lat.gate'); } catch (e) {}
  if (!AX.acc || !(AX.acc.verified || AX.acc.admin) || g !== GATE) { location.replace(AX.home); return false; }
  AX.allow = ['null_zxc']; try { const ab = new AbortController(), tm = setTimeout(() => ab.abort(), 7000), j = await (await fetch(AX.home + 'games.json?t=' + Date.now(), { cache: 'no-store', signal: ab.signal })).json(), e = j.games.find(x => x.id === ID); clearTimeout(tm); if (e) AX.allow = e.only && e.only.length ? e.only.map(x => String(x).toLowerCase()) : null; } catch (e) {}
  // в студии лаунчера игру могли сделать общедоступной: games/{id} с acc='pub'
  if (AX.allow) try { const r = await fetch(DOC + '/games/' + ID, { headers: { Authorization: 'Bearer ' + await tok() } }); if (r.ok) { const d = await r.json(); if (((d.fields || {}).acc || {}).stringValue === 'pub') AX.allow = null; } } catch (e) {}
  if (!AX.allow) return true;
  // приглашение от друга из лаунчера: grants/{игра}_{uid}
  if (!AX.allow.includes(AX.login())) { let ok = false; try { const r = await fetch(DOC + '/grants/' + ID + '_' + AX.acc.uid, { headers: { Authorization: 'Bearer ' + await tok() } }); if (r.ok) { const d = await r.json(); ok = ((d.fields || {}).uid || {}).stringValue === AX.acc.uid; } } catch (e) {} if (!ok) { deny(); return false; } AX.allow.push(AX.login()); }
  // логин из браузера сверяем с базой
  (async () => { const r = await fetch(DOC + '/users/' + AX.acc.uid, { headers: { Authorization: 'Bearer ' + await tok() } }); if (!r.ok) return; const d = await r.json(), l = String(((d.fields || {}).login || {}).stringValue || '').toLowerCase(); if (l && !AX.allow.includes(l)) deny(); })().catch(() => {});
  return true;
}
