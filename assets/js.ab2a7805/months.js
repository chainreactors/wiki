// 大事件图的年和月。总览是页面里写好的那张图，这里只在它上面挪：横轴拉开成一年，方块、机构名、刻度用同一套换算，一起滑过去。
// 窄屏放不下十二个月，改成从上往下走，左边月份、右边仍按数量从左到右。上半部分构建时也会用到，顶层不能碰 DOM

// 一天落在时间轴的哪里：整数是年，小数是月，每个月一样宽，一天占在自己那一格的正中，所以 12 月 31 日和 1 月 1 日不会串到隔壁
const DAYS = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const spot = (d, part = .5) => { const y = +d.slice(0, 4), m = +d.slice(5, 7); return y + (m - 1 + (d.slice(8) - 1 + part) / DAYS(y, m)) / 12; };
export const FIRST = 2010;
const GAP = 9, DAY = 64; // 方块和名字之间空多少；竖排时左边留给几日的那一列到哪里为止
// 同一排里挨着的往上摞：给每个方块（x 是位置，w 是名字多宽）找最低的一排。名字先放右边，放不下放左边
export const stack = (list, W, half, gap = 10) => {
  const rows = []; return list.map(({ x, w }) => {
    for (let r = 0; ; r++) { const row = rows[r] ??= []; for (const left of [false, true]) { const l = left ? x - half - GAP - w : x - half, e = left ? x + half : x + half + GAP + w; if ((left ? l < 0 : e > W + 8) || row.some(o => l < o.e + gap && e > o.l - gap)) continue; row.push({ l, e }); return { r, left }; } if (r > 40) return { r: 0, left: false }; }
  });
};
// 竖着排时一年里每个月多高：事多的月份高一些，一年的总高不变。need 是每个月至少要多高
export const shelves = (need, H) => { const more = (H - need.reduce((a, b) => a + b, 0)) / need.length; let y = 0; return need.map(h => { const top = y; y += h + more; return { top, h: h + more }; }); };
// 一个月里按日期放，太近的推开到能各占一行。tall 是每一行多高，名字折成两行的那行高一些
export const spread = (want, tall, lo, hi) => { const y = []; want.forEach((v, i) => y.push(Math.max(v, i ? y[i - 1] + (tall[i - 1] + tall[i]) / 2 : lo + tall[0] / 2))); for (let i = y.length - 1; i >= 0; i--) y[i] = Math.min(y[i], i < y.length - 1 ? y[i + 1] - (tall[i] + tall[i + 1]) / 2 : hi - tall[i] / 2); return y; };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;

