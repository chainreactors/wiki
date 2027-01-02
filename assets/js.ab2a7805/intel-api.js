// 攻击观察的数据，新办法：每次只向接口要眼前这一页。接口在 api/intel/server.mjs。和 intel-file.js 给出的东西一样，页面用哪个由 src/config.mjs 的 intelApi 决定
// 出什么岔子都只抛一个错，由页面说一句人话、给个重试：连不上、8 秒没回、回的不是 200、内容对不上
const own = Object.hasOwn, str = x => typeof x === 'string', int = Number.isInteger, DAY = /^\d{4}-\d\d-\d\d$/, PART = /^\d{4}(-\d\d){0,2}$/;

export default function api(base, w) {
  // .ai 跨站去问 .cn；别的地方（.cn、本地预览）都问自己站上的同一路径
  const root = /\.ai$/.test(location.hostname) ? base : new URL(base).pathname;
  const once = async (path, signal) => {
    const c = new AbortController(), stop = () => c.abort(), clock = setTimeout(stop, 8000); signal?.addEventListener('abort', stop); if (signal?.aborted) stop();
    try { const r = await fetch(root + path, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw Object.assign(new Error(`接口返回 ${r.status}`), { status: r.status }); return await r.json(); } finally { clearTimeout(clock); signal?.removeEventListener('abort', stop); }
  };
  // 断了一下、服务刚好在重启的，隔一会儿自己再试一次。超时的不再等第二遍
  const ask = async (what, args, signal) => {
    const path = `/${what}?${new URLSearchParams({ lang: w.lang, ...args })}`, from = performance.now();
    try { return await once(path, signal); } catch (e) { if (signal?.aborted || e.name === 'AbortError' || e.name === 'SyntaxError' || e.status && e.status < 500 || performance.now() - from > 4000) throw e; await new Promise(r => setTimeout(r, 500)); if (signal?.aborted) throw e; return once(path, signal); }
  };
  const need = ok => { if (!ok) throw new Error('接口给的内容不对'); };
  // 一条记录里会直接写进页面的，先看一眼形状对不对
  const sound = e => {
    need(e && [e.id, e.n, e.x].every(str) && DAY.test(e.ck) && Array.isArray(e.d) && (e.d[0] === null || PART.test(e.d[0])) && DAY.test(e.d[1]) && int(e.iv));
    need(own(w.severity, e.s) && own(w.type, e.t) && own(w.industry, e.i) && own(w.status, e.st) && own(w.personalData, e.p));
    need((e.a === null || Array.isArray(e.a) && Number.isFinite(e.a[0]) && own(w.unit, e.a[1])) && (!e.o || Number.isFinite(e.o[0])) && (!e.r || DAY.test(e.r[0])) && (e.h ?? []).every(h => DAY.test(h[0])));
    need(Array.isArray(e.b) && e.b.every(b => own(w.basis, b)) && Object.values(e.ev).flat().every(int) && Array.isArray(e.src) && e.src.length && e.src.every(s => Array.isArray(s) && str(s[1]) && str(s[2])) && (e.ds ?? []).every(d => d[1].every(x => str(x[0]) && x[1].every(int))));
    return e;
  };
  return {
    pause: 300, // 打字时隔多久才去问
    async list(f, { page, at, signal }) {
      const j = await ask('list', { ...f, ...(page ? { p: page + 1 } : {}), ...(at ? { at } : {}) }, signal); need(j && [j.n, j.claimed, j.gone, j.p, j.pages].every(int) && j.p > 0 && j.p <= j.pages && Array.isArray(j.items) && j.items.length === Math.min(20, j.n - (j.p - 1) * 20) && j.days);
      return { n: j.n, claimed: j.claimed, gone: j.gone, page: j.p - 1, pages: j.pages, days: j.days, items: j.items.map(sound) };
    },
    async item(id) { const { item } = await ask('item', { id }); need(item?.id === id); return sound(item); },
    // 名单：after 是手头最后一条。num 是要多少条，不写由接口定
    async cloud(after, num) {
      const j = await ask('cloud', { after, ...(num ? { n: num } : {}) }); need(j && int(j.left) && Array.isArray(j.items) && (j.items.length || !j.left));
      return { done: !j.left, list: j.items.map(([id, s, n, m, head, tail, lo, hi, mark = 0]) => { need([id, n, head, tail].every(str) && !/[<>&]/.test(head + tail) && int(mark) && Array.isArray(m) && m.every(x => Array.isArray(x) && x.slice(0, 3).every(str) && int(x[3])) && int(s) && s >= 0 && s < 4 && lo > 0 && hi > 0); return { id, s: ['critical', 'high', 'medium', 'low'][s], n, m, h: head, y: tail, px: [lo, hi], ...(mark & 1 ? { en: 1 } : {}), ...(mark & 2 ? { press: 1 } : {}) }; }) };
    },
  };
}
