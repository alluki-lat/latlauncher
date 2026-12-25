// Звук: микрофон, запись, интонации, «голос из коробки», клон ElevenLabs, мозг Gemini, эффекты
export const SR = 24000;
let AC = null, master, boxBus, sfxBus, boxAn; const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export function ac() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); master = AC.createDynamicsCompressor(); master.threshold.value = -10; master.connect(AC.destination);
    boxBus = AC.createGain(); boxAn = AC.createAnalyser(); boxAn.fftSize = 1024; boxBus.connect(boxAn); boxAn.connect(master); sfxBus = AC.createGain(); sfxBus.gain.value = .5; sfxBus.connect(master); }
  if (AC.state !== 'running') AC.resume().catch(() => {}); return AC;
}
const tmp = new Float32Array(1024);
export function anLevel(an) { if (!an) return 0; an.getFloatTimeDomainData(tmp.length === an.fftSize ? tmp : an.b || (an.b = new Float32Array(an.fftSize))); const b = tmp.length === an.fftSize ? tmp : an.b; let s = 0; for (let i = 0; i < b.length; i++) s += b[i] * b[i]; return cl((Math.sqrt(s / b.length) - .008) * 6.5, 0, 1); }
export const boxLevel = () => anLevel(boxAn);
export const boxWave = () => { if (!boxAn) return null; boxAn.getFloatTimeDomainData(tmp); let m = 0; for (let i = 0; i < 1024; i += 8) m = Math.max(m, Math.abs(tmp[i])); return m > .01 ? tmp : null; };

// ---------- микрофон ----------
export const MIC = { on: false, stream: null, live: null, an: null, rec: null, pre: [], lvl: 0, err: '' };
const WK = `class C extends AudioWorkletProcessor{process(i){const c=i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('cap',C)`;
export async function openMic() {
  if (MIC.on) return true; ac();
  try { MIC.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); }
  catch (e) { MIC.err = e && e.name === 'NotFoundError' ? 'Микрофон не найден.' : /Android/i.test(navigator.userAgent) ? 'Микрофон закрыт. Настройки телефона → Приложения → Chrome → Разрешения → Микрофон, потом перезапусти игру.' : /iPad|iPhone|Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? 'Микрофон закрыт. Нажми «аА» в адресной строке → Настройки веб-сайта → Микрофон → Разрешить.' : 'Нет доступа к микрофону. Разреши его в настройках сайта и нажми ещё раз.'; return false; }
  const src = AC.createMediaStreamSource(MIC.stream); MIC.an = AC.createAnalyser(); MIC.an.fftSize = 1024; src.connect(MIC.an);
  const u = URL.createObjectURL(new Blob([WK], { type: 'text/javascript' })); await AC.audioWorklet.addModule(u); const n = new AudioWorkletNode(AC, 'cap', { numberOfOutputs: 1 }); src.connect(n); const z = AC.createGain(); z.gain.value = 0; n.connect(z); z.connect(AC.destination);
  n.port.onmessage = e => { const c = e.data; if (MIC.rec) MIC.rec.push(c); else { MIC.pre.push(c); if (MIC.pre.length > AC.sampleRate * .18 / 128) MIC.pre.shift(); } };
  // один поток микрофона: в живой чат он идёт через заслонку, а не через копию (так надёжнее в Safari)
  const d = AC.createMediaStreamDestination(); MIC.gate = AC.createGain(); MIC.gate.gain.value = 0; src.connect(MIC.gate); MIC.gate.connect(d); MIC.live = d.stream; MIC.src = src; MIC.node = n; AC.resume().catch(() => {}); MIC.on = true; return true;
}
let gOn = false; export function micGate(on) { if (!MIC.gate || gOn === on) return; gOn = on; MIC.gate.gain.setTargetAtTime(on ? 1 : 0, AC.currentTime, .012); }
export const micLevel = () => MIC.on ? anLevel(MIC.an) : 0;
export function recStart() { MIC.rec = MIC.pre.slice(); MIC.pre = []; }
export async function recStop() { const r = MIC.rec; MIC.rec = null; if (!r || !r.length) return new Float32Array(0); let n = 0; for (const c of r) n += c.length; const f = new Float32Array(n); n = 0; for (const c of r) { f.set(c, n); n += c.length; } return resample(f, AC.sampleRate, SR); }
export async function resample(f, a, b) { if (a === b || !f.length) return f; const o = new OfflineAudioContext(1, Math.max(1, Math.round(f.length * b / a)), b), bf = o.createBuffer(1, f.length, a); bf.copyToChannel(f, 0); const s = o.createBufferSource(); s.buffer = bf; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0); }

