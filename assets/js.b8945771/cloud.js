// 全部历史的名单，排成一整片：从新到旧，每天开头一个小日期，同一天里越重的越大、越靠上。整片慢慢往上走，走完最早的，隔一条线又从最新一天接上。
// 一千多起全排好位置，页面里只放看得见的那一段，走出去就撤掉。一圈比窗口长得多，所以同一条不会同时出现两次。
// 先拿页面里写好的最近几天排出头几屏，马上接手；快走到底了再往后要一段（more），接着排，前面的位置不动。最早的也到手了才首尾相接
// 滚轮和手指上下滑都留给页面，这里只认停上来、按住、点开和方向键。位置由事件编号算出来，每次打开都一样
import { short, words, esc, tier } from './intel.js';

const dice = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }; };
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// 字号只看轻重：每级一组，从这一级最高的量级往下一档一档变小，最后一档留给更低的量级和没公布人数的。[窄屏, 宽屏]。整张表从上到下只减不增
const SIZE = {
  critical: [9, [48, 104], [40, 82], [32, 60], [31, 56], [30, 53], [29.5, 51], [29, 49], [28, 46]],
  high: [7, [27.5, 45], [26, 42.5], [24.5, 40], [23.5, 38], [23, 36.5], [22.5, 35.5], [22, 34.5]],
  medium: [5, [20, 30.5], [19, 28.5], [18.5, 27.5], [18, 26.5], [17.5, 25.5]],
  low: [3, [16.2, 21.5], [15.8, 20.5], [15.5, 19.8], [15, 19]],
};
export const range = e => { if (e.px) return e.px; const [top, ...l] = SIZE[e.s], n = tier(e); return l[n < 0 ? l.length - 1 : clamp(top - n, 0, l.length - 1)]; }; // 没脚本时直出的那份也按这张表
const font = (e, k) => mix(...range(e), k);