export function months({ map, dots, lang, still, soft, stampYear, stampDay }) {
  const $ = (s, r = map) => r.querySelector(s), $$ = (s, r = map) => [...r.querySelectorAll(s)], narrow = matchMedia('(max-width: 720px)');
  const sky = $('.in-sky'), ground = $('.in-ground'), areas = $$('.in-area'), ticks = $('.in-ticks'), years = $$('span', ticks), lines = $$('.in-sky > p'), base = $('.in-base'), under = $('.in-ground > p');
  const end = +map.dataset.end, SPAN = end - FIRST, E = dots.map((el, i) => { const d = el.dataset.d, u = spot(d), v = parseFloat(el.style.getPropertyValue('--y')); return { i, el, d, u, year: +d.slice(0, 4), month: +d.slice(5, 7) - 1, v: Number.isNaN(v) ? null : v, r: +el.style.getPropertyValue('--r'), m: +el.style.getPropertyValue('--m'), label: el.dataset.name.split('\n').at(-2) }; });
  const last = Math.max(...E.map(e => e.year)), byYear = Map.groupBy(E, e => e.year);
  let G = null, names, sheet, cells, foot, scale, on = dots.findIndex(d => d.classList.contains('in-on')), hot = -1, raf = 0, before = 0;
  // m：0 是总览，1 是月度；p：停在哪一年。都用弹簧走，半路改主意就从现在的位置和速度接着走
  const S = { m: 0, p: E[0].year }, V = { m: 0, p: 0 }, T = { m: 0, p: E[0].year };

  const el = (cls, tag = 'span') => Object.assign(document.createElement(tag), { className: cls });
  const MON = lang === 'en' ? [...'JFMAMJJASOND'].map((_, k) => new Date(Date.UTC(2025, k)).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }).slice(0, 3)) : Array.from({ length: 12 }, (_, k) => String(k + 1));
  const build = () => {
    $$('.in-names').forEach(x => x.remove());
    sheet = el('in-sheet', 'div'); sheet.setAttribute('aria-hidden', true); cells = Array.from({ length: 36 }, () => { const c = el('in-mo'); c.append(el('', 'b')); if (lang !== 'en') c.append(Object.assign(el('', 'i'), { textContent: '月' })); sheet.append(c); return c; }); map.prepend(sheet);
    scale = lines.map((p, i) => { const c = el(i % 2 ? 'in-rule in-odd' : 'in-rule'); c.append(Object.assign(el(''), { textContent: p.textContent })); sheet.append(c); return c; }); const c = el('in-rule in-rule0'); c.innerHTML = under.innerHTML.includes('<br>') ? `<span>${under.innerHTML}</span>` : ''; sheet.append(c); scale.push(c);
    names = el('in-names in-nj', 'div'); names.setAttribute('aria-hidden', true); for (const e of E) { e.tag = Object.assign(el(''), { innerHTML: soft(e.label) }); e.tag.dataset.of = e.el.dataset.id; if (e.el.dataset.en != null) e.tag.lang = 'en'; if (e.el.classList.contains('in-lit')) e.tag.classList.add('in-lit'); e.day = Object.assign(el('in-dd', 'i'), { textContent: +e.d.slice(8) }); names.append(e.tag, e.day); } map.append(names);
    foot = el('in-plumb'); foot.setAttribute('aria-hidden', true); map.append(foot);
  };

  // 量一遍，算好两种状态下每样东西在哪。坐标都从图的左上角、方块区的左边算起
  const measure = () => {
    map.style.height = ''; const tall = narrow.matches, W = areas[0].clientWidth, left = areas[0].offsetLeft, u = lines[1].offsetTop - lines[0].offsetTop, half = dots[0].offsetWidth / 2, skyH = sky.offsetHeight, H0 = map.offsetHeight, b0 = skyH + ground.offsetHeight - 1, rise = tall ? 8 : 11;
    map.classList.toggle('in-tall', tall); for (const e of E) e.tag.style.maxWidth = ''; for (const e of E) { e.w = e.tag.offsetWidth; e.tall = 18; e.x0 = (e.u - FIRST) / SPAN * W; e.y0 = e.v == null ? b0 - 6 - (tall ? e.m : e.r) * rise - half : e.v * u; }
    G = { tall, W, left, u, half, H0, b0, high: H0 };
    // 总览的机构名：大的先放，放不下的不标
    const put = [], hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t, pts = E.filter(e => e.v != null), most = tall ? 7 : W < 900 ? 14 : 22;
    const fit = (e, list, boxes, x, y, W2, room, ways) => { for (const [side, dy] of ways) { const l = side ? x(e) - half - GAP - e.w : x(e) + half + GAP, b = { l, r: l + e.w, t: y(e) + dy - e.tall / 2, b: y(e) + dy + e.tall / 2 }; if (b.l < -room || b.r > W2 + room || boxes.some(o => hit(b, { l: o.l - 8, r: o.r + 8, t: o.t, b: o.b })) || list.some(o => (o !== e || dy) && hit(b, { l: x(o) - half - 3, r: x(o) + half + 3, t: y(o) - half - 3, b: y(o) + half + 3 }))) continue; boxes.push(b); return { left: side, dy, show: 1 }; } return { left: false, dy: 0, show: 0 }; };
    for (const e of E) e.n0 = { left: false, dy: 0, show: 0 }; for (const e of [...pts].sort((a, b) => a.v - b.v)) if (put.length < most) e.n0 = fit(e, E, put, o => o.x0, o => o.y0, W, 6, [[0, 0], [1, 0]]);
    if (tall) {
      const TOP = 40, x0 = 74, x1 = Math.round(Math.max(118, W * .36)), far = W - 12, X = v => x1 + (9.7 - v - 5) / 4.7 * (far - x1);
      // 名字放右边，放不下放左边，两边都放不下就在宽的那边折行
      for (const e of E) { e.x1 = e.v == null ? x0 : X(e.v); e.stem = e.x1 - half - DAY; const right = W + 4 - e.x1 - half - GAP, l = e.x1 - half - GAP - DAY - 4, fold = e.w > right && e.w > l; e.n1 = { left: fold ? l > right : e.w > right, dy: 0, show: 1 }; if (fold) { e.fold = Math.floor(Math.max(right, l)); e.tag.style.maxWidth = `${e.fold}px`; } else e.fold = 0; }
      for (const e of E) if (e.fold) { e.w = e.tag.offsetWidth; e.tall = e.tag.offsetHeight; }
      const shelf = new Map(), rows = y => Array.from({ length: 12 }, (_, k) => (byYear.get(y) ?? []).filter(e => e.month === k)), need = l => Math.max(28, l.reduce((n, e) => n + e.tall + 4, 6)), H = Math.max(12 * 46, ...[...byYear.keys()].map(y => rows(y).reduce((n, l) => n + need(l), 0)));
      for (let y = FIRST; y <= last; y++) { const l = rows(y), s = shelves(l.map(need), H); shelf.set(y, s); s.forEach(({ top, h }, k) => spread(l[k].map(e => top + (e.u * 12 % 1) * h), l[k].map(e => e.tall + 4), top + 4, top + h - 2).forEach((v, j) => { l[k][j].ly = v; })); }
      Object.assign(G, { H, TOP, high: TOP + H + 8, X, x0, shelf });
    } else {
      const col = W / 12, f = Math.min(92, col * (lang === 'en' ? .44 : .68)), ROW = 20; map.classList.toggle('in-tight', col < 64); map.style.setProperty('--f', `${f.toFixed(1)}px`);
      const b1 = Math.round(H0 - f * .86 - 30); let rows = 1; for (const e of E) e.x1 = (e.u - e.year) * W;
      for (const l of byYear.values()) { const low = l.filter(e => e.v == null); stack(low.map(e => ({ x: e.x1, w: e.w })), W, half).forEach(({ r, left }, k) => { low[k].row = r; low[k].n1 = { left, dy: 0, show: 1 }; rows = Math.max(rows, r + 1); }); }
      const u1 = (b1 - 16 - rows * ROW) / 4.7; for (const e of E) { e.ly = e.v == null ? b1 - 12 - half - e.row * ROW : e.v * u1; e.stem = b1 - e.ly - half; }
      for (const l of byYear.values()) { const boxes = l.filter(e => e.v == null).map(e => { const a = e.n1.left ? e.x1 - half - GAP - e.w : e.x1 - half; return { l: a, r: a + e.w + half * 2 + GAP, t: e.ly - 9, b: e.ly + 9 }; }); for (const e of l.filter(o => o.v != null).sort((a, b) => a.v - b.v)) {
        const put = () => fit(e, l, boxes, o => o.x1, o => o.ly, W, 8, [[0, 0], [1, 0], [0, -11], [1, -11], [0, 11], [1, 11], [0, -17], [1, -17], [0, 17], [1, 17]]); e.n1 = put();
        const w = e.w; for (const k of [.56, .66, .8]) { if (e.n1.show) break; e.tag.style.maxWidth = `${Math.ceil(w * k)}px`; e.w = e.tag.offsetWidth; e.tall = e.tag.offsetHeight; e.n0.show = 0; e.n1 = put(); } // 一行怎么都放不下的折成两行
      } }
      Object.assign(G, { b1, u1, f, col });
    }
    for (const e of E) { e.tag.style.translate = ''; e.seen = null; } for (const x of years) x.box = { l: x.offsetLeft, w: x.offsetWidth };
    sheet.style.left = names.style.left = `${left}px`; sheet.style.width = names.style.width = `${W}px`; write();
  };

  const edge = (off, from = 34) => off > 0 ? clamp(1 - off / from) * Math.min(1, (Math.abs(S.p - Math.round(S.p)) + 1 - S.m) * 6) : 1; // 滑出边界的淡掉。停下来以后只剩这一年的，去年 12 月底的不露头
  const at = e => { // 这一刻在哪、多显眼
    const { m, p } = S, { W, tall } = G; if (!m) return [e.x0, e.y0, 1];
    if (tall) { const y1 = G.TOP + (e.year - p) * (G.H + 60) + e.ly, x = mix(e.x0, e.x1, m), y = mix(e.y0, y1, m); return [x, y, edge(Math.max(G.TOP * m - y, y - G.now + 6))]; }
    const w = SPAN ** (1 - m), q = (SPAN - w) / (SPAN - 1), a = FIRST + (p - FIRST) * q, x = (e.u - a) / w * W; return [x, mix(e.y0, e.ly, m), edge(Math.max(-x, x - W))];
  };
  const text = i => { const s = (T.m ? stampDay : stampYear)(E[i].d); if (foot.textContent !== s) { foot.textContent = s; foot.w = foot.offsetWidth; } };
  const write = () => {
    const { m, p } = S, { W, tall, half, b0, left } = G, quiet = m === 0, full = m === 1, fore = clamp(tall ? (m - .3) / .45 : (m - .5) / .4), aft = clamp(1 - m * 5);
    G.now = mix(G.H0, G.high, m); if (tall) map.style.height = quiet ? '' : `${G.now.toFixed(1)}px`;
    map.classList.toggle('in-bym', m > .5); map.classList.toggle('in-open', full && !V.p);
    const bl = tall ? b0 : mix(b0, G.b1, m);
    for (const e of E) {
      const [x, y, o] = at(e), show = o > .01; e.x = x; e.y = y; e.o = o; if (!show && e.seen === false) continue; const st = e.el.style; e.seen = show; st.visibility = show ? '' : 'hidden';
      if (show) { st.translate = quiet ? '' : `${(x - e.x0).toFixed(2)}px ${(y - e.y0).toFixed(2)}px`; if (o < 1) st.setProperty('--o', o.toFixed(3)); else st.removeProperty('--o'); }
      if (full) st.setProperty('--h', `${e.stem.toFixed(1)}px`); else if (e.i === on || e.i === hot) st.setProperty('--h', `${Math.max(0, !tall ? bl - y - half : m > .5 ? x - half - DAY : b0 - y - half).toFixed(1)}px`);
      const a = m < .3 ? e.n0 : e.n1, t = e.tag.style; e.nx = a.left ? x - half - GAP - e.w : x + half + GAP; const k = show ? o * Math.max(e.n0.show * aft, e.n1.show * fore) * edge(Math.max(-e.nx, e.nx + e.w - W) - 12, 70) : 0; t.visibility = k > .01 ? '' : 'hidden'; if (k > .01) { e.ny = y + a.dy; t.textAlign = a.left ? 'right' : ''; t.translate = `${e.nx.toFixed(2)}px ${(e.ny - e.tall / 2).toFixed(2)}px`; t.setProperty('--o', k.toFixed(3)); } e.named = k > .5;
      if (tall) { const z = e.day.style, v = o * fore; z.visibility = v > .01 ? '' : 'hidden'; if (v > .01) { z.translate = `0 ${y.toFixed(2)}px`; z.opacity = v.toFixed(3); e.day.classList.toggle('in-now', e.i === on); } }
    }
    // 年份刻度跟着轴一起拉开，很快淡掉
    const w = SPAN ** (1 - m), a = FIRST + (p - FIRST) * (SPAN - w) / (SPAN - 1); ticks.style.opacity = quiet ? '' : aft; ticks.style.visibility = aft ? '' : 'hidden'; if (aft) years.forEach((s, i) => { const x = (FIRST + i - a) / w * W; s.style.visibility = quiet || x > -4 && x < W - 20 ? '' : 'hidden'; s.style.translate = quiet ? '' : `${(x - i / SPAN * W).toFixed(2)}px 0`; });
    lines.forEach(s => { const v = +s.style.getPropertyValue('--y'); s.style.opacity = tall && !quiet ? clamp(1 - m * 3) : ''; s.style.translate = quiet || tall ? '' : `0 ${(v * (G.u1 - G.u) * m).toFixed(2)}px`; });
    for (const s of [base, under]) { s.style.translate = quiet || tall ? '' : `0 ${(bl - b0).toFixed(2)}px`; s.style.opacity = tall && !quiet ? clamp(1 - m * 3) : ''; }
    sheet.style.visibility = quiet ? 'hidden' : '';
    if (!quiet) {
      const y0 = Math.floor(tall ? p : a), now = E[on], see = tall ? fore : clamp((1 / w - .24) / .5), grow = tall || w < 1.001 ? '' : (1 / w).toFixed(4); // 月份数字跟着轴由小长大
      cells.forEach((c, i) => { const y = y0 + Math.floor(i / 12), k = i % 12, t = c.style; const b = tall ? G.shelf.get(y)?.[k] : null, x = tall ? 0 : (y + k / 12 - a) / w * W, top = tall ? (b ? G.TOP + (y - p) * (G.H + 60) + b.top : -999) : bl, o = see * edge(tall ? Math.max(G.TOP - 2 - top, top - G.now + 20) : Math.max(-x - .5, x - W + 20)); t.visibility = o > .01 ? '' : 'hidden'; if (o <= .01) return; t.translate = `${x.toFixed(2)}px ${top.toFixed(2)}px`; t.opacity = o.toFixed(3); t.scale = grow; if (c.of !== y * 12 + k) { c.of = y * 12 + k; c.firstChild.textContent = MON[k]; c.classList.toggle('in-void', !byYear.get(y)?.some(e => e.month === k)); } c.classList.toggle('in-now', now.year === y && now.month === k); });
      if (tall) { scale.forEach((s, i) => { const v = lines[i] && +lines[i].style.getPropertyValue('--y'); s.style.opacity = fore; s.style.translate = `${(lines[i] ? G.X(v) : G.x0).toFixed(1)}px 0`; s.style.height = `${(G.now - G.TOP - 8).toFixed(1)}px`; }); }
    }
    // 竖线落到轴上的地方标年月；月度里标几月几日。挡着的年份先让开
    const e = E[hot >= 0 ? hot : on], o = tall && m > .02 ? 0 : e.o * clamp(Math.abs(m - .5) * 4 - 1); foot.style.opacity = o.toFixed(3);
    if (o) { const fx = clamp(left + e.x - foot.w / 2, quiet && !tall ? left - 8 : 0, map.clientWidth - foot.w); foot.style.translate = `${fx.toFixed(1)}px ${(bl + 1).toFixed(1)}px`; if (aft) years.forEach(s => { s.classList.toggle('in-give', s.box.l + left < fx + foot.w + 7 && s.box.l + left + s.box.w > fx - 7); }); }
  };

  const step = now => {
    const dt = Math.min(.034, (now - before) / 1000 || .016); before = now; let moving = false;
    for (const k of ['m', 'p']) { const w = k === 'm' ? 8.5 : 10, d = S[k] - T[k], c = (V[k] + w * d) * dt, z = Math.exp(-w * dt); V[k] = (V[k] - w * c) * z; S[k] = T[k] + (d + c) * z; if (Math.abs(S[k] - T[k]) < 2e-4 && Math.abs(V[k]) < 4e-3) { S[k] = T[k]; V[k] = 0; } else moving = true; }
    write(); raf = moving ? requestAnimationFrame(step) : 0; 
  };
  const run = () => { if (!G) return; text(hot >= 0 ? hot : on); if (still) { Object.assign(S, T); V.m = V.p = 0; write(); } else if (!raf) { before = 0; raf = requestAnimationFrame(t => { before = t; step(t); }); } };
  const ready = () => { if (G) return; build(); G = {}; text(on); measure(); new ResizeObserver(() => { if (areas[0].clientWidth !== G.W || narrow.matches !== G.tall) { foot.w = foot.offsetWidth; measure(); } }).observe(map); document.fonts.ready.then(() => { foot.w = foot.offsetWidth; measure(); }); };
  new IntersectionObserver((l, o) => { if (l.some(x => x.isIntersecting)) { o.disconnect(); ready(); } }, { rootMargin: '900px 0px' }).observe(map);

  const hour = (x, y) => { const r = map.getBoundingClientRect(); return [x - r.left - G.left, y - r.top]; };
  return {
    last, get monthly() { return T.m === 1; }, get year() { return T.p; }, of: i => E[i].year,
    // 换选中的那一起。月度里它在别的年份，轴就走过去
    pick(i) { on = i; if (T.m && E[i].year !== T.p) T.p = E[i].year; if (G) { text(hot >= 0 ? hot : on); if (raf) return; T.p === S.p ? write() : run(); } },
    point(i) { if (i === hot || !G) return; hot = i; text(hot >= 0 ? hot : on); if (!raf) write(); },
    turn(y) { T.p = clamp(y, FIRST, last); run(); },
    zoom(v, y = E[on].year) { ready(); T.m = +v; if (v) { T.p = clamp(y, FIRST, last); if (S.m < .01) { S.p = T.p; V.p = 0; } } run(); },
    // 离得最近的方块；压在机构名上也算
    near(x, y, max, pool) { if (!G?.W) return -1; const [px, py] = hour(x, y); let best = -1, far = max; for (const i of pool) { const e = E[i]; if (e.o < .5) continue; let k = Math.hypot(e.x - px, e.y - py); if (k > 10 && e.named && px > e.nx - 3 && px < e.nx + e.w + 3 && Math.abs(py - e.ny) < e.tall / 2 + 1) k = 10; if (k < far) { far = k; best = i; } } return best; },
    // 总览里横轴上的一年
    axis(x, y) { if (!G?.W || T.m) return 0; const [px, py] = hour(x, y); if (py < G.b0 + 3 || py > G.H0 + 14 || px < -6 || px > G.W + 16) return 0; return clamp(Math.floor(FIRST + px / G.W * SPAN), FIRST, last); },
    // 日文的断点要等另一份脚本到了才有，到了重写一遍名字
    reword() { if (!G) return; for (const e of E) e.tag.innerHTML = soft(e.label); measure(); },
    glow(y) { years.forEach((s, i) => s.classList.toggle('in-aim', FIRST + i === y)); },
  };
}