// ---------- форматы ----------
export const toI16 = f => { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) o[i] = cl(f[i], -1, 1) * 32767; return o; };
export const toF32 = i => { i = i instanceof Int16Array ? i : i instanceof ArrayBuffer ? new Int16Array(i) : new Int16Array(i.buffer.slice(i.byteOffset, i.byteOffset + i.byteLength)); const o = new Float32Array(i.length); for (let k = 0; k < i.length; k++) o[k] = i[k] / 32768; return o; };
export function wav(i16, sr = SR) { const h = new DataView(new ArrayBuffer(44)), w = (o, s) => { for (let i = 0; i < s.length; i++) h.setUint8(o + i, s.charCodeAt(i)); }; w(0, 'RIFF'); h.setUint32(4, 36 + i16.length * 2, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, sr, true); h.setUint32(28, sr * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, i16.length * 2, true); return new Blob([h.buffer, i16], { type: 'audio/wav' }); }
const b64 = async bl => { const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };

// ---------- обработка ----------
const rms = f => { let s = 0, n = 0; for (let i = 0; i < f.length; i += 2) if (Math.abs(f[i]) > .008) { s += f[i] * f[i]; n++; } return Math.sqrt(s / (n || 1)); };
export function trim(f, th = .012) { const w = 240; let a = 0, b = f.length; const e = i => { let m = 0; for (let k = i; k < Math.min(f.length, i + w); k++) m = Math.max(m, Math.abs(f[k])); return m; }; while (a < b && e(a) < th) a += w; while (b > a && e(Math.max(0, b - w)) < th) b -= w; a = Math.max(0, a - 1200); b = Math.min(f.length, b + 2000); return b - a < 1600 ? f.slice(0, 0) : f.slice(a, b); }
export function norm(f, t = .13) { const g = Math.min(14, t / (rms(f) || 1)), o = new Float32Array(f.length); for (let i = 0; i < f.length; i++) o[i] = Math.tanh(f[i] * g * 1.1) / 1.1; return o; }
function bq(f, type, fr, q = .707) { const w = 2 * Math.PI * fr / SR, c = Math.cos(w), al = Math.sin(w) / 2 / q; let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al; if (type === 'hp') { b0 = (1 + c) / 2; b1 = -1 - c; b2 = b0; } else { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } const o = new Float32Array(f.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < f.length; i++) { const x = f[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o; }
// высота голоса без изменения скорости (WSOLA + пересэмплирование)
export function pitch(f, semi) {
  if (!semi || f.length < 4000) return f; const p = Math.pow(2, semi / 12), N = 960, H = N / 2, S = 240, out = new Float32Array(Math.ceil(f.length * p) + N), win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  let pos = 0, o = 0; while (o + N < out.length) { const ideal = Math.round(o / p); if (ideal + N + S >= f.length) break; let best = ideal, bv = -1e9; if (o) for (let d = -S; d <= S; d += 4) { const a = ideal + d; if (a < 0 || a + H >= f.length) continue; let c = 0; for (let k = 0; k < H; k += 5) c += f[a + k] * f[pos + H + k]; if (c > bv) { bv = c; best = a; } } for (let k = 0; k < N; k++) out[o + k] += f[best + k] * win[k]; pos = best; o += H; if (pos + H * 2 + S >= f.length) break; }
  const L = Math.floor(o / p), r = new Float32Array(L); for (let i = 0; i < L; i++) { const x = i * p, k = x | 0; r[i] = out[k] + (out[k + 1] - out[k]) * (x - k); } return r;
}
// одинаковая обработка для живого и для ИИ: по качеству звука их не различить
export function boxify(f, mods = []) {
  f = norm(trim(f)); if (!f.length) return f; if (mods.includes('short')) f = f.slice(0, SR * 3); if (mods.includes('helium')) f = pitch(f, 6); if (mods.includes('bass')) f = pitch(f, -5);
  const ns = mods.includes('noise') ? .05 : .006, pad = SR * .22 | 0, tail = mods.includes('echo') ? SR : pad, o = new Float32Array(f.length + pad + tail); for (let i = 0; i < f.length; i++) o[i + pad] = f[i];
  if (mods.includes('echo')) for (const [d, g] of [[.17, .5], [.36, .34], [.58, .2]]) { const k = d * SR | 0; for (let i = o.length - 1; i >= k; i--) if (i - k - pad >= 0 && i - k - pad < f.length) o[i] += f[i - k - pad] * g; }
  // картон: чуть глуше, отражение от стенки
  const d1 = 70, d2 = 151; for (let i = o.length - 1; i > d2; i--) o[i] += o[i - d1] * .22 + o[i - d2] * .13; let q = bq(bq(bq(o, 'hp', 190), 'lp', 4300), 'lp', 5200);
  let cr = 0; for (let i = 0; i < q.length; i++) { const e = Math.min(1, i / 1500, (q.length - i) / 1500); if (ns > .02 && Math.random() < .0006) cr = Math.random() * .5; cr *= .96; q[i] = cl((q[i] * 1.15 + (Math.random() * 2 - 1) * (ns + cr)) * (ns > .02 && Math.sin(i / SR * 9) > .985 ? .15 : 1), -1, 1) * e; } return q;
}
export function play(f, bus = 'box', gain = 1) { ac(); if (!f.length) return Promise.resolve(); const b = AC.createBuffer(1, f.length, SR); b.copyToChannel(f, 0); const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = gain; s.connect(g); g.connect(bus === 'box' ? boxBus : bus && bus.connect ? bus : sfxBus); if (bus && bus.connect) g.connect(master); s.start(); return new Promise(r => { s.onended = r; setTimeout(r, f.length / SR * 1000 + 400); }); }
export function mkAn() { ac(); const a = AC.createAnalyser(); a.fftSize = 1024; return a; }
// чужой живой голос
export function remote(stream) { ac(); const el = new Audio(); el.srcObject = stream; el.autoplay = true; el.playsInline = true; el.play().catch(() => { const k = () => { el.play().catch(() => {}); removeEventListener('pointerdown', k); }; addEventListener('pointerdown', k); }); const an = mkAn(); try { AC.createMediaStreamSource(stream).connect(an); } catch (e) {} return { el, an }; }

// ---------- кошачий лепет для бота ----------
const VOW = { а: [820, 1250], я: [780, 1500], о: [520, 880], ё: [500, 1150], у: [330, 700], ю: [330, 1050], э: [560, 1750], е: [470, 1900], и: [310, 2250], ы: [350, 1500] };
export function babble(text, f0 = 270) { const L = text.toLowerCase(), out = []; let ph = 0, z = [0, 0, 0, 0], q = /\?/.test(text); const n = L.length; for (let i = 0; i < n; i++) { const c = L[i], v = VOW[c], len = v ? .085 : /[а-я]/.test(c) ? .034 : /[.,!?…]/.test(c) ? .16 : .035, N = len * SR | 0, f = f0 * (1 + .16 * Math.sin(i * .9) + (q ? .35 * i / n : -.12 * i / n)); for (let k = 0; k < N; k++) { const e = Math.min(1, k / 200, (N - k) / 260); let s = 0; ph += f / SR; ph -= ph | 0; if (v) { const x = (ph < .5 ? 1 - ph * 4 : ph * 4 - 3) * .5 + (ph < .1 ? .6 : 0); for (const j of [0, 1]) { const r = .965, w = 2 * Math.PI * v[j] / SR; const y = x * .12 + 2 * r * Math.cos(w) * z[j * 2] - r * r * z[j * 2 + 1]; z[j * 2 + 1] = z[j * 2]; z[j * 2] = y; s += y * (j ? .5 : 1); } s *= .5 * e; } else if (/[а-я]/.test(c)) s = (/[мнлрйвзжбдг]/.test(c) ? Math.sin(ph * 6.283) * .16 : (Math.random() - .5) * .14) * e; out.push(s); } } return norm(Float32Array.from(out), .12); }

// ---------- эффекты ----------
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + a + d); };
function tone(f, t = 0, d = .2, v = .3, type = 'triangle', f2) { const o = AC.createOscillator(), g = AC.createGain(), T = AC.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + d); env(g, T, .006, d, v); o.connect(g); g.connect(sfxBus); o.start(T); o.stop(T + d + .1); }
let nb; function noise(t = 0, d = .2, v = .3, fr = 1200, q = 1, type = 'bandpass', fr2) { if (!nb) { nb = AC.createBuffer(1, SR, SR); const c = nb.getChannelData(0); for (let i = 0; i < SR; i++) c[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), T = AC.currentTime + t; s.buffer = nb; s.loop = true; f.type = type; f.frequency.setValueAtTime(fr, T); if (fr2) f.frequency.exponentialRampToValueAtTime(fr2, T + d); f.Q.value = q; env(g, T, .004, d, v); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(T, Math.random() * .5); s.stop(T + d + .1); }
export const SFX = {
  click() { noise(0, .05, .35, 1800, .8); tone(190, 0, .05, .2); }, tape() { noise(0, .22, .5, 2600, .7, 'bandpass', 5200); noise(.2, .05, .5, 900); }, blip(i = 0) { tone(i ? 520 : 390, 0, .07, .16, 'square'); }, jump() { tone(260, 0, .28, .3, 'sine', 620); noise(0, .2, .12, 700, .5, 'bandpass', 1800); }, land() { tone(120, 0, .2, .7, 'sine', 55); noise(0, .16, .5, 420, .7); }, flaps() { noise(0, .08, .6, 700, .6); noise(.17, .1, .7, 520, .6); tone(90, .17, .12, .5, 'sine', 60); },
  ask() { tone(620, 0, .08, .16, 'sine'); }, sent() { tone(520, 0, .07, .15, 'sine'); tone(780, .07, .09, .15, 'sine'); }, tick() { noise(0, .03, .4, 3200, 3); tone(1100, 0, .03, .12, 'square'); }, drum() { for (let i = 0; i < 14; i++) noise(i * .062, .06, .12 + i * .03, 240, .8, 'lowpass'); }, jumpq() { tone(300, 0, .5, .22, 'sawtooth', 1200); tone(900, .1, .5, .16, 'sine', 240); },
  live() { [392, 494, 587, 784].forEach((f, i) => { tone(f, i * .085, .5, .3); tone(f * 2, i * .085, .3, .08, 'sine'); }); noise(0, .6, .16, 900, .5, 'bandpass', 4000); }, ai() { [220, 331, 277, 440].forEach((f, i) => tone(f, i * .075, .35, .16, 'square', f * 1.5)); tone(70, 0, .9, .5, 'sawtooth', 48); noise(.1, .5, .18, 3000, 6, 'bandpass', 700); },
  good() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .1 + i * .07, .32, .24)); }, bad() { [330, 311, 247].forEach((f, i) => tone(f, .1 + i * .15, .32, .26, 'sawtooth')); }, end() { [392, 392, 523, 659, 784].forEach((f, i) => tone(f, i * .13, .55, .28)); },
};

