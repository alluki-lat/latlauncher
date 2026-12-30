// Осколки — уровни бота и обёртка над воркером
import { AI } from './ai.js?v=1';
// noise — разброс оценки в сотых пешки, depth — глубина, ms — время на ход
export const LEVELS = [
  { id: 'clay', n: 'Глина', d: 'Делает первые шаги и часто зевает фигуры', o: { depth: 1, noise: 230, buys: 2, greed: -90, amp: 70 } },
  { id: 'terra', n: 'Терракота', d: 'Видит простые взятия, но попадается на вилки', o: { depth: 2, noise: 95, buys: 3, greed: -70, amp: 60 } },
  { id: 'faience', n: 'Фаянс', d: 'Крепкий любитель, прокачивает к месту', o: { depth: 3, noise: 38, buys: 4, amp: 50 } },
  { id: 'porcelain', n: 'Фарфор', d: 'Считает на несколько ходов вперёд', o: { depth: 4, noise: 16, buys: 5, amp: 45 } },
  { id: 'cobalt', n: 'Кобальт', d: 'Ошибок почти не прощает', o: { ms: 800, buys: 6, amp: 35 } },
  { id: 'gold', n: 'Золото', d: 'Думает по три секунды. Удачи', o: { ms: 2800, buys: 8, amp: 25 } },
];
export class Bot {
  constructor(ver) { this.id = 0; this.w = null; this.cb = null; this.ver = ver; this.fresh = 1; this.boot() }
  boot() { try { this.w = new Worker(new URL('./worker.js?v=1', import.meta.url), { type: 'module' }); this.w.onmessage = e => { const d = e.data; if (this.cb && d.id === this.id) { const c = this.cb; this.cb = null; c(d.r || null) } }; this.w.onerror = () => { this.w = null; if (this.cb && this.job) this.local() } } catch (e) { this.w = null } }
  local() { const { g, opt } = this.job, id = this.id; setTimeout(() => { if (!this.ai) this.ai = new AI(16); const o = { ...opt }; if (o.ms) o.ms = Math.min(o.ms, 700); const r = this.ai.think(g, o); if (this.cb && id === this.id) { const c = this.cb; this.cb = null; c(r) } }, 30) }
  think(g, opt) { this.id++; return new Promise(ok => { this.cb = ok; this.job = { g: g.clone(), opt }; if (!this.w) return this.local(); this.w.postMessage({ id: this.id, key: g.key(), hist: g.hist.slice(), n: g.n, opt, fresh: this.fresh }); this.fresh = 0 }) }
  stop() { this.id++; this.cb = null; this.fresh = 1; if (this.w && this.job && this.job.opt.ms > 1500) { this.w.terminate(); this.boot() } }
}
