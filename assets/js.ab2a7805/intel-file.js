// 攻击观察的数据，旧办法：下载整份 events.json，在浏览器里自己筛、自己排。换成接口（src/config.mjs 的 intelApi.on）以后这个文件就用不到了，可以删
import { fresh, dates, within, short } from './intel.js';
import { range } from './cloud.js';

const SIZE = 20;
export default function file(src, w) {
  let data, loading;
  // 整份一兆多：文件里一行一条，几毫秒解析一段，段和段之间让出来，正在播的画面不会顿
  const breathe = () => new Promise(r => setTimeout(r)), parse = async text => { const rows = text.split('\n'), got = []; if (rows.length < 3) return JSON.parse(text).events; let from = performance.now(); for (const s of rows.slice(1, -1)) { got.push(JSON.parse(s.endsWith(',') ? s.slice(0, -1) : s)); if (performance.now() - from > 4) { await breathe(); from = performance.now(); } } return got; };
  const load = () => data ? Promise.resolve(data) : loading ??= fetch(src).then(async r => { if (!r.ok) throw r.status; return data = await parse(await r.text()); }).catch(e => { loading = null; throw e; });
  const hay = new WeakMap(), haystack = e => { let s = hay.get(e); if (!s) hay.set(e, s = [e.n, e.n2, e.x, w.country[e.c], w.industry[e.i], w.type[e.t], e.id, ...(e.v ?? []), ...(e.by ?? []), ...e.src.map(x => x[1])].join(' ').toLowerCase()); return s; }; // 搜的时候才拼
  let wall; const lined = async () => { if (wall) return wall; const all = await load(), l = all.filter(e => e.st !== 'claimed' && !e.r).sort(fresh); await breathe(); const when = dates(l, w); return wall = l.map(e => ({ id: e.id, s: e.s, n: short(e.n), m: e.m, h: when.get(e.id)[0], y: when.get(e.id)[1], px: range(e), ...(e.en ? { en: 1 } : {}), ...(e.st === 'media' ? { press: 1 } : {}) })); };
  return {
    pause: 120,
    warm: () => load().catch(() => {}), // 人像是要用了，先下着
    async list(f, { page, at }) {
      const all = await load(), q = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean), [a, b] = f.d ? within(f.d, w.last) : ['', '9999'];
      let got = all.filter(e => (!f.c || e.c === f.c) && (!f.i || e.i === f.i) && (!f.s || e.s === f.s) && (!f.t || e.t === f.t) && e.d[1] >= a && e.d[1] <= b && q.every(x => haystack(e).includes(x)));
      if (f.o === 'a') got = got.toSorted((x, y) => (y.a?.[1] === 'people' ? y.a[0] : 0) - (x.a?.[1] === 'people' ? x.a[0] : 0));
      const k = at ? got.findIndex(e => e.id === at) : -1, pages = Math.max(1, Math.ceil(got.length / SIZE)); if (k >= 0) page = Math.floor(k / SIZE); page = Math.min(page, pages - 1);
      const days = {}; for (const e of got) if (e.st !== 'claimed' && !e.r) days[e.d[1]] = (days[e.d[1]] ?? 0) + 1;
      return { n: got.length, claimed: got.filter(e => e.st === 'claimed' && !e.r).length, gone: got.filter(e => e.r).length, page, pages, days, items: got.slice(page * SIZE, (page + 1) * SIZE) };
    },
    async item(id) { const e = (await load()).find(x => x.id === id); if (!e) throw new Error('没有这一条'); return e; },
    async cloud(after) { const l = await lined(); return { done: true, list: l.slice(l.findIndex(e => e.id === after) + 1) }; },
  };
}
