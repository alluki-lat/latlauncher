// Осколки — бот считает в отдельном потоке, чтобы анимации не дёргались
import { Game } from './rules.js?v=2';
import { AI } from './ai.js?v=2';
const ai = new AI(18);
onmessage = e => { const { id, key, hist, n, opt, fresh } = e.data; if (fresh) ai.clear(); const g = new Game().load(key); g.hist = hist; g.n = n; let r = null; try { r = ai.think(g, opt) } catch (x) { postMessage({ id, err: String(x && x.message || x) }); return } postMessage({ id, r }) };