// ---------- ElevenLabs ----------
const EU = 'https://api.elevenlabs.io/v1/'; export const EL = { key: '', models: ['eleven_v4_turbo', 'eleven_v3_conversational', 'eleven_flash_v2_5'], mi: 0 };
async function elErr(r) { let m = ''; try { const j = await r.json(), d = j.detail; m = d ? (typeof d === 'string' ? d : d.message || (d[0] && d[0].msg) || '') : ''; } catch (e) {} if (r.status === 401) return /permission/i.test(m) ? 'Ключу ElevenLabs не хватает прав: включи Text to Speech и Voices.' : 'Ключ ElevenLabs не подошёл.'; if (/subscription|upgrade|instant voice cloning|can_not_use/i.test(m)) return 'На этом тарифе ElevenLabs нет копирования голоса: нужен Starter или выше.'; if (/quota|credits/i.test(m)) return 'На ElevenLabs закончились кредиты.'; if (r.status === 429) return 'ElevenLabs перегружен, попробуй ещё раз.'; return 'ElevenLabs: ' + (m || 'ошибка ' + r.status).slice(0, 140); }
export async function elClone(name, list) { const f = new FormData(); f.append('name', name.slice(0, 40)); f.append('description', 'Кот в коробке: временный клон на одну партию'); list.forEach((x, i) => f.append('files', wav(x), 'v' + i + '.wav')); const r = await fetch(EU + 'voices/add', { method: 'POST', headers: { 'xi-api-key': EL.key }, body: f }); if (!r.ok) throw new Error(await elErr(r)); return (await r.json()).voice_id; }
export const elDel = id => fetch(EU + 'voices/' + encodeURIComponent(id), { method: 'DELETE', headers: { 'xi-api-key': EL.key }, keepalive: true });
export async function elSay(voice, text, tn) {
  for (;;) { const model = EL.models[EL.mi], tags = !/flash/.test(model), body = { text: (tags ? tn > 0 ? '[excited] ' : tn < 0 ? '[serious] ' : '' : '') + text, model_id: model, voice_settings: { stability: .45, similarity_boost: .85 } }; if (!tags) body.language_code = 'ru';
    const r = await fetch(EU + 'text-to-speech/' + encodeURIComponent(voice) + '?output_format=pcm_24000', { method: 'POST', headers: { 'xi-api-key': EL.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok) { let a = await r.arrayBuffer(); if (a.byteLength % 2) a = a.slice(0, a.byteLength - 1); return pitch(toF32(a), tn * 2); } if ([400, 404, 422].includes(r.status) && EL.mi < EL.models.length - 1) { EL.mi++; continue; } throw new Error(await elErr(r)); }
}
// ---------- Gemini: сам придумывает ответ ----------
export const GM = { key: '', models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-lite-latest'], mi: 0 };
export async function think({ me, friend, notes, hist, q, hint, short }) {
  const sys = `Идёт дружеская игра «Жив или ИИ». ${friend} снаружи коробки говорит голосом, а ты отвечаешь за игрока по имени ${me}, который сидит в этой же игре и сам управляет тобой. Задача: чтобы ${friend} решил, что отвечает живой ${me}.
Отвечай по-русски одной короткой разговорной фразой, ${short ? 'не больше 6 слов' : '3–14 слов'}. Говори как обычный человек в голосовом чате: сбивчиво, с «ну», «блин», «э-э», иногда вопросом на вопрос. Без эмодзи, списков и канцелярита. Чего не знаешь, не выдумывай: отшутись или уйди от ответа, как сделал бы живой. Не говори ничего обидного и личного о других людях.
${notes ? `Что ${me} рассказал о себе: ${notes}\n` : ''}${hist.length ? 'Уже было сказано:\n' + hist.slice(-8).join('\n') + '\n' : ''}${hint ? `${me} подсказывает, что сказать: «${hint}». Скажи это своими словами.\n` : ''}Верни JSON: {"heard":"что спросили, кратко","text":"твоя фраза","tone":"low|mid|high"}`;
  const parts = [{ text: sys }]; if (q && q.length) parts.push({ inlineData: { mimeType: 'audio/wav', data: await b64(wav(toI16(await resample(q, SR, 16000)), 16000)) } });
  for (;;) { const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GM.models[GM.mi]}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': GM.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 1, maxOutputTokens: 1200 } }) });
    if (r.ok) { const j = await r.json(), t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join(''); const o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); return { heard: String(o.heard || '').slice(0, 160), text: String(o.text || '').replace(/[\[\]*#]/g, '').slice(0, 220), tone: o.tone === 'high' ? 1 : o.tone === 'low' ? -1 : 0 }; }
    if ([404, 429, 503].includes(r.status) && GM.mi < GM.models.length - 1) { GM.mi++; continue; } throw new Error(r.status === 400 || r.status === 403 ? 'Ключ Gemini не подошёл.' : r.status === 429 ? 'У Gemini закончился лимит.' : 'Gemini: ошибка ' + r.status); }
}