// 一行最多 max 宽，拆成几行，每行差不多长。只在词的前面断
const flow = (bits, max) => {
  const go = lim => { const rows = []; let r; for (const b of bits) if (r && r.w + r.gap + b.w <= lim) { r.w += r.gap + b.w; r.gap = b.gap; r.t += b.t; } else rows.push(r = { ...b }); return rows; };
  const n = go(max).length; let lo = Math.max(...bits.map(b => b.w)), hi = Math.max(lo, max); if (n > 1) for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; if (go(mid).length <= n) hi = mid; else lo = mid; }
  const rows = go(hi); return { rows, w: Math.max(...rows.map(r => r.w)), html: rows.map(r => r.t.replaceAll('<wbr>', '').trimEnd()).join('<br>') };
};
// 一条能摆成的几种样子：名字一到四行，危害和年份在下面（一到三行）或者跟在右边。like 越小越优先，每条的偏好不一样，排出来才不会像一行行字
const shapes = (o, f, g, W, odd) => {
  const name = o.name(f), harm = o.harm(g), full = name.reduce((s, b) => s + b.w + b.gap, 0), one = harm.reduce((s, b) => s + b.w + b.gap, 0), lead = Math.max(6, f * .25) + f * .22, out = [], seen = new Set();
  for (const lim of [.9 * W / f, 9, 6, 4]) {
    const a = flow(name, Math.min(lim, (W - lead) / f)), n = a.rows.length; if (seen.has(n) || n > 4 || a.w * f + lead > W + 1 || n > 1 && full < 8 && full * f + lead < W * .9) continue; seen.add(n);
    const nw = a.w * f, w = lead + nw, h = n * f * 1.14, used = new Set();
    for (const m of [nw / g, 8, 12, 24]) { const b = flow(harm, clamp(m, 6.5, (W - lead) / g)), k = b.rows.length; if (used.has(k) || k > 3 || k > 1 && one < 8.5 || k > 2 && Math.min(...b.rows.map(r => r.w)) < b.w * .45) continue; used.add(k); const bw = b.w * g, hh = k * g * 1.3; if (lead + bw > W + 1) continue; out.push({ a, b, hx: lead, hy: h - f * .02, w: Math.max(w, lead + bw), h: h + hh, like: Math.max(0, bw - nw) * .16 + (n - 1) * f * .3 + (k - 1) ** 1.8 * g * .8, boxes: [[0, 0, w, h], [lead, h - f * .02, bw, hh + f * .02]] }); }
    if (n === 1) for (const k of f > 2.1 * g ? [2, 1] : [1]) { const b = flow(harm, k === 1 ? one : one * .62), bw = b.w * g, hh = k * g * 1.3; if (b.rows.length !== k || w + g * .7 + bw > W) continue; const hy = k === 1 ? f * .9 - g * .98 : Math.max(0, (h - hh) / 2); out.push({ a, b, hx: w + g * .7, hy, w: w + g * .7 + bw, h: Math.max(h, hy + hh), like: 16 + odd * 40, boxes: [[0, 0, w, h], [w, hy, g * .7 + bw, hh]] }); }
  }
  return out.sort((a, b) => a.like - b.like);
};
// 按先后一条条往里放：横着试几十处，哪处能摆得最靠上就放哪。后面的不能摆到前面的上头去，所以换字号时，起点不高于前面任何一条
// 每个小日期下面的第一条顶着日期、和它左边对齐（lead），一眼就是先看它
const packer = (W, lead) => {
  let put = [], batch = [], roof = 0, crest = 0, foot = 0, size = 0;
  const lift = y => { if (y <= roof) return; roof = y; put = put.filter(p => p.y + p.h > roof); };
  return {
    get foot() { return foot; },
    // 空出一条放小日期，下面的重新从左到右排起
    rule(before, h, after) { const y = foot + before; foot = crest = y + h + after; put = []; roof = foot; batch = []; size = 0; return y; },
    add(o, want) {
      let f = want, g, all; const r = dice(o.e.id + Math.round(W)), in1 = r() ** 2 * .12 * W, in2 = r() ** 2 * .12 * W, odd = r(), top = !put.length; let best;
      for (;;) { g = clamp(6.4 + f * .24, 12, 28); all = shapes(o, f, g, top ? W - lead : W, odd); if (all.length || f < 9) break; f *= .94; } // 一个词就比整行还宽，才缩小
      if (f !== size) lift(crest); else if (batch.length > 11) lift(batch.reduce((s, p) => s + p.y + p.h * .3, 0) / batch.length); if (f !== size || batch.length > 11) batch = []; size = f;
      const gx = 8 + f * .14, gy = 4 + f * .06, tries = f > 40 ? 48 : 22; for (const s of f > 40 ? all : all.slice(0, 4)) { // 小字又多又好摆，少试几处
        const room = Math.max(0, W - s.w), from = top ? lead : Math.min(in1, room / 2), to = top ? from : Math.max(room - in2, from), xs = [from, to]; if (!top) for (let k = 0; k < 6; k++) xs.push(mix(from, to, r())); for (const p of put) { const x = p.x + p.w + .1; if (x < to) xs.push(x); const l = p.x - s.w - gx - .1; if (l > from) xs.push(l); }
        const most = xs.length > tries ? tries / xs.length : 1;
        for (const x of xs) {
          if (most < 1 && r() > most) continue; let y = roof + (top ? 0 : r() * f * .4), hit = true; const cost = s.h * .4 + s.like + r() * 12, lim = best ? best.score - cost : Infinity; if (y >= lim) continue; // 已经比不过手头最好的，就不往下算了
          const x2 = x + s.w + gx; while (hit && y < lim) { hit = false; for (const p of put) if (p.x < x2 && p.x + p.w > x && p.y + p.h > y) for (const [bx, dy, bw, bh] of s.boxes) if (x + bx < p.x + p.w && x + bx + bw + gx > p.x && y + dy < p.y + p.h && y + dy + bh + gy > p.y) { y = p.y + p.h - dy + .1; hit = true; } }
          if (y < lim) best = { s, x, y, score: y + cost };
        }
      }
      const { s, x, y } = best; for (const [bx, by, bw, bh] of s.boxes) put.push({ x: x + bx, y: y + by, w: bw + gx, h: bh + gy });
      Object.assign(o, { f, g, s, x, y, w: s.w, h: s.h }); batch.push(o); crest = Math.max(crest, y); foot = Math.max(foot, y + s.h);
    },
  };
};

// root 是外框，list 是页面里现成的最近几天，total 是一共多少起。每起是 { id, s 等级, n 机构名, m 危害, h 开头的小日期, y 跟在后面的日期, px 字号 }
// more(最后一条的编号, 要多少) 往后要一段；detail(编号) 要一条完整的，点开时才去。end 是接头处的话，tail 是后面没要来时接头处的话，lost 是点开没要来时的话，again 是重试按钮上的字
// cut 只有日文页给：把一句话切成几段，只在段和段之间换行
export function cloud(root, { list, total, still, names, brief, more, detail, cut, end, tail, lost, again }) {
  // 字宽在浏览器里量。Inter 小字号会自动放宽，所以 14 和 32 像素各量一次，中间的按比例取。中文和全角标点都是一格宽，不用量，也就不会为了量字先去下中文字体
  const FULL = /[\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/g;
  const ctx = document.createElement('canvas').getContext('2d'), family = getComputedStyle(root).fontFamily, wide = new Map(), size = (s, thick) => { const k = thick + s; let v = wide.get(k); if (!v) { const rest = s.replace(FULL, ''), n = s.length - rest.length; wide.set(k, v = [14, 32].map(px => { if (!rest) return n; ctx.font = `${thick} ${px}px ${family}`; return n + ctx.measureText(rest).width / px; })); } return v; };
  const split = (s, thick, track) => (cut ? cut(s).map(esc) : words(s).split(/[\u4e00-\u9fff]/.test(s) ? /(?<=<wbr>|[，；、：]|(?<!\d) )(?!\d)/ : /(?<= )/).filter(Boolean)).map(t => { const p = plain(t), x = p.trimEnd(); return { t, w: size(x, thick).map(v => v + x.length * track), gap: x === p ? [0, 0] : size(' ', thick).map(v => v + track) }; });
  const fits = l => px => { const k = clamp((px - 14) / 18, 0, 1); return l.map(b => ({ t: b.t, w: mix(...b.w, k), gap: mix(...b.gap, k) })); };
  const SP = '\u2002', dated = e => { const l = split(e.m, 400, 0), z = l.at(-1), y = e.y; if (y) { z.t += SP; z.gap = size(SP, 400); l.push({ t: `<time>${y}</time>`, w: size(y, 400), gap: [0, 0] }); } return l; }; // 日期不拆开，跟在危害后面
  const pane = document.createElement('div'), reel = document.createElement('div'), ol = document.createElement('ol'), slip = document.createElement('div'); pane.className = 'in-pane'; reel.className = 'in-reel'; slip.className = 'in-slip'; reel.append(ol); pane.append(reel);
  let items = list.map((e, i) => ({ e, i })), sure = false, lacking = false; // sure：最早的也到手了，后面没有了。lacking：后面还有，但没要来，先拿手头这些转
  let edge = list.at(-1)?.id, asking = null, due = null, idle = 0; const known = new Set(list.map(e => e.id)), laid = () => done === items.length; // edge：手头最早那条的编号。due：接上了，但名单已经首尾相接，等它动起来再换
  const LEAD = 1200; // 离手头的末尾还有这么多像素就去要下一段，够走 40 秒

  // 排位置：先排够看的，剩下的趁空闲一批批排完。done 是排好几条，L 是一圈多高，全排完才知道
  const BIN = 480; let view = 0, H = 0, EDGE = 48, slim = false, L = 0, done = 0, pack, bins = [], x0 = 0;
  const file = o => (bins[Math.floor(o.y / BIN)] ??= []).push(o);
  // 全排完了：隔一条线从头再来
  const seal = () => { const gap = slim ? 132 : 160; file({ mark: 'in-seam', y: pack.foot + gap / 2 - 12, h: 24, html: sure ? end : `${tail}<button type="button" data-more>${again}</button>`, said: !sure }); L = pack.foot + gap; };
  // 往后要一段。要来了接着排；没要来，手头这些先首尾相接，接头处说明白、给重试，走着走着自己也会隔一会儿再试
  const take = ({ list, done }) => { edge = list.at(-1)?.id ?? edge; for (const e of list) if (!known.has(e.id)) { known.add(e.id); items.push({ e, i: items.length }); } sure = done; };
  const pull = num => asking ??= more(edge, num).then(got => {
    if (L) { due = got; if (!near && !ask) draw(true); } else { take(got); if (sure && laid()) seal(); draw(true); queue(); } return true;
  }, () => { idle = performance.now() + 30000; lacking = true; if (!L) { if (laid()) { seal(); draw(true); } else queue(); } return false; }).finally(() => { asking = null; });
  const one = () => {
    if (done === items.length) return false; const o = items[done], day = o.e.h; if (!done || day !== items[done - 1].e.h) file({ mark: 'in-date', y: pack.rule(done ? slim ? 38 : 52 : 0, 24, slim ? 8 : 12), h: 24, html: day });
    o.name ??= fits(split(short(o.e.n), o.e.s === 'critical' ? 600 : 500, -.02)); o.harm ??= fits(dated(o.e)); pack.add(o, font(o.e, clamp((view - 375) / 900, 0, 1))); file(o); if (++done === items.length && (sure || lacking)) seal(); return true;
  };
  const whole = () => { while (!L && one()); return L; }, spare = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 60 }) : setTimeout(f, 12); let turn = 0; // Safari 没有 requestIdleCallback
  const queue = () => { const me = ++turn; let last = performance.now(); const go = left => { if (me !== turn || L) return; const t = performance.now(), most = raf ? 5 : left && !left.didTimeout ? Math.min(12, left.timeRemaining() - 2) : clamp((t - last) * .3, 8, 32); let more; do more = one(); while (more && !L && performance.now() - t < most); last = performance.now(); if (more && !L) spare(go); }; if (!L) spare(go); }; // 页面忙、好久才轮到一次，就一次多排一点；名单已经在走，就少排一点，不抢它的帧

  // off 是已经走上去多少。上下淡出各占一条，开头和停住时最新那天的日期正好在它下面
  const live = new Set(); let off = 0, glide = 0, pace = 0, near = null, tab = null, seen = NaN;
  const mount = (o, k) => {
    if (!o.li) {
      const li = o.li = document.createElement(o.mark ? 'p' : 'li'); li.o = o; live.add(o);
      if (o.mark) { li.className = o.mark; if (!o.said) li.setAttribute('aria-hidden', 'true'); li.innerHTML = `<span>${o.html}</span>`; } else {
        const { e, f, g, s } = o; li.className = `in-t-${e.s}`; li.setAttribute('aria-setsize', total); li.setAttribute('aria-posinset', o.i + 1); li.style.cssText = `left:${(x0 + o.x).toFixed(1)}px;width:${o.w.toFixed(1)}px;height:${o.h.toFixed(1)}px;--f:${f.toFixed(1)}px`;
        li.innerHTML = `<a href="?e=${encodeURIComponent(e.id)}#ledger" data-brief="${esc(e.id)}" tabindex="-1"><span class="sr">${e.h} ${names[e.s]} </span><b${e.en ? ' lang="en"' : ''}>${s.a.html}</b><i${e.en ? ' lang="en"' : ''} style="left:${s.hx.toFixed(1)}px;top:${s.hy.toFixed(1)}px;font-size:${g.toFixed(1)}px">${s.b.html}</i></a>`; o.a = li.firstChild;
      }
    } else if (o.k === k) return;
    o.k = k; o.li.style.top = `${(o.y + k * L).toFixed(1)}px`; if (o.mark) { if (!o.li.parentNode) reel.append(o.li); return; }
    const rank = o => o.k * items.length + o.i; let next = null; for (const li of ol.children) if (li !== o.li && rank(li.o) > rank(o) && (!next || rank(li.o) < rank(next.o))) next = li; if (o.li.nextSibling !== next || !o.li.parentNode) { if (o.li.contains(document.activeElement)) return; ol.insertBefore(o.li, next); }
  };
  const drop1 = o => { if (o === near || o.li.contains(document.activeElement)) return; live.delete(o); o.li.remove(); o.li = o.a = o.k = undefined; if (o === tab) tab = null; };
  // 窗口上下各多留一截。走过几十像素才重新数一遍哪些该在
  const draw = force => {
    if (due) { const got = due; due = null; take(got); lacking = false; return build(); }
    if (L && (off >= L - EDGE - .3 || off < -EDGE - .5)) { off -= Math.floor((off + EDGE + .3) / L) * L; force = true; } while (!L && pack.foot < off + H + 900 && one());
    if (!sure && !due && !why.has('away') && (lacking ? performance.now() > idle : laid() && pack.foot < off + H + LEAD)) pull();
    if (!L) { const to = clamp(off, -EDGE, Math.max(-EDGE, pack.foot - H + EDGE * 1.6)); if (to !== off) { off = to; glide = pace = 0; } } // 后面的还没到，先停在手头这些的末尾
    reel.style.transform = `translate3d(0,${(-off).toFixed(2)}px,0)`;
    if (!force && Math.abs(off - seen) < 60) return; seen = off; const want = new Map(), top = off - 90, foot = off + H + 90;
    for (const k of L ? [-1, 0, 1] : [0]) for (let b = Math.max(0, Math.floor((top - k * L) / BIN) - 1), z = Math.floor((foot - k * L) / BIN); b <= z && b < bins.length; b++) for (const o of bins[b] ?? []) if (o.y + k * L < foot && o.y + o.h + k * L > top) want.set(o, k);
    for (const o of [...live]) if (!want.has(o)) drop1(o); for (const [o, k] of want) mount(o, k); usher();
  };
  // 某条现在（或滑完以后）在窗口里的高度，取离得最近的那个方向
  const seat = o => { const c = (H - o.h) / 2; let y = o.y - off - glide - c; if (L) y = ((y + L / 2) % L + L) % L - L / 2; return y + c; };
  // Tab 键进来先落在看得见的最上面一条
  const door = o => { if (!o || o === tab) return; if (tab?.a) tab.a.tabIndex = -1; o.a.tabIndex = 0; tab = o; };
  const usher = () => { if (why.has('focus')) return; let best; for (const o of live) { if (o.mark) continue; const y = o.y + o.k * L - off; if (y > EDGE - 8 && (!best || y < best.y)) best = { o, y }; } door(best?.o); };

  // 重排时，原来最上面那条留在原处
  const build = () => {
    shut(); const keep = L && tab && { o: tab, y: seat(tab) }; if (root.contains(document.activeElement)) { document.activeElement.blur(); push('focus', false); } glide = pace = 0; for (const o of [...live]) drop1(o); tab = null;
    view = root.clientWidth; slim = view < 720; EDGE = slim ? 34 : 52; H = slim ? clamp(innerHeight * .74, 460, 620) : clamp(innerHeight * .7, 500, 720); const W = slim ? view - 28 : Math.min(view * .88, 1400); x0 = (view - W) / 2;
    root.style.setProperty('--h', `${Math.round(H)}px`); root.style.setProperty('--edge-y', `${EDGE}px`); L = done = 0; { const p = document.createElement('p'); p.className = 'in-date'; reel.append(p); pack = packer(W, p.offsetLeft - x0); p.remove(); } bins = []; off = -EDGE; if (keep) { whole(); off = keep.o.y - keep.y; } draw(true); queue(); rest(2600);
  };

  // 动：很慢地往上走，起步和停下都缓一下。鼠标停上来、手指按着、键盘走进来、点开了、没露出一半、切走了，都停。
  // 一秒 30 像素：60 赫兹的高清屏上每一帧正好走一个像素，字不会一会儿清楚一会儿糊
  const why = new Set(['away']), SPEED = 30; let raf = 0, prev = 0, wait;
  const push = (k, v) => { why[v ? 'add' : 'delete'](k); wake(); }, rest = ms => { clearTimeout(wait); why.add('rest'); wait = setTimeout(() => push('rest', false), ms); }, drift = () => !still && !why.size, moving = () => glide || pace || drift();
  const wake = () => { if (!raf && moving()) { prev = 0; raf = requestAnimationFrame(tick); } };
  const tick = now => {
    const dt = prev ? Math.min(.4, (now - prev) / 1000) : .016; prev = now; raf = 0;
    if (glide) { const k = glide * (1 - Math.exp(-dt * 6)); off += k; glide -= k; if (Math.abs(glide) < .3) { off += glide; glide = 0; } } else { const to = drift() ? SPEED : 0; pace += (to - pace) * Math.min(1, dt * 8); if (Math.abs(to - pace) < .5) pace = to; off += pace * Math.min(.05, dt); }
    draw(); if (moving()) raf = requestAnimationFrame(tick); else usher();
  };
  // 把某条挪到看得清的地方，已经看得清就不动。远的不一路滑过去：直接到跟前，淡进来，再滑最后一小截
  const reveal = (o, ty) => {
    const y = seat(o), lo = EDGE + 4, to = ty ?? clamp(y, lo, Math.max(lo, H - EDGE * 1.5 - o.h)); pace = 0; if (still) { off += y - to; draw(); return to; } glide += y - to;
    if (Math.abs(glide) > H * 1.6) { const k = Math.sign(glide) * H * .4; off += glide - k; glide = k; draw(true); pane.animate({ opacity: [0, 1] }, { duration: 420, easing: 'ease-out' }); } wake(); return to;
  };

  // 完整的一条点开时才去要：先把名字标出来、停住，到了就开（人走开了、按了 Esc、点了别处就算了）；没要来就在卡片里说一句、给重试
  let ask = null; const hush = () => { if (!ask) return; ask.li?.classList.remove('in-open'); ask = null; push('ask', false); };
  const hang = o => { ask = o; o.li.classList.add('in-open'); door(o); push('ask', true); const show = () => { if (ask !== o) return; hush(); if (o.li && !why.has('away')) open(o); }; detail(o.e.id).then(e => { o.full = e; show(); }, () => { o.bad = true; show(); o.bad = false; }); };
  // 点开：摘要卡片贴着名字放。卡片在淡出的那层外面，不会跟着变淡。焦点跟到名字上，Esc 和方向键才接得住：Safari 点链接不给焦点，点在旁边空白处的也不给
  const shut = focus => { if (!near) return; const o = near; near = null; o.li.classList.remove('in-open'); o.a.removeAttribute('aria-expanded'); slip.remove(); if (focus) o.a.focus({ preventScroll: true }); else if (document.activeElement === o.a) o.a.blur(); push('open', false); };
  const open = o => {
    if (near === o) return shut(true); shut(); hush(); if (!o.full && !o.bad) return hang(o); near = o; o.li.classList.add('in-open'); o.a.setAttribute('aria-expanded', 'true'); door(o); if (document.activeElement !== o.a) o.a.focus({ preventScroll: true }); slip.innerHTML = o.full ? brief(o.full) : `<div role="alert"><p>${lost}</p><button type="button" class="in-again">${again}</button></div>`; root.append(slip); push('open', true);
    const cw = slip.offsetWidth, ch = slip.offsetHeight, x = o.li.offsetLeft, lo = EDGE + 4; let y = clamp(seat(o), lo, Math.max(lo, H - EDGE * 1.5 - o.h)); if (y + o.h + 10 + ch > H + 40 && y - 10 - ch < -30) y = Math.max(lo, H + 40 - ch - 10 - o.h); y = reveal(o, y);
    const under = y + o.h + 10 + ch <= H + 40 || y - 10 - ch < -30; slip.style.left = `${clamp(x, 16, view - 16 - cw)}px`; slip.style.top = `${under ? y + o.h + 10 : y - 10 - ch}px`;
    const r = root.getBoundingClientRect(), foot = r.top + (under ? y + o.h + 10 + ch : y + o.h), top = r.top + (under ? y : y - 10 - ch); if (foot > innerHeight - 12) scrollBy({ top: Math.min(foot - innerHeight + 20, top - 80), behavior: still ? 'instant' : 'smooth' }); else if (top < 72) scrollBy({ top: top - 88, behavior: still ? 'instant' : 'smooth' });
  };
  const here = a => a?.closest('li')?.o;

  // 鼠标停上来就停，移开接着走；页面滚过来碰到不动的鼠标，不算停上来。手指按住也停，滑起来归页面，松开歇一会儿再走
  let mx = -1, my = -1;
  addEventListener('pointermove', e => { const went = e.clientX !== mx || e.clientY !== my; mx = e.clientX; my = e.clientY; if (went && e.pointerType === 'mouse' && !why.has('over') && root.contains(e.target)) push('over', true); });
  root.addEventListener('pointerleave', () => push('over', false)); addEventListener('scroll', () => { if (why.has('over') && !near) push('over', false); }, { passive: true });
  root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') push('press', true); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (why.has('press')) { rest(1600); push('press', false); } });
  root.addEventListener('click', e => {
    if (e.target.closest('.in-again')) { const o = near; shut(true); return open(o); } if (e.target.closest('[data-more]')) return void pull();
    if (e.target.closest('.in-slip') || e.metaKey || e.ctrlKey) return;
    let o = here(e.target.closest('[data-brief]')); if (!o) { let far = 16; for (const c of live) if (c.a) for (const b of c.a.querySelectorAll('b, i')) { const r = b.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < far) { far = d; o = c; } } } // 没点准的，算最近的那个
    if (o) { e.preventDefault(); open(o); } else { shut(); hush(); }
  });
  document.addEventListener('pointerdown', e => { if ((near || ask) && !root.contains(e.target)) { hush(); shut(); } });
  // 键盘：整份名单只占一个 Tab 位，方向键从新到旧一条条走，走到哪条就把哪条挪到看得清的地方
  const land = o => { door(o); const y = reveal(o), t = root.getBoundingClientRect().top + y; if (t < 80 || t + o.h > innerHeight - 16) scrollBy({ top: t < 80 ? t - 100 : t + o.h - innerHeight + 40, behavior: 'instant' }); };
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (near || ask)) { e.stopPropagation(); hush(); shut(true); return; } if (e.target.closest('.in-slip')) return; const i = here(e.target)?.i; if (i == null) return;
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); shut(); hush(); const from = e.target, step = k => { const n = whole() ? (k + items.length) % items.length : clamp(k, 0, items.length - 1), o = items[n]; if (!o.li) mount(o, 0); o.a.focus({ preventScroll: true }); land(o); };
    // 要去的那条还没到手：往下走一步的，等下一段；去最早那条的（End，或从最新那条再往上），把剩下的都要来。等的时候人走开了就算了
    const end1 = e.key === 'End' || to < 0; if (sure || lacking || to >= 0 && to < items.length && !end1) return step(to);
    (async () => { do if (!await pull(end1 ? 300 : undefined)) break; while (end1 && !sure); if (document.activeElement === from || !from.isConnected && root.contains(document.activeElement)) step(end1 ? items.length - 1 : to); })();
  });
  root.addEventListener('focusin', e => { push('focus', true); const o = here(e.target); if (o?.a.matches(':focus-visible')) land(o); });
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) push('focus', false); });
  new IntersectionObserver(l => { const e = l.at(-1), seen = e.isIntersecting && (e.intersectionRatio > .5 || e.intersectionRect.height > innerHeight * .5); if (seen && why.has('away')) rest(2600); push('away', !seen); }, { threshold: [0, .2, .4, .51, .7, 1] }).observe(root); document.addEventListener('visibilitychange', () => push('hidden', document.hidden));

  // 宽度变了才重排，手机上地址栏收起来不算
  // 接手：人还没看到这里就直接换；正看着页面里那份，就让每个名字从原来的地方滑到新位置，危害那行淡进来
  const box = root.getBoundingClientRect(), eyed = !still && box.bottom > 0 && box.top < innerHeight, was = eyed ? [...root.querySelectorAll('.in-flow b')].map(b => b.getBoundingClientRect()).filter(r => r.top < box.bottom) : [];
  let later; root.classList.add('in-run'); root.replaceChildren(pane); build();
  if (eyed) { root.classList.remove('in-far'); for (const o of live) if (o.a) { const r = was[o.i], b = o.a.querySelector('b').getBoundingClientRect(); if (r) o.li.animate({ transform: [`translate(${r.left - b.left}px, ${r.top - b.top}px)`, 'none'] }, { duration: 700, easing: 'cubic-bezier(.3, 0, .1, 1)' }); (r ? o.a.querySelector('i') : o.li).animate({ opacity: [0, 0, 1] }, { duration: 700 }); } }
  new ResizeObserver(() => { if (!root.clientWidth || root.clientWidth === view) return; clearTimeout(later); later = setTimeout(build, 120); }).observe(root);
  return { freeze(v) { push('held', v); } };
}
